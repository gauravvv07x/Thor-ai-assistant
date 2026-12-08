package app.thor.assistant;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ThorNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
