package app.sendit;

import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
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
        FrameLayout wrap = new FrameLayout(c);
        int size = Theme.dp(c, sizeDp);
        wrap.setLayoutParams(new LinearLayout.LayoutParams(size, size));

        TextView circle = label(c, initials(name), Math.round(sizeDp / 3f), Color.WHITE, true);
        circle.setGravity(Gravity.CENTER);
        int base = avatarColor(name);
        int deep = (base & 0x00FFFFFF) | 0xCC000000;
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{base, deep});
        bg.setShape(GradientDrawable.OVAL);
        circle.setBackground(bg);
        wrap.addView(circle, new FrameLayout.LayoutParams(size, size));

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

    private static int avatarColor(String name) {
        int[] palette = {0xFF5B8CFF, 0xFF7C5BFF, 0xFF2FBF9F, 0xFFE0703C, 0xFFD64B7F, 0xFF3C9BE0};
        int h = name == null ? 0 : name.hashCode();
        return palette[Math.abs(h) % palette.length];
    }

    public static TextView badge(Context c, int count) {
        TextView tv = label(c, String.valueOf(count), 11, Color.WHITE, true);
        tv.setGravity(Gravity.CENTER);
        tv.setBackground(Theme.gradient(c, 10));
        int h = Theme.dp(c, 20);
        tv.setMinWidth(h);
        tv.setPadding(Theme.dp(c, 6), 0, Theme.dp(c, 6), 0);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, h);
        tv.setLayoutParams(lp);
        return tv;
    }
}
