package app.voicee.trainer;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VoiceeExportPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
