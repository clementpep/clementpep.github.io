"""Read every illustrated result via its stone and verify the actual gallery."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
from explore import local_url, COUNTS

SCREENS = [(390, 844), (1440, 900), (320, 640), (768, 1024)]
VISIBLE = """el=>{
  const main=document.querySelector('#main').getBoundingClientRect();
  const bounds=s=>el.querySelector(s).getBoundingClientRect();
  return {
    result:Math.round(main.bottom-bounds('.result').bottom),
    art:Math.round(main.bottom-bounds('.evidence').bottom),
    title:Math.round(bounds('h3').top-main.top),
    overflow:el.scrollWidth-el.clientWidth
  };
}"""


def exercise(browser, url, folder, w, h):
    dest = folder / str(w)
    dest.mkdir()
    mobile = w <= 768
    page = browser.new_page(viewport=dict(width=w, height=h), has_touch=mobile, reduced_motion='reduce')
    page.set_default_timeout(16000)
    issues = []
    page.on("pageerror", lambda e: issues.append(str(e)))
    page.on("console", lambda m: issues.append(m.text[:256]) if m.type == 'error' else None)
    page.goto(url + '#work')
    page.wait_for_selector('html.core-active[data-view=chapter]')
    page.evaluate('document.fonts.ready')
    data = {}
    for key in ('work', 'track-record', 'side-projects'):
        page.evaluate('key=>location.hash=key', key)
        page.wait_for_selector('#' + key + '[data-reading]')
        pieces = page.locator('#stones [data-item]')
        assert pieces.count() == COUNTS[key]
        for i in range(COUNTS[key]):
            stone = pieces.nth(i)
            if mobile:
                stone.tap()
            else:
                stone.press('Enter')
            item = page.locator('#'+key+' .feature').nth(i)
            name = item.get_attribute('data-case')
            assert item.get_attribute('data-active') is not None, name
            assert stone.get_attribute('aria-pressed') == 'true', name
            item.locator('.evidence img').evaluate('img=>img.decode()')
            page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            data[name] = offsets = item.evaluate(VISIBLE)
            print(w, name, offsets, flush=True)
            assert offsets['overflow'] <= 1 and min(offsets['result'], offsets['title']) >= 0, name
            if w in (390, 1440):
                page.screenshot(path=dest/(name+'.jpg'), quality=96)
            if w in (320, 768) and i not in (0, COUNTS[key]-1):
                continue
            button = item.locator('.enlarge')
            top = page.locator('#main').evaluate('el=>el.scrollTop')
            if mobile:
                button.tap()
            else:
                button.press('Enter')
            dialog = page.locator('#viewer[open]')
            dialog.wait_for()
            assert dialog.locator('img').get_attribute('alt') == item.locator('.evidence img').get_attribute('alt')
            assert dialog.locator('#view-title').inner_text() == item.locator('h3').inner_text()
            dialog.locator('img').evaluate('img=>img.decode()')
            if name in ('landing-zone','sentinel','translation'):
                page.screenshot(path=dest/(name+'-large.jpg'), quality=95)
            zoom = dialog.locator('[data-zoom]')
            zoom.click()
            assert dialog.locator('.viewport').evaluate('e=>e.scrollWidth>e.clientWidth')
            zoom.click()
            assert dialog.locator('.viewport').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            if key == 'side-projects':
                dialog.locator('[data-next]').click()
                assert dialog.locator('#view-title').inner_text()==page.locator('.repo h3').nth((i+1)%3).inner_text()
                page.keyboard.press('ArrowLeft')
                assert dialog.locator('#view-title').inner_text()==item.locator('h3').inner_text()
            page.keyboard.press('Escape')
            dialog.wait_for(state='detached')
            assert page.evaluate('location.hash')=='#'+key
            assert stone.get_attribute('aria-pressed')=='true'
            if not mobile:
                assert button.evaluate('e=>document.activeElement===e')
            assert abs(page.locator('#main').evaluate('el=>el.scrollTop')-top)<2, name
            offsets['gallery']='PASS'
    page.evaluate('location.hash="approach"')
    page.wait_for_selector('#approach[data-reading]')
    reader = page.locator('#main')
    assert reader.evaluate('el=>el.tabIndex===0')
    reader.press('End')
    page.wait_for_function('document.querySelector("#main").scrollTop>0 || document.querySelector("#main").scrollHeight<=document.querySelector("#main").clientHeight')
    page.evaluate('location.hash="activity"')
    page.wait_for_selector('#activity[data-reading]')
    for option in page.locator('#activity [data-range]').all():
        option.press('Enter')
        assert page.locator('.annual:visible').get_attribute('id') == option.get_attribute('aria-controls')
    assert not issues, issues
    page.close()
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--preview', type=local_url, default='http://localhost:3000/')
    parser.add_argument('--out', type=Path, required=True)
    opt = parser.parse_args()
    opt.out.mkdir(parents=True, exist_ok=False)
    report = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                   args=['--enable-unsafe-swiftshader', '--disable-gpu-compositing'])
        for w, h in SCREENS:
            report[w]=exercise(browser,opt.preview,opt.out,w,h)
            (opt.out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
        browser.close()
    print('PASS',len(SCREENS),'sizes')


if __name__ == '__main__':
    main()
