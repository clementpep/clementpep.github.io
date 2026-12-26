"""Reproduce a recenter interrupted after one full turn in the open network."""
import argparse
import datetime
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
from explore import local_url


def capture(browser, args, w, h):
    page = browser.new_page(viewport={"width":w, "height":h}, device_scale_factor=1)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    origin = datetime.datetime(2026,1,1,tzinfo=datetime.timezone.utc)
    page.clock.install(time=origin)
    page.clock.pause_at(origin+datetime.timedelta(seconds=3))
    page.goto(args.url+"?q=low&seed=63#core")
    page.wait_for_load_state("networkidle")
    page.evaluate("document.fonts.ready")
    page.clock.run_for(240)
    page.locator("#portrait").focus()
    for _ in range(26):
        page.keyboard.press("ArrowRight")
    for _ in range(38):
        page.clock.fast_forward(47)
    yaw = float(page.locator("#stage").get_attribute("data-yaw"))
    assert abs(yaw-6.24)<.01, yaw
    page.keyboard.press("Home")
    page.clock.run_for(150)
    page.keyboard.press("Escape")
    assert page.evaluate("location.hash")=="#top"
    samples = []
    for i in range(120):
        page.clock.fast_forward(17)
        samples.append(page.evaluate("""() => ({
            yaw: +document.querySelector('#stage').dataset.yaw,
            atlas: window.coreStats?.atlas,
            progress: window.coreStats?.progress
        })"""))
        if i in (0, 29, 42, 54, 65, 75, 96, 119):
            page.screenshot(path=args.out/f"{w}-{i:03}.png")
    page.close()
    assert not errors,errors
    return dict(start=yaw, peak=max(abs(s["yaw"]) for s in samples), samples=samples)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--url",type=local_url,default="http://localhost:5173/")
    cli.add_argument("--out",required=True,type=Path)
    cli.add_argument("--baseline",action="store_true",help="Require reproduction of the unwanted extra turn")
    args=cli.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader"])
        report={w:capture(browser,args,w,h) for w,h in [(1280,800),(390,844)]}
        browser.close()
    with (args.out/"report.json").open("x") as f:
        json.dump(report,f,indent=2)
    for width,r in report.items():
        print(width,r["start"],r["peak"])
        if args.baseline:
            assert r["peak"]>6
        else:
            assert r["peak"]<.05 and r["samples"][-1]["yaw"]==0
