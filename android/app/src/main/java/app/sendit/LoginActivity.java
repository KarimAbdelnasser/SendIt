package app.sendit;

import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.text.method.PasswordTransformationMethod;
import android.view.Gravity;
import android.view.View;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.ViewGroup;
import androidx.core.view.OneShotPreDrawListener;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import org.json.JSONObject;

/** Sign in or create the account. One screen, two modes. */
public class LoginActivity extends AppCompatActivity {
    private boolean signUp = false;
    private EditText nameField;
    private EditText emailField;
    private EditText identifierField;
    private EditText passwordField;
    private TextView errorView;
    private ScrollView scroll;
    private View actionButton;
    private boolean imeVisible;
    private boolean revealQueued;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (new Session(this).token() != null) {
            startActivity(new Intent(this, ConversationsActivity.class));
            finish();
            return;
        }
        Edge.go(this);
        show();
    }

    private void show() {
        imeVisible = false;
        revealQueued = false;
        LinearLayout column = build();
        scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setClipToPadding(true);
        scroll.setBackgroundColor(Theme.BG);
        scroll.addView(column, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        setContentView(scroll);
        applyInsets();
    }

    /**
     * The status bar and the keyboard are padding on the scroll view, not on the column, so the
     * column keeps its exact look while the view is free to scroll clear of the keyboard.
     */
    private void applyInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(scroll, (v, wi) -> {
            Insets bars = wi.getInsets(WindowInsetsCompat.Type.systemBars());
            Insets ime = wi.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(0, bars.top, 0, Math.max(bars.bottom, ime.bottom));
            imeVisible = ime.bottom > bars.bottom;
            ensureActionVisible();
            return wi;
        });
        ViewCompat.requestApplyInsets(scroll);
    }

    /** Scrolls until the submit button sits fully above the keyboard, with real clearance. */
    private void ensureActionVisible() {
        if (!imeVisible || revealQueued || scroll == null || actionButton == null
                || !(scroll.findFocus() instanceof EditText)) return;
        final ScrollView viewport = scroll;
        final View action = actionButton;
        revealQueued = true;
        OneShotPreDrawListener.add(viewport, () -> {
            if (scroll != viewport) return;
            revealQueued = false;
            if (!imeVisible || !(viewport.findFocus() instanceof EditText)) return;
            int[] origin = new int[2];
            int[] button = new int[2];
            viewport.getLocationInWindow(origin);
            action.getLocationInWindow(button);
            int buttonBottom = button[1] - origin[1] + action.getHeight();
            int limit = viewport.getHeight() - viewport.getPaddingBottom() - Theme.dp(this, 20);
            if (buttonBottom > limit) viewport.scrollBy(0, buttonBottom - limit);
        });
        viewport.invalidate();
    }

    private void watchFocus(EditText field) {
        field.setOnFocusChangeListener((v, hasFocus) -> {
            if (hasFocus) ensureActionVisible();
        });
    }

    private EditText input(String hint, int inputType) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setInputType(inputType);
        e.setTextColor(Theme.TEXT);
        e.setHintTextColor(Theme.MUTED);
        e.setTextSize(16);
        e.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 12));
        e.setPadding(Theme.dp(this, 13), Theme.dp(this, 12), Theme.dp(this, 13), Theme.dp(this, 12));
        e.setMinHeight(Theme.dp(this, 49));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = Theme.dp(this, 10);
        e.setLayoutParams(lp);
        return e;
    }

    private LinearLayout build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Theme.BG);
        root.setPadding(Theme.dp(this, 24), Theme.dp(this, 56), Theme.dp(this, 24), Theme.dp(this, 24));
        root.setGravity(Gravity.CENTER_HORIZONTAL);

        TextView wordmark = Ui.label(this, "SendIt", 34, Theme.TEXT, true);
        wordmark.setLetterSpacing(-0.03f);
        root.addView(wordmark);

        TextView tagline = Ui.label(this, "Messages that actually arrive.", 14, Theme.MUTED, false);
        LinearLayout.LayoutParams tlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tlp.bottomMargin = Theme.dp(this, 28);
        tagline.setLayoutParams(tlp);
        root.addView(tagline);

        nameField = input("Your name", InputType.TYPE_TEXT_VARIATION_PERSON_NAME);
        emailField = input("Email", InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        identifierField = input("Email or username", InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        passwordField = input("Password", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        // A masked field must not hand its contents to anything reading the screen.
        passwordField.setTransformationMethod(PasswordTransformationMethod.getInstance());
        passwordField.setAccessibilityDelegate(new View.AccessibilityDelegate() {
            @Override
            public void onInitializeAccessibilityNodeInfo(View host, AccessibilityNodeInfo info) {
                super.onInitializeAccessibilityNodeInfo(host, info);
                info.setPassword(true);
                info.setText("");
                info.setContentDescription("Password");
            }
        });

        nameField.setVisibility(signUp ? android.view.View.VISIBLE : android.view.View.GONE);
        emailField.setVisibility(signUp ? android.view.View.VISIBLE : android.view.View.GONE);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(Theme.dp(this, 22), Theme.dp(this, 22), Theme.dp(this, 22), Theme.dp(this, 22));
        card.setBackground(Theme.round(Theme.PANEL, this, 24));
        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        cardLp.topMargin = Theme.dp(this, 22);
        card.setLayoutParams(cardLp);
        root.addView(card);

        card.addView(nameField);
        card.addView(emailField);
        card.addView(identifierField);
        card.addView(passwordField);
        watchFocus(nameField);
        watchFocus(emailField);
        watchFocus(identifierField);
        watchFocus(passwordField);

        Button action = new Button(this);
        action.setText(signUp ? "Create account" : "Sign in");
        action.setTextColor(Theme.ACCENT_INK);
        action.setTextSize(14.5f);
        action.setAllCaps(false);
        action.setTypeface(Theme.bold());
        action.setBackground(Theme.round(Theme.ACCENT, this, 12));
        LinearLayout.LayoutParams actionLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Theme.dp(this, 47));
        actionLp.topMargin = Theme.dp(this, 6);
        action.setLayoutParams(actionLp);
        action.setOnClickListener(v -> submit());
        actionButton = action;
        card.addView(action);

        TextView toggle = Ui.label(this, signUp ? "I already have an account" : "Create an account", 14, Theme.ACCENT, false);
        toggle.setPadding(0, Theme.dp(this, 18), 0, 0);
        toggle.setOnClickListener(v -> {
            signUp = !signUp;
            show();
        });
        card.addView(toggle);

        errorView = Ui.label(this, "", 13, Theme.DANGER, false);
        errorView.setPadding(0, Theme.dp(this, 12), 0, 0);
        card.addView(errorView);
        return root;
    }

    private void submit() {
        final String identifier = identifierField.getText().toString().trim();
        final String password = passwordField.getText().toString();
        final String name = nameField.getText().toString().trim();
        final String email = emailField.getText().toString().trim();
        if (identifier.isEmpty() || password.isEmpty()) {
            errorView.setText("Fill in every field.");
            return;
        }
        new Thread(() -> {
            try {
                JSONObject res = signUp
                        ? Api.get(this).register(name, identifier, email, password)
                        : Api.get(this).login(identifier, password);
                JSONObject user = res.getJSONObject("user");
                Api.get(this).session().save(res.getString("token"), user.getString("id"), user.getString("displayName"), user.getString("username"));
                runOnUiThread(() -> {
                    PushService.start(this);
                    startActivity(new Intent(this, ConversationsActivity.class));
                    finish();
                });
            } catch (Exception e) {
                runOnUiThread(() -> errorView.setText(e.getMessage()));
            }
        }).start();
    }
}
