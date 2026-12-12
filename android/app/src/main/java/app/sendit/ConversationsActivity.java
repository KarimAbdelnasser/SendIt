package app.sendit;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

/** The conversation list: avatar, name, last message, time, unread badge. */
public class ConversationsActivity extends AppCompatActivity implements Realtime.Listener {
    private LinearLayout list;
    private TextView empty;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (new Session(this).token() == null) {
            startActivity(new Intent(this, LoginActivity.class));
            finish();
            return;
        }
        setContentView(build());
    }

    @Override
    protected void onResume() {
        super.onResume();
        reload();
    }

    @Override
    protected void onStart() {
        super.onStart();
        Realtime rt = Realtime.get();
        rt.setListener(this);
        rt.connect(Api.get(this).base(), Api.get(this).token());
    }

    @Override
    protected void onStop() {
        super.onStop();
        Realtime.get().setListener(null);
    }

    @Override public void onMessage(org.json.JSONObject message) { runOnUiThread(this::reload); }
    @Override public void onMessageUpdated(org.json.JSONObject message) { }
    @Override public void onTyping(String conversationId, String userId, boolean typing) { }
    @Override public void onPresence(String userId, boolean online) { }
    @Override public void onRead(String conversationId, String userId) { }
    @Override public void onConversationsChanged() { runOnUiThread(this::reload); }

    private View build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Theme.BG);

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(Theme.dp(this, 18), Theme.dp(this, 18), Theme.dp(this, 18), Theme.dp(this, 12));
        LinearLayout brand = new LinearLayout(this);
        brand.setOrientation(LinearLayout.HORIZONTAL);
        brand.setGravity(Gravity.CENTER_VERTICAL);
        android.widget.ImageView dove = new android.widget.ImageView(this);
        dove.setImageResource(R.drawable.ic_dove);
        LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(Theme.dp(this, 26), Theme.dp(this, 26));
        dlp.rightMargin = Theme.dp(this, 8);
        brand.addView(dove, dlp);
        TextView title = Ui.label(this, "SendIt", 24, Theme.TEXT, true);
        title.setLetterSpacing(-0.03f);
        brand.addView(title);
        header.addView(brand, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        TextView me = Ui.label(this, Ui.initials(new Session(this).displayName()), 14, Color.WHITE, true);
        me.setGravity(Gravity.CENTER);
        me.setBackground(Theme.gradient(this, 20));
        header.addView(me, new LinearLayout.LayoutParams(Theme.dp(this, 38), Theme.dp(this, 38)));
        root.addView(header);

        empty = Ui.label(this, "No conversations yet.", 14, Theme.MUTED, false);
        empty.setPadding(Theme.dp(this, 18), Theme.dp(this, 24), 0, 0);
        root.addView(empty);

        ScrollView scroll = new ScrollView(this);
        list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(list);
        root.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        return root;
    }

    private void reload() {
        new Thread(() -> {
            try {
                JSONArray convs = Api.get(this).conversations().optJSONArray("conversations");
                runOnUiThread(() -> render(convs == null ? new JSONArray() : convs));
            } catch (Exception e) {
                runOnUiThread(() -> empty.setText(e.getMessage()));
            }
        }).start();
    }

    private void render(JSONArray convs) {
        if (isFinishing() || isDestroyed() || list == null) return;
        list.removeAllViews();
        empty.setVisibility(convs.length() == 0 ? View.VISIBLE : View.GONE);
        for (int i = 0; i < convs.length(); i++) {
            JSONObject conv = convs.optJSONObject(i);
            if (conv == null) continue;
            String title = conv.optString("title", "Conversation");
            JSONObject last = conv.optJSONObject("lastMessage");
            String preview = last == null ? "No messages yet" : last.optString("text", "");
            int unread = conv.optInt("unreadCount", 0);
            boolean online = false;
            JSONArray members = conv.optJSONArray("members");
            if (members != null) {
                for (int m = 0; m < members.length(); m++) {
                    JSONObject member = members.optJSONObject(m);
                    if (member != null && !member.optString("id").equals(Api.get(this).session().userId())) {
                        online = member.optBoolean("online", false);
                    }
                }
            }

            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
            row.addView(Ui.avatar(this, title, 46, online));

            LinearLayout text = new LinearLayout(this);
            text.setOrientation(LinearLayout.VERTICAL);
            text.setPadding(Theme.dp(this, 12), 0, 0, 0);
            text.addView(Ui.label(this, title, 16, Theme.TEXT, true));
            text.addView(Ui.label(this, preview, 13, Theme.MUTED, false));
            row.addView(text, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

            if (unread > 0) row.addView(Ui.badge(this, unread));

            final String id = conv.optString("id");
            row.setOnClickListener(v -> {
                Intent intent = new Intent(this, ChatActivity.class);
                intent.putExtra("conversationId", id);
                intent.putExtra("title", title);
                startActivity(intent);
            });
            list.addView(row);
        }
    }
}
