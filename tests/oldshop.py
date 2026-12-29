"""Run after build.cjs and d10-rules.cjs: python -B tests/oldshop.py.

Four fresh sessions in offline headless Edge. --build points to an alternate
candidate. --before tests original gestures and records the same milestones.
"""
import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright
from experience import digest, out, root


def test_path(edge, build, before, width, first, repair, total):
    height = {320:568, 390:844, 412:915}[width]
    folder = out/('before' if before else 'after')/'oldshop'/f'{width}-{first}-{repair or "raw"}'
    folder.mkdir(exist_ok=True, parents=True)
    page = edge.new_page(viewport=dict(width=width, height=height), device_scale_factor=1,
                         is_mobile=True, has_touch=True, offline=True, service_workers='block')
    errors, trace, inputs, shots = [], [], [], {}
    page.on('pageerror', lambda e:errors.append(str(e)))
    start = datetime(2026, 12, 26, tzinfo=timezone.utc)
    page.clock.install(time=start)
    page.clock.pause_at(start + timedelta(seconds=2))
    page.goto(build.as_uri())
    if width == 412:
        page.evaluate("document.body.style.padding='54px 0 34px';window.dispatchEvent(new Event('resize'))")
    cdp = page.context.new_cdp_session(page)
    def wait(ms=800):
        page.clock.fast_forward(ms-80)
        page.clock.run_for(80)
    wait(1320)
    box = page.locator('canvas').first.bounding_box()
    scale = box['width']/390

    def state():
        s = page.evaluate('__week()')
        assert s['ready'] and not errors and not s['diskError'], errors
        return s

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('hejie-continuous-v100'))")

    def capture(label):
        s = state()
        info = {key:s.get(key) for key in ('stage','cash','parts','hits','inspection','shopGift','log')}
        info.update(label=label, events=(saved() or {}).get('events',[]))
        trace.append(info)
        f = folder/(label+'.png')
        page.screenshot(path=f)
        shots[f.name] = digest(f)
        return s

    def pos(key):
        if not isinstance(key, str):
            return key
        b = next((e for e in state()['hits'] if e['id']==key), None)
        assert b, (key, state()['stage'], state()['hits'])
        assert min(b['w'],b['h'])*scale >= 44 or before, (key,b,scale)
        return b['x']+b['w']/2, b['y']+b['h']/2

    def touch(kind, point=None):
        taps = [] if point is None else [dict(x=box['x']+scale*point[0],y=box['y']+scale*point[1],id=1)]
        inputs.append((page.evaluate('performance.now()'),kind,taps))
        cdp.send('Input.dispatchTouchEvent', dict(type=kind,touchPoints=taps))
        page.clock.run_for(40)

    def tap(key):
        touch('touchStart',pos(key))
        touch('touchEnd')
        wait(610)

    def drag(a, b, label=None, cancel=False):
        a, b = pos(a), pos(b)
        for i in range(11):
            touch('touchMove' if i else 'touchStart', [u+(v-u)*i/10 for u,v in zip(a,b)])
            if i==8 and label:
                capture(label)
        touch('touchCancel' if cancel else 'touchEnd')
        wait(1250)

    try:
        assert capture('01-entry')['cash']==60 and saved() is None
        buy = 'buy' if first=='robot' else 'item'
        buy_at = pos(buy)
        tap(buy_at)
        assert capture('02-wipe')['cash']==40
        paid = saved()
        if not before:
            tap(buy_at)
            assert paid == saved() and state()['stage']=='clean'
        x,y = pos('item')
        drag((x-87,y),(x+87,y))
        assert capture('03-sell')['stage']=='sell'
        drag('item','buyer','03-give')
        assert capture('04-street')['cash']==90
        for num, product in enumerate((first,'robot' if first=='camera' else 'camera'),5):
            k = str(num)+'-'
            tap(product)
            capture(k+'buy')
            tap('buy')
            s = capture(k+'owned')
            if s['stage']=='choose':
                if not before:
                    paid = saved()
                    tap('raw')
                    assert not capture(k+'previewSale')['inspection'] and saved()==paid
                    tap('fix')
                    assert capture(k+'previewFix')['inspection'] and saved()==paid
                    drag('fix','item',cancel=True)
                    drag('raw','buyer',cancel=True)
                    drag('fix','buyer')
                    assert saved()==paid and state()['stage']=='choose'
                if product==repair:
                    drag('fix','item',k+'dragfix')
                    assert capture(k+'fixed')['parts']==s['parts']-1
            card = not before and not repair
            drag('raw' if card else 'item','buyer',k+'give')
            assert len(capture(k+'street')['log'])==num-3
        s = state()
        gift = s['shopGift']
        assert (gift['source'] or '')==repair
        assert (gift['hand'],gift['rate'])==(8 if repair=='camera' else 0,5 if repair=='robot' else 0)
        assert s['cash']==total and s['parts']==int(not repair)
        assert sum(row['profit'] for row in s['log'])+60==total
        history = saved()
        tap('serveBack')
        wait(3750)
        capture('07-door')
        assert saved()==history
        page.reload()
        wait(1400)
        reloaded = state()
        assert reloaded['cash']==total and reloaded['shopGift']==gift and saved()==history
        print(width,first,repair or 'raw',total,'OK',flush=True)
    finally:
        page.context.close()
        report = dict(steps=trace,inputs=inputs,errors=errors,shots=shots)
        (folder/'trace.json').write_text(json.dumps(report,ensure_ascii=False,indent=1),encoding='utf8')


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build',type=Path)
    parser.add_argument('--before',action='store_true')
    opts = parser.parse_args()
    base = out/'before' if opts.before else root/'artifacts/v101'
    build = (opts.build or base/'我的破烂小店-V10.1.html').resolve(strict=True)
    with sync_playwright() as pw:
        edge = pw.chromium.launch(channel='msedge',headless=True)
        for case in ((390,'camera','camera',150),(320,'robot','robot',160),
                     (412,'camera','robot',160),(390,'robot','',130)):
            test_path(edge, build, opts.before, *case)
        edge.close()
