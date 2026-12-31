"""Run after build.cjs and d10-rules.cjs: python -B tests/oldshop.py.

Four fresh sessions in offline headless Edge. --build points to an alternate
candidate. --before tests original gestures and records the same milestones.
"""
import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright
from experience import digest, root


out = root/'tmp/breakfast'


def watch_paint(page, cdp, build):
    """Observe the shipped canvas. A no-op icon call is invisible in a screenshot."""
    page.evaluate("""() => {
        const c = document.querySelector('canvas').getContext('2d');
        const rect = c.fillRect, draw = c.drawImage, label = c.fillText;
        c.fillRect = function(x,y,w,h) {
            if(!x && !y && w===390 && h>=675)
                window.paintLog = {labels:[],icons:[],items:[],gears:[]};
            return rect.apply(this, arguments);
        };
        c.fillText = function(t,x,y) {
            paintLog.labels.push([String(t),x,y]);
            return label.apply(this, arguments);
        };
        c.drawImage = function(img,sx,sy,w,h,x,y,d) {
            if(w===328 && h===328 && sy===1 && d>80)
                paintLog.items.push([(sx-1)/330,x+d/2,y+d/2,d]);
            if(w===222 && h===222 && sx===673 && sy===1)
                paintLog.gears.push([x+d/2,y+d/2,d]);
            return draw.apply(this, arguments);
        };
        dispatchEvent(new Event('resize'));
    }""")
    # Breakpoint condition records the *call*, including a wrong source like
    # tea that would draw nothing. It never pauses or rewrites the HTML.
    with build.open('rb') as html:
        first_line = next(n+1 for n,line in enumerate(html) if b'function giftIcon(' in line)
    cdp.send('Debugger.enable')
    probe = cdp.send('Debugger.setBreakpointByUrl', dict(
        urlRegex=r'\.html$', lineNumber=first_line,
        condition='(window.paintLog.icons.push(Array.from(arguments)),false)'))
    assert probe['locations'], probe


def check_paint(s, label, frame):
    labels = [t for t,x,y in frame['labels']]
    assert 'undefined' not in ''.join(labels), (label,frame)
    if label in ('04-street','04-return'):
        assert '手作每单 +8' in labels and '自动每分 +5' in labels
        assert not any('已付' in t or '净赚' in t for t in labels)
        camera,robot = frame['items']
        gear, = frame['gears']
        assert camera[0]==2 and robot[0]==1 and camera[1]<gear[0]<robot[1]
        for key,xy in [('camera',camera[1:]),('robot',robot[1:]),('spare',gear)]:
            b, = [h for h in s['hits'] if h['id']==key]
            assert b['x']<=xy[0]<b['x']+b['w'] and b['y']<=xy[1]<b['y']+b['h']
    if s['stage']=='sell' or s['stage']=='choose' and label.endswith('give'):
        h = s['height']
        bottom = [(t,x,round(y)) for t,x,y in frame['labels'] if y>h-96]
        product = s['order']
        reward = {'camera':'招牌照','robot':'迎宾玩偶'}.get(product) if s['fixed'] else None
        profit = {'tea':30,'camera':40,'robot':50}[product] if s['fixed'] else 20
        title = f'上拖交货 · 净赚 {profit}'
        if reward:
            assert frame['icons']==[[product,65,h-56,59]], frame
            assert sorted(bottom)==sorted([(title,218,h-72),('交货得'+reward,218,h-40)]), frame
        else:
            assert not frame['icons'] and bottom==[(title,195,h-56)], frame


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
    if not before:
        watch_paint(page, cdp, build)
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
        return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',
                             'hejie-continuous-v100' if before else 'hejie-continuous-a1')

    def capture(label):
        s = state()
        info = {key:s.get(key) for key in ('stage','cash','parts','hits','inspection','shopGift','log')}
        info.update(label=label, events=(saved() or {}).get('events',[]))
        trace.append(info)
        if not before:
            info['paint'] = page.evaluate('paintLog')
            check_paint(s,label,info['paint'])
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

    def tap(key,delay=610):
        touch('touchStart',pos(key))
        touch('touchEnd')
        wait(delay)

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
        if not before:
            assert state()['fixed'] and state()['order']=='tea'
            assert page.evaluate("RiverGuild.giftTerms('tea')") is None
        drag('item','buyer','03-give')
        assert capture('04-street')['cash']==90
        if not before:
            settled = saved()
            tap('spare')
            drag('spare', first, cancel=True)
            assert saved()==settled
            drag('spare',first)
            assert state()['stage']=='buy' and state()['cash']==90 and state()['parts']==1
            tap('back')
            assert capture('04-return')['stage']=='map' and state()['cash']==90
            assert saved()['events']==settled['events']+[first,'back']
        for num, product in enumerate((first,'robot' if first=='camera' else 'camera'),5):
            k = str(num)+'-'
            at, old = pos(product), state()
            tap(at,610 if before else 380)
            quote = capture(k+'buy')
            if not before:
                history = saved()
                assert quote['stage']=='buy' and quote['cash']==old['cash'] and quote['parts']==old['parts']
                assert not {'fix','raw','item'}.intersection(h['id'] for h in quote['hits'])
                fee = {'camera':20,'robot':30}[product]
                assert f'付 {fee} 收下' in [t for t,x,y in trace[-1]['paint']['labels']]
                assert page.evaluate('performance.now()')-inputs[-1][0]==420
                tap(at)
                assert saved()==history and state()['stage']=='buy'
            tap('buy')
            s = capture(k+'owned')
            if not before:
                assert s['cash']==old['cash']-fee and s['parts']==old['parts']
                assert (s['stage']=='choose')==bool(s['parts'])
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
