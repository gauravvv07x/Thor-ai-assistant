package app.thor.assistant;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.StatFs;
import android.provider.Settings;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@CapacitorPlugin(name = "ThorNative")
public class ThorNativePlugin extends Plugin {

    private static final int REQ_PERMISSIONS = 9042;
    private static ThorNativePlugin instance;
    private PluginCall pendingPermissionCall;

    @Override
    public void load() {
        instance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
        super.handleOnDestroy();
    }

    static void notifyPermissionResult(int requestCode, String[] permissions, int[] grantResults) {
        ThorNativePlugin plugin = instance;
        if (plugin != null) plugin.finishPermissionRequest(requestCode);
    }

    private void finishPermissionRequest(int requestCode) {
        if (requestCode != REQ_PERMISSIONS || pendingPermissionCall == null) return;
        JSObject ret = new JSObject();
        for (Map.Entry<String, String> entry : permissionStatus().entrySet()) {
            ret.put(entry.getKey(), entry.getValue());
        }
        pendingPermissionCall.resolve(ret);
        pendingPermissionCall.setKeepAlive(false);
        pendingPermissionCall = null;
    }

    private String[] runtimePermissions() {
        List<String> perms = new ArrayList<>();
        perms.add(Manifest.permission.RECORD_AUDIO);
        perms.add(Manifest.permission.CAMERA);
        if (Build.VERSION.SDK_INT >= 33) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS);
            perms.add(Manifest.permission.READ_MEDIA_IMAGES);
            perms.add(Manifest.permission.READ_MEDIA_VIDEO);
            perms.add(Manifest.permission.READ_MEDIA_AUDIO);
        } else {
            perms.add(Manifest.permission.READ_EXTERNAL_STORAGE);
        }
        return perms.toArray(new String[0]);
    }

    private Map<String, String> permissionStatus() {
        Map<String, String> map = new LinkedHashMap<>();
        for (String perm : runtimePermissions()) {
            map.put(perm, statusOf(perm));
        }
        return map;
    }

    private String statusOf(String perm) {
        Context ctx = getContext();
        boolean granted = ContextCompat.checkSelfPermission(ctx, perm) == PackageManager.PERMISSION_GRANTED;
        if (granted) return "granted";
        try {
            if (getActivity() != null && ActivityCompat.shouldShowRequestPermissionRationale(getActivity(), perm)) {
                return "denied";
            }
        } catch (Exception ignored) {
        }
        return "prompt";
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        JSObject ret = new JSObject();
        for (Map.Entry<String, String> entry : permissionStatus().entrySet()) {
            ret.put(entry.getKey(), entry.getValue());
        }
        ret.put("notificationAccess", hasNotificationAccess());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (getActivity() == null) {
            call.reject("No activity available");
            return;
        }
        List<String> needed = new ArrayList<>();
        for (String perm : runtimePermissions()) {
            if (ContextCompat.checkSelfPermission(getContext(), perm) != PackageManager.PERMISSION_GRANTED) {
                needed.add(perm);
            }
        }
        if (needed.isEmpty()) {
            JSObject ret = new JSObject();
            for (Map.Entry<String, String> entry : permissionStatus().entrySet()) {
                ret.put(entry.getKey(), entry.getValue());
            }
            call.resolve(ret);
            return;
        }
        pendingPermissionCall = call;
        call.setKeepAlive(true);
        ActivityCompat.requestPermissions(getActivity(), needed.toArray(new String[0]), REQ_PERMISSIONS);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Couldn't open app settings", e);
        }
    }

    private boolean hasNotificationAccess() {
        Context ctx = getContext();
        try {
            if (NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.getPackageName())) {
                return true;
            }
        } catch (Exception ignored) {
        }
        String flat = Settings.Secure.getString(ctx.getContentResolver(), "enabled_notification_listeners");
        if (flat == null) return false;
        String expected = new ComponentName(ctx, ThorNotificationListener.class).flattenToString();
        return flat.contains(ctx.getPackageName()) || flat.contains(expected);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        ret.put("platform", "android");
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        ret.put("model", Build.MANUFACTURER + " " + Build.MODEL);
        ret.put("notificationAccess", hasNotificationAccess());
        ret.put("listenerRunning", ThorNotificationListener.isConnected());
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Couldn't open notification settings", e);
        }
    }

    @PluginMethod
    public void getNotifications(PluginCall call) {
        int limit = call.getInt("limit", 30);
        JSONArray array = ThorNotificationListener.snapshot(limit);
        JSArray out = new JSArray();
        for (int i = 0; i < array.length(); i++) {
            try {
                out.put(new JSObject(array.getJSONObject(i).toString()));
            } catch (JSONException ignored) {
            }
        }
        JSObject ret = new JSObject();
        ret.put("notifications", out);
        ret.put("granted", hasNotificationAccess());
        call.resolve(ret);
    }

    @PluginMethod
    public void clearNotifications(PluginCall call) {
        ThorNotificationListener.clearAll();
        call.resolve();
    }

    @PluginMethod
    public void dial(PluginCall call) {
        String number = call.getString("number", "");
        if (number.isEmpty()) {
            call.reject("A phone number is required");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(number)));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Couldn't open the dialer", e);
        }
    }

    @PluginMethod
    public void sendSms(PluginCall call) {
        String number = call.getString("number", "");
        String body = call.getString("body", "");
        if (number.isEmpty()) {
            call.reject("A phone number is required");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(number)));
            if (!body.isEmpty()) intent.putExtra("sms_body", body);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Couldn't open messages", e);
        }
    }

    @PluginMethod
    public void getDeviceStats(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();

        BatteryManager bm = (BatteryManager) ctx.getSystemService(Context.BATTERY_SERVICE);
        int level = bm != null ? bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) : -1;
        ret.put("batteryLevel", level);
        ret.put("charging", bm != null && bm.isCharging());

        ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
        boolean online = false;
        String type = "offline";
        if (cm != null && cm.getActiveNetwork() != null) {
            NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
            if (caps != null) {
                online = true;
                if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) type = "wifi";
                else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) type = "cellular";
                else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) type = "ethernet";
                else type = "connected";
            }
        }
        ret.put("online", online);
        ret.put("networkType", type);

        try {
            StatFs stat = new StatFs(ctx.getFilesDir().getPath());
            long total = stat.getTotalBytes();
            long free = stat.getAvailableBytes();
            ret.put("storageTotal", total);
            ret.put("storageUsed", total - free);
        } catch (Exception ignored) {
        }

        ret.put("model", Build.MANUFACTURER + " " + Build.MODEL);
        ret.put("androidVersion", Build.VERSION.RELEASE);
        call.resolve(ret);
    }
}
