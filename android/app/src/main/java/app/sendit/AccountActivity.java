package app.sendit;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

/**
 * Everything about the account in one place: the photo and name people see, the password,
 * the people you have blocked, and the two ways out. Google Play asks for account deletion
 * inside the app, so it lives here and not only on the website.
 */
public class AccountActivity extends AppCompatActivity {
    private Session session;
    private LinearLayout blockedList;
    private LinearLayout reportsList;
    private EditText nameField;
    private EditText usernameField;
    private EditText bioField;
    private FrameLayout avatarHost;
    private ActivityResultLauncher<String> pickPhoto;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        session = new Session(this);
        if (session.token() == null) {
            startActivity(new Intent(this, LoginActivity.class));
            finish();
            return;
        }
        Edge.go(this);
        ScrollView root = build();
        setContentView(root);
        Edge.padAll(root);

        pickPhoto = registerForActivityResult(new ActivityResultContracts.GetContent(), uri -> {
            if (uri != null) uploadPhoto(uri);
        });
        loadBlocked();
        loadReports();
        loadProfile();
    }

    private String versionName() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "";
        }
    }

    /** The bio is not kept on the device, so the fields are filled from the server. */
    private void loadProfile() {
        new Thread(() -> {
            try {
                JSONObject user = Api.get(this).me().optJSONObject("user");
                if (user == null) return;
                final String bio = user.optString("bio", "");
                runOnUiThread(() -> { if (bioField != null) bioField.setText(bio); });
            } catch (Exception ignored) { }
        }).start();
    }

    private ScrollView build() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Theme.BG);

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setPadding(Theme.dp(this, 18), Theme.dp(this, 10), Theme.dp(this, 18), Theme.dp(this, 32));
        scroll.addView(column);

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        TextView back = Ui.label(this, "\u2039", 26, Theme.TEXT, false);
        back.setGravity(Gravity.CENTER);
        back.setPadding(0, 0, Theme.dp(this, 12), 0);
        back.setContentDescription("Back");
        back.setOnClickListener(v -> finish());
        header.addView(back);
        TextView title = Ui.label(this, "Your account", 22, Theme.TEXT, true);
        title.setLetterSpacing(-0.02f);
        header.addView(title);
        column.addView(header);

        avatarHost = new FrameLayout(this);
        LinearLayout.LayoutParams ahp = new LinearLayout.LayoutParams(Theme.dp(this, 76), Theme.dp(this, 76));
        ahp.topMargin = Theme.dp(this, 22);
        ahp.gravity = Gravity.CENTER_HORIZONTAL;
        avatarHost.setLayoutParams(ahp);
        avatarHost.removeAllViews();
        avatarHost.addView(Ui.avatar(this, session.displayName(), 76, false));
        avatarHost.setContentDescription("Change your photo");
        avatarHost.setClickable(true);
        avatarHost.setFocusable(true);
        avatarHost.setOnClickListener(v -> pickPhoto.launch("image/*"));
        column.addView(avatarHost);

        TextView change = Ui.label(this, "Change photo", 13, Theme.ACCENT, true);
        change.setGravity(Gravity.CENTER);
        change.setPadding(0, Theme.dp(this, 10), 0, Theme.dp(this, 4));
        change.setOnClickListener(v -> pickPhoto.launch("image/*"));
        column.addView(change);

        TextView handle = Ui.label(this, "@" + session.username(), 12.5f, Theme.MUTED, false);
        handle.setGravity(Gravity.CENTER);
        handle.setPadding(0, 0, 0, Theme.dp(this, 18));
        column.addView(handle);

        column.addView(fieldLabel("Name"));
        nameField = field("Your name", session.displayName(), InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        column.addView(nameField);
        column.addView(fieldLabel("Username"));
        usernameField = field("username", session.username(), InputType.TYPE_CLASS_TEXT);
        column.addView(usernameField);
        column.addView(fieldLabel("About"));
        bioField = field("A line about you (optional)", "", InputType.TYPE_CLASS_TEXT);
        column.addView(bioField);

        TextView save = action("Save profile", true);
        save.setOnClickListener(v -> saveProfile());
        column.addView(save);

        column.addView(sectionLabel("Password"));
        final EditText current = field("Current password", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        final EditText next = field("New password (8+ characters)", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        column.addView(current);
        column.addView(next);
        TextView changePassword = action("Change password", false);
        changePassword.setOnClickListener(v -> changePassword(current, next));
        column.addView(changePassword);

        column.addView(sectionLabel("Your reports"));
        reportsList = new LinearLayout(this);
        reportsList.setOrientation(LinearLayout.VERTICAL);
        column.addView(reportsList);

        column.addView(sectionLabel("Blocked people"));
        blockedList = new LinearLayout(this);
        blockedList.setOrientation(LinearLayout.VERTICAL);
        column.addView(blockedList);

        column.addView(sectionLabel("Session"));
        TextView signOut = action("Sign out", false);
        signOut.setOnClickListener(v -> confirmSignOut());
        column.addView(signOut);
        TextView delete = action("Delete my account", false);
        delete.setTextColor(Theme.DANGER);
        delete.setOnClickListener(v -> confirmDelete());
        column.addView(delete);

        TextView version = Ui.label(this, "SendIt " + versionName(), 11, Theme.MUTED, false);
        version.setGravity(Gravity.CENTER);
        version.setPadding(0, Theme.dp(this, 22), 0, 0);
        column.addView(version);
        return scroll;
    }

    private TextView fieldLabel(String text) {
        TextView tv = Ui.label(this, text, 12, Theme.MUTED, true);
        tv.setPadding(0, Theme.dp(this, 6), 0, Theme.dp(this, 5));
        return tv;
    }

    private TextView sectionLabel(String text) {
        TextView tv = Ui.label(this, text, 11, Theme.MUTED, true);
        tv.setLetterSpacing(0.08f);
        tv.setAllCaps(true);
        tv.setPadding(0, Theme.dp(this, 26), 0, Theme.dp(this, 8));
        return tv;
    }

    private EditText field(String hint, String value, int inputType) {
        EditText f = new EditText(this);
        f.setHint(hint);
        f.setText(value);
        f.setHintTextColor(Theme.MUTED);
        f.setTextColor(Theme.TEXT);
        f.setInputType(inputType);
        f.setSingleLine(true);
        f.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 12));
        f.setPadding(Theme.dp(this, 14), Theme.dp(this, 10), Theme.dp(this, 14), Theme.dp(this, 10));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = Theme.dp(this, 8);
        f.setLayoutParams(lp);
        return f;
    }

    private TextView action(String text, boolean primary) {
        TextView tv = Ui.label(this, text, 14, primary ? Color.WHITE : Theme.TEXT, true);
        tv.setGravity(Gravity.CENTER);
        tv.setPadding(0, Theme.dp(this, 12), 0, Theme.dp(this, 12));
        tv.setBackground(primary ? Theme.gradient(this, 14) : Theme.round(Theme.PANEL_2, Theme.LINE, this, 14));
        tv.setClickable(true);
        tv.setFocusable(true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = Theme.dp(this, 4);
        tv.setLayoutParams(lp);
        return tv;
    }

    /* -------------------------------------------------------------- actions */

    private void saveProfile() {
        final String name = nameField.getText().toString().trim();
        final String username = usernameField.getText().toString().trim().toLowerCase();
        final String bio = bioField.getText().toString().trim();
        new Thread(() -> {
            try {
                JSONObject res = Api.get(this).updateProfile(name, username, bio);
                JSONObject user = res.optJSONObject("user");
                String savedName = user == null ? name : user.optString("displayName", name);
                String savedUser = user == null ? username : user.optString("username", username);
                session.updateProfile(savedName, savedUser);
                runOnUiThread(() -> {
                    avatarHost.removeAllViews();
                    avatarHost.addView(Ui.avatar(this, savedName, 76, false));
                    Toast.makeText(this, "Profile saved.", Toast.LENGTH_SHORT).show();
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private void changePassword(EditText current, EditText next) {
        final String a = current.getText().toString();
        final String b = next.getText().toString();
        if (b.length() < 8) {
            Toast.makeText(this, "New password must be at least 8 characters.", Toast.LENGTH_SHORT).show();
            return;
        }
        new Thread(() -> {
            try {
                Api.get(this).changePassword(a, b);
                runOnUiThread(() -> {
                    current.setText("");
                    next.setText("");
                    Toast.makeText(this, "Password changed.", Toast.LENGTH_SHORT).show();
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private void uploadPhoto(Uri uri) {
        new Thread(() -> {
            try {
                File tmp = File.createTempFile("avatar", ".jpg", getCacheDir());
                try (InputStream in = getContentResolver().openInputStream(uri);
                     FileOutputStream out = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                }
                JSONObject media = Api.get(this).upload(tmp, "image/jpeg");
                Api.get(this).setAvatar(media.optString("id"));
                tmp.delete();
                runOnUiThread(() -> Toast.makeText(this, "Photo updated.", Toast.LENGTH_SHORT).show());
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    /** What this account reported, so a report is visibly recorded rather than a message into the dark. */
    private void loadReports() {
        new Thread(() -> {
            try {
                final JSONArray reports = Api.get(this).myReports();
                runOnUiThread(() -> renderReports(reports));
            } catch (Exception e) {
                runOnUiThread(() -> renderReports(new JSONArray()));
            }
        }).start();
    }

    private void renderReports(JSONArray reports) {
        if (reportsList == null) return;
        reportsList.removeAllViews();
        if (reports == null || reports.length() == 0) {
            reportsList.addView(Ui.label(this, "None. Reporting a person or a group from the conversation menu records it here.", 12.5f, Theme.MUTED, false));
            return;
        }
        for (int i = 0; i < reports.length(); i++) {
            JSONObject r = reports.optJSONObject(i);
            if (r == null) continue;
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.VERTICAL);
            row.setPadding(0, Theme.dp(this, 8), 0, Theme.dp(this, 8));
            JSONObject who = r.optJSONObject("reportedUser");
            String name = who != null ? who.optString("displayName") : "A conversation";
            row.addView(Ui.label(this, name, 14.5f, Theme.TEXT, true));
            row.addView(Ui.label(this, reasonLabel(r.optString("reason")) + " - " + r.optString("status"), 12, Theme.MUTED, false));
            reportsList.addView(row);
        }
    }

    private static String reasonLabel(String reason) {
        if ("spam".equals(reason)) return "Spam";
        if ("harassment".equals(reason)) return "Harassment";
        if ("hate".equals(reason)) return "Hate speech";
        if ("nudity".equals(reason)) return "Nudity or sexual content";
        if ("violence".equals(reason)) return "Violence";
        if ("impersonation".equals(reason)) return "Pretending to be someone";
        return "Something else";
    }

    private void loadBlocked() {
        new Thread(() -> {
            try {
                final JSONArray users = Api.get(this).blockedUsers();
                runOnUiThread(() -> renderBlocked(users));
            } catch (Exception e) {
                runOnUiThread(() -> renderBlocked(new JSONArray()));
            }
        }).start();
    }

    private void renderBlocked(JSONArray users) {
        if (blockedList == null) return;
        blockedList.removeAllViews();
        if (users == null || users.length() == 0) {
            TextView empty = Ui.label(this, "Nobody. Blocking someone stops them messaging you and hides the thread.", 12.5f, Theme.MUTED, false);
            blockedList.addView(empty);
            return;
        }
        for (int i = 0; i < users.length(); i++) {
            final JSONObject u = users.optJSONObject(i);
            if (u == null) continue;
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Theme.dp(this, 8), 0, Theme.dp(this, 8));
            row.addView(Ui.avatar(this, u.optString("displayName"), 36, false));
            LinearLayout who = new LinearLayout(this);
            who.setOrientation(LinearLayout.VERTICAL);
            who.setPadding(Theme.dp(this, 12), 0, 0, 0);
            who.addView(Ui.label(this, u.optString("displayName"), 14.5f, Theme.TEXT, true));
            who.addView(Ui.label(this, "@" + u.optString("username"), 12, Theme.MUTED, false));
            row.addView(who, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            final String id = u.optString("id");
            final String name = u.optString("displayName");
            TextView unblock = Ui.label(this, "Unblock", 12.5f, Theme.ACCENT, true);
            unblock.setPadding(Theme.dp(this, 12), Theme.dp(this, 8), Theme.dp(this, 12), Theme.dp(this, 8));
            unblock.setBackground(Theme.round(Theme.PANEL_2, Theme.LINE, this, 99));
            unblock.setOnClickListener(v -> new Thread(() -> {
                try {
                    Api.get(this).unblock(id);
                    runOnUiThread(() -> {
                        loadBlocked();
                        new AlertDialog.Builder(this)
                                .setTitle("Unblocked " + name)
                                .setMessage("They can message you again.")
                                .setPositiveButton("OK", null)
                                .show();
                    });
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show());
                }
            }).start());
            row.addView(unblock);
            blockedList.addView(row);
        }
    }

    private void confirmSignOut() {
        new AlertDialog.Builder(this)
                .setTitle("Sign out?")
                .setMessage("Notifications stop until you sign in again.")
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Sign out", (d, w) -> signOut())
                .show();
    }

    private void confirmDelete() {
        new AlertDialog.Builder(this)
                .setTitle("Delete your account?")
                .setMessage("Your account, your direct conversations and their messages are removed for everyone. This cannot be undone.")
                .setNegativeButton("Keep my account", null)
                .setPositiveButton("Delete", (d, w) -> new Thread(() -> {
                    try {
                        Api.get(this).deleteAccount();
                        runOnUiThread(() -> new AlertDialog.Builder(this)
                                .setTitle("Your account is deleted")
                                .setMessage("The account, its conversations and their messages are gone. Nothing was kept.")
                                .setPositiveButton("OK", (d2, w2) -> signOut())
                                .setCancelable(false)
                                .show());
                    } catch (Exception e) {
                        runOnUiThread(() -> new AlertDialog.Builder(this)
                                .setTitle("Delete did not go through")
                                .setMessage(e.getMessage() + " Your account is still there - try again.")
                                .setPositiveButton("OK", null)
                                .show());
                    }
                }).start())
                .show();
    }

    private void signOut() {
        PushService.stop(this);
        Realtime.get().disconnect();
        new Session(this).clear();
        startActivity(new Intent(this, LoginActivity.class));
        finish();
    }
}
