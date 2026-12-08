package cn.zsb.workshop;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * 小岸的消息（v3.8.0）。
 *
 * 为什么要单独一个 Receiver：v3.2 那套 RemindReceiver 排的是「用户自己设的时间点」，
 * 是打卡/收工/早读这种功能提醒，内容固定。这里要的是「小岸主动说话」——
 * 内容每天不同、按时段换语气，而且关了 App 也得能收到。
 *
 * 分工：
 *   - 台词谁生成：网页端（js/petmsg.js）。它手上有 persona 那 1500 条和场景判定，
 *     能按早上/白天/夜里挑对的话。原生不碰文案，只按时播。
 *   - 怎么按：网页把未来 7 天 × 每天 3 条算成时间戳队列，写进 SharedPreferences。
 *     这里到点取队首、弹通知、把这条挪进日志、再排下一条。
 *   - 网页怎么知道推过什么：读 K_LOG。日志里是已推过的，网页拿它渲染消息页。
 *
 * 三个坑：
 *   1) 队列里可能压了好几条（手机关机两天）。一次全弹会连响，所以过期超过 10 分钟的
 *      直接跳过只记日志，只弹"当下还成立"的那一条。
 *   2) 精确闹钟权限被拒时 setExact 会抛，必须退成 set，否则一条都排不上。
 *   3) 这个渠道的 IMPORTANCE 不能是 HIGH —— 一天三条 HIGH 会被用户直接关通知，
 *      设 DEFAULT 就够，震动也关掉。
 */
public class PetMsgReceiver extends BroadcastReceiver {

    static final String PREF = "zsb";
    static final String K_QUEUE = "pet_queue";   /* 待推：[{at,text}]，按 at 升序 */
    static final String K_LOG = "pet_log";       /* 已推：[{at,text,skipped}] */
    static final String K_ON = "pet_msg_on";     /* 总开关，网页写 */

    static final int ALARM_ID = 5000;
    static final int NOTI_ID = 6001;
    static final String CH = "zsb-pet";
    static final int LOG_MAX = 60;
    /** 过期超过这个时间的消息不再弹，只记一笔。 */
    static final long STALE_MS = 10 * 60 * 1000L;

    @Override
    public void onReceive(Context ctx, Intent it) {
        try {
            handle(ctx);
        } catch (Exception ignored) {
        }
        /* 不管处理成不成，先把下一条排上，否则这条链路就此断掉 */
        try {
            scheduleNext(ctx);
        } catch (Exception ignored) {
        }
    }

    private static void handle(Context ctx) {
        JSONArray q = loadArr(ctx, K_QUEUE);
        if (q.length() == 0) return;

        long now = System.currentTimeMillis();
        JSONArray keep = new JSONArray();
        JSONArray log = loadArr(ctx, K_LOG);
        String toPost = null;

        /* 已经记过的时刻。网页每次进 App 都会重推一遍队列（为了补新装的空记录），
           没有这个集合就会把同一条消息重复记进日志。 */
        java.util.Set<Long> seen = new java.util.HashSet<Long>();
        for (int i = 0; i < log.length(); i++) {
            JSONObject l = log.optJSONObject(i);
            if (l != null) seen.add(l.optLong("at", 0));
        }

        for (int i = 0; i < q.length(); i++) {
            JSONObject o = q.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at", 0);
            String text = o.optString("text", "");
            if (text.length() == 0) continue;

            if (at > now + 60 * 1000L) {
                /* 还没到点，留着 */
                keep.put(o);
                continue;
            }
            if (seen.contains(at)) continue;
            seen.add(at);

            /* 到点了。过期太久的不弹，避免开机后连响一串 */
            boolean stale = (now - at) > STALE_MS;
            if (!stale && toPost == null) {
                toPost = text;
                log = pushLog(log, at, text, false);
            } else {
                log = pushLog(log, at, text, true);
            }
        }

        saveArr(ctx, K_QUEUE, keep);
        saveArr(ctx, K_LOG, log);

        if (toPost != null) post(ctx, toPost);
    }

    /** 返回裁剪后的日志。JSONArray 是不可变的长度，所以只能新建一个传回去。 */
    private static JSONArray pushLog(JSONArray log, long at, String text, boolean skipped) {
        try {
            JSONObject o = new JSONObject();
            o.put("at", at);
            o.put("text", text);
            o.put("skipped", skipped);
            log.put(o);
        } catch (Exception ignored) {
        }
        if (log.length() <= LOG_MAX) return log;
        JSONArray t = new JSONArray();
        for (int i = log.length() - LOG_MAX; i < log.length(); i++) {
            JSONObject x = log.optJSONObject(i);
            if (x != null) t.put(x);
        }
        return t;
    }

    /* ---------------- 排下一条 ---------------- */

    static void scheduleNext(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = pending(ctx);
        boolean on = true;
        try {
            on = ctx.getSharedPreferences(PREF, 0).getBoolean(K_ON, true);
        } catch (Exception ignored) {
        }
        long at = on ? nextAt(ctx) : -1;
        if (at <= 0) {
            try {
                am.cancel(pi);
            } catch (Exception ignored) {
            }
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= 23) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (Exception e) {
            try {
                am.set(AlarmManager.RTC_WAKEUP, at, pi);
            } catch (Exception ignored) {
            }
        }
    }

    private static long nextAt(Context ctx) {
        JSONArray q = loadArr(ctx, K_QUEUE);
        for (int i = 0; i < q.length(); i++) {
            JSONObject o = q.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at", 0);
            if (at > 0) return at;
        }
        return -1;
    }

    private static PendingIntent pending(Context ctx) {
        Intent it = new Intent(ctx, PetMsgReceiver.class);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, ALARM_ID, it, flags);
    }

    /* ---------------- 通知 ---------------- */

    private static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || nm.getNotificationChannel(CH) != null) return;
            NotificationChannel ch = new NotificationChannel(CH, "小岸的消息", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("小岸每天主动发来的几句话，一天三条");
            ch.enableVibration(false);
            ch.setSound(null, null);
            ch.setShowBadge(true);
            nm.createNotificationChannel(ch);
        } catch (Exception ignored) {
        }
    }

    private static void post(Context ctx, String text) {
        try {
            ensureChannel(ctx);
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                    ? new Notification.Builder(ctx, CH)
                    : new Notification.Builder(ctx);
            b.setSmallIcon(android.R.drawable.ic_dialog_email)
                    .setContentTitle("小岸")
                    .setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text))
                    .setAutoCancel(true);

            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            open.putExtra("route", "#/pet/messages");
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
            b.setContentIntent(PendingIntent.getActivity(ctx, NOTI_ID, open, flags));
            nm.notify(NOTI_ID, b.build());
        } catch (Exception ignored) {
        }
    }

    /* ---------------- 存取 ---------------- */

    static JSONArray loadArr(Context ctx, String k) {
        try {
            String s = ctx.getSharedPreferences(PREF, 0).getString(k, "[]");
            return new JSONArray(s == null || s.length() == 0 ? "[]" : s);
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    static void saveArr(Context ctx, String k, JSONArray a) {
        try {
            ctx.getSharedPreferences(PREF, 0).edit()
                    .putString(k, a == null ? "[]" : a.toString()).apply();
        } catch (Exception ignored) {
        }
    }
}
