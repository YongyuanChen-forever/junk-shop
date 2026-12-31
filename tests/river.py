"""Offline street projections and touch routing. Build rules fixtures and HTML first."""
from datetime import datetime, timezone
from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tmp/round/river/checks'
FIXTURE = json.loads((ROOT / 'artifacts/v10/rules/fixtures.json').read_text(encoding='utf8'))['tea']


def exercise(browser, path, width, height, closed):
    label = str(width) + ('-closed' if closed else '-staffed')
    slot = FIXTURE
    if closed:
        count = slot['events'].index('buyBun') - 1
        slot = dict(slot, events=slot['events'][:count], times=slot['times'][:count])
    p = browser.new_page(viewport={'width': width, 'height': height}, offline=True,
                         is_mobile=True, has_touch=True, device_scale_factor=1)
    errors, results = [], []
    p.on('pageerror', lambda e: errors.append(str(e)))
    cdp = p.context.new_cdp_session(p)
    start = slot['times'][-1]
    p.clock.install(time=datetime.fromtimestamp(start/1000, timezone.utc))
    p.clock.pause_at(datetime.fromtimestamp((start+5000)/1000, timezone.utc))
    p.add_init_script('localStorage.setItem(...' +
                      json.dumps(['hejie-continuous-a1', json.dumps(slot)]) + ')')
    p.goto(path.as_uri())
    box = p.locator('canvas').bounding_box()

    def state():
        assert not errors, errors
        s = p.evaluate("""() => {
          const {hits,focus,zoom,camera,height,stage,modal,cash,business}=__week();
          return {hits,focus,zoom,camera,height,stage,modal,cash,site:business.site}
        }""")
        for h in s['hits']:
            if h.get('door'):
                assert h['w'] * box['width'] / 390 >= 44, h
                assert h['h'] * box['height'] / s['height'] >= 44, h
        return s

    def point(x, y):
        return [box['x']+x*box['width']/390, box['y']+y*box['height']/design_h]

    def tick():
        p.clock.fast_forward(1300)
        p.clock.run_for(64)

    def tap(pt, action):
        if isinstance(pt, str):
            h = next(a for a in state()['hits'] if a['id'] == pt)
            pt = point(h['x']+h['w']/2, h['y']+h['h']/2)
        p.touchscreen.tap(*pt)
        tick()
        st = state()
        results.append(dict(action=action, xy=pt, stage=st['stage'], focus=st['focus'],
                            zoom=st['zoom'], site=st['site'], modal=st['modal']))
        return st

    def pin(kind, *points):
        fingers = [dict(x=x, y=y, id=n+1) for n, (x,y) in enumerate(points)]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': fingers})
        p.clock.run_for(38)

    def assert_map(st):
        assert st['stage'] == 'map' and not st['modal'] and st['cash'] == cash, results[-1:]

    def door():
        return next(a['door'] for a in state()['hits'] if a.get('door') and a['id']=='bun')

    def photo(name):
        p.screenshot(path=OUT / f'{label}-{name}.png')

    def location(v, side=0):
        d = door()
        return point(d['cx']+side*d['w'], d['foot']-v*d['h'])

    tick()
    first = state()
    design_h, cash = first['height'], first['cash']
    assert_map(first)
    photo('street')
    if closed:
        for button in [location(.2), 'saleBun']:
            st = tap(button, 'see contract')
            assert st['modal'] == 'contract' and st['cash'] == cash, st
            st = tap('resume', 'decline')
            if st['stage'] == 'crafts':
                st = tap('back', 'street')
            assert_map(st)
            assert st['camera'] == first['camera']
    else:
        for all_shops in [False, True]:
            if all_shops:
                tap('atlas', 'overview')
            original = state()
            if all_shops:
                assert len([a for a in original['hits'] if a.get('door')])==10
            opened = tap('dMain', 'compare managers')
            assert any(a['id']=='previewTea' for a in opened['hits'])
            photo('pair')
            returned = tap('resume', 'return from comparison')
            assert_map(returned)
            for key in ['camera', 'focus', 'zoom', 'cash']:
                assert returned[key]==original[key], key
        # Select a different owned store and verify its action survives a panel.
        tea = tap('tea', 'visit teahouse')
        assert tea['site']=='tea'
        back = tap('back', 'return to teahouse')
        assert back['focus']=='tea' and any(a['id']=='shopVisit' for a in back['hits'])
        tap('dMain', 'recommendation')
        returned = tap('resume', 'close recommendation')
        assert returned['camera']==back['camera'] and returned['focus']=='tea'
        assert tap('shopVisit', 'revisit selected store')['site']=='tea'
        tap('back', 'return')
        tap('atlas', 'overview')
        tap('bun', 'breakfast counter')
        tap('back', 'street')
        for wide in [False, True]:
            for name, v in [('roof', .835), ('door', .19), ('sill', .015), ('clerk', .26)]:
                if wide:
                    st = tap('atlas', 'all shops')
                    assert st['zoom'] == 1
                st = state()
                if name == 'roof':
                    photo('all' if wide else 'close')
                    assert_map(tap(location(.84, .46), 'empty roof corner'))
                    assert_map(tap(location(.66, -.55), 'empty lane'))
                    assert state()['camera'] == st['camera']
                now = tap(location(v), ('atlas ' if wide else 'close ') + name)
                assert now['stage']=='crafts' and now['site']=='bun', results[-2:]
                assert_map(tap('back', 'back to street'))
        # A drag that started on the roof must not open a shop on release.
        anchor = location(.75)
        pin('Start', anchor)
        pin('Move', [anchor[0]-48, anchor[1]+19])
        pin('End')
        tick()
        moved = state()
        assert_map(moved)
        assert moved['camera'] != first['camera']
        anchor = location(.22)
        pin('Start', anchor)
        pin('Cancel')
        tick()
        assert_map(state())
        # Scale about the building, release both fingers, then retest projection.
        a, b = location(.5, -.33), location(.5, .33)
        pin('Start', a, b)
        pin('Move', [a[0]+19,a[1]], [b[0]-19,b[1]])
        pin('End')
        tick()
        zoomed = state()
        assert_map(zoomed)
        assert 1 < zoomed['zoom'] < moved['zoom']
        photo('pinch')
        assert_map(tap(location(.86, .455), 'pinched empty'))
        assert tap(location(.83), 'pinched roof')['site']=='bun'
        assert_map(tap('back', 'back after pinch'))
        # The order bubble is an explicit, separately actionable foreground element.
        opened = tap('guestOrder', 'order bubble')
        assert opened['stage']=='crafts' and opened['site']=='bun'
        assert 'prep0' in {h['id'] for h in opened['hits']}
        assert opened['cash'] == first['cash']
    assert not errors, errors
    (OUT/f'{label}.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf8')
    print(label, len(results), 'taps passed')
    p.close()


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--build', type=Path, default=ROOT / 'artifacts/v101/我的破烂小店-V10.1.html')
    candidate = args.parse_args().build.resolve(strict=True)
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        edge = pw.chromium.launch(channel='msedge', headless=True)
        for width, height in [(320,568), (390,844)]:
            for closed in [True, False]:
                exercise(edge, candidate, width, height, closed)
        edge.close()
