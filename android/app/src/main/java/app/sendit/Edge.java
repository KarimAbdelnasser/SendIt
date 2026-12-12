package app.sendit;

import android.app.Activity;
import android.view.View;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/**
 * Edge-to-edge is forced on Android 15 and up for apps targeting 35+, so every screen
 * draws behind the status and navigation bars. These helpers hand the real insets back
 * to the views that need them instead of guessing a padding.
 */
public final class Edge {
    private Edge() { }

    public static void go(Activity activity) {
        WindowCompat.setDecorFitsSystemWindows(activity.getWindow(), false);
        WindowInsetsControllerCompat c =
                WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView());
        // Light theme needs dark system-bar icons, dark theme needs light ones.
        c.setAppearanceLightStatusBars(!Theme.dark);
        c.setAppearanceLightNavigationBars(!Theme.dark);
    }

    /** Pads one view's top by the status bar and another's bottom by the nav bar or the keyboard. */
    public static void pad(View root, final View top, final View bottom) {
        final int topLeft = top.getPaddingLeft();
        final int topBase = top.getPaddingTop();
        final int topRight = top.getPaddingRight();
        final int topBottom = top.getPaddingBottom();
        final int bottomLeft = bottom.getPaddingLeft();
        final int bottomTop = bottom.getPaddingTop();
        final int bottomRight = bottom.getPaddingRight();
        final int bottomBase = bottom.getPaddingBottom();
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, wi) -> {
            Insets bars = wi.getInsets(WindowInsetsCompat.Type.systemBars());
            Insets ime = wi.getInsets(WindowInsetsCompat.Type.ime());
            top.setPadding(topLeft, topBase + bars.top, topRight, topBottom);
            bottom.setPadding(bottomLeft, bottomTop, bottomRight,
                    bottomBase + Math.max(bars.bottom, ime.bottom));
            return wi;
        });
        ViewCompat.requestApplyInsets(root);
    }

    /** Same, for a single scrolling column: status bar at the top, nav bar or keyboard at the bottom. */
    public static void padAll(View root) {
        final int left = root.getPaddingLeft();
        final int topBase = root.getPaddingTop();
        final int right = root.getPaddingRight();
        final int bottomBase = root.getPaddingBottom();
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, wi) -> {
            Insets bars = wi.getInsets(WindowInsetsCompat.Type.systemBars());
            Insets ime = wi.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(left, topBase + bars.top, right,
                    bottomBase + Math.max(bars.bottom, ime.bottom));
            return wi;
        });
        ViewCompat.requestApplyInsets(root);
    }
}
