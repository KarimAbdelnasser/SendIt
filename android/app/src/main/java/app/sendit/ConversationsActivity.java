package app.sendit;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

/** The conversation list: avatar, name, last message, time, unread badge. */
public class ConversationsActivity extends AppCompatActivity implements Realtime.Listener {
    private LinearLayout list;
    private LinearLayout header;
    private TextView empty;
    private View emptyBlock;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (new Session(this).token() == null) {
            startActivity(new Intent(this, LoginActivity.class));
            finish();
            return;
        }
        Edge.go(this);
        View root = build();
        setContentView(root);
        Edge.pad(root, header, list);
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

        header = new LinearLayout(this);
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
        TextView compose = Ui.label(this, "+", 24, Theme.TEXT, false);
        compose.setGravity(Gravity.CENTER);
        compose.setPadding(0, 0, Theme.dp(this, 12), 0);
        compose.setContentDescription("New message");
        compose.setClickable(true);
        compose.setFocusable(true);
        compose.setOnClickListener(v -> newMessage());
        header.addView(compose);

        TextView me = Ui.label(this, Ui.initials(new Session(this).displayName()), 14, Color.WHITE, true);
        me.setGravity(Gravity.CENTER);
        me.setBackground(Theme.gradient(this, 20));
        me.setClickable(true);
        me.setFocusable(true);
        me.setContentDescription("Your account, " + new Session(this).displayName());
        me.setOnClickListener(v -> account());
        header.addView(me, new LinearLayout.LayoutParams(Theme.dp(this, 38), Theme.dp(this, 38)));
        root.addView(header);

        LinearLayout block = new LinearLayout(this);
        block.setOrientation(LinearLayout.VERTICAL);
        block.setGravity(Gravity.CENTER_HORIZONTAL);
        block.setPadding(Theme.dp(this, 28), Theme.dp(this, 40), Theme.dp(this, 28), 0);
        TextView headline = Ui.label(this, "No conversations yet", 18, Theme.TEXT, true);
        headline.setGravity(Gravity.CENTER);
        block.addView(headline);
        empty = Ui.label(this, "Start one and it shows up here, on the web too.", 14, Theme.MUTED, false);
        empty.setGravity(Gravity.CENTER);
        empty.setPadding(0, Theme.dp(this, 6), 0, Theme.dp(this, 18));
        block.addView(empty);
        TextView start = Ui.label(this, "New message", 15, Color.WHITE, true);
        start.setGravity(Gravity.CENTER);
        start.setBackground(Theme.gradient(this, 22));
        start.setPadding(Theme.dp(this, 22), Theme.dp(this, 12), Theme.dp(this, 22), Theme.dp(this, 12));
        start.setContentDescription("New message");
        start.setOnClickListener(v -> newMessage());
        block.addView(start);
        block.setVisibility(View.GONE);
        emptyBlock = block;
        root.addView(block);

        ScrollView scroll = new ScrollView(this);
        list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(list);
        root.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        return root;
    }

    private void account() {
        Session s = new Session(this);
        new AlertDialog.Builder(this)
                .setTitle(s.displayName())
                .setMessage("@" + s.username())
                .setPositiveButton("Close", null)
                .setNegativeButton("Sign out", (d, w) -> {
                    Realtime.get().setListener(null);
                    Realtime.get().disconnect();
                    new Session(this).clear();
                    startActivity(new Intent(this, LoginActivity.class));
                    finish();
                })
                .show();
    }

    /** Search people and open a conversation. Without this a new account has nowhere to start. */
    private void newMessage() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Theme.dp(this, 18), Theme.dp(this, 8), Theme.dp(this, 18), 0);
        final EditText search = new EditText(this);
        search.setHint("Search by name, username or email");
        search.setHintTextColor(Theme.MUTED);
        search.setTextColor(Theme.TEXT);
        search.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 12));
        search.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        box.addView(search);
        final LinearLayout results = new LinearLayout(this);
        results.setOrientation(LinearLayout.VERTICAL);
        box.addView(results);
        ScrollView scroll = new ScrollView(this);
        scroll.addView(box);
        final AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("New message")
                .setView(scroll)
                .setNegativeButton("Cancel", null)
                .create();
        search.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            public void afterTextChanged(Editable s) { }
            public void onTextChanged(CharSequence s, int a, int b, int c) {
                final String q = s.toString().trim();
                if (q.length() < 2) { results.removeAllViews(); return; }
                new Thread(() -> {
                    try {
                        final JSONArray users = Api.get(ConversationsActivity.this).searchUsers(q);
                        runOnUiThread(() -> showPeople(results, users, dialog));
                    } catch (Exception ignored) { }
                }).start();
            }
        });
        dialog.show();
    }

    private void showPeople(LinearLayout results, JSONArray users, AlertDialog dialog) {
        results.removeAllViews();
        if (users == null) return;
        for (int i = 0; i < users.length(); i++) {
            final JSONObject u = users.optJSONObject(i);
            if (u == null) continue;
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Theme.dp(this, 10), 0, Theme.dp(this, 10));
            row.addView(Ui.avatar(this, u.optString("displayName"), 40, u.optBoolean("online", false)));
            LinearLayout who = new LinearLayout(this);
            who.setOrientation(LinearLayout.VERTICAL);
            who.setPadding(Theme.dp(this, 12), 0, 0, 0);
            who.addView(Ui.label(this, u.optString("displayName"), 15, Theme.TEXT, true));
            who.addView(Ui.label(this, "@" + u.optString("username"), 12, Theme.MUTED, false));
            row.addView(who, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            final String id = u.optString("id");
            final String name = u.optString("displayName");
            row.setClickable(true);
            row.setFocusable(true);
            row.setContentDescription("Message " + name);
            row.setOnClickListener(v -> new Thread(() -> {
                try {
                    JSONObject res = Api.get(ConversationsActivity.this).direct(id);
                    JSONObject conv = res.optJSONObject("conversation");
                    final String convId = conv != null ? conv.optString("id") : res.optString("id");
                    runOnUiThread(() -> {
                        dialog.dismiss();
                        Intent intent = new Intent(ConversationsActivity.this, ChatActivity.class);
                        intent.putExtra("conversationId", convId);
                        intent.putExtra("title", name);
                        startActivity(intent);
                    });
                } catch (Exception e) {
                    runOnUiThread(() -> empty.setText(e.getMessage()));
                }
            }).start());
            results.addView(row);
        }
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
        emptyBlock.setVisibility(convs.length() == 0 ? View.VISIBLE : View.GONE);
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
