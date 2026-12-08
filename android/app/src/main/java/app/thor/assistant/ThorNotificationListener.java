package app.thor.assistant;

import android.app.Notification;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayDeque;
import java.util.Deque;

public class ThorNotificationListener extends NotificationListenerService {

    private static final int MAX_EVENTS = 60;
    private static final Deque<JSONObject> RECENT = new ArrayDeque<>();
    private static ThorNotificationListener instance;

    public static ThorNotificationListener getInstance() {
        return instance;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
    }

    @Override
    public void onDestroy() {
        if (instance == this) instance = null;
        super.onDestroy();
    }

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        instance = this;
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return;
        String pkg = sbn.getPackageName();
        if (pkg == null || pkg.equals(getPackageName())) return;

        Bundle extras = sbn.getNotification().extras;
        if (extras == null) return;

        CharSequence titleCs = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textCs = extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigCs = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        String title = titleCs == null ? "" : titleCs.toString().trim();
        String text = textCs == null ? "" : textCs.toString().trim();
        if (text.isEmpty() && bigCs != null) text = bigCs.toString().trim();
        if (title.isEmpty() && text.isEmpty()) return;

        JSONObject event = new JSONObject();
        try {
            event.put("id", pkg + ":" + sbn.getId() + ":" + sbn.getPostTime());
            event.put("packageName", pkg);
            event.put("app", appLabel(pkg));
            event.put("title", title);
            event.put("text", text);
            event.put("at", sbn.getPostTime());
            event.put("ongoing", (sbn.getNotification().flags & Notification.FLAG_ONGOING_EVENT) != 0);
        } catch (JSONException e) {
            return;
        }

        synchronized (RECENT) {
            RECENT.addFirst(event);
            while (RECENT.size() > MAX_EVENTS) RECENT.removeLast();
        }
    }

    private String appLabel(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            return pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
        } catch (Exception e) {
            return pkg;
        }
    }

    public static JSONArray snapshot(int limit) {
        JSONArray out = new JSONArray();
        synchronized (RECENT) {
            int i = 0;
            for (JSONObject item : RECENT) {
                if (i++ >= limit) break;
                out.put(item);
            }
        }
        return out;
    }

    public static void clearAll() {
        synchronized (RECENT) {
            RECENT.clear();
        }
    }

    public static boolean isConnected() {
        return instance != null;
    }
}
