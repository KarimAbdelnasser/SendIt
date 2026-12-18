package app.sendit;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** After a restart the connection is not running yet, so the service is started again. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        PushService.start(context);
    }
}
