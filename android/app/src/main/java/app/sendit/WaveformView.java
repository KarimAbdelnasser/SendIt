package app.sendit;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.View;

/** A small deterministic waveform, so a voice note looks like a voice note. */
public class WaveformView extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private int bars = 26;
    private int seed = 7;
    private float progress = 0f;

    public WaveformView(Context c) {
        super(c);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(Theme.dp(c, 2.2f));
        paint.setColor(0xCCFFFFFF); // default; bubbles set their own
    }

    public void setBarColor(int color) { paint.setColor(color); invalidate(); }
    public void setSeed(int seed, int bars) { this.seed = seed; this.bars = bars; invalidate(); }
    public void setProgress(float p) { this.progress = p; invalidate(); }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float w = getWidth();
        float h = getHeight();
        float gap = w / (float) bars;
        int s = Math.abs(seed) + 1;
        for (int i = 0; i < bars; i++) {
            s = (s * 31 + 17) % 100;
            float bh = h * (0.18f + (s / 100f) * 0.72f);
            float x = i * gap + gap / 2f;
            paint.setAlpha(i < progress * bars ? 255 : 130);
            canvas.drawLine(x, (h - bh) / 2f, x, (h + bh) / 2f, paint);
        }
    }
}
