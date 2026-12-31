"""Audit the sculpture-driven portfolio locally, using native Chromium input.

python scripts/qa/explore.py --preview http://localhost:3000 --out /tmp/visit \
    --swiftshader --only capture ux performance --seconds 12

Timing groups use the in-page rAF sampler. Playwright moves a mouse on desktop
and sends touch events through Chromium on the mobile viewport. All portfolio
navigation uses page controls. Only the reader test scrolls within a chapter.
"""
import argparse
import json
import math
import os
import platform
import shutil
import statistics
import time
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlparse

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

SCREENS = [(1440, 900), (768, 1024), (390, 844), (320, 640)]
HERE = Path(__file__).parent
CHAPTERS = ('track-record', 'work', 'side-projects', 'certifications', 'activity', 'infra')
ENTRIES = {
    'track-record': ('procurement', 'consultants', 'mcp', 'slides', 'translation'),
    'work': ('balance', 'audit', 'fde', 'ai-hub', 'pim', 'pim-agents', 'freight'),
    'side-projects': ('sentinel', 'hackathon', 'engie-team', 'engie'),
    'infra': ('landing-zone', 'ci-cd', 'claude-code'),
}
COUNTS = {key: len(rows) for key, rows in ENTRIES.items()}
ITEMS = {
    'track-record': '#track-record .track',
    'work': '#work .card',
    'side-projects': '#side-projects .repo',
    'infra': '#infra .infra-case',
}
ATLAS = '#atlas button[data-chapter]'
PIECES = '#stones button[data-item]'
CANVAS = '#stage canvas'


def local_url(url):
    address = urlparse(url)
    if address.scheme != "http" or address.hostname not in ("127.0.0.1", "localhost", "::1"):
        raise argparse.ArgumentTypeError("Use an HTTP localhost URL")
    return url.rstrip("/") + "/"


def options(timeline=False, description=__doc__):
    cli = argparse.ArgumentParser(description=description)
    groups = ['capture', 'ux', 'performance']
    if timeline:
        groups.insert(1, 'timeline')
        cli.add_argument('--dev', type=local_url, default='http://localhost:5173/')
        cli.add_argument('--reference', type=Path, help='Compare frozen engine captures with a previous QA directory')
        cli.add_argument('--film', action='store_true', help='Render 101 samples and encode with ffmpeg')
    cli.add_argument('--preview', type=local_url, default=None if timeline else 'http://localhost:3000/',
                     help='Local build URL for UX and performance')
    cli.add_argument('--baseline', type=local_url, help='Previous build for hero and idle/scroll timing comparison')
    cli.add_argument('--out', type=Path, required=True, help='New directory for all results')
    cli.add_argument('--only', nargs='+', choices=groups, default=groups)
    cli.add_argument('--seconds', type=float, default=8 if timeline else 12, help='Seconds per performance phase')
    cli.add_argument('--swiftshader', action='store_true', help='Opt into software WebGL on a trusted local site')
    cli.add_argument('--chromium', default=shutil.which('chromium'))
    args = cli.parse_args()
    if not math.isfinite(args.seconds) or args.seconds < 2:
        cli.error('Choose at least two seconds per timing phase')
    args.out.mkdir(parents=True, exist_ok=False)
    return args


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def check_hackathon_links(page):
    """The first two views share a codebase. The other pair shares the event post."""
    links = page.locator(ITEMS['side-projects'] + ' .repository a')
    urls = links.evaluate_all('links => links.map(a=>a.href)')
    require(len(urls) == COUNTS['side-projects'], 'Expected one source per hackathon view')
    for i, url in enumerate(urls):
        address = urlparse(url)
        path = address.path.rstrip('/')
        if i < 2:
            repo = '/clementpep/sentinelone-hf-hackathon'
            valid = address.hostname == 'github.com' and (path == repo or path.startswith(repo + '/'))
        else:
            post = '/posts/david-thieblemont_azure-generativeai-hackaton-activity-7176991979359080449-WOLV'
            valid = address.hostname in ('www.linkedin.com', 'linkedin.com') and path == post
        require(address.scheme == 'https' and valid, f'Unexpected hackathon link {i + 1}: {url}')


def board(path, entries, columns, width, height):
    rows = math.ceil(len(entries) / columns)
    sheet = Image.new("RGB", (columns * width, rows * (height + 40)), "#090d0f")
    drawing = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=17)
    for index, (label, file) in enumerate(entries):
        x, y = index % columns * width, index // columns * (height + 40)
        with Image.open(file) as picture:
            picture.thumbnail((width - 10, height), Image.Resampling.LANCZOS)
            sheet.paste(picture, (x + (width-picture.width)//2, y + (height-picture.height)//2))
        drawing.text((x + 16, y + height + 8), label, font=font, fill="#f5d7b3")
    sheet.save(path, quality=95)


class Audit:
    def __init__(self, browser, args):
        self.browser, self.args = browser, args
        self.out, self.target = args.out, args.preview or args.dev
        self.results = {"system": platform.platform(), "browser": browser.version,
                        "cpuCount": os.cpu_count(), "options": vars(args), "tests": {}}

    def run(self, key, check, *params):
        self.record = {"status": "RUNNING", "errors": []}
        self.results["tests"][key] = self.record
        try:
            check(*params)
            self.record["status"] = "FAIL" if self.record["errors"] else "PASS"
        except Exception as error:
            self.record["errors"].append(str(error))
            self.record["status"] = "FAIL"
        print(key, self.record["status"], *self.record["errors"], flush=True)
        (self.out / "report.json").write_text(json.dumps(self.results, default=str, indent=2))

    @contextmanager
    def page(self, screen, **kwargs):
        w, h = screen
        p = self.browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1, **kwargs)
        p.set_default_timeout(12000)
        p.on("pageerror", lambda e: self.record["errors"].append(str(e)))
        def log_error(message):
            if message.type == "error":
                url = message.location.get("url", "").split("?")[0]
                self.record["errors"].append(f"{url[:170]} {message.text[:600]}")
        p.on("console", log_error)
        try:
            yield p
        finally:
            p.close()

    def fallback(self, script):
        with self.page(SCREENS[2], java_script_enabled=script, reduced_motion="reduce") as p:
            if script:
                p.add_init_script("HTMLCanvasElement.prototype.getContext = () => null")
            p.goto(self.target + "#work")
            if script:
                p.locator("html.no-core").wait_for(state="attached")
            p.locator("#work .card .story summary").first.click()
            require(p.locator("#work .card .story[open]").count(), "Work detail did not open")
            check_hackathon_links(p)
            require(p.locator('#top a[href^="mailto:"]').count(), "Missing contact")
            p.screenshot(path=self.out / ("no-webgl.png" if script else "no-js.png"))
            p.set_viewport_size({"width": 320, "height": 640})
            p.evaluate('document.fonts.ready')
            require(p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"),
                    "Fallback overflows at 320px")
            if script:
                require(p.locator('#motion').is_hidden(), "No animation available to pause")
                require(p.locator('#menu').evaluate("el=>getComputedStyle(el).whiteSpace==='nowrap'"),
                        "Mobile fallback menu may wrap")


def settled(page):
    page.evaluate("() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok())))")


def view(page, name, chapter=None):
    page.locator(f'html.core-active[data-view="{name}"]').wait_for(state='attached')
    if chapter:
        section = '#main #top' if chapter == 'profile' else '#main #' + chapter
        page.locator(section).wait_for()
        page.wait_for_function('id => location.hash === "#" + id', arg=chapter)
    elif name == 'atlas':
        page.locator(ATLAS).first.wait_for()
        page.wait_for_function("location.hash === '#core'")
    else:
        page.locator('#seed').wait_for()
    settled(page)
    require(page.locator('#sections').count() == 0 or page.locator('#sections').is_hidden(),
            'Conventional navigation is exposed over the sculpture')
    require(page.evaluate('Math.abs(window.scrollY) < 1'), 'The document scrolled outside the reader')


def load(page, target):
    page.goto(target)
    page.locator(CANVAS).wait_for()
    page.evaluate('document.fonts.ready')
    view(page, 'seed')


def activate(locator, mode):
    if mode == 'touch':
        locator.tap()
    elif mode == 'keyboard':
        locator.focus()
        require(locator.evaluate('e => document.activeElement === e'), 'Control cannot take focus')
        locator.press('Enter')
    else:
        locator.click()


def chapter_button(page, key):
    return page.locator('#portrait' if key == 'profile' else f'{ATLAS}[data-chapter="{key}"]')


def center(page):
    box = page.locator('#seed').bounding_box()
    if box:
        return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    return page.viewport_size['width'] / 2, page.viewport_size['height'] / 2


def targets(page, selector):
    """Check actual client rectangles including stacking and pointer hit testing."""
    return page.locator(selector).evaluate_all("""buttons => buttons.filter(b =>
        b.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(b => {
          const r=b.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
          const name=b.getAttribute('aria-label') || b.innerText ||
            document.getElementById(b.getAttribute('aria-labelledby'))?.innerText || b.title;
          return {name, x, y, w:r.width, h:r.height, hit:b.contains(document.elementFromPoint(x,y))};
        })""")


def validate(items, count, key):
    require(len(items) == count, f'{key} has {len(items)} of {count} expected controls')
    for item in items:
        require(item['name'].strip() and item['hit'] and min(item['w'], item['h']) >= 24,
                f'{key} unreachable or unnamed target {item}')


def dispatch(session, event, points):
    session.send('Input.dispatchTouchEvent', {
        'type': event, 'touchPoints': [{'id': i+1, 'x': x, 'y': y}
                                      for i, (x, y) in enumerate(points)]})


def motion(page, touch, gesture, seconds):
    """Move a real pointer on a scaled orbit or send a pinch / wheel sequence."""
    x, y = center(page)
    r = min(page.viewport_size.values())
    session = page.context.new_cdp_session(page) if touch else None

    def send(u):
        a = u * math.tau
        if gesture == 'hover':
            page.mouse.move(x+r*.44*math.sin(a), y-r*.21*math.sin(a+.6))
        elif gesture == 'orbit':
            pos = x+r*.23*math.sin(a), y+r*.095*math.sin(2*a)
            if touch:
                dispatch(session, 'touchMove' if u else 'touchStart', [pos])
            else:
                page.mouse.move(*pos)
                if not u:
                    page.mouse.down()
        elif touch:
            stretch = r * (.12 + .049*math.sin(a))
            dispatch(session, 'touchMove' if u else 'touchStart', [(x-stretch, y), (x+stretch, y)])
        elif not u:
            page.mouse.move(x, y)
        else:
            page.mouse.wheel(0, -8*math.cos(a))

    start = time.monotonic()
    send(0)
    count = 0
    reach = min(1.7, seconds * 4)
    try:
        # A short UX gesture covers a quarter of a cycle, so it leaves a measurable displacement.
        while True:
            deadline = start + (count+1) / 30
            time.sleep(max(0, deadline - time.monotonic()))
            elapsed = time.monotonic() - start
            count += 1
            send(min(elapsed, seconds) / reach)
            if elapsed >= seconds:
                break
    finally:
        if touch:
            dispatch(session, 'touchEnd', [])
            session.detach()
        elif gesture == 'orbit':
            page.mouse.up()
    return count


class Exploration(Audit):
    def capture(self, screen):
        w, h = screen
        images = []
        if self.args.baseline:
            with self.page(screen) as baseline:
                baseline.goto(self.args.baseline)
                baseline.evaluate('document.fonts.ready')
                baseline.wait_for_timeout(2200)
                before = self.out / f'before-{w}.png'
                baseline.screenshot(path=before)
        touch = w <= 768
        mode = 'touch' if touch else 'mouse'
        with self.page(screen, reduced_motion='reduce', has_touch=touch) as page:
            load(page, self.target)
            first = page.locator(CANVAS).element_handle()

            def save(key):
                page.wait_for_timeout(240)
                require(first.evaluate("c => c === document.querySelector('#stage canvas')"),
                        'A second canvas replaced the original')
                report = self.record[key] = page.evaluate("""() => {
                  const d=document.documentElement, m=document.getElementById('main');
                  return {hash:location.hash, view:d.dataset.view, width:d.scrollWidth,
                    mainOverflow:m.scrollWidth-m.clientWidth,
                    rendered:[...document.querySelectorAll('#main > .section, #main > #top')].filter(e=>
                      e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>e.id)};
                }""")
                filename = self.out / f'{key}-{w}.png'
                page.screenshot(path=filename)
                images.append((key, filename))
                require(report['width'] <= w, f'Horizontal overflow in {key}')
                if key not in ('seed', 'atlas'):
                    require(report['mainOverflow'] <= 1, f'Reader overflows in {key}')
                    require(report['rendered'] == ['top' if key == 'profile' else key],
                            f'Unexpected sections shown in {key}: {report["rendered"]}')
                if key in COUNTS:
                    report['targets'] = targets(page, PIECES)
                    validate(report['targets'], COUNTS[key], key)
                if key == 'atlas':
                    report['targets'] = targets(page, ATLAS)
                    validate(report['targets'], len(CHAPTERS), key)
                    order = page.locator(ATLAS).evaluate_all('nodes => nodes.map(n => n.dataset.chapter)')
                    require(tuple(order) == CHAPTERS, f'Unexpected facet order: {order}')
                    validate(targets(page, '#atlas #portrait'), 1, 'portrait')
                if key == 'seed':
                    languages = page.locator('.languages [data-lang]').evaluate_all(
                        'nodes => nodes.map(n => n.dataset.lang)')
                    require(sorted(languages) == ['en', 'es','fr'], 'Expected EN, ES and FR controls')
                    selected = page.locator('.languages [aria-current="true"]').get_attribute('data-lang')
                    require(selected == page.locator('html').get_attribute('lang'), 'Language mismatch')
                    validate(targets(page, '.languages [data-lang]'), 3, 'languages')

            save('seed')
            if self.args.baseline:
                board(self.out / f'comparison-{w}.jpg', [('Before', before), images[0]], 2, min(960, w), min(844, h))
            activate(page.locator('#seed'), mode)
            view(page, 'atlas')
            save('atlas')
            for key in ('profile', *CHAPTERS):
                activate(chapter_button(page, key), mode)
                view(page, 'chapter', key)
                save(key)
                activate(page.locator('#back'), mode)
                view(page, 'atlas')
        board(self.out / f'acts-{w}.jpg', images, 3, min(780, w), min(650, h))

    def reading(self, screen):
        """Check reader tracking independently of an explicit piece selection."""
        with self.page(screen, reduced_motion='reduce') as page:
            load(page, self.target)
            page.locator('#seed').click()
            view(page, 'atlas')
            for key, selector in ITEMS.items():
                chapter_button(page, key).click()
                view(page, 'chapter', key)
                # Test the reading line and both end stops. A short last
                # entry can never reach the reading line on a wide screen.
                checks = self.record[key] = page.evaluate("""async selector => {
                    const main=document.getElementById('main');
                    const rows=[...main.querySelectorAll(selector)];
                    const checks=[];
                    for (const row of [...rows, 'bottom', 'top']) {
                        const frame=main.getBoundingClientRect();
                        const line=frame.top+.385*frame.height;
                        const r=typeof row==='string' ? null : row.getBoundingClientRect();
                        const goal=r ? main.scrollTop+r.top+r.height/2-line : row==='top' ? 0 : main.scrollHeight;
                        main.scrollTo({top:goal,behavior:'instant'});
                        for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
                        const atLine=rows.findIndex(e=>{
                            const b=e.getBoundingClientRect();
                            return b.top<=line && b.bottom>line;
                        });
                        const pressed=[...document.querySelectorAll('#stones [aria-pressed=true]')];
                        const end=main.scrollHeight-main.clientHeight;
                        const expected=end<=1 ? 0 : main.scrollTop<=0 ? 0 :
                          main.scrollTop>=end-1 ? rows.length-1 : atLine;
                        checks.push({atLine, expected, active:rows.findIndex(e=>e.hasAttribute('data-active')),
                            pressed:pressed.map(e=>Number(e.dataset.item)), top:main.scrollTop});
                    }
                    return checks;
                }""", selector)
                require(len(checks) == COUNTS[key] + 2, f'Missing rows in {key}')
                for sample in checks:
                    i = sample['expected']
                    require(sample['pressed'] == [sample['active']] and (i < 0 or i == sample['active']),
                            f'Reader and crystal selection disagree in {key} {sample}')
                page.locator('#back').click()
                view(page, 'atlas')

    def gestures(self, screen, touch):
        with self.page(screen, has_touch=touch, is_mobile=touch, reduced_motion='reduce') as page:
            load(page, self.target)
            require(page.locator('html[data-paused]').count(), 'Reduced motion ignored')
            stage = page.locator('#stage')
            for kind, field in [('orbit', 'yaw'), ('zoom', 'zoom')]:
                def read():
                    return float(stage.get_attribute('data-' + field))
                before = read()
                events = motion(page, touch, kind, .38)
                page.wait_for_timeout(240)
                after = read()
                self.record[kind] = {'before': before, 'after': after, 'events': events}
                require(abs(before - after) > .001, f'{kind} did not change {field}')
                view(page, 'seed')
            if not touch:
                before = float(stage.get_attribute('data-yaw'))
                page.locator('#seed').press('ArrowRight')
                page.wait_for_timeout(240)
                after = float(stage.get_attribute('data-yaw'))
                self.record['keyboardYaw'] = [before, after]
                require(abs(before-after) > .001, 'Keyboard rotation did not move the sculpture')
            page.locator('#motion').click()
            page.locator('html[data-paused]').wait_for(state='detached')
            page.locator('#motion').click()
            page.locator('html[data-paused]').wait_for(state='attached')
            x, y = center(page)
            if touch:
                page.touchscreen.tap(x, y)
            else:
                page.mouse.click(x, y)
            view(page, 'atlas')
            page.keyboard.press('Escape')
            view(page, 'seed')

    def interactions(self, screen, mode):
        with self.page(screen, has_touch=mode == 'touch', reduced_motion='reduce') as page:
            load(page, self.target)
            broken = page.evaluate("""[...document.links].filter(a=>a.origin===location.origin && a.hash &&
                !['#profile', '#core'].includes(a.hash) &&
                !document.getElementById(a.hash.slice(1))).map(a=>a.hash)""")
            require(not broken, f'Missing anchors {broken}')
            activate(page.locator('#seed'), mode)
            view(page, 'atlas')
            for key in (*CHAPTERS, 'profile'):
                activate(chapter_button(page, key), mode)
                view(page, 'chapter', key)
                if key in ITEMS:
                    rows = page.locator(ITEMS[key])
                    require(rows.count() == COUNTS[key], f'Unexpected number of rows for {key}')
                    labels = self.record[key] = []
                    for i in range(COUNTS[key]):
                        btn = page.locator(PIECES + ':visible').nth(i)
                        require(rows.nth(i).get_attribute('data-case') == ENTRIES[key][i],
                                f'Wrong case for {key} entry {i+1}')
                        activate(btn, mode)
                        row = rows.nth(i)
                        page.wait_for_function("""([selector, i]) => {
                          const row=document.querySelectorAll(selector)[i];
                          if (!row?.hasAttribute('data-active')) return false;
                          const r=row.getBoundingClientRect(), main=document.getElementById('main').getBoundingClientRect();
                          return Math.min(r.bottom,main.bottom,innerHeight)-Math.max(r.top,main.top,0)>10;
                        }""", arg=[ITEMS[key], i])
                        label = row.locator('h3').text_content().strip()
                        require(btn.get_attribute('aria-label') == f'{i+1:02d} · {label}',
                                f'Wrong label for {key} entry {i+1}')
                        require(btn.get_attribute('aria-pressed') == 'true', 'Selection is not announced')
                        if key == 'work' and i < 3:
                            selector = ('.comparison tbody tr', '.priority-map input', '.delivery-path li')[i]
                            require(row.locator(selector).count() == (3,3,4)[i], 'Missing Snetor content')
                        elif key != 'side-projects':
                            require(row.locator('.story[open]').count(), f'{key} entry {i+1} failed to expand')
                        labels.append(label)
                        require(page.evaluate('Math.abs(scrollY) < 1'), 'The whole document moved')
                    if key == 'side-projects':
                        check_hackathon_links(page)
                    else:
                        summary = rows.last.locator('.story summary')
                        if not rows.last.locator('.story[open]').count():
                            activate(summary, mode)
                        require(rows.last.locator('.story[open]').count(), f'{key} detail failed to expand')
                elif key == 'profile':
                    require(page.locator('#top #contact a[href^="mailto:"]:visible').count(), 'No email address')
                    require(page.locator('#top .hero__figures dd:visible').count() == len(CHAPTERS),
                            'Missing consolidated figures')
                elif key == 'certifications':
                    issuers = page.locator('#certifications ul.issuers').first.locator('li:visible')
                    require(issuers.count() >= 4 and issuers.filter(has_text='Anthropic').count(),
                            'Missing visible credentials')
                elif key == 'activity':
                    require(page.locator('#activity .annual:visible').count() == 1, 'No active chart')
                    badges = page.locator('#activity .gh-emblem img')
                    require(badges.count() == 5, 'Missing GitHub badges')
                    # They load lazily inside a clipped reader. Scroll to the
                    # actual badges before requesting their decoded pixels.
                    badges.last.scroll_into_view_if_needed()
                    page.wait_for_function("""() => [...document.querySelectorAll(
                        '#activity .gh-emblem img'
                    )].every(img => img.complete && img.naturalWidth > 0)""")
                    badges.evaluate_all("images => Promise.all(images.map(i => i.decode()))")
                if mode == 'touch':
                    page.locator('#back').tap()
                else:
                    page.keyboard.press('Escape')
                view(page, 'atlas')
                if mode == 'keyboard':
                    require(chapter_button(page, key).evaluate('b => b === document.activeElement'),
                            f'Focus was not returned to {key}')
            activate(page.locator('#back'), mode)
            view(page, 'seed')

    def history(self):
        with self.page(SCREENS[0], reduced_motion='reduce') as page:
            page.goto(self.target + '#work')
            view(page, 'chapter', 'work')
            page.reload()
            view(page, 'chapter', 'work')
            for w, h in [(320, 568), (390, 844)]:
                page.set_viewport_size(dict(width=w, height=h))
                settled(page)
                validate(targets(page, PIECES), COUNTS['work'], f'resized Work {w}×{h}')
                reader = page.locator('#main').bounding_box()
                require(reader and reader['height'] >= 0.69 * h,
                        f'Reader is too short at {w}×{h}')
            page.locator('#back').click()
            view(page, 'atlas')
            chapter_button(page, 'certifications').click()
            view(page, 'chapter', 'certifications')
            page.go_back()
            view(page, 'atlas')
            page.go_forward()
            view(page, 'chapter', 'certifications')
            self.record['hash'] = page.evaluate('location.hash')

    def context_loss(self):
        with self.page(SCREENS[0], reduced_motion='reduce') as page:
            load(page, self.target)
            supported = page.evaluate("""() => {
                window.loss=document.querySelector('#stage canvas').getContext('webgl2')
                  .getExtension('WEBGL_lose_context');
                return !!window.loss;
            }""")
            self.record['contextLoss'] = 'unsupported'
            if supported:
                page.evaluate('loss.loseContext()')
                page.locator('html.no-core').wait_for(state='attached')
                page.locator('#work .card .story summary').first.wait_for()
                page.evaluate('loss.restoreContext()')
                page.locator('html.no-core').wait_for(state='detached')
                view(page, 'seed')
                self.record['contextLoss'] = 'restored'

    def performance(self, screen, baseline=False):
        touch = screen[0] == 390
        seconds = self.args.seconds
        with self.page(screen, is_mobile=touch, has_touch=touch) as page:
            page.add_init_script(path=HERE / 'metrics.js')
            if baseline:
                page.goto(self.args.baseline)
            else:
                load(page, self.target)
            page.wait_for_timeout(2200)
            self.record['gpu'] = page.evaluate("""() => {
              const gl=document.querySelector('#stage canvas')?.getContext('webgl2');
              const ext=gl?.getExtension('WEBGL_debug_renderer_info');
              return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable';
            }""")
            self.record['load'] = page.evaluate('qaMetrics')
            self.record['input'] = 'touch' if touch else 'mouse'
            phases = ('idle', 'scroll') if baseline else ('idle', 'orbit', 'zoom', 'unfold')
            if not baseline and not touch:
                phases = ('idle', 'hover', 'orbit', 'zoom', 'unfold')
            for phase in phases:
                page.evaluate("""args => {
                    window.sampling=qaMeasure(args);
                }""", {'seconds': seconds, 'scroll': phase == 'scroll'})
                events = 0
                if phase in ('hover', 'orbit', 'zoom'):
                    events = motion(page, touch, phase, seconds)
                elif phase == 'unfold':
                    start = time.monotonic()
                    activate(page.locator('#seed'), 'touch' if touch else 'mouse')
                    view(page, 'atlas')
                    self.record['atlasMs'] = round((time.monotonic() - start)*1000)
                data = self.record[phase] = page.evaluate('window.sampling')
                gaps = data['gaps']
                data.update(inputEvents=events, fps=round(1000 / statistics.mean(gaps), 1),
                            p50Ms=round(statistics.median(gaps), 2),
                            p95Ms=round(sorted(gaps)[math.ceil(len(gaps)*.95)-1], 2),
                            over50Ms=sum(g > 50 for g in gaps))
                print(phase, data['fps'], 'fps', data['p95Ms'], 'ms p95', len(gaps), 'intervals', flush=True)
                if not baseline and data['fps'] < (30 if touch else 55):
                    self.record['errors'].append(f"{phase}: {data['fps']} fps below target")
            metrics = self.record['metrics'] = page.evaluate('qaMetrics')
            if baseline:
                return
            if (metrics['lcpMs'] or 0) > 2500:
                self.record['errors'].append('Laboratory LCP over 2500 ms')
            if (metrics['cls'] or 0) > .1:
                self.record['errors'].append('Laboratory CLS over 0.1')
            require(not page.locator('html.no-core,html[data-paused]').count(), 'Paused or unavailable WebGL')


def run_checks(args, suite=Exploration):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
                                      args=['--enable-unsafe-swiftshader'] if args.swiftshader else [])
        audit = suite(browser, args)
        if 'capture' in args.only:
            for size in SCREENS:
                audit.run(f'capture-{size[0]}', audit.capture, size)
        if 'timeline' in args.only:
            audit.run('timeline', audit.timeline)
        if 'ux' in args.only:
            for screen in SCREENS:
                audit.run(f'reading-{screen[0]}', audit.reading, screen)
            for i, mode in ((0, 'keyboard'), (-1, 'touch')):
                audit.run(mode, audit.interactions, SCREENS[i], mode)
            for i in (0, 2):
                audit.run(f'gestures-{SCREENS[i][0]}', audit.gestures, SCREENS[i], i == 2)
            audit.run('history-resize', audit.history)
            audit.run('context-loss', audit.context_loss)
            audit.run('no-js', audit.fallback, False)
            audit.run('no-webgl', audit.fallback, True)
        if 'performance' in args.only:
            for i in (0, 2):
                if args.baseline:
                    audit.run(f'before-{SCREENS[i][0]}', audit.performance, SCREENS[i], True)
                audit.run(f'performance-{SCREENS[i][0]}', audit.performance, SCREENS[i])
        browser.close()
        return int(any(t['status'] != 'PASS' for t in audit.results['tests'].values()))


if __name__ == '__main__':
    raise SystemExit(run_checks(options()))
