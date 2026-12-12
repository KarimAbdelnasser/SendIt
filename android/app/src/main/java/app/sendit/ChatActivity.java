package app.sendit;

import android.Manifest;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.OvershootInterpolator;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * One conversation, SendIt 3.0: Aurora Ink bubbles, reactions, reply quotes,
 * edit/delete, forward, pin/star, in-chat search, photo and voice capture.
 * Group typing shows the typer's avatar only, never their name.
 */
public class ChatActivity extends AppCompatActivity implements Realtime.Listener {

    private static final String[] QUICK_REACTIONS = {"❤️", "😂", "👍", "😮", "😢", "🙏"};

    private String conversationId;
    private String title;
    private String myId;
    private String peerId;
    private boolean group;
    private boolean chatArchived;
    private boolean chatPinned;
    private boolean chatMuted;
    private final java.util.HashSet<String> seen = new java.util.HashSet<>();
    /** memberId -> displayName, for sender labels and reply quotes. */
    private final Map<String, String> memberNames = new LinkedHashMap<>();
    /** userId -> avatar initials of people typing right now (avatar only). */
    private final Map<String, String> typers = new LinkedHashMap<>();

    private TextView sendButton;
    private LinearLayout header;
    private LinearLayout composer;
    private LinearLayout pinnedBar;
    private TextView pinnedText;
    private LinearLayout contextBar;
    private TextView contextLabel;
    private boolean sendExpanded = false;
    private String groupNames = "";
    private String peerLastSeen = "";
    private boolean peerOnline;
    private LinearLayout messages;
    private ScrollView scroller;
    private TextView subtitle;
    private EditText input;
    private TextView micButton;
    private LinearLayout recordingBar;
    private TextView recordingTime;
    private VoiceRecorder recorder;
    private boolean recording;
    private long lastTypingSent;
    private JSONObject replyingTo;
    private JSONObject editing;
    private MediaPlayer player;
    private String playingId;
    private ActivityResultLauncher<String> pickImage;
    private ActivityResultLauncher<String> askMic;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Theme.init(this);
        conversationId = getIntent().getStringExtra("conversationId");
        title = getIntent().getStringExtra("title");
        chatArchived = getIntent().getBooleanExtra("archived", false);
        chatPinned = getIntent().getBooleanExtra("pinned", false);
        chatMuted = getIntent().getBooleanExtra("muted", false);
        myId = new Session(this).userId();
        Edge.go(this);
        LinearLayout root = build();
        setContentView(root);
        Edge.pad(root, header, composer);

        pickImage = registerForActivityResult(new ActivityResultContracts.GetContent(), uri -> {
            if (uri != null) sendPhoto(uri);
        });
        askMic = registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
            if (granted) startRecording();
            else Toast.makeText(this, "Microphone permission is needed for voice notes.", Toast.LENGTH_SHORT).show();
        });

        load();
        loadPinned();
        markRead();
    }

    @Override
    protected void onStart() {
        super.onStart();
        Realtime rt = Realtime.get();
        rt.setListener(this);
        rt.connect(Api.get(this).base(), Api.get(this).token());
        rt.setActive(conversationId);
    }

    @Override
    protected void onStop() {
        super.onStop();
        Realtime.get().setListener(null);
        Realtime.get().typing(conversationId, false);
        stopPlayer();
    }

    /* ------------------------------------------------------------------ UI */

    private LinearLayout build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Theme.CHAT_BG);

        header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setBackgroundColor(Theme.PANEL);
        header.setPadding(Theme.dp(this, 8), Theme.dp(this, 10), Theme.dp(this, 12), Theme.dp(this, 10));

        TextView back = Ui.label(this, "‹", 28, Theme.TEXT, false);
        back.setGravity(Gravity.CENTER);
        back.setPadding(Theme.dp(this, 6), 0, Theme.dp(this, 8), 0);
        back.setContentDescription("Back");
        back.setOnClickListener(v -> finish());
        header.addView(back);

        header.addView(Ui.avatar(this, title, 40, false));

        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        titles.setPadding(Theme.dp(this, 12), 0, 0, 0);
        TextView name = Ui.label(this, title == null ? "Conversation" : title, 16, Theme.TEXT, true);
        name.setLetterSpacing(-0.02f);
        name.setSingleLine(true);
        titles.addView(name);
        subtitle = Ui.label(this, "", 12, Theme.MUTED, false);
        subtitle.setSingleLine(true);
        titles.addView(subtitle);
        header.addView(titles, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        TextView search = Ui.label(this, "⌕", 22, Theme.TEXT_2, false);
        search.setGravity(Gravity.CENTER);
        search.setPadding(Theme.dp(this, 8), Theme.dp(this, 4), Theme.dp(this, 8), Theme.dp(this, 4));
        search.setContentDescription("Search in conversation");
        search.setOnClickListener(v -> searchInChat());
        header.addView(search);

        TextView menu = Ui.label(this, "⋮", 22, Theme.TEXT_2, false);
        menu.setGravity(Gravity.CENTER);
        menu.setPadding(Theme.dp(this, 8), Theme.dp(this, 4), Theme.dp(this, 4), Theme.dp(this, 4));
        menu.setContentDescription("Conversation options");
        menu.setOnClickListener(v -> chatMenu());
        header.addView(menu);
        root.addView(header);

        // Pinned message bar, hidden until the server says there is one.
        pinnedBar = new LinearLayout(this);
        pinnedBar.setOrientation(LinearLayout.HORIZONTAL);
        pinnedBar.setGravity(Gravity.CENTER_VERTICAL);
        pinnedBar.setBackgroundColor(Theme.PANEL_2);
        pinnedBar.setPadding(Theme.dp(this, 16), Theme.dp(this, 8), Theme.dp(this, 16), Theme.dp(this, 8));
        pinnedBar.setVisibility(View.GONE);
        View pinStripe = new View(this);
        pinStripe.setBackgroundColor(Theme.ACCENT_2);
        pinnedBar.addView(pinStripe, new LinearLayout.LayoutParams(Theme.dp(this, 3), Theme.dp(this, 30)));
        LinearLayout pinTexts = new LinearLayout(this);
        pinTexts.setOrientation(LinearLayout.VERTICAL);
        pinTexts.setPadding(Theme.dp(this, 10), 0, 0, 0);
        pinTexts.addView(Ui.label(this, "Pinned message", 11, Theme.ACCENT_2, true));
        pinnedText = Ui.label(this, "", 13, Theme.TEXT_2, false);
        pinnedText.setSingleLine(true);
        pinTexts.addView(pinnedText);
        pinnedBar.addView(pinTexts, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(pinnedBar);

        scroller = new ScrollView(this);
        scroller.setBackgroundColor(Theme.CHAT_BG);
        messages = new LinearLayout(this);
        messages.setOrientation(LinearLayout.VERTICAL);
        messages.setPadding(Theme.dp(this, 12), Theme.dp(this, 8), Theme.dp(this, 12), Theme.dp(this, 12));
        scroller.addView(messages);
        root.addView(scroller, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        // Reply / edit context bar above the composer.
        contextBar = new LinearLayout(this);
        contextBar.setOrientation(LinearLayout.HORIZONTAL);
        contextBar.setGravity(Gravity.CENTER_VERTICAL);
        contextBar.setBackgroundColor(Theme.PANEL_2);
        contextBar.setPadding(Theme.dp(this, 16), Theme.dp(this, 8), Theme.dp(this, 10), Theme.dp(this, 8));
        contextBar.setVisibility(View.GONE);
        View ctxStripe = new View(this);
        ctxStripe.setBackgroundColor(Theme.TEAL);
        contextBar.addView(ctxStripe, new LinearLayout.LayoutParams(Theme.dp(this, 3), Theme.dp(this, 30)));
        contextLabel = Ui.label(this, "", 13, Theme.TEXT_2, false);
        contextLabel.setPadding(Theme.dp(this, 10), 0, 0, 0);
        contextLabel.setMaxLines(2);
        contextBar.addView(contextLabel, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        TextView ctxClose = Ui.label(this, "✕", 15, Theme.MUTED, false);
        ctxClose.setPadding(Theme.dp(this, 10), Theme.dp(this, 4), Theme.dp(this, 6), Theme.dp(this, 4));
        ctxClose.setContentDescription("Cancel");
        ctxClose.setOnClickListener(v -> clearContext());
        contextBar.addView(ctxClose);
        root.addView(contextBar);

        recordingBar = new LinearLayout(this);
        recordingBar.setOrientation(LinearLayout.HORIZONTAL);
        recordingBar.setGravity(Gravity.CENTER_VERTICAL);
        recordingBar.setBackgroundColor(Theme.PANEL);
        recordingBar.setPadding(Theme.dp(this, 16), Theme.dp(this, 10), Theme.dp(this, 16), Theme.dp(this, 10));
        recordingBar.setVisibility(View.GONE);
        recordingBar.addView(Ui.label(this, "●", 14, Theme.DANGER, false));
        recordingTime = Ui.label(this, " 0:00", 13, Theme.TEXT, false);
        recordingBar.addView(recordingTime, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        TextView cancel = Ui.label(this, "Cancel", 13, Theme.MUTED, false);
        cancel.setPadding(Theme.dp(this, 10), Theme.dp(this, 6), Theme.dp(this, 10), Theme.dp(this, 6));
        cancel.setOnClickListener(v -> cancelRecording());
        recordingBar.addView(cancel);
        TextView stop = Ui.label(this, "Send", 13, Color.WHITE, true);
        stop.setGravity(Gravity.CENTER);
        stop.setBackground(Theme.gradient(this, 14));
        stop.setPadding(Theme.dp(this, 16), Theme.dp(this, 7), Theme.dp(this, 16), Theme.dp(this, 7));
        stop.setOnClickListener(v -> stopRecording());
        recordingBar.addView(stop);
        root.addView(recordingBar);

        composer = new LinearLayout(this);
        composer.setOrientation(LinearLayout.HORIZONTAL);
        composer.setGravity(Gravity.CENTER_VERTICAL);
        composer.setBackgroundColor(Theme.PANEL);
        composer.setPadding(Theme.dp(this, 10), Theme.dp(this, 10), Theme.dp(this, 10), Theme.dp(this, 12));

        TextView photo = Ui.label(this, "▣", 20, Theme.MUTED, false);
        photo.setGravity(Gravity.CENTER);
        photo.setPadding(Theme.dp(this, 6), 0, Theme.dp(this, 10), 0);
        photo.setContentDescription("Send a photo");
        photo.setOnClickListener(v -> pickImage.launch("image/*"));
        composer.addView(photo);

        input = new EditText(this);
        input.setHint("Message");
        input.setTextColor(Theme.TEXT);
        input.setHintTextColor(Theme.FAINT);
        input.setTextSize(15);
        input.setMaxLines(5);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
                | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        input.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 22));
        input.setPadding(Theme.dp(this, 16), Theme.dp(this, 10), Theme.dp(this, 16), Theme.dp(this, 10));
        composer.addView(input, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        input.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            public void onTextChanged(CharSequence s, int a, int b, int c) {
                long now = System.currentTimeMillis();
                syncSend(true);
                if (now - lastTypingSent > 1500 && s.length() > 0) {
                    lastTypingSent = now;
                    Realtime.get().typing(conversationId, true);
                }
            }
            public void afterTextChanged(Editable s) { }
        });

        micButton = Ui.label(this, "●", 18, Theme.MUTED, false);
        micButton.setGravity(Gravity.CENTER);
        micButton.setPadding(Theme.dp(this, 10), 0, Theme.dp(this, 6), 0);
        micButton.setContentDescription("Record a voice note");
        micButton.setOnClickListener(v -> toggleRecording());
        composer.addView(micButton);

        sendButton = Ui.label(this, "↑", 20, Color.WHITE, true);
        sendButton.setGravity(Gravity.CENTER);
        sendButton.setBackground(Theme.gradient(this, 23));
        sendButton.setContentDescription("Send");
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(Theme.dp(this, 46), Theme.dp(this, 46));
        slp.setMarginStart(Theme.dp(this, 6));
        composer.addView(sendButton, slp);
        sendButton.setOnClickListener(v -> sendText());

        root.addView(composer);
        syncSend(false);
        return root;
    }

    private void clearContext() {
        replyingTo = null;
        editing = null;
        contextBar.setVisibility(View.GONE);
        input.setHint("Message");
    }

    private void showContext(String label) {
        contextLabel.setText(label);
        contextBar.setVisibility(View.VISIBLE);
        input.requestFocus();
    }

    private static String previewOf(JSONObject m) {
        if (m == null) return "";
        if (m.optBoolean("deleted")) return "This message was deleted";
        String type = m.optString("type", "text");
        if ("image".equals(type)) return "📷 Photo";
        if ("voice".equals(type)) return "🎙 Voice message";
        String text = m.optString("text", "");
        return text.length() > 90 ? text.substring(0, 90) + "…" : text;
    }

    /* ------------------------------------------------------------- loading */

    private void load() {
        new Thread(() -> {
            try {
                JSONObject conv = Api.get(this).conversation(conversationId).optJSONObject("conversation");
                JSONObject res = Api.get(this).messages(conversationId, null);
                JSONArray msgs = res.optJSONArray("messages");
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    if (conv != null) {
                        JSONArray members = conv.optJSONArray("members");
                        // A group of two is still a group: the server says which it is.
                        group = "group".equals(conv.optString("type"))
                                || (members != null && members.length() > 2);
                        JSONObject state = conv.optJSONObject("state");
                        if (state != null) {
                            chatArchived = state.optBoolean("archived", chatArchived);
                            chatPinned = state.optBoolean("pinned", chatPinned);
                            chatMuted = !state.isNull("mutedUntil");
                        }
                        if (members != null) {
                            memberNames.clear();
                            List<String> names = new ArrayList<>();
                            boolean peerTaken = false;
                            for (int i = 0; i < members.length(); i++) {
                                JSONObject m = members.optJSONObject(i);
                                if (m == null) continue;
                                memberNames.put(m.optString("id"), m.optString("displayName", "Someone"));
                                if (m.optString("id").equals(myId)) continue;
                                names.add(m.optString("displayName", "Someone"));
                                if (!peerTaken) {
                                    peerTaken = true;
                                    peerId = m.optString("id");
                                    peerOnline = m.optBoolean("online", false);
                                    peerLastSeen = m.optString("lastSeenAt", "");
                                }
                            }
                            groupNames = android.text.TextUtils.join(", ", names);
                            refreshSubtitle();
                        }
                    }
                    render(msgs);
                });
            } catch (Exception e) {
                runOnUiThread(() -> { if (subtitle != null) subtitle.setText(e.getMessage()); });
            }
        }).start();
    }

    private void loadPinned() {
        new Thread(() -> {
            try {
                JSONArray pinned = Api.get(this).pinnedMessages(conversationId);
                runOnUiThread(() -> {
                    if (pinned == null || pinned.length() == 0) {
                        pinnedBar.setVisibility(View.GONE);
                        return;
                    }
                    JSONObject latest = pinned.optJSONObject(0);
                    pinnedText.setText(previewOf(latest));
                    pinnedBar.setVisibility(View.VISIBLE);
                });
            } catch (Exception ignored) { }
        }).start();
    }

    private void refreshSubtitle() {
        if (subtitle == null) return;
        if (!typers.isEmpty()) {
            // Generic on purpose: who is typing is shown by avatar in the
            // thread, never by name in a group.
            subtitle.setText("typing…");
            subtitle.setTextColor(Theme.TEAL);
            return;
        }
        subtitle.setTextColor(Theme.MUTED);
        if (group) subtitle.setText(groupNames.isEmpty() ? "Group" : groupNames);
        else subtitle.setText(peerOnline ? "Online" : lastSeenLabel(peerLastSeen));
    }

    private void render(JSONArray msgs) {
        if (messages == null || msgs == null) return;
        final boolean animateIn = !seen.isEmpty();
        messages.removeAllViews();
        String lastDay = "";
        SimpleDateFormat clock = new SimpleDateFormat("h:mm a", Locale.getDefault());
        for (int i = 0; i < msgs.length(); i++) {
            JSONObject m = msgs.optJSONObject(i);
            if (m == null || m.optBoolean("deletedForMe")) continue;
            Date when = parseDate(m.optString("createdAt"));
            String day = dayLabel(when);
            if (!day.equals(lastDay)) {
                messages.addView(daySeparator(day));
                lastDay = day;
            }
            if ("system".equals(m.optString("type"))) {
                messages.addView(systemRow(m.optString("text", "")));
                seen.add(m.optString("id"));
                continue;
            }
            JSONObject prev = i > 0 ? msgs.optJSONObject(i - 1) : null;
            JSONObject next = i < msgs.length() - 1 ? msgs.optJSONObject(i + 1) : null;
            boolean samePrev = prev != null && prev.optString("senderId").equals(m.optString("senderId"))
                    && Math.abs(parseDate(prev.optString("createdAt")).getTime() - when.getTime()) < 300000;
            boolean sameNext = next != null && next.optString("senderId").equals(m.optString("senderId"))
                    && Math.abs(parseDate(next.optString("createdAt")).getTime() - when.getTime()) < 300000;
            View bubbleView = bubble(m, samePrev, sameNext, clock.format(when));
            final boolean isNew = animateIn && !seen.contains(m.optString("id"));
            if (isNew) {
                bubbleView.setAlpha(0f);
                bubbleView.setTranslationY(Theme.dp(this, 14));
            }
            messages.addView(bubbleView);
            seen.add(m.optString("id"));
            if (isNew) {
                bubbleView.animate().alpha(1f).translationY(0f)
                        .setDuration(260)
                        .setInterpolator(new OvershootInterpolator(0.8f))
                        .start();
            }
        }
        renderTypingRow();
        scroller.post(() -> scroller.fullScroll(ScrollView.FOCUS_DOWN));
    }

    private View systemRow(String text) {
        TextView tv = Ui.label(this, text, 11, Theme.MUTED, false);
        tv.setGravity(Gravity.CENTER);
        tv.setBackground(Theme.round(Theme.PANEL_2, this, 12));
        tv.setPadding(Theme.dp(this, 12), Theme.dp(this, 5), Theme.dp(this, 12), Theme.dp(this, 5));
        LinearLayout wrap = new LinearLayout(this);
        wrap.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = Theme.dp(this, 10);
        lp.bottomMargin = Theme.dp(this, 2);
        wrap.setLayoutParams(lp);
        wrap.addView(tv);
        return wrap;
    }

    /** Avatar-only typing row: stacked avatars + animated dots, no names. */
    private void renderTypingRow() {
        View old = messages.findViewWithTag("typing-row");
        if (old != null) messages.removeView(old);
        if (typers.isEmpty()) return;

        LinearLayout row = new LinearLayout(this);
        row.setTag("typing-row");
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.BOTTOM);
        LinearLayout.LayoutParams rowLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rowLp.topMargin = Theme.dp(this, 8);
        row.setLayoutParams(rowLp);

        int shown = 0;
        for (Map.Entry<String, String> e : typers.entrySet()) {
            if (shown++ >= 3) break;
            FrameLayout av = Ui.avatarInitials(this, e.getValue(), e.getKey(), 28, false);
            LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(Theme.dp(this, 28), Theme.dp(this, 28));
            if (shown > 1) alp.setMarginStart(-Theme.dp(this, 8));
            row.addView(av, alp);
        }

        LinearLayout dots = new LinearLayout(this);
        dots.setOrientation(LinearLayout.HORIZONTAL);
        dots.setGravity(Gravity.CENTER);
        dots.setBackground(Theme.round(Theme.THEIRS, Theme.LINE, this, 16));
        dots.setPadding(Theme.dp(this, 12), Theme.dp(this, 10), Theme.dp(this, 12), Theme.dp(this, 10));
        LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        dlp.setMarginStart(Theme.dp(this, 8));
        for (int i = 0; i < 3; i++) {
            TextView dot = Ui.label(this, "●", 7, Theme.TEAL, false);
            dot.setPadding(Theme.dp(this, 2), 0, Theme.dp(this, 2), 0);
            final int delay = i * 160;
            dot.animate().alpha(0.25f).setDuration(420).setStartDelay(delay)
                    .withEndAction(new Runnable() {
                        @Override public void run() {
                            if (dot.getParent() == null) return;
                            dot.animate().alpha(1f).setDuration(420)
                                    .withEndAction(() -> {
                                        if (dot.getParent() == null) return;
                                        dot.animate().alpha(0.25f).setDuration(420)
                                                .withEndAction(this).start();
                                    }).start();
                        }
                    }).start();
            dots.addView(dot);
        }
        row.addView(dots, dlp);
        messages.addView(row);
        scroller.post(() -> scroller.fullScroll(ScrollView.FOCUS_DOWN));
    }

    private String lastSeenLabel(String iso) {
        if (iso == null || iso.isEmpty() || "null".equals(iso)) return "Offline";
        try {
            Date d = parseDate(iso);
            return "last seen " + new SimpleDateFormat("h:mm a", Locale.getDefault()).format(d);
        } catch (Exception e) {
            return "Offline";
        }
    }

    private static Date parseDate(String iso) {
        if (iso == null) return new Date();
        String[] patterns = {"yyyy-MM-dd'T'HH:mm:ss.SSSXXX", "yyyy-MM-dd'T'HH:mm:ssXXX"};
        for (String p : patterns) {
            try {
                return new SimpleDateFormat(p, Locale.US).parse(iso);
            } catch (Exception ignored) { }
        }
        return new Date();
    }

    private static String dayLabel(Date d) {
        Calendar now = Calendar.getInstance();
        Calendar then = Calendar.getInstance();
        then.setTime(d);
        if (now.get(Calendar.YEAR) == then.get(Calendar.YEAR)
                && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)) return "Today";
        now.add(Calendar.DAY_OF_YEAR, -1);
        if (now.get(Calendar.YEAR) == then.get(Calendar.YEAR)
                && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)) return "Yesterday";
        return new SimpleDateFormat("EEEE, d MMM", Locale.getDefault()).format(d);
    }

    private View daySeparator(String label) {
        TextView tv = Ui.label(this, label.toUpperCase(Locale.getDefault()), 10, Theme.MUTED, true);
        tv.setLetterSpacing(0.1f);
        tv.setGravity(Gravity.CENTER);
        tv.setBackground(Theme.round(Theme.PANEL_2, this, 12));
        tv.setPadding(Theme.dp(this, 12), Theme.dp(this, 4), Theme.dp(this, 12), Theme.dp(this, 4));
        LinearLayout wrap = new LinearLayout(this);
        wrap.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = Theme.dp(this, 14);
        lp.bottomMargin = Theme.dp(this, 6);
        wrap.setLayoutParams(lp);
        wrap.addView(tv);
        return wrap;
    }

    /* -------------------------------------------------------------- bubble */

    private String ticksFor(JSONObject m) {
        JSONArray readBy = m.optJSONArray("readBy");
        JSONArray deliveredTo = m.optJSONArray("deliveredTo");
        int others = Math.max(0, memberNames.size() - 1);
        int read = 0, delivered = 0;
        if (readBy != null) for (int i = 0; i < readBy.length(); i++) {
            if (!readBy.optString(i).equals(myId)) read++;
        }
        if (deliveredTo != null) for (int i = 0; i < deliveredTo.length(); i++) {
            if (!deliveredTo.optString(i).equals(myId)) delivered++;
        }
        if (others > 0 && read >= others) return "✓✓";       // read: teal, set by caller
        if (delivered > 0 || read > 0) return "✓✓";          // delivered
        return "✓";                                           // sent
    }

    private boolean readByAll(JSONObject m) {
        JSONArray readBy = m.optJSONArray("readBy");
        int others = Math.max(0, memberNames.size() - 1);
        if (others == 0 || readBy == null) return false;
        int read = 0;
        for (int i = 0; i < readBy.length(); i++) {
            if (!readBy.optString(i).equals(myId)) read++;
        }
        return read >= others;
    }

    private View bubble(JSONObject m, boolean samePrev, boolean sameNext, String clock) {
        boolean mine = myId != null && myId.equals(m.optString("senderId"));
        boolean deleted = m.optBoolean("deleted");
        String type = m.optString("type", "text");
        String text = m.optString("text", "");
        String senderId = m.optString("senderId");
        String senderName = memberNames.getOrDefault(senderId, "Member");

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(mine ? Gravity.END : Gravity.START);
        LinearLayout.LayoutParams colLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        colLp.topMargin = samePrev ? Theme.dp(this, 2) : Theme.dp(this, 8);
        column.setLayoutParams(colLp);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity((mine ? Gravity.END : Gravity.START) | Gravity.BOTTOM);

        if (!mine && group) {
            if (!sameNext) {
                row.addView(Ui.avatar(this, senderName, 28, false));
            } else {
                FrameLayout spacer = new FrameLayout(this);
                spacer.setLayoutParams(new LinearLayout.LayoutParams(Theme.dp(this, 28), 1));
                row.addView(spacer);
            }
        }

        LinearLayout bubble = new LinearLayout(this);
        bubble.setOrientation(LinearLayout.VERTICAL);
        int pad = Theme.dp(this, 12);
        bubble.setPadding(pad, Theme.dp(this, 8), pad, Theme.dp(this, 6));
        GradientDrawable bg = mine ? Theme.mineGradient(this, 18)
                : Theme.round(Theme.THEIRS, Theme.LINE, this, 18);
        // Tail: the corner nearest the sender's side tightens on the last of a run.
        float r = Theme.dp(this, 18), tail = Theme.dp(this, 6);
        if (!sameNext) {
            if (mine) bg.setCornerRadii(new float[]{r, r, r, r, tail, tail, r, r});
            else bg.setCornerRadii(new float[]{r, r, r, r, r, r, tail, tail});
        }
        bubble.setBackground(bg);
        int maxW = (int) (getResources().getDisplayMetrics().widthPixels * 0.78f);
        bubble.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        bubble.setMinimumWidth(Theme.dp(this, 72));
        if (!mine && group) {
            LinearLayout.LayoutParams blp = (LinearLayout.LayoutParams) bubble.getLayoutParams();
            blp.setMarginStart(Theme.dp(this, 8));
        }

        if (!mine && group && !samePrev) {
            TextView who = Ui.label(this, senderName, 12, Ui.senderColor(senderName), true);
            who.setPadding(0, 0, 0, Theme.dp(this, 2));
            bubble.addView(who);
        }

        if (m.optBoolean("forwarded") && !deleted) {
            TextView fwd = Ui.label(this, "↪ Forwarded", 11,
                    mine ? 0xCCFFFFFF : Theme.MUTED, false);
            fwd.setPadding(0, 0, 0, Theme.dp(this, 2));
            bubble.addView(fwd);
        }

        JSONObject quote = m.optJSONObject("replyToMessage");
        if (quote != null && !deleted) {
            LinearLayout q = new LinearLayout(this);
            q.setOrientation(LinearLayout.HORIZONTAL);
            q.setBackground(Theme.round(mine ? 0x33FFFFFF : Theme.QUOTE_BG, this, 10));
            q.setPadding(Theme.dp(this, 8), Theme.dp(this, 6), Theme.dp(this, 10), Theme.dp(this, 6));
            View stripe = new View(this);
            stripe.setBackgroundColor(mine ? Theme.TICK_READ : Theme.ACCENT_2);
            q.addView(stripe, new LinearLayout.LayoutParams(Theme.dp(this, 3), ViewGroup.LayoutParams.MATCH_PARENT));
            LinearLayout qTexts = new LinearLayout(this);
            qTexts.setOrientation(LinearLayout.VERTICAL);
            qTexts.setPadding(Theme.dp(this, 8), 0, 0, 0);
            String qSender = memberNames.getOrDefault(quote.optString("senderId"), "");
            if (!qSender.isEmpty()) {
                qTexts.addView(Ui.label(this, qSender, 11,
                        mine ? Theme.TICK_READ : Theme.ACCENT_2, true));
            }
            TextView qBody = Ui.label(this,
                    quote.optBoolean("deleted") ? "This message was deleted" : previewOf(quote),
                    12, mine ? 0xE6FFFFFF : Theme.TEXT_2, false);
            qBody.setMaxLines(2);
            qTexts.addView(qBody);
            q.addView(qTexts);
            LinearLayout.LayoutParams qlp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            qlp.bottomMargin = Theme.dp(this, 6);
            bubble.addView(q, qlp);
        }

        if (deleted) {
            TextView body = Ui.label(this, "🚫 This message was deleted", 14,
                    mine ? 0xCCFFFFFF : Theme.MUTED, false);
            body.setTypeface(android.graphics.Typeface.defaultFromStyle(android.graphics.Typeface.ITALIC));
            bubble.addView(body);
        } else if ("image".equals(type)) {
            ImageView iv = new ImageView(this);
            int w = Math.min(maxW - Theme.dp(this, 24),
                    (int) (getResources().getDisplayMetrics().widthPixels * 0.62f));
            iv.setLayoutParams(new LinearLayout.LayoutParams(w, (int) (w * 0.68f)));
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iv.setBackground(Theme.round(Theme.PANEL_3, this, 12));
            iv.setContentDescription("Photo");
            bubble.addView(iv);
            JSONObject media = m.optJSONObject("media");
            if (media != null) {
                String url = Api.get(this).mediaUrl(media.optString("url").replace("/api/media/", ""));
                loadImage(iv, url);
                iv.setOnClickListener(v -> showPhoto(url));
            }
            if (!text.isEmpty()) {
                TextView cap = Ui.label(this, text, 15, mine ? Color.WHITE : Theme.TEXT, false);
                cap.setPadding(0, Theme.dp(this, 6), 0, 0);
                cap.setMaxWidth(maxW - Theme.dp(this, 24));
                bubble.addView(cap);
            }
        } else if ("voice".equals(type)) {
            LinearLayout voice = new LinearLayout(this);
            voice.setOrientation(LinearLayout.HORIZONTAL);
            voice.setGravity(Gravity.CENTER_VERTICAL);
            voice.setMinimumWidth(Theme.dp(this, 200));
            boolean playing = m.optString("id").equals(playingId);
            TextView play = Ui.label(this, playing ? "❚❚" : "▶", 13,
                    mine ? Color.WHITE : Theme.ACCENT_2, false);
            play.setGravity(Gravity.CENTER);
            GradientDrawable pb = new GradientDrawable();
            pb.setShape(GradientDrawable.OVAL);
            pb.setColor(mine ? 0x44FFFFFF : Theme.QUOTE_BG);
            play.setBackground(pb);
            play.setLayoutParams(new LinearLayout.LayoutParams(Theme.dp(this, 34), Theme.dp(this, 34)));
            play.setContentDescription(playing ? "Pause voice note" : "Play voice note");
            JSONObject media = m.optJSONObject("media");
            String mediaId = media == null ? "" : media.optString("url").replace("/api/media/", "");
            play.setOnClickListener(v -> toggleVoice(m.optString("id"), mediaId));
            voice.addView(play);
            WaveformView wave = new WaveformView(this);
            wave.setBarColor(mine ? 0xCCFFFFFF : Theme.ACCENT_2);
            LinearLayout.LayoutParams wlp = new LinearLayout.LayoutParams(0, Theme.dp(this, 26), 1f);
            wlp.setMarginStart(Theme.dp(this, 10));
            wlp.setMarginEnd(Theme.dp(this, 8));
            wave.setLayoutParams(wlp);
            int secs = media == null ? 3 : Math.max(1, (int) Math.round(media.optLong("durationMs", 2000) / 1000.0));
            wave.setSeed(secs + m.optString("id").length(), 24);
            voice.addView(wave);
            voice.addView(Ui.label(this, String.format(Locale.US, "%d:%02d", secs / 60, secs % 60),
                    11, mine ? 0xCCFFFFFF : Theme.MUTED, false));
            bubble.addView(voice);
        } else {
            TextView body = Ui.label(this, text, 15, mine ? Color.WHITE : Theme.TEXT, false);
            body.setMaxWidth(maxW - Theme.dp(this, 24));
            body.setLineSpacing(0, 1.12f);
            bubble.addView(body);
        }

        StringBuilder metaText = new StringBuilder();
        if (m.optBoolean("pinned")) metaText.append("📌 ");
        if (m.optBoolean("starred")) metaText.append("★ ");
        if (!m.isNull("editedAt")) metaText.append("edited · ");
        metaText.append(clock);
        TextView meta = Ui.label(this, metaText.toString(), 10,
                mine ? 0xB3FFFFFF : Theme.THEIRS_META, false);
        LinearLayout metaRow = new LinearLayout(this);
        metaRow.setOrientation(LinearLayout.HORIZONTAL);
        metaRow.setGravity(Gravity.END);
        LinearLayout.LayoutParams mlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        mlp.topMargin = Theme.dp(this, 2);
        metaRow.addView(meta);
        if (mine && !deleted) {
            TextView ticks = Ui.label(this, " " + ticksFor(m), 10,
                    readByAll(m) ? Theme.TICK_READ : 0xB3FFFFFF, true);
            metaRow.addView(ticks);
        }
        bubble.addView(metaRow, mlp);

        bubble.setOnLongClickListener(v -> {
            v.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
            messageMenu(m);
            return true;
        });

        row.addView(bubble);
        column.addView(row);

        JSONArray reactions = m.optJSONArray("reactions");
        if (reactions != null && reactions.length() > 0 && !deleted) {
            LinearLayout pillRow = new LinearLayout(this);
            pillRow.setOrientation(LinearLayout.HORIZONTAL);
            pillRow.setGravity(mine ? Gravity.END : Gravity.START);
            if (!mine && group) pillRow.setPadding(Theme.dp(this, 36), 0, 0, 0);
            LinearLayout.LayoutParams prlp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            prlp.topMargin = -Theme.dp(this, 8);
            pillRow.setLayoutParams(prlp);
            String myReaction = m.optString("myReaction", "");
            for (int i = 0; i < reactions.length(); i++) {
                JSONObject reaction = reactions.optJSONObject(i);
                if (reaction == null) continue;
                String emoji = reaction.optString("emoji");
                int count = reaction.optInt("count", 1);
                boolean mineR = emoji.equals(myReaction);
                TextView pill = Ui.label(this, emoji + (count > 1 ? " " + count : ""), 12,
                        Theme.TEXT, mineR);
                pill.setBackground(Theme.round(Theme.SURFACE,
                        mineR ? Theme.ACCENT_2 : Theme.LINE, this, 12));
                pill.setPadding(Theme.dp(this, 7), Theme.dp(this, 2), Theme.dp(this, 7), Theme.dp(this, 2));
                LinearLayout.LayoutParams plp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                plp.setMarginStart(Theme.dp(this, 4));
                pill.setLayoutParams(plp);
                pill.setOnClickListener(v -> react(m, emoji));
                pillRow.addView(pill);
            }
            column.addView(pillRow);
        }
        return column;
    }

    private void loadImage(ImageView iv, String url) {
        if (Api.testMode()) {
            int w = Theme.dp(this, 220), h = Theme.dp(this, 150);
            Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            android.graphics.Canvas c = new android.graphics.Canvas(bmp);
            android.graphics.Paint p = new android.graphics.Paint();
            p.setShader(new android.graphics.LinearGradient(0, 0, w, h,
                    Theme.ACCENT, Theme.ACCENT_3, android.graphics.Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, p);
            iv.setImageBitmap(bmp);
            return;
        }
        new Thread(() -> {
            try {
                okhttp3.Request req = new okhttp3.Request.Builder().url(url).build();
                okhttp3.Response res = new okhttp3.OkHttpClient().newCall(req).execute();
                if (res.body() != null) {
                    final Bitmap bmp = BitmapFactory.decodeStream(res.body().byteStream());
                    if (bmp != null) runOnUiThread(() -> iv.setImageBitmap(bmp));
                }
            } catch (Exception ignored) { }
        }).start();
    }

    private void showPhoto(String url) {
        ImageView iv = new ImageView(this);
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setBackgroundColor(Color.BLACK);
        loadImage(iv, url);
        new AlertDialog.Builder(this).setView(iv).setPositiveButton("Close", null).show();
    }

    /* ------------------------------------------------------------ actions */

    private interface ApiCall { void run() throws Exception; }

    private void bg(ApiCall call, boolean reload) {
        new Thread(() -> {
            try {
                call.run();
                runOnUiThread(() -> { load(); loadPinned(); });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void react(JSONObject m, String emoji) {
        bg(() -> Api.get(this).react(m.optString("id"), emoji), true);
    }

    private void messageMenu(JSONObject m) {
        boolean mine = myId != null && myId.equals(m.optString("senderId"));
        boolean deleted = m.optBoolean("deleted");
        List<String> items = new ArrayList<>();
        List<Runnable> actions = new ArrayList<>();
        if (!deleted) {
            items.add("React…");
            actions.add(() -> new AlertDialog.Builder(this)
                    .setTitle("React")
                    .setItems(QUICK_REACTIONS, (d, w) -> react(m, QUICK_REACTIONS[w]))
                    .show());
            items.add("Reply");
            actions.add(() -> {
                editing = null;
                replyingTo = m;
                String who = mine ? "yourself" : memberNames.getOrDefault(m.optString("senderId"), "");
                showContext("Replying to " + who + ": " + previewOf(m));
            });
            items.add("Forward…");
            actions.add(() -> forwardPicker(m));
            items.add(m.optBoolean("pinned") ? "Unpin message" : "Pin message");
            actions.add(() -> bg(() -> Api.get(this).pinMessage(
                    m.optString("id"), !m.optBoolean("pinned")), true));
            items.add(m.optBoolean("starred") ? "Unstar" : "Star");
            actions.add(() -> bg(() -> Api.get(this).starMessage(
                    m.optString("id"), !m.optBoolean("starred")), true));
            if ("text".equals(m.optString("type")) && !m.optString("text").isEmpty()) {
                items.add("Copy text");
                actions.add(() -> {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    cm.setPrimaryClip(ClipData.newPlainText("SendIt", m.optString("text")));
                    Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show();
                });
            }
            long ageMs = System.currentTimeMillis() - parseDate(m.optString("createdAt")).getTime();
            if (mine && "text".equals(m.optString("type")) && ageMs < 15 * 60 * 1000) {
                items.add("Edit");
                actions.add(() -> {
                    replyingTo = null;
                    editing = m;
                    input.setText(m.optString("text"));
                    input.setSelection(input.getText().length());
                    showContext("Editing message");
                    syncSend(true);
                });
            }
        }
        items.add("Delete for me");
        actions.add(() -> bg(() -> Api.get(this).deleteMessage(m.optString("id"), "me"), true));
        if (mine && !deleted) {
            items.add("Delete for everyone");
            actions.add(() -> new AlertDialog.Builder(this)
                    .setTitle("Delete for everyone?")
                    .setMessage("This empties the message for the whole conversation.")
                    .setPositiveButton("Delete", (d, w) ->
                            bg(() -> Api.get(this).deleteMessage(m.optString("id"), "everyone"), true))
                    .setNegativeButton("Cancel", null)
                    .show());
        }
        new AlertDialog.Builder(this)
                .setItems(items.toArray(new String[0]), (d, w) -> actions.get(w).run())
                .show();
    }

    private void forwardPicker(JSONObject m) {
        new Thread(() -> {
            try {
                JSONArray convs = Api.get(this).conversations().optJSONArray("conversations");
                runOnUiThread(() -> {
                    if (convs == null || convs.length() == 0) return;
                    String[] titles = new String[convs.length()];
                    for (int i = 0; i < convs.length(); i++) {
                        titles[i] = convs.optJSONObject(i).optString("title", "Conversation");
                    }
                    new AlertDialog.Builder(this)
                            .setTitle("Forward to…")
                            .setItems(titles, (d, w) -> {
                                String target = convs.optJSONObject(w).optString("id");
                                bg(() -> Api.get(this).forward(m.optString("id"), target), true);
                                Toast.makeText(this, "Forwarded to " + titles[w], Toast.LENGTH_SHORT).show();
                            })
                            .show();
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void chatMenu() {
        List<String> items = new ArrayList<>();
        List<Runnable> actions = new ArrayList<>();
        items.add(chatPinned ? "Unpin chat" : "Pin chat");
        actions.add(() -> bg(() -> {
            Api.get(this).conversationState(conversationId, null, !chatPinned, null, null);
            chatPinned = !chatPinned;
        }, false));
        items.add(chatMuted ? "Unmute" : "Mute for 8 hours");
        actions.add(() -> bg(() -> {
            String until = chatMuted ? ""
                    : new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.US)
                            .format(new Date(System.currentTimeMillis() + 8L * 3600 * 1000));
            Api.get(this).conversationState(conversationId, null, null, null, until);
            chatMuted = !chatMuted;
        }, false));
        items.add(chatArchived ? "Unarchive chat" : "Archive chat");
        actions.add(() -> bg(() -> {
            Api.get(this).conversationState(conversationId, !chatArchived, null, null, null);
            chatArchived = !chatArchived;
        }, false));
        items.add("Mark as unread");
        actions.add(() -> bg(() -> Api.get(this).conversationState(
                conversationId, null, null, true, null), false));
        items.add("Starred messages");
        actions.add(this::showStarred);
        items.add("Clear chat");
        actions.add(() -> new AlertDialog.Builder(this)
                .setTitle("Clear chat?")
                .setMessage("History is hidden for you only. Other people keep theirs.")
                .setPositiveButton("Clear", (d, w) -> bg(() -> Api.get(this).clearChat(conversationId), true))
                .setNegativeButton("Cancel", null)
                .show());
        new AlertDialog.Builder(this)
                .setTitle(title == null ? "Conversation" : title)
                .setItems(items.toArray(new String[0]), (d, w) -> actions.get(w).run())
                .show();
    }

    private void showStarred() {
        new Thread(() -> {
            try {
                JSONArray starred = Api.get(this).starredMessages();
                runOnUiThread(() -> showMessageList("Starred messages", starred));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void showMessageList(String heading, JSONArray msgs) {
        if (msgs == null || msgs.length() == 0) {
            Toast.makeText(this, "Nothing here yet.", Toast.LENGTH_SHORT).show();
            return;
        }
        String[] rows = new String[msgs.length()];
        for (int i = 0; i < msgs.length(); i++) {
            JSONObject m = msgs.optJSONObject(i);
            String who = memberNames.getOrDefault(m.optString("senderId"), "");
            rows[i] = (who.isEmpty() ? "" : who + ": ") + previewOf(m);
        }
        new AlertDialog.Builder(this).setTitle(heading).setItems(rows, null)
                .setPositiveButton("Close", null).show();
    }

    private void searchInChat() {
        EditText field = new EditText(this);
        field.setHint("Search messages");
        field.setTextColor(Theme.TEXT);
        field.setHintTextColor(Theme.FAINT);
        new AlertDialog.Builder(this)
                .setTitle("Search in conversation")
                .setView(field)
                .setPositiveButton("Search", (d, w) -> {
                    String q = field.getText().toString().trim();
                    if (q.length() < 2) return;
                    new Thread(() -> {
                        try {
                            JSONArray results = Api.get(this).searchMessages(q);
                            // Global endpoint; keep this conversation's hits.
                            JSONArray mineOnly = new JSONArray();
                            if (results != null) {
                                for (int i = 0; i < results.length(); i++) {
                                    JSONObject m = results.optJSONObject(i);
                                    if (m != null && conversationId.equals(m.optString("conversationId"))) {
                                        mineOnly.put(m);
                                    }
                                }
                            }
                            runOnUiThread(() -> showMessageList("Results for “" + q + "”", mineOnly));
                        } catch (Exception e) {
                            runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
                        }
                    }).start();
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    /* ------------------------------------------------------------- sending */

    /** The web shows a 46px circle that grows into a labelled pill; native does the same. */
    private void syncSend(boolean animate) {
        if (sendButton == null || input == null) return;
        boolean has = input.getText().toString().trim().length() > 0;
        if (has == sendExpanded) return;
        sendExpanded = has;
        sendButton.setText(has ? "Send" : "↑");
        sendButton.setTextSize(has ? 14 : 20);
        int target = Theme.dp(this, has ? 78 : 46);
        final ViewGroup.LayoutParams lp = sendButton.getLayoutParams();
        if (!animate) {
            lp.width = target;
            sendButton.setLayoutParams(lp);
            return;
        }
        android.animation.ValueAnimator va = android.animation.ValueAnimator.ofInt(lp.width, target);
        va.setDuration(220);
        va.setInterpolator(new android.view.animation.DecelerateInterpolator());
        va.addUpdateListener(a -> {
            lp.width = (int) a.getAnimatedValue();
            sendButton.setLayoutParams(lp);
        });
        va.start();
    }

    private void sendText() {
        final String text = input.getText().toString().trim();
        if (text.isEmpty()) return;
        if (sendButton != null) sendButton.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
        input.setText("");
        Realtime.get().typing(conversationId, false);
        final JSONObject editTarget = editing;
        final JSONObject replyTarget = replyingTo;
        clearContext();
        new Thread(() -> {
            try {
                if (editTarget != null) {
                    Api.get(this).editMessage(editTarget.optString("id"), text);
                } else {
                    Api.get(this).sendText(conversationId, text,
                            replyTarget == null ? null : replyTarget.optString("id"));
                }
                runOnUiThread(this::load);
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void sendPhoto(Uri uri) {
        new Thread(() -> {
            try {
                File tmp = File.createTempFile("photo", ".jpg", getCacheDir());
                try (InputStream in = getContentResolver().openInputStream(uri);
                     FileOutputStream out = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                }
                JSONObject media = Api.get(this).upload(tmp, "image/jpeg");
                Api.get(this).sendMedia(conversationId, "image", media.optString("id"), "image/jpeg", tmp.length(), 0);
                tmp.delete();
                runOnUiThread(this::load);
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    /* -------------------------------------------------------------- voice */

    private void toggleVoice(String messageId, String mediaId) {
        if (messageId.equals(playingId)) {
            stopPlayer();
            load();
            return;
        }
        stopPlayer();
        try {
            player = new MediaPlayer();
            player.setDataSource(Api.get(this).mediaUrl(mediaId));
            player.setOnPreparedListener(mp -> {
                playingId = messageId;
                mp.start();
                load();
            });
            player.setOnCompletionListener(mp -> {
                stopPlayer();
                load();
            });
            player.setOnErrorListener((mp, what, extra) -> {
                stopPlayer();
                return true;
            });
            player.prepareAsync();
        } catch (Exception e) {
            Toast.makeText(this, "Could not play this voice note.", Toast.LENGTH_SHORT).show();
        }
    }

    private void stopPlayer() {
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) { }
            player.release();
            player = null;
        }
        playingId = null;
    }

    private void toggleRecording() {
        if (recording) { stopRecording(); return; }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            askMic.launch(Manifest.permission.RECORD_AUDIO);
            return;
        }
        startRecording();
    }

    private void startRecording() {
        try {
            recorder = new VoiceRecorder();
            recorder.start(this);
            recording = true;
            recordingBar.setVisibility(View.VISIBLE);
            micButton.setTextColor(Theme.DANGER);
            tickRecording();
        } catch (Exception e) {
            Toast.makeText(this, "Could not start recording.", Toast.LENGTH_SHORT).show();
        }
    }

    private void tickRecording() {
        if (!recording) return;
        long ms = recorder.durationMs();
        recordingTime.setText(String.format(Locale.US, " %d:%02d", ms / 60000, (ms / 1000) % 60));
        recordingTime.postDelayed(this::tickRecording, 400);
    }

    private void stopRecording() {
        if (!recording) return;
        recording = false;
        final long duration = recorder.durationMs();
        final File file = recorder.stop();
        recordingBar.setVisibility(View.GONE);
        micButton.setTextColor(Theme.MUTED);
        if (file == null || file.length() < 900) return;
        new Thread(() -> {
            try {
                JSONObject media = Api.get(this).upload(file, "audio/mp4");
                Api.get(this).sendMedia(conversationId, "voice", media.optString("id"), "audio/mp4", file.length(), duration);
                file.delete();
                runOnUiThread(this::load);
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void cancelRecording() {
        if (!recording) return;
        recording = false;
        recorder.cancel();
        recordingBar.setVisibility(View.GONE);
        micButton.setTextColor(Theme.MUTED);
    }

    private void markRead() {
        new Thread(() -> {
            try { Api.get(this).readAll(conversationId); } catch (Exception ignored) { }
        }).start();
    }

    /* ----------------------------------------------------------- realtime */

    @Override
    public void onMessage(JSONObject message) {
        if (message.optString("conversationId").equals(conversationId)) {
            boolean fromPeer = !message.optString("senderId").equals(myId);
            if (fromPeer) messages.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
            typers.remove(message.optString("senderId"));
            runOnUiThread(() -> { load(); markRead(); });
        }
    }

    @Override
    public void onMessageUpdated(JSONObject message) {
        if (message.optString("conversationId").equals(conversationId)) runOnUiThread(this::load);
    }

    @Override
    public void onMessageEvent(String convId) {
        if (conversationId != null && conversationId.equals(convId)) {
            runOnUiThread(() -> { load(); loadPinned(); });
        }
    }

    @Override public void onConversationsChanged() { }

    @Override
    public void onTyping(String convId, String userId, String avatarInitials, String avatarUrl, boolean typing) {
        if (!convId.equals(conversationId) || userId.equals(myId)) return;
        runOnUiThread(() -> {
            if (typing) {
                typers.put(userId, avatarInitials == null || avatarInitials.isEmpty() ? "?" : avatarInitials);
            } else {
                typers.remove(userId);
            }
            refreshSubtitle();
            renderTypingRow();
        });
    }

    @Override
    public void onPresence(String userId, boolean online) {
        if (group) return;
        if (userId != null && userId.equals(peerId)) {
            peerOnline = online;
            runOnUiThread(this::refreshSubtitle);
        }
    }

    @Override
    public void onRead(String convId, String userId) {
        if (convId.equals(conversationId)) runOnUiThread(this::load);
    }
}
