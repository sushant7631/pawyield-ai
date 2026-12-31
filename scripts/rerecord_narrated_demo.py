#!/usr/bin/env python3
"""
PawYield AI — re-record the demo walkthrough and re-apply the v2 narration timing, audio and captions.

Usage (one command, after the real Kaggle weights are live on GitHub Pages):
  python3 scripts/rerecord_narrated_demo.py

Options:
  --url URL            Page to record (default: the live GitHub Pages demo).
  --out-dir DIR        Output folder (default: /workspace/petfinder-media/narrated-demo-refresh).
  --media-dir DIR      Folder holding pawyield-narration-polished.m4a and pawyield-narration-v2.srt/.vtt.
  --source FILE.mp4    Skip recording and reuse an existing uncaptioned 160 s walkthrough.
  --allow-synthetic    Rehearsal only: allow weights trained on synthetic test data.
  --no-burn-in         Do not render the burned-in preview copy.

What it does:
  1. Checks that the page serves official Kaggle weights (unless --allow-synthetic).
  2. Records a new uncaptioned walkthrough with scripts/record_silent_demo.
  3. Finds the language switches and the photo-count change in that recording and
     re-applies the v2 edit (scripts/v2-edit-plan.json), so they land on the same words.
  4. Adds Sushant's polished narration unchanged and the v2 captions.
  5. Checks length, frame count, audio and captions, and writes a short QA note.

Needs Python 3 with NumPy, Node 22+, Chrome, ffmpeg and ffprobe.
Nothing is uploaded, pushed or submitted. License: MIT
"""
import argparse
import json
import shutil
import subprocess
import sys
import urllib.request

from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
LIVE = "https://sushant7631.github.io/pawyield-ai/"
STYLE = ("FontName=DejaVu Sans,FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H10000000,"
         "BackColour=&H10000000,BorderStyle=3,Outline=2,Shadow=0,MarginV=36,Alignment=2")


def die(msg):
    print("ERROR: " + msg, file=sys.stderr)
    sys.exit(1)


def run(cmd, **kw):
    p = subprocess.run([str(c) for c in cmd], capture_output=True, **kw)
    if p.returncode != 0:
        die(" ".join(str(c) for c in cmd[:4]) + " failed:\n" + p.stderr.decode(errors="replace")[-2000:])
    return p.stdout


def probe(path):
    return json.loads(run(["ffprobe", "-v", "error", "-show_entries",
                           "format=duration:stream=codec_type,codec_name,width,height,nb_frames,r_frame_rate",
                           "-of", "json", path]))


def stream_md5(path, sel):
    return run(["ffmpeg", "-v", "error", "-i", path, "-map", sel, "-c", "copy", "-f", "md5", "-"]).decode().strip()


def gray_frames(path, start, end, fps=30, w=480, h=270):
    vf = f"trim=start_frame={start}:end_frame={end},scale={w}:{h},format=gray"
    raw = run(["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-fps_mode", "passthrough", "-f", "rawvideo", "-"])
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.int16)


def find_event(path, window):
    """Frame number of the largest picture change inside the window."""
    a, b = window
    fr = gray_frames(path, a - 1, b)
    d = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
    i = int(d.argmax())
    return a + i, float(d[i])


def build_filter(segments):
    parts, labels = [], []
    n = len(segments)
    parts.append("[0:v]fps=30,split=%d%s" % (n, "".join(f"[s{i}]" for i in range(n))))
    for i, s in enumerate(segments):
        f = f"[s{i}]trim=start_frame={s['start']}:end_frame={s['start'] + s['take']},setpts=PTS-STARTPTS"
        if s["hold"]:
            f += f",tpad=stop_mode=clone:stop={s['hold']}"
        f += f",setpts=N/30/TB[v{i}]"
        parts.append(f)
        labels.append(f"[v{i}]")
    parts.append("".join(labels) + f"concat=n={n}:v=1:a=0,setpts=N/30/TB,format=yuv420p[v]")
    return ";\n".join(parts)


def main():
    ap = argparse.ArgumentParser(description="Re-record the PawYield AI demo with the v2 narration.")
    ap.add_argument("--url", default=LIVE)
    ap.add_argument("--out-dir", default="/workspace/petfinder-media/narrated-demo-refresh")
    ap.add_argument("--media-dir", default="/workspace/petfinder-media/narrated-demo")
    ap.add_argument("--source")
    ap.add_argument("--allow-synthetic", action="store_true")
    ap.add_argument("--no-burn-in", action="store_true")
    args = ap.parse_args()

    media = Path(args.media_dir).resolve()
    out = Path(args.out_dir).resolve()
    if out == media:
        die("--out-dir must differ from --media-dir so the v2 files are kept.")
    audio = media / "pawyield-narration-polished.m4a"
    srt = media / "pawyield-narration-v2.srt"
    vtt = media / "pawyield-narration-v2.vtt"
    for f in (audio, srt, vtt):
        if not f.is_file():
            die(f"missing {f}")
    for tool in ("ffmpeg", "ffprobe", "node"):
        if not shutil.which(tool):
            die(f"{tool} is required")
    plan = json.loads((ROOT / "scripts" / "v2-edit-plan.json").read_text())
    notes = []

    # 1. Check the weights the page serves.
    url = args.url if args.url.endswith("/") else args.url + "/"
    source_note = "not checked (reused --source)"
    if not args.source:
        try:
            with urllib.request.urlopen(url + "model-weights.json", timeout=30) as r:
                ds = json.load(r).get("data_sources", {})
        except Exception as e:
            die(f"could not read {url}model-weights.json: {e}")
        srcs = [str(ds.get("adoption_model", "")), str(ds.get("pawpularity_model", ""))]
        official = all(s.startswith("official_kaggle") for s in srcs)
        source_note = " | ".join(srcs)
        print("Weights served by", url, "->", source_note)
        if not official and not args.allow_synthetic:
            die("these are not official Kaggle weights. Apply and publish the Kaggle weights first, "
                "or pass --allow-synthetic for a rehearsal.")
        if not official:
            notes.append("Rehearsal: recorded with synthetic test weights.")

    out.mkdir(parents=True, exist_ok=True)

    # 2. Record the walkthrough.
    if args.source:
        src = Path(args.source).resolve()
    else:
        src = out / "walkthrough-uncaptioned.mp4"
        log = out / "walkthrough-render.log"
        print("Recording the walkthrough (about 3 minutes)...")
        with open(log, "w") as fh:
            p = subprocess.run(["node", str(ROOT / "scripts" / "record_silent_demo"), "--url", url, "--out", str(src),
                                "--no-captions", "--srt", str(out / "walkthrough-cue-sheet.srt")],
                               stdout=fh, stderr=subprocess.STDOUT)
        text = log.read_text(errors="replace")
        if p.returncode != 0 or "Timeline error" in text:
            die(f"recording failed; see {log}")
        for line in text.splitlines():
            if line.startswith("  - ") and "Shot 10 ticked flag" not in line and "tabBtnPhoto" not in line:
                notes.append(line[4:])
        if "Pledge status: Sandbox pledge accepted" not in text:
            notes.append("Shot 6: the pledge was not accepted on screen.")
        if "Guard status: Integrity Guard blocked" not in text:
            notes.append("Shot 7: the Integrity Guard did not show a block.")

    info = probe(src)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    if (v["width"], v["height"], v["r_frame_rate"]) != (1920, 1080, "30/1") or int(v.get("nb_frames", 0)) < 4790:
        die(f"{src} is not a 1920x1080, 30 fps, 160 s walkthrough")

    # 3. Align the anchored moments and apply the v2 edit.
    shifts = {}
    for name, a in plan["anchors"].items():
        frame, strength = find_event(src, a["window"])
        shift = frame - a["frame"]
        if strength < 0.1 or abs(shift) > 20:
            notes.append(f"Could not confirm {name} in the new recording; kept the v2 frame.")
            shift = 0
        shifts[name] = shift
        print(f"Anchor {name}: frame {frame} (v2 {a['frame']}), shift {shift:+d} frames")
    segments = []
    for s in plan["segments"]:
        s = dict(s)
        if s.get("anchor"):
            s["start"] += shifts[s["anchor"]]
        segments.append(s)
    # Keep the photo-change segment and the results segment contiguous.
    for i, s in enumerate(segments):
        if s.get("anchor") == "photos_6" and shifts["photos_6"]:
            nxt = segments[i + 1]
            delta = shifts["photos_6"]
            nxt["start"] += delta
            nxt["take"] -= delta
            nxt["hold"] += delta
            if nxt["hold"] < 0:
                nxt["take"] += nxt["hold"]
                nxt["hold"] = 0
    total = sum(s["take"] + s["hold"] for s in segments)
    if total != plan["total_frames"]:
        die(f"edit plan has {total} frames, expected {plan['total_frames']}")
    filt = out / "retime.filter"
    filt.write_text(build_filter(segments))
    picture = out / "retimed-uncaptioned.mp4"
    print("Applying the v2 timing...")
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex_script", filt, "-map", "[v]", "-an",
         "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", picture])

    # 4. Add the unchanged narration and the v2 captions.
    shutil.copy(srt, out / "pawyield-narration.srt")
    shutil.copy(vtt, out / "pawyield-narration.vtt")
    final = out / "pawyield-narrated-demo.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", picture, "-i", audio, "-i", srt,
         "-map", "0:v", "-map", "1:a", "-map", "2:s", "-c:v", "copy", "-c:a", "copy", "-c:s", "mov_text",
         "-metadata:s:a:0", "language=eng", "-metadata:s:s:0", "language=eng", "-disposition:s:0", "default",
         "-movflags", "+faststart", final])
    burned = out / "pawyield-narrated-demo-burned-in.mp4"
    if not args.no_burn_in:
        print("Rendering the burned-in preview...")
        run(["ffmpeg", "-v", "error", "-y", "-i", picture, "-i", audio,
             "-vf", f"subtitles=pawyield-narration.srt:force_style='{STYLE}'",
             "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
             "-pix_fmt", "yuv420p", "-c:a", "copy", "-metadata:s:a:0", "language=eng",
             "-movflags", "+faststart", burned], cwd=out)

    # 5. Verify.
    fi = probe(final)
    dur = float(fi["format"]["duration"])
    frames = int(next(s for s in fi["streams"] if s["codec_type"] == "video")["nb_frames"])
    same_audio = stream_md5(final, "0:a") == stream_md5(audio, "0:a")
    emb = run(["ffmpeg", "-v", "error", "-i", final, "-map", "0:s", "-f", "srt", "-"]).decode().replace("\r", "")
    same_caps = emb.strip() == srt.read_text().replace("\r", "").strip()
    checks = [
        ("Length under 3:00", dur <= 180, f"{dur:.2f} s"),
        ("Frame count matches v2", frames == plan["total_frames"], f"{frames} frames"),
        ("Narration audio unchanged", same_audio, "byte-identical" if same_audio else "differs"),
        ("Captions match v2 .srt", same_caps, "match" if same_caps else "differ"),
    ]
    qa = ["# PawYield AI re-recorded demo — QA", "", f"- Source: {url if not args.source else src}",
          f"- Weights: {source_note}", f"- Video: {final}", "", "| Check | Result | Detail |", "| --- | --- | --- |"]
    qa += [f"| {c} | {'PASS' if ok else 'FAIL'} | {d} |" for c, ok, d in checks]
    qa += ["", "Anchor shifts (frames): " + ", ".join(f"{k} {v:+d}" for k, v in shifts.items()), "", "## Notes"]
    qa += [f"- {n}" for n in notes] or ["- None."]
    qa += ["", "Watch the video once before uploading. Nothing was uploaded."]
    (out / "qa.md").write_text("\n".join(qa) + "\n")
    print("\n".join(qa))
    if not all(ok for _, ok, _ in checks):
        sys.exit(1)


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    main()
