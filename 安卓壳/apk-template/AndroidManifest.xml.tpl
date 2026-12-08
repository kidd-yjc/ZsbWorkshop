<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="@PACKAGE@"
    android:versionCode="@VERSION_CODE@"
    android:versionName="@VERSION_NAME@">
    <uses-sdk android:minSdkVersion="@MIN_SDK@" android:targetSdkVersion="@TARGET_SDK@"/>

    <!-- 网页本身 -->
    <uses-permission android:name="android.permission.INTERNET"/>
    <!-- 关掉也能准点响：通知 + 精确闹钟 + 开机重建 -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>
    <uses-permission android:name="android.permission.USE_EXACT_ALARM"/>
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>
    <uses-permission android:name="android.permission.WAKE_LOCK"/>

    <!-- 系统浮条（v3.7.0 起）。三件必须一起上：
         1) SYSTEM_ALERT_WINDOW —— 画在别的 App 上面，用户要在系统设置里手动开
         2) FOREGROUND_SERVICE + FOREGROUND_SERVICE_SPECIAL_USE —— 不退后台。
            v3.10 起类型从 mediaPlayback 换成 specialUse：这里跑的是计时器不是播放器，
            再报 mediaPlayback 会被判谎报，部分 ROM 直接杀进程。
         3) StudyFloatService —— 类必须真在 dex 里，否则 startService 直接崩
         ⚠ 这三条和 StudyFloatService.java 是绑定的，删任何一条都要同步删代码。 -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW"/>
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE"/>

    <application
        android:label="@LABEL@"
        android:icon="@mipmap/ic_launcher"
        android:usesCleartextTraffic="true"
        android:hardwareAccelerated="true"
        android:allowBackup="true">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>

        <!-- 到点弹通知；内部类用 $ 写法注册 -->
        <receiver
            android:name=".MainActivity$RemindReceiver"
            android:exported="false"/>

        <!-- 手机重启后把闹钟重建 -->
        <receiver
            android:name=".MainActivity$BootReceiver"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.QUICKBOOT_POWERON"/>
            </intent-filter>
        </receiver>

        <!-- 学习浮条。exported=false：只有本应用能起它，广播也只在包内走。
             specialUse 必须配一条 subtype 说明，否则 Android 14 会拒。 -->
        <service
            android:name=".StudyFloatService"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="study countdown and pomodoro timer overlay"/>
        </service>

        <!-- 小岸主动发消息。到点弹通知，然后自己排下一条 -->
        <receiver
            android:name=".PetMsgReceiver"
            android:exported="false"/>
    </application>
</manifest>
