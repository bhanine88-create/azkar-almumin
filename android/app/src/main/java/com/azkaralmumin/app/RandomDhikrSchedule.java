package com.azkaralmumin.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Recurring local-clock random dhikr, using one alarm for the next slot.
 * The finite JS plan remains readable for compatibility with earlier bundles.
 */
final class RandomDhikrSchedule {
    static final String ACTION_SHOW = "com.azkaralmumin.app.action.RANDOM_DHIKR";
    private static final String PREFS = "random_dhikr";
    private static final String KEY_ITEMS = "items";
    private static final String KEY_STYLE = "style";
    private static final String KEY_LAST_SHOWN = "last_shown_at";
    private static final String KEY_RECURRENCE = "recurrence";
    private static final String KEY_ENABLED_AT = "enabled_at";
    private static final int REQUEST_CODE = 7301;
    /** An alarm delivered this much before its slot still shows that slot. */
    private static final long EARLY_MS = 30_000;
    /** A slot missed by more than this (phone off, Doze) is skipped, not shown late. */
    private static final long LATE_MS = 10 * 60_000;

    private RandomDhikrSchedule() {}

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void save(Context context, JSONArray items, JSONObject style, JSONObject recurrence) {
        SharedPreferences stored = prefs(context);
        String rule = recurrence == null ? "" : recurrence.toString();
        SharedPreferences.Editor edit = stored.edit()
            .putString(KEY_ITEMS, items.toString())
            .putString(KEY_STYLE, style.toString())
            .putString(KEY_RECURRENCE, rule);
        // Style-only changes and resume syncs must not erase a slot just as it is due.
        if (!rule.equals(stored.getString(KEY_RECURRENCE, ""))) {
            edit.putLong(KEY_ENABLED_AT, System.currentTimeMillis());
            edit.remove(KEY_LAST_SHOWN);
        }
        edit.apply();
    }

    static void clear(Context context) {
        prefs(context).edit().clear().apply();
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.cancel(alarmIntent(context));
    }

    static JSONArray items(Context context) {
        try {
            return new JSONArray(prefs(context).getString(KEY_ITEMS, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static JSONObject style(Context context) {
        try {
            return new JSONObject(prefs(context).getString(KEY_STYLE, "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    /** The earliest slot still ahead of {@code now} and not yet shown, or -1. */
    static long nextAt(Context context, long now) {
        RandomDhikrRecurrence rule = recurrence(context);
        if (rule != null) return rule.nextAt(now, lastShownAt(context), prefs(context).getLong(KEY_ENABLED_AT, 0));
        JSONArray items = items(context);
        long after = Math.max(now, prefs(context).getLong(KEY_LAST_SHOWN, 0));
        long next = -1;
        for (int i = 0; i < items.length(); i++) {
            long at = items.optJSONObject(i) == null ? -1 : items.optJSONObject(i).optLong("at", -1);
            if (at > after && (next < 0 || at < next)) next = at;
        }
        return next;
    }

    /**
     * The text of the slot due now, or null. Marks it shown, so an alarm that is
     * delivered twice for one slot shows it once.
     */
    static String takeDue(Context context, long now) {
        RandomDhikrRecurrence rule = recurrence(context);
        if (rule != null) {
            long at = rule.nextAt(now, lastShownAt(context), prefs(context).getLong(KEY_ENABLED_AT, 0));
            if (at < 0 || at > now) return null;
            prefs(context).edit().putLong(KEY_LAST_SHOWN, at).apply();
            return rule.quietAt(now) ? null : rule.textAt(at);
        }
        JSONArray items = items(context);
        long dueAt = -1;
        String text = null;
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null) continue;
            long at = item.optLong("at", -1);
            if (at <= now + EARLY_MS && at >= now - LATE_MS && at > dueAt) {
                dueAt = at;
                text = item.optString("text", null);
            }
        }
        if (dueAt < 0 || dueAt <= prefs(context).getLong(KEY_LAST_SHOWN, 0)) return null;
        prefs(context).edit().putLong(KEY_LAST_SHOWN, dueAt).apply();
        return text;
    }

    static long lastShownAt(Context context) {
        return prefs(context).getLong(KEY_LAST_SHOWN, 0);
    }

    static void resetClock(Context context) {
        prefs(context).edit().remove(KEY_LAST_SHOWN)
            .putLong(KEY_ENABLED_AT, System.currentTimeMillis()).apply();
    }

    private static RandomDhikrRecurrence recurrence(Context context) {
        try {
            JSONObject rule = new JSONObject(prefs(context).getString(KEY_RECURRENCE, ""));
            JSONArray list = rule.optJSONArray("texts");
            if (list == null || list.length() == 0) return null;
            String[] texts = new String[list.length()];
            for (int i = 0; i < texts.length; i++) texts[i] = list.optString(i);
            return new RandomDhikrRecurrence(rule.optInt("interval", 30), rule.optBoolean("quietEnabled", false),
                rule.optString("quietStart", "23:00"), rule.optString("quietEnd", "06:30"), texts);
        } catch (JSONException e) {
            return null; // Compatibility with plans saved by earlier web bundles.
        }
    }

    /** Arms the alarm for the next slot, or clears it when the plan has run out. */
    static void armNext(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        PendingIntent intent = alarmIntent(context);
        long next = nextAt(context, System.currentTimeMillis());
        if (next < 0) {
            alarms.cancel(intent);
            return;
        }
        // Same rule as the other reminders: exact when Android allows it, else
        // the Doze-safe inexact alarm (a few minutes of drift, never a redirect).
        boolean exact = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms();
        if (exact) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Math.max(next, System.currentTimeMillis() + 100), intent);
                return;
            } catch (SecurityException ignored) {
                // The permission can be revoked between checking and arming.
            }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Math.max(next, System.currentTimeMillis() + 100), intent);
    }

    private static PendingIntent alarmIntent(Context context) {
        Intent intent = new Intent(context, RandomDhikrAlarmReceiver.class).setAction(ACTION_SHOW);
        return PendingIntent.getBroadcast(context, REQUEST_CODE, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
