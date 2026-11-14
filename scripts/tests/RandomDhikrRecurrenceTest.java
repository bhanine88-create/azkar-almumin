package com.azkaralmumin.app;

import java.time.Instant;
import java.util.Calendar;
import java.util.TimeZone;

public class RandomDhikrRecurrenceTest {
    private static int checks;
    private static long at(String value) { return Instant.parse(value).toEpochMilli(); }
    private static void equal(long actual, long expected, String message) {
        if (actual != expected) throw new AssertionError(message + ": " + actual + " != " + expected);
        checks++;
    }
    public static void main(String[] args) {
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
        RandomDhikrRecurrence rule = new RandomDhikrRecurrence(5, false, "23:00", "06:30", new String[]{"a", "b", "c"});
        long now = at("2026-11-14T10:02:00Z");
        equal(rule.nextAt(now, 0, now), at("2026-11-14T10:05:00Z"), "Enable without a stale card");
        now = at("2026-11-14T10:05:03Z");
        long due = rule.nextAt(now, 0, at("2026-11-14T10:02:00Z"));
        equal(due, at("2026-11-14T10:05:00Z"), "Resume/sync must not drop the due slot");
        equal(rule.nextAt(now, due, 0), at("2026-11-14T10:10:00Z"), "Never repeat a consumed slot");
        equal(rule.nextAt(at("2027-02-14T10:02:00Z"), 0, at("2026-11-14T10:02:00Z")),
            at("2027-02-14T10:00:00Z"), "Recurrence survives beyond the old finite horizon");
        equal(rule.nextAt(at("2026-11-15T00:00:01Z"), at("2026-11-14T23:55:00Z"), 0),
            at("2026-11-15T00:00:00Z"), "Midnight slot");
        RandomDhikrRecurrence quiet = new RandomDhikrRecurrence(5, true, "23:00", "06:30", new String[]{"a"});
        equal(quiet.nextAt(at("2026-11-14T23:30:00Z"), 0, 0), at("2026-11-15T06:30:00Z"), "Quiet window crosses midnight");
        equal(quiet.quietAt(at("2026-11-15T06:30:00Z")) ? 1 : 0, 0, "Quiet end is exclusive");
        equal(quiet.quietAt(at("2026-11-14T23:00:00Z")) ? 1 : 0, 1, "Quiet start is inclusive");
        quiet = new RandomDhikrRecurrence(30, true, "09:00", "17:00", new String[]{"a"});
        equal(quiet.nextAt(at("2026-11-14T12:00:00Z"), 0, 0), at("2026-11-14T17:00:00Z"), "Daytime quiet window");
        for (int interval : new int[]{5, 15, 30, 45, 60, 120, 180}) {
            rule = new RandomDhikrRecurrence(interval, false, "", "", new String[]{"a", "b", "c"});
            long enabled = at("2026-11-14T00:00:01Z");
            long previous = enabled;
            for (int slot = 0; slot < 600; slot++) {
                long next = rule.nextAt(previous + 1, previous, enabled);
                equal(next - previous, slot == 0 ? interval * 60_000L - 1000 : interval * 60_000L,
                    "Regular interval " + interval + ", slot " + slot);
                previous = next;
            }
        }
        // JS-generated hash fixtures prove native and web choose the same dhikr.
        rule = new RandomDhikrRecurrence(30, false, "", "", new String[]{"a", "b", "c"});
        for (String fixture : args) {
            String[] pair = fixture.split(":");
            if (!rule.textAt(Long.parseLong(pair[0])).equals(pair[1])) throw new AssertionError("JS/native text mismatch: " + fixture);
            checks++;
        }
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Amman"));
        Calendar local = Calendar.getInstance();
        now = at("2026-11-14T07:02:00Z");
        local.setTimeInMillis(rule.nextAt(now, 0, now));
        equal(local.get(Calendar.HOUR_OF_DAY), 10, "Uses device time zone");
        equal(local.get(Calendar.MINUTE), 30, "Uses local clock slots");
        TimeZone.setDefault(TimeZone.getTimeZone("America/New_York"));
        for (String transition : new String[]{"2027-03-14T06:58:00Z", "2026-11-01T05:58:00Z"}) {
            now = at(transition);
            long next = rule.nextAt(now, now, now);
            if (next <= now || next - now > 2 * 60 * 60_000L) throw new AssertionError("DST schedule stalled");
            checks++;
        }
        System.out.println("PASS " + checks + " recurrence checks (intervals, expiry, quiet hours, deduplication, time zones, DST, JS/native text).");
    }
}
