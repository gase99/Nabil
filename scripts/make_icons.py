#!/usr/bin/env python3
"""Generate NabzCoin app icons (PWA + Android launcher) with PIL.
Brand: charcoal #111827 rounded tile + saffron-gold pulse (نبض) line.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHARCOAL = (17, 24, 39, 255)
GOLD = (202, 138, 4, 255)
GOLD_LIGHT = (255, 186, 70, 255)


def pulse_points(size, inset=0.13):
    """ECG-style pulse polyline across the tile."""
    w = size
    y = w * 0.52
    pts = [
        (w * inset, y),
        (w * 0.30, y),
        (w * 0.38, w * 0.30),
        (w * 0.47, w * 0.74),
        (w * 0.54, y),
        (w * 0.66, y),
        (w * 0.72, w * 0.40),
        (w * 0.78, y),
        (w * (1 - inset), y),
    ]
    return pts


def draw_icon(size, rounded=True, maskable=False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, size, size], fill=CHARCOAL)
    elif rounded:
        r = int(size * 0.22)
        d.rounded_rectangle([0, 0, size, size], radius=r, fill=CHARCOAL)
    else:
        d.rectangle([0, 0, size, size], fill=CHARCOAL)
    # subtle gold hairline frame
    if not maskable:
        d.rounded_rectangle([size * 0.03, size * 0.03, size * 0.97, size * 0.97],
                            radius=int(size * 0.19), outline=(202, 138, 4, 90), width=max(2, size // 128))
    lw = max(4, int(size * 0.055))
    d.line(pulse_points(size, 0.16 if maskable else 0.13), fill=GOLD_LIGHT, width=lw, joint="curve")
    # round caps
    for x, y in pulse_points(size, 0.16 if maskable else 0.13):
        d.ellipse([x - lw / 2, y - lw / 2, x + lw / 2, y + lw / 2], fill=GOLD_LIGHT)
    # end dot (live indicator)
    ex, ey = pulse_points(size, 0.16 if maskable else 0.13)[-1]
    d.ellipse([ex - lw * 0.9, ey - lw * 0.9, ex + lw * 0.9, ey + lw * 0.9], fill=GOLD)
    return img


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    print("wrote", path)


def main():
    pwa = os.path.join(ROOT, "assets", "icons")
    save(draw_icon(192), os.path.join(pwa, "icon-192.png"))
    save(draw_icon(512), os.path.join(pwa, "icon-512.png"))
    save(draw_icon(512, maskable=True), os.path.join(pwa, "maskable-512.png"))
    save(draw_icon(180), os.path.join(pwa, "apple-touch-icon.png"))
    save(draw_icon(512), os.path.join(pwa, "icon-512-rounded.png"))

    # Android launcher mipmaps (mdpi..xxxhdpi)
    densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    base = os.path.join(ROOT, "android", "app", "src", "main", "res")
    for name, px in densities.items():
        save(draw_icon(px), os.path.join(base, f"mipmap-{name}", "ic_launcher.png"))
        save(draw_icon(px), os.path.join(base, f"mipmap-{name}", "ic_launcher_round.png"))
    # adaptive-icon foreground (transparent bg, glyph centered in safe zone)
    for name, px in densities.items():
        img = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        lw = max(3, int(px * 0.05))
        pts = pulse_points(px, 0.28)
        d.line(pts, fill=GOLD_LIGHT, width=lw, joint="curve")
        for x, y in pts:
            d.ellipse([x - lw / 2, y - lw / 2, x + lw / 2, y + lw / 2], fill=GOLD_LIGHT)
        save(img, os.path.join(base, f"mipmap-{name}", "ic_launcher_foreground.png"))


if __name__ == "__main__":
    main()
