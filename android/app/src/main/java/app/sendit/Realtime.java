package app.sendit;

import org.json.JSONObject;

import java.net.URI;

import io.socket.client.IO;
import io.socket.client.Socket;

/** The live connection: new messages, typing, presence and receipts without polling. */
public final class Realtime {

    public interface Listener {
        void onMessage(JSONObject message);
        void onMessageUpdated(JSONObject message);
        void onTyping(String conversationId, String userId, boolean typing);
        void onPresence(String userId, boolean online);
        void onRead(String conversationId, String userId);
        void onConversationsChanged();
    }

    private static Realtime instance;
    private Socket socket;
    /**
     * More than one part of the app listens at once: a screen, and the background service
     * that turns a message into a notification. One listener replacing the other is how a
     * message would silently stop arriving while the app is closed.
     */
    private final java.util.List<Listener> listeners = new java.util.concurrent.CopyOnWriteArrayList<>();

    private Realtime() {}

    public static synchronized Realtime get() {
        if (instance == null) instance = new Realtime();
        return instance;
    }

    public void addListener(Listener l) {
        if (l != null && !listeners.contains(l)) listeners.add(l);
    }

    public void removeListener(Listener l) {
        listeners.remove(l);
    }

    public boolean connected() { return socket != null && socket.connected(); }

    public void connect(String baseUrl, String token) {
        if (token == null || token.isEmpty()) return;
        if (socket != null && socket.connected()) return;
        try {
            IO.Options opts = new IO.Options();
            opts.reconnection = true;
            opts.auth = new java.util.HashMap<>();
            opts.auth.put("token", token);
            socket = IO.socket(URI.create(baseUrl), opts);
            bind();
            socket.connect();
        } catch (Exception ignored) { }
    }

    private void bind() {
        socket.on(Socket.EVENT_CONNECT, args -> emitReadPending());
        socket.on("message:new", args -> {
            if (args.length > 0 && args[0] instanceof JSONObject) {
                for (Listener l : listeners) l.onMessage((JSONObject) args[0]);
            }
        });
        socket.on("message:updated", args -> {
            if (args.length > 0 && args[0] instanceof JSONObject) {
                for (Listener l : listeners) l.onMessageUpdated((JSONObject) args[0]);
            }
        });
        socket.on("typing", args -> {
            if (args.length == 0 || !(args[0] instanceof JSONObject)) return;
            JSONObject o = (JSONObject) args[0];
            for (Listener l : listeners) l.onTyping(o.optString("conversationId"), o.optString("userId"), o.optBoolean("isTyping"));
        });
        socket.on("presence", args -> {
            if (args.length == 0 || !(args[0] instanceof JSONObject)) return;
            JSONObject o = (JSONObject) args[0];
            for (Listener l : listeners) l.onPresence(o.optString("userId"), o.optBoolean("online"));
        });
        socket.on("conversation:read", args -> {
            if (args.length == 0 || !(args[0] instanceof JSONObject)) return;
            JSONObject o = (JSONObject) args[0];
            for (Listener l : listeners) l.onRead(o.optString("conversationId"), o.optString("userId"));
        });
        socket.on("conversation:new", args -> {
            for (Listener l : listeners) l.onConversationsChanged();
        });
    }

    private String pendingConversation;

    public void setActive(String conversationId) {
        pendingConversation = conversationId;
        emitReadPending();
    }

    private void emitReadPending() {
        if (socket == null || pendingConversation == null) return;
        try {
            JSONObject o = new JSONObject();
            o.put("conversationId", pendingConversation);
            socket.emit("read", o);
        } catch (Exception ignored) { }
    }

    public void typing(String conversationId, boolean typing) {
        if (socket == null || !socket.connected() || conversationId == null) return;
        try {
            JSONObject o = new JSONObject();
            o.put("conversationId", conversationId);
            o.put("isTyping", typing);
            socket.emit("typing", o);
        } catch (Exception ignored) { }
    }

    public void disconnect() {
        if (socket != null) socket.disconnect();
        socket = null;
    }
}
