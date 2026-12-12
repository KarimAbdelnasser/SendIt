package app.sendit;

import android.content.Context;
import android.media.MediaRecorder;

import java.io.File;

/** Records a voice note to a file the uploader can send. */
public final class VoiceRecorder {
    private MediaRecorder recorder;
    private File file;
    private long startedAt;

    public void start(Context c) throws Exception {
        file = new File(c.getCacheDir(), "voice-" + System.currentTimeMillis() + ".m4a");
        recorder = new MediaRecorder();
        recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
        recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
        recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
        recorder.setAudioEncodingBitRate(64000);
        recorder.setAudioSamplingRate(44100);
        recorder.setOutputFile(file.getAbsolutePath());
        recorder.prepare();
        recorder.start();
        startedAt = System.currentTimeMillis();
    }

    public long durationMs() { return startedAt == 0 ? 0 : System.currentTimeMillis() - startedAt; }

    public File stop() {
        try { if (recorder != null) recorder.stop(); } catch (Exception ignored) { }
        release();
        return file;
    }

    public void cancel() {
        try { if (recorder != null) recorder.stop(); } catch (Exception ignored) { }
        if (file != null && file.exists()) file.delete();
        release();
    }

    private void release() {
        try { if (recorder != null) recorder.release(); } catch (Exception ignored) { }
        recorder = null;
    }
}
