"""Check the self-contained studio with the network disabled."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, shutil
doc=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--enable-unsafe-swiftshader','--disable-gpu-compositing'])
 for w,h in [(1280,800),(390,844),(320,640),(844,390)]:
  p=b.new_page(viewport=dict(width=w,height=h),reduced_motion="reduce")
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:320]) if m.type=='error' else None)
  p.on('request',lambda r:errors.append(r.url) if r.url.startswith("http") else None)
  p.context.set_offline(True)
  p.set_content(doc)
  p.wait_for_timeout(330)
  assert p.locator('#counter').inner_text()=='000'
  assert p.locator('#error').is_hidden()
  assert p.evaluate('document.documentElement.scrollWidth')<=w
  assert p.evaluate("document.documentElement.scrollHeight")<=h
  p.locator('button[data-frame="0"]').click()
  p.locator('#still').click()
  p.wait_for_timeout(480)
  a=p.screenshot(path=out/f'Studio-{w}.png')
  p.wait_for_timeout(650)
  b1=p.screenshot()
  assert a!=b1 and p.locator('#counter').inner_text()=='000'
  p.locator('button[data-frame="310"]').click()
  p.wait_for_timeout(480)
  assert p.locator('#counter').inner_text()=='310' and p.locator('#play').inner_text()=='Pause'
  p.locator('#play').click()
  p.wait_for_timeout(320)
  p.mouse.move(7,7)
  p.wait_for_timeout(420)
  paused=p.screenshot()
  p.wait_for_timeout(430)
  assert paused==p.screenshot()
  cv=p.locator('canvas')
  cv.focus()
  p.keyboard.press('ArrowRight')
  p.keyboard.press('+')
  p.wait_for_timeout(320)
  assert float(cv.get_attribute('data-yaw'))>0.1 and float(cv.get_attribute('data-zoom'))>1 and p.locator('#counter').inner_text()=='310'
  p.locator('#home').click()
  p.wait_for_timeout(260)
  assert float(cv.get_attribute('data-zoom'))==1
  p.locator('#still').click()
  p.locator('button[data-frame="450"]').click()
  p.keyboard.press('ArrowRight')
  p.wait_for_timeout(360)
  assert p.locator('#counter').inner_text()=='451'
  p.locator('#speed').select_option("0.5")
  p.locator('#quality').select_option("low")
  p.locator('#reverse').click()
  p.wait_for_timeout(1000)
  p.locator('#play').click()
  n=int(p.locator('#counter').inner_text())
  assert n<451
  assert p.locator('#play').inner_text().endswith("Lecture")
  assert not errors,errors[:2]
  print(w,'OK offline, living hold and pause, zoom, turn, reset, next and reverse',n,flush=True)
  p.close()
 b.close()
