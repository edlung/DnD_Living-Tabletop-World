#if os(iOS)
import LTWCore
import SwiftUI

/// What the start screen says while the bundled table client opens, or when it cannot
/// (docs/adr/0070-native-apps.md §1, offline Stage 1280: there is no server to reach).
@MainActor
final class StartModel: ObservableObject {
    enum State: Equatable {
        case opening
        case failed
    }

    @Published var state: State = .opening
    var retry: () -> Void = {}
}

/// The shell's start screen in the client's look: the GPT key art full-bleed behind a glass panel
/// with the GPT emblem, as the sign-in page has it.
struct StartView: View {
    @ObservedObject var model: StartModel

    var body: some View {
        ZStack {
            // The art fills the screen without widening it: the panel keeps the screen's width.
            Color.clear
                .overlay(Image(uiImage: Theme.keyArt).resizable().scaledToFill())
                .clipped()
                .ignoresSafeArea()
                .accessibilityHidden(true)
            LinearGradient(
                colors: [Theme.inkDeep.opacity(0.5), Theme.inkDeep.opacity(0.7), Theme.inkDeep.opacity(0.95)],
                startPoint: .top, endPoint: .bottom
            )
            .ignoresSafeArea()
            ScrollView {
                panel
                    .padding(24)
                    .frame(maxWidth: 496)
                    .frame(maxWidth: .infinity)
                    .containerRelativeFrame(.vertical, alignment: .center) { length, _ in length }
            }
            .scrollBounceBehavior(.basedOnSize)
        }
        .preferredColorScheme(.dark)
    }

    private var panel: some View {
        VStack(spacing: 14) {
            Image(uiImage: Theme.emblem)
                .resizable()
                .scaledToFit()
                .frame(width: 72, height: 72)
                .accessibilityHidden(true)
            Text(L("start.title"))
                .font(.system(size: 28, weight: .semibold, design: .serif))
                .foregroundStyle(Theme.goldBright)
                .multilineTextAlignment(.center)
                .accessibilityAddTraits(.isHeader)
            switch model.state {
            case .opening:
                ProgressView()
                    .tint(Theme.gold)
                    .controlSize(.large)
                    .padding(.top, 4)
                    .accessibilityLabel(L("start.opening"))
            case .failed:
                Text(L("start.failed"))
                    .foregroundStyle(Theme.text)
                    .multilineTextAlignment(.center)
                    .accessibilityAddTraits(.updatesFrequently)
                Button(L("start.retry"), action: model.retry)
                    .buttonStyle(ShellButtonStyle(kind: .primary))
                    .padding(.top, 6)
            }
        }
        .padding(24)
        .background(RoundedRectangle(cornerRadius: 10).fill(Theme.glass))
        .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(Theme.lineStrong))
    }
}

/// What the TV and the app switcher see while LTW DM is away: the GPT key art and emblem, no page.
struct PrivacyCover: View {
    var body: some View {
        ZStack {
            Color.clear
                .overlay(Image(uiImage: Theme.keyArt).resizable().scaledToFill())
                .clipped()
            Theme.inkDeep.opacity(0.7)
            Image(uiImage: Theme.emblem)
                .resizable()
                .scaledToFit()
                .frame(width: 120, height: 120)
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}
#endif
