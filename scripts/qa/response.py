"""Film only the response to a moving pointer, with ambient time held still."""
import datetime
import math
from pathlib import Path
import shutil
import subprocess
import sys

from playwright.sync_api import sync_playwright


def isolate(page, target):
    base = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
    page.clock.install(time=base)
    page.clock.pause_at(base + datetime.timedelta(seconds=3))
    page.goto('http://localhost:5173/?q=high&seed=63&time=2&sense', wait_until='networkidle')
    page.evaluate('document.fonts.ready')
    page.clock.run_for(180)
    page.evaluate("""() => {
      const cursor=document.createElement('span');
      cursor.style.cssText='position:fixed;z-index:99;pointer-events:none;border:1.5px solid white;'+
        'border-radius:50%;width:17px;height:17px;translate:-50% -50%;box-shadow:0 0 2px #190e05,inset 0 0 3px #241304;visibility:hidden';
      document.body.append(cursor);
      addEventListener('pointermove',e=>{
        cursor.style.visibility='visible';
        cursor.style.left=e.clientX+'px';
        cursor.style.top=e.clientY+'px';
      });
    }""")
    # Move through loose tips, the outer cut and both bundles without
    # ever pressing a mouse button. The final movement exits the stage.
    cues = [(0, 1220, 220), (26, 995, 160), (49, 858, 298), (69, 1031, 360),
            (97, 688, 227), (122, 551, 406), (148, 270, 350), (168, 395, 496),
            (190, 185, 222), (206, 120, 45)]
    command = ['ffmpeg', '-n', '-v', 'error', '-f', 'image2pipe', '-framerate', '25',
               '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-threads', '2',
               '-preset', 'fast', '-pix_fmt', 'yuv420p', '-crf', '15', '-movflags', '+faststart', str(target)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as video:
        for i in range(-9, 244):
            for (a, x1, y1), (b, x2, y2) in zip(cues, cues[1:]):
                if a <= i < b or i == b == cues[-1][0]:
                    u = .5 - .5*math.cos(math.pi*(i-a)/(b-a))
                    pos = (x1+u*(x2-x1), y1+u*(y2-y1))
                    page.mouse.move(*pos)
                    break
            page.clock.fast_forward(40)
            video.stdin.write(page.screenshot(type='jpeg', quality=96, clip=dict(x=80,y=88,width=1120,height=496)))
        video.stdin.close()
        if video.wait():
            raise RuntimeError('Film encoding failed')
    assert page.evaluate('coreStats.p === 0 && !document.querySelector("#stage").matches(":hover")')


if __name__ == '__main__':
    target = Path(sys.argv[1])
    if target.exists():
        raise FileExistsError(target)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
            args=['--enable-unsafe-swiftshader', '--disable-gpu-compositing'])
        page = browser.new_page(viewport=dict(width=1280,height=800),device_scale_factor=1)
        isolate(page, target)
        browser.close()
