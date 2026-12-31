"""Check the direct paths, shared project anchors and a delayed 3D scene."""
import argparse
import shutil

from playwright.sync_api import sync_playwright
from explore import local_url


def tour(browser, base, lang, width, height):
    page = browser.new_page(
        viewport=dict(width=width, height=height),
        reduced_motion="reduce",
        has_touch=width < 700,
        permissions=["clipboard-read", "clipboard-write"],
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(20000)
    page.add_init_script("window.print = () => window.printed = true")
    page.goto(base + (lang + "/" if lang != "en" else ""))
    loc = page.locator
    page.wait_for_selector("html.core-active, html.no-core", state="attached")
    assert loc("html.core-active").count(), (page.url, errors)

    def choose(selector):
        item = loc(selector)
        if width < 700:
            item.tap()
        else:
            item.press("Enter")

    choose("#direct-contact")
    assert loc("#contact a").text_content().strip() == "clement.peponnet@gmail.com"
    choose("#top [data-print]")
    assert page.evaluate("window.printed")
    page.go_back()
    choose(".choices [data-projects]")
    assert loc("#project-index details a").count() == 19
    choose("#project-index .featured [href='#case-fde']")
    loc("#case-fde[data-active]").wait_for()
    choose("#chapter-tools [data-projects]")
    choose("#project-index [href='#case-pim-agents']")
    loc("#case-pim-agents[data-active]").wait_for()
    assert page.url.endswith("#case-pim-agents")
    choose("#share-case")
    page.wait_for_function("document.querySelector('.copy-feedback').textContent.length > 0")
    assert page.evaluate("navigator.clipboard.readText()") == page.url
    page.reload()
    loc("#case-pim-agents[data-active]").wait_for()
    other = "es" if lang == "fr" else "fr"
    choose(f".languages [data-lang={other}]")
    loc(f"html[lang={other}] #case-pim-agents[data-active]").wait_for()
    assert loc("meta[property='og:image']").get_attribute("content").endswith(f"/{other}.jpg")
    assert loc("#main").evaluate("el => el.scrollWidth <= el.clientWidth")
    choose("#chapter-tools [data-projects]")
    choose("#project-index a[href^='?view=read']")
    loc("html.no-core").wait_for(state="attached")
    assert page.url.endswith("?view=read#case-pim-agents")
    page.wait_for_function("document.querySelector('#case-pim-agents').getBoundingClientRect().top < innerHeight")
    assert not page.evaluate("performance.getEntriesByType('resource').some(e => /scene-.*js/.test(e.name))")
    assert not errors, errors
    page.close()
    print("PASS", lang, width, flush=True)


def delayed(browser, base):
    page = browser.new_page(reduced_motion="reduce")
    pending = []
    page.route("**/scene-*.js", lambda route: pending.append(route))
    page.goto(base + "fr/", wait_until="domcontentloaded")
    page.wait_for_selector("html:not(.assembling) #contact a")
    assert pending, "Use a production build"
    before = page.evaluate("""() => {
      document.querySelector('#track-record').scrollIntoView({behavior:'instant'});
      return scrollY;
    }""")
    pending[0].continue_()
    page.wait_for_selector("html.no-core", state="attached")
    page.wait_for_timeout(300)
    assert before > 0 and abs(page.evaluate("scrollY") - before) < 2
    page.close()
    print("PASS delayed scene")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", type=local_url, default="http://localhost:4173/")
    base = parser.parse_args().preview.rstrip("/") + "/"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"]
        )
        for params in [("fr", 390, 844), ("en", 1366, 768), ("es", 320, 568)]:
            tour(browser, base, *params)
        delayed(browser, base)
        browser.close()
