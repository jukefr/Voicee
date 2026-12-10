import AVFoundation
import Capacitor
import Foundation

/**
 * On-demand iOS AVAudioSession controller.
 * Keeps AVAudioSession out of .playAndRecord until the user actively starts the
 * microphone in Studio, so background media and Bluetooth A2DP headphones are not
 * disrupted or downgraded when launching the app, reading Guide, or playing back
 * recordings in Journal. While recording is active, .defaultToSpeaker ensures
 * loudspeaker playback (reference tones and anchor clips) works cleanly without
 * falling back to the quiet iPhone earpiece.
 */
@objc(VoiceeAudioSessionPlugin)
public class VoiceeAudioSessionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VoiceeAudioSessionPlugin"
    public let jsName = "VoiceeAudioSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "activateRecordingSession", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deactivateRecordingSession", returnType: CAPPluginReturnPromise)
    ]

    private let sessionQueue = DispatchQueue(label: "app.voicee.trainer.audiosession")
    private var isRecordingSessionActive = false

    override public func load() {
        super.load()
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleAudioInterruption(_:)),
            name: AVAudioSession.interruptionNotification,
            object: AVAudioSession.sharedInstance()
        )
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func handleAudioInterruption(_ notification: Notification) {
        guard let userInfo = notification.userInfo,
              let typeValue = userInfo[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: typeValue),
              type == .ended else {
            return
        }

        let optionsValue = userInfo[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
        let options = AVAudioSession.InterruptionOptions(rawValue: optionsValue)
        guard options.contains(.shouldResume) else {
            return
        }

        sessionQueue.async { [weak self] in
            guard let self = self, self.isRecordingSessionActive else {
                return
            }
            let session = AVAudioSession.sharedInstance()
            try? session.setCategory(
                .playAndRecord,
                mode: .default,
                options: [.defaultToSpeaker, .allowBluetooth, .allowBluetoothA2DP, .mixWithOthers]
            )
            try? session.setActive(true)
        }
    }

    @objc public func activateRecordingSession(_ call: CAPPluginCall) {
        sessionQueue.async { [weak self] in
            guard let self = self else {
                call.resolve()
                return
            }
            let session = AVAudioSession.sharedInstance()
            do {
                try session.setCategory(
                    .playAndRecord,
                    mode: .default,
                    options: [.defaultToSpeaker, .allowBluetooth, .allowBluetoothA2DP, .mixWithOthers]
                )
                try session.setActive(true)
                self.isRecordingSessionActive = true
                call.resolve()
            } catch {
                call.reject("Could not activate audio recording session: \(error.localizedDescription)")
            }
        }
    }

    @objc public func deactivateRecordingSession(_ call: CAPPluginCall) {
        sessionQueue.async { [weak self] in
            guard let self = self else {
                call.resolve()
                return
            }
            guard self.isRecordingSessionActive else {
                call.resolve()
                return
            }
            self.isRecordingSessionActive = false
            let session = AVAudioSession.sharedInstance()
            do {
                // Switch out of .playAndRecord to .playback (.mixWithOthers) so Bluetooth
                // immediately exits HFP mono back to A2DP stereo, background apps resume,
                // and Journal/Tone playback remains audible even with the iPhone silent switch on.
                try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
                try session.setActive(false, options: .notifyOthersOnDeactivation)
            } catch {
                // Ignore if WebKit playback currently holds an active audio graph
            }
            call.resolve()
        }
    }
}
