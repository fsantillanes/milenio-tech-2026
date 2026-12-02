#!/usr/bin/env python3
"""Genera assets/*.webp en alta resolución (hasta 1920 px de lado largo) desde las
fuentes oficiales. Las fuentes originales viven en assets/src y assets/src2
(ignoradas por git). Uso: python3 tools/build_images.py"""
from PIL import Image
from pathlib import Path
Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "assets"
S1, S2 = A / "src", A / "src2"
BG = (8, 7, 12)

def export(src, name, max_edge=1920, q=88, flatten=False):
    im = Image.open(src)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        base = Image.new("RGB", im.size, BG)
        base.paste(im, mask=im.split()[3])
        im = base
    else:
        im = im.convert("RGB")
    w, h = im.size
    s = min(1.0, max_edge / max(w, h))
    if s < 1:
        im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    out = A / name
    im.save(out, "WEBP", quality=q, method=6)
    print(f"{name:34s} {w}x{h} -> {im.size[0]}x{im.size[1]}  {out.stat().st_size//1024} KB")

JOBS = [
    (S2 / "nvprv-69badb1d3d63325a68bb569f.jpg", "jensen-gtc-2026.webp"),
    (S2 / "smp/f17.bin", "samsung-z8-lineup.webp"),
    (S2 / "oura/or5-pop-accuracy-main-feature.jpg", "oura-ring-5-lifestyle.webp"),
    (S2 / "wired-yt.jpg", "youtube-mexico.webp"),
    (S2 / "gtazip/People/Jason and Lucia/Jason_and_Lucia_01.jpg", "gta-vi-jason-lucia.webp"),
    (S1 / "gta-vi-poster.jpg", "gta-vi-poster.webp"),
    (S1 / "chatgpt-work-card.jpg", "chatgpt-work.webp"),
    (S1 / "iphone-18-pro-burgundy.jpg", "iphone-18-pro-burgundy.webp"),
    (S1 / "iphone-duo-landscape.jpg", "iphone-duo-landscape.webp"),
    (S1 / "iphone-duo-opening.jpg", "iphone-duo-opening.webp"),
    (S1 / "macbook-neo-design.png", "macbook-neo-design.webp"),
    (S1 / "razr-fold-hero-blue.png", "razr-fold-hero-blue.webp"),
    (S1 / "fitbit-air-2.webp", "fitbit-air-2.webp"),
    (S2 / "nvprv-69b9eb173d6332b6d174de12.jpg", "jensen-vera-rubin-stage.webp"),
]
if __name__ == "__main__":
    for src, name in JOBS:
        export(src, name)
