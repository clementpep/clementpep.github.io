"""Film a guided manipulation of the live portfolio using Playwright's clock.

Use --proximity for a bilingual tour of a local production preview on port
3000. Other tours use the high-quality development scene on port 5173.
"""

import argparse
import datetime
import math
import shutil
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright


def record(page, target, step=1, showcase=False, proximity=False):
    base = datetime.datetime(2026, 1, 1, tzinfo=datetime.UTC)
    page.clock.install(time=base)
    page.clock.pause_at(base + datetime.timedelta(seconds=3))
    # The bilingual tour uses the production build and its adaptive renderer.
    page.goto(
        "http://localhost:3000/"
        if proximity
        else "http://localhost:5173/?q=high&seed=63"
    )
    page.evaluate("document.fonts.ready")
    page.wait_for_load_state("networkidle")
    page.clock.run_for(240)
    assert page.evaluate("document.documentElement.dataset.view==='seed'")
    # Chromium does not include the cursor in a screenshot. Mark only actual
    # pointer positions in the film. Nothing is added to the shipped page.
    page.evaluate("""() => {
      const cursor=document.createElement('span');
      cursor.style.cssText='position:fixed;z-index:99;pointer-events:none;border:1px solid #fff4dc;'+
        'border-radius:50%;width:14px;height:14px;translate:-50% -50%;box-shadow:0 0 6px #140b00;visibility:hidden';
      document.body.append(cursor);
      addEventListener('pointermove',e=>{
        const layer=document.querySelector('#viewer[open] .view-wrap') || document.body;
        if(cursor.parentElement!==layer)layer.append(cursor);
        cursor.style.visibility='visible';
        cursor.style.left=e.clientX+'px';
        cursor.style.top=e.clientY+'px';
      });
      addEventListener('pointerdown',()=>{cursor.style.scale='1.5';cursor.style.background='#f9cc8899'});
      addEventListener('pointerup',()=>{cursor.style.scale='1';cursor.style.background='transparent'});
    }""")

    def centre(selector):
        box = page.locator(selector).bounding_box(timeout=4000)
        if not box or not box["width"]:
            raise RuntimeError(f"Missing target {selector}")
        return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    def approach(pt, start, end):
        nonlocal cursor, origin
        if start == frame:
            origin = cursor
        if start <= frame <= end:
            u = 0.5 - 0.5 * math.cos(math.pi * (frame - start) / (end - start))
            pos = centre(pt) if isinstance(pt, str) else pt
            cursor = tuple(x + (y - x) * u for x, y in zip(origin, pos))
            page.mouse.move(*cursor)

    cursor = origin = (800, 445)
    clicks = [
        (302, 324, '[data-chapter="work"]'),
        (394, 413, '[data-item="2"]'),
        (458, 482, "#back"),
        (548, 572, '[data-chapter="side-projects"]'),
        (612, 636, '[data-item="1"]'),
        (682, 708, "#back"),
        (749, 770, "#portrait"),
    ]
    if showcase:
        clicks = [
            (8, 21, "#seed"),
            (109, 130, '[data-chapter="infra"]'),
            (206, 225, '[data-item="2"]'),
            (265, 287, '[data-case="claude-code"] .enlarge'),
            (337, 356, "#viewer .view-close"),
            (361, 382, "#back"),
            (452, 474, '[data-chapter="side-projects"]'),
            (544, 562, '[data-case="sentinel"] .enlarge'),
            (607, 626, "#viewer [data-next]"),
            (664, 680, "#viewer [data-next]"),
            (724, 742, "#viewer .view-close"),
        ]
    # In the proximity tour, steer the mouse over the loose ends and
    # stone faces before pressing anything. Cue times are in 1/25 s.
    passes = []
    phases = {
        140: "#core",
        208: "#work",
        244: "#work",
        316: "#core",
        368: "#side-projects",
        435: "#core",
        550: "#profile",
    }
    if proximity:
        cursor = origin = (1254, 210)
        passes = [
            (1, 12, (978, 257)),
            (13, 24, (775, 365)),
            (93, 107, (840, 343)),
            (108, 124, (634, 224)),
            (180, 199, (911, 246)),
            (268, 300, (710, 213)),
            (404, 423, (431, 278)),
            (468, 510, (1137, 552)),
            (516, 542, (1254, 648)),
        ]
        clicks = [
            (25, 34, "#seed"),
            (125, 143, '[data-chapter="work"]'),
            (200, 218, '.languages [data-lang="es"]'),
            (230, 250, "#back"),
            (301, 319, '[data-chapter="side-projects"]'),
            (371, 391, "#back"),
            (424, 438, "#portrait"),
        ]
    # A 50 Hz application clock keeps full animation fidelity while a step
    # of two records a 25 fps film with regular, evenly spaced exposures.
    rate = 2 if proximity else 1
    duration = 575 if proximity else 767 if showcase else 876
    command = [
        "ffmpeg",
        "-n",
        "-v",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        str(25 * rate / step),
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-threads",
        "2",
        "-preset",
        "fast",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "16",
        "-movflags",
        "+faststart",
        str(target),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as video:
        for sample in range(rate * duration):
            frame = sample / rate
            for a, b, pt in passes:
                approach(pt, a, b)
            if not showcase and not proximity:
                approach("#seed", 14, 30)
                if frame in (31, 108, 255):
                    page.mouse.down()
                approach((460, 415), 32, 67)
                if frame in (68, 201, 294):
                    page.mouse.up()
                if frame in (72, 74, 76, 78):
                    page.mouse.wheel(0, -54)
                if frame in (87, 89, 91, 93):
                    page.mouse.wheel(0, 54)
                approach("#seed", 94, 106)
                approach((641, 224), 121, 154)
                approach((641, 259), 155, 164)
                approach((641, 111), 165, 199)
                approach((692, 448), 231, 254)
                approach((502, 403), 256, 293)
            for a, b, sel in clicks:
                approach(sel, a, b)
                if frame == b:
                    page.mouse.down()
                if frame == b + 3:
                    page.mouse.up()
            approach((984, 679), 797, 826)
            if proximity:
                page.clock.fast_forward(20)
                if frame == 221:
                    page.locator("html[lang=es]").wait_for(
                        state="attached", timeout=4000
                    )
                    assert page.evaluate("location.pathname") == "/es/"
                    assert (
                        page.locator("#work [data-active]").get_attribute("data-case")
                        == "balance"
                    )
                if frame in phases:
                    phase = phases[frame]
                    assert page.evaluate("location.hash") == phase
                    assert not page.locator("html[data-folding]").count(), (
                        frame,
                        phase,
                    )
                    if phase in ("#work", "#side-projects"):
                        page.locator("[data-reading] .evidence img").first.evaluate(
                            "im=>im.decode()"
                        )
                        assert (
                            page.locator("[data-reading] .highlights dd").count() == 2
                        )
                    if phase == "#profile":
                        assert page.locator("#top .figure").count() == 6
                        page.locator("#top .headshot").evaluate(
                            "im=>im.decode()", timeout=4000
                        )
                        for selector in (
                            "#top .headshot",
                            '#top a[href^="mailto:"]',
                            "#top .figure:last-child",
                        ):
                            rect = page.locator(selector).bounding_box(timeout=4000)
                            assert rect and rect["width"] and rect["height"], selector
                            assert 0 <= rect["x"] <= 1280 - rect["width"], selector
                            assert 0 <= rect["y"] <= 800 - rect["height"], selector
            elif showcase:
                page.clock.fast_forward(40)
                if frame in (317, 590, 646, 703):
                    expected = {
                        317: "Switch models without code changes",
                        590: "SentinelOne",
                        646: "What precautions can I take?",
                        703: "Microsoft × ENGIE",
                    }
                    assert (
                        page.locator("#viewer[open] #view-title").inner_text(
                            timeout=3000
                        )
                        == expected[frame]
                    )
                    page.locator("#viewer img").evaluate("image=>image.decode()")
            else:
                page.clock.run_for(40)
            if frame % 25 == 0:
                print(
                    frame,
                    page.evaluate(
                        "[location.hash, document.documentElement.lang,document.documentElement.dataset.view,document.querySelector('#stage canvas').width]"
                    ),
                    flush=True,
                )
            if sample % step == 0:
                video.stdin.write(page.screenshot(type="jpeg", quality=95))
        video.stdin.close()
        if video.wait():
            raise RuntimeError("Film encoding failed")
        assert page.evaluate("location.hash") == (
            "#side-projects" if showcase else "#profile"
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", type=Path)
    parser.add_argument("step", nargs="?", type=int, help="Record every Nth sample")
    tour = parser.add_mutually_exclusive_group()
    tour.add_argument("--cases", action="store_true")
    tour.add_argument("--proximity", action="store_true")
    args = parser.parse_args()
    target = args.target
    step = args.step if args.step is not None else (2 if args.proximity else 1)
    if step < 1:
        parser.error("step must be at least one")
    if target.exists():
        raise FileExistsError(target)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
        )
        page = browser.new_page(
            viewport={"width": 1280, "height": 800}, device_scale_factor=1
        )
        page.on("pageerror", lambda e: print(e, flush=True))
        record(page, target, step, showcase=args.cases, proximity=args.proximity)
        browser.close()
