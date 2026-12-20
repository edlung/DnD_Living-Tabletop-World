#if os(iOS)
import LTWCore
import SafariServices
import SwiftUI
import WebKit

/// The game window of LTW Player and LTW DM (docs/adr/0070-native-apps.md §1, §2, §7; offline Stage
/// 1280): one web view that opens the table client bundled in the app (`ltw://table`, served by
/// `TableScheme`) inside the safe area over the client's ink, keeps every navigation in it (web
/// addresses open in Safari's view, anything else is refused), answers the page's messages, and
/// opens a hero's scanned code or link. Over it, until the client has loaded or when it cannot,
/// the shell's start screen.
@MainActor
public final class GameViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private let start = StartModel()
    private var webView: WKWebView!
    private var loading: NSKeyValueObservation?
    private var startView: UIViewController!
    private let origin = Origins.table
    private var failed = false
    /// This window's own reason to keep the screen on, apart from any other window's.
    private lazy var awakeReason = "page-\(ObjectIdentifier(self).hashValue)"

    public override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    public override func viewDidLoad() {
        super.viewDidLoad()
        shellLog.info("game window loading")
        view.backgroundColor = Theme.inkUI
        makeWebView()
        makeStartView()
        startGame()
        if let link = Shell.launchArgument("ltwLink") { open(link: link) }
        if Shell.kind == .dm { TVHub.shared.observe(self) }
    }

    // MARK: - The game

    /// Opens the bundled client at its shelf of books.
    func startGame() {
        play(url: origin + "/")
    }

    private func play(url: String) {
        guard let address = URL(string: url) else { return }
        // Another hero's code while a page is shown changes only the fragment: the page routes on
        // it in place, and WebKit reports no finished load, so the start screen stays away.
        let document = { (url: URL?) in url?.absoluteString.split(separator: "#").first }
        if failed || webView.isHidden || document(webView.url) != document(address) { showStart(.opening) }
        failed = false
        guard TableScheme.isBundled else {
            shellLog.error("the table client is not in the app")
            showFailed()
            return
        }
        webView.load(URLRequest(url: address))
    }

    /// A scanned code or an opened link (`ltwplayer://…#hero-…`, or a browser's address of the
    /// same): the hero's card in the bundled client, or a notice that it is none.
    func open(link text: String) {
        if let url = Origins.hero(text) {
            play(url: url)
            return
        }
        let notice = UIAlertController(title: L("scan.notACode"), message: nil, preferredStyle: .alert)
        notice.addAction(UIAlertAction(title: L("close"), style: .default))
        topmost.present(notice, animated: true)
    }

    private func onPage(_ message: PageMessage) {
        switch message {
        case .ready:
            if Shell.kind == .dm { send(.tv(TVHub.shared.state)) }
        case .haptic(let kind): Alerts.shared.haptic(kind)
        case .awake(let on): Alerts.shared.keepAwake(on, reason: awakeReason)
        case .waiting(let count): Alerts.shared.onWaiting(count, in: self)
        case .scan: scan()
        // The table client (offline Stage 1230): its book's TV screen, and its messages.
        case .tableTv(let book): if Shell.kind == .dm { TVHub.shared.showTable(book: book) }
        case .tableState(let data): if Shell.kind == .dm { TVHub.shared.toTV(data) }
        // Back is Android's; the TV window speaks for itself (TVController); the rest were the
        // online table's and are not offered (`Shell.features`).
        case .server, .tvForget, .tvSound, .backResult, .tvCode, .tvPaired, .tvUnpaired: break
        }
    }

    private func send(_ message: ShellMessage) {
        Bridge.send(message, to: webView)
    }

    /// LTW DM: the TV's state reaches the page as it changes (§6).
    func tvChanged(_ state: ShellMessage.TvState) {
        send(.tv(state))
    }

    /// LTW DM: a message the table client's TV window sends its book (offline Stage 1230).
    func fromTV(_ data: String) {
        send(.table(data))
    }

    private func scan() {
        let scanner = ScannerViewController()
        scanner.modalPresentationStyle = .fullScreen
        scanner.onResult = { [weak self] text in
            if let text { self?.open(link: text) }
        }
        topmost.present(scanner, animated: true)
    }

    private var topmost: UIViewController {
        var controller: UIViewController = self
        while let next = controller.presentedViewController { controller = next }
        return controller
    }

    // MARK: - Views

    private func makeWebView() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        TableScheme.install(into: configuration)
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.applicationNameForUserAgent =
            (Shell.kind == .dm ? "LTWDM/" : "LTWPlayer/") + Shell.version
        let bridge = Bridge(
            origin: { [weak self] in self?.origin ?? "" },
            onMessage: { [weak self] message in self?.onPage(message) })
        bridge.install(into: configuration, app: Shell.kind.rawValue, features: Shell.features)
        webView = WKWebView(frame: .zero, configuration: configuration)
        // A load that ends without `didFinish` (a fragment changed during the first load) still
        // shows the game once nothing is loading.
        loading = webView.observe(\.isLoading, options: [.new]) { [weak self] view, _ in
            Task { @MainActor in
                guard let self, !view.isLoading, !self.failed, let url = view.url,
                    Origins.navigation(url.absoluteString) == .inside
                else { return }
                self.showGame()
            }
        }
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = false
        webView.isInspectable = Shell.debug
        webView.isOpaque = false
        webView.backgroundColor = Theme.inkUI
        webView.scrollView.backgroundColor = Theme.inkUI
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isHidden = true
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        let guide = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: guide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: guide.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: guide.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: guide.trailingAnchor),
        ])
    }

    private func makeStartView() {
        start.retry = { [weak self] in
            guard let self else { return }
            self.play(url: self.webView.url?.absoluteString ?? self.origin + "/")
        }
        let host = UIHostingController(rootView: StartView(model: start))
        host.view.backgroundColor = Theme.inkUI
        addChild(host)
        host.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(host.view)
        NSLayoutConstraint.activate([
            host.view.topAnchor.constraint(equalTo: view.topAnchor),
            host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        host.didMove(toParent: self)
        startView = host
    }

    private func showStart(_ state: StartModel.State) {
        start.state = state
        startView.view.isHidden = false
    }

    private func showGame() {
        shellLog.info("game shown")
        webView.isHidden = false
        startView.view.isHidden = true
    }

    private func showFailed() {
        shellLog.info("game failed to open")
        failed = true
        showStart(.failed)
    }

    // MARK: - Navigation (§1)

    public func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async
        -> WKNavigationActionPolicy
    {
        guard let url = navigationAction.request.url else { return .cancel }
        // The table's state saved to a file (a `blob:` link the page makes): the device keeps it.
        if navigationAction.shouldPerformDownload, url.scheme == "blob" { return .download }
        let mainFrame = navigationAction.targetFrame?.isMainFrame ?? true
        switch Origins.navigation(url.absoluteString) {
        case .inside:
            return .allow
        case .outside:
            if mainFrame { openOutside(url) }
            return .cancel
        case .refuse:
            return !mainFrame && url.scheme == "about" ? .allow : .cancel
        }
    }

    public func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse) async
        -> WKNavigationResponsePolicy
    {
        if navigationResponse.isForMainFrame, let response = navigationResponse.response as? HTTPURLResponse,
            response.statusCode >= 400
        {
            showFailed()
            return .cancel
        }
        return .allow
    }

    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard !failed, let url = webView.url,
            Origins.navigation(url.absoluteString) == .inside
        else { return }
        showGame()
    }

    public func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: any Error) {
        if !Self.isInterruption(error) { showFailed() }
    }

    public func webView(
        _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: any Error
    ) {
        if !Self.isInterruption(error) { showFailed() }
    }

    public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    /// A new page: the last one's screen-on and count go with it (ADR 0070 §5).
    public func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        Alerts.shared.keepAwake(false, reason: awakeReason)
        Alerts.shared.forgetCount()
    }

    /// A load replaced by another, or cancelled by the navigation rules: not a failure.
    private static func isInterruption(_ error: any Error) -> Bool {
        let error = error as NSError
        return (error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled)
            || (error.domain == "WebKitErrorDomain" && error.code == 102)
    }

    private func openOutside(_ url: URL) {
        guard url.scheme == "https" || url.scheme == "http" else { return }
        let safari = SFSafariViewController(url: url)
        safari.preferredControlTintColor = UIColor(Theme.teal)
        topmost.present(safari, animated: true)
    }

    // MARK: - Files the page saves

    /// Where the file being saved lands before the person chooses a place for it.
    private var saved: URL?

    public func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    public func download(
        _ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String
    ) async -> URL? {
        let name = suggestedFilename.isEmpty ? "table.json" : (suggestedFilename as NSString).lastPathComponent
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString, directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appending(path: name)
        saved = file
        return file
    }

    /// The saved file goes where the person puts it (Files, iCloud Drive, another app).
    public func downloadDidFinish(_ download: WKDownload) {
        guard let file = saved else { return }
        saved = nil
        let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
        topmost.present(picker, animated: true)
    }

    public func download(_ download: WKDownload, didFailWithError error: any Error, resumeData: Data?) {
        saved = nil
    }

    // MARK: - The page's windows and dialogs (§7)

    public func webView(
        _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if let url = navigationAction.request.url {
            switch Origins.navigation(url.absoluteString) {
            case .inside: webView.load(URLRequest(url: url))
            case .outside: openOutside(url)
            case .refuse: break
            }
        }
        return nil
    }

    public func webView(
        _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo
    ) async {
        await withCheckedContinuation { (done: CheckedContinuation<Void, Never>) in
            let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in done.resume() })
            topmost.present(alert, animated: true)
        }
    }

    public func webView(
        _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo
    ) async -> Bool {
        await withCheckedContinuation { (done: CheckedContinuation<Bool, Never>) in
            let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: L("cancel"), style: .cancel) { _ in done.resume(returning: false) })
            alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in done.resume(returning: true) })
            topmost.present(alert, animated: true)
        }
    }

    public func webView(
        _ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
        initiatedByFrame frame: WKFrameInfo
    ) async -> String? {
        await withCheckedContinuation { (done: CheckedContinuation<String?, Never>) in
            let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
            alert.addTextField { $0.text = defaultText }
            alert.addAction(UIAlertAction(title: L("cancel"), style: .cancel) { _ in done.resume(returning: nil) })
            alert.addAction(
                UIAlertAction(title: "OK", style: .default) { [weak alert] _ in
                    done.resume(returning: alert?.textFields?.first?.text)
                })
            topmost.present(alert, animated: true)
        }
    }

    /// The page hears no microphone and sees no camera (the camera is the shell's scanner's), and
    /// nobody is asked.
    public func webView(
        _ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin,
        initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType
    ) async -> WKPermissionDecision {
        .deny
    }
}
#endif
