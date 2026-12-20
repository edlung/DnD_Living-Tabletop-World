import Foundation

/// Where the apps' game window may go and which codes it opens (docs/adr/0070-native-apps.md §1,
/// §4, as amended by offline Stage 1280): the table client is bundled in the app and served at
/// `ltw://table`; nothing is fetched from a server. The cases are `apps/native-shim/cases.json`,
/// read by the Kotlin tests too.
public enum Origins {
    /// The bundled table client's origin (`TableScheme` serves it from the app's `table` folder).
    public static let table = "ltw://table"
    /// The scheme LTW Player registers, so a phone's camera opens a hero's code in the app.
    public static let playerScheme = "ltwplayer"

    /// Where a navigation of the game's view may go.
    public enum Navigation: Equatable, Sendable {
        case inside, outside, refuse
    }

    /// The bundled client stays in the game's view; web addresses open outside; nothing else.
    public static func navigation(_ url: String) -> Navigation {
        guard let parts = split(url) else { return .refuse }
        switch parts.scheme {
        case "ltw":
            return parts.host == "table" && parts.port == nil && !parts.hasUserInfo ? .inside : .refuse
        case "http", "https": return .outside
        default: return .refuse
        }
    }

    /// A scanned or opened text as the bundled client's address of the hero's card it carries
    /// (offline Stage 1260: the whole sheet rides in the fragment), or nil when it carries none.
    /// The DM's book writes `ltwplayer://table/#hero-…` in the app and its own address in a browser.
    public static func hero(_ text: String) -> String? {
        guard let parts = split(text.trimmingCharacters(in: .whitespacesAndNewlines)),
            ["https", "http", "ltw", playerScheme].contains(parts.scheme),
            !parts.hasUserInfo, parts.query == nil,
            let fragment = parts.fragment, isHeroCode(fragment)
        else { return nil }
        return table + "/#" + fragment
    }

    // MARK: - Parsing

    struct Parts {
        let scheme: String
        let hasUserInfo: Bool
        let host: String
        let port: Int?
        let path: String
        let query: String?
        let fragment: String?
    }

    /// A small, strict reading of `scheme://authority/path?query#fragment` — the same on every iOS,
    /// so the shared cases decide it, not Foundation's version of URL parsing. `about:blank` and
    /// `javascript:` have no `://` and are none.
    static func split(_ text: String) -> Parts? {
        guard !text.unicodeScalars.contains(where: isForbidden),
            let marker = text.range(of: "://")
        else { return nil }
        let scheme = text[..<marker.lowerBound].lowercased()
        guard scheme.range(of: "^[a-z][a-z0-9+.-]*$", options: .regularExpression) != nil
        else { return nil }
        var rest = text[marker.upperBound...]
        var fragment: String?
        if let hash = rest.firstIndex(of: "#") {
            fragment = String(rest[rest.index(after: hash)...])
            rest = rest[..<hash]
        }
        var query: String?
        if let mark = rest.firstIndex(of: "?") {
            query = String(rest[rest.index(after: mark)...])
            rest = rest[..<mark]
        }
        let slash = rest.firstIndex(of: "/") ?? rest.endIndex
        var authority = rest[..<slash]
        let path = String(rest[slash...])
        let hasUserInfo = authority.contains("@")
        if let at = authority.lastIndex(of: "@") {
            authority = authority[authority.index(after: at)...]
        }
        var host = authority
        var port: Int?
        if let colon = authority.lastIndex(of: ":") {
            host = authority[..<colon]
            let digits = authority[authority.index(after: colon)...]
            guard !digits.isEmpty, digits.allSatisfy({ $0.isASCII && $0.isNumber }),
                let value = Int(digits), (1...65535).contains(value)
            else { return nil }
            port = value
        }
        let name = host.lowercased()
        guard isHost(name) else { return nil }
        return Parts(
            scheme: scheme, hasUserInfo: hasUserInfo, host: name, port: port, path: path,
            query: query, fragment: fragment)
    }

    private static func isHost(_ name: String) -> Bool {
        name.range(
            of: "^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$",
            options: .regularExpression) != nil
    }

    private static func isHeroCode(_ text: String) -> Bool {
        text.range(of: "^hero-[A-Za-z0-9_-]{1,4000}(\\.[0-9]{1,2})?$", options: .regularExpression) != nil
    }

    /// Characters no URL of the product carries: blanks, controls and the ones RFC 3986 excludes.
    private static func isForbidden(_ scalar: Unicode.Scalar) -> Bool {
        scalar.value < 0x21 || scalar.value == 0x7F || "<>\"{}|\\^`".unicodeScalars.contains(scalar)
    }
}
