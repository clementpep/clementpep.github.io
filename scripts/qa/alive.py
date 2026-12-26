"""Measure idle motion in the real WebGL scene at fixed times, without DOM text.

Use a development origin. The production app never imports this script. The
contact sheet shows the composite above the isolated strands. All measurements
are image-space observations, not a count of the individual moving strands.
"""
import argparse
import base64
import io
import json
import shutil
import statistics
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat
from playwright.sync_api import sync_playwright

from explore import local_url

SCREENS = [(1152, 720), (390, 844)]
VIEWS = ("seed", "atlas", "work", "contact")

# Render the existing engine on an unadorned canvas. Duplicate the same view
# parameters as a settled, untouched route. Re-render only ribbon meshes so
# that moving particles, facets and haze cannot register as line movement.
INIT = """async quality => {
  const {scene} = await import('/src/core/scene.ts');
  const {chapters,parts} = await import('/src/core/structure.ts');
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;--lens:1';
  document.body.replaceChildren(canvas);
  const engine = scene(canvas, 63);
  const {renderer,camera,shards} = engine;
  engine.resize(quality, true);
  const world = shards[0].parent;
  const ribbons = world.children.filter(o => o.isMesh && o.geometry.attributes.guideSlope);
  if (!ribbons.length) throw Error('Could not isolate ribbon meshes');
  // A diagnostic pass draws a constant-width white centreline for every
  // submitted ribbon. A pulse alone cannot change this geometric mask.
  const real = ribbons.map(r => r.material);
  const centres = real.map(mat => {
    const m = mat.clone();
    m.uniforms = mat.uniforms;
    m.fragmentShader = `varying float dist;
      void main() {
        vec2 g = vec2(dFdx(dist), dFdy(dist));
        if(abs(dist) > .72 * length(g)) discard;
        gl_FragColor = vec4(1.);
      }`;
    return m;
  });
  const png = () => canvas.toDataURL('image/png').split(',')[1];
  window.take = ([name, time]) => {
    const key = name==='atlas' ? 'side-projects' : name;
    const p = name==='seed' ? 0 : chapters.find(c=>c.id===key).p;
    const state = {p,atlas:+(name==='atlas'),page:+(name==='work' || name==='contact'),
                   zoom:1, spin:0, velocity:0, impulse:0};
    engine.frame(p, time, 0, name==='work' ? parts.work.ids[0] : -1, 0, 0, 0, state);
    const composite = png();
    const stone = shards[0];
    const centre = stone.position.clone().project(camera);
    const radius = stone.scale.x * canvas.height * camera.projectionMatrix.elements[5] /
      (2 * camera.position.distanceTo(stone.position));
    const disk = [(1+centre.x)*canvas.width/2,(1-centre.y)*canvas.height/2,radius];
    const hidden = world.children.filter(o => o.visible && !ribbons.includes(o));
    for (const o of hidden) o.visible = false;
    renderer.render(world, camera);
    const lines = png();
    ribbons.forEach((r,i) => r.material = centres[i]);
    renderer.render(world, camera);
    const geometry = png();
    ribbons.forEach((r,i) => r.material = real[i]);
    for (const o of hidden) o.visible = true;
    return {composite,lines,disk,geometry};
  };
}"""


def frame(page, view, t):
    data = page.evaluate("args => window.take(args)", [view, t])
    def decode(name):
        return Image.open(io.BytesIO(base64.b64decode(data[name]))).convert("RGB")
    picture = decode("composite")
    ribbons = decode("lines").convert("L")
    # The untouched clear colour is #090d0f (luminance 12). Count only visible
    # paths, not tiny alpha differences on the background.
    mask = ribbons.point(lambda v: 255 if v >= 21 else 0)
    geometry = decode("geometry").convert("L").point(lambda v: 255 if v >= 128 else 0)
    return picture, mask, ribbons, data["disk"], geometry


def measure_pair(a, b):
    # Compare within the inner 46% of each projected radius. Exclude an
    # expanded central disk from the lines to avoid occluded backs of strands.
    inner = Image.new("L", a[0].size, 255)
    union = ImageChops.lighter(a[1], b[1])
    lines = ImageChops.lighter(a[4], b[4])
    for sample in (a, b):
        x, y, radius = sample[3]
        small = radius * .46
        disk = Image.new("L", union.size)
        ImageDraw.Draw(disk).ellipse((x-small, y-small, x+small, y+small), fill=255)
        inner = ImageChops.darker(inner, disk)
        large = radius * 1.28
        for mask in (lines, union):
            ImageDraw.Draw(mask).ellipse((x-large, y-large, x+large, y+large), fill=0)
    count = union.histogram()[255]
    if not count or not inner.getbbox() or not lines.getbbox():
        raise ValueError("Empty crystal or ribbon region")
    silhouette = ImageChops.difference(a[4], b[4])
    geometry = ImageStat.Stat(silhouette, lines).mean[0] * 100 / 255
    changed = ImageChops.difference(a[1], b[1])
    turnover = ImageStat.Stat(changed, union).mean[0] * 100 / 255
    gem = ImageChops.difference(a[0].convert("L"), b[0].convert("L"))
    line = ImageChops.difference(a[2], b[2])
    return {"geometryTurnoverPct": round(geometry, 3), "ribbonUnionPixels": count, "ribbonTurnoverPct": round(turnover, 3),
            "ribbonLumaDelta": round(ImageStat.Stat(line, union).mean[0], 3),
            "innerLumaDelta": round(ImageStat.Stat(gem, inner).mean[0], 3)}


def board(path, shots, times):
    w, h = shots[0][0].size
    width = min(w, 448)
    height = round(h * width / w)
    out = Image.new("RGB", (len(shots)*width, 2*height + 44), "#090d0f")
    draw = ImageDraw.Draw(out)
    for i, (sample, t) in enumerate(zip(shots, times)):
        x = i * width
        draw.text((x+15, 11), f"{t:.2f} s", fill="#efc693", font=ImageFont.load_default(size=17))
        for j, picture in enumerate((sample[0], sample[2])):
            out.paste(picture.resize((width, height), Image.Resampling.LANCZOS), (x, 44 + j*height))
    out.save(path, quality=96)


def pause(browser, url, screen):
    # Test the actual page separately. Use the same quality for all three
    # stages. No hover input is sent and the clip excludes text and controls.
    w, h = screen
    page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
    page.set_default_timeout(12000)
    page.goto(url + "?seed=63&q=high")
    page.wait_for_selector("html.core-active #seed")
    page.evaluate("document.fonts.ready")
    clip = {"x": round(w*.28), "y": round(h*.3), "width": round(w*.44), "height": round(h*.25)}
    def snap():
        return Image.open(io.BytesIO(page.screenshot(clip=clip))).convert("L")
    page.locator("#motion").evaluate("e => e.click()")
    page.wait_for_selector("html[data-paused]", state="attached")
    page.wait_for_timeout(600)
    a = snap()
    page.wait_for_timeout(700)
    b = snap()
    page.locator("#motion").evaluate("e => e.click()")
    page.wait_for_timeout(700)
    c = snap()
    page.close()
    return {"pausedMaxDelta": ImageChops.difference(a,b).getextrema()[1],
            "resumedMeanDelta": round(ImageStat.Stat(ImageChops.difference(b,c)).mean[0], 3)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dev", type=local_url, default="http://localhost:5173/")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--quality", choices=["high", "balanced", "low"], default="high")
    parser.add_argument("--samples", type=int, default=13)
    parser.add_argument("--step", type=float, default=.25)
    parser.add_argument("--start", type=float, default=2.0)
    parser.add_argument("--swiftshader", action="store_true")
    args = parser.parse_args()
    if not 0 <= args.start < float("inf") or args.samples < 3 or not 0 < args.step <= 4:
        parser.error("Choose a finite nonnegative start, at least three samples and a step in (0, 4] s")
    args.out.mkdir(parents=True, exist_ok=False)
    times = [round(args.start + i*args.step, 6) for i in range(args.samples)]
    report = {"seconds": times, "quality": args.quality, "seed": 63, "errors": [], "tests": {},
              "method": "Isolated WebGL ribbons, excluding motes and central disk (1.28 projected radii). "
                        "Turnover = 100 * XOR / union of visible pixels (8-bit luma >=21). "
                        "Geometry turnover uses the same XOR / union on 1.44 pixel wide centrelines, "
                        "using the regular vertex shader and a diagnostic white fragment shader, "
                        "including all submitted line geometry regardless of intensity. "
                        "Brightness and width can also change the mask. Luma deltas are mean absolute "
                        "changes out of 255, for the union or inner 46% of the projected gem radius. "
                        "Fixed-time samples cannot prove continuous motion at every instant. "
                        "Pause and resume use the live seed page at full quality."}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader"] if args.swiftshader else [])
        report["browser"] = browser.version
        for w,h in SCREENS:
            page = browser.new_page(viewport={"width":w, "height":h}, device_scale_factor=1)
            page.on("pageerror", lambda e: report["errors"].append(str(e)))
            page.on("console", lambda m: report["errors"].append(m.text[:400]) if m.type=="error" else None)
            # Leave the origin and module loader intact, excluding HTML layout and fonts.
            blank = args.dev + "alive-probe.html"
            page.route(blank, lambda route: route.fulfill(content_type="text/html", body="<!doctype html><body>"))
            page.goto(blank)
            page.evaluate(INIT, args.quality)
            for view in VIEWS:
                key = f"{view}-{w}"
                frames = [frame(page, view, t) for t in times]
                pairs = [measure_pair(a,b) for a,b in zip(frames,frames[1:])]
                summary = {k: {"minimum": min(p[k] for p in pairs),
                               "median": round(statistics.median(p[k] for p in pairs), 3)}
                           for k in ("geometryTurnoverPct","ribbonTurnoverPct","ribbonLumaDelta","innerLumaDelta")}
                changed = all(p["ribbonTurnoverPct"] > 0 and p["geometryTurnoverPct"] > 0
                              and p["innerLumaDelta"] > 0 for p in pairs)
                if not changed:
                    report["errors"].append(f"Static sample interval in {key}")
                report["tests"][key] = {"summary": summary, "intervals": pairs}
                pick = sorted({round(i*(len(times)-1)/4) for i in range(5)})
                board(args.out / f"{key}.jpg", [frames[i] for i in pick], [times[i] for i in pick])
                print(key, "centreline turnover %", summary["geometryTurnoverPct"],
                      "inner delta", summary["innerLumaDelta"], flush=True)
                del frames
            page.close()
            check = pause(browser, args.dev, (w,h))
            report["tests"][f"pause-{w}"] = check
            print(f"pause-{w}", check, flush=True)
            if check["pausedMaxDelta"] != 0 or check["resumedMeanDelta"] <= 0:
                report["errors"].append(f"Pause or resume failed at {w}")
        browser.close()
    report["status"] = "FAIL" if report["errors"] else "PASS"
    (args.out/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(report["status"], report["errors"][:2])
    return int(bool(report["errors"]))


if __name__ == "__main__":
    raise SystemExit(main())
