package app.sendit;

import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;

/**
 * One place for colour, radius and type so every screen reads as the same product.
 * The values are the web client's charcoal and coral tokens, so the phone and the
 * site are the same object rather than two takes on one.
 */
public final class Theme {
    /* surfaces, deepest to highest */
    public static final int BG = Color.parseColor("#0C0C0E");        // canvas
    public static final int PANEL = Color.parseColor("#15151A");     // cards, header, sheet
    public static final int PANEL_2 = Color.parseColor("#1D1D24");   // fields, their bubbles
    public static final int PANEL_3 = Color.parseColor("#26262F");   // raised

    /* ink */
    public static final int TEXT = Color.parseColor("#F6F4EF");
    public static final int TEXT_DIM = Color.parseColor("#C9C5BC");
    public static final int MUTED = Color.parseColor("#928D83");
    public static final int LINE = Color.parseColor("#26262E");
    public static final int LINE_STRONG = Color.parseColor("#3B3B46");

    /* one accent, with a ramp so it can carry weight without shouting */
    public static final int ACCENT = Color.parseColor("#FF6F3C");
    public static final int ACCENT_DEEP = Color.parseColor("#E2542A");
    public static final int ACCENT_INK = Color.parseColor("#1A0C05");
    public static final int ACCENT_SOFT = 0x24FF6F3C;   // rgba(255,111,60,.14)

    public static final int ONLINE = Color.parseColor("#4ADE80");
    public static final int DANGER = Color.parseColor("#FF6B5B");

    /* bubbles */
    public static final int MINE = ACCENT;
    public static final int MINE_TEXT = ACCENT_INK;
    public static final int MINE_META = 0x9E1A0C05;      // ink at 62%
    public static final int MINE_TICK = 0xB81A0C05;      // ink at 72%
    public static final int THEIRS = Color.parseColor("#1B1B21");

    private Theme() {}

    public static int dp(Context c, float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()));
    }

    public static GradientDrawable round(int color, Context c, float radiusDp) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(c, radiusDp));
        return d;
    }

    public static GradientDrawable round(int color, int strokeColor, Context c, float radiusDp) {
        GradientDrawable d = round(color, c, radiusDp);
        d.setStroke(dp(c, 1), strokeColor);
        return d;
    }

    /** The accent is one flat coral now, not a gradient; kept as one call so callers do not change. */
    public static GradientDrawable gradient(Context c, float radiusDp) {
        return round(ACCENT, c, radiusDp);
    }

    /** A soft coral glow, used under the send control and the focused field. */
    public static GradientDrawable glow(Context c, float radiusDp) {
        GradientDrawable d = round(ACCENT, c, radiusDp);
        d.setStroke(dp(c, 1), 0x61FF6F3C);
        return d;
    }

    public static Typeface bold() {
        return Typeface.create(Typeface.DEFAULT, Typeface.BOLD);
    }

    public static Typeface semi() {
        return Typeface.create("sans-serif-medium", Typeface.NORMAL);
    }
}
