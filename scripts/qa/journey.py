"""Film a guided manipulation of the live portfolio at 25 fps using Playwright's clock."""
import datetime
import math
from pathlib import Path
import shutil
import subprocess
import sys
from playwright.sync_api import sync_playwright


def record(page, target, step=1, showcase=False):
    base = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
    page.clock.install(time=base)
    page.clock.pause_at(base + datetime.timedelta(seconds=3))
    page.goto('http://localhost:5173/?q=high&seed=63')
    page.evaluate('document.fonts.ready')
    page.wait_for_load_state('networkidle')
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
        box=page.locator(selector).bounding_box(timeout=4000)
        if not box or not box['width']:
            raise RuntimeError(f'Missing target {selector}')
        return box['x'] + box['width']/2, box['y'] + box['height']/2
    def approach(pt, start, end):
        nonlocal cursor, origin
        if start==frame:
            origin=cursor
        if start<=frame<=end:
            u=.5-.5*math.cos(math.pi*(frame-start)/(end-start))
            pos=centre(pt) if isinstance(pt,str) else pt
            cursor=tuple(x+(y-x)*u for x,y in zip(origin,pos))
            page.mouse.move(*cursor)
    cursor=origin=(800,445)
    clicks=[
        (302,324,'[data-chapter="work"]'),
        (394,413,'[data-item="2"]'),
        (458,482,'#back'),
        (548,572,'[data-chapter="side-projects"]'),
        (612,636,'[data-item="1"]'),
        (682,708,'#back'),
        (749,770,'[data-chapter="contact"]'),
    ]
    if showcase:
        clicks=[
            (8,21,'#seed'),
            (109,130,'[data-chapter="work"]'),
            (206,225,'[data-item="3"]'),
            (265,287,'[data-case="gateway"] .enlarge'),
            (337,356,'#viewer .view-close'),
            (361,382,'#back'),
            (452,474,'[data-chapter="side-projects"]'),
            (544,562,'[data-case="sentinel"] .enlarge'),
            (607,626,'#viewer [data-next]'),
            (664,680,'#viewer [data-next]'),
            (724,742,'#viewer .view-close'),
        ]
    command = ['ffmpeg', '-n', '-v', 'error', '-f', 'image2pipe', '-framerate', str(25/step),
               '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-threads', '2',
               '-preset', 'fast', '-pix_fmt', 'yuv420p', '-crf', '16', '-movflags', '+faststart', str(target)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as video:
        for frame in range(767 if showcase else 876):
            if not showcase:
                approach('#seed',14,30)
                if frame in (31,108,255): page.mouse.down()
                approach((460,415),32,67)
                if frame in (68,201,294): page.mouse.up()
                if frame in (72,74,76,78): page.mouse.wheel(0,-54)
                if frame in (87,89,91,93): page.mouse.wheel(0,54)
                approach('#seed',94,106)
                approach((641,224),121,154)
                approach((641,259),155,164)
                approach((641,111),165,199)
                approach((692,448),231,254)
                approach((502,403),256,293)
            for a,b,sel in clicks:
                approach(sel,a,b)
                if frame==b: page.mouse.down()
                if frame==b+3: page.mouse.up()
            approach((984,679),797,826)
            if showcase:
                page.clock.fast_forward(40)
                if frame in (317,590,646,703):
                    expected={317:'AI gateway',590:'SentinelOne',646:'Ask about a risk',703:'Local precautions'}
                    assert page.locator('#viewer[open] #view-title').inner_text(timeout=3000)==expected[frame]
                    page.locator('#viewer img').evaluate('image=>image.decode()')
            else:
                page.clock.run_for(40)
            if frame%25==0:
                print(frame, page.evaluate("[location.hash, coreStats.p.toFixed(3),document.documentElement.dataset.view]"), flush=True)
            if frame%step==0:
                video.stdin.write(page.screenshot(type='jpeg',quality=95))
        video.stdin.close()
        if video.wait():
            raise RuntimeError('Film encoding failed')
        assert page.evaluate("location.hash")==('#side-projects' if showcase else '#contact')


if __name__ == '__main__':
    target = Path(sys.argv[1])
    if target.exists():
        raise FileExistsError(target)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
            args=['--enable-unsafe-swiftshader', '--disable-gpu-compositing'])
        page = browser.new_page(viewport=dict(width=1280,height=800),device_scale_factor=1)
        page.on('pageerror', lambda e: print(e, flush=True))
        record(page,target, int(sys.argv[2]) if len(sys.argv)>2 else 1, showcase="--cases" in sys.argv)
        browser.close()
