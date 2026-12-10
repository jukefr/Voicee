package app.voicee.trainer;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Zero-permission local file export plugin for Android and GrapheneOS.
 * Writes WAV recordings or JSON backups strictly inside the private cache
 * exports subfolder and opens Android's native share/save chooser via
 * FileProvider without requesting external storage or network permissions.
 */
@CapacitorPlugin(name = "VoiceeExport")
public class VoiceeExportPlugin extends Plugin {

    private static final String EXPORT_SUBDIR = "exports";
    private final Object exportLock = new Object();

    @Override
    public void load() {
        super.load();
        Context context = getContext();
        if (context != null) {
            synchronized (exportLock) {
                purgeExportDirectory(new File(context.getCacheDir(), EXPORT_SUBDIR), null);
            }
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        Context context = getContext();
        Activity activity = getActivity();
        if (context == null || activity == null || activity.isFinishing() || activity.isDestroyed()) {
            call.reject("App activity is not ready to export files");
            return;
        }

        String rawName = call.getString("filename", "voicee-export.bin");
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String base64 = call.getString("base64");

        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing file data");
            return;
        }

        if (rawName == null || rawName.trim().isEmpty()) {
            rawName = "voicee-export.bin";
        }
        if (mimeType == null || mimeType.trim().isEmpty()) {
            mimeType = "application/octet-stream";
        }

        // Extract basename and sanitize filename to prevent path traversal
        String baseName = new File(rawName).getName();
        String safeName = baseName.replaceAll("[^A-Za-z0-9._-]", "_");
        if (safeName.isEmpty() || safeName.startsWith(".")) {
            safeName = "voicee-export";
        }

        try {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            File exportDir = new File(context.getCacheDir(), EXPORT_SUBDIR);
            File outFile;
            synchronized (exportLock) {
                if (!exportDir.exists() && !exportDir.mkdirs()) {
                    call.reject("Could not create local export cache");
                    return;
                }

                outFile = new File(exportDir, safeName);
                String canonicalDir = exportDir.getCanonicalPath();
                String canonicalFile = outFile.getCanonicalPath();
                if (!canonicalFile.startsWith(canonicalDir + File.separator)) {
                    call.reject("Invalid export filename");
                    return;
                }

                // Remove stale cached exports from previous shares so old clips do not linger
                purgeExportDirectory(exportDir, outFile);

                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(data);
                    fos.flush();
                }
            }

            Uri uri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                outFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, uri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, safeName);
            shareIntent.setClipData(ClipData.newRawUri(safeName, uri));
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, "Export " + safeName);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            final File writtenFile = outFile;
            activity.runOnUiThread(() -> {
                Activity current = getActivity();
                if (current == null || current.isFinishing() || current.isDestroyed()) {
                    deleteQuietly(writtenFile);
                    call.reject("App activity closed before export sheet opened");
                    return;
                }
                try {
                    current.startActivity(chooser);
                    call.resolve();
                } catch (ActivityNotFoundException err) {
                    deleteQuietly(writtenFile);
                    call.reject("No app is available on this device to save or share this file");
                }
            });
        } catch (IllegalArgumentException | IOException err) {
            call.reject("Could not export file: " + err.getMessage());
        }
    }

    @PluginMethod
    public void clearExportCache(PluginCall call) {
        Context context = getContext();
        if (context != null) {
            synchronized (exportLock) {
                purgeExportDirectory(new File(context.getCacheDir(), EXPORT_SUBDIR), null);
            }
        }
        call.resolve();
    }

    private void deleteQuietly(File file) {
        synchronized (exportLock) {
            if (file != null && file.isFile()) {
                //noinspection ResultOfMethodCallIgnored
                file.delete();
            }
        }
    }

    private void purgeExportDirectory(File exportDir, File keepFile) {
        if (!exportDir.exists() || !exportDir.isDirectory()) {
            return;
        }
        File[] files = exportDir.listFiles();
        if (files == null) {
            return;
        }
        String keepPath = keepFile != null ? keepFile.getAbsolutePath() : null;
        for (File file : files) {
            if (keepPath != null && file.getAbsolutePath().equals(keepPath)) {
                continue;
            }
            if (file.isFile()) {
                //noinspection ResultOfMethodCallIgnored
                file.delete();
            }
        }
    }
}
