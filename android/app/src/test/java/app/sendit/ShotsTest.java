package app.sendit;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.android.controller.ActivityController;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

import static org.junit.Assert.assertTrue;

/** Renders every screen at phone size and writes PNGs, so the UI is looked at, not assumed. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w411dp-h731dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class ShotsTest {

    private static final int W = 1080;
    private static final int H = 1920;
    private static String messagesFixture = "messages.json";

    private String fixture(String name) {
        try {
            InputStream in = getClass().getClassLoader().getResourceAsStream("fixtures/" + name);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            in.close();
            return new String(out.toByteArray(), "UTF-8");
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private String singleConversation(String id) {
        try {
            JSONArray all = new JSONObject(fixture("conversations.json")).getJSONArray("conversations");
            for (int i = 0; i < all.length(); i++) {
                JSONObject c = all.getJSONObject(i);
                if (c.optString("id").equals(id)) return c.toString();
            }
        } catch (Exception ignored) { }
        return "{}";
    }

    private void shoot(Activity activity, String name) throws Exception {
        View root = activity.getWindow().getDecorView();
        root.measure(View.MeasureSpec.makeMeasureSpec(W, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(H, View.MeasureSpec.EXACTLY));
        root.layout(0, 0, W, H);
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        root.draw(new Canvas(bmp));
        File out = new File("/downloads/sendit-android-" + name + ".png");
        FileOutputStream fos = new FileOutputStream(out);
        bmp.compress(Bitmap.CompressFormat.PNG, 100, fos);
        fos.close();
        assertTrue("screenshot written", out.length() > 1000);
    }

    @Before
    public void setUp() {
        Api.setTransport((method, path, body) -> {
            if (path.contains("/messages")) return fixture(messagesFixture);
            if (path.matches(".*/api/conversations/[^/?]+$")) {
                String id = path.substring(path.lastIndexOf('/') + 1);
                return "{\"conversation\":" + singleConversation(id) + "}";
            }
            if (path.startsWith("/api/conversations")) return fixture("conversations.json");
            return "{}";
        });
    }

    private void openChat(Activity host, String id, String title, String name) throws Exception {
        Intent intent = new Intent(host, ChatActivity.class);
        intent.putExtra("conversationId", id);
        intent.putExtra("title", title);
        ActivityController<ChatActivity> chat = Robolectric.buildActivity(ChatActivity.class, intent).setup();
        Thread.sleep(400);
        shoot(chat.get(), name);
        chat.pause().stop().destroy();
    }

    @Test
    public void renderScreens() throws Exception {
        Activity host = Robolectric.setupActivity(Activity.class);
        new Session(host).clear();

        ActivityController<LoginActivity> login = Robolectric.buildActivity(LoginActivity.class);
        login.setup();
        shoot(login.get(), "01-signin");
        login.pause().stop().destroy();

        new Session(host).save("test-token", "u1", "Amina Fouad", "amina");

        ActivityController<ConversationsActivity> list = Robolectric.buildActivity(ConversationsActivity.class).setup();
        Thread.sleep(400);
        shoot(list.get(), "02-conversations");
        list.pause().stop().destroy();

        messagesFixture = "messages.json";
        openChat(host, "c1", "Basel Nabil", "03-chat");

        messagesFixture = "messages-group.json";
        openChat(host, "c2", "Weekend plans", "04-group");

        messagesFixture = "messages-photo.json";
        openChat(host, "c1", "Basel Nabil", "05-photo");
    }

    private <T extends View> T find(View root, Class<T> type) {
        if (type.isInstance(root)) return type.cast(root);
        if (root instanceof android.view.ViewGroup) {
            android.view.ViewGroup g = (android.view.ViewGroup) root;
            for (int i = 0; i < g.getChildCount(); i++) {
                T hit = find(g.getChildAt(i), type);
                if (hit != null) return hit;
            }
        }
        return null;
    }

    /** A group of two is still a group: this is the case the device hit. */
    @Test
    public void groupOfTwo() throws Exception {
        Intent intent = new Intent(org.robolectric.RuntimeEnvironment.getApplication(), ChatActivity.class);
        intent.putExtra("conversationId", "c4");
        intent.putExtra("title", "Coffee run");
        messagesFixture = "messages-group.json";
        ActivityController<ChatActivity> chat = Robolectric.buildActivity(ChatActivity.class, intent).setup();
        Thread.sleep(400);
        shoot(chat.get(), "06-group-of-two");
        android.widget.EditText field = find(chat.get().getWindow().getDecorView(), android.widget.EditText.class);
        if (field != null) {
            field.setText("Typing turns the circle into a pill");
            Thread.sleep(500);
            shoot(chat.get(), "07-send-pill");
        }
        chat.pause().stop().destroy();
    }
}
