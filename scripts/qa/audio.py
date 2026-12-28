"""Listen at the Web Audio source nodes while exercising real portfolio controls."""

import argparse
import shutil

from explore import local_url
from playwright.sync_api import sync_playwright


# Keep the release bundle untouched. All samples must actually decode and start.
LISTEN = """
(() => {
  window.clips = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.audioContext = this.context;
    clips.push({
      offset: this.loop ? -1 : args[1],
      at: performance.now(), length: this.buffer.duration
    });
    return start.apply(this,args);
  };
})();
"""


def open_page(browser, url, touch=False):
    page = browser.new_page(
        viewport={"width": 390, "height": 844} if touch else {"width": 1200, "height": 760},
        has_touch=touch,
        reduced_motion="reduce",
    )
    page.set_default_timeout(12000)
    page.add_init_script(LISTEN)
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url) if "/audio/" in r.url else None)
    page.goto(url)
    page.wait_for_selector("html.core-active #audio-toggle")
    assert not requests
    return page, errors, requests


def check_desktop(browser, url):
    page, errors, requests = open_page(browser, url + "fr/")
    page.mouse.move(165, 380)
    page.mouse.move(790, 380, steps=6)
    assert not requests and not page.evaluate("clips.length")
    page.locator("#seed").press("Enter")
    page.wait_for_function("clips.length >= 2 && audioContext.state === 'running'")
    assert sorted(page.evaluate("clips.map(c => c.offset)")) == [-1, 6]
    assert page.evaluate("Math.abs(clips.find(c => c.offset === -1).length - 56) < .07")
    page.wait_for_timeout(600)
    page.mouse.move(30, 200)
    page.mouse.move(35, 560, steps=8)
    assert page.evaluate("clips.length") == 2, "Empty margin triggered a sound"
    page.mouse.move(30, 380)
    page.mouse.move(1160, 380, steps=30)
    page.wait_for_function("clips.some(c => c.offset >= 10)")
    wires = page.evaluate("clips.filter(c => c.offset >= 10)")
    assert all(b["at"] - a["at"] >= 450 for a, b in zip(wires, wires[1:]))
    for key, offset in [
        ("track-record", 0), ("work", 1), ("side-projects", 3),
        ("certifications", 5), ("activity", 4), ("infra", 2),
    ]:
        page.locator(f"[data-chapter={key}]").press("Enter")
        page.wait_for_function("n => clips.at(-1).offset === n", arg=offset)
        if key == "work":
            page.locator("#stones [data-item='4']").press("Enter")
            page.wait_for_function("clips.at(-1).offset === 4")
        page.locator("#back").press("Enter")
    page.locator("#portrait").press("Enter")
    page.wait_for_function("clips.at(-1).offset === 6")
    page.locator("#return-core").press("Enter")
    assert page.evaluate("clips.slice(-2).every(c => c.offset === 6)")
    page.locator(".languages [data-lang=es]").click()
    page.wait_for_selector("html[lang=es] #audio-toggle[aria-pressed=true]")
    assert page.locator("#audio-toggle").get_attribute("title") == "Silenciar"
    assert page.evaluate("clips.filter(c => c.offset === -1).length") == 1
    page.evaluate("""() => {
      Object.defineProperty(document, 'hidden', {configurable:true, value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function("audioContext.state === 'suspended'")
    page.evaluate("""() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function("audioContext.state === 'running'")
    page.locator("#audio-toggle").press("Space")
    page.wait_for_function("audioContext.state === 'suspended'")
    count = page.evaluate("clips.length")
    page.mouse.move(35, 380, steps=12)
    page.locator("#portrait").click()
    assert page.evaluate("clips.length") == count
    page.reload()
    page.wait_for_selector("#audio-toggle[aria-pressed=false]")
    page.locator("#return-core").click()
    assert not page.evaluate("clips.length") and len(requests) == 2
    page.locator("#audio-toggle").click()
    page.wait_for_function("clips.some(c => c.offset === -1) && audioContext.state === 'running'")
    assert not errors, errors
    print("PASS · piano, seven stones, wire, language, visibility, mute and reload", flush=True)
    page.close()


def check_touch(browser, url):
    page, errors, _ = open_page(browser, url + "fr/#core", True)
    page.wait_for_selector("#atlas button")
    session = page.context.new_cdp_session(page)

    def send(kind, x=None):
        session.send("Input.dispatchTouchEvent", {
            "type": kind, "touchPoints": [] if x is None else [{"x": x, "y": 416}]
        })

    send("touchStart", 25)
    for x in range(35, 351, 12):
        send("touchMove", x)
    send("touchEnd")
    page.wait_for_function("clips.some(c => c.offset >= 10)")
    assert not page.evaluate("clips.some(c => c.offset >= 0 && c.offset < 10)")
    page.locator("#portrait").tap()
    page.wait_for_function("location.hash === '#profile' && clips.some(c => c.offset === 6)")
    # The music may finish decoding after the tap. A single tap must still
    # produce exactly one stone strike, even if a native click follows.
    page.wait_for_function("clips.some(c => c.offset === -1)")
    assert page.evaluate("clips.filter(c => c.offset >= 0 && c.offset < 10).map(c => c.offset)") == [6]
    assert not errors, errors
    print("PASS · first touch sweep and tap", flush=True)
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--preview", type=local_url, default="http://localhost:3000/")
    options = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--autoplay-policy=user-gesture-required"],
        )
        check_touch(browser, options.preview)
        check_desktop(browser, options.preview)
        browser.close()
