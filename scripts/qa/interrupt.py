"""Release a moving lift, reverse it twice, and check its actual browser clock."""
from argparse import ArgumentParser
import datetime
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
from explore import local_url


def exercise(browser, url, w, h):
    page = browser.new_page(viewport={"width":w,"height":h}, device_scale_factor=1)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    origin = datetime.datetime(2026,1,1,tzinfo=datetime.timezone.utc)
    page.clock.install(time=origin)
    page.clock.pause_at(origin+datetime.timedelta(seconds=3))
    page.goto(url+"?q=low&seed=63")
    page.wait_for_load_state("networkidle")
    page.evaluate("document.fonts.ready")
    page.clock.run_for(240)
    samples = []

    def advance(frames, event=""):
        for i in range(frames):
            page.clock.fast_forward(17)
            state = page.evaluate("""() => {
              const {speed,travel,p,progress,atlas}=coreStats;
              return {speed,travel,p,progress,atlas,hash:location.hash};
            }""")
            if i==0 and event:
                state["event"]=event
            samples.append(state)

    box=page.locator("#seed").bounding_box()
    x,y=box["x"]+box["width"]*.5,box["y"]+box["height"]*.5
    page.mouse.move(x,y)
    page.mouse.down()
    page.clock.run_for(380)
    assert page.locator("html[data-lifting]").count()
    for i in range(1,34):
        page.mouse.move(x,y-.22*h*i/33)
        advance(1)
    a=samples[-1]
    page.mouse.up()
    advance(1,"release")
    b=samples[-1]
    assert b["hash"]=="#core" and b["travel"]>a["travel"]
    assert a["speed"]>0 and abs(a["speed"]-b["speed"])<.05
    advance(13)
    for n, label, sign in ((32,"reverse",-1),(32,"resume",1)):
        prior=samples[-1]
        if label=="reverse":
            page.keyboard.press("Escape")
        else:
            page.locator("#seed").focus()
            page.keyboard.press("Enter")
        advance(1,label)
        after=samples[-1]
        assert prior["speed"]*after["speed"]>0
        assert abs(prior["speed"]-after["speed"])<.05
        advance(n)
        assert sign*samples[-1]["speed"]>0
    page.clock.run_for(3700)
    advance(1,"settled")
    assert samples[-1]["atlas"]==1 and samples[-1]["progress"]==1
    assert not errors,errors
    page.close()
    return samples


if __name__=="__main__":
    cli=ArgumentParser(description=__doc__)
    cli.add_argument("--dev",type=local_url,default="http://localhost:5173/")
    cli.add_argument("--out",required=True,type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader"])
        report={w:exercise(browser,args.dev,w,h) for w,h in [(1280,800),(390,844)]}
        browser.close()
    with args.out.open("x") as f:
        json.dump(report,f,indent=2)
