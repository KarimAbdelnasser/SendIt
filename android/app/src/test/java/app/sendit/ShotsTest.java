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
import org.robolectric.shadows.ShadowAlertDialog;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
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

        ActivityController<AccountActivity> account = Robolectric.buildActivity(AccountActivity.class).setup();
        Thread.sleep(400);
        shoot(account.get(), "08-account");
        account.pause().stop().destroy();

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

    private void idle() {
        org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
    }

    private View byText(View root, String text) {
        if (root instanceof android.widget.TextView && text.contentEquals(((android.widget.TextView) root).getText())) return root;
        if (root instanceof android.view.ViewGroup) {
            android.view.ViewGroup g = (android.view.ViewGroup) root;
            for (int i = 0; i < g.getChildCount(); i++) {
                View hit = byText(g.getChildAt(i), text);
                if (hit != null) return hit;
            }
        }
        return null;
    }

    private View byDescription(View root, String description) {
        if (description.contentEquals(root.getContentDescription() == null ? "" : root.getContentDescription())) return root;
        if (root instanceof android.view.ViewGroup) {
            android.view.ViewGroup g = (android.view.ViewGroup) root;
            for (int i = 0; i < g.getChildCount(); i++) {
                View hit = byDescription(g.getChildAt(i), description);
                if (hit != null) return hit;
            }
        }
        return null;
    }

    /** The conversation menu has to offer search, block and report, and blocking has to reach the API. */
    @Test
    public void chatOptionsBlockAndReport() throws Exception {
        new Session(org.robolectric.RuntimeEnvironment.getApplication())
                .save("test-token", "u1", "Amina Fouad", "amina");
        final java.util.List<String> calls = new java.util.ArrayList<>();
        Api.setTransport((method, path, body) -> {
            calls.add(method + " " + path);
            if (path.contains("/messages")) return fixture("messages.json");
            if (path.equals("/api/users/blocked")) {
                return "{\"users\":[{\"id\":\"u2\",\"username\":\"basel\",\"displayName\":\"Basel Nabil\"}]}";
            }
            if (path.matches(".*/api/conversations/[^/?]+$")) {
                String id = path.substring(path.lastIndexOf('/') + 1);
                return "{\"conversation\":" + singleConversation(id) + "}";
            }
            if (path.startsWith("/api/conversations")) return fixture("conversations.json");
            return "{}";
        });

        Intent intent = new Intent(org.robolectric.RuntimeEnvironment.getApplication(), ChatActivity.class);
        intent.putExtra("conversationId", "c1");
        intent.putExtra("title", "Basel Nabil");
        ActivityController<ChatActivity> chat = Robolectric.buildActivity(ChatActivity.class, intent).setup();
        Thread.sleep(400);

        View more = byDescription(chat.get().getWindow().getDecorView(), "Conversation options");
        assertNotNull("the conversation menu is on screen", more);
        more.performClick();
        idle();

        android.app.Dialog menu = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("the menu opened", menu);
        android.widget.ListView list = find(menu.getWindow().getDecorView(), android.widget.ListView.class);
        assertNotNull("the menu has items", list);
        assertEquals("search, block, report", 3, list.getAdapter().getCount());
        assertEquals("Search in conversation", list.getAdapter().getItem(0));
        assertEquals("Block Basel Nabil", list.getAdapter().getItem(1));
        assertEquals("Report Basel Nabil", list.getAdapter().getItem(2));

        list.performItemClick(null, 1, 0);
        idle();
        android.app.Dialog confirm = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull(confirm);
        assertTrue("a confirmation replaces the menu", confirm != menu);
        View blockButton = byText(confirm.getWindow().getDecorView(), "Block");
        assertNotNull("the confirm dialog has a Block button", blockButton);
        blockButton.performClick();
        idle();
        Thread.sleep(400);

        assertTrue("block reached the API: " + calls, calls.contains("POST /api/users/u2/block"));

        // The success case has to be as visible as the failure case: a dialog, not a toast
        // on an activity that is already closing.
        android.app.Dialog blocked = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("a confirmation dialog is shown", blocked);
        assertNotNull("it says who was blocked", byText(blocked.getWindow().getDecorView(), "Blocked Basel Nabil"));
        assertFalse("the thread stays until the dialog is acknowledged", chat.get().isFinishing());
        byText(blocked.getWindow().getDecorView(), "OK").performClick();
        idle();
        assertTrue("acknowledging closes the thread", chat.get().isFinishing());
        chat.pause().stop().destroy();
    }

    /** A group's menu has to offer its info, not a block on a person who is not there. */
    @Test
    public void groupOptionsOfferInfo() throws Exception {
        new Session(org.robolectric.RuntimeEnvironment.getApplication())
                .save("test-token", "u1", "Amina Fouad", "amina");
        Api.setTransport((method, path, body) -> {
            if (path.contains("/messages")) return fixture("messages-group.json");
            if (path.matches(".*/api/conversations/[^/?]+$")) {
                String id = path.substring(path.lastIndexOf('/') + 1);
                return "{\"conversation\":" + singleConversation(id) + "}";
            }
            if (path.startsWith("/api/conversations")) return fixture("conversations.json");
            return "{}";
        });

        Intent intent = new Intent(org.robolectric.RuntimeEnvironment.getApplication(), ChatActivity.class);
        intent.putExtra("conversationId", "c2");
        intent.putExtra("title", "Weekend plans");
        ActivityController<ChatActivity> chat = Robolectric.buildActivity(ChatActivity.class, intent).setup();
        Thread.sleep(400);

        View more = byDescription(chat.get().getWindow().getDecorView(), "Conversation options");
        assertNotNull(more);
        more.performClick();
        idle();

        android.app.Dialog menu = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("the group menu opened", menu);
        android.widget.ListView list = find(menu.getWindow().getDecorView(), android.widget.ListView.class);
        assertNotNull(list);
        assertEquals("search, group info, report", 3, list.getAdapter().getCount());
        assertEquals("Search in conversation", list.getAdapter().getItem(0));
        assertEquals("Group info", list.getAdapter().getItem(1));
        assertEquals("Report this group", list.getAdapter().getItem(2));

        list.performItemClick(null, 1, 0);
        idle();
        android.app.Dialog info = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("group info opened", info);
        assertTrue("group info replaces the menu", info != menu);
        assertNotNull("group info lists the members", find(info.getWindow().getDecorView(), android.widget.EditText.class));
        chat.pause().stop().destroy();
    }

    /**
     * A block that silently fails is the worst outcome: the person believes they are safe
     * and the other side can still write. The app has to say so and stay on the thread.
     */
    @Test
    public void blockThatDoesNotLandSaysSo() throws Exception {
        new Session(org.robolectric.RuntimeEnvironment.getApplication())
                .save("test-token", "u1", "Amina Fouad", "amina");
        Api.setTransport((method, path, body) -> {
            if (path.contains("/messages")) return fixture("messages.json");
            if (path.equals("/api/users/blocked")) return "{\"users\":[]}";
            if (path.matches(".*/api/conversations/[^/?]+$")) {
                String id = path.substring(path.lastIndexOf('/') + 1);
                return "{\"conversation\":" + singleConversation(id) + "}";
            }
            if (path.startsWith("/api/conversations")) return fixture("conversations.json");
            return "{}";
        });

        Intent intent = new Intent(org.robolectric.RuntimeEnvironment.getApplication(), ChatActivity.class);
        intent.putExtra("conversationId", "c1");
        intent.putExtra("title", "Basel Nabil");
        ActivityController<ChatActivity> chat = Robolectric.buildActivity(ChatActivity.class, intent).setup();
        Thread.sleep(400);

        byDescription(chat.get().getWindow().getDecorView(), "Conversation options").performClick();
        idle();
        android.app.Dialog menu = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        android.widget.ListView list = find(menu.getWindow().getDecorView(), android.widget.ListView.class);
        list.performItemClick(null, 1, 0);
        idle();
        android.app.Dialog confirm = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        byText(confirm.getWindow().getDecorView(), "Block").performClick();
        idle();
        Thread.sleep(600);
        idle();

        android.app.Dialog failure = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("a failure dialog is shown", failure);
        assertTrue("it is not the confirm dialog any more", failure != confirm);
        View title = byText(failure.getWindow().getDecorView(), "Block did not go through");
        assertNotNull("the dialog says the block did not go through", title);
        assertFalse("the thread stays open", chat.get().isFinishing());
        chat.pause().stop().destroy();
    }

    /** Deleting the account has to say it happened, not drop to the sign-in screen in silence. */
    @Test
    public void deleteAccountConfirms() throws Exception {
        new Session(org.robolectric.RuntimeEnvironment.getApplication())
                .save("test-token", "u1", "Amina Fouad", "amina");
        final java.util.List<String> calls = new java.util.ArrayList<>();
        Api.setTransport((method, path, body) -> {
            calls.add(method + " " + path);
            return "{}";
        });

        ActivityController<AccountActivity> account = Robolectric.buildActivity(AccountActivity.class).setup();
        Thread.sleep(400);

        View delete = byText(account.get().getWindow().getDecorView(), "Delete my account");
        assertNotNull(delete);
        delete.performClick();
        idle();
        android.app.Dialog confirm = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull(confirm);
        byText(confirm.getWindow().getDecorView(), "Delete").performClick();
        idle();
        Thread.sleep(500);
        idle();

        assertTrue("the delete reached the API: " + calls, calls.contains("DELETE /api/users/me"));
        android.app.Dialog done = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("a confirmation is shown", done);
        assertNotNull("it says the account is deleted", byText(done.getWindow().getDecorView(), "Your account is deleted"));
        assertFalse("the screen stays until it is acknowledged", account.get().isFinishing());
        account.pause().stop().destroy();
    }
}
