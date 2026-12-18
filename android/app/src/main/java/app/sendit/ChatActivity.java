package app.sendit;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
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
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** One conversation: live messages, grouped, with photo and voice capture. */
public class ChatActivity extends AppCompatActivity implements Realtime.Listener {

    private String conversationId;
    private String title;
    private String myId;
    private String peerId;
    private boolean group;
    private final java.util.HashSet<String> seen = new java.util.HashSet<>();
    private TextView sendButton;
    private LinearLayout header;
    private LinearLayout composer;
    private boolean sendExpanded = false;
    private TextView nameView;
    private String groupNames = "";
    private String peerLastSeen = "";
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
    private ActivityResultLauncher<String> pickImage;
    private ActivityResultLauncher<String> askMic;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        conversationId = getIntent().getStringExtra("conversationId");
        title = getIntent().getStringExtra("title");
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
        markRead();
    }

    @Override
    protected void onStart() {
        super.onStart();
        Realtime rt = Realtime.get();
        rt.addListener(this);
        rt.connect(Api.get(this).base(), Api.get(this).token());
        rt.setActive(conversationId);
        PushService.activeConversationId = conversationId;
    }

    @Override
    protected void onStop() {
        super.onStop();
        Realtime.get().removeListener(this);
        Realtime.get().typing(conversationId, false);
        if (conversationId != null && conversationId.equals(PushService.activeConversationId)) {
            PushService.activeConversationId = null;
        }
    }

    /* ------------------------------------------------------------------ UI */

    private LinearLayout build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Theme.BG);

        header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setBackground(Theme.round(Theme.PANEL, Theme.LINE, this, 18));
        header.setPadding(Theme.dp(this, 10), Theme.dp(this, 9), Theme.dp(this, 12), Theme.dp(this, 9));

        TextView back = Ui.label(this, "\u2039", 26, Theme.TEXT, false);
        back.setGravity(Gravity.CENTER);
        back.setPadding(0, 0, Theme.dp(this, 10), 0);
        back.setOnClickListener(v -> finish());
        header.addView(back);

        header.addView(Ui.avatar(this, title, 38, false));

        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        titles.setPadding(Theme.dp(this, 12), 0, 0, 0);
        TextView name = Ui.label(this, title == null ? "Conversation" : title, 16.5f, Theme.TEXT, true);
        nameView = name;
        name.setLetterSpacing(-0.02f);
        titles.addView(name);
        subtitle = Ui.label(this, "", 12.5f, Theme.MUTED, false);
        titles.addView(subtitle);
        header.addView(titles, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        TextView more = Ui.label(this, "\u22EE", 20, Theme.TEXT, false);
        more.setGravity(Gravity.CENTER);
        more.setPadding(Theme.dp(this, 10), 0, Theme.dp(this, 4), 0);
        more.setContentDescription("Conversation options");
        more.setClickable(true);
        more.setFocusable(true);
        more.setOnClickListener(v -> options());
        header.addView(more);
        LinearLayout.LayoutParams headLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        headLp.setMargins(Theme.dp(this, 8), Theme.dp(this, 8), Theme.dp(this, 8), 0);
        root.addView(header, headLp);

        scroller = new ScrollView(this);
        scroller.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0xFF1A1013, Theme.BG}));
        messages = new LinearLayout(this);
        messages.setOrientation(LinearLayout.VERTICAL);
        messages.setPadding(Theme.dp(this, 12), Theme.dp(this, 12), Theme.dp(this, 12), Theme.dp(this, 12));
        scroller.addView(messages);
        scroller.setOnScrollChangeListener((v, sx, sy, ox, oy) -> condense(sy));
        root.addView(scroller, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        recordingBar = new LinearLayout(this);
        recordingBar.setOrientation(LinearLayout.HORIZONTAL);
        recordingBar.setGravity(Gravity.CENTER_VERTICAL);
        recordingBar.setBackgroundColor(Theme.PANEL);
        recordingBar.setPadding(Theme.dp(this, 16), Theme.dp(this, 10), Theme.dp(this, 16), Theme.dp(this, 10));
        recordingBar.setVisibility(View.GONE);
        TextView dot = Ui.label(this, "\u25CF", 14, Theme.DANGER, false);
        recordingBar.addView(dot);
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
        composer.setBackgroundColor(Theme.BG);
        composer.setPadding(Theme.dp(this, 10), Theme.dp(this, 8), Theme.dp(this, 10), Theme.dp(this, 10));

        TextView photo = Ui.label(this, "\u25A3", 20, Theme.MUTED, false);
        photo.setGravity(Gravity.CENTER);
        photo.setPadding(Theme.dp(this, 6), 0, Theme.dp(this, 10), 0);
        photo.setOnClickListener(v -> pickImage.launch("image/*"));
        composer.addView(photo);

        input = new EditText(this);
        input.setHint("Message");
        input.setTextColor(Theme.TEXT);
        input.setHintTextColor(Theme.MUTED);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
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

        micButton = Ui.label(this, "\u25CF", 18, Theme.MUTED, false);
        micButton.setGravity(Gravity.CENTER);
        micButton.setPadding(Theme.dp(this, 10), 0, Theme.dp(this, 6), 0);
        micButton.setOnClickListener(v -> toggleRecording());
        composer.addView(micButton);

        sendButton = Ui.label(this, "\u2191", 20, Theme.ACCENT_INK, true);
        sendButton.setGravity(Gravity.CENTER);
        sendButton.setBackground(Theme.round(Theme.ACCENT, this, 99));
        sendButton.setContentDescription("Send");
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(Theme.dp(this, 46), Theme.dp(this, 46));
        slp.leftMargin = Theme.dp(this, 6);
        composer.addView(sendButton, slp);
        sendButton.setOnClickListener(v -> sendText());

        root.addView(composer);
        syncSend(false);
        return root;
    }

    /** The web header condenses as the thread scrolls; here the scroll drives the same shrink. */
    private void condense(int scrollY) {
        if (header == null || subtitle == null) return;
        float t = Math.min(1f, Math.max(0f, scrollY / 64f));
        int top = Math.round(Theme.dp(this, 9) * (1 - t) + Theme.dp(this, 5) * t);
        int bottom = Math.round(Theme.dp(this, 9) * (1 - t) + Theme.dp(this, 5) * t);
        header.setPadding(Theme.dp(this, 10), top, Theme.dp(this, 12), bottom);
        subtitle.setAlpha(1f - t);
        subtitle.setVisibility(t > 0.96f ? View.GONE : View.VISIBLE);
        if (nameView != null) nameView.setTextSize(16.5f - 1.5f * t);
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
                        if (members != null) {
                            java.util.List<String> names = new java.util.ArrayList<>();
                            boolean peerOnline = false;
                            boolean peerTaken = false;
                            for (int i = 0; i < members.length(); i++) {
                                JSONObject m = members.optJSONObject(i);
                                if (m == null || m.optString("id").equals(myId)) continue;
                                names.add(m.optString("displayName", "Someone"));
                                if (!peerTaken) {
                                    peerTaken = true;
                                    peerId = m.optString("id");
                                    peerOnline = m.optBoolean("online", false);
                                }
                            }
                            groupNames = android.text.TextUtils.join(", ", names);
                            peerLastSeen = conv.optString("lastSeenAt", "");
                            for (int i = 0; i < members.length(); i++) {
                                JSONObject m = members.optJSONObject(i);
                                if (m != null && m.optString("id").equals(peerId)) peerLastSeen = m.optString("lastSeenAt", peerLastSeen);
                            }
                            if (group) {
                                subtitle.setText(groupNames.isEmpty() ? "Group" : groupNames);
                            } else {
                                subtitle.setText(peerOnline ? "Online" : lastSeenLabel(peerLastSeen));
                            }
                        }
                    }
                    render(msgs);
                });
            } catch (Exception e) {
                runOnUiThread(() -> { if (subtitle != null) subtitle.setText(e.getMessage()); });
            }
        }).start();
    }

    private void render(JSONArray msgs) {
        if (messages == null || msgs == null) return;
        final boolean animateIn = !seen.isEmpty();
        messages.removeAllViews();
        String lastDay = "";
        SimpleDateFormat dayFmt = new SimpleDateFormat("EEEE, d MMM", Locale.getDefault());
        SimpleDateFormat clock = new SimpleDateFormat("h:mm a", Locale.getDefault());
        for (int i = 0; i < msgs.length(); i++) {
            JSONObject m = msgs.optJSONObject(i);
            if (m == null) continue;
            String created = m.optString("createdAt");
            Date when = parseDate(created);
            String day = dayLabel(when);
            if (!day.equals(lastDay)) {
                messages.addView(daySeparator(day));
                lastDay = day;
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
        scroller.post(() -> scroller.fullScroll(ScrollView.FOCUS_DOWN));
    }

    private String lastSeenLabel(String iso) {
        if (iso == null || iso.isEmpty()) return "Offline";
        try {
            Date d = parseDate(iso);
            return "last seen " + new SimpleDateFormat("h:mm a", Locale.getDefault()).format(d);
        } catch (Exception e) {
            return "Offline";
        }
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

    private static String dayLabel(Date d) {
        Calendar now = Calendar.getInstance();
        Calendar then = Calendar.getInstance();
        then.setTime(d);
        if (now.get(Calendar.YEAR) == then.get(Calendar.YEAR) && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)) return "Today";
        now.add(Calendar.DAY_OF_YEAR, -1);
        if (now.get(Calendar.YEAR) == then.get(Calendar.YEAR) && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)) return "Yesterday";
        return new SimpleDateFormat("EEEE, d MMM", Locale.getDefault()).format(d);
    }

    private View daySeparator(String label) {
        TextView tv = Ui.label(this, label.toUpperCase(Locale.getDefault()), 10, Theme.MUTED, true);
        tv.setLetterSpacing(0.1f);
        tv.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = Theme.dp(this, 14);
        lp.bottomMargin = Theme.dp(this, 6);
        tv.setLayoutParams(lp);
        return tv;
    }

    private View bubble(JSONObject m, boolean samePrev, boolean sameNext, String clock) {
        boolean mine = myId != null && myId.equals(m.optString("senderId"));
        String type = m.optString("type", "text");
        String text = m.optString("text", "");

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(mine ? Gravity.END : Gravity.START);
        LinearLayout.LayoutParams rowLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rowLp.topMargin = samePrev ? Theme.dp(this, 2) : Theme.dp(this, 8);
        row.setLayoutParams(rowLp);

        if (!mine && group) {
            FrameLayout spacer = new FrameLayout(this);
            spacer.setLayoutParams(new LinearLayout.LayoutParams(Theme.dp(this, 34), 1));
            row.addView(spacer);
        }

        LinearLayout bubble = new LinearLayout(this);
        bubble.setOrientation(LinearLayout.VERTICAL);
        int pad = Theme.dp(this, 13);
        bubble.setPadding(pad, Theme.dp(this, 9), pad, Theme.dp(this, 7));
        GradientDrawable bg = mine ? Theme.round(Theme.MINE, this, 18) : Theme.round(Theme.THEIRS, this, 18);
        bubble.setBackground(bg);
        bubble.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        if (!mine && group && !samePrev) {
            JSONObject conv = null;
            TextView who = Ui.label(this, "Member", 11, Theme.ACCENT, true);
            bubble.addView(who);
        }

        if ("image".equals(type)) {
            ImageView iv = new ImageView(this);
            int w = (int) (getResources().getDisplayMetrics().widthPixels * 0.62f);
            iv.setLayoutParams(new LinearLayout.LayoutParams(w, (int) (w * 0.68f)));
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iv.setBackground(Theme.round(Theme.PANEL_3, this, 12));
            bubble.addView(iv);
            JSONObject media = m.optJSONObject("media");
            if (media != null) loadImage(iv, Api.get(this).mediaUrl(media.optString("url").replace("/api/media/", "")));
        } else if ("voice".equals(type)) {
            LinearLayout voice = new LinearLayout(this);
            voice.setOrientation(LinearLayout.HORIZONTAL);
            voice.setGravity(Gravity.CENTER_VERTICAL);
            voice.setMinimumWidth(Theme.dp(this, 190));
            TextView play = Ui.label(this, "\u25B6", 14, mine ? Theme.MINE_TEXT : Theme.TEXT, false);
            play.setGravity(Gravity.CENTER);
            GradientDrawable pb = new GradientDrawable();
            pb.setShape(GradientDrawable.OVAL);
            pb.setColor(mine ? 0x1F1A0C05 : 0x22FFFFFF);
            play.setBackground(pb);
            play.setLayoutParams(new LinearLayout.LayoutParams(Theme.dp(this, 32), Theme.dp(this, 32)));
            voice.addView(play);
            WaveformView wave = new WaveformView(this);
            LinearLayout.LayoutParams wlp = new LinearLayout.LayoutParams(0, Theme.dp(this, 26), 1f);
            wlp.leftMargin = Theme.dp(this, 10);
            wlp.rightMargin = Theme.dp(this, 8);
            wave.setLayoutParams(wlp);
            JSONObject media = m.optJSONObject("media");
            int secs = media == null ? 3 : Math.max(1, (int) Math.round(media.optLong("durationMs", 2000) / 1000.0));
            wave.setSeed(secs + m.optString("id").length(), 24);
            voice.addView(wave);
            TextView dur = Ui.label(this, "0:" + String.format(Locale.US, "%02d", secs), 11, mine ? Theme.MINE_META : Theme.MUTED, false);
            voice.addView(dur);
            bubble.addView(voice);
        } else {
            TextView body = Ui.label(this, text, 14.5f, mine ? Theme.MINE_TEXT : Theme.TEXT, false);
            bubble.addView(body);
        }

        TextView meta = Ui.label(this, clock + (mine ? "  \u2713\u2713" : ""), 10.5f, mine ? Theme.MINE_TICK : Theme.MUTED, false);
        meta.setGravity(Gravity.END);
        LinearLayout.LayoutParams mlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        mlp.topMargin = Theme.dp(this, 2);
        bubble.addView(meta, mlp);

        row.addView(bubble);
        return row;
    }

    private void loadImage(ImageView iv, String url) {
        if (Api.testMode()) {
            int w = Theme.dp(this, 220), h = Theme.dp(this, 150);
            Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            android.graphics.Canvas c = new android.graphics.Canvas(bmp);
            android.graphics.Paint p = new android.graphics.Paint();
            p.setShader(new android.graphics.LinearGradient(0, 0, w, h, 0xFF2F6FE4, 0xFF1B2330, android.graphics.Shader.TileMode.CLAMP));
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

    /* ------------------------------------------------------------- sending */

    /** The web shows a 46px circle that grows into a labelled pill; native does the same. */
    private void syncSend(boolean animate) {
        if (sendButton == null || input == null) return;
        boolean has = input.getText().toString().trim().length() > 0;
        if (has == sendExpanded) return;
        sendExpanded = has;
        sendButton.setText(has ? "Send" : "\u2191");
        sendButton.setTextSize(has ? 14 : 20);
        int target = Theme.dp(this, has ? 78 : 46);
        final android.view.ViewGroup.LayoutParams lp = sendButton.getLayoutParams();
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
        new Thread(() -> {
            try {
                Api.get(this).sendText(conversationId, text);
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
            runOnUiThread(() -> { load(); markRead(); });
        }
    }

    @Override public void onMessageUpdated(JSONObject message) { }
    @Override public void onConversationsChanged() { }

    @Override
    public void onTyping(String convId, String userId, boolean typing) {
        if (!convId.equals(conversationId)) return;
        runOnUiThread(() -> subtitle.setText(typing ? "typing\u2026" : "Online"));
    }

    @Override
    public void onPresence(String userId, boolean online) {
        if (group) {
            if (subtitle != null) subtitle.setText(groupNames.isEmpty() ? "Group" : groupNames);
            return;
        }
        if (userId != null && userId.equals(peerId)) {
            runOnUiThread(() -> subtitle.setText(online ? "Online" : "Offline"));
        }
    }

    @Override public void onRead(String convId, String userId) { }

    /* ------------------------------------------------------- options sheet */

    /** Search, block and report, in the one place a person looks for them. */
    private void options() {
        final java.util.List<String> items = new java.util.ArrayList<>();
        items.add("Search in conversation");
        final String who = title == null || title.isEmpty() ? "this person" : title;
        if (group) items.add("Group info");
        if (!group && peerId != null) items.add("Block " + who);
        items.add(group ? "Report this group" : "Report " + who);
        new AlertDialog.Builder(this)
                .setItems(items.toArray(new String[0]), (d, which) -> {
                    String pick = items.get(which);
                    if (pick.startsWith("Search")) search();
                    else if (pick.startsWith("Group info")) groupInfo();
                    else if (pick.startsWith("Block")) blockPerson();
                    else report();
                })
                .show();
    }

    private void search() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Theme.dp(this, 18), Theme.dp(this, 8), Theme.dp(this, 18), 0);

        final EditText query = new EditText(this);
        query.setHint("Search this conversation");
        query.setHintTextColor(Theme.MUTED);
        query.setTextColor(Theme.TEXT);
        query.setSingleLine(true);
        query.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 12));
        query.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        box.addView(query);

        final LinearLayout results = new LinearLayout(this);
        results.setOrientation(LinearLayout.VERTICAL);
        box.addView(results);

        ScrollView scroll = new ScrollView(this);
        scroll.addView(box);
        final AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Search in conversation")
                .setView(scroll)
                .setNegativeButton("Close", null)
                .create();
        query.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            public void afterTextChanged(Editable s) { }
            public void onTextChanged(CharSequence s, int a, int b, int c) {
                final String text = s.toString().trim();
                if (text.length() < 2) { results.removeAllViews(); return; }
                new Thread(() -> {
                    try {
                        final JSONArray hits = Api.get(ChatActivity.this).searchInConversation(conversationId, text);
                        runOnUiThread(() -> renderHits(results, hits));
                    } catch (Exception ignored) { }
                }).start();
            }
        });
        dialog.show();
    }

    private void renderHits(LinearLayout results, JSONArray hits) {
        results.removeAllViews();
        if (hits == null || hits.length() == 0) {
            TextView none = Ui.label(this, "No matches.", 13, Theme.MUTED, false);
            none.setPadding(0, Theme.dp(this, 12), 0, 0);
            results.addView(none);
            return;
        }
        SimpleDateFormat clock = new SimpleDateFormat("d MMM, h:mm a", Locale.getDefault());
        for (int i = 0; i < hits.length(); i++) {
            JSONObject m = hits.optJSONObject(i);
            if (m == null) continue;
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.VERTICAL);
            row.setPadding(0, Theme.dp(this, 10), 0, Theme.dp(this, 10));
            String type = m.optString("type", "text");
            String text = "text".equals(type) ? m.optString("text", "") : ("image".equals(type) ? "Photo" : "Voice message");
            row.addView(Ui.label(this, text, 14, Theme.TEXT, false));
            row.addView(Ui.label(this, clock.format(parseDate(m.optString("createdAt"))), 11, Theme.MUTED, false));
            results.addView(row);
        }
    }

    private void blockPerson() {
        if (peerId == null) return;
        final String who = title == null || title.isEmpty() ? "this person" : title;
        new AlertDialog.Builder(this)
                .setTitle("Block " + who + "?")
                .setMessage("They cannot message you, and this conversation leaves your list. You can unblock them from your account.")
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Block", (d, w) -> new Thread(() -> {
                    String failure = null;
                    try {
                        Api.get(this).block(peerId);
                        // The block is only real when the server says this person is on the list.
                        JSONArray blocked = Api.get(this).blockedUsers();
                        boolean landed = false;
                        for (int i = 0; i < blocked.length(); i++) {
                            JSONObject u = blocked.optJSONObject(i);
                            if (u != null && peerId.equals(u.optString("id"))) landed = true;
                        }
                        if (!landed) failure = "The server did not record the block, so " + who + " can still message you.";
                    } catch (Exception e) {
                        failure = e.getMessage();
                    }
                    final String problem = failure;
                    runOnUiThread(() -> {
                        if (problem == null) {
                            // A toast on a finishing activity is dropped on some devices, which is
                            // how a successful block came back looking like nothing happened.
                            new AlertDialog.Builder(this)
                                    .setTitle("Blocked " + who)
                                    .setMessage("They cannot message you, and this conversation has left your list.")
                                    .setPositiveButton("OK", (d2, w2) -> finish())
                                    .setCancelable(false)
                                    .show();
                        } else {
                            new AlertDialog.Builder(this)
                                    .setTitle("Block did not go through")
                                    .setMessage(problem + " Nothing changed - try again.")
                                    .setPositiveButton("OK", null)
                                    .show();
                        }
                    });
                }).start())
                .show();
    }

    private void report() {
        final String[] labels = {"Spam", "Harassment", "Hate speech", "Nudity or sexual content",
                "Violence", "Pretending to be someone", "Something else"};
        final String[] keys = {"spam", "harassment", "hate", "nudity", "violence", "impersonation", "other"};
        String who = title == null || title.isEmpty() ? "this person" : title;
        new AlertDialog.Builder(this)
                .setTitle(group ? "Report this group" : "Report " + who)
                .setItems(labels, (d, which) -> askForNote(keys[which]))
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void askForNote(final String reason) {
        final EditText note = new EditText(this);
        note.setHint("What happened? (optional)");
        note.setHintTextColor(Theme.MUTED);
        note.setTextColor(Theme.TEXT);
        note.setMinLines(2);
        note.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 12));
        note.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        FrameLayout wrap = new FrameLayout(this);
        wrap.setPadding(Theme.dp(this, 18), Theme.dp(this, 8), Theme.dp(this, 18), 0);
        wrap.addView(note);
        new AlertDialog.Builder(this)
                .setTitle("Send a report")
                .setView(wrap)
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Send", (d, w) -> sendReport(reason, note.getText().toString().trim()))
                .show();
    }

    private void sendReport(final String reason, final String note) {
        new Thread(() -> {
            try {
                Api.get(this).report(group ? null : conversationId, group ? null : peerId, reason, note);
                runOnUiThread(() -> new AlertDialog.Builder(this)
                        .setTitle("Report sent")
                        .setMessage("Thank you. It is recorded, and you can see it any time in Your account, under Your reports.")
                        .setPositiveButton("OK", null)
                        .show());
            } catch (Exception e) {
                runOnUiThread(() -> new AlertDialog.Builder(this)
                        .setTitle("Report did not go through")
                        .setMessage(e.getMessage() + " Nothing was recorded - try again.")
                        .setPositiveButton("OK", null)
                        .show());
            }
        }).start();
    }

    /* ---------------------------------------------------------- group info */

    private void groupInfo() {
        new Thread(() -> {
            try {
                final JSONObject conv = Api.get(this).conversation(conversationId).optJSONObject("conversation");
                runOnUiThread(() -> showGroupInfo(conv));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private void showGroupInfo(JSONObject conv) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Theme.dp(this, 18), Theme.dp(this, 10), Theme.dp(this, 18), 0);

        JSONArray members = conv == null ? null : conv.optJSONArray("members");
        if (members != null) {
            for (int i = 0; i < members.length(); i++) {
                JSONObject m = members.optJSONObject(i);
                if (m == null) continue;
                LinearLayout row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setPadding(0, Theme.dp(this, 7), 0, Theme.dp(this, 7));
                row.addView(Ui.avatar(this, m.optString("displayName"), 34, m.optBoolean("online", false)));
                LinearLayout who = new LinearLayout(this);
                who.setOrientation(LinearLayout.VERTICAL);
                who.setPadding(Theme.dp(this, 12), 0, 0, 0);
                String label = m.optString("displayName");
                if (m.optString("id").equals(myId)) label = label + " (you)";
                who.addView(Ui.label(this, label, 14.5f, Theme.TEXT, true));
                who.addView(Ui.label(this, "@" + m.optString("username"), 11.5f, Theme.MUTED, false));
                row.addView(who);
                box.addView(row);
            }
        }

        final EditText name = new EditText(this);
        name.setText(title == null ? "" : title);
        name.setHint("Group name");
        name.setHintTextColor(Theme.MUTED);
        name.setTextColor(Theme.TEXT);
        name.setSingleLine(true);
        name.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 12));
        name.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        LinearLayout.LayoutParams nlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        nlp.topMargin = Theme.dp(this, 14);
        name.setLayoutParams(nlp);
        box.addView(name);

        ScrollView scroll = new ScrollView(this);
        scroll.addView(box);
        final AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Group info")
                .setView(scroll)
                .setNegativeButton("Close", null)
                .setPositiveButton("Save name", (d, w) -> rename(name.getText().toString().trim()))
                .setNeutralButton("Leave group", (d, w) -> confirmLeave())
                .create();
        dialog.show();
    }

    private void rename(final String next) {
        if (next.isEmpty()) return;
        new Thread(() -> {
            try {
                Api.get(this).renameGroup(conversationId, next);
                runOnUiThread(() -> {
                    title = next;
                    if (nameView != null) nameView.setText(next);
                    Toast.makeText(this, "Group renamed.", Toast.LENGTH_SHORT).show();
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private void confirmLeave() {
        new AlertDialog.Builder(this)
                .setTitle("Leave this group?")
                .setMessage("It disappears from your list. The others keep the conversation.")
                .setNegativeButton("Stay", null)
                .setPositiveButton("Leave", (d, w) -> new Thread(() -> {
                    try {
                        Api.get(this).leaveGroup(conversationId, myId);
                        runOnUiThread(this::finish);
                    } catch (Exception e) {
                        runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
                    }
                }).start())
                .show();
    }
}
