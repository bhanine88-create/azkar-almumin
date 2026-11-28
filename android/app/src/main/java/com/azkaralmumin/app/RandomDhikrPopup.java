package com.azkaralmumin.app;

import android.app.KeyguardManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONObject;

/**
 * Shows one random dhikr silently, for 11 to 24 seconds by its length
 * ({@link #visibleMs}, the same rule as randomDhikrDisplayMs in the web app).
 *
 * With "display over other apps" allowed it is the app's own card, drawn over
 * whatever is on screen; otherwise (or on the lock screen) a silent heads-up
 * notification that removes itself after the same time, so nothing piles up in
 * the shade. Nothing is shown while the screen is off, and nothing while the
 * app is open, where the in-app card already shows the same slot.
 */
final class RandomDhikrPopup {
    static final String CHANNEL_ID = "random_dhikr_popup";
    /** Replaced by CHANNEL_ID: it had a sound, and a channel's sound cannot be changed. */
    static final String OLD_CHANNEL_ID = "random_dhikr_channel";
    static final long MIN_VISIBLE_MS = 11_000;
    static final long MAX_VISIBLE_MS = 24_000;
    private static final long FADE_MS = 250;
    private static final int NOTIFICATION_ID = 7301;
    private static final String DEFAULT_TITLE = "لا تنسى ذكر الله";
    private static final String DEFAULT_POSITION = "top-center";
    /** Styles from web bundles that send a deliberate position carry this. */
    private static final int POSITION_LAYOUT_VERSION = 2;

    private RandomDhikrPopup() {}

    /** Time to read the whole text: 0.2 s per character, 11 s to 24 s. */
    static long visibleMs(String text) {
        long byLength = (text == null ? 0 : text.length()) * 200L;
        return Math.max(MIN_VISIBLE_MS, Math.min(MAX_VISIBLE_MS, byLength));
    }

    /**
     * Where the card goes. Styles saved by earlier bundles always sent
     * "top-left" as an implicit fallback (no screen ever let users choose), so
     * those show top-centre until the app re-sends its style.
     */
    static String position(JSONObject style) {
        if (style.optInt("layoutVersion", 0) < POSITION_LAYOUT_VERSION) return DEFAULT_POSITION;
        String position = style.optString("position", DEFAULT_POSITION);
        return position.isEmpty() ? DEFAULT_POSITION : position;
    }

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        manager.deleteNotificationChannel(OLD_CHANNEL_ID);
        // HIGH importance is what lets it pop up on screen; no sound, no vibration.
        // Re-creating an existing channel only refreshes its name and description.
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID, "الذكر العشوائي / Random Dhikr", NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("بطاقة ذكر صامتة تظهر بضع ثوانٍ ثم تختفي");
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.enableLights(false);
        channel.setShowBadge(false);
        manager.createNotificationChannel(channel);
    }

    /** Must be called on the main thread; {@code done} runs once nothing is left on screen. */
    static void show(Context context, String text, JSONObject style, Runnable done) {
        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        boolean screenOn = power == null || power.isInteractive();
        boolean appHandlesIt = MainActivity.isInForeground() && style.optBoolean("inAppWhenOpen", true);
        if (!screenOn || appHandlesIt) {
            done.run();
            return;
        }
        KeyguardManager keyguard = (KeyguardManager) context.getSystemService(Context.KEYGUARD_SERVICE);
        boolean locked = keyguard != null && keyguard.isKeyguardLocked();
        if (!locked && Settings.canDrawOverlays(context) && showCard(context, text, style, done)) return;
        postNotification(context, text, style);
        done.run();
    }

    private static boolean showCard(Context context, String text, JSONObject style, Runnable done) {
        final WindowManager windows = (WindowManager) context.getSystemService(Context.WINDOW_SERVICE);
        if (windows == null) return false;
        final View card = buildCard(context, text, style);
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT);
        params.setTitle("RandomDhikrCard");
        placeCard(context, params, position(style));
        try {
            windows.addView(card, params);
        } catch (RuntimeException e) {
            // Permission revoked between the check and now, or no window token.
            return false;
        }

        final Handler handler = new Handler(Looper.getMainLooper());
        final boolean[] removed = {false};
        final Runnable remove = () -> {
            if (removed[0]) return;
            removed[0] = true;
            handler.removeCallbacksAndMessages(null);
            card.animate().alpha(0f).translationY(-dp(context, 12)).setDuration(FADE_MS).withEndAction(() -> {
                try {
                    windows.removeView(card);
                } catch (RuntimeException ignored) {
                    // Already gone with its window.
                }
                done.run();
            }).start();
        };
        card.setOnClickListener(v -> remove.run());
        View close = card.findViewWithTag("random-dhikr-close");
        if (close != null) close.setOnClickListener(v -> remove.run());
        card.setAlpha(0f);
        card.setTranslationY(-dp(context, 12));
        card.animate().alpha(1f).translationY(0f).setDuration(FADE_MS).start();
        handler.postDelayed(remove, visibleMs(text));
        return true;
    }

    /** Mirrors the in-app card in Layout.tsx: title, short yellow line, the dhikr. */
    private static View buildCard(Context context, String text, JSONObject style) {
        FrameLayout frame = new FrameLayout(context);
        frame.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        LinearLayout card = new LinearLayout(context);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        // Compact, and only as wide as the text needs (the window wraps it).
        card.setPadding(dp(context, 14), dp(context, 10), dp(context, 14), dp(context, 12));
        card.setMinimumWidth(dp(context, 180));
        card.setElevation(dp(context, 10));
        card.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        int background = color(style, "background", "#059669");
        GradientDrawable shape = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
            new int[]{background, color(style, "background2", style.optString("background", "#059669"))});
        shape.setCornerRadius(dp(context, 19));
        shape.setStroke(dp(context, 2), color(style, "border", "#FFFFFF"));
        card.setBackground(shape);

        TextView title = new TextView(context);
        title.setText(style.optString("title", DEFAULT_TITLE));
        title.setTextColor(color(style, "titleColor", "#FFFFFF"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        // Clear of the close button on the card's corner.
        title.setPadding(dp(context, 18), 0, dp(context, 18), 0);
        card.addView(title);

        View line = new View(context);
        GradientDrawable lineShape = new GradientDrawable();
        lineShape.setColor(Color.parseColor("#FACC15"));
        lineShape.setCornerRadius(dp(context, 2));
        line.setBackground(lineShape);
        LinearLayout.LayoutParams lineParams = new LinearLayout.LayoutParams(dp(context, 48), dp(context, 2));
        lineParams.setMargins(0, dp(context, 5), 0, dp(context, 7));
        card.addView(line, lineParams);

        TextView body = new TextView(context);
        body.setText(text);
        body.setTextColor(color(style, "textColor", "#FFFFFF"));
        // Never cut: as many lines as the dhikr needs, the card growing in
        // height; long duas step the size down gently (as in Layout.tsx).
        int length = text == null ? 0 : text.length();
        body.setTextSize(TypedValue.COMPLEX_UNIT_SP, length > 120 ? 14 : length > 70 ? 15 : 16);
        body.setTypeface(Typeface.DEFAULT_BOLD);
        body.setGravity(Gravity.CENTER);
        body.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG_RTL);
        body.setSingleLine(false);
        body.setMaxLines(Integer.MAX_VALUE);
        body.setEllipsize(null);
        body.setLineSpacing(0f, 1.15f);
        body.setMaxWidth(maxCardTextWidth(context));
        card.addView(body, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        FrameLayout.LayoutParams cardParams = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT);
        cardParams.setMargins(dp(context, 5), dp(context, 5), 0, 0);
        frame.addView(card, cardParams);

        boolean darkText = color(style, "textColor", "#FFFFFF") != Color.WHITE;
        final int closeBackground = darkText ? Color.WHITE : Color.parseColor("#0F172A");
        final int closeForeground = darkText ? Color.parseColor("#0F172A") : Color.WHITE;
        View close = new View(context) {
            private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                float density = getResources().getDisplayMetrics().density;
                canvas.save();
                canvas.scale(density, density);
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(closeBackground);
                canvas.drawCircle(11, 11, 10.5f, paint);
                paint.setStyle(Paint.Style.STROKE);
                paint.setColor(closeForeground);
                paint.setStrokeWidth(1);
                canvas.drawCircle(11, 11, 10.5f, paint);
                paint.setStrokeWidth(3.5f);
                paint.setStrokeCap(Paint.Cap.ROUND);
                canvas.drawLine(8, 8, 14, 14, paint);
                canvas.drawLine(14, 8, 8, 14, paint);
                canvas.restore();
            }
        };
        close.setTag("random-dhikr-close");
        close.setContentDescription("إغلاق بطاقة الذكر");
        close.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        close.setFocusable(true);
        close.setElevation(dp(context, 12));
        close.setSoundEffectsEnabled(false);
        FrameLayout.LayoutParams closeParams = new FrameLayout.LayoutParams(dp(context, 44), dp(context, 44));
        closeParams.gravity = Gravity.TOP | Gravity.LEFT;
        frame.addView(close, closeParams);
        frame.setSoundEffectsEnabled(false);
        return frame;
    }

    private static void placeCard(Context context, WindowManager.LayoutParams params, String position) {
        int margin = dp(context, 12);
        int top = statusBarHeight(context) + dp(context, 8);
        int bottom = dp(context, 84);
        params.x = margin;
        params.y = top;
        switch (position) {
            case "top-right": params.gravity = Gravity.TOP | Gravity.RIGHT; break;
            case "bottom-left": params.gravity = Gravity.BOTTOM | Gravity.LEFT; params.y = bottom; break;
            case "bottom-right": params.gravity = Gravity.BOTTOM | Gravity.RIGHT; params.y = bottom; break;
            case "bottom-center": params.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL; params.x = 0; params.y = bottom; break;
            case "center": params.gravity = Gravity.CENTER; params.x = 0; params.y = 0; break;
            case "top-left": params.gravity = Gravity.TOP | Gravity.LEFT; break;
            case "top-center":
            default: params.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL; params.x = 0; break;
        }
    }

    private static void postNotification(Context context, String text, JSONObject style) {
        ensureChannel(context);
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setColor(Color.parseColor("#0D9488"))
            .setContentTitle(style.optString("title", DEFAULT_TITLE))
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setSilent(true)
            .setAutoCancel(true)
            .setTimeoutAfter(visibleMs(text));
        if (launch != null) {
            builder.setContentIntent(PendingIntent.getActivity(context, NOTIFICATION_ID, launch,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        try {
            NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build());
        } catch (SecurityException ignored) {
            // Notifications not allowed (Android 13+); nothing can be shown.
        }
    }

    private static int color(JSONObject style, String key, String fallback) {
        try {
            return Color.parseColor(style.optString(key, fallback));
        } catch (IllegalArgumentException e) {
            return Color.parseColor(fallback);
        }
    }

    /** The card is at most 330dp wide, and 20dp clear of each screen edge. */
    private static int maxCardTextWidth(Context context) {
        int screen = context.getResources().getDisplayMetrics().widthPixels;
        int card = Math.min(dp(context, 330), screen - dp(context, 40));
        return Math.max(dp(context, 150), card - dp(context, 32)); // padding + border
    }

    private static int statusBarHeight(Context context) {
        int id = context.getResources().getIdentifier("status_bar_height", "dimen", "android");
        return id > 0 ? context.getResources().getDimensionPixelSize(id) : dp(context, 24);
    }

    private static int dp(Context context, float value) {
        return Math.round(value * context.getResources().getDisplayMetrics().density);
    }
}
