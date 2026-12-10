import Capacitor
import Foundation
import UIKit

/**
 * Zero-permission local file export plugin for iOS (iPhone & iPad).
 * Writes WAV recordings or JSON backups to a private temporary subfolder and
 * opens iOS's native UIActivityViewController share/save sheet so exports work
 * reliably inside Capacitor's WKWebView.
 */
@objc(VoiceeExportPlugin)
public class VoiceeExportPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VoiceeExportPlugin"
    public let jsName = "VoiceeExport"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearExportCache", returnType: CAPPluginReturnPromise)
    ]

    private static let allowedFilenameCharacters = CharacterSet(
        charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-"
    )

    private let exportQueue = DispatchQueue(label: "app.voicee.trainer.export")

    private var exportDirectoryURL: URL {
        FileManager.default.temporaryDirectory.appendingPathComponent("voicee-exports", isDirectory: true)
    }

    override public func load() {
        super.load()
        exportQueue.async { [weak self] in
            self?.purgeExportDirectory(excluding: nil)
        }
    }

    @objc public func shareFile(_ call: CAPPluginCall) {
        let rawName = call.getString("filename", "voicee-export.bin")
        guard let base64 = call.getString("base64"), !base64.isEmpty else {
            call.reject("Missing file data")
            return
        }

        exportQueue.async { [weak self] in
            guard let self = self else {
                call.reject("Export plugin is no longer active")
                return
            }

            guard let data = Data(base64Encoded: base64, options: .ignoreUnknownCharacters) else {
                call.reject("Invalid base64 file data")
                return
            }

            let safeName = self.sanitizeFilename(rawName)
            let dirURL = self.exportDirectoryURL
            let fileURL = dirURL.appendingPathComponent(safeName, isDirectory: false)
            let standardizedDir = dirURL.standardizedFileURL.path
            let standardizedFile = fileURL.standardizedFileURL.path
            guard standardizedFile.hasPrefix(standardizedDir + "/") else {
                call.reject("Invalid export filename")
                return
            }

            do {
                try FileManager.default.createDirectory(at: dirURL, withIntermediateDirectories: true, attributes: nil)
                self.purgeExportDirectory(excluding: fileURL)
                try data.write(to: fileURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])

                DispatchQueue.main.async { [weak self] in
                    guard let self = self, let rootVC = self.bridge?.viewController else {
                        self?.removeExportFile(fileURL)
                        call.reject("No active view controller available for export")
                        return
                    }

                    var presenter = rootVC
                    while let presented = presenter.presentedViewController, !presented.isBeingDismissed {
                        presenter = presented
                    }

                    if presenter.presentedViewController != nil {
                        self.removeExportFile(fileURL)
                        call.reject("Another sheet is closing; please try exporting again")
                        return
                    }

                    let activityVC = UIActivityViewController(activityItems: [fileURL], applicationActivities: nil)

                    // Required on iPadOS to prevent popover presentation crash
                    if let popover = activityVC.popoverPresentationController {
                        popover.sourceView = presenter.view
                        popover.sourceRect = CGRect(
                            x: presenter.view.bounds.midX,
                            y: presenter.view.bounds.midY,
                            width: 0,
                            height: 0
                        )
                        popover.permittedArrowDirections = []
                    }

                    activityVC.completionWithItemsHandler = { [weak self] _, _, _, activityError in
                        self?.removeExportFile(fileURL)
                        if let error = activityError {
                            call.reject("Could not export file: \(error.localizedDescription)")
                        } else {
                            call.resolve()
                        }
                    }

                    presenter.present(activityVC, animated: true, completion: nil)
                }
            } catch {
                call.reject("Could not export file: \(error.localizedDescription)")
            }
        }
    }

    @objc public func clearExportCache(_ call: CAPPluginCall) {
        exportQueue.async { [weak self] in
            self?.purgeExportDirectory(excluding: nil)
            call.resolve()
        }
    }

    private func removeExportFile(_ fileURL: URL) {
        exportQueue.async {
            try? FileManager.default.removeItem(at: fileURL)
        }
    }

    private func sanitizeFilename(_ rawName: String) -> String {
        let baseName = (rawName as NSString).lastPathComponent
        let sanitizedScalars = baseName.unicodeScalars.map { scalar -> Character in
            VoiceeExportPlugin.allowedFilenameCharacters.contains(scalar) ? Character(scalar) : "_"
        }
        let cleaned = String(sanitizedScalars)
        if cleaned.isEmpty || cleaned.hasPrefix(".") {
            return "voicee-export"
        }
        return cleaned
    }

    private func purgeExportDirectory(excluding keepURL: URL?) {
        let dirURL = exportDirectoryURL
        let fm = FileManager.default
        guard let items = try? fm.contentsOfDirectory(at: dirURL, includingPropertiesForKeys: nil) else {
            return
        }
        for item in items {
            if let keep = keepURL, item.standardizedFileURL == keep.standardizedFileURL {
                continue
            }
            try? fm.removeItem(at: item)
        }
        if keepURL == nil {
            try? fm.removeItem(at: dirURL)
        }
    }
}
