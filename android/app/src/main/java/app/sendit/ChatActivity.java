package app.sendit;

import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

/** One conversation: header, message bubbles, composer. */
public class ChatActivity extends AppCompatActivity {
    private String conversationId;
    private String title;
    private LinearLayout messages;
    private ScrollView scroller;
    private TextView subtitle;
    private EditText input;
    private String myId;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        conversationId = getIntent().getStringExtra("conversationId");
        title = getIntent().getStringExtra("title");
        myId = new Session(this).userId();
        setContentView(build());
        load();
        new Thread(() -> {
            try {
                Api.get(this).readAll(conversationId);
            } catch (Exception ignored) { }
        }).start();
    }

    private LinearLayout build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Theme.BG);

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setBackgroundColor(Theme.PANEL);
        header.setPadding(Theme.dp(this, 14), Theme.dp(this, 14), Theme.dp(this, 14), Theme.dp(this, 14));
        header.addView(Ui.avatar(this, title, 40, false));

        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        titles.setPadding(Theme.dp(this, 12), 0, 0, 0);
        titles.addView(Ui.label(this, title == null ? "Conversation" : title, 16, Theme.TEXT, true));
        subtitle = Ui.label(this, "", 12, Theme.MUTED, false);
        titles.addView(subtitle);
        header.addView(titles, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(header);

        scroller = new ScrollView(this);
        messages = new LinearLayout(this);
        messages.setOrientation(LinearLayout.VERTICAL);
        messages.setPadding(Theme.dp(this, 12), Theme.dp(this, 12), Theme.dp(this, 12), Theme.dp(this, 12));
        scroller.addView(messages);
        root.addView(scroller, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        LinearLayout composer = new LinearLayout(this);
        composer.setOrientation(LinearLayout.HORIZONTAL);
        composer.setGravity(Gravity.CENTER_VERTICAL);
        composer.setBackgroundColor(Theme.PANEL);
        composer.setPadding(Theme.dp(this, 12), Theme.dp(this, 10), Theme.dp(this, 12), Theme.dp(this, 10));

        input = new EditText(this);
        input.setHint("Message");
        input.setTextColor(Theme.TEXT);
        input.setHintTextColor(Theme.MUTED);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        input.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 20));
        input.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        composer.addView(input, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        TextView send = Ui.label(this, "Send", 14, 0xFFFFFFFF, true);
        send.setGravity(Gravity.CENTER);
        send.setBackground(Theme.gradient(this, 18));
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(Theme.dp(this, 74), Theme.dp(this, 42));
        slp.leftMargin = Theme.dp(this, 8);
        composer.addView(send, slp);
        send.setOnClickListener(v -> send());

        root.addView(composer);
        return root;
    }

    private void load() {
        new Thread(() -> {
            try {
                JSONObject res = Api.get(this).messages(conversationId, null);
                JSONArray msgs = res.optJSONArray("messages");
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed() || messages == null) return;
                    messages.removeAllViews();
                    if (msgs != null) for (int i = 0; i < msgs.length(); i++) addBubble(msgs.optJSONObject(i));
                    scroller.post(() -> scroller.fullScroll(ScrollView.FOCUS_DOWN));
                });
            } catch (Exception e) {
                runOnUiThread(() -> subtitle.setText(e.getMessage()));
            }
        }).start();
    }

    private void addBubble(JSONObject msg) {
        if (msg == null) return;
        boolean mine = myId != null && myId.equals(msg.optString("senderId"));
        String type = msg.optString("type", "text");
        String text = msg.optString("text", "");
        if ("image".equals(type)) text = "Photo";
        if ("voice".equals(type)) text = "Voice message";

        TextView bubble = Ui.label(this, text, 15, mine ? 0xFFFFFFFF : Theme.TEXT, false);
        bubble.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        bubble.setBackground(mine ? Theme.gradient(this, 16) : Theme.round(Theme.PANEL_2, this, 16));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.gravity = mine ? Gravity.END : Gravity.START;
        lp.topMargin = Theme.dp(this, 4);
        bubble.setLayoutParams(lp);
        bubble.setMaxWidth((int) (getResources().getDisplayMetrics().widthPixels * 0.78f));
        messages.addView(bubble);
    }

    private void send() {
        final String text = input.getText().toString().trim();
        if (text.isEmpty()) return;
        input.setText("");
        new Thread(() -> {
            try {
                Api.get(this).sendText(conversationId, text);
                runOnUiThread(this::load);
            } catch (Exception e) {
                runOnUiThread(() -> subtitle.setText(e.getMessage()));
            }
        }).start();
    }
}
