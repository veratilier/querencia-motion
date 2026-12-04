// SPDX-License-Identifier: MIT
import SwiftUI

struct HitokotoQuote: Identifiable, Decodable {
    let id, day, text, source, category, cover, credit: String
    let artURL: URL
    var sourceURL: URL? = nil
    var kept: Bool = false
    enum CodingKeys: String, CodingKey { case id, day, text, source, category, cover, credit, artURL, sourceURL }
}

struct HitokotoDay: Identifiable {
    let id: String
    let cards: [HitokotoQuote]
    static func group(_ cards: [HitokotoQuote]) -> [Self] {
        Dictionary(grouping: cards, by: \.day).map { Self(id: $0.key, cards: $0.value) }.sorted { $0.id > $1.id }
    }
}

struct HitokotoCarousel: View {
    let days: [HitokotoDay]
    let onKeep: (HitokotoQuote) -> Void
    let onComment: (HitokotoQuote) -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var selectedCardID: String?
    var initialCardID: String? = nil
    var onRead: (String) -> Void = { _ in }
    @State private var positioned = false
    nonisolated static let cardSpacing: CGFloat = 36

    struct Page: Identifiable {
        let card: HitokotoQuote
        let startingDay: String?
        var id: String { card.id }
    }

    static func pages(for days: [HitokotoDay]) -> [Page] {
        days.flatMap { day in
            day.cards.enumerated().map { index, card in
                Page(card: card, startingDay: index == 0 ? day.id : nil)
            }
        }
    }

    var body: some View {
        GeometryReader { bounds in
            let width = min(440, bounds.size.width * 0.72)
            let height = max(1, min(width * 1.79, bounds.size.height - 60))
            let center = bounds.size.width / 2
            let scaleDifference: CGFloat = reduceMotion ? 0 : 0.055
            ScrollView(.horizontal) {
                LazyHStack(spacing: Self.cardSpacing) {
                    ForEach(Self.pages(for: days)) { page in
                        HitokotoCard(card: page.card, coverHeight: min(width * 9 / 16, height * 0.36),
                                       onKeep: { onKeep(page.card) }, onComment: { onComment(page.card) })
                            .frame(width: width, height: height)
                            .visualEffect { effect, geometry in
                                let distance = abs(geometry.frame(in: .named("hitokotoViewport")).midX - center)
                                let fraction = min(1, distance / max(1, width + Self.cardSpacing))
                                return effect.scaleEffect(1 - scaleDifference * fraction)
                            }
                            .overlay(alignment: .leading) {
                                if let day = page.startingDay {
                                    Text(verbatim: day.isEmpty ? "—" : day.replacingOccurrences(of: "-", with: "\n/\n"))
                                        .font(.caption2.monospacedDigit())
                                        .foregroundStyle(Color.secondary)
                                        .multilineTextAlignment(.center)
                                        .fixedSize(horizontal: false, vertical: true)
                                        .frame(width: Self.cardSpacing)
                                        .offset(x: -Self.cardSpacing)
                                        .allowsHitTesting(false)
                                        .accessibilityLabel(day.isEmpty ? "Date unavailable" : day)
                                }
                            }
                            .id(page.id)
                    }
                }
                .scrollTargetLayout()
                .frame(minHeight: bounds.size.height)
            }
            .contentMargins(.horizontal, center - width / 2, for: .scrollContent)
            .scrollTargetBehavior(.viewAligned(limitBehavior: .always))
            .scrollPosition(id: $selectedCardID, anchor: .center)
            .scrollIndicators(.hidden)
            .coordinateSpace(name: "hitokotoViewport")
            .onChange(of: days.flatMap { $0.cards.map(\.id) }, initial: true) { _, ids in
                guard !ids.isEmpty else { return }
                if !positioned, let initialCardID, ids.contains(initialCardID) { selectedCardID = initialCardID }
                else if !ids.contains(selectedCardID ?? "") { selectedCardID = ids.first }
                positioned = initialCardID.map(ids.contains) ?? true
            }
            .task(id: selectedCardID) {
                guard let id = selectedCardID else { return }
                do { try await Task.sleep(for: .milliseconds(300)) } catch { return }
                onRead(id)
            }
        }
    }
}


private struct HitokotoCard: View {
    let card: HitokotoQuote
    let coverHeight: CGFloat
    let onKeep: () -> Void
    let onComment: () -> Void

    var body: some View {
        VStack(spacing: 0) {
            GeometryReader { bounds in
                Group {
                    if let remote = URL(string: card.cover), remote.scheme == "https" {
                        AsyncImage(url: remote) { image in image.resizable().scaledToFill() }
                            placeholder: { Color.gray.opacity(0.12) }
                    } else if let url = Bundle.main.url(forResource: card.cover, withExtension: "webp"),
                              let image = UIImage(contentsOfFile: url.path) {
                        Image(uiImage: image).resizable().scaledToFill()
                    }
                }.frame(width: bounds.size.width, height: bounds.size.height).clipped()
            }.frame(height: coverHeight)
            ViewThatFits(in: .vertical) {
                reading
                ScrollView { reading.fixedSize(horizontal: false, vertical: true) }
            }.frame(maxWidth: .infinity, maxHeight: .infinity)
            Divider().padding(.horizontal, 8)
            HStack {
                Button(action: onKeep) { Label(card.kept ? "Saved" : "Save", systemImage: card.kept ? "bookmark.fill" : "bookmark") }
                Spacer()
                Button(action: onComment) { Label("Note", systemImage: "square.and.pencil") }
                Spacer()
                ShareLink(item: card.text + "\n— " + card.source)
            }.font(.caption).buttonStyle(.plain).foregroundStyle(.secondary).padding(.horizontal, 12).frame(minHeight: 44)
        }
        .background(Color(uiColor: .secondarySystemGroupedBackground))
        .clipShape(RoundedRectangle(cornerRadius: 3)).shadow(color: .black.opacity(0.14), radius: 8, y: 4)
    }

    private var reading: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(card.text).font(.system(.body, design: .serif)).lineSpacing(7).textSelection(.enabled)
            Spacer(minLength: 8)
            Group {
                if let url = card.sourceURL { Link("— " + card.source + " —", destination: url) }
                else { Text("— " + card.source + " —") }
            }.frame(maxWidth: .infinity).font(.system(.subheadline, design: .serif))
            Text("#" + card.category).font(.caption2)
            Link(card.credit, destination: card.artURL).font(.caption2)
        }.padding(16)
    }
}

struct HitokotoDemo: View {
    @State private var cards: [HitokotoQuote] = []
    @State private var noteCard: HitokotoQuote?
    @State private var notes: [String: String] = [:]

    var body: some View {
        NavigationStack {
            Group {
                if cards.isEmpty { Text("Add cards.json and the three WebP covers to the app target.") }
                else {
                    HitokotoCarousel(days: HitokotoDay.group(cards), onKeep: { card in
                        if let index = cards.firstIndex(where: { $0.id == card.id }) { cards[index].kept.toggle() }
                    }, onComment: { noteCard = $0 })
                }
            }.navigationTitle("Hitokoto").navigationBarTitleDisplayMode(.inline)
        }.onAppear {
            guard cards.isEmpty, let url = Bundle.main.url(forResource: "cards", withExtension: "json"),
                  let data = try? Data(contentsOf: url),
                  let loaded = try? JSONDecoder().decode([HitokotoQuote].self, from: data) else { return }
            cards = loaded
        }.sheet(item: $noteCard) { card in
            NavigationStack {
                TextEditor(text: Binding(get: { notes[card.id] ?? "" }, set: { notes[card.id] = $0 })).padding()
                    .navigationTitle("Note").toolbar { Button("Done") { noteCard = nil } }
            }
        }
    }
}
