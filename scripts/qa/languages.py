"""Exercise all three static language URLs and the live switch through the sculpture."""

import argparse
import json
import shutil
from pathlib import Path
from urllib.parse import urlparse

from explore import SCREENS, activate, chapter_button, local_url, settled, view
from playwright.sync_api import sync_playwright

PATH = {"en": "/", "es": "/es/", "fr": "/fr/"}
NEXT = {"en": "es", "es": "fr", "fr": "en"}
LABELS = {
    "fr": ("Directeur IA", "Profil", "Explorer le cœur", "Certifications"),
    "en": ("Head of AI", "Profile", "Explore the core", "Certifications"),
    "es": ("Director de IA", "Perfil", "Explora el núcleo", "Certificaciones"),
}


def language(page, lang):
    """Metadata and the visible reader must change together."""
    page.locator(f'html[lang="{lang}"]').wait_for(state="attached")
    role, profile, guide, cert = LABELS[lang]
    assert urlparse(page.url).path == PATH[lang], page.url
    assert (
        role in page.title()
        and role in page.locator("#top .hero__eyebrow").text_content()
    )
    assert page.locator("#certifications-title").text_content().endswith(cert)
    assert (
        page.locator(".languages [aria-current=true]").get_attribute("data-lang")
        == lang
    )
    for code, path in PATH.items():
        alternate = page.locator(
            f'link[rel=alternate][hreflang="{code}"]'
        ).get_attribute("href")
        assert urlparse(alternate).path == path
        if code == lang:
            assert alternate == page.locator("link[rel=canonical]").get_attribute(
                "href"
            )
            assert alternate == page.locator('[property="og:url"]').get_attribute(
                "content"
            )
    address = page.locator("#top #contact a")
    assert address.get_attribute("href") == "mailto:clement.peponnet@gmail.com"
    assert address.text_content().strip() == "clément.peponnet@gmail.com"
    assert page.locator("#top .headshot").get_attribute("alt") == "Clément Peponnet"
    assert page.locator("article[data-case]:not(.work-report)").count() == 16
    assert page.locator("#work .work-report").count() == 3
    assert page.locator("#track-record .highlights dd").all_text_contents() == ["≈10", "4"]
    assert page.locator("#track-record .client-marks img").count() == 4
    first = page.locator("#track-record .feature").first
    assert first.get_attribute("data-case") == "procurement"
    assert {"fr": "80 ETP", "en": "80 FTEs", "es": "80 ETC"}[lang] in first.text_content()
    assert page.locator("#work .highlights dd").all_text_contents() == ["0 → 150", "≈50"]
    if page.locator("html.core-active").count():
        assert page.locator("#portrait b").text_content() == profile
        assert page.locator("#how-title").text_content() == guide
        assert page.locator("#atlas button[data-chapter]").count() == 6
        assert (
            page.locator("#atlas [data-chapter=certifications] b").text_content()
            == cert
        )
        assert page.evaluate("document.body.scrollWidth <= innerWidth + 1")


def fallback(browser, root, lang, scripts):
    page = browser.new_page(
        java_script_enabled=scripts,
        reduced_motion="reduce",
        viewport={"width": 390, "height": 844},
    )
    if scripts:
        page.add_init_script("HTMLCanvasElement.prototype.getContext = () => null")
    page.set_default_timeout(20000)
    page.goto(root + PATH[lang] + "#work")
    if scripts:
        page.locator("html.no-core").wait_for(state="attached")
    language(page, lang)
    page.locator("#work [data-case=pim] summary").click()
    assert page.locator("#work [data-case=pim] details[open]").count() == 1
    other = NEXT[lang]
    target = page.locator(f".languages [data-lang={other}]")
    assert urlparse(target.get_attribute("href")).path == PATH[other]
    target.click()
    language(page, other)
    if scripts:
        assert urlparse(page.url).fragment == "work"
        assert page.locator("#work [data-case=pim] details[open]").count() == 1
    page.close()


def tour(browser, root, out, w, h, start):
    mobile = w <= 768
    mode = "touch" if mobile else "mouse"
    page = browser.new_page(
        viewport={"width": w, "height": h}, has_touch=mobile, reduced_motion="reduce"
    )
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console", lambda m: errors.append(m.text[:256]) if m.type == "error" else None
    )
    page.goto(root + PATH[start] + "#work")
    page.evaluate("document.fonts.ready")
    view(page, "chapter", "work")
    language(page, start)
    canvas = page.locator("#stage canvas").element_handle()
    other = NEXT[start]
    third = NEXT[other]
    result = {"direct": start}
    loc = page.locator

    def change(to, gallery=False):
        before = page.evaluate("location.hash")
        control = loc(
            f"#viewer .view-lang button[data-lang={to}]"
            if gallery
            else f".languages [data-lang={to}]"
        )
        assert control.get_attribute("data-lang") == to
        activate(control, mode)
        language(page, to)
        settled(page)
        assert page.evaluate("location.hash") == before
        assert canvas.evaluate('e=>e===document.querySelector("#stage canvas")')
        if gallery:
            assert loc("#viewer").is_visible()
            loc("#viewer img").evaluate("img=>img.decode()")
            assert (
                loc("#viewer .view-lang [aria-current=true]").get_attribute("data-lang")
                == to
            )

    def picture(name):
        if w in (390, 1440):
            page.screenshot(path=out / f"{w}-{name}.jpg", quality=94)

    picture("snetor-" + start)
    activate(loc('#stones [data-item="1"]'), mode)
    settled(page)
    choice = loc("#snetor-route-C")
    if mobile:
        loc('label[for="snetor-route-C"]').tap()
    else:
        loc(".priority-map input:checked").press("ArrowRight")
    assert choice.is_checked()
    change(other)
    assert choice.is_checked() and loc("#snetor-route-C-note").is_visible()
    picture("audit-" + other)
    change(start)
    assert choice.is_checked()
    result["audit"] = "PASS"
    activate(loc('#stones [data-item="2"]'), mode)
    settled(page)
    assert loc(".delivery-path li").count() == 4
    picture("fde-" + start)
    stone = loc('#stones [data-item="4"]')
    card = loc("#work [data-case=pim]")
    activate(stone, mode)
    settled(page)
    before = card.bounding_box()["y"]
    activate(card.locator(".enlarge"), mode)
    change(third, gallery=True)
    change(other, gallery=True)
    diagram = "/studies/" + (other + "/" if other != "en" else "") + "pim.svg"
    assert loc("#viewer img").get_attribute("src").endswith(diagram)
    assert loc("#viewer img").get_attribute("alt") == card.locator("img").get_attribute(
        "alt"
    )
    assert (
        loc("#view-title").inner_text()
        == card.locator("h3").inner_text()
        == stone.get_attribute("title")
    )
    picture("pim-" + other)
    page.keyboard.press("Escape")
    loc("#viewer").wait_for(state="hidden")
    assert stone.get_attribute("aria-pressed") == "true"
    assert card.get_attribute("data-active") is not None
    assert card.locator("details[open]").count() == 1
    # Closing the dialog hides it immediately. Its queued close event
    # restores focus to the newly translated button on the next frame.
    page.wait_for_function(
        """() => document.activeElement.matches('#work [data-case=pim] .enlarge')""",
        timeout=2000,
    )
    assert card.locator(".enlarge").evaluate("e=>document.activeElement===e")
    delta = abs(card.bounding_box()["y"] - before)
    assert delta <= 2, delta
    result.update(pim=diagram, shiftPx=delta)
    change(start)
    assert (
        stone.get_attribute("aria-pressed") == "true"
        and card.locator("details[open]").count()
    )
    activate(loc("#back"), mode)
    view(page, "atlas")
    activate(loc("#near"), mode)
    page.wait_for_function('document.querySelector("#origin").textContent!=="100%"')
    zoom = loc("#origin").inner_text()
    change(other)
    assert loc("#origin").inner_text() == zoom
    activate(loc("#origin"), mode)
    activate(loc("#guide"), mode)
    loc("#how").wait_for()
    assert loc("#how-title").inner_text() == LABELS[other][2]
    page.keyboard.press("Escape")
    loc("#how").wait_for(state="hidden")
    result["zoom"] = zoom
    activate(chapter_button(page, "side-projects"), mode)
    view(page, "chapter", "side-projects")
    activate(loc("[data-case=sentinel] .enlarge"), mode)
    loc("#viewer").wait_for()
    activate(loc("#viewer [data-next]"), mode)
    assert loc("#viewer img").get_attribute("src").endswith("hackathon.svg")
    activate(loc("#viewer [data-next]"), mode)
    activate(loc("#viewer [data-photo]"), mode)
    change(start, gallery=True)
    assert loc("#viewer img").get_attribute("src").endswith("engie-meet.jpg")
    assert loc("#viewer .view-pages span").text_content() == "3 / 4"
    picture("engie-" + start)
    activate(loc("#viewer [data-photo]"), mode)
    assert loc("#viewer img").get_attribute("src").endswith("engie-team.jpg")
    activate(loc("#viewer [data-next]"), mode)
    assert loc("#viewer img").get_attribute("src").endswith("engie.svg")
    activate(loc("#viewer .view-close"), mode)
    result["hackathons"] = "PASS"
    activate(loc("#back"), mode)
    view(page, "atlas")
    activate(chapter_button(page, "activity"), mode)
    view(page, "chapter", "activity")
    period = loc('[data-range="2025"]')
    activate(period, mode)
    change(other)
    assert period.get_attribute("aria-pressed") == "true"
    assert loc("#period-2025").is_visible()
    slider = loc("#period-2025 input")
    slider.press("Home")
    slider.press("ArrowRight")
    assert slider.input_value() == "1"
    assert loc("#period-2025 li").nth(1).get_attribute("data-point") is not None
    assert slider.get_attribute("aria-valuetext") == loc("#period-2025 li").nth(
        1
    ).get_attribute("title")
    picture("activity-" + other)
    result["activity"] = slider.get_attribute("aria-valuetext")
    page.go_back()
    view(page, "atlas")
    language(page, start)
    page.go_forward()
    view(page, "chapter", "activity")
    language(page, other)
    assert period.get_attribute("aria-pressed") == "true"
    activate(loc("#back"), mode)
    view(page, "atlas")
    activate(chapter_button(page, "profile"), mode)
    view(page, "chapter", "profile")
    for lang in (other, third, start):
        if lang != other:
            change(lang)
        assert loc("#top .figure").count() == 6
        portrait = loc("#top .headshot")
        portrait.evaluate("img=>img.decode()")
        assert portrait.evaluate(
            "img=>img.naturalWidth===460 && img.naturalHeight===460"
        )
        for element in (portrait, loc("#top #contact a")):
            bounds = element.bounding_box()
            assert bounds and 0 <= bounds["x"] <= w - bounds["width"] + 1, bounds
            assert 0 <= bounds["y"] <= h - bounds["height"] + 1, bounds
        picture("profile-" + lang)
    result["portrait"] = result["email"] = "PASS"
    activate(loc("#back"), mode)
    view(page, "atlas")
    activate(chapter_button(page, "certifications"), mode)
    view(page, "chapter", "certifications")
    for lang in ("fr", "es", "en"):
        if page.locator("html").get_attribute("lang") != lang:
            change(lang)
        courses = loc("#certifications .course")
        assert courses.count() == 5
        assert courses.all_text_contents()[:2] == [
            "Claude Code 101",
            "Claude Code in Action",
        ]
        assert loc("#main").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        picture("certifications-" + lang)
    result["courses"] = "PASS"
    assert not errors, errors
    page.close()
    return dict(result, history="PASS", profile="PASS", errors=errors)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", type=local_url, default="http://localhost:3000/")
    parser.add_argument("--out", type=Path, required=True)
    opt = parser.parse_args()
    root = opt.preview.rstrip("/")
    opt.out.mkdir(parents=True, exist_ok=False)
    report = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
        )
        for lang in PATH:
            for scripts in (False, True):
                fallback(browser, root, lang, scripts)
                report[("no-webgl-" if scripts else "static-") + lang] = "PASS"
        for i, (w, h) in enumerate(SCREENS):
            report[w] = tour(browser, root, opt.out, w, h, ("es", "en", "fr", "es")[i])
            print(w, report[w], flush=True)
            (opt.out / "report.json").write_text(
                json.dumps(report, indent=2, ensure_ascii=False) + "\n"
            )
        browser.close()
    print("PASS", len(SCREENS), "sizes and all three static URLs")


if __name__ == "__main__":
    main()
