package cn.zsb.workshop;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.KeyEvent;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;
import java.util.Locale;

/**
 * 升本工坊 APK 外壳：把站点塞进 android_asset，用 WebView 打开。
 *
 * v3.2.0 起多两件事：
 * 1) 系统 TTS。Android WebView 不实现 Web Speech API（window.speechSynthesis 不存在），
 *    站点里点 🔊 只会弹「不支持朗读」，装语音包也没用。这里用 TextToSpeech 包成 ZsbNative.speak。
 * 2) 定时通知。网页关掉也能准点响，靠的是 AlarmManager + BroadcastReceiver：
 *    网页把提醒时间表传下来（setReminders），到点原生弹通知，收到后自己排下一天。
 *    开机后由 BootReceiver 从 SharedPreferences 里读回时间表重建闹钟。
 *
 * 真话：国产 ROM 的自启动/省电策略会杀掉后台闹钟，必须在系统设置里给本应用
 * 「自启动」「省电无限制」「允许通知」三项，否则会延迟或不响。这一点靠代码绕不过去。
 */
public class MainActivity extends Activity {
    private static final String CH_ID = "zsb-remind";
    private static final String PREF = "zsb";
    private static final int ID_BASE = 1000;
    private static final int ID_SLOTS = 16;

    private WebView wv;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    /* 悬浮条点按钮 → 广播 → 这里转成 JS。注册在 onCreate，反注册在 onDestroy。 */
    private BroadcastReceiver floatRx = null;

    /* ---------------- 通知：建渠道 ---------------- */

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || nm.getNotificationChannel(CH_ID) != null) return;
            NotificationChannel ch = new NotificationChannel(CH_ID, "学习提醒", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("打卡、收工、早读，按你在「提醒」页设的时间响");
            ch.enableVibration(true);
            nm.createNotificationChannel(ch);
        } catch (Exception ignored) {
        }
    }

    private void askNotifyPermission() {
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 9001);
            }
        } catch (Exception ignored) {
        }
    }

    /* ---------------- 通知：排闹钟 ---------------- */

    private static int[] parseHM(String s) {
        if (s == null) return null;
        String[] p = s.trim().split(":");
        if (p.length < 2) return null;
        try {
            int h = Integer.parseInt(p[0].trim());
            int m = Integer.parseInt(p[1].trim());
            if (h < 0 || h > 23 || m < 0 || m > 59) return null;
            return new int[]{h, m};
        } catch (Exception e) {
            return null;
        }
    }

    private static PendingIntent pendingFor(Context ctx, int id, int h, int m, String title) {
        Intent it = new Intent(ctx, RemindReceiver.class);
        it.putExtra("id", id);
        it.putExtra("h", h);
        it.putExtra("m", m);
        it.putExtra("title", title);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, id, it, flags);
    }

    /** 排「下一次」这个时间点。只排一次，响过之后由 RemindReceiver 再排明天。 */
    private static void scheduleOne(Context ctx, AlarmManager am, int id, int h, int m, String title) {
        if (am == null) return;
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, h);
        c.set(Calendar.MINUTE, m);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis() + 1500L) {
            c.add(Calendar.DAY_OF_YEAR, 1);
        }
        PendingIntent pi = pendingFor(ctx, id, h, m, title);
        try {
            if (Build.VERSION.SDK_INT >= 23) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pi);
            }
        } catch (Exception e) {
            /* 没有精确闹钟权限时退成不精确的，至少还会响，只是可能偏几分钟 */
            try {
                am.set(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pi);
            } catch (Exception ignored) {
            }
        }
    }

    /** json: [{"time":"21:00","title":"今天还没打卡"}, ...]，只传开启的。 */
    public static void applyReminders(Context ctx, String json) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            /* 先清空旧槽位，避免从 8 条减到 3 条时剩下的还在响 */
            for (int i = 0; i < ID_SLOTS; i++) {
                try {
                    am.cancel(pendingFor(ctx, ID_BASE + i, 0, 0, ""));
                } catch (Exception ignored) {
                }
            }
            if (json == null || json.length() == 0) return;
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length() && i < ID_SLOTS; i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                int[] hm = parseHM(o.optString("time", ""));
                if (hm == null) continue;
                String title = o.optString("title", "");
                if (title.length() == 0) title = "该学习了";
                scheduleOne(ctx, am, ID_BASE + i, hm[0], hm[1], title);
            }
        } catch (Exception ignored) {
        }
    }

    private static void postNotification(Context ctx, int id, String title) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                    ? new Notification.Builder(ctx, CH_ID)
                    : new Notification.Builder(ctx);
            b.setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle(title)
                    .setContentText("升本工坊 · 小岸在等你")
                    .setAutoCancel(true)
                    .setDefaults(Notification.DEFAULT_ALL);

            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            open.putExtra("route", "#/pet/remind");
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
            b.setContentIntent(PendingIntent.getActivity(ctx, id, open, flags));
            nm.notify(id, b.build());
        } catch (Exception ignored) {
        }
    }

    /* ---------------- 两个 Receiver ---------------- */

    /** 到点弹通知，然后自己把明天的排上。 */
    public static class RemindReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent it) {
            int id = it.getIntExtra("id", ID_BASE);
            int h = it.getIntExtra("h", 21);
            int m = it.getIntExtra("m", 0);
            String title = it.getStringExtra("title");
            if (title == null || title.length() == 0) title = "该学习了";
            postNotification(ctx, id, title);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            scheduleOne(ctx, am, id, h, m, title);
        }
    }

    /** 手机重启后闹钟会全部丢失，这里从存档里读回来重排。 */
    public static class BootReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent it) {
            String a = it.getAction();
            if (a == null) return;
            if (Intent.ACTION_BOOT_COMPLETED.equals(a)
                    || "android.intent.action.QUICKBOOT_POWERON".equals(a)
                    || "android.intent.action.BOOT_COMPLETED".equals(a)) {
                String json = "[]";
                try {
                    json = ctx.getSharedPreferences(PREF, 0).getString("reminders", "[]");
                } catch (Exception ignored) {
                }
                applyReminders(ctx, json);
                /* 小岸的消息也跟着重排，不然重启一次就再也不说话了 */
                try {
                    PetMsgReceiver.scheduleNext(ctx);
                } catch (Exception ignored) {
                }
            }
        }
    }

    /* ---------------- 暴露给网页的桥 ---------------- */

    private class TtsBridge {
        @JavascriptInterface
        public boolean ready() {
            return ttsReady;
        }

        @JavascriptInterface
        public boolean speak(String text, float rate) {
            if (text == null) return false;
            final String t = text.trim();
            if (t.length() == 0) return false;
            if (tts == null || !ttsReady) return false;
            final float r = rate <= 0f ? 0.9f : Math.min(2.0f, rate);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        tts.setSpeechRate(r);
                        tts.speak(t, TextToSpeech.QUEUE_FLUSH, null);
                    } catch (Exception ignored) {
                    }
                }
            });
            return true;
        }

        @JavascriptInterface
        public void stop() {
            if (tts == null) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        tts.stop();
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        /** 网页每次改提醒都会调这个，直接把时间表落盘并重排闹钟。 */
        @JavascriptInterface
        public void setReminders(String json) {
            String s = (json == null || json.length() == 0) ? "[]" : json;
            try {
                getSharedPreferences(PREF, 0).edit().putString("reminders", s).apply();
            } catch (Exception ignored) {
            }
            applyReminders(MainActivity.this, s);
        }

        /** 网页用它判断要不要提示用户去开通知权限。 */
        @JavascriptInterface
        public boolean canNotify() {
            try {
                if (Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    return false;
                }
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                return nm != null && nm.areNotificationsEnabled();
            } catch (Exception e) {
                return false;
            }
        }

        /** 跳本应用的系统设置页：自启动、省电、通知都在这儿开。 */
        @JavascriptInterface
        public void openAppSettings() {
            try {
                Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                i.setData(Uri.parse("package:" + getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception ignored) {
            }
        }

        /**
         * 导出 .ics：不做文件写入（那要 FileProvider 和存储权限），
         * 直接把日历文本丢进系统分享面板，用户在里头选「日历」或「保存到文件」。
         */
        @JavascriptInterface
        public void shareIcs(String name, String text) {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/calendar");
                i.putExtra(Intent.EXTRA_SUBJECT, name == null ? "升本工坊-提醒.ics" : name);
                i.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(Intent.createChooser(i, "导出到系统日历"));
            } catch (Exception ignored) {
            }
        }
    }

    /* ---------------- HTTP 桥：绕开 WebView 的 CORS ----------------
       网易云没开 CORS、也不支持 JSONP，网页 fetch 一定被拦。
       Android 原生发请求没有这层限制，拿回来把 JSON 串交给网页。
       回调统一走 window.__zsbHttp(cb, code, body, err)。 */
    private class HttpBridge {
        @JavascriptInterface
        public void get(final String url, final String cb) {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) {
                reply(cb, 0, "", "bad url");
                return;
            }
            new Thread(new Runnable() {
                @Override
                public void run() {
                    int code = 0;
                    String body = "";
                    String err = "";
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL(url).openConnection();
                        c.setRequestMethod("GET");
                        c.setConnectTimeout(12000);
                        c.setReadTimeout(15000);
                        c.setInstanceFollowRedirects(true);
                        c.setRequestProperty("User-Agent",
                                "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36");
                        c.setRequestProperty("Accept", "application/json,text/plain,*/*");
                        code = c.getResponseCode();
                        InputStream is = (code >= 400) ? c.getErrorStream() : c.getInputStream();
                        if (is != null) {
                            ByteArrayOutputStream bo = new ByteArrayOutputStream();
                            byte[] buf = new byte[8192];
                            int n;
                            while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
                            body = new String(bo.toByteArray(), "UTF-8");
                            is.close();
                        }
                    } catch (Exception e) {
                        err = e.getClass().getSimpleName() + ": " + e.getMessage();
                    } finally {
                        if (c != null) c.disconnect();
                    }
                    reply(cb, code, body, err);
                }
            }).start();
        }

        private void reply(final String cb, final int code, final String body, final String err) {
            final String js;
            try {
                js = "window.__zsbHttp&&window.__zsbHttp(" + JSONObject.quote(cb == null ? "" : cb)
                        + "," + code + "," + JSONObject.quote(body == null ? "" : body)
                        + "," + JSONObject.quote(err == null ? "" : err) + ");";
            } catch (Exception e) {
                return;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        if (wv != null) wv.evaluateJavascript(js, null);
                    } catch (Exception ignored) {
                    }
                }
            });
        }
    }

    /* ---------------- 文件选择：本地音乐 ----------------
       WebView 默认的 onShowFileChooser 会按 MIME 过滤，只放图片和视频；
       就算网页把 accept 写成任意类型，安卓那边也常常只给音频，.lrc 直接选不到。
       这里接管：统一走 ACTION_OPEN_DOCUMENT，任意文件都能选，选完把 content://
       原样交回 WebView，网页拿到的还是标准 File 对象，跟浏览器里没差别。
       不需要 READ_EXTERNAL_STORAGE —— SAF 返回的 URI 本应用当场就能读。 */
    private static final int REQ_PICK = 9101;
    private ValueCallback<Uri[]> fileCb;

    private class FileChooser extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (fileCb != null) {
                try { fileCb.onReceiveValue(null); } catch (Exception ignored) {
                }
            }
            fileCb = cb;
            try {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                startActivityForResult(Intent.createChooser(i, "选音乐和歌词"), REQ_PICK);
                return true;
            } catch (Exception e) {
                fileCb = null;
                return false;
            }
        }
    }

    /* ---------------- 生命周期 ---------------- */

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ensureChannel();
        askNotifyPermission();

        wv = new WebView(this);
        wv.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 21) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }
        s.setTextZoom(100);

        try {
            tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status != TextToSpeech.SUCCESS || tts == null) return;
                    try {
                        int r = tts.setLanguage(Locale.US);
                        if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                            tts.setLanguage(Locale.UK);
                        }
                        ttsReady = true;
                    } catch (Exception ignored) {
                    }
                }
            });
        } catch (Exception ignored) {
            tts = null;
        }

        wv.addJavascriptInterface(new TtsBridge(), "ZsbNative");
        wv.addJavascriptInterface(new HttpBridge(), "ZsbHttp");
        wv.addJavascriptInterface(new FloatBridge(), "ZsbFloat");
        wv.addJavascriptInterface(new PetMsgBridge(), "ZsbPetMsg");
        /* 不设这个，<input type="file"> 在 WebView 里点了没反应，或者只能选图 */
        wv.setWebChromeClient(new FileChooser());

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return openOutside(req.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openOutside(Uri.parse(url));
            }
        });

        wv.loadUrl("file:///android_asset/index.html");

        /* 上次落盘的提醒，开机/冷启动时也补排一次（防止被系统清掉） */
        String saved = "[]";
        try {
            saved = getSharedPreferences(PREF, 0).getString("reminders", "[]");
        } catch (Exception ignored) {
        }
        applyReminders(this, saved);

        setContentView(wv);
        registerFloatRx();
        handleRoute(getIntent(), 2200);
    }

    /** 选完文件把 URI 交回 WebView；取消就回 null，网页那边 change 不会触发。 */
    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_PICK) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            ClipData cp = data.getClipData();
            if (cp != null && cp.getItemCount() > 0) {
                out = new Uri[cp.getItemCount()];
                for (int i = 0; i < cp.getItemCount(); i++) out[i] = cp.getItemAt(i).getUri();
            } else if (data.getData() != null) {
                out = new Uri[]{data.getData()};
            }
        }
        ValueCallback<Uri[]> cb = fileCb;
        fileCb = null;
        if (cb != null) {
            try {
                cb.onReceiveValue(out);
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    protected void onNewIntent(Intent it) {
        super.onNewIntent(it);
        setIntent(it);
        handleRoute(it, 300);
    }

    /** 从通知点进来时跳到提醒页。 */
    private void handleRoute(Intent it, long delay) {
        if (it == null || wv == null) return;
        String r = it.getStringExtra("route");
        if (r == null || r.length() == 0) return;
        final String js;
        try {
            js = "location.hash=" + JSONObject.quote(r) + ";";
        } catch (Exception e) {
            return;
        }
        wv.postDelayed(new Runnable() {
            @Override
            public void run() {
                try {
                    if (wv != null) wv.evaluateJavascript(js, null);
                } catch (Exception ignored) {
                }
            }
        }, delay);
    }

    /* ---------------- 悬浮条 ---------------- */

    /** 只收包内广播。Android 14 起 registerReceiver 要求显式给 flags，不分版本写会崩。 */
    private void registerFloatRx() {
        if (floatRx != null) return;
        floatRx = new BroadcastReceiver() {
            @Override
            public void onReceive(Context ctx, Intent it) {
                if (it == null || wv == null) return;
                String cmd = it.getStringExtra("cmd");
                if (cmd == null) return;
                String status = it.getStringExtra("status");
                final String js;
                try {
                    js = "window.ZSB_FLOAT&&ZSB_FLOAT.onCmd(" + JSONObject.quote(cmd)
                            + "," + (status == null ? "null" : JSONObject.quote(status)) + ");";
                } catch (Exception e) {
                    return;
                }
                wv.post(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            wv.evaluateJavascript(js, null);
                        } catch (Exception ignored) {
                        }
                    }
                });
            }
        };
        try {
            IntentFilter f = new IntentFilter(StudyFloatService.ACTION_CMD);
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(floatRx, f, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(floatRx, f);
            }
        } catch (Exception e) {
            floatRx = null;
        }
    }

    private void unregisterFloatRx() {
        if (floatRx == null) return;
        try {
            unregisterReceiver(floatRx);
        } catch (Exception ignored) {
        }
        floatRx = null;
    }

    /**
     * 网页 ↔ 悬浮条。
     *
     * 为什么参数用一段 JSON 而不是七八个必填参数：JavascriptInterface 的签名一旦定了
     * 就很难改，加个「主题」就得同步改两边。传 JSON 之后，前端多一个字段后端不认识也
     * 只是忽略，不会崩。
     */
    private class FloatBridge {

        @JavascriptInterface
        public String available() {
            return "1";
        }

        /** 有没有「显示在其他应用上层」的权限。没这个权限 addView 会抛异常，必须先问。 */
        @JavascriptInterface
        public String canDraw() {
            try {
                if (Build.VERSION.SDK_INT < 23) return "1";
                return Settings.canDrawOverlays(MainActivity.this) ? "1" : "0";
            } catch (Exception e) {
                return "0";
            }
        }

        /** 跳系统那个「允许显示在其他应用上层」页面。国产 ROM 常见的入口差异已做兜底。 */
        @JavascriptInterface
        public void requestPerm() {
            if (Build.VERSION.SDK_INT < 23) return;
            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + getPackageName()));
                i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return;
            } catch (Exception ignored) {
            }
            try {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getPackageName()));
                i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void show(String json) {
            push(StudyFloatService.ACTION_SHOW, json);
        }

        @JavascriptInterface
        public void update(String json) {
            push(StudyFloatService.ACTION_UPDATE, json);
        }

        @JavascriptInterface
        public void hide() {
            push(StudyFloatService.ACTION_HIDE, null);
        }

        /** 位置归位：坐标存在服务那边的 SharedPreferences 里，这里直接抹掉再重开一次。 */
        @JavascriptInterface
        public void resetPos() {
            try {
                getSharedPreferences("zsb-float", 0).edit()
                        .remove("x").remove("y").remove("sw").apply();
            } catch (Exception ignored) {
            }
            push(StudyFloatService.ACTION_HIDE, null);
        }

        @JavascriptInterface
        public void progress(int pct) {
            push(StudyFloatService.ACTION_UPDATE, "{\"pct\":" + pct + "}");
        }
    }

    /**
     * 小岸消息的桥（v3.8.0）。
     *
     * 网页端是唯一的文案来源：它手上有 persona 那 1500 条，也懂早上该说什么、夜里该说什么。
     * 原生只做两件事——按时间播、把播过的记下来。所以这里只传「队列」和「日志」，
     * 不传文案模板，免得两边各写一套挑句子的逻辑，最后对不上。
     */
    private class PetMsgBridge {

        @JavascriptInterface
        public String available() {
            return "1";
        }

        @JavascriptInterface
        public String queue() {
            return PetMsgReceiver.loadArr(MainActivity.this, PetMsgReceiver.K_QUEUE).toString();
        }

        @JavascriptInterface
        public String log() {
            return PetMsgReceiver.loadArr(MainActivity.this, PetMsgReceiver.K_LOG).toString();
        }

        /** 队列：[{at:毫秒, text:"..."}]。on=false 时只清闹钟，队列留着下次开还能续上。 */
        @JavascriptInterface
        public boolean setQueue(String json, boolean on) {
            try {
                JSONArray arr;
                try {
                    arr = new JSONArray(json == null ? "[]" : json);
                } catch (Exception e) {
                    arr = new JSONArray();
                }
                /* 按 at 升序，网页端要是漏了排序，这里兜一下 */
                JSONArray sorted = new JSONArray();
                java.util.List<JSONObject> tmp = new java.util.ArrayList<JSONObject>();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o != null && o.optLong("at", 0) > 0) tmp.add(o);
                }
                java.util.Collections.sort(tmp, new java.util.Comparator<JSONObject>() {
                    @Override
                    public int compare(JSONObject a, JSONObject b) {
                        long x = a.optLong("at", 0), y = b.optLong("at", 0);
                        return x < y ? -1 : (x > y ? 1 : 0);
                    }
                });
                for (int i = 0; i < tmp.size(); i++) sorted.put(tmp.get(i));

                PetMsgReceiver.saveArr(MainActivity.this, PetMsgReceiver.K_QUEUE, sorted);
                getSharedPreferences(PREF, 0).edit()
                        .putBoolean(PetMsgReceiver.K_ON, on).apply();
                PetMsgReceiver.scheduleNext(MainActivity.this);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void clearLog() {
            try {
                PetMsgReceiver.saveArr(MainActivity.this, PetMsgReceiver.K_LOG, new JSONArray());
            } catch (Exception ignored) {
            }
        }
    }

    private void push(String action, String json) {
        try {
            JSONObject o;
            try {
                o = json == null ? new JSONObject() : new JSONObject(json);
            } catch (Exception e) {
                o = new JSONObject();
            }
            Intent i = new Intent(this, StudyFloatService.class);
            i.setAction(action);
            if (o.has("name")) i.putExtra("name", o.optString("name", ""));
            if (o.has("label")) i.putExtra("label", o.optString("label", ""));
            if (o.has("artist")) i.putExtra("artist", o.optString("artist", ""));
            if (o.has("sub")) i.putExtra("sub", o.optString("sub", ""));
            if (o.has("icon")) i.putExtra("icon", o.optString("icon", ""));
            if (o.has("btn")) i.putExtra("btn", o.optString("btn", ""));
            if (o.has("playing")) i.putExtra("playing", o.optBoolean("playing", false));
            if (o.has("active")) i.putExtra("active", o.optBoolean("active", false));
            if (o.has("idle")) i.putExtra("idle", o.optBoolean("idle", false));
            if (o.has("expanded")) i.putExtra("expanded", o.optBoolean("expanded", false));
            if (o.has("pct")) i.putExtra("pct", o.optInt("pct", 0));
            if (o.has("alpha")) i.putExtra("alpha", (float) o.optDouble("alpha", 0.95));
            if (o.has("scale")) i.putExtra("scale", (float) o.optDouble("scale", 1.0));
            if (o.has("dark")) i.putExtra("dark", o.optBoolean("dark", true));
            if (o.has("stick")) i.putExtra("stick", o.optBoolean("stick", true));
            if (o.has("mode")) i.putExtra("mode", o.optString("mode", "float"));
            /* v3.10：形制参数——形状、点一下干什么、空转藏不藏 */
            if (o.has("shape")) i.putExtra("shape", o.optString("shape", "capsule"));
            if (o.has("tapAction")) i.putExtra("tapAction", o.optString("tapAction", "expand"));
            if (o.has("idleHide")) i.putExtra("idleHide", o.optBoolean("idleHide", false));
            if (o.has("radiusK")) i.putExtra("radiusK", (float) o.optDouble("radiusK", 0.62));
            if (o.has("tint")) i.putExtra("tint", o.optString("tint", "dark"));
            if (o.has("view")) i.putExtra("view", o.optString("view", "auto"));

            /* 服务没在跑就必须用 startForegroundService —— 但那样服务里 5 秒内必须
               startForeground，StudyFloatService 的 onStartCommand 第一件事就是它。 */
            if (StudyFloatService.RUNNING) {
                startService(i);
            } else if (Build.VERSION.SDK_INT >= 26) {
                startForegroundService(i);
            } else {
                startService(i);
            }
        } catch (Exception ignored) {
        }
    }

    private boolean openOutside(Uri u) {
        if (u == null) return false;
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (scheme.equals("file") || scheme.equals("about") || scheme.equals("javascript")) {
            return false;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (Exception ignored) {
        }
        return true;
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent e) {
        if (keyCode == KeyEvent.KEYCODE_BACK && wv != null && wv.canGoBack()) {
            wv.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, e);
    }

    @Override
    protected void onDestroy() {
        unregisterFloatRx();
        try {
            if (tts != null) {
                tts.stop();
                tts.shutdown();
                tts = null;
            }
        } catch (Exception ignored) {
        }
        if (wv != null) {
            wv.loadUrl("about:blank");
            wv.destroy();
            wv = null;
        }
        super.onDestroy();
    }
}
