package app.sendit;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.Map;

/**
 * Keeps the live connection open while SendIt is in the background, so a new message
 * arrives as a notification instead of waiting for the app to be opened again.
 *
 * Android's own push channel (Firebase Cloud Messaging) needs a Firebase project on the
 * account that publishes the app, which is not available; this is the part that works
 * without it. One low-importance ongoing notification says the connection is up, and each
 * conversation gets its own message notification on top of it.
 */
public class PushService extends Service implements Realtime.Listener {
    public static final String CHANNEL_LINK = "sendit_link";
    public static final String CHANNEL_MESSAGES = "sendit_messages";
    private static final int ONGOING_ID = 7101;

    /** The thread on screen right now: its messages are read, not announced. */
    static volatile String activeConversationId = null;

    private final Map<String, String> titles = new HashMap<>();
    private final Map<String, String> names = new HashMap<>();

    public static void start(Context c) {
        if (c == null || new Session(c).token() == null) return;
        Intent intent = new Intent(c, PushService.class);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(intent);
            else c.startService(intent);
        } catch (Exception ignored) {
            // A background start can be refused; the app still notifies while it is open.
        }
    }

    public static void stop(Context c) {
        if (c != null) c.stopService(new Intent(c, PushService.class));
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null && Build.VERSION.SDK_INT >= 26) {
            NotificationChannel link = new NotificationChannel(CHANNEL_LINK, "Connection",
                    NotificationManager.IMPORTANCE_MIN);
            link.setShowBadge(false);
            link.setDescription("Keeps SendIt reachable for new messages.");
            nm.createNotificationChannel(link);

            NotificationChannel messages = new NotificationChannel(CHANNEL_MESSAGES, "Messages",
                    NotificationManager.IMPORTANCE_HIGH);
            messages.setDescription("New messages from your conversations.");
            messages.enableVibration(true);
            nm.createNotificationChannel(messages);
        }

        Intent open = new Intent(this, ConversationsActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification ongoing = new NotificationCompat.Builder(this, CHANNEL_LINK)
                .setSmallIcon(R.drawable.ic_dove)
                .setContentTitle("SendIt")
                .setContentText("Listening for new messages")
                .setOngoing(true)
                .setShowWhen(false)
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setContentIntent(tap)
                .build();
        startForeground(ONGOING_ID, ongoing);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (new Session(this).token() == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        Realtime rt = Realtime.get();
        rt.addListener(this);
        rt.connect(Api.get(this).base(), Api.get(this).token());
        refreshDirectory();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        Realtime.get().removeListener(this);
        super.onDestroy();
    }

    /* ---------------------------------------------------------- directory */

    /** Conversation titles and member names, so a notification can say who and where. */
    private void refreshDirectory() {
        new Thread(() -> {
            try {
                JSONArray convs = Api.get(this).conversations().optJSONArray("conversations");
                if (convs == null) return;
                synchronized (titles) {
                    titles.clear();
                    names.clear();
                    for (int i = 0; i < convs.length(); i++) {
                        JSONObject conv = convs.optJSONObject(i);
                        if (conv == null) continue;
                        String id = conv.optString("id");
                        titles.put(id, conv.optString("title", "Conversation"));
                        JSONArray members = conv.optJSONArray("members");
                        if (members == null) continue;
                        for (int m = 0; m < members.length(); m++) {
                            JSONObject member = members.optJSONObject(m);
                            if (member != null) names.put(member.optString("id"), member.optString("displayName"));
                        }
                    }
                }
            } catch (Exception ignored) { }
        }).start();
    }

    /* ------------------------------------------------------------ realtime */

    @Override
    public void onMessage(JSONObject message) {
        if (message == null) return;
        String convId = message.optString("conversationId");
        if (convId.equals(activeConversationId)) return;
        if (new Session(this).userId().equals(message.optString("senderId"))) return;

        String title;
        String sender;
        synchronized (titles) {
            title = titles.get(convId);
            sender = names.get(message.optString("senderId"));
        }
        if (title == null) {
            title = "SendIt";
            refreshDirectory();
        }
        String body = preview(message);
        if (sender != null && !sender.isEmpty()) body = sender + ": " + body;
        notify(convId, title, body);
    }

    private static String preview(JSONObject message) {
        String type = message.optString("type", "text");
        if ("image".equals(type)) return "Photo";
        if ("voice".equals(type)) return "Voice message";
        String text = message.optString("text", "");
        return text.length() > 140 ? text.substring(0, 137) + "..." : text;
    }

    private void notify(String convId, String title, String body) {
        Intent intent = new Intent(this, ChatActivity.class);
        intent.putExtra("conversationId", convId);
        intent.putExtra("title", title);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(this, convId.hashCode(), intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification n = new NotificationCompat.Builder(this, CHANNEL_MESSAGES)
                .setSmallIcon(R.drawable.ic_dove)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setColor(Theme.ACCENT)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setContentIntent(tap)
                .build();
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.notify(convId, convId.hashCode(), n);
    }

    @Override public void onMessageUpdated(JSONObject message) { }
    @Override public void onTyping(String conversationId, String userId, boolean typing) { }
    @Override public void onPresence(String userId, boolean online) { }
    @Override public void onRead(String conversationId, String userId) { }
    @Override public void onConversationsChanged() { refreshDirectory(); }
}
