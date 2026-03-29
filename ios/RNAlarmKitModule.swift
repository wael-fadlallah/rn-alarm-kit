import AVFoundation
import ActivityKit
import AlarmKit
import AppIntents
import ExpoModulesCore
import SwiftUI

@available(iOS 26.0, *)
struct AlarmActivityMetadata: AlarmMetadata, Codable, Hashable, Sendable {
  var title: String
  var subtitle: String?
  var alarmTime: String  // Formatted time like '7:30 AM'

  init(title: String, subtitle: String? = nil, alarmTime: String) {
    self.title = title
    self.subtitle = subtitle
    self.alarmTime = alarmTime
  }
}

@available(iOS 26.0, *)
public struct AlarmDismissedIntent: LiveActivityIntent {
  public static var title: LocalizedStringResource = "Alarm Dismissed"
  public static var openAppWhenRun: Bool = true

  @Parameter(title: "alarmID")
  public var alarmIdentifier: String

  public init() {
    self.alarmIdentifier = ""
  }

  public init(alarmIdentifier: String) {
    self.alarmIdentifier = alarmIdentifier
  }

  public func perform() async throws -> some IntentResult {
    // Persist the dismissed alarm ID so it survives cold start.
    // On cold start, the intent may fire before the Expo module's
    // OnCreate registers the NSNotification observer, causing the
    // notification to be lost. OnCreate checks this key as a fallback.
    UserDefaults.standard.set(alarmIdentifier, forKey: "RNAlarmKit.pendingDismissedAlarmId")

    NotificationCenter.default.post(
      name: NSNotification.Name("AlarmDismissed"),
      object: nil,
      userInfo: ["alarmID": alarmIdentifier]
    )
    return .result()
  }
}

@available(iOS 26.0, *)
public class RNAlarmKitModule: Module {
  let alarmManager = AlarmManager.shared
  private var notificationObserver: NSObjectProtocol?
  private var alarmUpdatesTask: Task<Void, Never>?
  private var alertingAlarmIds: Set<String> = []
  private var audioPlayer: AVAudioPlayer?
  private var hasListeners: Bool = false
  private var pendingEvents: [(name: String, body: [String: Any])] = []

  public func definition() -> ModuleDefinition {
    Name("RNAlarmKit")

    Events("onAlarmDismissed", "onAlarmFired")

    OnStartObserving {
      DispatchQueue.main.async {
        self.hasListeners = true
        let eventsToReplay = self.pendingEvents
        self.pendingEvents.removeAll()
        for event in eventsToReplay {
          self.sendEvent(event.name, event.body)
        }
      }
    }

    OnStopObserving {
      DispatchQueue.main.async {
        self.hasListeners = false
      }
    }

    OnCreate {
      // Check for a dismiss event that fired before this observer was set up
      // (cold start: AlarmDismissedIntent.perform() can run before OnCreate)
      if let pendingId = UserDefaults.standard.string(forKey: "RNAlarmKit.pendingDismissedAlarmId") {
        UserDefaults.standard.removeObject(forKey: "RNAlarmKit.pendingDismissedAlarmId")
        self.emitEvent("onAlarmDismissed", ["alarmId": pendingId])
      }

      // Listen for alarm dismissed notifications from the AppIntent
      self.notificationObserver = NotificationCenter.default.addObserver(
        forName: NSNotification.Name("AlarmDismissed"),
        object: nil,
        queue: .main
      ) { [weak self] notification in
        if let alarmID = notification.userInfo?["alarmID"] as? String {
          // Clear the persisted ID since we handled it via the notification
          UserDefaults.standard.removeObject(forKey: "RNAlarmKit.pendingDismissedAlarmId")
          self?.emitEvent(
            "onAlarmDismissed",
            [
              "alarmId": alarmID
            ])
        }
      }

      self.alarmUpdatesTask = Task { [weak self] in
        guard let self = self else { return }
        for await alarms in self.alarmManager.alarmUpdates {
          if Task.isCancelled { break }

          let oldAlertingIds = self.alertingAlarmIds
          var currentlyAlerting = Set<String>()

          for alarm in alarms {
            let alarmIdString = alarm.id.uuidString

            if case .alerting = alarm.state {
              currentlyAlerting.insert(alarmIdString)

              if !oldAlertingIds.contains(alarmIdString) {
                DispatchQueue.main.async {
                  // self.playAlarmSound(for: alarmIdString) // TODO: uncomment this later when sound playback is working as expected
                  self.emitEvent(
                    "onAlarmFired",
                    [
                      "alarmId": alarmIdString
                    ])
                }
              }
            }
          }

          let stoppedAlerting = oldAlertingIds.subtracting(currentlyAlerting)
          if !stoppedAlerting.isEmpty {
            DispatchQueue.main.async {
              self.stopAlarmSound()
            }
          }

          self.alertingAlarmIds = currentlyAlerting
        }
      }
    }

    OnDestroy {
      self.stopAlarmSound()
      if let observer = self.notificationObserver {
        NotificationCenter.default.removeObserver(observer)
      }
      self.alarmUpdatesTask?.cancel()
      self.alarmUpdatesTask = nil
      self.alertingAlarmIds.removeAll()
    }

    Function("stopSound") {
      self.stopAlarmSound()
    }

    AsyncFunction("requestAuthorization") {
      do {
        let state = try await alarmManager.requestAuthorization()
        return state == .authorized
      } catch {
        print("Error requesting authorization: \(error)")
        return false
      }
    }

    AsyncFunction("scheduleAlarm") {
      (hour: Int, minute: Int, repeatDays: [Int]?, config: [String: String]) in
      do {
        let id = UUID()
        let title = config["title"] ?? "Alarm"
        let subtitle = config["subtitle"]
        let stopButtonText = config["stopButtonText"] ?? "Stop"
        let textColorHex = config["textColor"] ?? "#0000FF"
        let tintColorHex = config["tintColor"] ?? "#FF0000"
        let dismissIntent = AlarmDismissedIntent(alarmIdentifier: id.uuidString)

        let textColor = colorFromHex(textColorHex)
        let tintColor = colorFromHex(tintColorHex)

        let titleResource = LocalizedStringResource(stringLiteral: title)
        let stopButtonTextResource = LocalizedStringResource(stringLiteral: stopButtonText)

        // Format the alarm time for display in Dynamic Island
        var alarmDateComponents = DateComponents()
        alarmDateComponents.hour = hour
        alarmDateComponents.minute = minute
        let calendar = Calendar.current
        let alarmDate = calendar.date(from: alarmDateComponents) ?? Date()

        let timeFormatter = DateFormatter()
        timeFormatter.dateStyle = .none
        timeFormatter.timeStyle = .short
        let alarmTimeString = timeFormatter.string(from: alarmDate)

        // Create metadata with Dynamic Island content
        let metadata = AlarmActivityMetadata(
          title: title,
          subtitle: subtitle,
          alarmTime: alarmTimeString
        )

        let attributes = AlarmAttributes(
          presentation: AlarmPresentation(
            alert: AlarmPresentation.Alert(
              title: titleResource,
              stopButton: AlarmButton(
                text: stopButtonTextResource,
                textColor: textColor,
                systemImageName: "stop.circle"
              )
            )
          ),
          metadata: metadata,
          tintColor: tintColor
        )

        let time = Alarm.Schedule.Relative.Time(
          hour: hour,
          minute: minute
        )
        let cadence: Alarm.Schedule.Relative.Recurrence =
          (repeatDays != nil && !repeatDays!.isEmpty)
          ? .weekly(weekdayFromInt(days: repeatDays!))
          : .never

        let schedule = Alarm.Schedule.relative(
          .init(
            time: time,
            repeats: cadence
          ))

        let alarmSound: AlertConfiguration.AlertSound = resolveAlarmSound(
          soundName: config["soundName"])

        let alarmConfiguration = AlarmManager.AlarmConfiguration(
          schedule: schedule,
          attributes: attributes,
          stopIntent: dismissIntent,
          secondaryIntent: dismissIntent,
          sound: alarmSound
        )

        let alarm = try await alarmManager.schedule(id: id, configuration: alarmConfiguration)
        print(alarm.schedule.debugDescription)
        saveAlarmConfig(
          id: alarm.id.uuidString, hour: hour, minute: minute, repeatDays: repeatDays ?? [],
          config: config)
        return alarm.id.uuidString
      } catch {
        print("Error scheduling alarm: \(error)")
        throw error
      }
    }

    Function("listAlarms") {
      do {
        let alarms = try alarmManager.alarms
        return alarms.map { alarmToDict($0) }
      } catch {
        print("Error listing alarms: \(error)")
        throw error
      }
    }

    AsyncFunction("getAlarm") { (alarmId: String) -> [String: String]? in
      guard let uuid = UUID(uuidString: alarmId) else {
        return nil
      }

      let alarms = try alarmManager.alarms
      if let alarm = alarms.first(where: { $0.id == uuid }) {
        return alarmToDict(alarm)
      }
      return nil
    }

    Function("cancelAllAlarms") {
      do {
        let alarms = try alarmManager.alarms
        var cancelledCount = 0

        for alarm in alarms {
          try alarmManager.cancel(id: alarm.id)
          cancelledCount += 1
        }
        UserDefaults.standard.removeObject(forKey: "RNAlarmKit.alarmConfigs")
        return ["success": true, "cancelledCount": cancelledCount]
      } catch {
        print("Error clearing alarms: \(error)")
        throw error
      }
    }

    AsyncFunction("cancelAlarm") { (alarmId: String) in
      guard let uuid = UUID(uuidString: alarmId) else {
        throw NSError(
          domain: "RNAlarmKit", code: 1,
          userInfo: [NSLocalizedDescriptionKey: "Invalid UUID string"])
      }
      do {
        try alarmManager.cancel(id: uuid)
        removeAlarmConfig(id: uuid.uuidString)
        return ["success": true]
      } catch {
        print("Error cancelling alarm: \(error)")
        throw error
      }
    }

    AsyncFunction("updateAlarm") { (alarmId: String, hour: Int, minute: Int, repeatDays: [Int]?) in
      do {
        guard let uuid = UUID(uuidString: alarmId) else {
          throw NSError(
            domain: "RNAlarmKit", code: 1,
            userInfo: [NSLocalizedDescriptionKey: "Invalid UUID: \(alarmId)"])
        }
        guard let stored = loadAlarmConfig(id: alarmId) else {
          throw NSError(
            domain: "RNAlarmKit", code: 2,
            userInfo: [NSLocalizedDescriptionKey: "No stored config for alarm: \(alarmId)"])
        }

        let existingAlarms = try alarmManager.alarms
        guard existingAlarms.contains(where: { $0.id == uuid }) else {
          removeAlarmConfig(id: alarmId)
          throw NSError(
            domain: "RNAlarmKit", code: 3,
            userInfo: [NSLocalizedDescriptionKey: "Alarm \(alarmId) no longer exists"])
        }

        // Cancel the existing alarm before rescheduling
        try alarmManager.cancel(id: uuid)
        let title = stored["title"] as? String ?? "Alarm"
        let subtitle = stored["subtitle"] as? String
        let stopButtonText = stored["stopButtonText"] as? String ?? "Stop"
        let textColor = colorFromHex(stored["textColor"] as? String ?? "#0000FF")
        let tintColor = colorFromHex(stored["tintColor"] as? String ?? "#FF0000")
        let dismissIntent = AlarmDismissedIntent(alarmIdentifier: uuid.uuidString)

        var alarmDateComponents = DateComponents()
        alarmDateComponents.hour = hour
        alarmDateComponents.minute = minute
        let alarmDate = Calendar.current.date(from: alarmDateComponents) ?? Date()
        let timeFormatter = DateFormatter()
        timeFormatter.dateStyle = .none
        timeFormatter.timeStyle = .short

        let metadata = AlarmActivityMetadata(
          title: title,
          subtitle: subtitle,
          alarmTime: timeFormatter.string(from: alarmDate)
        )
        let attributes = AlarmAttributes(
          presentation: AlarmPresentation(
            alert: AlarmPresentation.Alert(
              title: LocalizedStringResource(stringLiteral: title),
              stopButton: AlarmButton(
                text: LocalizedStringResource(stringLiteral: stopButtonText),
                textColor: textColor,
                systemImageName: "stop.circle"
              )
            )
          ),
          metadata: metadata,
          tintColor: tintColor
        )

        let days = repeatDays ?? []
        let cadence: Alarm.Schedule.Relative.Recurrence =
          days.isEmpty
          ? .never
          : .weekly(weekdayFromInt(days: days))
        let schedule = Alarm.Schedule.relative(
          .init(
            time: .init(hour: hour, minute: minute),
            repeats: cadence
          ))
        let alarmSound: AlertConfiguration.AlertSound = resolveAlarmSound(
          soundName: stored["soundName"] as? String)

        let configuration = AlarmManager.AlarmConfiguration(
          schedule: schedule,
          attributes: attributes,
          stopIntent: dismissIntent,
          secondaryIntent: dismissIntent,
          sound: alarmSound
        )

        // Retry schedule with increasing delays — AlarmKit may not
        // release the cancelled ID from internal state immediately
        var updated: Alarm?
        let delays: [UInt64] = [100_000_000, 250_000_000, 500_000_000]  // 100ms, 250ms, 500ms
        for (index, delay) in delays.enumerated() {
          do {
            try await Task.sleep(nanoseconds: delay)
            updated = try await alarmManager.schedule(id: uuid, configuration: configuration)
            break
          } catch {
            if index == delays.count - 1 { throw error }
          }
        }
        guard let updated = updated else {
          throw NSError(
            domain: "RNAlarmKit", code: 4,
            userInfo: [NSLocalizedDescriptionKey: "Failed to reschedule alarm after retries"])
        }

        var updatedStored = stored
        updatedStored["hour"] = hour
        updatedStored["minute"] = minute
        updatedStored["repeatDays"] = days
        let defaults = UserDefaults.standard
        var all = defaults.dictionary(forKey: "RNAlarmKit.alarmConfigs") ?? [:]
        all[uuid.uuidString] = updatedStored
        defaults.set(all, forKey: "RNAlarmKit.alarmConfigs")

        return updated.id.uuidString
      } catch {
        print("Error updating alarm: \(error)")
        throw error
      }
    }

  }

  private func alarmToDict(_ alarm: Alarm) -> [String: String] {
    var scheduleInfo = "N/A"

    if case .relative(let relativeSchedule) = alarm.schedule {
      let hour = relativeSchedule.time.hour
      let minute = relativeSchedule.time.minute
      let timeString = String(format: "%02d:%02d", hour, minute)

      switch relativeSchedule.repeats {
      case .never:
        scheduleInfo = "\(timeString) (Once)"
      case .weekly(let weekdays):
        let dayNames = weekdays.map { weekdayToString($0) }.joined(separator: ", ")
        scheduleInfo = "\(timeString) (\(dayNames))"
      @unknown default:
        scheduleInfo = timeString
      }
    }

    return [
      "id": alarm.id.uuidString,
      "state": String(describing: alarm.state),
      "scheduledTime": scheduleInfo,
    ]
  }

  private func weekdayToString(_ weekday: Locale.Weekday) -> String {
    switch weekday {
    case .sunday: return "Sun"
    case .monday: return "Mon"
    case .tuesday: return "Tue"
    case .wednesday: return "Wed"
    case .thursday: return "Thu"
    case .friday: return "Fri"
    case .saturday: return "Sat"
    @unknown default: return "Unknown"
    }
  }

  private func weekdayFromInt(days: [Int]) -> [Locale.Weekday] {
    if !days.isEmpty {
      let weekdays = days.compactMap { day -> Locale.Weekday? in
        switch day {
        case 1: return .sunday
        case 2: return .monday
        case 3: return .tuesday
        case 4: return .wednesday
        case 5: return .thursday
        case 6: return .friday
        case 7: return .saturday
        default: return nil
        }
      }
      return weekdays
    }
    return []
  }

  private func saveAlarmConfig(
    id: String, hour: Int, minute: Int, repeatDays: [Int], config: [String: String]
  ) {
    let defaults = UserDefaults.standard
    var stored = defaults.dictionary(forKey: "RNAlarmKit.alarmConfigs") ?? [:]
    var entry: [String: Any] = [
      "hour": hour,
      "minute": minute,
      "repeatDays": repeatDays,
      "title": config["title"] ?? "Alarm",
      "stopButtonText": config["stopButtonText"] ?? "Stop",
      "textColor": config["textColor"] ?? "#0000FF",
      "tintColor": config["tintColor"] ?? "#FF0000",
    ]
    if let subtitle = config["subtitle"] { entry["subtitle"] = subtitle }
    if let soundName = config["soundName"] { entry["soundName"] = soundName }
    stored[id] = entry
    defaults.set(stored, forKey: "RNAlarmKit.alarmConfigs")
  }

  private func loadAlarmConfig(id: String) -> [String: Any]? {
    let stored = UserDefaults.standard.dictionary(forKey: "RNAlarmKit.alarmConfigs") ?? [:]
    return stored[id] as? [String: Any]
  }

  private func removeAlarmConfig(id: String) {
    let defaults = UserDefaults.standard
    var stored = defaults.dictionary(forKey: "RNAlarmKit.alarmConfigs") ?? [:]
    stored.removeValue(forKey: id)
    defaults.set(stored, forKey: "RNAlarmKit.alarmConfigs")
  }

  private func resolveAlarmSound(soundName: String?) -> AlertConfiguration.AlertSound {
    guard let soundName = soundName, !soundName.isEmpty else {
      return .default
    }
    // Try to find the actual file in the bundle to get the full filename with extension
    let extensions = ["wav", "mp3", "m4a", "caf", "aiff"]
    for ext in extensions {
      if Bundle.main.url(forResource: soundName, withExtension: ext) != nil {
        return .named("\(soundName).\(ext)")
      }
    }
    // If not found with extensions, try the name as-is (might already include extension)
    return .named(soundName)
  }

  private func playAlarmSound(for alarmId: String) {
    print("playAlarmSound has been called")
    guard let config = loadAlarmConfig(id: alarmId),
      let soundName = config["soundName"] as? String,
      !soundName.isEmpty
    else { return }

    let extensions = ["wav", "mp3", "m4a"]
    var soundURL: URL?
    for ext in extensions {
      if let url = Bundle.main.url(forResource: soundName, withExtension: ext) {
        soundURL = url
        break
      }
    }
    guard let url = soundURL else {
      print("RNAlarmKit: Audio file '\(soundName)' not found in bundle")
      return
    }

    do {
      try AVAudioSession.sharedInstance().setCategory(
        .playback, mode: .default, options: [.duckOthers])
      try AVAudioSession.sharedInstance().setActive(true)
      let player = try AVAudioPlayer(contentsOf: url)
      player.numberOfLoops = -1
      player.volume = 1.0
      player.play()
      self.audioPlayer = player
    } catch {
      print("RNAlarmKit: Error playing alarm sound: \(error)")
    }
  }

  private func emitEvent(_ name: String, _ body: [String: Any]) {
    if hasListeners {
      self.sendEvent(name, body)
    } else {
      pendingEvents.append((name: name, body: body))
    }
  }

  private func stopAlarmSound() {
    audioPlayer?.stop()
    audioPlayer = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }

  private func colorFromHex(_ hex: String) -> Color {
    var hexSanitized = hex.trimmingCharacters(in: .whitespacesAndNewlines)
    hexSanitized = hexSanitized.replacingOccurrences(of: "#", with: "")

    var rgb: UInt64 = 0
    Scanner(string: hexSanitized).scanHexInt64(&rgb)

    let red = Double((rgb & 0xFF0000) >> 16) / 255.0
    let green = Double((rgb & 0x00FF00) >> 8) / 255.0
    let blue = Double(rgb & 0x0000FF) / 255.0

    return Color(red: red, green: green, blue: blue)
  }
}
