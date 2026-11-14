package com.azkaralmumin.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Alarms do not survive a reboot or an app update, and a clock or time zone
 * change moves every slot. Re-arm the next random dhikr slot and the next
 * adhkar reminder card after each.
 */
public class RandomDhikrBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_TIME_CHANGED.equals(intent.getAction()) || Intent.ACTION_TIMEZONE_CHANGED.equals(intent.getAction())) {
            RandomDhikrSchedule.resetClock(context.getApplicationContext());
        }
        RandomDhikrSchedule.armNext(context.getApplicationContext());
        ReminderCardSchedule.armNext(context.getApplicationContext());
    }
}
