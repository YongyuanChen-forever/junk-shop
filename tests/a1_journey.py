"""A1 full.html fresh-start touch path. Build the A1 pages and D10 fixtures first."""
import json
import math
import traceback

from playwright.sync_api import sync_playwright

import a1_safety as safety
from experience import TICK, digest


def old_shop_drag(t, start, end, dur=10):
    # Same curve as the original experience.run. Before a sale, cash already
    # reflects the purchase but the ledger does not contain its receipt yet.
    def point(target):
        if not isinstance(target, str):
            return target
        hits = t.page.evaluate('window.__week().hits')
        boxes = [b for b in hits if b['id'] == target]
        assert len(boxes) == 1, (target, [b['id'] for b in hits])
        b = boxes[0]
        return (t.box['x'] + (b['x'] + b['w']/2)*t.k,
                t.box['y'] + (b['y'] + b['h']/2)*t.k)

    x, y = point(start)
    u, v = point(end)
    for j in range(dur+1):
        f = .5 - .5*math.cos(math.pi*j/dur)
        t.touch('Start' if j == 0 else 'Move', (x+(u-x)*f, y+(v-y)*f))
        t.wait(TICK)
    t.touch('End')


def journey(t, readonly=False):
    def step(name, cash, rate=None):
        s = t.mark(name, True)
        print(name, s['stage'], s['modal'], s['cash'], s['rate'], flush=True)
        assert not s['err'] and s['cash'] == cash
        if rate is not None:
            assert s['rate'] == rate
        return s

    step('01-fresh', 60)
    if not readonly:
        assert not t.save()
    t.tap('item', 500)
    x, y = t.xy('item')
    old_shop_drag(t, (x-85*t.k, y), (x+85*t.k, y), 11)
    t.wait(900)
    old_shop_drag(t, 'item', 'buyer')
    t.wait(1400)
    step('02-radio', 90)

    for item, label, wallet in [('camera', '03-camera', 130), ('robot', '04-robot', 150)]:
        t.tap(item, 850)
        t.tap('buy' if 'buy' in t.ids() else 'item', 600)
        if item == 'camera':
            old_shop_drag(t, 'fix', 'item')
            t.wait(900)
        old_shop_drag(t, 'item', 'buyer')
        t.wait(1150)
        step(label, wallet)

    t.tap('saleBun', 1600)
    assert step('05-contract', 150)['modal'] == 'contract'
    t.tap('signContract', 1350)
    opening = step('06-open', 70)
    assert opening['rate'] == 0
    assert 'prep0' in t.ids() and opening['kitchen']['pots'] == [None]*4
    t.tap('prep0', 2000)
    assert step('07-ready', 70)['kitchen']['pots'][0]['phase'] == 'ready'
    t.pay(0)
    t.wait(650)
    step('08-first', 110, 12)
    if readonly:
        t.tap('serveBack' if 'serveBack' in t.ids() else 'back', 1500)
        back=step('readonly-back',110,12)
        assert back['stage']=='map' and not back['serving']
        return
    t.tap('bunGift', 800)
    assert step('09-preview', 110)['modal'] == 'bunQuote'
    t.tap('serveGift', 1400)
    gift = step('10-photo', 110, 12)
    assert gift['kitchen']['quotes'][:2] == [48, 51]

    jobs = [seat['job'] for seat in gift['kitchen']['seats']]
    i = next(index for index, job in enumerate(safety.DISHES) if job in jobs)
    wallet = 110 + gift['kitchen']['quotes'][i]
    t.tap('prep'+str(i), 2000)
    t.pay(i)
    t.wait(500)
    step('11-second', wallet, 12)
    t.tap('staffOffer', 700)
    assert step('12-hire-offer', wallet)['modal'] == 'contract'
    t.tap('signContract', 3200)
    wallet -= 100
    hired = step('13-hired', wallet, 30)
    assert hired['staff'] == safety.DISHES[i]
    t.tap('bunTools', 700)
    assert step('14-tools', wallet, 30)['modal'] == 'bunTools'
    assert {'manageShop', 'equipment', 'growView', 'upBun', 'roster', 'resume'} <= set(t.ids()), t.ids()
    t.tap('resume', 650)
    assert 'prep0' in t.ids()
    step('15-back', wallet, 30)
    t.refresh()
    t.reopen()
    assert step('16-reopen', wallet, 30)['staff'] == hired['staff']
    events = t.save()['events']
    assert events.count('hireBun') == 1 and events.count('deliver') == 2, events
    assert t.finish() == wallet
    t.report.update(passed=True, oldKeysIntact=True, wallet=wallet)


if __name__ == '__main__':
    safety.OUT = safety.ROOT/'tmp/a1-path'
    with sync_playwright() as pw:
        edge = pw.chromium.launch(channel='msedge', headless=True)
        run = safety.Run(edge, 'full', quick=False)
        run.report.update(passed=False, build=digest(run.file))
        try:
            journey(run)
        except Exception:
            run.report['failure'] = traceback.format_exc()
            raise
        finally:
            run.page.context.close()
            edge.close()
            (safety.OUT/'report.json').write_text(
                json.dumps(run.report, ensure_ascii=False, indent=1), encoding='utf8')
