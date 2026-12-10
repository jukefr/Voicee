import Capacitor
import UIKit

@objc(VoiceeBridgeViewController)
class VoiceeBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(VoiceeExportPlugin())
        bridge?.registerPluginInstance(VoiceeAudioSessionPlugin())
    }
}
