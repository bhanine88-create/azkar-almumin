package com.azkaralmumin.app;

import java.util.Calendar;

/** Local-clock slots with no finite expiry. No Android dependencies, so clock cases can be tested on the JVM. */
final class RandomDhikrRecurrence {
    static final long LATE_MS = 10 * 60_000;
    final int interval;
    final boolean quietEnabled;
    final String quietStart;
    final String quietEnd;
    final String[] texts;

    RandomDhikrRecurrence(int interval, boolean quietEnabled, String quietStart, String quietEnd, String[] texts) {
        this.interval = Math.max(5, Math.min(1440, interval));
        this.quietEnabled = quietEnabled;
        this.quietStart = quietStart;
        this.quietEnd = quietEnd;
        this.texts = texts;
    }

    boolean quietAt(long at) {
        if (!quietEnabled) return false;
        Calendar clock = Calendar.getInstance();
        clock.setTimeInMillis(at);
        int minute = clock.get(Calendar.HOUR_OF_DAY) * 60 + clock.get(Calendar.MINUTE);
        int start = minuteOfDay(quietStart, 23 * 60);
        int end = minuteOfDay(quietEnd, 6 * 60 + 30);
        return start > end ? minute >= start || minute < end : start < end && minute >= start && minute < end;
    }

    /** Latest unconsumed recent slot, otherwise the earliest future slot. */
    long nextAt(long now, long lastShown, long enabledAt) {
        if (texts.length == 0) return -1;
        Calendar midnight = Calendar.getInstance();
        midnight.setTimeInMillis(now);
        midnight.set(Calendar.HOUR_OF_DAY, 0);
        midnight.set(Calendar.MINUTE, 0);
        midnight.set(Calendar.SECOND, 0);
        midnight.set(Calendar.MILLISECOND, 0);
        long recent = -1;
        long future = -1;
        for (int day = -1; day <= 2; day++) {
            for (int minute = 0; minute < 1440; minute += interval) {
                Calendar slot = (Calendar) midnight.clone();
                slot.add(Calendar.DATE, day);
                slot.set(Calendar.HOUR_OF_DAY, minute / 60);
                slot.set(Calendar.MINUTE, minute % 60);
                long at = slot.getTimeInMillis();
                if (at <= lastShown || at <= enabledAt || quietAt(at)) continue;
                if (at <= now && at >= now - LATE_MS) recent = Math.max(recent, at);
                if (at > now && (future < 0 || at < future)) future = at;
            }
        }
        return recent >= 0 ? recent : future;
    }

    String textAt(long at) {
        // Same unsigned 32-bit multiplication as dhikrForSlot() in TypeScript.
        long hash = (Math.floorDiv(at, 60_000) * 0x9E3779B1L) & 0xFFFFFFFFL;
        return texts[(int) (hash % texts.length)];
    }

    private static int minuteOfDay(String value, int fallback) {
        try {
            String[] parts = value.split(":");
            int h = Integer.parseInt(parts[0]);
            int m = Integer.parseInt(parts[1]);
            return h >= 0 && h < 24 && m >= 0 && m < 60 ? h * 60 + m : fallback;
        } catch (RuntimeException e) {
            return fallback;
        }
    }
}
