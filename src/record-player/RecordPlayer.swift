import SwiftUI

private enum QuerenciaTheme {
    static let ink = Color.primary
    static let muted = Color.secondary
    static let surface = Color(uiColor: .secondarySystemBackground)
}
private enum SleepDetails { enum Stage { case deep, core, rem, awake, unspecified } }
private enum HealthDashboardView {
    fileprivate static func stageColor(_ stage: SleepDetails.Stage) -> Color {
        switch stage {
        case .deep: Color(red:0.38,green:0.55,blue:0.61)
        case .core: Color(red:0.60,green:0.72,blue:0.66)
        case .rem: Color(red:0.84,green:0.77,blue:0.66)
        case .awake: Color(red:0.88,green:0.59,blue:0.54)
        default: Color(white:0.64)
        }
    }
}

private enum HealthAlbum: String, CaseIterable {
    case heart = "Heart rate", sleep = "Sleep", steps = "Steps", temperature = "Wrist temperature", cycle = "Cycle"

    var labelColor: Color {
        switch self {
        case .heart: Color(red: 0.83, green: 0.65, blue: 0.65)
        case .sleep: Color(red: 0.67, green: 0.74, blue: 0.85)
        case .steps: Color(red: 0.66, green: 0.76, blue: 0.65)
        case .temperature: Color(red: 0.87, green: 0.73, blue: 0.58)
        case .cycle: Color(red: 0.77, green: 0.69, blue: 0.80)
        }
    }

    var tabTitle: String {
        switch self {
        case .temperature: "Wrist temp."
        default: rawValue
        }
    }

    var symbol: String {
        switch self {
        case .heart: "heart"
        case .sleep: "bed.double.fill"
        case .steps: "shoeprints.fill"
        case .temperature: "thermometer.medium"
        case .cycle: "circle.dotted.circle"
        }
    }

    func neighbor(_ step: Int) -> Self {
        let albums = Self.allCases
        let index = albums.firstIndex(of: self) ?? 0
        return albums[(index + step + albums.count) % albums.count]
    }
}

private struct HealthRecordTrack {
    let from: Double
    let to: Double
    let color: Color
    let title: String
    let value: String
    let weight: CGFloat
}

// Retarget an in-flight seek from its visible position when the playback clock ticks again.
private let healthSeekAnimation = Animation.interactiveSpring(response: 0.29, dampingFraction: 1)

/// Pivot and bearing stay on the deck while the tube and pickup swing together.
private struct HealthTonearm: View {
    let width: CGFloat
    let parked: Bool
    let lifted: Bool
    let enabled: Bool
    let trackingChanged: (Bool) -> Void
    let space: Namespace.ID
    @Binding var position: Double
    @GestureState private var dragging = false
    @State private var dragStart: Double?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private let pivot = UnitPoint(x: 0.5, y: 25.0 / 130)
    private var mount: CGPoint { CGPoint(x: width * 0.943, y: width * 0.092) }
    private var scale: CGFloat { width / 355 }
    private var angle: Double { parked ? -9 : 24 + 29 * position }
    private var raised: Bool { lifted || (dragging && !reduceMotion) }
    private let bronze = Color(red: 0.31, green: 0.20, blue: 0.115)
    private let brass = Color(red: 0.71, green: 0.54, blue: 0.31)
    private let glint = Color(red: 0.96, green: 0.85, blue: 0.65)
    private var turnedBrass: LinearGradient {
        LinearGradient(colors: [bronze, brass, glint, brass, bronze], startPoint: .topLeading, endPoint: .bottomTrailing)
    }

    private var assembly: some View {
        Canvas { ctx, size in
            ctx.scaleBy(x: size.width / 44, y: size.height / 130)
            func point(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }
            func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ r: CGFloat) -> Path {
                Path(roundedRect: CGRect(x: x, y: y, width: w, height: h), cornerRadius: r)
            }
            let walnut = Color(red: 0.23, green: 0.145, blue: 0.10)
            let metal = GraphicsContext.Shading.linearGradient(Gradient(colors: [bronze, glint, brass, bronze]),
                                                               startPoint: point(11, 0), endPoint: point(30, 0))
            var tube = Path()
            tube.move(to: point(22, 9)); tube.addLine(to: point(22, 32))
            tube.addCurve(to: point(28, 62), control1: point(22, 45), control2: point(30, 49))
            tube.addCurve(to: point(11, 101), control1: point(27, 78), control2: point(10, 81))
            ctx.stroke(tube, with: .color(bronze), style: .init(lineWidth: 6, lineCap: .round))
            ctx.stroke(tube, with: metal, style: .init(lineWidth: 4.6, lineCap: .round))
            var highlight = ctx
            highlight.translateBy(x: -0.9, y: 0)
            highlight.stroke(tube, with: .color(glint.opacity(0.8)), lineWidth: 0.9)

            ctx.fill(rect(15, 3, 14, 17, 5), with: .color(walnut))
            for y in [5, 9, 15] { ctx.fill(rect(15, CGFloat(y), 14, 1.6, 0.8), with: metal) }
            ctx.fill(Path(ellipseIn: CGRect(x: 15, y: 18, width: 14, height: 14)), with: metal)
            ctx.fill(Path(ellipseIn: CGRect(x: 19, y: 22, width: 6, height: 6)), with: .color(walnut))
            ctx.stroke(Path { $0.move(to: point(20.5, 26)); $0.addLine(to: point(23.5, 24)) },
                       with: .color(brass), lineWidth: 0.9)

            // A fluted acoustic soundbox, with a fine steel needle beneath its rim.
            ctx.translateBy(x: 11, y: 101)
            ctx.rotate(by: .degrees(18))
            var stylus = Path()
            stylus.move(to: point(-1.8, 8)); stylus.addLine(to: point(-3.2, 16))
            stylus.addLine(to: point(1.8, 8)); stylus.closeSubpath()
            ctx.fill(stylus, with: .color(glint))
            let rim = Path(ellipseIn: CGRect(x: -9, y: -8, width: 18, height: 20))
            ctx.fill(rim, with: .color(bronze))
            ctx.stroke(rim, with: .color(glint), lineWidth: 0.9)
            ctx.fill(Path(ellipseIn: CGRect(x: -6.7, y: -5.8, width: 13.4, height: 15.6)), with: .color(walnut))
            for i in 0..<8 {
                var grille = ctx
                grille.translateBy(x: 0, y: 2)
                grille.rotate(by: .degrees(Double(i) * 45))
                grille.fill(rect(-0.7, -5.7, 1.4, 3.5, 0.7), with: .color(brass))
            }
            ctx.fill(Path(ellipseIn: CGRect(x: -1.8, y: 0.2, width: 3.6, height: 3.6)), with: .color(glint))
        }
    }

    var body: some View {
        ZStack(alignment: .topLeading) {
            Circle().fill(turnedBrass)
                .overlay { Circle().inset(by: 2.5 * scale).stroke(bronze, lineWidth: 1.5 * scale) }
                .frame(width: 22 * scale, height: 22 * scale)
                .shadow(color: .black.opacity(0.28), radius: 1.5 * scale, y: 2 * scale)
                .position(mount)
                .allowsHitTesting(false)
            assembly
                .frame(width: 44 * scale, height: 130 * scale)
                .rotation3DEffect(.degrees(raised ? 19 : 0), axis: (x: 1, y: 0, z: 0), anchor: pivot, perspective: 0.28)
                .shadow(color: .black.opacity(raised ? 0.48 : 0.32), radius: (raised ? 3 : 1) * scale,
                        x: (raised ? 4 : 1) * scale, y: (raised ? 7 : 1) * scale)
                .animation(reduceMotion ? nil : .easeInOut(duration: 0.12), value: dragging)
                .contentShape(Capsule().inset(by: 4 * scale))
                .rotationEffect(.degrees(angle), anchor: pivot)
                .animation(reduceMotion || dragging || parked ? nil : healthSeekAnimation, value: position)
                .position(x: mount.x, y: mount.y + 40 * scale)
                .gesture(DragGesture(minimumDistance: 3, coordinateSpace: .named(space))
                    .updating($dragging) { _, active, _ in active = enabled }
                    .onChanged { drag in
                        guard enabled else { return }
                        func degrees(_ p: CGPoint) -> Double { atan2(mount.x - p.x, p.y - mount.y) * 180 / .pi }
                        let initial = dragStart ?? position
                        dragStart = initial
                        position = min(1, max(0, initial + (degrees(drag.location) - degrees(drag.startLocation)) / 29))
                    })
                .onChange(of: dragging) { _, active in
                    trackingChanged(active)
                    if !active { dragStart = nil }
                }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Tonearm")
        .accessibilityValue(position.formatted(.percent.precision(.fractionLength(0))))
        .accessibilityAdjustableAction { direction in
            if enabled { position = min(1, max(0, position + (direction == .increment ? 0.05 : -0.05))) }
        }
        .accessibilityIdentifier("health-tonearm")
    }
}

private struct HealthRecordPressing: View {
    var body: some View {
        Canvas { context, size in
            let middle = CGPoint(x: size.width / 2, y: size.height / 2), r = size.width / 2
            func ring(_ fraction: CGFloat) -> Path {
                Path(ellipseIn: CGRect(x: middle.x - r*fraction, y: middle.y - r*fraction,
                                       width: 2*r*fraction, height: 2*r*fraction))
            }
            let dark = Color(red: 0.07, green: 0.10, blue: 0.11), sheen = Color(white: 0.36)
            context.fill(ring(1), with: .conicGradient(Gradient(colors: [dark, sheen, dark, dark, sheen, dark, dark]), center: middle, angle: .degrees(-80)))
            for i in 0..<64 {
                context.stroke(ring(0.99 - CGFloat(i) * 0.01), with: .color(.white.opacity(i.isMultiple(of: 3) ? 0.24 : 0.10)), lineWidth: 0.45)
            }
            // Small runout etchings make the motion legible even on a nearly black pressing.
            for (radius, start, span) in [(0.367, 110.0, 45.0), (0.38, 117.0, 22.0), (0.81, 250.0, 31.0)] {
                var arc = Path()
                arc.addArc(center: middle, radius: r * radius, startAngle: .degrees(start), endAngle: .degrees(start + span), clockwise: false)
                context.stroke(arc, with: .color(.white.opacity(0.28)), lineWidth: 0.7)
            }
        }
    }
}

private struct HealthRecordPlayer: View {
    let tracks: [HealthRecordTrack]
    let start: Date?
    let end: Date?
    let total: String
    let rangeStart: String
    let rangeEnd: String
    @Binding var album: HealthAlbum
    let range: DateInterval
    let hasReadings: Bool
    @State private var position = 0.0
    @State private var rotation = 0.0
    @State private var wantsPlayback = true
    @State private var touchingArm = false
    @GestureState private var touchingTimeline = false
    @Environment(\.scenePhase) private var scene
    let recordSpace: Namespace.ID
    let filedFrame: CGRect
    let isOpen: Bool
    let dataOpacity: Double
    let coverValue: String
    let coverCaption: String
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private enum ExchangePhase { case playing, lifting, parking, stowing, drawing, returning, lowering }
    @State private var phase: ExchangePhase = .playing
    @State private var exchangeID: UUID?
    @State private var requestedAlbum: HealthAlbum?
    @Namespace private var deckSpace
    private var exchanging: Bool { phase == .stowing }
    private var armParked: Bool { [.parking, .stowing, .drawing].contains(phase) }
    private var armLifted: Bool { phase != .playing && phase != .lowering }
    @GestureState private var touchingVinyl = false
    @State private var scrubbingVinyl = false
    @GestureState private var sleeveDrag: CGFloat = 0

    private static let paper = Color(red: 0.90, green: 0.87, blue: 0.78)
    private let ink = Color(red: 0.24, green: 0.22, blue: 0.18)
    private var current: HealthRecordTrack? {
        tracks.first { position >= $0.from && (position < $0.to || (position == 1 && $0.to == 1)) }
    }
    private var value: String {
        if let start, let end {
            return start.addingTimeInterval(end.timeIntervalSince(start) * position).formatted(date: .omitted, time: .shortened)
        }
        return current?.value ?? "—"
    }
    private struct Playback: Equatable {
        let duration: Double
        let reduceMotion: Bool
    }
    private var playing: Bool { wantsPlayback && hasReadings && position < 1 }
    private var playback: Playback? {
        guard playing, isOpen, scene == .active, phase == .playing,
              !touchingArm, !touchingVinyl, !touchingTimeline else { return nil }
        let seconds = start == nil ? min(75, max(15, Double(tracks.count) * 2.5)) : 40
        return Playback(duration: seconds, reduceMotion: reduceMotion)
    }
    private func togglePlayback() {
        if position >= 1 {
            position = 0
            wantsPlayback = true
        } else { wantsPlayback.toggle() }
    }
    private func play(_ timing: Playback) async {
        let clock = ContinuousClock()
        var previous = clock.now
        do {
            while !Task.isCancelled {
                try await Task.sleep(for: .milliseconds(timing.reduceMotion ? 250 : 50))
                try Task.checkCancellation()
                let now = clock.now
                let delta = previous.duration(to: now).components
                previous = now
                let elapsed = Double(delta.seconds) + Double(delta.attoseconds) / 1e18
                position = min(1, position + elapsed / timing.duration)
                if !timing.reduceMotion { rotation = (rotation + 42 * elapsed).truncatingRemainder(dividingBy: 360) }
            }
        } catch { return }
    }

    private var sleeve: some View {
        VStack(spacing: 0) {
            if album == .heart {
                // Human Heart, Ryan Kissinger / NIAID BioArt 228, toned for the paper sleeve.
                Image("HealthSleeveHeart").resizable().scaledToFit().padding(9)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                GeometryReader { geometry in
                    let diameter = min(geometry.size.width, geometry.size.height) * 0.86
                    ZStack {
                        Circle().fill(album.labelColor.opacity(0.60))
                        ForEach([0.76, 0.89, 0.96], id: \.self) { scale in
                            Circle().stroke(ink.opacity(0.4), lineWidth: 0.6).scaleEffect(scale)
                        }
                        Image(systemName: album.symbol).font(.system(size: diameter * 0.39, weight: .light))
                    }
                    .frame(width: diameter, height: diameter)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            Rectangle().fill(ink.opacity(0.65)).frame(height: 0.7)
            Text(verbatim: coverValue).font(.custom("Georgia", size: 23))
                .lineLimit(1).minimumScaleFactor(0.65).padding(.top, 3).opacity(dataOpacity)
            Text(verbatim: coverCaption)
                .font(.system(size: 9, design: .monospaced)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 6).opacity(dataOpacity)
        }
        .foregroundStyle(ink)
        .overlay(Rectangle().strokeBorder(ink.opacity(0.7), lineWidth: 0.7)).padding(8)
        .background { Self.paper.overlay { Image("LetterPaper").resizable().scaledToFill().opacity(0.38) }.clipped() }
        .shadow(color: .black.opacity(0.25), radius: 3, x: 2, y: 3)
        .rotationEffect(.degrees(-7)).offset(x: sleeveDrag)
        .contentShape(Rectangle())
        .simultaneousGesture(DragGesture(minimumDistance: 12)
            .updating($sleeveDrag) { drag, offset, _ in
                let travel = drag.translation
                if !reduceMotion, abs(travel.width) > abs(travel.height) {
                    offset = min(12, max(-12, travel.width * 0.14))
                }
            }
            .onEnded { drag in
                let travel = drag.translation
                guard abs(travel.width) > 30, abs(travel.width) > abs(travel.height) * 1.3 else { return }
                exchange(to: album.neighbor(travel.width < 0 ? 1 : -1))
            })
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Record sleeve, " + album.rawValue)
        .accessibilityValue(coverValue + ", " + coverCaption)
        .accessibilityHint("Swipe left or right on the sleeve to change record.")
        .accessibilityAdjustableAction { exchange(to: album.neighbor($0 == .increment ? 1 : -1)) }
        .accessibilityIdentifier("health-record-sleeve")
    }

    private func exchange(to next: HealthAlbum) {
        guard isOpen else { return }
        if reduceMotion { album = next; return }
        requestedAlbum = next
        guard exchangeID == nil, next != album else { return }
        let id = UUID()
        exchangeID = id
        advance(.lifting, id: id)
    }

    private func advance(_ step: ExchangePhase, id: UUID) {
        guard exchangeID == id else { return }
        let next: ExchangePhase
        let animation: Animation
        switch step {
        case .lifting:   next = .parking;   animation = .easeOut(duration: 0.13)
        case .parking:   next = .stowing;   animation = .easeInOut(duration: 0.17)
        case .stowing:   next = .drawing;   animation = .easeIn(duration: 0.19)
        case .drawing:
            if let requestedAlbum {
                var transaction = Transaction()
                transaction.disablesAnimations = true
                withTransaction(transaction) { album = requestedAlbum }
            }
            next = .returning; animation = .spring(duration: 0.32, bounce: 0.07)
        case .returning: next = .lowering;  animation = .easeInOut(duration: 0.17)
        case .lowering:  next = .playing;   animation = .easeInOut(duration: 0.15)
        case .playing:
            phase = .playing; exchangeID = nil
            if let requestedAlbum, requestedAlbum != album { exchange(to: requestedAlbum) }
            return
        }
        withAnimation(animation, completionCriteria: .removed) { phase = step } completion: { advance(next, id: id) }
    }

    private func trackOverlay(_ context: GraphicsContext, _ size: CGSize) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), r = size.width / 2
        func ring(_ fraction: CGFloat) -> Path {
            Path(ellipseIn: CGRect(x: middle.x - r*fraction, y: middle.y - r*fraction,
                                   width: 2*r*fraction, height: 2*r*fraction))
        }
        for track in tracks {
            var arc = Path()
            let gap = min((track.to-track.from)*70, 0.4)
            arc.addArc(center: middle, radius: r * 0.86, startAngle: .degrees(track.from*360-90+gap),
                       endAngle: .degrees(track.to*360-90-gap), clockwise: false)
            context.stroke(arc, with: .color(track.color), lineWidth: track.weight)
        }
        context.fill(ring(0.335), with: .color(album.labelColor))
        context.stroke(ring(0.30), with: .color(ink.opacity(0.6)), lineWidth: 0.8)
        context.fill(ring(0.025), with: .color(ink))
        let angle = position * 2 * Double.pi - Double.pi/2
        func point(_ fraction: CGFloat, _ offset: Double) -> CGPoint {
            CGPoint(x: middle.x+r*fraction*cos(angle+offset), y: middle.y+r*fraction*sin(angle+offset))
        }
        var needle = Path()
        needle.move(to: point(0.825,0)); needle.addLine(to: point(0.9,-0.025)); needle.addLine(to: point(0.9,0.025)); needle.closeSubpath()
        context.fill(needle, with: .color(.init(red: 0.98, green: 0.89, blue: 0.73)))
    }
    private func scrubVinyl(at point: CGPoint, diameter: CGFloat) {
        let x = point.x - diameter / 2
        let y = point.y - diameter / 2
        guard hypot(x, y) > 5 else { return }
        position = (atan2(y, x) / (2 * .pi) + 1.25).truncatingRemainder(dividingBy: 1)
    }

    private func vinylGesture(diameter: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 0)
            .updating($touchingVinyl) { _, active, _ in active = true }
            .onChanged { drag in
                guard isOpen, phase == .playing else { return }
                // Once the finger leaves the horizontal lane, keep tracking the angle
                // even if the arc later ends level with its starting point.
                let travel = drag.translation
                if abs(travel.height) > max(9, abs(travel.width) * 0.35) { scrubbingVinyl = true }
                if scrubbingVinyl { scrubVinyl(at: drag.location, diameter: diameter) }
            }
            .onEnded { drag in
                defer { scrubbingVinyl = false }
                guard isOpen, phase == .playing else { return }
                let travel = drag.translation
                if !scrubbingVinyl, abs(travel.width) >= 38, abs(travel.height) < abs(travel.width) * 0.35 {
                    exchange(to: album.neighbor(travel.width < 0 ? 1 : -1))
                } else {
                    scrubVinyl(at: drag.location, diameter: diameter)
                }
            }
    }

    private func vinyl(_ diameter: CGFloat) -> some View {
        ZStack {
            HealthRecordPressing().rotationEffect(.degrees(reduceMotion ? 0 : rotation))
            Canvas { context, size in trackOverlay(context, size) }
            VStack(spacing: diameter*0.042) {
                Text(current?.title ?? "No data").font(.custom("Georgia-Italic", size: 12))
                Text(value).font(.system(size: 12, design: .monospaced))
            }.opacity(dataOpacity).lineLimit(1).minimumScaleFactor(0.65).frame(width: diameter*0.29).foregroundStyle(ink)
        }.frame(width: diameter, height: diameter).contentShape(Circle())
            .gesture(vinylGesture(diameter: diameter))
            .onChange(of: touchingVinyl) { _, touching in
                if !touching { scrubbingVinyl = false }
            }
            .accessibilityElement(children: .ignore).accessibilityLabel(album.rawValue + " record")
            .accessibilityValue((current?.title ?? "No data") + ", " + value)
            .accessibilityHint("Swipe sideways to change record. Turn along the grooves to explore this record.")
            .accessibilityAction(named: "Next record") { exchange(to: album.neighbor(1)) }
            .accessibilityAction(named: "Previous record") { exchange(to: album.neighbor(-1)) }
            .accessibilityAdjustableAction { direction in
                let step = start != nil ? 0.01 : 1 / Double(max(tracks.count,1))
                position = min(1,max(0,position + (direction == .increment ? step : -step)))
            }.accessibilityIdentifier("health-vinyl")
    }
    private func stageKey(_ stage: SleepDetails.Stage, _ name: String) -> some View {
        HStack(spacing: 4) {
            Circle().fill(HealthDashboardView.stageColor(stage)).frame(width: 6, height: 6)
            Text(verbatim: name)
        }
    }
    private var albumPicker: some View {
        HStack(spacing: 2) {
            ForEach(HealthAlbum.allCases, id: \.self) { option in
                let selected = album == option
                Button { exchange(to: option) } label: {
                    VStack(spacing: 4) {
                        Image(systemName: option.symbol).font(.system(size: 15, weight: selected ? .semibold : .regular))
                            .frame(height: 19)
                        Text(verbatim: option.tabTitle).font(.caption2)
                            .lineLimit(1).minimumScaleFactor(0.75)
                    }
                    .padding(.vertical, 5)
                    .frame(maxWidth: .infinity, minHeight: 46)
                    .background {
                        if selected {
                            RoundedRectangle(cornerRadius: 7).fill(option.labelColor.opacity(0.32))
                        }
                    }
                    .overlay(alignment: .bottom) {
                        if selected { Capsule().frame(width: 18, height: 2) }
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(option.rawValue)
                .accessibilityAddTraits(selected ? .isSelected : [])
                .accessibilityIdentifier("health-type-" + option.rawValue)
            }
        }
        .padding(.horizontal, 14).padding(.vertical, 6)
    }
    var body: some View {
        VStack(spacing: 0) {
            GeometryReader { geo in
                let w = geo.size.width
                let origin = geo.frame(in: .named(recordSpace)).origin
                let discSize = w * 0.70
                let sleeveWidth = w * 0.42
                let sleeveHeight = w * 0.46
                let x = filedFrame.minX - origin.x
                let y = filedFrame.midY - origin.y
                let large = isOpen || reduceMotion
                ZStack(alignment: .topLeading) {
                    vinyl(discSize)
                        .scaleEffect(large ? (exchanging ? 0.53 : 1) : 46 / discSize)
                        .rotationEffect(.degrees(large ? (exchanging ? -16 : 0) : -12))
                        .position(x: large ? w * (exchanging ? 0.24 : 0.63) : x + 36,
                                  y: large ? w * 0.362 : y)
                    sleeve.frame(width: sleeveWidth, height: sleeveHeight)
                        .scaleEffect(x: large ? 1 : 41 / sleeveWidth, y: large ? 1 : 46 / sleeveHeight)
                        .position(x: large ? w * 0.235 : x + 20.5, y: large ? w * 0.36 : y)
                    HealthTonearm(width: w, parked: armParked || !isOpen, lifted: armLifted || !isOpen,
                                  enabled: isOpen && phase == .playing, trackingChanged: { touchingArm = $0 },
                                  space: deckSpace, position: $position)
                        .opacity(dataOpacity)
                        .allowsHitTesting(isOpen && phase == .playing)
                }.frame(width: w, height: geo.size.height, alignment: .topLeading)
                    .coordinateSpace(name: deckSpace)
                    .onChange(of: isOpen) { _, open in
                        if !open { exchangeID = nil; requestedAlbum = nil; phase = .playing }
                    }
                    .onChange(of: reduceMotion) { _, reduced in
                        if reduced, exchangeID != nil {
                            exchangeID = nil; phase = .playing
                            if let requestedAlbum { album = requestedAlbum }
                            requestedAlbum = nil
                        }
                    }
                    .onDisappear { exchangeID = nil; requestedAlbum = nil; phase = .playing }
            }.aspectRatio(1.38, contentMode: .fit)
            VStack(spacing: 0) {
                albumPicker
                VStack(alignment:.leading,spacing:5) {
                    HStack {
                        Text(album.rawValue).font(.custom("Georgia-Italic", size: 17))
                        Spacer()
                        Text(total).font(.caption.monospacedDigit())
                        Button { togglePlayback() } label: {
                            Image(systemName: playing ? "pause.fill" : "play.fill")
                                .font(.system(size: 12, weight: .medium))
                                .frame(width: 30, height: 30)
                                .background(album.labelColor.opacity(0.30), in: Circle())
                                .frame(width: 44, height: 44)
                        }.buttonStyle(.plain).disabled(!hasReadings)
                        .accessibilityLabel(playing ? "Pause record" : "Play record")
                        .accessibilityIdentifier("health-playback")
                    }
                    HStack(spacing: 6) {
                        Circle().fill(current?.color ?? .secondary).frame(width: 6, height: 6)
                        Text(current?.title ?? "No data")
                        if current != nil { Text("·"); Text(value) }
                    }.font(.caption.monospacedDigit())
                        .accessibilityElement(children: .combine).accessibilityIdentifier("health-current-reading")
                    HStack { Text(rangeStart); Spacer(); Text(rangeEnd) }.font(.caption2.monospacedDigit())
                    GeometryReader { geo in
                        ZStack(alignment:.leading) {
                            Rectangle().fill(QuerenciaTheme.muted.opacity(0.16)).frame(height:2)
                            ForEach(tracks.indices,id:\.self) { i in
                                let t = tracks[i]
                                let selected = position >= t.from && (position < t.to || (position == 1 && t.to == 1))
                                Rectangle().fill(t.color.opacity(selected ? 1 : 0.65))
                                    .frame(width:max(0,geo.size.width*(t.to-t.from)-0.4), height:start == nil ? t.weight*1.8 : 5)
                                    .offset(x:geo.size.width*t.from)
                            }
                            Rectangle().fill(QuerenciaTheme.ink).frame(width:1.5,height:12)
                                .offset(x:(geo.size.width-1.5)*position)
                                .animation(reduceMotion || touchingArm ? nil : healthSeekAnimation, value: position)
                        }.frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.leading).contentShape(Rectangle())
                        .accessibilityIdentifier("health-timeline")
                        .gesture(DragGesture(minimumDistance: 0)
                            .updating($touchingTimeline) { _, active, _ in active = true }
                            .onChanged { position = min(1, max(0, $0.location.x / max(1, geo.size.width))) })
                    }.frame(height:26)
                    if start != nil {
                        HStack(spacing: 12) {
                            stageKey(.awake, "Awake")
                            stageKey(.rem, "REM")
                            stageKey(.core, "Core")
                            stageKey(.deep, "Deep")
                        }
                        .font(.caption2)
                    }
                }.padding(12).background(QuerenciaTheme.surface,in:RoundedRectangle(cornerRadius:4)).padding(.horizontal,16)
            }.opacity(dataOpacity)
        }
        .task(id: playback) {
            if let playback { await play(playback) }
        }
        .onChange(of: range) { _, _ in position = 0 }
        .onChange(of: album) { _, _ in position = 0; rotation = 0 }
    }
}

private struct FiledHealthRecord: View {
    let album: HealthAlbum

    var body: some View {
        ZStack(alignment: .leading) {
            ZStack {
                Circle().fill(AngularGradient(colors: [.black, Color(white: 0.32), .black, Color(white: 0.21), .black], center: .center))
                ForEach(0..<6) { i in
                    Circle().strokeBorder(.white.opacity(0.18), lineWidth: 0.5).padding(CGFloat(i) * 2 + 1)
                }
                Circle().fill(album.labelColor).padding(15)
                Circle().fill(.black).frame(width: 2, height: 2)
            }
            .frame(width: 46, height: 46)
            .offset(x: 13)
            ZStack {
                Rectangle().fill(Color(red: 0.92, green: 0.89, blue: 0.81))
                Rectangle().strokeBorder(.black.opacity(0.22), lineWidth: 0.7).padding(3)
                if album == .heart {
                    Image("HealthSleeveHeart").resizable().scaledToFit().padding(5)
                } else {
                    Circle().fill(album.labelColor.opacity(0.75)).padding(6)
                    Image(systemName: album.symbol).font(.system(size: 17))
                        .foregroundStyle(Color(white: 0.20))
                }
            }
            .frame(width: 41, height: 46)
            .rotationEffect(.degrees(-6))
            .shadow(color: .black.opacity(0.18), radius: 1.5, y: 1)
        }
        .frame(width: 89, height: 54, alignment: .leading)
        .accessibilityHidden(true)
    }
}


/// Standalone sample. Supply your own ordered tracks and interval to the player above.
struct RecordPlayerDemo: View {
    @Namespace private var space
    @State private var album = HealthAlbum.heart
    private let range = DateInterval(start: Date(timeIntervalSince1970: 0), duration: 86400)
    var body: some View {
        let values = [67, 64, 72, 80, 71, 68]
        let unit = ["bpm", "min", "steps", "°C", "days"][HealthAlbum.allCases.firstIndex(of: album) ?? 0]
        let tracks = values.enumerated().map { i, value in
            HealthRecordTrack(from: Double(i)/6, to: Double(i+1)/6, color: album.labelColor,
                              title: String(format: "%02d:00", i*4), value: "\(value) \(unit)", weight: CGFloat(value)/13)
        }
        ScrollView {
            HealthRecordPlayer(tracks: tracks, start: nil, end: nil, total: "Sample data",
                               rangeStart: "00:00", rangeEnd: "24:00", album: $album, range: range,
                               hasReadings: true, recordSpace: space, filedFrame: .zero, isOpen: true,
                               dataOpacity: 1, coverValue: tracks[0].value, coverCaption: album.rawValue)
        }.coordinateSpace(name: space)
    }
}
