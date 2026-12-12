package app.sendit;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Small builders so screens stay readable and every avatar, dot and pill looks the same. */
public final class Ui {
    private Ui() {}

    public static String initials(String name) {
        if (name == null || name.trim().isEmpty()) return "?";
        String[] parts = name.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(2, parts.length); i++) {
            if (!parts[i].isEmpty()) sb.append(Character.toUpperCase(parts[i].charAt(0)));
        }
        return sb.toString();
    }

    public static TextView label(Context c, String text, int sizeSp, int color, boolean bold) {
        TextView tv = new TextView(c);
        tv.setText(text);
        tv.setTextSize(sizeSp);
        tv.setTextColor(color);
        if (bold) tv.setTypeface(Theme.bold());
        tv.setIncludeFontPadding(false);
        return tv;
    }

    /** Circular avatar with initials; a photo can be layered on top by the caller. */
    public static FrameLayout avatar(Context c, String name, int sizeDp, boolean online) {
        return avatarInitials(c, initials(name), name, sizeDp, online);
    }

    /**
     * Avatar from server-provided initials (the typing payload carries
     * avatarInitials, deliberately no name). The gradient family is seeded by
     * {@code seed} so the same person keeps the same colours everywhere.
     */
    public static FrameLayout avatarInitials(Context c, String initials, String seed, int sizeDp, boolean online) {
        FrameLayout wrap = new FrameLayout(c);
        int size = Theme.dp(c, sizeDp);
        wrap.setLayoutParams(new LinearLayout.LayoutParams(size, size));

        TextView circle = label(c, initials == null || initials.isEmpty() ? "?" : initials,
                Math.round(sizeDp / 3f), Color.WHITE, true);
        circle.setGravity(Gravity.CENTER);
        int[] stops = avatarStops(seed);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR, stops);
        bg.setShape(GradientDrawable.OVAL);
        circle.setBackground(bg);
        wrap.addView(circle, new FrameLayout.LayoutParams(size, size));

        if (online) {
            View dot = new View(c);
            GradientDrawable dotBg = new GradientDrawable();
            dotBg.setShape(GradientDrawable.OVAL);
            dotBg.setColor(Theme.LIVE);
            dotBg.setStroke(Theme.dp(c, 2), Theme.PANEL);
            dot.setBackground(dotBg);
            int d = Theme.dp(c, 12);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(d, d);
            lp.gravity = Gravity.BOTTOM | Gravity.END;
            wrap.addView(dot, lp);
        }
        return wrap;
    }

    // The web's eight avatar gradient families (.g0-.g7 in styles.css).
    private static final int[][] AVATAR_FAMILIES = {
            {0xFF6366F1, 0xFF8B5CF6}, {0xFF0EA5E9, 0xFF2563EB},
            {0xFF14B8A6, 0xFF059669}, {0xFFF59E0B, 0xFFF97316},
            {0xFFEC4899, 0xFFDB2777}, {0xFFA855F7, 0xFF7C3AED},
            {0xFF06B6D4, 0xFF0891B2}, {0xFFF43F5E, 0xFFE11D48},
    };

    public static int[] avatarStops(String seed) {
        int h = 0;
        if (seed != null) {
            // FNV-1a: spreads similar names across families better than hashCode.
            h = 0x811c9dc5;
            for (int i = 0; i < seed.length(); i++) {
                h ^= seed.charAt(i);
                h *= 0x01000193;
            }
        }
        return AVATAR_FAMILIES[Math.floorMod(h, AVATAR_FAMILIES.length)];
    }

    /** Sender-name colour in groups: the first stop of their avatar family. */
    public static int senderColor(String seed) {
        return avatarStops(seed)[0];
    }

    /** Unread badge: teal, the live signal, like the web. */
    public static TextView badge(Context c, int count) {
        TextView tv = label(c, count > 99 ? "99+" : String.valueOf(count), 11, Color.WHITE, true);
        tv.setGravity(Gravity.CENTER);
        tv.setBackground(Theme.liveGradient(c, 10));
        int h = Theme.dp(c, 20);
        tv.setMinWidth(h);
        tv.setPadding(Theme.dp(c, 6), 0, Theme.dp(c, 6), 0);
        tv.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, h));
        return tv;
    }
}
