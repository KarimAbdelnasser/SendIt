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
    private Listener listener;

    private Realtime() {}

    public static synchronized Realtime get() {
        if (instance == null) instance = new Realtime();
        return instance;
    }

    public void setListener(Listener l) { this.listener = l; }

    public boolean connected() { return socket != null && socket.connected(); }

    public void connect(String baseUrl, String token) {
        if (socket != null && socket.connected()) return;
        try {
            IO.Options opts = new IO.Options();
            opts.reconnection = true;
            opts.auth = new java.util.HashMap<>();
            opts.auth.put("token", token);
            opts.transports = new String[]{"websocket"};
            socket = IO.socket(URI.create(baseUrl), opts);
            bind();
            socket.connect();
        } catch (Exception ignored) { }
    }

    private void bind() {
        socket.on(Socket.EVENT_CONNECT, args -> emitReadPending());
        socket.on("message:new", args -> {
            if (listener != null && args.length > 0 && args[0] instanceof JSONObject) {
                listener.onMessage((JSONObject) args[0]);
            }
        });
        socket.on("message:updated", args -> {
            if (listener != null && args.length > 0 && args[0] instanceof JSONObject) {
                listener.onMessageUpdated((JSONObject) args[0]);
            }
        });
        socket.on("typing", args -> {
            if (listener == null || args.length == 0) return;
            JSONObject o = (JSONObject) args[0];
            listener.onTyping(o.optString("conversationId"), o.optString("userId"), o.optBoolean("isTyping"));
        });
        socket.on("presence", args -> {
            if (listener == null || args.length == 0) return;
            JSONObject o = (JSONObject) args[0];
            listener.onPresence(o.optString("userId"), o.optBoolean("online"));
        });
        socket.on("conversation:read", args -> {
            if (listener == null || args.length == 0) return;
            JSONObject o = (JSONObject) args[0];
            listener.onRead(o.optString("conversationId"), o.optString("userId"));
        });
        socket.on("conversation:new", args -> {
            if (listener != null) listener.onConversationsChanged();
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
