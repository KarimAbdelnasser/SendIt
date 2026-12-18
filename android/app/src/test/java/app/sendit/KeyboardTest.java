package app.sendit;

import android.app.Activity;
import android.os.Looper;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import org.robolectric.annotation.GraphicsMode;
import static org.junit.Assert.*;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.android.controller.ActivityController;

import java.io.File;
import java.io.FileOutputStream;

/**
 * Measures the create-account button with the keyboard up: before the fix it sat under the
 * keyboard, and this prints the number rather than trusting the eye.
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w360dp-h808dp-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class KeyboardTest {

    private static final int W = 720;
    private static final int H = 1616;
    private static final int KEYBOARD = 635;   // Keyboard starts at y=981 on the reported device viewport

    private <T extends View> T find(View root, Class<T> type) {
        if (type.isInstance(root)) return type.cast(root);
        if (root instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) root;
            for (int i = 0; i < g.getChildCount(); i++) {
                T hit = find(g.getChildAt(i), type);
                if (hit != null) return hit;
            }
        }
        return null;
    }

    private java.util.List<TextView> texts(View root, java.util.List<TextView> into) {
        if (root instanceof TextView) into.add((TextView) root);
        if (root instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) root;
            for (int i = 0; i < g.getChildCount(); i++) texts(g.getChildAt(i), into);
        }
        return into;
    }

    private void layout(Activity a) {
        View decor = a.getWindow().getDecorView();
        decor.measure(View.MeasureSpec.makeMeasureSpec(W, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(H, View.MeasureSpec.EXACTLY));
        decor.layout(0, 0, W, H);
    }

    private void keyboard(Activity a) {
        WindowInsetsCompat insets = new WindowInsetsCompat.Builder()
                .setInsets(WindowInsetsCompat.Type.systemBars(), Insets.of(0, 48, 0, 48))
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.of(0, 0, 0, KEYBOARD))
                .build();
        ViewGroup content = a.findViewById(android.R.id.content);
        ViewCompat.dispatchApplyWindowInsets(content.getChildAt(0), insets);
        Shadows.shadowOf(Looper.getMainLooper()).idle();
        layout(a);
        a.getWindow().getDecorView().getViewTreeObserver().dispatchOnPreDraw();
    }

    private int bottomOf(View v) {
        int[] loc = new int[2];
        v.getLocationInWindow(loc);
        return loc[1] + v.getHeight();
    }

    @Test public void createAccount() throws Exception { check(true); }
    @Test public void signIn() throws Exception { check(false); }

    private void check(boolean signup) throws Exception {
        ActivityController<LoginActivity> controller = Robolectric.buildActivity(LoginActivity.class).setup();
        LoginActivity a = controller.get();
        View decor = a.getWindow().getDecorView();
        layout(a);
        if (signup) {
            for (TextView t : texts(decor, new java.util.ArrayList<>())) {
                if ("Create an account".contentEquals(t.getText())) { t.performClick(); break; }
            }
            layout(a);
        }
        Button action = find(decor, Button.class);
        assertEquals(signup ? "Create account" : "Sign in", action.getText().toString());
        boolean baseline = new File("/tmp/sendit-keyboard-baseline").exists();
        String mode = signup ? "create" : "signin";
        StringBuilder report = new StringBuilder();
        for (EditText field : collect(decor, new java.util.ArrayList<>())) {
            if (!field.isShown()) continue;
            assertTrue(field.requestFocus());
            keyboard(a);
            int bottom = bottomOf(action);
            int gap = H - KEYBOARD - bottom;
            report.append(field.getHint()).append(": button y=").append(bottom - action.getHeight())
                  .append("..").append(bottom).append(", keyboard y=").append(H - KEYBOARD)
                  .append(", gap=").append(gap).append('\n');
            if (!baseline) assertTrue(report.toString(), gap >= Theme.dp(a, 16));
            if ("Password".contentEquals(field.getHint())) {
                assertTrue(field.createAccessibilityNodeInfo().isPassword());
                Bitmap bmp = Bitmap.createBitmap(W, H - KEYBOARD, Bitmap.Config.ARGB_8888);
                decor.draw(new Canvas(bmp));
                try (FileOutputStream out = new FileOutputStream("/downloads/sendit-keyboard-" + mode
                        + (baseline ? "-before" : "-after") + ".png")) {
                    bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
            }
        }
        try (FileOutputStream out = new FileOutputStream("/downloads/sendit-keyboard-" + mode
                + (baseline ? "-before" : "-after") + ".txt")) {
            out.write(report.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
        controller.pause().stop().destroy();
    }

    private java.util.List<EditText> collect(View root, java.util.List<EditText> into) {
        if (root instanceof EditText) into.add((EditText) root);
        if (root instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) root;
            for (int i = 0; i < g.getChildCount(); i++) collect(g.getChildAt(i), into);
        }
        return into;
    }
}
