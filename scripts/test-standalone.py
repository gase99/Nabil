#!/usr/bin/env python3
"""NabzCoin standalone test — proves the installed app needs NOTHING external:
no network, no CDN, no server. All assets local, icons valid, Android bundle in sync.
Usage: python3 scripts/test-standalone.py   (exit 0 = pass)"""
import json, os, re, sys, xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passed = failed = 0
def ok(name, cond, extra=""):
    global passed, failed
    passed, failed = passed + (1 if cond else 0), failed + (0 if cond else 1)
    print(f"{'✅' if cond else '❌'} {name}" + (f" — {extra}" if extra and not cond else ""))

def read(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return f.read()

# 1) Zero external URLs in web code (Android XML namespaces are identifiers, not requests)
web_files = ["index.html", "sw.js", "manifest.webmanifest",
             "assets/css/tokens.css", "assets/css/app.css",
             "assets/js/data.js", "assets/js/charts.js", "assets/js/app.js"]
ext = []
for f in web_files:
    for m in re.finditer(r"https?://[^\s\"'<>]+", read(f)):
        ext.append((f, m.group(0)))
ok("no external URLs in web code", not ext, str(ext[:3]))

# 2) No network APIs in app JS (sw.js is the service worker — fetch is its job, cache-first)
js_all = "".join(read(f) for f in web_files if f.endswith(".js") and f != "sw.js")
ok("no fetch/XHR/WebSocket in app JS", not re.search(r"fetch\(|XMLHttpRequest|WebSocket|EventSource", js_all))

# 3) Every local reference in index.html exists
html = read("index.html")
refs = re.findall(r'(?:src|href)="(?!#)([^"]+)"', html)
missing = [r for r in refs if not r.startswith("data:") and not os.path.exists(os.path.join(ROOT, r))]
ok("all index.html local refs exist", not missing, str(missing))

# 4) All @font-face files exist and are real woff2
fonts = re.findall(r'url\("\.\./fonts/([^"]+)"\)', read("assets/css/tokens.css"))
ok("10 self-hosted font files referenced", len(fonts) == 10, f"found {len(fonts)}")
bad = [f for f in fonts if not os.path.exists(os.path.join(ROOT, "assets/fonts", f))
       or open(os.path.join(ROOT, "assets/fonts", f), "rb").read(4) != b"wOF2"]
ok("all font files exist and are valid woff2", not bad, str(bad))

# 5) Service worker cache list — every entry exists on disk
sw = read("sw.js")
core = re.findall(r'"(\./[^"]+)"', sw.split("CORE = [")[1].split("]")[0])
missing = [c for c in core if not os.path.exists(os.path.join(ROOT, c[2:]))]
ok(f"SW cache list complete ({len(core)} files)", not missing, str(missing))

# 6) Manifest valid + icons exist with declared sizes
man = json.loads(read("manifest.webmanifest"))
ok("manifest parses, standalone, fa/rtl", man["display"] == "standalone" and man["lang"] == "fa" and man["dir"] == "rtl")
try:
    from PIL import Image
    for ic in man["icons"]:
        p = os.path.join(ROOT, ic["src"])
        w, h = Image.open(p).size
        assert f"{w}x{h}" == ic["sizes"], (ic["src"], w, h, ic["sizes"])
    ok("manifest icons exist with exact declared sizes", True)
except ImportError:
    ok("manifest icons exist (PIL missing — size check skipped)", all(os.path.exists(os.path.join(ROOT, i["src"])) for i in man["icons"]))

# 7) Android bundle in sync with web root (APK needs nothing else)
pairs = [("index.html", "index.html"), ("manifest.webmanifest", "manifest.webmanifest"), ("sw.js", "sw.js")]
import filecmp, glob as g
for src, dst in pairs:
    ok(f"android assets in sync: {src}",
       filecmp.cmp(os.path.join(ROOT, src), os.path.join(ROOT, "android/app/src/main/assets/www", dst), shallow=False))
for src in g.glob(os.path.join(ROOT, "assets/**/*"), recursive=True):
    if os.path.isfile(src):
        rel = os.path.relpath(src, ROOT)
        dst = os.path.join(ROOT, "android/app/src/main/assets/www", rel)
        if not (os.path.exists(dst) and filecmp.cmp(src, dst, shallow=False)):
            ok(f"android assets in sync: {rel}", False); break
else:
    ok("android assets in sync: all assets/**", True)

# 8) Android project sanity
ET.parse(os.path.join(ROOT, "android/app/src/main/AndroidManifest.xml"))
ok("AndroidManifest.xml parses", True)
kt = read("android/app/src/main/java/com/nabzcoin/app/MainActivity.kt")
ok("MainActivity loads bundled index.html", "android_asset/www/index.html" in kt)
ok("AndroidManifest declares INTERNET (fonts/CDN fallback only)", "INTERNET" in read("android/app/src/main/AndroidManifest.xml"))
ok("CI workflow builds APK", "assembleDebug" in read(".github/workflows/android.yml"))

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
