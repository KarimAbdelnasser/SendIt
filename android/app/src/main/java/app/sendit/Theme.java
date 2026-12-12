package app.sendit;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;

/**
 * Aurora Ink, the SendIt 3.0 design system, mirrored from the web tokens in
 * server/public/styles.css: an indigo-to-violet brand gradient, teal as the
 * live signal (presence, read ticks, typing, unread), lavender-tinted
 * neutrals. Light and dark are each designed, not inverted. The palette is
 * resolved once per activity in {@link #init(Context)} from the user's choice
 * (system / light / dark), so every screen reads the same static tokens.
 */
public final class Theme {
    public static final String MODE_SYSTEM = "system";
    public static final String MODE_LIGHT = "light";
    public static final String MODE_DARK = "dark";

    // Brand constants, identical in both themes (web --grad / --teal / --live).
    public static final int ACCENT = Color.parseColor("#5B5BF0");
    public static final int ACCENT_2 = Color.parseColor("#7C4DFF");
    public static final int ACCENT_3 = Color.parseColor("#9D4EDD");
    public static final int TEAL = Color.parseColor("#0D9488");
    public static final int LIVE = Color.parseColor("#10B981");
    public static final int TICK_READ = Color.parseColor("#5EEAD4");
    public static final int DANGER = Color.parseColor("#DC2645");
    public static final int ONLINE = LIVE;

    // Theme-dependent tokens, filled by init().
    public static int BG;
    public static int CHAT_BG;
    public static int PANEL;
    public static int PANEL_2;
    public static int PANEL_3;
    public static int SURFACE;
    public static int LINE;
    public static int TEXT;
    public static int TEXT_2;
    public static int MUTED;
    public static int FAINT;
    public static int THEIRS;
    public static int THEIRS_META;
    public static int QUOTE_BG;
    public static int ACTIVE_ROW;
    public static boolean dark = true;

    static { applyDark(); }

    private Theme() {}

    /** Resolve the palette for this activity. Call before building any view. */
    public static void init(Context c) {
        String mode = mode(c);
        boolean wantDark;
        if (MODE_LIGHT.equals(mode)) wantDark = false;
        else if (MODE_DARK.equals(mode)) wantDark = true;
        else {
            int night = c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
            wantDark = night != Configuration.UI_MODE_NIGHT_NO;
        }
        if (wantDark) applyDark(); else applyLight();
    }

    public static String mode(Context c) {
        return prefs(c).getString("theme_mode", MODE_SYSTEM);
    }

    public static void setMode(Context c, String mode) {
        prefs(c).edit().putString("theme_mode", mode).apply();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("sendit", Context.MODE_PRIVATE);
    }

    private static void applyDark() {
        dark = true;
        BG = Color.parseColor("#08091A");
        CHAT_BG = Color.parseColor("#0B0D24");
        PANEL = Color.parseColor("#10122A");
        PANEL_2 = Color.parseColor("#161836");
        PANEL_3 = Color.parseColor("#1F2249");
        SURFACE = Color.parseColor("#191C3D");
        LINE = Color.parseColor("#242752");
        TEXT = Color.parseColor("#F2F2FF");
        TEXT_2 = Color.parseColor("#CFD1F2");
        MUTED = Color.parseColor("#A4A7D4");
        FAINT = Color.parseColor("#6F72A6");
        THEIRS = Color.parseColor("#1E2149");
        THEIRS_META = Color.parseColor("#9A9DD0");
        QUOTE_BG = Color.parseColor("#2A2D5E");
        ACTIVE_ROW = Color.parseColor("#22255A");
    }

    private static void applyLight() {
        dark = false;
        BG = Color.parseColor("#ECEEF6");
        CHAT_BG = Color.parseColor("#E7E9F5");
        PANEL = Color.parseColor("#FBFBFE");
        PANEL_2 = Color.parseColor("#F1F2FA");
        PANEL_3 = Color.parseColor("#E4E5F2");
        SURFACE = Color.parseColor("#FFFFFF");
        LINE = Color.parseColor("#E2E3F0");
        TEXT = Color.parseColor("#171733");
        TEXT_2 = Color.parseColor("#3D3F63");
        MUTED = Color.parseColor("#62658A");
        FAINT = Color.parseColor("#9A9DC0");
        THEIRS = Color.parseColor("#FFFFFF");
        THEIRS_META = Color.parseColor("#8A8DB0");
        QUOTE_BG = Color.parseColor("#E4E4FB");
        ACTIVE_ROW = Color.parseColor("#ECEBFF");
    }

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

    /** The brand gradient: indigo -> violet -> magenta, web --grad. */
    public static GradientDrawable gradient(Context c, float radiusDp) {
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{ACCENT, ACCENT_2, ACCENT_3});
        d.setCornerRadius(dp(c, radiusDp));
        return d;
    }

    /** My-message bubble gradient (slightly brighter in dark, like the web). */
    public static GradientDrawable mineGradient(Context c, float radiusDp) {
        int[] colors = dark
                ? new int[]{Color.parseColor("#6666FF"), Color.parseColor("#8B5CF6")}
                : new int[]{ACCENT, ACCENT_2};
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR, colors);
        d.setCornerRadius(dp(c, radiusDp));
        return d;
    }

    /** Teal gradient for unread badges and other live signals. */
    public static GradientDrawable liveGradient(Context c, float radiusDp) {
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#14B8A6"), Color.parseColor("#059669")});
        d.setCornerRadius(dp(c, radiusDp));
        return d;
    }

    public static Typeface bold() {
        return Typeface.create(Typeface.DEFAULT, Typeface.BOLD);
    }
}
