#if os(iOS)
import Foundation
import LTWCore
import WebKit

/// The bundled table client (offline Stage 1280): `ltw://table/<path>` answered from the app's
/// `table` folder (`apps/table/dist`, copied in at build time). Paths without a file of their own
/// (`/`, `/display`) get `index.html`, which routes on the path and the hash. A path that leaves
/// the folder, or a file that is not there, is a 404; nothing is fetched from a network.
final class TableScheme: NSObject, WKURLSchemeHandler {
    static let shared = TableScheme()

    /// Lets a web view about to be made load the bundled client.
    static func install(into configuration: WKWebViewConfiguration) {
        configuration.setURLSchemeHandler(shared, forURLScheme: "ltw")
    }

    private let root = Bundle.main.url(forResource: "table", withExtension: nil)?.standardizedFileURL

    /// Whether the app carries the client at all (a build made without `pnpm run table:build`).
    static var isBundled: Bool {
        shared.root.map { FileManager.default.fileExists(atPath: $0.appending(path: "index.html").path) } ?? false
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url, let file = file(for: url),
            let data = try? Data(contentsOf: file, options: .mappedIfSafe)
        else {
            respond(task, status: 404, type: "text/plain", data: Data("Not found".utf8))
            return
        }
        respond(task, status: 200, type: Self.type(of: file.pathExtension), data: data)
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}

    /// The file a request names inside the folder, or nil.
    private func file(for url: URL) -> URL? {
        guard let root, Origins.navigation(url.absoluteString) == .inside else { return nil }
        let path = url.path(percentEncoded: false)
        let index = root.appending(path: "index.html")
        if path.isEmpty || path == "/" || path == "/display" { return index }
        let file = root.appending(path: String(path.drop(while: { $0 == "/" }))).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/") else { return nil }
        var isFolder: ObjCBool = false
        guard FileManager.default.fileExists(atPath: file.path, isDirectory: &isFolder), !isFolder.boolValue
        else { return nil }
        return file
    }

    private func respond(_ task: any WKURLSchemeTask, status: Int, type: String, data: Data) {
        guard let url = task.request.url,
            let response = HTTPURLResponse(
                url: url, statusCode: status, httpVersion: "HTTP/1.1",
                headerFields: [
                    "Content-Type": type,
                    "Content-Length": String(data.count),
                    "Cache-Control": "no-cache",
                ])
        else { return }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    private static func type(of suffix: String) -> String {
        switch suffix.lowercased() {
        case "html": "text/html; charset=utf-8"
        case "js", "mjs": "text/javascript; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        case "json": "application/json; charset=utf-8"
        case "webmanifest": "application/manifest+json"
        case "svg": "image/svg+xml"
        case "webp": "image/webp"
        case "png": "image/png"
        case "jpg", "jpeg": "image/jpeg"
        case "ico": "image/x-icon"
        case "woff2": "font/woff2"
        case "woff": "font/woff"
        case "ttf": "font/ttf"
        case "txt": "text/plain; charset=utf-8"
        default: "application/octet-stream"
        }
    }
}
#endif
