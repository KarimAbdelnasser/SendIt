package app.sendit;

import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;

/** One place for colour, radius and type so every screen reads as the same product. */
public final class Theme {
    public static final int BG = Color.parseColor("#0B0D12");
    public static final int PANEL = Color.parseColor("#141922");
    public static final int PANEL_2 = Color.parseColor("#1B2230");
    public static final int LINE = Color.parseColor("#232B39");
    public static final int TEXT = Color.parseColor("#E9EEF6");
    public static final int MUTED = Color.parseColor("#8B98AD");
    public static final int ACCENT = Color.parseColor("#5B8CFF");
    public static final int ACCENT_DEEP = Color.parseColor("#2F62D6");
    public static final int ONLINE = Color.parseColor("#3DDC84");
    public static final int DANGER = Color.parseColor("#EF5B5B");
    public static final int PANEL_3 = Color.parseColor("#212836");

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

    public static GradientDrawable gradient(Context c, float radiusDp) {
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#5B8CFF"), Color.parseColor("#2F62D6")});
        d.setCornerRadius(dp(c, radiusDp));
        return d;
    }

    public static Typeface bold() {
        return Typeface.create(Typeface.DEFAULT, Typeface.BOLD);
    }
}
