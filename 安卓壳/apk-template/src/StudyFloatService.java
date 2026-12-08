package cn.zsb.workshop;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * 学习浮条（v3.10.0）。前身是 v3.7 的音乐浮条，音乐模块下线后改成报备考进度。
 *
 * 为什么要有这个东西：网页里那条胶囊是 position:fixed 的 DOM，一退到后台 /
 * 切到微信，WebView 不可见，条也没了。要像「音乐岛」那样浮在别的应用上面，
 * 只能走系统层：SYSTEM_ALERT_WINDOW + WindowManager + 前台服务。
 *
 * 分工：
 *   - 这里只负责「显示」和「收点击」，不碰数据、不碰网络。
 *   - 数据全在网页那边算好，通过 ZsbFloat.update() 推下来：一个主数值、一行标签、
 *     一条进度、一个「在不在跑」的布尔。原生不知道这是天数还是番茄，
 *     所以网页那边加一种显示不用重打包。
 *   - 点开始/上一条/下一条 → 发广播 ACTION_CMD → MainActivity 转成 JS 调用。
 *
 * 形态：
 *   - 收起：小胶囊，图标 + 主数值 + 标签 + 按钮，窄，不挡视线
 *   - 展开：加宽，露出上一条/下一条/关闭 + 进度线 + 副文案
 *   - 点空白处切换；拖空白处移动；松手自动贴边
 *
 * 四个坑（都踩过）：
 *   1) 没有 SYSTEM_ALERT_WINDOW 就直接 addView 会抛 BadTokenException，整个进程崩。
 *      所以每次加浮层前都先 canDrawOverlays()。
 *   2) targetSdk 34 上 startForeground 不带类型会抛 MissingForegroundServiceTypeException。
 *      这里是计时器不是播放器，类型用 FOREGROUND_SERVICE_TYPE_SPECIAL_USE，
 *      Manifest 里配 PROPERTY_SPECIAL_USE_FGS_SUBTYPE —— 再用 mediaPlayback 会被系统当成
 *      「说自己在放音频但其实没有」，部分 ROM 会直接杀。
 *   3) 国产 ROM 会杀后台，必须让用户把「自启动」「省电无限制」也开上。
 *   4) 加了 FLAG_NOT_FOCUSABLE 后收不到返回键，但也正因如此不会抢走别的输入法焦点，
 *      所以浮层里绝对不能放 EditText —— 一旦有输入框，用户别的应用就打不了字。
 */
public class StudyFloatService extends Service {

    public static final String ACTION_SHOW = "cn.zsb.workshop.FLOAT_SHOW";
    public static final String ACTION_UPDATE = "cn.zsb.workshop.FLOAT_UPDATE";
    public static final String ACTION_HIDE = "cn.zsb.workshop.FLOAT_HIDE";
    public static final String ACTION_CMD = "cn.zsb.workshop.FLOAT_CMD";

    private static final String CH_ID = "zsb-float";
    private static final int NOTI_ID = 20101;
    private static final String PREF = "zsb-float";

    /* 配色：深色不是纯黑玻璃，是跟站里深色卡片同族的深紫灰；浅色是宣纸暖白 */
    private static final int DK_BG = 0x262330, DK_INK = 0xF4EFE4, DK_SUB = 0xA39A8E, DK_LINE = 0x33FFFFFF;
    private static final int LT_BG = 0xFDFBF4, LT_INK = 0x2B2620, LT_SUB = 0x8A8175, LT_LINE = 0x1F000000;

    private WindowManager wm;
    private LinearLayout root;      /* 整体胶囊 */
    private LinearLayout mid;       /* 歌名 + 歌手 */
    private LinearLayout ctrl;      /* 展开才有的按钮组 */
    private FrameLayout track;      /* 进度底 */
    private View thumb;             /* 进度前景 */
    private TextView tvIcon;        /* 左边那颗圆里的符号：天 / ◷ / ✓ */
    private TextView tvName, tvArtist, tvPlay;

    private WindowManager.LayoutParams lp;
    private boolean added = false;
    private boolean expanded = false;

    /* 样式，由网页端传下来 */
    private float alpha = 0.95f;
    private float scale = 1f;
    private boolean dark = true;
    private boolean stick = true;
    /**
     * float = 可拖动胶囊；top = 贴顶居中（音乐岛那种灵动岛）。
     *
     * 为什么做成两种而不是直接改成贴顶：贴顶位置在国产 ROM 上很难猜准——
     * 各家状态栏高度不一样，有刘海/挖孔的还要再避一次。可拖动那种在任何机器上都成立。
     * 所以留两个，让用户自己选；默认还是可拖动，因为它的容错高。
     */
    private String mode = "float";

    /* ---------------- v3.9.1 增的形制参数，v3.10 沿用 ----------------
       上一版只有「深/浅 + 大小 + 透明度 + 位置」，出来就是两个圆块夹一片黑。
       这一批补的是真正决定观感的东西：形状、点一下干什么、空转藏不藏。 */
    /** capsule 胶囊 / card 圆角卡片 / mini 只留一个圆球 */
    private String shape = "capsule";
    /** 点空白：expand 展开收起 / toggle 开始暂停 */
    private String tapAction = "expand";
    /** 没在跑的时候把浮层藏起来，省得占着屏幕 */
    private boolean idleHide = false;
    /** 圆角系数：0 = 直角，1 = 全圆。只对 card 生效，capsule 恒定全圆 */
    private float radiusK = 0.62f;
    /** 配色：dark 深色 / light 浅色 / auto 跟应用主题（网页端算好直接给 dark） */
    private String tint = "dark";

    /* 当前要显示的内容。原生只认这五个，不知道背后是倒计时还是番茄。 */
    private String sName = "", sLabel = "", sSub = "", sIcon = "天", sBtn = "▶";
    /** 是不是「正在跑」（专注计时用，决定按钮画 ▶ 还是 ❚❚） */
    private boolean active = false;
    /** 网页端说「现在没什么可报的」，配合 idleHide 把浮层撤掉 */
    private boolean idle = false;
    /** 上一次写进通知栏的标题。进度更新每 2 秒来一次，不该带着通知一起重发。 */
    private String notiName = "";
    private int lastPct = -1;

    /* 拖动 */
    private int downX, downY;
    private float startX, startY;
    private boolean moved = false;
    private int slop;

    /** 服务是否在跑。MainActivity 靠它决定用 startService 还是 startForegroundService。 */
    public static volatile boolean RUNNING = false;

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        RUNNING = true;
        wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
        slop = (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 6,
                getResources().getDisplayMetrics());
        ensureChannel();
        loadStyle();
    }

    @Override
    public int onStartCommand(Intent it, int flags, int startId) {
        if (it == null) return START_NOT_STICKY;
        String a = it.getAction();

        /* ⚠ 顺序不能反：startForegroundService 起回来的服务，5 秒内必须调 startForeground，
           哪怕下一行就要 stopSelf。先在这里把前台契约履行掉，再去判权限。 */
        if (ACTION_HIDE.equals(a)) {
            startForegroundCompat();
            removePanel();
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        if (!startForegroundCompat()) {
            /* 少数 ROM 连前台都起不来（比如自启动被禁），浮层也就没意义了 */
            sendStatus("nofgs");
            stopSelf();
            return START_NOT_STICKY;
        }

        /* 没权限就别硬加，addView 会直接崩 */
        if (!canOverlay()) {
            sendStatus("denied");
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        readStyle(it);

        if (ACTION_SHOW.equals(a) || ACTION_UPDATE.equals(a)) {
            /* 每个字段按「这次推送里到底有没有」来判，缺的保持原值。
               进度更新只带 pct 一个 extra，早先这里无条件赋值，
               于是每 2 秒把主数值清空、按钮弹回 ▶。 */
            if (it.hasExtra("name")) sName = safe(it.getStringExtra("name"));
            if (it.hasExtra("label")) sLabel = safe(it.getStringExtra("label"));
            else if (it.hasExtra("artist")) sLabel = safe(it.getStringExtra("artist"));
            if (it.hasExtra("sub")) sSub = safe(it.getStringExtra("sub"));
            if (it.hasExtra("icon")) sIcon = safe(it.getStringExtra("icon"));
            if (it.hasExtra("btn")) sBtn = safe(it.getStringExtra("btn"));
            if (it.hasExtra("playing")) active = it.getBooleanExtra("playing", false);
            if (it.hasExtra("active")) active = it.getBooleanExtra("active", active);
            if (it.hasExtra("idle")) idle = it.getBooleanExtra("idle", false);
            if (it.hasExtra("expanded")) expanded = it.getBooleanExtra("expanded", expanded);

            /* 没在跑就藏：只在这次推送真的带了内容时判，否则纯进度更新也会把浮层撤掉。
               撤掉后网页端下次 sync 会再 startForegroundService 拉起，来回都通。 */
            if (idleHide && idle && it.hasExtra("name")) {
                removePanel();
                stopForegroundCompat();
                stopSelf();
                return START_NOT_STICKY;
            }

            if (root == null) build();
            applyText();
            if (it.hasExtra("pct")) applyProgress(it.getIntExtra("pct", 0));
            if (!added) addPanel();
            else relayout();
        }
        return START_NOT_STICKY;
    }

    /* ---------------- 权限 / 前台 ---------------- */

    private static String safe(String s) {
        return s == null ? "" : s;
    }

    private boolean canOverlay() {
        if (Build.VERSION.SDK_INT < 23) return true;
        try {
            return Settings.canDrawOverlays(this);
        } catch (Exception e) {
            return false;
        }
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || nm.getNotificationChannel(CH_ID) != null) return;
            NotificationChannel ch = new NotificationChannel(CH_ID, "音乐播放", NotificationManager.IMPORTANCE_MIN);
            ch.setDescription("播放音乐时显示在通知栏，保证切出去也不被系统清理");
            ch.setShowBadge(false);
            ch.enableVibration(false);
            ch.setSound(null, null);
            nm.createNotificationChannel(ch);
        } catch (Exception ignored) {
        }
    }

    private Notification buildNoti(String name) {
        Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                ? new Notification.Builder(this, CH_ID)
                : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_menu_mylocation)
                .setContentTitle(name.length() == 0 ? "升本工坊" : name)
                .setContentText(sSub.length() == 0 ? "点这里回到升本工坊" : sSub)
                .setOngoing(true);

        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("route", "#/focus");
        int pf = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) pf |= PendingIntent.FLAG_IMMUTABLE;
        b.setContentIntent(PendingIntent.getActivity(this, 1, open, pf));
        return b.build();
    }

    /** 返回是否真的进了前台。进不去就别加浮层了。 */
    private boolean startForegroundCompat() {
        Notification n = buildNoti(sName);
        notiName = sName;
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                /* 34 起 specialUse 是唯一对得上的：这里在跑的是计时器，不是音频。
                   用 mediaPlayback 会被判「谎报类型」，部分 ROM 直接杀进程。 */
                startForeground(NOTI_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTI_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MANIFEST);
            } else {
                startForeground(NOTI_ID, n);
            }
            return true;
        } catch (Exception e) {
            try {
                startForeground(NOTI_ID, n);
                return true;
            } catch (Exception ignored) {
                return false;
            }
        }
    }

    private void stopForegroundCompat() {
        try {
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE);
            else stopForeground(true);
        } catch (Exception ignored) {
        }
    }

    /* ---------------- 样式 ---------------- */

    private void loadStyle() {
        try {
            SharedPreferences sp = getSharedPreferences(PREF, 0);
            alpha = sp.getFloat("alpha", 0.95f);
            scale = sp.getFloat("scale", 1f);
            dark = sp.getBoolean("dark", true);
            stick = sp.getBoolean("stick", true);
            expanded = sp.getBoolean("expanded", false);
            mode = sp.getString("mode", "float");
            shape = sp.getString("shape", "capsule");
            tapAction = sp.getString("tapAction", "expand");
            idleHide = sp.getBoolean("idleHide", false);
            radiusK = sp.getFloat("radiusK", 0.62f);
            tint = sp.getString("tint", "dark");
            dark = !"light".equals(tint);
        } catch (Exception ignored) {
        }
    }

    private void readStyle(Intent it) {
        if (it.hasExtra("alpha")) alpha = clamp(it.getFloatExtra("alpha", 0.95f), 0.35f, 1f);
        if (it.hasExtra("scale")) scale = clamp(it.getFloatExtra("scale", 1f), 0.8f, 1.6f);
        if (it.hasExtra("dark")) dark = it.getBooleanExtra("dark", true);
        if (it.hasExtra("stick")) stick = it.getBooleanExtra("stick", true);
        if (it.hasExtra("mode")) {
            String m = it.getStringExtra("mode");
            mode = "top".equals(m) ? "top" : "float";
        }
        if (it.hasExtra("shape")) {
            String s = it.getStringExtra("shape");
            shape = ("card".equals(s) || "mini".equals(s)) ? s : "capsule";
        }
        if (it.hasExtra("tapAction")) {
            String t = it.getStringExtra("tapAction");
            tapAction = "toggle".equals(t) ? "toggle" : "expand";
        }
        if (it.hasExtra("idleHide")) idleHide = it.getBooleanExtra("idleHide", false);
        if (it.hasExtra("radiusK")) radiusK = clamp(it.getFloatExtra("radiusK", 0.62f), 0f, 1f);
        if (it.hasExtra("tint")) {
            String t = it.getStringExtra("tint");
            /* auto 是网页端算完再传下来的，到这儿只剩 dark / light 两种 */
            tint = "light".equals(t) ? "light" : "dark";
            dark = !"light".equals(tint);
        }
        try {
            SharedPreferences.Editor e = getSharedPreferences(PREF, 0).edit();
            e.putFloat("alpha", alpha).putFloat("scale", scale)
                    .putBoolean("dark", dark).putBoolean("stick", stick)
                    .putString("mode", mode).putString("shape", shape)
                    .putString("tapAction", tapAction)
                    .putBoolean("idleHide", idleHide).putFloat("radiusK", radiusK)
                    .putString("tint", tint);
            e.apply();
        } catch (Exception ignored) {
        }
    }

    private boolean isTop() {
        return "top".equals(mode);
    }

    /**
     * 状态栏高度。系统那个 dimen 在个别 ROM 上查不到，查不到就按 28dp 兜底
     * ——矮一点顶多压到状态栏下沿，高一点会漏出来挡住图标，前者更能接受。
     */
    private int statusBarH() {
        try {
            int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
            if (id > 0) {
                int h = getResources().getDimensionPixelSize(id);
                if (h > 0) return h;
            }
        } catch (Exception ignored) {
        }
        return dp(28);
    }

    private static float clamp(float v, float lo, float hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    /* ---------------- 尺寸 / 颜色 ---------------- */

    private int dp(float v) {
        return (int) (v * scale * getResources().getDisplayMetrics().density + 0.5f);
    }

    private int ink() {
        return dark ? DK_INK : LT_INK;
    }

    private int sub() {
        return dark ? DK_SUB : LT_SUB;
    }

    private int line() {
        return dark ? DK_LINE : LT_LINE;
    }

    private static GradientDrawable round(int color, int radiusPx) {
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.RECTANGLE);
        g.setColor(color);
        g.setCornerRadius(radiusPx);
        return g;
    }

    /** 底色带透明度：颜色的高 8 位是 alpha，按开关乘一下。 */
    private int panelBg() {
        int base = dark ? DK_BG : LT_BG;
        int a = (int) (255 * alpha);
        return (a << 24) | (base & 0x00FFFFFF);
    }

    /** 描边：深色给极淡白边、浅色给极淡黑边。浮在别人的界面上，没这一圈就糊成一片。 */
    private int panelStroke() {
        return dark ? 0x1AFFFFFF : 0x14000000;
    }

    /** 圆角：胶囊恒定全圆，卡片按 radiusK 在 6~22dp 之间，小球是正圆。 */
    private int radiusPx() {
        int h = (root == null || root.getHeight() <= 0) ? dp(42) : root.getHeight();
        if ("card".equals(shape)) return dp(6 + 16 * radiusK);
        return h / 2;
    }

    private GradientDrawable panel() {
        GradientDrawable g = round(panelBg(), radiusPx());
        g.setStroke(Math.max(1, dp(0.6f)), panelStroke());
        return g;
    }

    private TextView mark(String text, float sizeSp, int color) {
        TextView v = new TextView(this);
        v.setText(text);
        v.setTextSize(sizeSp);
        v.setTextColor(color);
        v.setGravity(Gravity.CENTER);
        v.setIncludeFontPadding(false);
        return v;
    }

    /* ---------------- 组装 ---------------- */

    private void build() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(9), dp(7), dp(9), dp(7));
        root.setBackground(panel());

        /* 主体行：封面 + 歌名/歌手 + 播放键（展开再挂一组按钮） */
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        root.addView(row, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        /* 左边那颗圆。v3.9.1 这里是封面缩略图，要下网络图；
           v3.10 只剩一个符号（天 / ◷ / ✓），不用联网也就没有「图没下来留个灰块」这回事。 */
        tvIcon = mark(sIcon, 11.5f, ink());
        tvIcon.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(dp(28), dp(28));
        clp.rightMargin = dp(9);
        tvIcon.setLayoutParams(clp);
        tvIcon.setBackground(round(dark ? 0x1FFFFFFF : 0x11000000, dp(14)));
        row.addView(tvIcon);

        /* 这两行现在装的是「主数值 + 标签」。左对齐——居中的话长短句参差，
           看着像标签不像一条能读的信息。主数值比原来大一号：「131」这种数字
           混在一堆界面里，不显眼就等于没写。 */
        mid = new LinearLayout(this);
        mid.setOrientation(LinearLayout.VERTICAL);
        tvName = mark("—", 14f, ink());
        tvName.setTypeface(Typeface.DEFAULT_BOLD);
        tvName.setSingleLine(true);
        tvName.setEllipsize(TextUtils.TruncateAt.END);
        tvName.setMaxWidth(dp(170));
        tvName.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        tvArtist = mark("", 9.5f, sub());
        tvArtist.setSingleLine(true);
        tvArtist.setEllipsize(TextUtils.TruncateAt.END);
        tvArtist.setMaxWidth(dp(170));
        tvArtist.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        mid.addView(tvName);
        mid.addView(tvArtist);
        row.addView(mid, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        tvPlay = mark("▶", 13, ink());
        LinearLayout.LayoutParams plp = new LinearLayout.LayoutParams(dp(30), dp(30));
        plp.leftMargin = dp(8);
        tvPlay.setLayoutParams(plp);
        tvPlay.setBackground(round(dark ? 0x24FFFFFF : 0xF2F4ECDE, dp(15)));
        tvPlay.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                sendCmd("toggle");
            }
        });
        row.addView(tvPlay);

        /* 展开才有：上一个 / 下一个 / 关闭。在「自动」之外换一种显示，靠这两个。 */
        ctrl = new LinearLayout(this);
        ctrl.setOrientation(LinearLayout.HORIZONTAL);
        ctrl.setGravity(Gravity.CENTER_VERTICAL);
        ctrl.addView(btn("‹", "prev"));
        ctrl.addView(btn("›", "next"));
        ctrl.addView(btn("×", "close"));
        row.addView(ctrl);

        /* 展开才有：进度线 + 时间 */
        LinearLayout foot = new LinearLayout(this);
        foot.setOrientation(LinearLayout.VERTICAL);
        track = new FrameLayout(this);
        track.setBackground(round(dark ? 0x33FFFFFF : 0x22000000, dp(2)));
        thumb = new View(this);
        thumb.setBackground(round(dark ? 0xFFF3C9A6 : 0xFFC9793F, dp(2)));
        track.addView(thumb, new FrameLayout.LayoutParams(0, FrameLayout.LayoutParams.MATCH_PARENT));
        LinearLayout.LayoutParams tlp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(3));
        tlp.topMargin = dp(8);
        foot.addView(track, tlp);

        LinearLayout times = new LinearLayout(this);
        times.setOrientation(LinearLayout.HORIZONTAL);
        TextView t1 = mark("0:00", 8.5f, sub());
        TextView t2 = mark("0:00", 8.5f, sub());
        t1.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        t2.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        times.addView(t1, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        times.addView(t2, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        LinearLayout.LayoutParams tmlp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        tmlp.topMargin = dp(3);
        foot.addView(times, tmlp);
        root.addView(foot, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        root.setTag(new Object[]{foot, t1, t2});

        applyExpand();

        /* 拖动 / 点空白切换。挂在 root 上：子按钮会先吃掉点击，所以这里只收到空白区的触摸。 */
        root.setOnTouchListener(new View.OnTouchListener() {
            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        downX = (int) e.getRawX();
                        downY = (int) e.getRawY();
                        startX = lp.x;
                        startY = lp.y;
                        moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        /* 贴顶模式不许拖：灵动岛要是能被拖走，就不是灵动岛了 */
                        if (isTop()) return true;
                        int dx = (int) (e.getRawX() - downX);
                        int dy = (int) (e.getRawY() - downY);
                        if (!moved && Math.abs(dx) + Math.abs(dy) > slop) moved = true;
                        if (moved) {
                            lp.x = (int) (startX + dx);
                            lp.y = (int) (startY + dy);
                            clampPos();
                            try {
                                wm.updateViewLayout(root, lp);
                            } catch (Exception ignored) {
                            }
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        if (!moved) {
                            /* 点一下干什么由设置决定。mini 只有一颗球，没得展开，直接播/停。 */
                            if ("mini".equals(shape) || "toggle".equals(tapAction)) sendCmd("toggle");
                            else toggleExpand();
                        } else if (!isTop()) {
                            if (stick) snapToEdge();
                            savePos();
                        }
                        return true;
                    default:
                        return true;
                }
            }
        });

    }

    private TextView btn(String label, final String cmd) {
        TextView v = mark(label, 13, sub());
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(26), dp(26));
        p.leftMargin = dp(3);
        v.setLayoutParams(p);
        v.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View x) {
                if ("close".equals(cmd)) {
                    try {
                        SharedPreferences.Editor e = getSharedPreferences(PREF, 0).edit();
                        e.putBoolean("on", false).apply();
                    } catch (Exception ignored) {
                    }
                    sendCmd("close");
                    removePanel();
                    stopForegroundCompat();
                    stopSelf();
                    return;
                }
                sendCmd(cmd);
            }
        });
        return v;
    }

    /** 收起 / 展开：只改子 View 的显隐，宽度 WRAP 会自动收放。 */
    private void applyExpand() {
        if (root == null) return;
        boolean mini = "mini".equals(shape);
        boolean ex = expanded && !mini;
        int vis = ex ? View.VISIBLE : View.GONE;

        if (tvIcon != null) tvIcon.setVisibility(mini ? View.GONE : View.VISIBLE);
        if (tvArtist != null) tvArtist.setVisibility(mini ? View.GONE : View.VISIBLE);
        if (ctrl != null) ctrl.setVisibility(vis);

        /* mini 形态：整条只剩一个数。图标、标签、按钮全收掉——
           42dp 的圆里塞三样东西会糊成一团，报个数反而是最有用的。 */
        if (tvPlay != null) {
            tvPlay.setVisibility(mini ? View.GONE : View.VISIBLE);
            int side = dp(30);
            LinearLayout.LayoutParams p = (LinearLayout.LayoutParams) tvPlay.getLayoutParams();
            if (p != null && (p.width != side || p.height != side)) {
                p.width = side;
                p.height = side;
                p.leftMargin = dp(8);
                tvPlay.setLayoutParams(p);
            }
            tvPlay.setTextSize(13);
            tvPlay.setBackground(round(dark ? 0x24FFFFFF : 0xF2F4ECDE, side / 2));
        }
        if (tvName != null) tvName.setTextSize(mini ? 11.5f : 14f);
        if (mid != null) mid.setVisibility(View.VISIBLE);

        Object tag = root.getTag();
        if (tag instanceof Object[]) {
            View foot = (View) ((Object[]) tag)[0];
            foot.setVisibility(ex ? View.VISIBLE : View.GONE);
        }

        /* root 的 padding 也跟着形态走：mini 要留出圆球的边 */
        root.setPadding(mini ? dp(6) : dp(9), mini ? dp(6) : dp(7),
                mini ? dp(6) : dp(9), mini ? dp(6) : dp(7));

        /* 圆角按当前高度算，第一次量完再补一次 */
        root.setBackground(panel());
        root.post(new Runnable() {
            @Override
            public void run() {
                if (root != null) root.setBackground(panel());
            }
        });

        try {
            SharedPreferences.Editor e = getSharedPreferences(PREF, 0).edit();
            e.putBoolean("expanded", expanded).apply();
        } catch (Exception ignored) {
        }
    }

    private void toggleExpand() {
        expanded = !expanded;
        applyExpand();
        relayout();
        sendCmd(expanded ? "expand" : "collapse");
    }

    private void applyText() {
        if (tvName != null) tvName.setText(sName.length() == 0 ? "—" : sName);
        if (tvArtist != null) tvArtist.setText(sLabel);
        if (tvIcon != null) tvIcon.setText(sIcon.length() == 0 ? "天" : sIcon);
        if (tvPlay != null) tvPlay.setText(sBtn.length() == 0 ? "▶" : sBtn);
        Object tag = root == null ? null : root.getTag();
        if (tag instanceof Object[]) {
            TextView t1 = (TextView) ((Object[]) tag)[1];
            TextView t2 = (TextView) ((Object[]) tag)[2];
            /* 展开态那条细线下面原来放「当前时间 / 总时长」，现在放一句副文案 */
            if (t1 != null) t1.setText(sSub);
            if (t2 != null) t2.setText("");
        }
        /* 通知只在标题真变了时重发：进度更新走这条路时不该每 2 秒闪一次通知栏。 */
        String title = sName + (sLabel.length() > 0 ? "　" + sLabel : "");
        if (!notiName.equals(title)) {
            notiName = title;
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(NOTI_ID, buildNoti(title));
            } catch (Exception ignored) {
            }
        }
    }

    /** 进度。pct 传 -1 表示不动，省得每 200ms 都重排一次。 */
    private void applyProgress(int pct) {
        if (thumb == null || track == null) return;
        if (pct == lastPct) return;
        lastPct = pct;
        int w = track.getWidth();
        if (w <= 0) return;
        ViewGroup.LayoutParams p = thumb.getLayoutParams();
        p.width = (int) (w * clamp(pct, 0, 100) / 100f);
        thumb.setLayoutParams(p);
    }

    /* ---------------- 加 / 移除 / 重排 ---------------- */

    private void addPanel() {
        try {
            lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    (Build.VERSION.SDK_INT >= 26)
                            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                            : WindowManager.LayoutParams.TYPE_PHONE,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START;
            if (isTop()) {
                lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
                lp.x = 0;
                lp.y = statusBarH() + dp(6);
            } else {
                restorePos();
            }
            wm.addView(root, lp);
            added = true;
        } catch (Exception e) {
            added = false;
        }
    }

    private void relayout() {
        if (!added || root == null || lp == null) return;
        /* 切换形态时重设一次定位：贴顶要居中 + 贴状态栏下沿，浮动要回到上次存的坐标 */
        if (isTop()) {
            lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            lp.x = 0;
            lp.y = statusBarH() + dp(6);
        } else {
            lp.gravity = Gravity.TOP | Gravity.START;
            restorePos();
        }
        try {
            wm.updateViewLayout(root, lp);
        } catch (Exception ignored) {
        }
        /* 宽度刚变过，进度条要按新宽度重画。置 -1 让下一次 applyProgress 不走进「没变就跳过」。 */
        lastPct = -1;
    }

    private void removePanel() {
        if (!added || root == null) return;
        try {
            wm.removeView(root);
        } catch (Exception ignored) {
        }
        added = false;
        root = null;
        tvName = null;
        tvArtist = null;
        tvPlay = null;
        ctrl = null;
        track = null;
        thumb = null;
    }

    /* ---------------- 位置 ---------------- */

    private void restorePos() {
        int sw = getResources().getDisplayMetrics().widthPixels;
        int sh = getResources().getDisplayMetrics().heightPixels;
        float defX = dp(14);
        float defY = sh * 0.32f;
        try {
            SharedPreferences sp = getSharedPreferences(PREF, 0);
            lp.x = sp.getInt("x", (int) defX);
            lp.y = sp.getInt("y", (int) defY);
            int savedW = sp.getInt("sw", 0);
            /* 换了横竖屏 / 换了分辨率，旧坐标会跑到屏幕外，按比例挪回来 */
            if (savedW > 0 && savedW != sw) {
                lp.x = (int) (lp.x * 1f * sw / savedW);
                lp.y = (int) (lp.y * 1f * sw / savedW);
            }
            sp.edit().putInt("sw", sw).apply();
        } catch (Exception e) {
            lp.x = (int) defX;
            lp.y = (int) defY;
        }
        clampPos();
    }

    private void savePos() {
        if (lp == null) return;
        try {
            getSharedPreferences(PREF, 0).edit().putInt("x", lp.x).putInt("y", lp.y).apply();
        } catch (Exception ignored) {
        }
    }

    private void clampPos() {
        if (lp == null) return;
        int sw = getResources().getDisplayMetrics().widthPixels;
        int sh = getResources().getDisplayMetrics().heightPixels;
        int w = root == null ? dp(180) : Math.max(root.getWidth(), dp(160));
        int h = root == null ? dp(44) : Math.max(root.getHeight(), dp(40));
        /* 至少留一半在屏内，不然用户就再也抓不到它了 */
        if (lp.x < -w / 2) lp.x = -w / 2;
        if (lp.x > sw - w / 2) lp.x = sw - w / 2;
        if (lp.y < 0) lp.y = 0;
        if (lp.y > sh - h) lp.y = sh - h;
    }

    private void snapToEdge() {
        int sw = getResources().getDisplayMetrics().widthPixels;
        int w = root == null ? dp(180) : root.getWidth();
        int gap = dp(10);
        if (lp.x + w / 2f < sw / 2f) lp.x = gap;
        else lp.x = sw - w - gap;
        clampPos();
        try {
            wm.updateViewLayout(root, lp);
        } catch (Exception ignored) {
        }
    }

    /* ---------------- 回传网页 ---------------- */

    private void sendCmd(String cmd) {
        try {
            Intent i = new Intent(ACTION_CMD);
            i.setPackage(getPackageName());
            i.putExtra("cmd", cmd);
            i.putExtra("expanded", expanded);
            sendBroadcast(i);
        } catch (Exception ignored) {
        }
    }

    private void sendStatus(String status) {
        try {
            Intent i = new Intent(ACTION_CMD);
            i.setPackage(getPackageName());
            i.putExtra("cmd", "status");
            i.putExtra("status", status);
            sendBroadcast(i);
        } catch (Exception ignored) {
        }
    }

    /** 网页那边推进度用。和 ACTION_UPDATE 分开，避免每 500ms 都重发一遍文字。 */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        /* 用户从最近任务里划掉 App：浮层留着没意义。
           计时状态已经落盘了，重开应用会接着走。 */
        removePanel();
        stopForegroundCompat();
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        RUNNING = false;
        removePanel();
        super.onDestroy();
    }
}
