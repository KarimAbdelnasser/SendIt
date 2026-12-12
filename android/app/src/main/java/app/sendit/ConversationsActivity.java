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
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * The conversation list, SendIt 3.0: Aurora Ink, pinned/archived sections,
 * search across chats and messages, long-press for archive/mute/pin/unread.
 */
public class ConversationsActivity extends AppCompatActivity implements Realtime.Listener {
    private LinearLayout list;
    private LinearLayout header;
    private TextView empty;
    private View emptyBlock;
    private EditText searchField;
    private TextView archivedChip;
    private JSONArray conversations = new JSONArray();
    private boolean showArchived = false;
    private String query = "";
    private long lastSearchAt;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Theme.init(this);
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

    @Override public void onMessage(JSONObject message) { runOnUiThread(this::reload); }
    @Override public void onMessageUpdated(JSONObject message) { }
    @Override public void onTyping(String c, String u, String i, String a, boolean t) { }
    @Override public void onPresence(String userId, boolean online) { runOnUiThread(this::reload); }
    @Override public void onRead(String conversationId, String userId) { }
    @Override public void onConversationsChanged() { runOnUiThread(this::reload); }
    @Override public void onMessageEvent(String conversationId) { runOnUiThread(this::reload); }

    private View build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Theme.BG);

        header = new LinearLayout(this);
        header.setOrientation(LinearLayout.VERTICAL);
        header.setBackgroundColor(Theme.PANEL);
        header.setPadding(Theme.dp(this, 18), Theme.dp(this, 16), Theme.dp(this, 18), Theme.dp(this, 12));

        LinearLayout brandRow = new LinearLayout(this);
        brandRow.setOrientation(LinearLayout.HORIZONTAL);
        brandRow.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout brand = new LinearLayout(this);
        brand.setOrientation(LinearLayout.HORIZONTAL);
        brand.setGravity(Gravity.CENTER_VERTICAL);
        ImageView dove = new ImageView(this);
        dove.setImageResource(R.drawable.ic_dove);
        dove.setBackground(Theme.gradient(this, 11));
        dove.setPadding(Theme.dp(this, 5), Theme.dp(this, 5), Theme.dp(this, 5), Theme.dp(this, 5));
        LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(Theme.dp(this, 34), Theme.dp(this, 34));
        dlp.setMarginEnd(Theme.dp(this, 10));
        brand.addView(dove, dlp);
        TextView title = Ui.label(this, "SendIt", 24, Theme.TEXT, true);
        title.setLetterSpacing(-0.03f);
        brand.addView(title);
        TextView ver = Ui.label(this, "3.0", 10, Theme.TICK_READ, true);
        ver.setBackground(Theme.round(Theme.dark ? 0xFF123B3A : 0xFFE0F5F1, this, 10));
        ver.setPadding(Theme.dp(this, 7), Theme.dp(this, 2), Theme.dp(this, 7), Theme.dp(this, 2));
        LinearLayout.LayoutParams vlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        vlp.setMarginStart(Theme.dp(this, 8));
        brand.addView(ver, vlp);
        brandRow.addView(brand, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        TextView compose = Ui.label(this, "✎", 20, Color.WHITE, true);
        compose.setGravity(Gravity.CENTER);
        compose.setBackground(Theme.gradient(this, 21));
        compose.setContentDescription("New message");
        compose.setClickable(true);
        compose.setFocusable(true);
        compose.setOnClickListener(v -> newMessage());
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(Theme.dp(this, 42), Theme.dp(this, 42));
        clp.setMarginEnd(Theme.dp(this, 10));
        brandRow.addView(compose, clp);

        TextView me = Ui.label(this, Ui.initials(new Session(this).displayName()), 14, Color.WHITE, true);
        me.setGravity(Gravity.CENTER);
        me.setBackground(Theme.gradient(this, 20));
        me.setClickable(true);
        me.setFocusable(true);
        me.setContentDescription("Your account, " + new Session(this).displayName());
        me.setOnClickListener(v -> account());
        brandRow.addView(me, new LinearLayout.LayoutParams(Theme.dp(this, 40), Theme.dp(this, 40)));
        header.addView(brandRow);

        searchField = new EditText(this);
        searchField.setHint("Search chats & messages");
        searchField.setHintTextColor(Theme.FAINT);
        searchField.setTextColor(Theme.TEXT);
        searchField.setTextSize(14);
        searchField.setSingleLine(true);
        searchField.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 20));
        searchField.setPadding(Theme.dp(this, 16), Theme.dp(this, 10), Theme.dp(this, 16), Theme.dp(this, 10));
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        slp.topMargin = Theme.dp(this, 14);
        searchField.setLayoutParams(slp);
        searchField.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            public void afterTextChanged(Editable s) { }
            public void onTextChanged(CharSequence s, int a, int b, int c) {
                query = s.toString().trim();
                render();
                if (query.length() >= 2) searchMessages(query);
            }
        });
        header.addView(searchField);

        LinearLayout chips = new LinearLayout(this);
        chips.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams chlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        chlp.topMargin = Theme.dp(this, 12);
        chips.setLayoutParams(chlp);
        archivedChip = chip("Archived", false);
        archivedChip.setOnClickListener(v -> {
            showArchived = !showArchived;
            archivedChip.setBackground(showArchived
                    ? Theme.gradient(this, 16)
                    : Theme.round(Theme.PANEL_2, Theme.LINE, this, 16));
            archivedChip.setTextColor(showArchived ? Color.WHITE : Theme.TEXT_2);
            render();
        });
        chips.addView(archivedChip);
        TextView starredChip = chip("★ Starred", false);
        starredChip.setOnClickListener(v -> showStarred());
        LinearLayout.LayoutParams stlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        stlp.setMarginStart(Theme.dp(this, 8));
        chips.addView(starredChip, stlp);
        header.addView(chips);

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
        scroll.setBackgroundColor(Theme.BG);
        list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(0, Theme.dp(this, 6), 0, Theme.dp(this, 16));
        scroll.addView(list);
        root.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        return root;
    }

    private TextView chip(String text, boolean active) {
        TextView tv = Ui.label(this, text, 13, active ? Color.WHITE : Theme.TEXT_2, true);
        tv.setGravity(Gravity.CENTER);
        tv.setBackground(active ? Theme.gradient(this, 16)
                : Theme.round(Theme.PANEL_2, Theme.LINE, this, 16));
        tv.setPadding(Theme.dp(this, 16), Theme.dp(this, 7), Theme.dp(this, 16), Theme.dp(this, 7));
        tv.setClickable(true);
        tv.setFocusable(true);
        return tv;
    }

    private void account() {
        Session s = new Session(this);
        String mode = Theme.mode(this);
        String modeLabel = Theme.MODE_LIGHT.equals(mode) ? "Light"
                : Theme.MODE_DARK.equals(mode) ? "Dark" : "System";
        new AlertDialog.Builder(this)
                .setTitle(s.displayName())
                .setMessage("@" + s.username() + "\nTheme: " + modeLabel)
                .setPositiveButton("Theme…", (d, w) -> themePicker())
                .setNeutralButton("Privacy…", (d, w) -> privacyPicker())
                .setNegativeButton("Sign out", (d, w) -> {
                    Realtime.get().setListener(null);
                    Realtime.get().disconnect();
                    new Session(this).clear();
                    startActivity(new Intent(this, LoginActivity.class));
                    finish();
                })
                .show();
    }

    private void themePicker() {
        String[] labels = {"System", "Light", "Dark"};
        String[] modes = {Theme.MODE_SYSTEM, Theme.MODE_LIGHT, Theme.MODE_DARK};
        int checked = java.util.Arrays.asList(modes).indexOf(Theme.mode(this));
        new AlertDialog.Builder(this)
                .setTitle("Theme")
                .setSingleChoiceItems(labels, Math.max(0, checked), (d, w) -> {
                    Theme.setMode(this, modes[w]);
                    d.dismiss();
                    recreate();
                })
                .show();
    }

    private void privacyPicker() {
        String[] items = {
                "Last seen: everyone", "Last seen: nobody",
                "Online status: everyone", "Online status: nobody",
                "Read receipts: on", "Read receipts: off",
        };
        new AlertDialog.Builder(this)
                .setTitle("Privacy")
                .setItems(items, (d, w) -> new Thread(() -> {
                    try {
                        switch (w) {
                            case 0: Api.get(this).updateSettings("everyone", null, null); break;
                            case 1: Api.get(this).updateSettings("nobody", null, null); break;
                            case 2: Api.get(this).updateSettings(null, "everyone", null); break;
                            case 3: Api.get(this).updateSettings(null, "nobody", null); break;
                            case 4: Api.get(this).updateSettings(null, null, true); break;
                            default: Api.get(this).updateSettings(null, null, false); break;
                        }
                        runOnUiThread(() -> Toast.makeText(this, "Saved", Toast.LENGTH_SHORT).show());
                    } catch (Exception e) {
                        runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
                    }
                }).start())
                .show();
    }

    private void showStarred() {
        new Thread(() -> {
            try {
                JSONArray starred = Api.get(this).starredMessages();
                runOnUiThread(() -> {
                    if (starred == null || starred.length() == 0) {
                        Toast.makeText(this, "No starred messages yet.", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    String[] rows = new String[starred.length()];
                    for (int i = 0; i < starred.length(); i++) {
                        JSONObject m = starred.optJSONObject(i);
                        rows[i] = "★ " + previewText(m);
                    }
                    new AlertDialog.Builder(this).setTitle("Starred messages")
                            .setItems(rows, (d, w) -> openConversationOf(starred.optJSONObject(w)))
                            .setPositiveButton("Close", null).show();
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private static String previewText(JSONObject m) {
        if (m == null) return "";
        String type = m.optString("type", "text");
        if ("image".equals(type)) return "📷 Photo";
        if ("voice".equals(type)) return "🎙 Voice message";
        return m.optString("text", "");
    }

    private void openConversationOf(JSONObject message) {
        if (message == null) return;
        String convId = message.optString("conversationId");
        for (int i = 0; i < conversations.length(); i++) {
            JSONObject conv = conversations.optJSONObject(i);
            if (conv != null && convId.equals(conv.optString("id"))) {
                openChat(conv);
                return;
            }
        }
        Intent intent = new Intent(this, ChatActivity.class);
        intent.putExtra("conversationId", convId);
        intent.putExtra("title", "Conversation");
        startActivity(intent);
    }

    /* ----------------------------------------------------------- new chat */

    /** Search people and open a conversation. Without this a new account has nowhere to start. */
    private void newMessage() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Theme.dp(this, 18), Theme.dp(this, 8), Theme.dp(this, 18), 0);
        final EditText search = new EditText(this);
        search.setHint("Search by name, username or email");
        search.setHintTextColor(Theme.FAINT);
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
                    runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
                }
            }).start());
            results.addView(row);
        }
    }

    /* --------------------------------------------------------------- list */

    private void reload() {
        new Thread(() -> {
            try {
                JSONArray convs = Api.get(this).conversations().optJSONArray("conversations");
                runOnUiThread(() -> {
                    conversations = convs == null ? new JSONArray() : convs;
                    render();
                });
            } catch (Exception e) {
                runOnUiThread(() -> { if (empty != null) empty.setText(e.getMessage()); });
            }
        }).start();
    }

    private void searchMessages(String q) {
        final long stamp = System.currentTimeMillis();
        lastSearchAt = stamp;
        new Thread(() -> {
            try {
                Thread.sleep(250);
                if (stamp != lastSearchAt || !q.equals(query)) return;
                JSONArray results = Api.get(this).searchMessages(q);
                runOnUiThread(() -> {
                    if (!q.equals(query) || results == null || results.length() == 0) return;
                    render();
                    list.addView(sectionLabel("MESSAGES"));
                    for (int i = 0; i < Math.min(results.length(), 20); i++) {
                        JSONObject m = results.optJSONObject(i);
                        if (m == null) continue;
                        TextView row = Ui.label(this, "⌕  " + previewText(m), 14, Theme.TEXT_2, false);
                        row.setSingleLine(true);
                        row.setPadding(Theme.dp(this, 18), Theme.dp(this, 10), Theme.dp(this, 18), Theme.dp(this, 10));
                        row.setOnClickListener(v -> openConversationOf(m));
                        list.addView(row);
                    }
                });
            } catch (Exception ignored) { }
        }).start();
    }

    private TextView sectionLabel(String text) {
        TextView tv = Ui.label(this, text, 11, Theme.FAINT, true);
        tv.setLetterSpacing(0.1f);
        tv.setPadding(Theme.dp(this, 18), Theme.dp(this, 14), Theme.dp(this, 18), Theme.dp(this, 4));
        return tv;
    }

    private void render() {
        if (isFinishing() || isDestroyed() || list == null) return;
        list.removeAllViews();
        String q = query.toLowerCase(Locale.getDefault());
        List<JSONObject> pinned = new ArrayList<>();
        List<JSONObject> regular = new ArrayList<>();
        List<JSONObject> archived = new ArrayList<>();
        for (int i = 0; i < conversations.length(); i++) {
            JSONObject conv = conversations.optJSONObject(i);
            if (conv == null) continue;
            if (!q.isEmpty() && !conv.optString("title", "").toLowerCase(Locale.getDefault()).contains(q)) continue;
            JSONObject state = conv.optJSONObject("state");
            boolean isArchived = state != null && state.optBoolean("archived");
            boolean isPinned = state != null && state.optBoolean("pinned");
            if (isArchived) archived.add(conv);
            else if (isPinned) pinned.add(conv);
            else regular.add(conv);
        }
        emptyBlock.setVisibility(conversations.length() == 0 ? View.VISIBLE : View.GONE);
        if (showArchived) {
            list.addView(sectionLabel("ARCHIVED"));
            if (archived.isEmpty()) {
                TextView none = Ui.label(this, "Nothing archived.", 14, Theme.MUTED, false);
                none.setPadding(Theme.dp(this, 18), Theme.dp(this, 8), Theme.dp(this, 18), Theme.dp(this, 8));
                list.addView(none);
            }
            for (JSONObject conv : archived) list.addView(row(conv));
            return;
        }
        if (!pinned.isEmpty()) {
            list.addView(sectionLabel("📌 PINNED"));
            for (JSONObject conv : pinned) list.addView(row(conv));
        }
        if (!regular.isEmpty() && !pinned.isEmpty()) list.addView(sectionLabel("ALL CHATS"));
        for (JSONObject conv : regular) list.addView(row(conv));
        if (!archived.isEmpty()) {
            TextView archRow = Ui.label(this, "🗄  Archived (" + archived.size() + ")", 14, Theme.MUTED, true);
            archRow.setPadding(Theme.dp(this, 18), Theme.dp(this, 14), Theme.dp(this, 18), Theme.dp(this, 14));
            archRow.setOnClickListener(v -> archivedChip.performClick());
            list.addView(archRow);
        }
    }

    private String timeLabel(JSONObject conv) {
        String at = conv.optString("lastMessageAt", "");
        if (at.isEmpty() || "null".equals(at)) return "";
        Date d = parseDate(at);
        Calendar now = Calendar.getInstance();
        Calendar then = Calendar.getInstance();
        then.setTime(d);
        if (now.get(Calendar.YEAR) == then.get(Calendar.YEAR)
                && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)) {
            return new SimpleDateFormat("h:mm a", Locale.getDefault()).format(d);
        }
        now.add(Calendar.DAY_OF_YEAR, -1);
        if (now.get(Calendar.YEAR) == then.get(Calendar.YEAR)
                && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)) return "Yesterday";
        return new SimpleDateFormat("d/M/yy", Locale.getDefault()).format(d);
    }

    private static Date parseDate(String iso) {
        String[] patterns = {"yyyy-MM-dd'T'HH:mm:ss.SSSXXX", "yyyy-MM-dd'T'HH:mm:ssXXX"};
        for (String p : patterns) {
            try {
                return new SimpleDateFormat(p, Locale.US).parse(iso);
            } catch (Exception ignored) { }
        }
        return new Date();
    }

    private View row(JSONObject conv) {
        String title = conv.optString("title", "Conversation");
        JSONObject last = conv.optJSONObject("lastMessage");
        JSONObject state = conv.optJSONObject("state");
        boolean muted = state != null && !state.isNull("mutedUntil");
        boolean isPinned = state != null && state.optBoolean("pinned");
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
        String preview;
        if (last == null) preview = "No messages yet";
        else {
            String type = last.optString("type", "text");
            if ("image".equals(type)) preview = "📷 Photo";
            else if ("voice".equals(type)) preview = "🎙 Voice message";
            else preview = last.optString("text", "");
            if (last.optString("senderId").equals(Api.get(this).session().userId())) {
                preview = "✓✓ " + preview;
            }
        }

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(Theme.dp(this, 14), Theme.dp(this, 9), Theme.dp(this, 14), Theme.dp(this, 9));
        if (unread > 0) row.setBackgroundColor(Theme.ACTIVE_ROW);
        row.addView(Ui.avatar(this, title, 50, online && !"group".equals(conv.optString("type"))));

        LinearLayout text = new LinearLayout(this);
        text.setOrientation(LinearLayout.VERTICAL);
        text.setPadding(Theme.dp(this, 12), 0, Theme.dp(this, 8), 0);
        LinearLayout nameRow = new LinearLayout(this);
        nameRow.setOrientation(LinearLayout.HORIZONTAL);
        nameRow.setGravity(Gravity.CENTER_VERTICAL);
        TextView name = Ui.label(this, title, 16, Theme.TEXT, true);
        name.setSingleLine(true);
        nameRow.addView(name, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        if (isPinned) nameRow.addView(Ui.label(this, "📌", 11, Theme.MUTED, false));
        if (muted) nameRow.addView(Ui.label(this, " 🔕", 11, Theme.MUTED, false));
        text.addView(nameRow);
        TextView prev = Ui.label(this, preview, 13,
                unread > 0 ? Theme.TEXT_2 : Theme.MUTED, unread > 0);
        prev.setSingleLine(true);
        prev.setPadding(0, Theme.dp(this, 2), 0, 0);
        text.addView(prev);
        row.addView(text, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        LinearLayout side = new LinearLayout(this);
        side.setOrientation(LinearLayout.VERTICAL);
        side.setGravity(Gravity.END);
        TextView time = Ui.label(this, timeLabel(conv), 11,
                unread > 0 ? Theme.TEAL : Theme.FAINT, unread > 0);
        side.addView(time);
        if (unread > 0) {
            View badge = Ui.badge(this, unread);
            LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, Theme.dp(this, 20));
            blp.topMargin = Theme.dp(this, 4);
            side.addView(badge, blp);
        }
        row.addView(side);

        row.setOnClickListener(v -> openChat(conv));
        row.setOnLongClickListener(v -> {
            chatActions(conv);
            return true;
        });
        return row;
    }

    private void openChat(JSONObject conv) {
        JSONObject state = conv.optJSONObject("state");
        Intent intent = new Intent(this, ChatActivity.class);
        intent.putExtra("conversationId", conv.optString("id"));
        intent.putExtra("title", conv.optString("title", "Conversation"));
        if (state != null) {
            intent.putExtra("archived", state.optBoolean("archived"));
            intent.putExtra("pinned", state.optBoolean("pinned"));
            intent.putExtra("muted", !state.isNull("mutedUntil"));
        }
        startActivity(intent);
    }

    private void chatActions(JSONObject conv) {
        JSONObject state = conv.optJSONObject("state");
        boolean archived = state != null && state.optBoolean("archived");
        boolean pinned = state != null && state.optBoolean("pinned");
        boolean muted = state != null && !state.isNull("mutedUntil");
        String id = conv.optString("id");
        List<String> items = new ArrayList<>();
        List<Runnable> actions = new ArrayList<>();
        items.add(pinned ? "Unpin chat" : "Pin chat");
        actions.add(() -> stateCall(() -> Api.get(this).conversationState(id, null, !pinned, null, null)));
        items.add(muted ? "Unmute" : "Mute for 8 hours");
        actions.add(() -> stateCall(() -> Api.get(this).conversationState(id, null, null, null,
                muted ? "" : new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.US)
                        .format(new Date(System.currentTimeMillis() + 8L * 3600 * 1000)))));
        items.add(archived ? "Unarchive" : "Archive");
        actions.add(() -> stateCall(() -> Api.get(this).conversationState(id, !archived, null, null, null)));
        items.add("Mark as unread");
        actions.add(() -> stateCall(() -> Api.get(this).conversationState(id, null, null, true, null)));
        items.add("Clear chat");
        actions.add(() -> stateCall(() -> Api.get(this).clearChat(id)));
        new AlertDialog.Builder(this)
                .setTitle(conv.optString("title", "Conversation"))
                .setItems(items.toArray(new String[0]), (d, w) -> actions.get(w).run())
                .show();
    }

    private interface ApiCall { void run() throws Exception; }

    private void stateCall(ApiCall call) {
        new Thread(() -> {
            try {
                call.run();
                runOnUiThread(this::reload);
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }
}
