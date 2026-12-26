"""Review a centred, constant-rate WebGL capture. Requires FFmpeg, ffprobe and Pillow.
Run python scripts/qa/continuity.py film.mp4 new-directory
The ranked windows guide inspection. Motion and lighting cues can produce peaks too.
"""
import json
import math
import statistics
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat


def decode(video, size):
    width, height = size
    command = ["ffmpeg", "-v", "error", "-threads", "1", "-i", str(video), "-map", "0:v:0",
               "-filter_threads", "1", "-vf", f"scale={width}:{height}:flags=area", "-fps_mode",
               "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"]
    with subprocess.Popen(command, stdout=subprocess.PIPE) as proc:
        while data := proc.stdout.read(width * height * 3):
            yield Image.frombytes("RGB", size, data)
        if proc.wait():
            raise RuntimeError("FFmpeg decoding failed")


def sample(rgb, previous):
    y = rgb.convert("L")
    w, h = y.size
    radius = min(w, h) // 10
    region = y.crop((w//2-radius, h//2-radius, w//2+radius, h//2+radius))
    # Approximate barycentre of the bright shapes. Cap highlights and ignore haze.
    weights = y.point([min(118, max(0, v-53)) for v in range(256)])
    mass = sx = sy = 0
    for i, value in enumerate(weights.tobytes()):
        if value:
            mass += value
            sx += value * (i % w + .5)
            sy += value * (i // w + .5)
    x = sx / mass / w if mass else .5
    z = sy / mass / h if mass else .5
    delta = ImageStat.Stat(ImageChops.difference(y, previous)).mean[0] if previous else 0
    return y, [ImageStat.Stat(region).mean[0], ImageStat.Stat(y).mean[0], x, z, delta]


def audit(video, out):
    raw = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0",
                                   "-show_entries", "stream=width,height,avg_frame_rate",
                                   "-of", "json", str(video)])
    info = json.loads(raw)["streams"][0]
    fps = float(Fraction(info["avg_frame_rate"]))
    aspect = info["width"] / info["height"]
    w, h = 320, max(32, round(320 / aspect))
    values, previous = [], None
    for image in decode(video, (w, h)):
        previous, row = sample(image, previous)
        values.append(row)
    if len(values) < 5:
        raise ValueError("A minimum of five frames is required")

    labels = ["Lumière au centre", "Lumière globale", "Centre lumineux", "Variation des pixels"]
    units = ["niveaux sur 255", "niveaux sur 255", "px source", "niveaux sur 255"]
    events = []
    for i in range(1, len(values)-1):
        a, b, c = values[i-1:i+2]
        error = [mid - (left + right) / 2 for left, mid, right in zip(a, b, c)]
        displacement = math.hypot(error[2]*info["width"], error[3]*info["height"])
        # Compare both adjacent intervals with the local cadence of the image.
        others = [r[4] for r in values[max(1, i-5):i] + values[i+2:i+7]]
        variation = max(b[4], c[4]) - statistics.median(others)
        events.append([abs(error[0]), abs(error[1]), displacement, max(0, variation)])

    # Non-overlapping windows per indicator, zero-based indices.
    chosen = []
    for j in range(len(labels)):
        peak_frames = []
        for n in sorted(range(1, len(values)-1), key=lambda k: -events[k-1][j]):
            if any(abs(n - p) < max(5, fps*.4) for p in peak_frames):
                continue
            peak_frames.append(n)
            chosen.append(dict(indicator=labels[j], frame=n, seconds=round(n/fps, 4),
                               change=round(events[n-1][j], 4), unit=units[j]))
            if len(peak_frames) == 2:
                break

    out.mkdir(parents=True, exist_ok=False)
    report = dict(file=video.name, stream=info, count=len(values), analysisSize=[w, h],
                  review=chosen, columns=["centreY", "meanY", "centreXFraction", "centreYFraction",
                                          "meanAbsDeltaY"], samples=values)
    (out/"report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    keep = {r["frame"]+d for r in chosen for d in range(-2, 3)}
    stills = {i: image for i, image in enumerate(decode(video, (w, h))) if i in keep}
    sheet = Image.new("RGB", (5*w, (h+54)*len(chosen)), "#090d0f")
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 17)
    except OSError:
        font = ImageFont.load_default(size=17)
    for k, row in enumerate(chosen):
        n = row["frame"]
        y = k * (h + 54)
        header = f'{row["indicator"]}    /    {row["change"]:.2f} {row["unit"]}    /    {row["seconds"]:.2f} s'
        draw.text((10, y+3), header.replace("è", "e") if not hasattr(font, "path") else header, fill="#f2bc8d", font=font)
        for column, f in enumerate(range(n-2, n+3)):
            if f not in stills:
                continue
            x = column*w
            sheet.paste(stills[f], (x, y+26))
            if f == n:
                draw.rectangle((x, y+26, x+w-1, y+25+h), outline="#d9a36f")
            draw.text((x+12, y+27+h), str(f), fill="#f4efe7", font=font)
    sheet.save(out/"review.jpg", quality=94)
    print(json.dumps(chosen, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    audit(Path(sys.argv[1]), Path(sys.argv[2]))
