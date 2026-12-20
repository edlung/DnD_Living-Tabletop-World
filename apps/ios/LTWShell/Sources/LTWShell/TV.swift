#if os(iOS)
import LTWCore
import UIKit
import WebKit

/// LTW DM's TV (docs/adr/0070-native-apps.md §6, offline Stages 1230 and 1280): what the TV window
/// and the DM's game window share — whether a TV is there, which the DM's page hears as `tv`
/// messages, and the book whose TV screen it shows.
@MainActor
final class TVHub {
    static let shared = TVHub()

    private(set) var state: ShellMessage.TvState = .absent {
        didSet {
            guard state != oldValue else { return }
            for window in windows.allObjects { window.tvChanged(state) }
        }
    }

    /// The DM's game windows (an iPad may have more than one); each tells its page every change.
    private let windows = NSHashTable<GameViewController>.weakObjects()

    func observe(_ window: GameViewController) {
        windows.add(window)
    }

    /// The book the DM opened last, whose TV screen the TV shows; nil until one is opened.
    private var book: String?

    /// The DM's book opened `book`: the TV shows that book's TV screen.
    func showTable(book: String) {
        guard book != self.book, PageMessage.bookID(book) != nil else { return }
        self.book = book
        tv?.show(book: book)
    }

    /// A message from the DM's book to its TV, passed on unread.
    func toTV(_ data: String) {
        tv?.send(.table(data))
    }

    private weak var tv: TVController?

    /// Whether an external screen shows the TV's window now.
    var hasTV: Bool { tv != nil }

    func attach(_ controller: TVController) {
        tv = controller
        state = .connected
        Alerts.shared.keepAwake(true, reason: "tv")
        controller.show(book: book)
    }

    func detach() {
        tv = nil
        state = .absent
        Alerts.shared.keepAwake(false, reason: "tv")
    }

    /// What the TV's page reports: its messages to the DM's book.
    func report(_ message: PageMessage) {
        if case .tableState(let data) = message {
            for window in windows.allObjects { window.fromTV(data) }
        }
    }
}

/// The TV window's view: the bundled client's TV screen of the DM's book (`ltw://table/#tv-<book>`),
/// or a quiet screen (`/display`) until a book is opened. It shares the DM's website data store,
/// where the books the DM added are; there is no session to keep from it. Read only: nobody can
/// touch this window, so its sound starts without a tap.
final class TVController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = Theme.inkUI
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.mediaTypesRequiringUserActionForPlayback = []
        TableScheme.install(into: configuration)
        let bridge = Bridge(
            origin: { Origins.table },
            onMessage: { message in TVHub.shared.report(message) })
        bridge.install(into: configuration, app: "tv", features: ["awake", "table-tv"])
        webView = WKWebView(frame: view.bounds, configuration: configuration)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = Theme.inkUI
        webView.scrollView.isScrollEnabled = false
        webView.isInspectable = Shell.debug
        view.addSubview(webView)
    }

    /// The TV screen of `book`, or the quiet screen when there is none yet.
    func show(book: String?) {
        loadViewIfNeeded()
        let address = book.map { Origins.table + "/#tv-" + $0 } ?? Origins.table + "/display"
        guard let url = URL(string: address) else { return }
        webView.load(URLRequest(url: url))
    }

    /// The TV stays in the bundled client; nothing else loads here.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async
        -> WKNavigationActionPolicy
    {
        guard let url = navigationAction.request.url, Origins.navigation(url.absoluteString) == .inside
        else { return .cancel }
        return .allow
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    /// The TV hears no microphone and sees no camera, and nobody is asked: without this answer
    /// WebKit would put its own question on a screen no one can touch.
    func webView(
        _ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin,
        initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType
    ) async -> WKPermissionDecision {
        .deny
    }

    /// One message to the TV's page, once there is a view to hear it.
    func send(_ message: ShellMessage) {
        guard webView != nil else { return }
        Bridge.send(message, to: webView)
    }
}

/// The external screen's scene (AirPlay or a cable): a non-interactive window with the TV's view,
/// which the system shows there instead of mirroring the DM's screen.
@objc(LTWTVSceneDelegate)
public final class TVSceneDelegate: UIResponder, UIWindowSceneDelegate {
    public var window: UIWindow?

    public func scene(
        _ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let scene = scene as? UIWindowScene else { return }
        shellLog.info("tv scene connected")
        let window = UIWindow(windowScene: scene)
        let controller = TVController()
        window.rootViewController = controller
        window.isHidden = false
        self.window = window
        TVHub.shared.attach(controller)
    }

    public func sceneDidDisconnect(_ scene: UIScene) {
        shellLog.info("tv scene disconnected")
        TVHub.shared.detach()
        window = nil
    }
}
#endif
