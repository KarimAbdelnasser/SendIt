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

    /** The same six tints the web hashes a name into, so a person looks the same on both. */
    private static final int[] TINTS = {
            0xFFD8F55A, 0xFFA9C9FF, 0xFFF2B9A0, 0xFFC3B0F5, 0xFFA8DCC0, 0xFFF4CE7A
    };
    private static final int TINT_INK = Color.parseColor("#14140F");

    public static String initials(String name) {
        if (name == null || name.trim().isEmpty()) return "?";
        String[] parts = name.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(2, parts.length); i++) {
            if (!parts[i].isEmpty()) sb.append(Character.toUpperCase(parts[i].charAt(0)));
        }
        return sb.toString();
    }

    public static int tintFor(String name) {
        String s = name == null || name.isEmpty() ? "?" : name;
        int h = 0;
        for (int i = 0; i < s.length(); i++) h = (h * 31 + s.charAt(i)) % 9973;
        return TINTS[h % TINTS.length];
    }

    public static TextView label(Context c, String text, float sizeSp, int color, boolean bold) {
        TextView tv = new TextView(c);
        tv.setText(text);
        tv.setTextSize(sizeSp);
        tv.setTextColor(color);
        if (bold) tv.setTypeface(Theme.bold());
        tv.setIncludeFontPadding(false);
        return tv;
    }

    /** Squircle avatar with initials on a hashed tint; a photo can be layered on top by the caller. */
    public static FrameLayout avatar(Context c, String name, int sizeDp, boolean online) {
        FrameLayout wrap = new FrameLayout(c);
        int size = Theme.dp(c, sizeDp);
        wrap.setLayoutParams(new LinearLayout.LayoutParams(size, size));

        TextView box = label(c, initials(name), Math.round(sizeDp / 3f), TINT_INK, true);
        box.setGravity(Gravity.CENTER);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(tintFor(name));
        bg.setCornerRadius(Theme.dp(c, sizeDp * 0.35f));
        box.setBackground(bg);
        wrap.addView(box, new FrameLayout.LayoutParams(size, size));

        if (online) {
            View dot = new View(c);
            GradientDrawable dotBg = new GradientDrawable();
            dotBg.setShape(GradientDrawable.OVAL);
            dotBg.setColor(Theme.ONLINE);
            dotBg.setStroke(Theme.dp(c, 2), Theme.PANEL);
            dot.setBackground(dotBg);
            int d = Theme.dp(c, 12);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(d, d);
            lp.gravity = Gravity.BOTTOM | Gravity.END;
            wrap.addView(dot, lp);
        }
        return wrap;
    }

    public static TextView badge(Context c, int count) {
        TextView tv = label(c, String.valueOf(count), 11, Theme.ACCENT_INK, true);
        tv.setGravity(Gravity.CENTER);
        tv.setBackground(Theme.round(Theme.ACCENT, c, 10));
        int h = Theme.dp(c, 20);
        tv.setMinWidth(h);
        tv.setPadding(Theme.dp(c, 6), 0, Theme.dp(c, 6), 0);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, h);
        tv.setLayoutParams(lp);
        return tv;
    }
}
