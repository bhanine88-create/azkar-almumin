package com.azkaralmumin.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

/** Fires on each random dhikr slot: shows it, then arms the next slot. */
public class RandomDhikrAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!RandomDhikrSchedule.ACTION_SHOW.equals(intent.getAction())) return;
        final Context app = context.getApplicationContext();
        final PendingResult result = goAsync();
        String text = RandomDhikrSchedule.takeDue(app, System.currentTimeMillis());
        RandomDhikrSchedule.armNext(app);
        if (text == null || text.isEmpty()) {
            result.finish();
            return;
        }
        JSONObject style = RandomDhikrSchedule.style(app);
        // The native alarm can wake a paused JS clock. Deliver the exact slot to
        // the in-app card as well; the JS poll deduplicates using its epoch minute.
        if (MainActivity.isInForeground() && style.optBoolean("inAppWhenOpen", true) &&
                RandomDhikrPlugin.emitDhikr(text, RandomDhikrSchedule.lastShownAt(app))) {
            result.finish();
            return;
        }
        // A receiver has a short execution budget: release it after adding the
        // window rather than holding goAsync() for the card's full ten seconds.
        RandomDhikrPopup.show(app, text, style, () -> {});
        result.finish();
    }
}
