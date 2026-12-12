package app.sendit;

import android.content.Context;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.concurrent.TimeUnit;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/** Synchronous client for the SendIt API. Call from a background thread. */
public final class Api {
    public static final String DEFAULT_BASE = "https://sendit-u1c7.onrender.com";
    private static Api instance;

    public interface Transport { String send(String method, String path, JSONObject body); }

    private static Transport transport;

    public static void setTransport(Transport t) { transport = t; }

    /** True when the harness is answering instead of the network. */
    public static boolean testMode() { return transport != null; }

    private final OkHttpClient http;
    private final Session session;
    private String base;

    private Api(Context c) {
        http = new OkHttpClient.Builder()
                .connectTimeout(30, TimeUnit.SECONDS)
                .readTimeout(60, TimeUnit.SECONDS)
                .writeTimeout(60, TimeUnit.SECONDS)
                .build();
        session = new Session(c);
        base = c.getApplicationContext().getSharedPreferences("sendit", Context.MODE_PRIVATE)
                .getString("base_url", DEFAULT_BASE);
    }

    public static synchronized Api get(Context c) {
        if (instance == null) instance = new Api(c);
        return instance;
    }

    public String base() { return base; }
    public String token() { return session.token(); }
    public Session session() { return session; }

    public void setBase(String url) { base = url.replaceAll("/$", ""); }

    public String mediaUrl(String id) {
        return base + "/api/media/" + id + "?token=" + Uri.encode(String.valueOf(session.token()));
    }

    private Request.Builder req(String path) {
        Request.Builder b = new Request.Builder().url(base + path);
        if (session.token() != null) b.header("Authorization", "Bearer " + session.token());
        return b;
    }

    private JSONObject body(Response r) throws IOException {
        String text = r.body() == null ? "" : r.body().string();
        try {
            JSONObject o = new JSONObject(text.isEmpty() ? "{}" : text);
            if (!r.isSuccessful()) throw new IOException(o.optString("error", "Request failed (" + r.code() + ")"));
            return o;
        } catch (JSONException e) {
            if (!r.isSuccessful()) throw new IOException("Request failed (" + r.code() + ")");
            throw new IOException("Bad response from the server");
        }
    }

    private JSONObject post(String path, JSONObject json) throws IOException {
        if (transport != null) {
            try { return new JSONObject(transport.send("POST", path, json)); }
            catch (JSONException e) { throw new IOException("bad fixture"); }
        }
        RequestBody rb = RequestBody.create(json.toString(), MediaType.parse("application/json"));
        return body(http.newCall(req(path).post(rb).build()).execute());
    }

    private JSONObject get(String path) throws IOException {
        if (transport != null) {
            try { return new JSONObject(transport.send("GET", path, null)); }
            catch (JSONException e) { throw new IOException("bad fixture"); }
        }
        return body(http.newCall(req(path).get().build()).execute());
    }

    private JSONObject patch(String path, JSONObject json) throws IOException {
        if (transport != null) {
            try { return new JSONObject(transport.send("PATCH", path, json)); }
            catch (JSONException e) { throw new IOException("bad fixture"); }
        }
        RequestBody rb = RequestBody.create(json.toString(), MediaType.parse("application/json"));
        return body(http.newCall(req(path).patch(rb).build()).execute());
    }

    private JSONObject delete(String path) throws IOException {
        if (transport != null) {
            try { return new JSONObject(transport.send("DELETE", path, null)); }
            catch (JSONException e) { throw new IOException("bad fixture"); }
        }
        return body(http.newCall(req(path).delete().build()).execute());
    }

    private static JSONObject json(Object... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i + 1 < kv.length; i += 2) {
                if (kv[i + 1] != null) o.put(String.valueOf(kv[i]), kv[i + 1]);
            }
        } catch (JSONException ignored) { }
        return o;
    }

    public JSONObject login(String identifier, String password) throws IOException {
        JSONObject json = new JSONObject();
        try {
            json.put("identifier", identifier);
            json.put("password", password);
        } catch (JSONException ignored) { }
        return post("/api/auth/login", json);
    }

    public JSONObject register(String displayName, String username, String email, String password) throws IOException {
        JSONObject json = new JSONObject();
        try {
            json.put("displayName", displayName);
            json.put("username", username);
            json.put("email", email);
            json.put("password", password);
        } catch (JSONException ignored) { }
        return post("/api/auth/register", json);
    }

    public JSONObject conversations() throws IOException { return get("/api/conversations"); }

    public JSONObject conversation(String id) throws IOException { return get("/api/conversations/" + id); }

    public JSONObject messages(String conversationId, String before) throws IOException {
        return get("/api/conversations/" + conversationId + "/messages?limit=40" + (before == null ? "" : "&before=" + before));
    }

    public JSONObject sendText(String conversationId, String text) throws IOException {
        return sendText(conversationId, text, null);
    }

    /** replyToMessageId may be null; the server snapshots the quote. */
    public JSONObject sendText(String conversationId, String text, String replyToMessageId) throws IOException {
        return post("/api/messages", json(
                "conversationId", conversationId, "type", "text", "text", text,
                "replyTo", replyToMessageId));
    }

    /* ------------------------------------------------ SendIt 3.0 messages */

    /** Toggle/replace my reaction; same emoji again removes it. */
    public JSONObject react(String messageId, String emoji) throws IOException {
        return post("/api/messages/" + messageId + "/reactions", json("emoji", emoji));
    }

    /** Edit my own text message (server enforces the 15-minute window). */
    public JSONObject editMessage(String messageId, String text) throws IOException {
        return patch("/api/messages/" + messageId, json("text", text));
    }

    /** scope: "me" hides it for me, "everyone" empties it for the whole chat. */
    public JSONObject deleteMessage(String messageId, String scope) throws IOException {
        return delete("/api/messages/" + messageId + "?scope=" + scope);
    }

    public JSONObject forward(String messageId, String targetConversationId) throws IOException {
        return post("/api/messages/" + messageId + "/forward", json("conversationId", targetConversationId));
    }

    public JSONObject pinMessage(String messageId, boolean pinned) throws IOException {
        return post("/api/messages/" + messageId + "/pin", json("pinned", pinned));
    }

    public JSONObject starMessage(String messageId, boolean starred) throws IOException {
        return post("/api/messages/" + messageId + "/star", json("starred", starred));
    }

    /** Global search across every conversation I am in. */
    public JSONArray searchMessages(String q) throws IOException {
        return get("/api/messages/search?q=" + Uri.encode(q)).optJSONArray("messages");
    }

    public JSONArray starredMessages() throws IOException {
        return get("/api/messages/starred").optJSONArray("messages");
    }

    public JSONArray pinnedMessages(String conversationId) throws IOException {
        return get("/api/conversations/" + conversationId + "/pinned").optJSONArray("messages");
    }

    /* ------------------------------------------- SendIt 3.0 chat state */

    /**
     * Per-user conversation state. Pass null for anything unchanged.
     * mutedUntil is an ISO-8601 string, or "" to unmute.
     */
    public JSONObject conversationState(String conversationId, Boolean archived, Boolean pinned,
                                        Boolean markedUnread, String mutedUntil) throws IOException {
        JSONObject body = json("archived", archived, "pinned", pinned, "markedUnread", markedUnread);
        if (mutedUntil != null) {
            try { body.put("mutedUntil", mutedUntil.isEmpty() ? JSONObject.NULL : mutedUntil); }
            catch (JSONException ignored) { }
        }
        return patch("/api/conversations/" + conversationId + "/state", body);
    }

    public JSONObject clearChat(String conversationId) throws IOException {
        return post("/api/conversations/" + conversationId + "/clear", new JSONObject());
    }

    /** Privacy settings: lastSeen/online are "everyone"|"nobody". */
    public JSONObject updateSettings(String lastSeen, String online, Boolean readReceipts) throws IOException {
        return patch("/api/users/me/settings",
                json("lastSeen", lastSeen, "online", online, "readReceipts", readReceipts));
    }

    public JSONObject upload(File file, String mime) throws IOException {
        RequestBody fileBody = RequestBody.create(file, MediaType.parse(mime));
        MultipartBody multipart = new MultipartBody.Builder().setType(MultipartBody.FORM)
                .addFormDataPart("file", file.getName(), fileBody).build();
        return body(http.newCall(req("/api/media").post(multipart).build()).execute());
    }

    public JSONObject sendMedia(String conversationId, String type, String mediaId, String mime, long size, long durationMs) throws IOException {
        JSONObject json = new JSONObject();
        try {
            json.put("conversationId", conversationId);
            json.put("type", type);
            json.put("mediaId", mediaId);
            json.put("mediaMime", mime);
            json.put("mediaSize", size);
            json.put("mediaDuration", durationMs);
        } catch (JSONException ignored) { }
        return post("/api/messages", json);
    }

    public JSONObject readAll(String conversationId) throws IOException {
        return post("/api/messages/read-all/" + conversationId, new JSONObject());
    }

    public JSONArray searchUsers(String q) throws IOException {
        return get("/api/users/search?q=" + Uri.encode(q)).optJSONArray("users");
    }

    public JSONObject direct(String userId) throws IOException {
        JSONObject json = new JSONObject();
        try { json.put("userId", userId); } catch (JSONException ignored) { }
        return post("/api/conversations/direct", json);
    }

    public JSONObject group(String title, JSONArray memberIds) throws IOException {
        JSONObject json = new JSONObject();
        try {
            json.put("title", title);
            json.put("memberIds", memberIds);
        } catch (JSONException ignored) { }
        return post("/api/conversations/group", json);
    }
}
