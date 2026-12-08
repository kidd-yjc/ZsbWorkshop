"""升本工坊 APK 构建模块。

不依赖 Gradle / Android Studio：直接用 SDK 里的 aapt2 + d8 + zipalign + apksigner
把「站点静态文件 + 一个 WebView 外壳」打成签名 APK。

调用方只需要 `build_apk(site, opts)`，返回 dict（ok / path / size / 日志行）。
所有中间产物落在 控制台/_build/apk/ 下，可随时删掉重来。
"""

from __future__ import annotations

import base64
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TEMPLATE = HERE / "apk-template"
KEYS = HERE / "keys"
WORK = HERE / "_build"

# ---- 工具位置（可被 console_config.json 的 android 段覆盖）-------------------
DEFAULT_JDK = Path(r"C:\Users\ASUS\Documents\AndroidTools\jdk17")
DEFAULT_SDK = Path(r"C:\Users\ASUS\Documents\AndroidSDK")

SKIP_DIRS = {"_tools", "_audit", "node_modules", ".git", ".dsh-ops"}


# ---------------------------------------------------------------- 工具探测
def _exists_exe(p: Path) -> bool:
    return p.exists() and p.is_file()


def find_toolchain(jdk: str | None = None, sdk: str | None = None,
                   build_tools: str | None = None) -> dict:
    """找到 JDK / SDK / build-tools，返回各可执行文件路径与缺失项。"""
    jdk_p = Path(jdk) if jdk else DEFAULT_JDK
    sdk_p = Path(sdk) if sdk else DEFAULT_SDK

    javac = jdk_p / "bin" / "javac.exe"
    keytool = jdk_p / "bin" / "keytool.exe"
    java = jdk_p / "bin" / "java.exe"

    if not _exists_exe(javac):
        found = shutil.which("javac")
        if found:
            javac = Path(found)
            jdk_p = javac.parent.parent
            keytool = jdk_p / "bin" / "keytool.exe"
            java = jdk_p / "bin" / "java.exe"

    bt_root = sdk_p / "build-tools"
    bt = None
    if build_tools:
        cand = bt_root / build_tools
        if cand.exists():
            bt = cand
    if bt is None and bt_root.exists():
        vers = []
        for d in bt_root.iterdir():
            if d.is_dir() and re.fullmatch(r"[\d.]+", d.name):
                vers.append(([int(x) for x in d.name.split(".")], d))
        vers.sort(reverse=True)
        if vers:
            bt = vers[0][1]

    plat_root = sdk_p / "platforms"
    android_jar = None
    if plat_root.exists():
        cands = []
        for d in plat_root.iterdir():
            m = re.fullmatch(r"android-(\d+)", d.name)
            if m and (d / "android.jar").exists():
                cands.append((int(m.group(1)), d / "android.jar"))
        cands.sort(reverse=True)
        if cands:
            android_jar = cands[0][1]

    adb = sdk_p / "platform-tools" / "adb.exe"

    tools = {
        "jdk": str(jdk_p),
        "sdk": str(sdk_p),
        "javac": javac if _exists_exe(javac) else None,
        "keytool": keytool if _exists_exe(keytool) else None,
        "java": java if _exists_exe(java) else None,
        "build_tools": str(bt) if bt else "",
        "aapt2": (bt / "aapt2.exe") if bt and _exists_exe(bt / "aapt2.exe") else None,
        "d8": (bt / "d8.bat") if bt and _exists_exe(bt / "d8.bat") else None,
        "zipalign": (bt / "zipalign.exe") if bt and _exists_exe(bt / "zipalign.exe") else None,
        "apksigner": (bt / "apksigner.bat") if bt and _exists_exe(bt / "apksigner.bat") else None,
        "android_jar": android_jar,
        "adb": adb if _exists_exe(adb) else None,
    }
    missing = [k for k in ("javac", "aapt2", "d8", "zipalign", "apksigner", "android_jar", "keytool")
               if not tools.get(k)]
    tools["missing"] = missing
    tools["ready"] = not missing
    return tools


def toolchain_state(jdk: str | None = None, sdk: str | None = None) -> dict:
    t = find_toolchain(jdk, sdk)
    return {
        "ok": True,
        "ready": t["ready"],
        "missing": t["missing"],
        "jdk": t["jdk"],
        "sdk": t["sdk"],
        "build_tools": t["build_tools"],
        "android_jar": str(t["android_jar"] or ""),
        "adb": str(t["adb"] or ""),
        "has_adb": bool(t["adb"]),
    }


# ---------------------------------------------------------------- 小工具
def _run(cmd, cwd: Path, env: dict, timeout=300) -> tuple:
    r = subprocess.run([str(c) for c in cmd], cwd=str(cwd), env=env,
                       capture_output=True, timeout=timeout)
    out = (r.stdout or b"").decode("utf-8", "replace")
    err = (r.stderr or b"").decode("utf-8", "replace")
    return r.returncode, out, err


def _env_for(tools: dict) -> dict:
    env = os.environ.copy()
    env["JAVA_HOME"] = tools["jdk"]
    env["PATH"] = tools["jdk"] + os.pathsep + env.get("PATH", "")
    env["PYTHONIOENCODING"] = "utf-8"
    return env


def _app_version(site: Path) -> str:
    """优先读 index.html 的 app-version —— 那才是唯一真源。

    以前只看目录名（升本工坊-v3.5.0 → 3.5.0），结果 v3.6.0 的代码装进
    目录里没改名，APK 就打成了 30500，用户装上去还是旧版号、更新检查也不认。
    """
    idx = site / "index.html"
    if idx.exists():
        try:
            txt = idx.read_text(encoding="utf-8", errors="ignore")
            m = re.search(r'name="app-version"\s+content="([\d.]+)"', txt)
            if m:
                return m.group(1)
        except Exception:
            pass
    m = re.match(r"升本工坊-v([\d.]+)", site.name)
    return m.group(1) if m else "0.0.0"


def _version_code(ver: str) -> int:
    """2.3.0 → 23000；2.10.1 → 21001（三位一进位，够用到 99）。"""
    parts = [int(x) for x in re.findall(r"\d+", ver)[:3]]
    while len(parts) < 3:
        parts.append(0)
    return parts[0] * 10000 + min(parts[1], 99) * 100 + min(parts[2], 99)


def _brand(site: Path) -> dict:
    """从 manifest.json 取应用名，从 index.html 取主题色。"""
    name, short, color = "升本工坊", "升本工坊", "#f5f1e7"
    mf = site / "manifest.json"
    if mf.exists():
        try:
            d = json.loads(mf.read_text("utf-8"))
            name = (d.get("name") or name).strip()
            short = (d.get("short_name") or short).strip()
            color = (d.get("theme_color") or color).strip()
        except Exception:
            pass
    # 桌面图标下面的名字用短的，太长会被系统截断
    label = short if (short and len(short) <= 10) else name[:10]
    return {"name": name, "short": short, "label": label, "color": color}


# ---------------------------------------------------------------- 证书
def keystore_info(profile: str = "zsb") -> dict:
    ks = KEYS / f"{profile}.jks"
    if not ks.exists():
        return {"ok": True, "exists": False, "profile": profile, "path": str(ks)}
    meta = KEYS / f"{profile}.json"
    d = {}
    if meta.exists():
        try:
            d = json.loads(meta.read_text("utf-8"))
        except Exception:
            d = {}
    return {"ok": True, "exists": True, "profile": profile, "path": str(ks),
            "alias": d.get("alias", profile), "created": d.get("created", ""),
            "fingerprint": d.get("fingerprint", ""),
            "store_pass": d.get("store_pass", ""), "key_pass": d.get("key_pass", ""),
            "dname": d.get("dname", "")}


def ensure_keystore(profile: str = "zsb", dname: str = "", tools: dict | None = None) -> dict:
    """没有证书就生成一份，口令随机并记在同目录的 json 里（只在本机）。"""
    KEYS.mkdir(parents=True, exist_ok=True)
    info = keystore_info(profile)
    if info.get("exists"):
        return info
    t = tools or find_toolchain()
    if not t.get("keytool"):
        return {"ok": False, "msg": "找不到 keytool，无法生成签名证书"}

    pw = base64.urlsafe_b64encode(os.urandom(12)).decode("ascii").rstrip("=")
    dname = dname or "CN=Zsb Workshop, OU=App, O=Zsb, L=Chengdu, ST=Sichuan, C=CN"
    ks = KEYS / f"{profile}.jks"
    cmd = [t["keytool"], "-genkeypair", "-v", "-keystore", str(ks),
           "-storepass", pw, "-keypass", pw, "-alias", profile,
           "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
           "-dname", dname]
    rc, out, err = _run(cmd, HERE, _env_for(t), timeout=120)
    if rc != 0 or not ks.exists():
        return {"ok": False, "msg": "生成证书失败：" + ((err or out).strip().splitlines() or ["?"])[-1]}

    # 取指纹
    fp = ""
    rc2, out2, err2 = _run([t["keytool"], "-list", "-v", "-keystore", str(ks),
                            "-storepass", pw, "-alias", profile], HERE, _env_for(t), timeout=60)
    m = re.search(r"SHA256:\s*([0-9A-F:]{40,})", out2 + err2)
    if m:
        fp = m.group(1).replace(":", "").upper()

    meta = {"alias": profile, "store_pass": pw, "key_pass": pw, "dname": dname,
            "created": dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "fingerprint": fp}
    (KEYS / f"{profile}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), "utf-8")
    return {"ok": True, "exists": True, "profile": profile, "path": str(ks), "alias": profile,
            "created": meta["created"], "fingerprint": fp,
            "store_pass": pw, "key_pass": pw, "dname": dname}


# ---------------------------------------------------------------- 资源
def _make_res(site: Path, dst: Path) -> int:
    """从站点的 icon-512.png 生成四档 mipmap。没有 Pillow 就退回复制一张。"""
    src = None
    for cand in ("assets/icon-512.png", "assets/icon-192.png", "assets/icon.png"):
        p = site / cand
        if p.exists():
            src = p
            break
    if src is None:
        return 0
    sizes = {"mipmap-hdpi": 72, "mipmap-xhdpi": 96, "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192}
    try:
        from PIL import Image
    except Exception:
        for d, s in sizes.items():
            out = dst / "res" / d
            out.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, out / "ic_launcher.png")
        return len(sizes)
    img = Image.open(src).convert("RGBA")
    n = 0
    for d, s in sizes.items():
        out = dst / "res" / d
        out.mkdir(parents=True, exist_ok=True)
        img.resize((s, s), Image.LANCZOS).save(out / "ic_launcher.png")
        n += 1
    return n


def _write_manifest(dst: Path, brand: dict, ver: str, package: str,
                    min_sdk: int, target_sdk: int) -> Path:
    tpl = TEMPLATE / "AndroidManifest.xml.tpl"
    s = tpl.read_text("utf-8")
    s = (s.replace("@PACKAGE@", package)
          .replace("@VERSION_NAME@", ver)
          .replace("@VERSION_CODE@", str(_version_code(ver)))
          .replace("@LABEL@", brand.get("label") or brand["name"])
          .replace("@MIN_SDK@", str(min_sdk))
          .replace("@TARGET_SDK@", str(target_sdk)))
    out = dst / "AndroidManifest.xml"
    out.write_text(s, "utf-8")
    return out


def _pack_assets(site: Path, target_zip: Path, base_apk: Path, dex: Path) -> int:
    """把站点文件塞进 assets/，再把 classes.dex 放进根。"""
    tmp = target_zip.with_suffix(".tmp")
    n = 0
    with zipfile.ZipFile(base_apk) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for i in zin.infolist():
            zout.writestr(i, zin.read(i.filename))
        for root, dirs, files in os.walk(site):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for f in files:
                p = Path(root) / f
                rel = str(p.relative_to(site)).replace("\\", "/")
                if rel.split("/")[0] in SKIP_DIRS:
                    continue
                if rel.startswith("api/"):          # 手机里没有 PHP 运行时
                    continue
                if p.suffix.lower() == ".bak":
                    continue
                if p.suffix.lower() in (".apk", ".zip"):
                    continue                        # 版本目录里的成品副本，别塞进 assets 撑大包体
                zout.write(p, "assets/" + rel)
                n += 1
        zout.write(dex, "classes.dex")
    tmp.replace(target_zip)
    return n


# ---------------------------------------------------------------- 主流程
def build_apk(site: Path, opts: dict | None = None, log=lambda m: None) -> dict:
    """构建签名 APK。opts: package / min_sdk / target_sdk / profile / jdk / sdk / out_dir。"""
    o = dict(opts or {})
    t = find_toolchain(o.get("jdk"), o.get("sdk"))
    if not t["ready"]:
        return {"ok": False, "msg": "工具链不全，缺：" + "、".join(t["missing"]),
                "tools": toolchain_state(o.get("jdk"), o.get("sdk")), "lines": []}

    brand = _brand(site)
    ver = _app_version(site)
    pkg = (o.get("package") or "cn.zsb.workshop").strip()
    min_sdk = int(o.get("min_sdk") or 23)
    target_sdk = int(o.get("target_sdk") or 34)
    profile = (o.get("profile") or "zsb").strip()

    dst = WORK / "apk"
    if dst.exists():
        shutil.rmtree(dst, ignore_errors=True)
    for sub in ("src", "res", "gen", "classes", "dex", "out"):
        (dst / sub).mkdir(parents=True, exist_ok=True)

    env = _env_for(t)
    lines = []

    def L(m):
        lines.append(m)
        log(m)

    L(f"站点：{site.name}（v{ver}）")
    L(f"JDK：{t['jdk']}")
    L(f"build-tools：{t['build_tools']}")
    L(f"android.jar：{t['android_jar']}")

    # 1) 源码 + 资源
    #    拷整个 src 目录。v3.7 起多了 MusicFloatService（系统悬浮窗），
    #    以前只拷 MainActivity.java，新类会被静默漏掉，javac 也不会报错。
    for f in sorted((TEMPLATE / "src").glob("*.java")):
        shutil.copy2(f, dst / "src" / f.name)
    n_res = _make_res(site, dst)
    L(f"图标：生成 {n_res} 档 mipmap")
    man = _write_manifest(dst, brand, ver, pkg, min_sdk, target_sdk)
    L(f"清单：{pkg} / {ver} / versionCode {_version_code(ver)} / minSdk {min_sdk}")

    # 2) javac
    cls = dst / "classes"
    java_srcs = sorted("src/" + p.name for p in (dst / "src").glob("*.java"))
    rc, out, err = _run([t["javac"], "-encoding", "UTF-8", "-source", "8", "-target", "8",
                         "-bootclasspath", t["android_jar"], "-d", "classes"] + java_srcs,
                        dst, env, timeout=180)
    if rc != 0:
        L("javac 失败：" + (err or out).strip()[:800])
        return {"ok": False, "msg": "Java 编译失败", "lines": lines}
    L("javac：%d 个类编译完成（%s）"
      % (len(java_srcs), "、".join(Path(x).stem for x in java_srcs)))

    # 3) aapt2 compile + link
    #    注意：aapt2 / d8 处理不了含中文的绝对路径，所有参数必须改成相对路径 + cwd。
    gen = dst / "gen"
    rc, out, err = _run([t["aapt2"], "compile", "-o", "gen", "--dir", "res"], dst, env, timeout=180)
    if rc != 0:
        L("aapt2 compile 失败：" + (err or out).strip()[:800])
        return {"ok": False, "msg": "资源编译失败", "lines": lines}
    base = dst / "out" / "base.apk"
    flats = [p.name for p in sorted(gen.iterdir()) if p.suffix == ".flat"]
    rc, out, err = _run([t["aapt2"], "link", "-o", "out/base.apk", "-I", t["android_jar"],
                         "--manifest", "AndroidManifest.xml", "--min-sdk-version", str(min_sdk),
                         "--target-sdk-version", str(target_sdk),
                         "--version-code", str(_version_code(ver)),
                         "--version-name", ver] + ["gen/" + f for f in flats], dst, env, timeout=180)
    if rc != 0:
        L("aapt2 link 失败：" + (err or out).strip()[:800])
        return {"ok": False, "msg": "资源链接失败", "lines": lines}
    L("aapt2：资源与清单已打进 base.apk")

    # 4) d8
    dexd = dst / "dex"
    classes = ["classes/" + str(p.relative_to(cls)).replace("\\", "/") for p in cls.rglob("*.class")]
    rc, out, err = _run([t["d8"], "--lib", t["android_jar"], "--min-api", str(min_sdk),
                         "--output", "dex"] + classes, dst, env, timeout=240)
    dex = dexd / "classes.dex"
    if rc != 0 or not dex.exists():
        L("d8 失败：" + ((err or out).strip()[:800] or "没产出 classes.dex"))
        return {"ok": False, "msg": "dex 生成失败", "lines": lines}
    L(f"d8：classes.dex {dex.stat().st_size} 字节")

    # 5) 塞资产
    unaligned = dst / "out" / "unsigned.apk"
    n_assets = _pack_assets(site, unaligned, base, dex)
    L(f"资产：站点 {n_assets} 个文件进 assets/")

    # 6) zipalign
    aligned = dst / "out" / "aligned.apk"
    rc, out, err = _run([t["zipalign"], "-f", "-p", "4", "out/unsigned.apk", "out/aligned.apk"],
                        dst, env, timeout=180)
    if rc != 0:
        L("zipalign 失败：" + (err or out).strip()[:500])
        return {"ok": False, "msg": "对齐失败", "lines": lines}
    L("zipalign：4 字节对齐完成")

    # 7) 签名（先写到构建目录的相对路径里，最后再用 Python 挪到 _backup）
    kinfo = ensure_keystore(profile, tools=t)
    if not kinfo.get("ok"):
        L("证书：" + kinfo.get("msg", "不可用"))
        return {"ok": False, "msg": kinfo.get("msg", "证书不可用"), "lines": lines}
    L(f"证书：{kinfo['profile']}（{kinfo.get('created', '已有')}）")

    signed = dst / "out" / "signed.apk"
    rc, out, err = _run([t["apksigner"], "sign",
                         "--ks", os.path.relpath(kinfo["path"], dst), "--ks-key-alias", kinfo["alias"],
                         "--ks-pass", "pass:" + kinfo["store_pass"],
                         "--key-pass", "pass:" + kinfo["key_pass"],
                         "--v1-signing-enabled", "true", "--v2-signing-enabled", "true",
                         "--out", "out/signed.apk", "out/aligned.apk"], dst, env, timeout=240)
    if rc != 0 or not signed.exists():
        L("apksigner 失败：" + ((err or out).strip()[:800] or "没产出 apk"))
        return {"ok": False, "msg": "签名失败", "lines": lines}

    # 8) 自校验
    rc, out, err = _run([t["apksigner"], "verify", "--print-certs", "out/signed.apk"],
                        dst, env, timeout=180)
    ok_sign = rc == 0
    if not ok_sign:
        L("apksigner verify 没通过：" + (err or out).strip()[:400])
        return {"ok": False, "msg": "签名校验没通过", "lines": lines}
    fp = ""
    m = re.search(r"certificate SHA-256 digest:\s*([0-9A-Fa-f:]{40,})", out + err)
    if m:
        fp = m.group(1).replace(":", "").upper()
    L(f"校验：签名有效，指纹 {fp[:16]}…")

    out_dir = Path(o.get("out_dir")) if o.get("out_dir") else (ROOT / "_backup")
    out_dir.mkdir(parents=True, exist_ok=True)
    apk = out_dir / f"升本工坊-v{ver}.apk"
    if apk.exists():
        apk.unlink()
    shutil.move(str(signed), str(apk))
    # 版本目录里也放一份：打开 升本工坊-vX.Y.Z/ 就能直接拿到这一版的 apk
    try:
        if site.exists() and site.resolve() != apk.parent.resolve():
            shutil.copy2(apk, site / apk.name)
    except OSError:
        pass

    size = apk.stat().st_size
    L(f"完成：{apk.name}（{size / 1024 / 1024:.2f} MB）")
    return {"ok": True, "path": str(apk), "name": apk.name, "bytes": size,
            "package": pkg, "version": ver, "version_code": _version_code(ver),
            "fingerprint": fp, "assets": n_assets, "lines": lines}


def push_apk(apk: Path, serial: str = "") -> dict:
    """adb install -r。"""
    t = find_toolchain()
    if not t.get("adb"):
        return {"ok": False, "msg": "找不到 adb"}
    cmd = [t["adb"]]
    if serial:
        cmd += ["-s", serial]
    cmd += ["install", "-r", str(apk)]
    rc, out, err = _run(cmd, HERE, os.environ.copy(), timeout=300)
    txt = (out + err).strip()
    return {"ok": rc == 0 and "Success" in txt, "msg": txt[-600:] or "无输出",
            "done": "Success" in txt or "Failure" in txt}


def adb_devices() -> dict:
    t = find_toolchain()
    if not t.get("adb"):
        return {"ok": False, "msg": "找不到 adb", "items": []}
    rc, out, err = _run([t["adb"], "devices", "-l"], HERE, os.environ.copy(), timeout=30)
    items = []
    for line in out.splitlines()[1:]:
        line = line.strip()
        if not line or "\t" not in line:
            continue
        serial, state = line.split("\t", 1)
        items.append({"serial": serial, "state": state.strip()})
    return {"ok": True, "items": items, "raw": (out + err).strip()[:1200]}# ---------------------------------------------------------------- APK 查看器
_TEXT_EXT = {".js", ".json", ".xml", ".html", ".css", ".txt", ".md", ".svg", ".properties"}


def _apk_path(name: str) -> Path | None:
    p = ROOT / "_backup" / name
    if not re.fullmatch(r"[\w\u4e00-\u9fa5.\-]+\.apk", name or ""):
        return None
    return p if p.exists() else None


def apk_inspect(name: str) -> dict:
    """列出一个已构建 APK 里有什么。"""
    p = _apk_path(name)
    if p is None:
        return {"ok": False, "msg": "找不到这个 APK"}
    files = []
    try:
        with zipfile.ZipFile(p) as z:
            for i in z.infolist():
                files.append({"path": i.filename, "bytes": i.file_size,
                              "packed": i.compress_size})
    except Exception as e:
        return {"ok": False, "msg": "打不开：" + str(e)}
    files.sort(key=lambda f: f["path"])
    return {"ok": True, "name": p.name, "bytes": p.stat().st_size,
            "count": len(files), "files": files}


def apk_read(name: str, rel: str) -> dict:
    """读 APK 里一个文本文件（只给 assets/ 下的白名单后缀）。"""
    p = _apk_path(name)
    if p is None:
        return {"ok": False, "msg": "找不到这个 APK"}
    rel = (rel or "").replace("\\", "/").lstrip("/")
    if not rel.startswith("assets/"):
        return {"ok": False, "msg": "只能看 assets/ 下的文件（清单和 dex 是编译过的，看不了）"}
    if Path(rel).suffix.lower() not in _TEXT_EXT:
        return {"ok": False, "msg": "这个后缀不是文本，不在查看范围"}
    try:
        with zipfile.ZipFile(p) as z:
            data = z.read(rel)
    except KeyError:
        return {"ok": False, "msg": "包里没有这个文件：" + rel}
    except Exception as e:
        return {"ok": False, "msg": "读失败：" + str(e)}
    if len(data) > 2 * 1024 * 1024:
        return {"ok": False, "msg": "文件超过 2MB，不在面板里看"}
    return {"ok": True, "path": rel, "content": data.decode("utf-8", "replace")}


def adb_logcat(serial: str = "", n: int = 200) -> dict:
    """抓一段 logcat（主要用来看 WebView 的报错）。"""
    t = find_toolchain()
    if not t.get("adb"):
        return {"ok": False, "msg": "找不到 adb", "text": ""}

    devs = adb_devices()
    if not devs.get("ok"):
        return {"ok": False, "msg": devs.get("msg") or "adb 连不上", "text": ""}
    if not devs.get("items"):
        return {"ok": False, "msg": "没有检测到手机。先插 USB 并打开「USB 调试」。", "text": ""}
    if not serial:
        serial = devs["items"][0].get("serial") or ""

    cmd = [t["adb"]]
    if serial:
        cmd += ["-s", serial]
    cmd += ["logcat", "-d", "-v", "time", "-t", str(max(20, min(int(n), 2000)))]
    try:
        rc, out, err = _run(cmd, HERE, os.environ.copy(), timeout=25)
    except Exception as e:
        return {"ok": False, "msg": "adb 没响应：" + str(e)[:120], "text": ""}
    txt = (out or err).strip()
    return {"ok": rc == 0, "msg": "" if rc == 0 else txt[:300], "text": txt[-60000:]}


# ---------------------------------------------------------------- 改包 / 重签 / 对比
EDIT_DIR = WORK / "apk_edit"
EDITABLE_PREFIX = ("assets/",)


def _edit_root(name: str) -> Path:
    return EDIT_DIR / re.sub(r"[^\w\u4e00-\u9fa5.\-]", "_", name)


def apk_unpack(name: str) -> dict:
    """把 APK 解到 _build/apk_edit/ 下，供改 assets 里的文件。"""
    p = _apk_path(name)
    if p is None:
        return {"ok": False, "msg": "找不到这个 APK"}
    dst = _edit_root(name)
    if dst.exists():
        shutil.rmtree(dst, ignore_errors=True)
    dst.mkdir(parents=True, exist_ok=True)
    try:
        with zipfile.ZipFile(p) as z:
            z.extractall(dst)
    except Exception as e:
        return {"ok": False, "msg": "解不开：" + str(e)}
    files = []
    for f in sorted(dst.rglob("*")):
        if f.is_file():
            rel = f.relative_to(dst).as_posix()
            files.append({"path": rel, "bytes": f.stat().st_size,
                          "editable": rel.startswith(EDITABLE_PREFIX)
                                      and f.suffix.lower() in _TEXT_EXT})
    return {"ok": True, "dir": str(dst), "name": name, "files": files, "count": len(files)}


def apk_save_file(name: str, rel: str, content: str) -> dict:
    """改一个已解开的包里的文本文件（只允许 assets/）。"""
    p = _apk_path(name)
    if p is None:
        return {"ok": False, "msg": "找不到这个 APK"}
    dst = _edit_root(name)
    if not dst.exists():
        r = apk_unpack(name)
        if not r.get("ok"):
            return r
    rel = (rel or "").replace("\\", "/").lstrip("/")
    if not rel.startswith(EDITABLE_PREFIX):
        return {"ok": False, "msg": "只能改 assets/ 下的文件"}
    if Path(rel).suffix.lower() not in _TEXT_EXT:
        return {"ok": False, "msg": "这个后缀不是文本，改不了"}
    tgt = (dst / rel).resolve()
    if not str(tgt).startswith(str(dst.resolve())):
        return {"ok": False, "msg": "路径越界"}
    tgt.parent.mkdir(parents=True, exist_ok=True)
    tgt.write_text(content, "utf-8", newline="")
    return {"ok": True, "path": rel, "bytes": tgt.stat().st_size}


def apk_repack(name: str, profile: str = "zsb") -> dict:
    """把改过的目录重新打回 APK（已对齐、已签名，能直接装）。"""
    p = _apk_path(name)
    if p is None:
        return {"ok": False, "msg": "找不到这个 APK"}
    dst = _edit_root(name)
    if not dst.exists():
        return {"ok": False, "msg": "先点「解开」再改"}
    t = find_toolchain()
    if not t["ready"]:
        return {"ok": False, "msg": "工具链不全，缺：" + "、".join(t["missing"])}
    env = _env_for(t)
    stage = WORK / "apk_repack"
    if stage.exists():
        shutil.rmtree(stage, ignore_errors=True)
    stage.mkdir(parents=True, exist_ok=True)

    raw = stage / "unsigned.apk"
    with zipfile.ZipFile(raw, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(dst.rglob("*")):
            if f.is_file():
                rel = f.relative_to(dst).as_posix()
                zi = zipfile.ZipInfo(rel, date_time=time.localtime(f.stat().st_mtime)[:6])
                zi.compress_type = zipfile.ZIP_DEFLATED
                zi.external_attr = 0o644 << 16
                z.writestr(zi, f.read_bytes())

    kinfo = ensure_keystore(profile or "zsb", tools=t)
    if not kinfo.get("ok"):
        return {"ok": False, "msg": kinfo.get("msg", "证书不可用")}

    rc, out, err = _run([t["zipalign"], "-f", "-p", "4", "unsigned.apk", "aligned.apk"],
                        stage, env, timeout=180)
    if rc != 0:
        return {"ok": False, "msg": "zipalign 失败：" + (err or out).strip()[:300]}
    rc, out, err = _run([t["apksigner"], "sign",
                         "--ks", os.path.relpath(kinfo["path"], stage),
                         "--ks-key-alias", kinfo["alias"],
                         "--ks-pass", "pass:" + kinfo["store_pass"],
                         "--key-pass", "pass:" + kinfo["key_pass"],
                         "--v1-signing-enabled", "true", "--v2-signing-enabled", "true",
                         "--out", "signed.apk", "aligned.apk"], stage, env, timeout=240)
    if rc != 0:
        return {"ok": False, "msg": "apksigner 失败：" + (err or out).strip()[:400]}
    rc, out, err = _run([t["apksigner"], "verify", "--print-certs", "signed.apk"],
                        stage, env, timeout=180)
    if rc != 0:
        return {"ok": False, "msg": "签名校验没过：" + (err or out).strip()[:300]}

    outname = p.stem + "-改.apk"
    final = ROOT / "_backup" / outname
    shutil.move(str(stage / "signed.apk"), str(final))
    return {"ok": True, "name": final.name, "bytes": final.stat().st_size,
            "msg": "已重打包并签名：" + final.name}


def apk_compare(a: str, b: str) -> dict:
    """对比两个 APK 里文件的差异。"""
    pa, pb = _apk_path(a), _apk_path(b)
    if pa is None or pb is None:
        return {"ok": False, "msg": "要对比的两个包都得在 _backup/ 里"}
    if pa.resolve() == pb.resolve():
        return {"ok": False, "msg": "两次选的是同一个包"}

    def idx(p):
        d = {}
        with zipfile.ZipFile(p) as z:
            for zi in z.infolist():
                if zi.filename.endswith("/"):
                    continue
                d[zi.filename] = (zi.file_size, zi.CRC)
        return d

    A, B = idx(pa), idx(pb)
    added = sorted(n for n in B if n not in A)
    removed = sorted(n for n in A if n not in B)
    changed, same = [], 0
    for n in sorted(A):
        if n not in B:
            continue
        if A[n][1] == B[n][1]:
            same += 1
        else:
            changed.append({"name": n, "size_a": A[n][0], "size_b": B[n][0],
                            "delta": B[n][0] - A[n][0]})
    return {"ok": True,
            "a": {"name": pa.name, "bytes": pa.stat().st_size, "count": len(A)},
            "b": {"name": pb.name, "bytes": pb.stat().st_size, "count": len(B)},
            "added": [{"name": n, "bytes": B[n][0]} for n in added],
            "removed": [{"name": n, "bytes": A[n][0]} for n in removed],
            "changed": changed, "same": same}


def apk_health(name: str) -> dict:
    """给一个包做体检：能不能装、签没签、资产齐不齐。"""
    p = _apk_path(name)
    if p is None:
        return {"ok": False, "msg": "找不到这个 APK"}
    checks = []

    def chk(level, msg):
        checks.append({"level": level, "msg": msg})

    names = []
    try:
        with zipfile.ZipFile(p) as z:
            bad = z.testzip()
            names = [i.filename for i in z.infolist()]
            chk("ok" if bad is None else "bad",
                "压缩包完整" if bad is None else "包内有坏条目：" + bad)
    except Exception as e:
        chk("bad", "打不开这个包：" + str(e))
        return {"ok": False, "name": p.name, "checks": checks}

    chk("ok" if "AndroidManifest.xml" in names else "bad",
        "AndroidManifest.xml " + ("在" if "AndroidManifest.xml" in names else "丢了"))
    chk("ok" if "resources.arsc" in names else "bad",
        "resources.arsc " + ("在" if "resources.arsc" in names else "丢了"))
    chk("ok" if "classes.dex" in names else "bad",
        "classes.dex " + ("在" if "classes.dex" in names else "丢了"))
    chk("ok" if "assets/index.html" in names else "bad",
        "assets/index.html " + ("在" if "assets/index.html" in names else "丢了（装上会是白屏）"))

    fonts = [n for n in names if n.startswith("assets/assets/katex/fonts/") and n.endswith(".woff2")]
    chk("ok" if len(fonts) >= 20 else "warn", f"KaTeX 字体 {len(fonts)} 个（离线公式）")

    has_sign = any(n.startswith("META-INF/") and n.upper().endswith((".RSA", ".DSA", ".EC"))
                   for n in names)
    chk("ok" if has_sign else "warn", "带签名块" if has_sign else "没找到签名块，装不上")

    t = find_toolchain()
    if t.get("apksigner"):
        try:
            rc, out, err = _run([t["apksigner"], "verify", "--print-certs", p.name],
                                p.parent, _env_for(t), timeout=120)
            fp = ""
            m = re.search(r"certificate SHA-256 digest:\s*([0-9A-Fa-f:]{40,})", out + err)
            if m:
                fp = m.group(1).replace(":", "").upper()
            chk("ok" if rc == 0 else "bad",
                "签名校验通过" + (("，指纹 " + fp[:24] + "…") if fp else "") if rc == 0 else "签名校验没过")
        except Exception as e:
            chk("warn", "没跑成 apksigner：" + str(e)[:120])
    else:
        chk("warn", "没找到 apksigner，跳过签名校验")

    bad_n = len([c for c in checks if c["level"] == "bad"])
    return {"ok": bad_n == 0, "name": p.name, "bytes": p.stat().st_size,
            "count": len(names), "checks": checks,
            "msg": "" if bad_n == 0 else f"{bad_n} 项有问题"}
