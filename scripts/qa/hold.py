"""Test progressive unfolding and reversal on a mouse and an emulated touchscreen."""
from explore import options, Exploration, sync_playwright, view, require, load, center, dispatch


def hold(audit, size, touch):
    with audit.page(size, is_mobile=touch, has_touch=touch) as page:
        load(page, audit.target)
        x, y = center(page)
        session = page.context.new_cdp_session(page) if touch else None
        def start():
            if touch:
                dispatch(session, 'touchStart', [(x,y)])
            else:
                page.mouse.move(x, y)
                page.mouse.down()
            page.wait_for_selector('html[data-lifting]')
        def move(t):
            dy = t * size[1] * .32
            if touch:
                dispatch(session, 'touchMove', [(x,y-dy)])
            else:
                page.mouse.move(x,y-dy,steps=6)
            page.wait_for_timeout(360)
        def end():
            if touch:
                dispatch(session,'touchEnd',[])
            else:
                page.mouse.up()
        def save(key):
            page.screenshot(path=audit.out / f'{key}-{size[0]}.png')
        canvas = page.locator('#stage canvas').element_handle()
        start()
        move(.56)
        save('lift')
        move(.03)
        save('return')
        end()
        page.wait_for_selector('html:not([data-lifting],[data-folding])')
        view(page,'seed')
        start()
        move(.81)
        save('almost-open')
        end()
        view(page,'atlas')
        require(canvas.evaluate("c=>c===document.querySelector('#stage canvas')"),'Canvas replaced')
        page.keyboard.press('Escape')
        # Holding again during the return must never reuse the previous lift.
        page.wait_for_selector('html[data-view=seed][data-folding]')
        x, y = center(page)
        if touch:
            dispatch(session, 'touchStart', [(x,y)])
        else:
            page.mouse.move(x, y)
            page.mouse.down()
        page.wait_for_selector('#stage[data-pressing]')
        page.wait_for_timeout(440)
        end()
        page.wait_for_selector('html:not([data-folding])')
        view(page,'seed')
        page.locator('#guide').click()
        page.locator('#how[open]').wait_for()
        page.keyboard.press('Escape')
        page.locator('#how[open]').wait_for(state='detached')
        if session:
            session.detach()


if __name__ == '__main__':
    args=options()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
                                      args=['--enable-unsafe-swiftshader'] if args.swiftshader else [])
        audit=Exploration(browser,args)
        audit.run('mouse',hold,audit,(1440,900),False)
        audit.run('touch',hold,audit,(390,844),True)
        browser.close()
        raise SystemExit(int(any(v['status']!='PASS' for v in audit.results['tests'].values())))
