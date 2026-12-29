"""Test the daily skyline on a local build with real mouse and touch input."""

import argparse
import json
import re
import shutil
from datetime import date, datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

from explore import activate, dispatch, local_url, settled, view

SCREENS = [(1280, 800), (390, 844), (320, 640)]
LIVE = ".activity__stage[data-live] canvas.activity__canvas"
PERIOD = ".activity [data-range][aria-pressed=true]"
SLIDER = ".annual input[type=range]"


def calendar(page):
    """Derive expected values from this build, independent of the test date."""
    period = page.locator(PERIOD)
    key = period.get_attribute("data-range")
    counts = [int(n) for n in period.get_attribute("data-counts").split(",")]
    start = datetime.fromtimestamp(
        int(period.get_attribute("data-start")) / 1000, timezone.utc
    ).date()
    if key == "last":
        assert len(counts) == 365
    else:
        assert start == date(int(key), 1, 1)
    total = page.locator(".annual [data-stat=total]").inner_text()
    assert int(re.sub(r"\D", "", total)) == sum(counts), (key, total)
    slider = page.locator(SLIDER)
    assert int(slider.get_attribute("min")) == 0
    assert int(slider.get_attribute("max")) == len(counts) - 1
    return start, counts


def reading(page, start, counts, index):
    """The visible and spoken readings must agree even west of UTC."""
    slider = page.locator(SLIDER)
    assert int(slider.input_value()) == index
    day = start + timedelta(days=index)
    expected = counts[index]
    label = slider.get_attribute("aria-valuetext")
    text = page.locator(".day-reading").inner_text()
    month = page.evaluate(
        """iso => new Intl.DateTimeFormat(document.documentElement.lang,
        {month:'short', timeZone:'UTC'}).format(Date.parse(iso)).slice(0,3)""",
        day.isoformat(),
    )
    for value in (label, text):
        numbers = [int(n) for n in re.findall(r"\d+", value)]
        assert day.day in numbers and month.lower() in value.lower(), (day, value)
        numbers.remove(day.day)
        assert expected in numbers, (day, expected, value)
    assert str(day.year) in label and "contrib" in label.lower(), label
    return label


def angles(canvas):
    return [float(canvas.get_attribute("data-" + key)) for key in ("yaw", "pitch")]


def rotate(page, touch):
    """Require two-axis rotation and a real redraw while animation is paused."""
    canvas = page.locator(LIVE)
    before = Image.open(BytesIO(canvas.screenshot())).convert("RGB")
    rect = canvas.bounding_box()
    initial = angles(canvas)
    positions = [
        (rect["x"] + rect["width"] * (0.33 + i * 0.035),
         rect["y"] + rect["height"] * (0.4 + i * 0.025))
        for i in range(10)
    ]
    if touch:
        session = page.context.new_cdp_session(page)
        dispatch(session, "touchStart", positions[:1])
        for pos in positions[1:]:
            dispatch(session, "touchMove", [pos])
        dispatch(session, "touchEnd", [])
        session.detach()
    else:
        page.mouse.move(*positions[0])
        page.mouse.down()
        for pos in positions[1:]:
            page.mouse.move(*pos)
        page.mouse.up()
        page.mouse.move(1, 1)
    settled(page)
    final = angles(canvas)
    assert all(abs(a - b) > 0.01 for a, b in zip(initial, final)), (initial, final)
    after = Image.open(BytesIO(canvas.screenshot())).convert("RGB")
    delta = ImageChops.difference(before, after).convert("L")
    changed = sum(delta.histogram()[12:]) / (delta.width * delta.height)
    assert changed > 0.015, changed
    return initial, final, round(100 * changed, 2)


def pick(page, touch, start, counts):
    """Sample real rendered columns rather than dispatching a synthetic click."""
    slider = page.locator(SLIDER)
    previous = slider.input_value()
    box = page.locator(LIVE).bounding_box()
    for fx in (0.5, 0.62, 0.4, 0.3, 0.7):
        for fy in (0.5, 0.58, 0.42, 0.65, 0.35):
            x = box["x"] + fx * box["width"]
            y = box["y"] + fy * box["height"]
            if touch:
                page.touchscreen.tap(x, y)
            else:
                page.mouse.move(x, y)
            settled(page)
            if slider.input_value() != previous:
                return reading(page, start, counts, int(slider.input_value()))
    raise AssertionError("Cannot inspect a day on the 3D map")


def tour(page, out, width, root):
    touch = width < 768
    mode = "touch" if touch else "mouse"
    loc = page.locator
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:256]) if m.type == "error" else None)
    page.set_default_timeout(12000)

    def shot(name):
        settled(page)
        assert loc("#main").evaluate("e => e.scrollWidth <= e.clientWidth + 1")
        page.screenshot(path=out / f"{width}-{name}.jpg", quality=95)

    page.goto(root + "fr/#activity")
    page.evaluate("document.fonts.ready")
    view(page, "chapter", "activity")
    canvas = loc(LIVE)
    canvas.wait_for()
    if not touch:
        activate(loc("#motion"), mode)
    loc("html[data-paused]").wait_for(state="attached")
    settled(page)
    start, counts = calendar(page)
    last = start + timedelta(days=len(counts) - 1)
    info = {"last": last.isoformat(), "total": sum(counts)}
    shot("initial")
    slider = loc(SLIDER)
    info["peak"] = reading(page,start,counts,counts.index(max(counts)))
    slider.press("Shift+ArrowLeft")
    settled(page)
    assert angles(canvas)[0] > 0.53
    activate(loc("[data-reset]"), mode)
    slider.press("Home")
    reading(page, start, counts, 0)
    slider.press("End")
    reading(page, start, counts, len(counts) - 1)
    slider.press("ArrowLeft")
    reading(page, start, counts, len(counts) - 2)
    activate(loc('[data-step="1"]'), mode)
    reading(page, start, counts, len(counts) - 1)
    activate(loc('[data-step="-1"]'), mode)
    reading(page, start, counts, len(counts) - 2)
    info["picked"] = pick(page, touch, start, counts)
    initial, turned, info["redrawnPercent"] = rotate(page, touch)
    shot("orbit")

    # Preserve the map through the same language swap used by the other chapters.
    slider.press("Home")
    slider.press("ArrowRight")
    for lang in ("en", "es", "fr"):
        activate(loc(f".languages [data-lang={lang}]"), mode)
        loc(f"html[lang={lang}]").wait_for(state="attached")
        canvas.wait_for()
        settled(page)
        assert angles(canvas) == turned, (turned, angles(canvas))
        info[lang] = reading(page, start, counts, 1)
    activate(loc("[data-reset]"), mode)
    settled(page)
    assert angles(canvas) == initial

    # The expanded chart is another view of the same selected period and camera.
    activate(loc("[data-expand]"), mode)
    dialog = loc("dialog.sky-space[open]")
    dialog.wait_for()
    canvas.wait_for()
    assert dialog.locator(".activity").is_visible()
    # The bitmap and projected labels must fit the new view in the first frame.
    assert canvas.evaluate("""c => {
        const dpr = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
        return c.width === Math.round(c.clientWidth * dpr) &&
               c.height === Math.round(c.clientHeight * dpr);
    }""")
    assert dialog.evaluate("e => e.scrollHeight <= e.clientHeight + 1")
    assert dialog.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
    shot("expanded")
    # Start on a date with activity, then inspect a different projected face.
    # An expanded desktop chart shows the reading next to the selected column.
    assert loc(".day-reading").is_visible() or loc(".sky-tip").is_visible()
    # Map zoom is local to this chart and should leave the sculpture alone.
    box = canvas.bounding_box()
    cx, cy = box["x"]+box["width"]/2, box["y"]+box["height"]/2
    if touch:
        session=page.context.new_cdp_session(page)
        dispatch(session,"touchStart",[(cx-25,cy),(cx+25,cy)])
        for move in [32,45,58]:
            dispatch(session,"touchMove",[(cx-move,cy),(cx+move,cy)])
        dispatch(session,"touchEnd",[])
        session.detach()
    else:
        page.mouse.move(cx,cy)
        page.keyboard.down("Control")
        page.mouse.wheel(0,-150)
        page.keyboard.up("Control")
    page.wait_for_function("Number(document.querySelector('.activity__canvas').dataset.zoom)>1.1")
    info["zoom"] = float(canvas.get_attribute("data-zoom"))
    activate(loc("[data-reset]"), mode)
    settled(page)
    assert float(canvas.get_attribute("data-zoom")) == 1
    _, turned, _ = rotate(page, touch)
    page.keyboard.press("Escape")
    dialog.wait_for(state="detached")
    view(page, "chapter", "activity")
    canvas.wait_for()
    assert angles(canvas) == turned
    activate(loc("[data-reset]"), mode)

    info["periods"] = {}
    years = loc('.activity [data-range]:not([data-range="last"])').all()
    assert years
    for button in years:
        year = int(button.get_attribute("data-range"))
        activate(button, mode)
        assert button.get_attribute("aria-pressed") == "true"
        first, days = calendar(page)
        assert first + timedelta(days=len(days) - 1) == min(last, date(year, 12, 31))
        info["periods"][year] = len(days)
        if len(days) == 366:
            # Cross 29 February using the real keyboard handler.
            slider.press("Home")
            slider.press("ArrowRight")
            slider.evaluate("""el => {
                el.valueAsNumber = 58;
                el.dispatchEvent(new Event('input', {bubbles:true}));
            }""")
            reading(page, first, days, 58)
            slider.press("ArrowRight")
            info["leap"] = reading(page, first, days, 59)
            slider.press("ArrowRight")
            reading(page, first, days, 60)

    # Lose only the skyline. The surrounding sculpture must keep running.
    activate(years[0], mode)
    first, days = calendar(page)
    canvas.evaluate("""c => {window.lostGL=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.lostGL.loseContext()}""")
    loc(".activity__stage[data-live]").wait_for(state="detached")
    poster = loc(".activity__poster svg")
    poster.wait_for()
    assert poster.locator("rect").count() == len(days)
    slider.press("Home")
    info["fallback"] = reading(page, first, days, 0)
    activate(loc('[data-range="last"]'), mode)
    assert poster.locator("rect").count() == len(counts)
    view(page, "chapter", "activity")
    shot("fallback")
    canvas = loc("canvas.activity__canvas")
    canvas.evaluate("c => window.lostGL.restoreContext()")
    page.wait_for_selector(LIVE)
    settled(page)
    info["restored"] = reading(page,start,counts,counts.index(max(counts)))
    assert info["restored"] == info["peak"]
    assert not errors, errors
    return info


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", type=local_url, default="http://localhost:3000/")
    parser.add_argument("--out", type=Path, required=True)
    opt = parser.parse_args()
    opt.out.mkdir(parents=True, exist_ok=False)
    report = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
        )
        for width, height in SCREENS:
            mobile = width < 768
            page = browser.new_page(
                viewport={"width": width, "height": height},
                has_touch=mobile, is_mobile=mobile, timezone_id="Pacific/Honolulu",
                reduced_motion="reduce" if mobile else "no-preference",
            )
            try:
                report[width] = tour(page, opt.out, width, opt.preview)
            except Exception:
                page.screenshot(path=opt.out / f"{width}-failure.png")
                raise
            finally:
                page.close()
            (opt.out / "report.json").write_text(
                json.dumps(report, ensure_ascii=False, indent=2) + "\n"
            )
            print(width, "PASS", report[width], flush=True)
        browser.close()


if __name__ == "__main__":
    main()
