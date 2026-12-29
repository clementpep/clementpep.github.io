"""Exercise the standalone export offline, including language and photo changes."""

import shutil
import sys
from pathlib import Path

from playwright.sync_api import Error as BrowserError
from playwright.sync_api import sync_playwright


def exercise(browser, path, w, h):
    errors = []

    def create():
        page = browser.new_page(
            viewport={"width": w, "height": h}, reduced_motion="reduce"
        )
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "console",
            lambda m: errors.append(m.text[:220]) if m.type == "error" else None,
        )
        page.on(
            "request",
            lambda r: errors.append(r.url[:125]) if r.url.startswith("http") else None,
        )
        page.context.set_offline(True)
        return page

    p = create()
    try:
        p.goto(path.as_uri())
        via = "file"
    except BrowserError as exc:
        if "ERR_BLOCKED_BY_ADMINISTRATOR" not in str(exc):
            raise
        print(w, "Local file navigation restricted. Checking identical HTML in memory.")
        p.close()
        p = create()
        p.set_content(path.read_text())
        via = "memory"
    try:
        p.wait_for_selector("#seed", timeout=17000)
        p.evaluate("document.fonts.ready")
        p.locator("#seed").click()
        p.wait_for_selector(".facet")
        p.locator("[data-chapter=track-record]").click()
        marks = p.locator("#track-record .client-marks img")
        assert marks.count() == 4
        marks.evaluate_all("logos => Promise.all(logos.map(logo => logo.decode()))")
        assert p.locator(".duration time").evaluate_all(
            "times => times.map(t => t.dateTime)"
        ) == ["PT1H", "PT5M"]
        p.locator("[data-case=procurement] .enlarge").click()
        p.locator("#viewer img").evaluate("el=>el.decode()")
        assert "purchase request" in p.locator("#view-title").inner_text().lower()
        p.keyboard.press("Escape")
        p.locator("#back").click()
        p.locator("[data-chapter=work]").click()
        assert p.locator("#work .highlights dd").all_text_contents() == ["0 → 150", "≈50"]
        p.locator("#stage button[data-item]").nth(1).click()
        p.locator("label[for=snetor-route-C]").click()
        assert p.locator("#snetor-route-C-note").is_visible()
        p.locator("#stage button[data-item]").nth(5).click()
        assert p.locator(".card[data-active] details[open]").count() == 1
        print(
            w,
            via,
            p.evaluate("location.hash"),
            p.locator(".card[data-active] h3").inner_text(),
            flush=True,
        )
        p.locator("#back").click()
        p.locator("[data-chapter=activity]").click()
        p.wait_for_selector(".activity__stage[data-live] canvas[data-yaw]")
        day = p.locator("#daily-chart input")
        assert day.get_attribute("max") == "364"
        day.press("Home")
        day.press("ArrowRight")
        assert day.input_value() == "1"
        p.locator("[data-expand]").click()
        p.wait_for_selector("dialog.sky-space[open] canvas[data-yaw]")
        p.keyboard.press("Escape")
        p.locator(".sky-space[open]").wait_for(state="detached")
        p.locator("#back").click()
        p.locator("[data-chapter=side-projects]").click()
        p.locator("#side-projects .enlarge").first.click()
        p.locator("#viewer img").evaluate("el=>el.decode()")
        p.locator("#viewer [data-next]").click()
        p.locator("#viewer img").evaluate("el=>el.decode()")
        assert "What precautions can I take?" in p.locator("#view-title").inner_text()
        p.locator(".view-lang button[data-lang=fr]").click()
        p.wait_for_selector("html[lang=fr]")
        assert "Quelles précautions prendre ?" in p.locator("#view-title").inner_text()
        p.locator("#viewer img").evaluate("el=>el.decode()")
        p.locator(".view-lang button[data-lang=es]").click()
        p.wait_for_selector("html[lang=es]")
        assert "¿Qué precauciones puedo tomar?" in p.locator("#view-title").inner_text()
        p.locator("#viewer [data-next]").click()
        p.locator("#viewer [data-photo]").click()
        p.locator("#viewer img").evaluate("el=>el.decode()")
        p.keyboard.press("Escape")
        p.locator("#back").click()
        p.locator("#portrait").click()
        p.locator(".headshot").evaluate("el=>el.decode()")
        assert (
            p.locator("#contact a").get_attribute("href")
            == "mailto:clement.peponnet@gmail.com"
        )
        p.locator(".languages [data-lang=en]").click()
        p.wait_for_selector("html[lang=en]")
        assert p.locator("#contact").is_visible()
        assert not errors, errors[:4]
        print(w, "OK offline, no network requests", flush=True)
    finally:
        print("errors", errors[:3], flush=True)
        p.close()


if __name__ == "__main__":
    path = Path(sys.argv[1]).resolve() / "Portfolio.html"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
        )
        for w, h in [(1280, 800), (390, 844), (320, 640)]:
            exercise(browser, path, w, h)
        browser.close()
