"""Reproduce the same five real navigation gestures at 30 Hz in a local dev build."""
import argparse
import datetime
import json
import math
from pathlib import Path
import shutil
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


FPS = 30
FRAMES = 630
ACTIONS = [
    (27, '#seed', '#core'),
    (165, '[data-chapter="work"]', '#work'),
    (270, '#back', '#core'),
    (378, '[data-chapter="contact"]', '#contact'),
    (502, '#back', '#core'),
]

# The page's rAF clock is stepped separately by Playwright. Also seek the DOM
# animations. Otherwise Chromium fades titles in wall time during image encoding.
INIT = """() => {
  const starts = new WeakMap();
  window.syncEffects = ms => {
    for (const a of document.getAnimations()) {
      if (!starts.has(a)) {
        starts.set(a, ms);
        a.pause();
      }
      const elapsed = ms - starts.get(a);
      const end = a.effect.getComputedTiming().endTime;
      a.currentTime = Math.min(end, elapsed);
    }
  };
  const dot = document.createElement('span');
  dot.style.cssText = 'position:fixed;z-index:1000;pointer-events:none;border:1px solid #fff4dc;'+
    'border-radius:50%;width:14px;height:14px;translate:-50% -50%;box-shadow:0 0 6px #140b00;visibility:hidden';
  document.body.append(dot);
  addEventListener('pointermove', e => {
    dot.style.visibility='visible';
    dot.style.left=e.clientX+'px';
    dot.style.top=e.clientY+'px';
  });
  addEventListener('pointerdown', () => {dot.style.scale='1.5';dot.style.background='#f9cc8899'});
  addEventListener('pointerup', () => {dot.style.scale='1';dot.style.background='transparent'});
}"""

SAMPLE = """ms => {
  syncEffects(ms);
  const main = document.querySelector('#main');
  const css = getComputedStyle(main);
  const controls = document.getElementById('instrument');
  const hint = document.getElementById('instruction');
  const visible = getComputedStyle(hint).display !== 'none';
  const alpha = Number(getComputedStyle(controls).opacity);
  return [ms,location.hash,coreStats.p,coreStats.progress,
    css.display === 'none' ? 0 : Number(css.opacity),
    document.documentElement.hasAttribute('data-folding'), visible ? alpha : 0,
    controls.hasAttribute('data-docked'), alpha];
}"""


def centre(page, selector):
    box = page.locator(selector).bounding_box(timeout=4000)
    if not box or not box['width']:
        raise RuntimeError(f'Missing target {selector}')
    return box['x'] + box['width']/2, box['y'] + box['height']/2


def record(args):
    url = urlparse(args.dev)
    if url.scheme != 'http' or url.hostname not in ['localhost','127.0.0.1','::1']:
        raise ValueError('Use a local development server.')
    args.out.mkdir(parents=True, exist_ok=False)
    width, height = (390,844) if args.mobile else (840,526)
    base = datetime.datetime(2026,1,1,tzinfo=datetime.timezone.utc)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                        args=['--enable-unsafe-swiftshader','--disable-gpu-compositing'])
        page = browser.new_page(viewport=dict(width=width,height=height), device_scale_factor=1,
                                reduced_motion="no-preference")
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda m: errors.append(m.text[:240]) if m.type == 'error' else None)
        page.clock.install(time=base)
        page.clock.pause_at(base+datetime.timedelta(seconds=3))
        page.goto(args.dev.rstrip('/')+'/?q=high&seed=63')
        page.wait_for_load_state('networkidle')
        page.evaluate('document.fonts.ready')
        assert page.evaluate("!Array.from(document.fonts).some(f=>f.status==='error')")
        page.evaluate(INIT)
        for i in range(-9,0):
            page.clock.fast_forward(34 if i%3==1 else 33)
            page.evaluate("ms=>syncEffects(ms)", round(1000*i/FPS))
        assert page.evaluate("document.documentElement.dataset.view==='seed'")
        cursor = origin = (width*.72, height*.74)
        rows = []
        for i in range(FRAMES):
            expected = None
            before = round(i*1000/FPS)
            after = round((i+1)*1000/FPS)
            for click, selector, target in ACTIONS:
                if i == click - 21:
                    origin = cursor
                if click - 21 <= i <= click - 3:
                    t = (i-click+21)/18
                    u = .5-.5*math.cos(math.pi*t)
                    dest = centre(page,selector)
                    cursor = tuple(x+(y-x)*u for x,y in zip(origin,dest))
                    page.mouse.move(*cursor)
                if i == click - 3:
                    page.mouse.down()
                if i == click:
                    page.mouse.up()
                    expected = target
            page.clock.fast_forward(after-before)
            row = page.evaluate(SAMPLE,after)
            if args.verify and row[4] > 0 and row[6] > 0:
                raise RuntimeError(f'Reader and instructions overlap at {i}')
            if args.verify and rows and row[7] != rows[-1][7] and min(rows[-1][8],row[8]) > .01:
                raise RuntimeError(f'Controls moved while visible at {i}')
            rows.append(row)
            if expected and row[1] != expected:
                raise RuntimeError(f'Frame {i} expected {expected} and found {row}')
            if i%FPS == 0:
                print(i,row,flush=True)
            if errors:
                raise RuntimeError(errors)
            if i % args.every == 0 or expected:
                page.screenshot(path=args.out/f'{i:04d}.jpg',type='jpeg',quality=97)
        assert not rows[-1][5] and rows[-1][1]=='#core'
        output = dict(browser=browser.version,fps=FPS,frames=FRAMES,width=width,height=height,
                      clicks=ACTIONS, columns=['ms','route','p','progress','readerOpacity','folding',
                                               'hintOpacity','docked','instrumentOpacity'],
                      samples=rows, errors=errors)
        (args.out/'report.json').write_text(json.dumps(output,indent=2)+'\n')
        browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dev',default='http://localhost:5173/')
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--mobile',action='store_true')
    parser.add_argument('--verify',action='store_true',help='Check the reader and zoom controls in edition VII')
    parser.add_argument('--every',type=int,default=1,help='Capture a JPEG every N samples')
    args=parser.parse_args()
    if args.every < 1:
        parser.error('Choose a positive snapshot interval')
    record(args)


if __name__ == '__main__':
    main()
