"""Read every illustrated result via its stone and verify the actual gallery."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
from explore import local_url, COUNTS, ENTRIES, ITEMS, PIECES, check_hackathon_links, settled

SCREENS = [(390, 844), (1440, 900), (320, 640), (768, 1024)]
VISIBLE = """el=>{
  const main=document.querySelector('#main').getBoundingClientRect();
  const bounds=s=>el.querySelector(s).getBoundingClientRect();
  return {
    result:Math.round(main.bottom-bounds('.result').bottom),
    art:Math.round(main.bottom-bounds('.evidence,.comparison,.priority-map,.delivery-path').bottom),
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
    check_hackathon_links(page)
    for key, selector in ITEMS.items():
        page.evaluate('key=>location.hash=key', key)
        page.wait_for_selector('#' + key + '[data-reading]')
        settled(page)
        # Two totals belong above the introduction. On short screens the
        # opening description can push the image below the reader's edge.
        lead = page.locator('#'+key).evaluate("""el=>{
          const main=document.querySelector('#main').getBoundingClientRect();
          const figures=[...el.querySelectorAll('.highlights dd')];
          const feature=el.querySelector('.feature');
          const picture=feature.querySelector('.evidence,.comparison');
          return {
            totals:figures.map(node=>node.textContent),
            fit:figures.every(node=>{
              const b=node.getBoundingClientRect(), cell=node.parentElement;
              const h=parseFloat(getComputedStyle(node).lineHeight);
              return b.top>=main.top && b.bottom<=main.bottom &&
                b.height<h+1 && cell.scrollWidth<=cell.clientWidth+1;
            }),
            intro:!!el.querySelector('.scope'),
            space:Math.round(main.bottom-picture.getBoundingClientRect().bottom),
            corner:parseFloat(getComputedStyle(feature).borderTopLeftRadius),
            imageCorner:parseFloat(getComputedStyle(picture).borderTopLeftRadius),
            surface:getComputedStyle(feature).backgroundImage !== 'none',
            dials:[...el.querySelectorAll('.duration time')].map(e=>{
              const r=e.getBoundingClientRect();
              return [e.dateTime, Math.round(r.top), Math.round(main.bottom-r.bottom)];
            })
          };
        }""")
        assert len(lead['totals']) == 2 and lead['fit'], (key, lead)
        assert lead['surface'] and lead['corner'] >= 24, (key,lead)
        if key == 'track-record':
            assert lead['totals']==['≈10','4'], lead
            # At the smallest size the last few pixels of the target may
            # enter the fade. Its entire label must remain above it.
            assert lead['space'] >= -9, lead
            a, b = lead['dials']
            assert a[0]=='PT1H' and b[0]=='PT5M' and a[1]==b[1] and min(a[2],b[2])>20, lead
            logos=page.locator('#track-record .client-marks img')
            assert logos.count()==4 and logos.evaluate_all('els=>els.every(e=>e.naturalWidth>0)'), lead
        if key == 'work':
            assert lead['totals']==['0 → 150','≈50'], lead
        else:
            assert lead['corner'] > lead['imageCorner'] > 0, (key, lead)
        pieces, rows = page.locator(PIECES), page.locator(selector)
        assert pieces.count() == rows.count() == COUNTS[key], key
        if mobile:
            assert pieces.evaluate_all("""buttons => buttons.every(b=>{
                const r=b.getBoundingClientRect();
                const main=document.querySelector('#main').getBoundingClientRect();
                const head=document.querySelector('.topbar').getBoundingClientRect();
                return r.top >= head.bottom && r.bottom <= main.top &&
                   b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            })"""), (key, w, 'mobile rail')
        for i in range(COUNTS[key]):
            stone = pieces.nth(i)
            if mobile:
                stone.tap()
            else:
                stone.press('Enter')
            item = rows.nth(i)
            name = item.get_attribute('data-case')
            assert name == ENTRIES[key][i], (key, i, name)
            assert item.get_attribute('data-active') is not None, name
            assert stone.get_attribute('aria-pressed') == 'true', name
            if name in ('balance', 'audit', 'fde'):
                settled(page)
                data[name] = offsets = item.evaluate(VISIBLE)
                assert offsets['overflow'] <= 1 and min(offsets['result'], offsets['title']) >= 0, name
                if name == 'audit':
                    for r in item.locator('.priority-map label').all():
                        r.tap() if mobile else r.click()
                        assert item.locator('.priority-map input:checked').get_attribute('id') == r.get_attribute('for')
                page.screenshot(path=dest/(name+'.jpg'), quality=96)
                continue
            images = item.locator('.evidence > img')
            assert images.count() == (2 if name == 'engie-team' else 1), name
            images.evaluate_all('images=>Promise.all(images.map(img=>img.decode()))')
            settled(page)
            data[name] = offsets = item.evaluate(VISIBLE)
            if not i:
                offsets['lead'] = lead
            print(w, name, offsets, flush=True)
            assert offsets['overflow'] <= 1 and min(offsets['result'], offsets['title']) >= 0, name
            if w in (390, 1440):
                page.screenshot(path=dest/(name+'.jpg'), quality=96)
            if w in (320, 768) and i not in (0, COUNTS[key]-1):
                continue
            button = item.locator('.enlarge')
            button.scroll_into_view_if_needed()
            top = page.locator('#main').evaluate('el=>el.scrollTop')
            if mobile:
                button.tap()
            else:
                button.press('Enter')
            dialog = page.locator('#viewer[open]')
            dialog.wait_for()
            visual = dialog.locator('.viewport img').first
            assert visual.get_attribute('alt') == images.first.get_attribute('alt')
            assert dialog.locator('#view-title').inner_text() == item.locator('h3').inner_text()
            visual.evaluate('img=>img.decode()')
            if name in ('ai-hub','landing-zone','sentinel','engie-team','translation'):
                page.screenshot(path=dest/(name+'-large.jpg'), quality=95)
            zoom = dialog.locator('[data-zoom]')
            zoom.click()
            assert dialog.locator('.viewport').evaluate('e=>e.scrollWidth>e.clientWidth')
            zoom.click()
            assert dialog.locator('.viewport').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            if key == 'side-projects':
                dialog.locator('[data-next]').click()
                next_row = rows.nth((i+1) % COUNTS[key])
                assert dialog.locator('#view-title').inner_text() == next_row.locator('h3').inner_text()
                assert visual.get_attribute('alt') == next_row.locator('.evidence > img').first.get_attribute('alt')
                visual.evaluate('img=>img.decode()')
                page.keyboard.press('ArrowLeft')
                assert dialog.locator('#view-title').inner_text()==item.locator('h3').inner_text()
            page.keyboard.press('Escape')
            dialog.wait_for(state='detached')
            assert page.evaluate('location.hash')=='#case-'+name
            assert stone.get_attribute('aria-pressed')=='true'
            if not mobile:
                assert button.evaluate('e=>document.activeElement===e')
            assert abs(page.locator('#main').evaluate('el=>el.scrollTop')-top)<2, name
            offsets['gallery']='PASS'
    page.evaluate('location.hash="certifications"')
    page.wait_for_selector('#certifications[data-reading]')
    reader = page.locator('#main')
    assert reader.evaluate('el=>el.tabIndex===0')
    reader.press('End')
    page.wait_for_function('document.querySelector("#main").scrollTop>0 || document.querySelector("#main").scrollHeight<=document.querySelector("#main").clientHeight')
    page.evaluate('location.hash="activity"')
    page.wait_for_selector('#activity[data-reading]')
    options = page.locator('#activity [data-range]').all()
    assert len(options) >= 2
    for option in options:
        option.press('Enter')
        assert option.get_attribute('aria-pressed') == 'true'
        counts = option.get_attribute('data-counts').split(',')
        assert int(page.locator('#daily-chart input').get_attribute('max')) == len(counts) - 1
        assert page.locator('#activity .annual:visible').get_attribute('id') == option.get_attribute('aria-controls')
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
