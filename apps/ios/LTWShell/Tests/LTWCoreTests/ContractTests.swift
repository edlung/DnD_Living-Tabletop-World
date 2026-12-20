import Foundation
import Testing

@testable import LTWCore

/// The bridge's contract as the shared case table (`apps/native-shim/cases.json`, ADR 0070 §9): the
/// same cases the web client's and the Android app's tests read.
struct Cases: Decodable {
    struct HeroCase: Decodable {
        let text: String
        let url: String?
    }

    struct NavigationCase: Decodable {
        let url: String
        let `where`: String
    }

    struct PageCase: Decodable {
        let json: String
        let valid: Bool
    }

    let code: String
    let heroes: [HeroCase]
    let navigations: [NavigationCase]
    let pageMessages: [PageCase]

    static let shared: Cases = {
        let file = URL(filePath: #filePath).deletingLastPathComponent()
            .appending(path: "../../../../native-shim/cases.json").standardized
        // swiftlint:disable:next force_try
        return try! JSONDecoder().decode(Cases.self, from: Data(contentsOf: file))
    }()

    func withCode(_ text: String) -> String { text.replacingOccurrences(of: "CODE", with: code) }
}

@Suite("The bridge's shared cases")
struct ContractTests {
    let cases = Cases.shared

    @Test("Scanned or opened texts open a hero's card, or nothing")
    func heroes() {
        for entry in cases.heroes {
            let text = cases.withCode(entry.text)
            #expect(Origins.hero(text) == entry.url.map(cases.withCode), "\(text)")
        }
    }

    @Test("The game's view stays in the bundled client")
    func navigation() {
        for entry in cases.navigations {
            let url = cases.withCode(entry.url)
            let want: Origins.Navigation =
                switch entry.where {
                case "inside": .inside
                case "outside": .outside
                default: .refuse
                }
            #expect(Origins.navigation(url) == want, "\(url)")
        }
    }

    @Test("The page's messages are parsed strictly")
    func pageMessages() {
        for entry in cases.pageMessages {
            #expect((PageMessage.parse(entry.json) != nil) == entry.valid, "\(entry.json)")
        }
    }

    @Test("The shell's messages are the JSON the page's parser reads")
    func shellMessages() {
        #expect(ShellMessage.back(id: 3).json == #"{"id":3,"type":"back"}"#)
        #expect(ShellMessage.forget.json == #"{"type":"forget"}"#)
        #expect(
            ShellMessage.tv(.paired(campaign: "ravenford-ru-1")).json
                == #"{"campaign":"ravenford-ru-1","state":"paired","type":"tv"}"#)
        #expect(ShellMessage.tv(.absent).json == #"{"state":"absent","type":"tv"}"#)
        #expect(
            ShellMessage.tv(.pairing(code: "AB2CD3EF")).json
                == #"{"code":"AB2CD3EF","state":"pairing","type":"tv"}"#)
        #expect(ShellMessage.sound(on: true, volume: 60).json == #"{"on":true,"type":"sound","volume":60}"#)
        #expect(ShellMessage.sound(on: false, volume: 0).json == #"{"on":false,"type":"sound","volume":0}"#)
    }

    @Test("The DM's page sets the TV's sound")
    func tvSound() {
        #expect(
            PageMessage.parse(#"{"type":"tv-sound","on":true,"volume":60}"#) == .tvSound(on: true, volume: 60))
        #expect(
            PageMessage.parse(#"{"type":"tv-sound","on":false,"volume":0}"#) == .tvSound(on: false, volume: 0))
    }
}
