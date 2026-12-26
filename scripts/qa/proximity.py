"""Measure local pointer response, hit accuracy and recovery in the dev build.

python -B scripts/qa/proximity.py --swiftshader --out /tmp/proximity
"""
import argparse
import datetime
import io
import json
import math
from pathlib import Path
import shutil

from PIL import Image, ImageChops, ImageDraw
from playwright.sync_api import sync_playwright

from explore import board, local_url, CHAPTERS, COUNTS, PIECES


VIEWPORT = {"width": 1440, "height": 900}
TARGETS = {"": "#seed", "#core": "#atlas .facet", "#work": PIECES + ", #return-core"}
EXPECTED = {"": 1, "#core": len(CHAPTERS) + 1, "#work": COUNTS["work"] + 1}
# Opacity preserves hit testing. Keep labels, CSS hover and the reader out of pixel counts.
ISOLATE = "body > :not(#stage), #stage > :not(canvas) { opacity: 0 !important; transition: none !important }"
CASES = [
    ("fibres", ""), ("heart", ""), ("facet", "#core"), ("work", "#work"),
    ("paused", ""), ("reduced", ""),
]


def targets(page, route):
    return page.locator(TARGETS[route]).evaluate_all("""buttons => buttons.map(b => {
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      return {id: b.id || b.dataset.chapter || b.dataset.item, x, y, radius: r.height / 2,
              lead: b.hasAttribute('data-item') ? parseFloat(getComputedStyle(b, '::after').height)
                    * (b.hasAttribute('data-below') ? -1 : 1) : 0,
              hit: b.contains(document.elementFromPoint(x,y))};
    })""")


def probe(page, name, buttons):
    if name == "heart":
        return (round(buttons[0]["x"] + 55), round(buttons[0]["y"] - 30))
    if name == "facet":
        stone = next(b for b in buttons if b["id"] == "work")
        # Approach from outside the cut, avoiding its label and spotlight.
        for dx, dy in [(0, -1), (1, 0), (-1, 0)]:
            gap = stone["radius"] + 14
            point = (round(stone["x"] + dx * gap), round(stone["y"] + dy * gap))
            if hit_at(page, point) == 'stage':
                return point
        raise AssertionError('No free probe beside the Work facet')
    if name == "work":
        # Pick an empty gap using only geometry and DOM hit tests, before
        # measuring pixels. The full width of every ::after leader is clickable.
        core = next(b for b in buttons if b["id"] == "return-core")
        stones = sorted((b for b in buttons if b != core), key=lambda b: b["x"])
        for left, right in reversed(list(zip(stones, stones[1:]))):
            x = round((left["x"] + right["x"]) / 2)
            if not (left["x"] + left["radius"] < x < right["x"] - right["radius"]):
                continue
            y = ((left["y"] - left["lead"] + right["y"] - right["lead"]) / 2
                 if left["lead"] or right["lead"] else core["y"])
            point = (x, round(y))
            if hit_at(page, point) == 'stage':
                return point
        raise AssertionError('No free probe between projected Work stones')
    return (1080, 170)


def hit_at(page, point):
    return page.evaluate("""([x,y]) => {
        const node = document.elementFromPoint(x,y);
        return node?.closest('#stage') && (!node.closest('button,a') || node.closest('#seed')) ?
          (node.closest('#seed') ? 'seed' : 'stage') : 'control';
    }""", point)


def difference(before, after):
    red, green, blue = ImageChops.difference(before, after).split()
    return ImageChops.lighter(ImageChops.lighter(red, green), blue)


def measure(delta, point, radius, outside=False):
    x, y = point
    mask = Image.new("L", delta.size, 255 if outside else 0)
    ImageDraw.Draw(mask).ellipse((x-radius, y-radius, x+radius, y+radius), fill=0 if outside else 255)
    hist = delta.histogram(mask)
    changed = sum(hist[8:])
    return {"pixels": changed, "fraction": changed / sum(hist),
            "mean": sum(i*n for i, n in enumerate(hist)) / sum(hist)}


def run(page, args, name, route, images):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    origin = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
    page.clock.install(time=origin)
    page.clock.pause_at(origin + datetime.timedelta(seconds=3))
    page.goto(args.url + "?q=high&seed=63&time=2&sense" + route, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    if name == "paused":
        page.locator("#motion").evaluate("b => b.click()")

    def advance(frames):
        # One RAF per step, below the engine's 66 ms integration clamp.
        for _ in range(frames):
            page.clock.fast_forward(60)

    def capture(label):
        path = args.out / f"{name}-{label}.png"
        return Image.open(io.BytesIO(page.screenshot(path=path, style=ISOLATE))).convert("RGB")

    advance(6)
    initial = targets(page, route)
    if len(initial) != EXPECTED[route]:
        raise AssertionError(f"{name}: expected {EXPECTED[route]} targets, got {len(initial)}")
    x, y = point = probe(page, name, initial)
    initial_hit = hit_at(page, point)
    before = capture("before")
    page.mouse.move(x, y)
    advance(12)
    hit = hit_at(page, point)
    active = capture("near")
    moved = targets(page, route)
    header = page.locator(".topbar__name").bounding_box()
    page.mouse.move(header["x"] + header["width"] / 2, header["y"] + header["height"] / 2)
    advance(36)
    recovered = capture("exit")
    final = targets(page, route)
    delta = difference(before, active)
    residual = difference(before, recovered)
    near = measure(delta, point, 150)
    far = measure(delta, point, 420, outside=True)
    remaining = measure(residual, point, 150)
    box = (x-165, y-165, x+165, y+165)
    for label, frame in (("before", before), ("near", active),
                         ("difference x4", delta.point(lambda v: min(255, v*4))), ("exit", recovered)):
        path = args.out / f"{name}-{label.replace(' ', '-')}-crop.png"
        frame.crop(box).save(path)
        images.append((f"{name} / {label}", path))

    drift = max(math.hypot(a["x"]-b["x"], a["y"]-b["y"])
                for state in (moved, final) for a, b in zip(initial, state, strict=True))
    disabled = name in ("paused", "reduced")
    checks = {
        "noErrors": not errors,
        "noButtonSpotlight": initial_hit == hit == ("seed" if name == "heart" else "stage"),
        "motionMode": page.locator("html").evaluate("e => e.hasAttribute('data-paused')") == disabled,
        "leftStage": not page.locator("#stage").evaluate("e => e.matches(':hover')"),
        "targetsReachable": all(b["hit"] for state in (initial, moved, final) for b in state),
        "targetsStable": drift <= 1,
        "response": near["pixels"] <= 5 if disabled else near["pixels"] >= 40,
        "locality": far["pixels"] <= 5 if disabled else near["fraction"] > 2 * far["fraction"],
        "recovery": remaining["pixels"] <= max(5, 0.05 * near["pixels"]),
    }
    return dict(point=point, initialHit=initial_hit, hit=hit, targets=initial, drift=drift, near=near, far=far,
                residual=remaining, checks=checks, errors=errors)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--url", type=local_url, default="http://localhost:5173/")
    cli.add_argument("--out", type=Path, required=True)
    cli.add_argument("--swiftshader", action="store_true")
    cli.add_argument("--chromium", default=shutil.which("chromium"))
    cli.add_argument("--only", nargs="+", choices=[name for name, _ in CASES])
    args = cli.parse_args()
    args.out.mkdir(parents=True, exist_ok=False)
    images, results, failures = [], {}, []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
            args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"] if args.swiftshader else [])
        for name, route in CASES:
            if args.only and name not in args.only:
                continue
            page = browser.new_page(viewport=VIEWPORT, device_scale_factor=1,
                                    reduced_motion="reduce" if name == "reduced" else "no-preference")
            result = results[name] = run(page, args, name, route, images)
            page.close()
            failures.extend(f"{name}.{k}" for k, ok in result["checks"].items() if not ok)
            print(name, {k: result[k]["pixels"] for k in ("near", "far", "residual")}, flush=True)
        browser.close()
    board(args.out / "comparison.jpg", images, 4, 340, 330)
    report = dict(viewport=VIEWPORT, channelThreshold=8, nearRadius=150, farRadius=420,
                  activeMs=720, recoveryMs=2160, results=results, failures=failures)
    (args.out / "report.json").write_text(json.dumps(report, indent=2))
    if failures:
        raise SystemExit(", ".join(failures))


if __name__ == "__main__":
    main()
