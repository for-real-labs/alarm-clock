import ExpoModulesCore
import AlarmKit
import ActivityKit
import AppIntents
import AVFoundation
import SwiftUI
import Vision
import ImageIO

private struct MorningMetadata: AlarmMetadata {}
private struct MorningError: LocalizedError {
    let errorDescription: String?
    init(_ message: String) { errorDescription = message }
}
private struct Morning: Codable {
    let id: UUID
    let hour: Int
    let minute: Int
    let daily: Bool
    let sound: String
    let voice: String
    var enabled: Bool
    var scheduledAt: Date
    var verificationPending = false
    var reminder: UUID?
    var dictionary: [String: Any] {
        ["id": id.uuidString, "hour": hour, "minute": minute, "daily": daily,
         "sound": sound, "voice": voice, "enabled": enabled, "time": scheduledAt.timeIntervalSince1970 * 1000]
    }
}
@MainActor private enum Clock {
    static var player: AVAudioPlayer?
    static var playing: UUID?
    static let defaults = UserDefaults.standard
    static func read(_ id: UUID) -> Morning? {
        guard let data = defaults.data(forKey: "morning." + id.uuidString) else { return nil }
        return try? JSONDecoder().decode(Morning.self, from: data)
    }
    static func all() -> [Morning] {
        defaults.dictionaryRepresentation().keys.compactMap { key in
            guard key.hasPrefix("morning."), let id = UUID(uuidString: String(key.dropFirst(8))) else { return nil }
            return read(id)
        }.sorted { ($0.hour, $0.minute, $0.id.uuidString) < ($1.hour, $1.minute, $1.id.uuidString) }
    }
    static func write(_ alarm: Morning) throws {
        defaults.set(try JSONEncoder().encode(alarm), forKey: "morning." + alarm.id.uuidString)
    }
    static func sounds() throws -> URL {
        let folder = try FileManager.default.url(for: .libraryDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("Sounds", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder
    }
    static func soundURL(_ name: String) throws -> URL {
        guard name == "chime.wav" || (name.hasSuffix(".wav") && UUID(uuidString: String(name.dropLast(4))) != nil) else {
            throw MorningError("Choose a valid alarm sound.")
        }
        let location = try sounds().appendingPathComponent(name)
        if name == "chime.wav", !FileManager.default.fileExists(atPath: location.path) {
            guard let bundled = Bundle.main.url(forResource: "chime", withExtension: "wav") else { throw MorningError("Chime is unavailable.") }
            try FileManager.default.copyItem(at: bundled, to: location)
        }
        return location
    }
    static func next(_ hour: Int, _ minute: Int) throws -> Date {
        guard (0..<24).contains(hour), (0..<60).contains(minute),
              let date = Calendar.current.nextDate(after: Date(), matching: DateComponents(hour: hour, minute: minute),
                             matchingPolicy: .nextTime, repeatedTimePolicy: .first) else { throw MorningError("Choose a time.") }
        return date
    }
    static func schedule(_ alarm: Morning, id: UUID, at date: Date, retry: Bool = false) async throws {
        let stop = AlarmButton(text: "Check coffee", textColor: .white, systemImageName: "cup.and.saucer.fill")
        let alert = AlarmPresentation.Alert(title: "Coffee Rollcall", stopButton: stop)
        let attributes = AlarmAttributes<MorningMetadata>(presentation: AlarmPresentation(alert: alert),
            metadata: MorningMetadata(), tintColor: Color(red: 0.18, green: 0.23, blue: 0.71))
        let timing: Alarm.Schedule = alarm.daily && !retry
            ? .relative(.init(time: .init(hour: alarm.hour, minute: alarm.minute),
                repeats: .weekly([.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday])))
            : .fixed(date)
        let configuration = AlarmManager.AlarmConfiguration<MorningMetadata>(countdownDuration: nil, schedule: timing,
            attributes: attributes, stopIntent: CoffeeCheckIntent(id: alarm.id.uuidString), sound: .named(alarm.sound))
        _ = try await AlarmManager.shared.schedule(id: id, configuration: configuration)
    }
    static func enable(_ alarm: Morning) async throws {
        guard try await AlarmManager.shared.requestAuthorization() == .authorized else {
            throw MorningError("Allow alarms in Settings to schedule this wake-up.")
        }
        let url = try soundURL(alarm.sound)
        guard FileManager.default.fileExists(atPath: url.path) else { throw MorningError("Generate your sound again.") }
        var item = alarm
        item.enabled = true
        item.scheduledAt = try next(item.hour, item.minute)
        // Store the record first so an alarm intent arriving after process death can recover it.
        let old = read(item.id)
        try write(item)
        do { try await schedule(item, id: item.id, at: item.scheduledAt) }
        catch {
            if let old { try write(old) } else { defaults.removeObject(forKey: "morning." + item.id.uuidString) }
            throw error
        }
    }
    static func cancelIfScheduled(_ id: UUID) throws {
        if try AlarmManager.shared.alarms.contains(where: { $0.id == id }) { try AlarmManager.shared.cancel(id: id) }
    }
    static func begin(_ id: UUID) async throws {
        guard var item = read(id), item.enabled else { return }
        item.verificationPending = true
        let prior = item.reminder
        let reminder = UUID()
        item.reminder = reminder
        try write(item)
        if let prior { try? cancelIfScheduled(prior) }
        // The system ends the original alert when its action is tapped. Ring again if the check is abandoned.
        try await schedule(item, id: reminder, at: Date().addingTimeInterval(90), retry: true)
        if read(id)?.reminder != reminder { try cancelIfScheduled(reminder) }
    }
    static func pending() throws -> Morning? {
        let saved = all().filter(\.enabled)
        if let item = saved.first(where: \.verificationPending) { return item }
        guard AlarmManager.shared.authorizationState == .authorized else { return nil }
        let ringing = try AlarmManager.shared.alarms.filter { $0.state == .alerting }.map(\.id)
        return saved.first { ringing.contains($0.id) || $0.reminder.map(ringing.contains) == true }
    }
    static func play(_ item: Morning) throws {
        if playing == item.id, player?.isPlaying == true { return }
        let p = try AVAudioPlayer(contentsOf: soundURL(item.sound))
        try AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try AVAudioSession.sharedInstance().setActive(true)
        p.numberOfLoops = -1
        guard p.play() else { throw MorningError("Could not start the alarm sound.") }
        player = p; playing = item.id
    }
    static func finish(_ item: Morning) throws {
        if let reminder = item.reminder { try cancelIfScheduled(reminder) }
        if try AlarmManager.shared.alarms.contains(where: { $0.id == item.id && $0.state == .alerting }) {
            try AlarmManager.shared.stop(id: item.id)
        }
        var done = item
        done.verificationPending = false; done.reminder = nil; done.enabled = done.daily
        if done.daily { done.scheduledAt = try next(done.hour, done.minute) }
        try write(done)
        player?.stop(); player = nil; playing = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
    }
}
public struct CoffeeCheckIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Check coffee"
    public static var openAppWhenRun = true
    @Parameter(title: "Alarm ID") public var alarmID: String
    public init() {}
    public init(id: String) { alarmID = id }
    public func perform() async throws -> some IntentResult {
        if let id = UUID(uuidString: alarmID) { try await Clock.begin(id) }
        return .result()
    }
}
public final class MorningModule: Module {
    public func definition() -> ModuleDefinition {
        Name("Morning")
        AsyncFunction("list") { () async -> [[String: Any]] in await Clock.all().map(\.dictionary) }
        AsyncFunction("add") { (hour: Int, minute: Int, daily: Bool, sound: String, voice: String) async throws in
            let item = Morning(id: UUID(), hour: hour, minute: minute, daily: daily, sound: sound, voice: voice,
                               enabled: true, scheduledAt: Date())
            try await Clock.enable(item)
        }
        AsyncFunction("change") { (raw: String, action: String) async throws in
            guard let id = UUID(uuidString: raw), var item = await Clock.read(id) else { return }
            guard try await Clock.pending()?.id != id else { throw MorningError("Complete your coffee check first.") }
            if action == "enable" { try await Clock.enable(item); return }
            try await Clock.cancelIfScheduled(id)
            if let other = item.reminder { try await Clock.cancelIfScheduled(other) }
            if action == "delete" {
                UserDefaults.standard.removeObject(forKey: "morning." + id.uuidString)
                if item.sound != "chime.wav" { try? FileManager.default.removeItem(at: try await Clock.soundURL(item.sound)) }
            } else { item.enabled = false; try await Clock.write(item) }
        }
        AsyncFunction("active") { () async throws -> String? in
            guard let item = try await Clock.pending() else { return nil }
            if item.verificationPending { try? await Clock.play(item) }
            return item.id.uuidString
        }
        AsyncFunction("generate") { (voice: String, text: String) async throws -> String in
            var request = URLRequest(url: URL(string: "https://coffee-voice-production.up.railway.app/voice")!)
            request.httpMethod = "POST"; request.timeoutInterval = 40
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(["voice": voice, "text": text])
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200, data.count > 44,
                  data.prefix(4) == Data("RIFF".utf8) else {
                let reason = (try? JSONDecoder().decode([String:String].self, from: data))?["message"]
                throw MorningError(reason ?? "Voice generation is unavailable. Try again or choose Chime.")
            }
            let name = UUID().uuidString + ".wav"
            try data.write(to: try await Clock.soundURL(name), options: .atomic)
            return name
        }
        AsyncFunction("check") { (raw: String, uri: String) async throws -> Bool in
            guard let url = URL(string: uri), url.isFileURL else { throw MorningError("Take a new photo.") }
            defer { try? FileManager.default.removeItem(at: url) }
            guard let id = UUID(uuidString: raw), let item = try await Clock.pending(), item.id == id else {
                throw MorningError("This alarm is no longer ringing.")
            }
            let classifier = VNClassifyImageRequest()
            try VNImageRequestHandler(url: url, options: [:]).perform([classifier])
            let scores = Dictionary(uniqueKeysWithValues: (classifier.results ?? []).map { ($0.identifier, $0.confidence) })
            let coffee = scores["coffee", default: 0]
            let cup = max(scores["cup", default: 0], scores["mug", default: 0])
            guard coffee > 0.12 && cup > 0.08 else { return false }
            try await Clock.finish(item)
            return true
        }
    }
}
