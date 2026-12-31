#!/usr/bin/env python3
"""
PawYield AI — build the YouTube thumbnail and the Kaggle cover image from the current screenshots.

Usage:
  python3 scripts/make_media_gallery.py [--refresh-screenshots]

Writes docs/youtube-thumbnail-1280x720.png and docs/kaggle-cover-1280x720.png.
If app/model-weights.json was trained on synthetic test data, both images say so.
Needs Python 3 with Pillow. Nothing is uploaded. License: MIT
"""
import json
import subprocess
import sys
import time
import urllib.request
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
TEAL, DARK, AMBER, WHITE = (15, 94, 89), (8, 44, 44), (245, 166, 35), (255, 255, 255)


def font(size, bold=False):
    for f in ((BOLD if bold else FONT), "DejaVuSans.ttf", "Arial.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default(size)


def refresh():
    port = 4917
    srv = subprocess.Popen(["node", "server.mjs"], cwd=ROOT, env={**os.environ, "PORT": str(port)},
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = f"http://127.0.0.1:{port}/"
    try:
        for _ in range(50):
            try:
                urllib.request.urlopen(url, timeout=1)
                break
            except OSError:
                time.sleep(0.2)
        subprocess.run(["node", "tests/capture_screenshots.mjs"], cwd=ROOT, env={**os.environ, "APP_URL": url}, check=True)
    finally:
        srv.terminate()


def background():
    im = Image.new("RGB", (1280, 720), DARK)
    d = ImageDraw.Draw(im)
    for y in range(720):
        t = y / 719
        d.line([(0, y), (1280, y)], fill=tuple(int(DARK[i] + (TEAL[i] - DARK[i]) * t) for i in range(3)))
    d.rectangle([0, 0, 12, 720], fill=AMBER)
    return im


def paste_shot(im, name, box, crop_h=None):
    x, y, w, h = box
    shot = Image.open(DOCS / name).convert("RGB")
    ch = crop_h or int(shot.width * h / w)
    shot = shot.crop((0, 0, shot.width, min(ch, shot.height))).resize((w, h), Image.LANCZOS)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], 14, fill=255)
    ImageDraw.Draw(im).rounded_rectangle([x - 3, y - 3, x + w + 2, y + h + 2], 16, fill=WHITE)
    im.paste(shot, (x, y), mask)


def pill(d, xy, text, size, fill=AMBER, color=DARK):
    f = font(size, True)
    x, y = xy
    tw = d.textlength(text, font=f)
    d.rounded_rectangle([x, y, x + tw + 36, y + size + 22], (size + 22) // 2, fill=fill)
    d.text((x + 18, y + 10), text, font=f, fill=color)


def main():
    if "--refresh-screenshots" in sys.argv:
        refresh()
    wpath = ROOT / "app" / "model-weights.json"
    ds = json.loads(wpath.read_text())["data_sources"]
    synthetic = any(str(ds[k]).startswith("synthetic") for k in ("adoption_model", "pawpularity_model"))
    kb = wpath.stat().st_size / 1000
    status = "Prototype: model trained on synthetic test data" if synthetic else "Model trained on the official Kaggle starter data"

    # YouTube thumbnail: large text that stays readable at small sizes.
    im = background()
    d = ImageDraw.Draw(im)
    d.text((48, 52), "PETFINDER.MY · AI FUR GOOD", font=font(24, True), fill=AMBER)
    d.text((44, 100), "PawYield", font=font(104, True), fill=WHITE)
    d.text((44, 214), "AI", font=font(104, True), fill=AMBER)
    d.text((48, 350), "Shelter fundraising", font=font(38, True), fill=WHITE)
    d.text((48, 398), "that runs in your browser", font=font(38, True), fill=WHITE)
    pill(d, (48, 478), "$0.00 inference per 1,000 users", 26)
    d.text((48, 560), "Demo walkthrough · EN / BM / ZH", font=font(24), fill=(210, 235, 232))
    d.text((48, 660), status, font=font(18), fill=(210, 235, 232))
    paste_shot(im, "demo-tab1-risk.png", (640, 90, 600, 520))
    im.save(DOCS / "youtube-thumbnail-1280x720.png", optimize=True)

    # Kaggle cover image.
    im = background()
    d = ImageDraw.Draw(im)
    d.text((48, 90), "PETFINDER.MY · AI FUR GOOD", font=font(20, True), fill=AMBER)
    d.text((44, 130), "PawYield AI", font=font(72, True), fill=WHITE)
    for i, line in enumerate(["Zero-cost client-side ML", "shelter fundraising planner", "and micro-sponsorship"]):
        d.text((48, 240 + i * 40), line, font=font(28), fill=WHITE)
    pill(d, (48, 390), f"{kb:.1f} KB model · <2 ms · EN / BM / ZH", 20)
    d.text((48, 620), "Browser-only inference · $0 server cost", font=font(20), fill=(210, 235, 232))
    d.text((48, 656), status, font=font(16), fill=(210, 235, 232))
    paste_shot(im, "demo-tab1-risk.png", (610, 30, 640, 320))
    paste_shot(im, "demo-tab3-optimizer.png", (610, 370, 640, 320))
    im.save(DOCS / "kaggle-cover-1280x720.png", optimize=True)
    print("Wrote docs/youtube-thumbnail-1280x720.png and docs/kaggle-cover-1280x720.png")
    print("Status line:", status)


if __name__ == "__main__":
    main()
