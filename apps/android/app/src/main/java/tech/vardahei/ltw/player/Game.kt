package tech.vardahei.ltw.player

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.net.Uri
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject

/**
 * The game's WebView (docs/adr/0070-native-apps.md §1, §2, §7; offline Stage 1280): it opens the
 * table client bundled in the app ([TableAssets] at [Origins.TABLE]), keeps every navigation of the
 * main frame there (web addresses open outside, anything else is refused), and holds the bridge — a
 * document-start shim and a message listener, both restricted to that origin and to messages of its
 * main frame.
 */
class Game(private val host: Host, val view: WebView, private val assets: TableAssets) {
    /** What the game asks of the activity around it. */
    interface Host {
        fun onPage(message: PageMessage)
        fun onGameShown()
        fun onPageReset()
        fun onGameFailed()
        fun onGameGone()
        fun route(url: String): Boolean
        fun chooseFiles(callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean
        fun shim(): String
    }

    private var bound = false
    private var script: ScriptHandler? = null
    private var reply: JavaScriptReplyProxy? = null
    private var failed = false

    @SuppressLint("SetJavaScriptEnabled")
    fun configure() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        with(view.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setGeolocationEnabled(false)
            setSupportMultipleWindows(false)
            javaScriptCanOpenWindowsAutomatically = false
            userAgentString = "$userAgentString LTWPlayer/${BuildConfig.VERSION_NAME}"
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(view, false)
        }
        view.webViewClient = Client()
        view.webChromeClient = Chrome()
    }

    /** Opens an address of the bundled client, binding the bridge to it first. */
    fun open(url: String) {
        failed = false
        if (!bound) bind()
        if (!bound || !assets.bundled()) {
            host.onGameFailed()
            return
        }
        view.loadUrl(url)
    }

    fun reload() {
        failed = false
        view.reload()
    }

    /** The activity is going: the view ends. */
    fun close() {
        view.destroy()
    }

    /** One message to the page; false when no page of the server has said it is ready. */
    fun send(message: JSONObject): Boolean {
        val proxy = reply ?: return false
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return false
        proxy.postMessage(message.toString())
        return true
    }

    @SuppressLint("RequiresFeature") // Both features are checked first, below.
    private fun bind() {
        // The activity never makes a game without both features (`supported`); checked here again,
        // since the bridge must never exist unrestricted.
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) ||
            !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
        ) {
            return
        }
        val rules = setOf(Origins.TABLE)
        WebViewCompat.addWebMessageListener(view, BRIDGE, rules) { _, message, source, isMainFrame, proxy ->
            val fromTable = Origins.navigation(source.toString()) == Origins.Navigation.INSIDE
            val parsed = message.data?.let(PageMessage::parse)
            if (isMainFrame && fromTable && parsed != null) {
                reply = proxy
                host.onPage(parsed)
            }
        }
        script = WebViewCompat.addDocumentStartJavaScript(view, host.shim(), rules)
        bound = true
    }

    private inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            assets.answer(request.url.toString(), request.url.path)

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
            request.isForMainFrame && host.route(request.url.toString())

        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
            reply = null
            host.onPageReset()
        }

        override fun onPageFinished(view: WebView, url: String) {
            val inside = Origins.navigation(url) == Origins.Navigation.INSIDE
            if (!failed && inside) host.onGameShown()
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            failed = true
            host.onGameFailed()
        }

        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
            if (!request.isForMainFrame || response.statusCode < 400) return
            failed = true
            host.onGameFailed()
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            host.onGameGone()
            return true
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(
            webView: WebView,
            filePathCallback: ValueCallback<Array<Uri>>,
            fileChooserParams: FileChooserParams,
        ): Boolean = host.chooseFiles(filePathCallback, fileChooserParams)

        // The page gets no microphone, camera, MIDI or protected media: the camera is the shell's
        // scanner's alone.
        override fun onPermissionRequest(request: PermissionRequest) = request.deny()

        override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) =
            callback.invoke(origin, false, false)
    }

    companion object {
        const val BRIDGE = "ltwNativeBridge"

        /** The features LTW Player offers the page. */
        val FEATURES = listOf("haptics", "awake", "scan", "back")

        /** Whether this WebView can hold the bridge restricted to one origin (ADR 0070 §2). */
        fun supported(): Boolean =
            WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) &&
                WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)

        /** The shim with this shell's description in place of its placeholder. */
        fun shimSource(template: String): String {
            val config = JSONObject()
                .put("platform", "android")
                .put("app", "player")
                .put("features", JSONArray(FEATURES))
            return template.replace("__LTW_NATIVE_CONFIG__", config.toString())
        }
    }
}
