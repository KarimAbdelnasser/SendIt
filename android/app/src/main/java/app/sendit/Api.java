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
        JSONObject json = new JSONObject();
        try {
            json.put("conversationId", conversationId);
            json.put("type", "text");
            json.put("text", text);
        } catch (JSONException ignored) { }
        return post("/api/messages", json);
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
