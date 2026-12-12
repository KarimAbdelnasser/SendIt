package app.sendit;

import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.text.method.PasswordTransformationMethod;
import android.view.Gravity;
import android.view.View;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;

/** Sign in or create the account. One screen, two modes. */
public class LoginActivity extends AppCompatActivity {
    private boolean signUp = false;
    private EditText nameField;
    private EditText emailField;
    private EditText identifierField;
    private EditText passwordField;
    private TextView errorView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Theme.init(this);
        if (new Session(this).token() != null) {
            startActivity(new Intent(this, ConversationsActivity.class));
            finish();
            return;
        }
        Edge.go(this);
        show();
    }

    private void show() {
        LinearLayout root = build();
        setContentView(root);
        Edge.padAll(root);
    }

    private EditText input(String hint, int inputType) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setInputType(inputType);
        e.setTextColor(Theme.TEXT);
        e.setHintTextColor(Theme.MUTED);
        e.setBackground(Theme.round(Theme.SURFACE, Theme.LINE, this, 14));
        e.setPadding(Theme.dp(this, 14), Theme.dp(this, 12), Theme.dp(this, 14), Theme.dp(this, 12));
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

        android.widget.ImageView dove = new android.widget.ImageView(this);
        dove.setImageResource(R.drawable.ic_dove);
        dove.setBackground(Theme.gradient(this, 18));
        dove.setPadding(Theme.dp(this, 12), Theme.dp(this, 12), Theme.dp(this, 12), Theme.dp(this, 12));
        LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(Theme.dp(this, 64), Theme.dp(this, 64));
        dlp.bottomMargin = Theme.dp(this, 18);
        root.addView(dove, dlp);

        LinearLayout brand = new LinearLayout(this);
        brand.setOrientation(LinearLayout.HORIZONTAL);
        brand.setGravity(Gravity.CENTER_VERTICAL);
        TextView wordmark = Ui.label(this, "SendIt", 34, Theme.TEXT, true);
        wordmark.setLetterSpacing(-0.03f);
        brand.addView(wordmark);
        TextView ver = Ui.label(this, "3.0", 11, Theme.TICK_READ, true);
        ver.setBackground(Theme.round(Theme.dark ? 0xFF123B3A : 0xFFE0F5F1, this, 10));
        ver.setPadding(Theme.dp(this, 7), Theme.dp(this, 2), Theme.dp(this, 7), Theme.dp(this, 2));
        LinearLayout.LayoutParams vlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        vlp.setMarginStart(Theme.dp(this, 8));
        brand.addView(ver, vlp);
        root.addView(brand);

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

        root.addView(nameField);
        root.addView(emailField);
        root.addView(identifierField);
        root.addView(passwordField);

        Button action = new Button(this);
        action.setText(signUp ? "Create account" : "Sign in");
        action.setTextColor(0xFFFFFFFF);
        action.setAllCaps(false);
        action.setTypeface(Theme.bold());
        action.setBackground(Theme.gradient(this, 16));
        action.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Theme.dp(this, 52)));
        action.setOnClickListener(v -> submit());
        root.addView(action);

        TextView toggle = Ui.label(this, signUp ? "I already have an account" : "Create an account", 14, Theme.ACCENT_2, true);
        toggle.setPadding(0, Theme.dp(this, 18), 0, 0);
        toggle.setOnClickListener(v -> {
            signUp = !signUp;
            show();
        });
        root.addView(toggle);

        errorView = Ui.label(this, "", 13, Theme.DANGER, false);
        errorView.setPadding(0, Theme.dp(this, 12), 0, 0);
        root.addView(errorView);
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
                    startActivity(new Intent(this, ConversationsActivity.class));
                    finish();
                });
            } catch (Exception e) {
                runOnUiThread(() -> errorView.setText(e.getMessage()));
            }
        }).start();
    }
}
