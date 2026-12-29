"""Offline breakfast touch routes. Run both build.cjs and d10-rules.cjs first.

Each isolated v100 log ends at the purchase of the shop. The game validates
that prefix on load. From there only the browser's touch input changes play.
"""
import argparse
import json
from pathlib import Path

from contracts import ROOT, SLOTS, SIZES, Trial, sync_playwright
from experience import digest

OUT = ROOT/'tmp/breakfast/routes'
BUILD = ROOT/'artifacts/v101/我的破烂小店-V10.1.html'
DISHES = {'makeBun': ('包子', 40), 'makeYoutiao': ('油条', 43),
          'makeSoy': ('豆浆', 47), 'makeEgg': ('蛋', 50)}
# Width, first purchase, repair, first recipe, gift action, reduced motion.
ROUTES = {
    'photo': (390, 'camera', 'camera', 'makeBun', 'drag', False),
    'doll': (320, 'robot', 'robot', 'makeBun', 'tap', False),
    'late': (412, 'robot', 'camera', 'makeSoy', 'later', True),
    'street': (390, 'camera', 'robot', 'makeEgg', 'street', False),
    'youtiao': (320, 'camera', 'camera', 'makeYoutiao', 'tap', True),
    'egg': (412, 'camera', 'camera', 'makeEgg', 'drag', False),
    'raw': (390, 'robot', '', 'makeBun', 'none', False),
    'drawer': (320, 'camera', 'camera', 'makeBun', 'tap', False),
}


def opening(first, repair):
    events = ['buy', 'wipe', 'sell']
    for product in (first, 'robot' if first == 'camera' else 'camera'):
        events.extend([product, 'buy'])
        if product == repair:
            events.extend(['fix', 'sell'])
        else:
            events.append('sell' if 'fix' in events else 'raw')
    events.extend(['bun', 'buyBun'])
    slot = SLOTS['before-hire']
    return dict(slot, events=events, times=slot['times'][:len(events)])


class Breakfast(Trial):
    def load(self):
        # Keep the advanced business clock across reloads of the same route.
        self.page.evaluate('n => {Date.now=()=>n}', self.start)
        # Record actual canvas labels, including the preview and payment quote.
        self.page.evaluate("""() => {
          const c = document.querySelector('canvas').getContext('2d');
          const rect = c.fillRect, text = c.fillText;
          window.labels = [];
          c.fillRect = function(x,y,w,h) {
            if (!x && !y && w === 390 && h >= 675) window.labels = [];
            return rect.apply(this, arguments);
          };
          c.fillText = function(label) {
            window.labels.push(String(label));
            return text.apply(this, arguments);
          };
        }""")
        if self.width == 412:
            self.page.evaluate("document.body.style.padding='54px 0 34px';dispatchEvent(new Event('resize'))")
        super().load()
        self.box = self.page.locator('canvas').first.bounding_box()
        self.scale = self.box['width']/390

    def frame(self, label):
        t = self.mark(label)
        t.update(self.page.evaluate("""() => {
          const s=__week();
          return {gift:s.shopGift, log:s.log, serving:s.serving, muted:s.muted,
            ready:s.ready, parts:s.parts, labels:window.labels};
        }"""))
        assert t['ready'] and t['muted'] and not self.errors, self.errors
        assert t['cash'] == 60 + sum(row['profit'] for row in t['log']), t
        assert 'undefined' not in ''.join(t['labels'])
        path = self.folder/(label+'.png')
        self.page.screenshot(path=path)
        self.shots[path.name] = digest(path)
        return t

    def at(self, point):
        x, y = point
        return self.box['x'] + x*self.scale, self.box['y'] + y*self.scale

    def centre(self, key):
        hits = [b for b in self.state()['hits'] if b['id'] == key]
        assert len(hits) == 1, (key, self.ids())
        b = hits[0]
        assert min(b['w'], b['h'])*self.scale >= 44, (key, b, self.scale)
        assert 0 <= b['x'] <= 390 - b['w'] and 0 <= b['y'] <= self.box['height']/self.scale - b['h'] + .1, b
        return self.at((b['x']+b['w']/2, b['y']+b['h']/2))

    def drag(self, start, end, mode='release'):
        self.mark('drag-'+mode, [start, end])
        self.touch('touchStart', start)
        for i in range(1, 10):
            self.touch('touchMove', [a+(b-a)*i/9 for a,b in zip(start, end)])
        if mode == 'suspend':
            self.page.evaluate("""() => {
              Object.defineProperty(document,'hidden',{configurable:true,value:true});
              document.dispatchEvent(new Event('visibilitychange'));
              delete document.hidden;
              document.dispatchEvent(new Event('visibilitychange'));
            }""")
            self.wait(340)
        self.touch('touchCancel' if mode == 'cancel' else 'touchEnd')

    def counter(self, label):
        t = self.frame(label)
        assert t['stage'] == 'crafts' or t['stage'] == 'map' and t['serving'], t
        assert not t['modal'] and 'bunTools' in self.ids(), self.ids()
        labels = ''.join(t['labels']).replace(' ', '')
        extra = 8 if t['gift']['active'] and t['gift']['source'] == 'camera' else 0
        for recipe, (name, price) in DISHES.items():
            self.centre(recipe)
            assert name + str(price+extra) in labels, (label, recipe, labels)
        if t['rate']:
            assert f"+{t['rate']}/分" in labels, (label, labels)
        if t['staff']['bun']:
            assert '阿福' in labels and DISHES[t['staff']['bun']][0] in labels, labels
        return t

    def cook(self, job, label, at=None):
        before = self.state()
        bonus = 8 if self.page.evaluate("__week().guild.gift === 'camera'") else 0
        assert self.tap(at or self.centre(job))['stage'] == 'making', self.ids()
        for step in range(2):
            g = self.page.evaluate('__week().workGesture')
            assert g, (job, step, self.ids())
            self.drag(self.at(g['from']), self.at(g['to']))
            if not step:
                self.wait(620)
        ready = self.mark('hand-off')
        assert ready['stage'] == 'customer' and ready['cash'] == before['cash'], ready
        self.wait(450 if self.quiet else 1800)
        assert self.state()['events'][-1] == 'deliver', (job, self.quiet, self.ids())
        self.wait(2300)
        t = self.counter(label)
        row = t['log'][-1]
        assert t['events'].count('deliver') == before['events'].count('deliver')+1
        assert row['id'] == job and row.get('giftBonus', 0) == bonus
        assert row['got'] == t['cash'] - before['cash'] == DISHES[job][1] + bonus, row
        return t

    def reenter(self, label, street_gift=False):
        old = self.state()
        self.tap('serveBack' if 'serveBack' in self.ids() else 'back', 1800)
        street = self.frame(label+'-street')
        assert street['stage'] == 'map' and not street['serving']
        if street_gift:
            self.tap('hangGift', 1500)
            assert self.state()['events'] == street['events'] + ['hangGift']
        self.refresh()
        if 'bun' not in self.ids():
            self.tap('atlas')
        self.tap('bun')
        if self.state()['stage'] == 'map':
            self.tap('bun')
        t = self.counter(label+'-inside')
        assert t['staff'] == old['staff'] and t['cash'] == old['cash']
        assert t['gift']['active'] == ('hangGift' in t['events'])
        return t

    def hang(self, before, job, mode):
        source = before['gift']['source']
        gift = self.centre('bunGift')
        hook = self.centre('bunHook')
        if mode == 'drag':
            for target, action in [(self.at((12,155)), 'release'), (hook,'cancel'), (hook,'suspend')]:
                self.drag(gift, target, action)
                self.wait(630)
                assert self.mark(action)['events'] == before['events']
        behind = self.centre('makeEgg')
        self.tap(gift, 420)
        self.tap(gift)
        quote = self.frame('preview')
        dish, price = DISHES[job]
        expected = f'{price}→{price+8}' if source == 'camera' else '12→17'
        labels = ''.join(quote['labels']).replace(' ', '')
        assert expected in labels and '免费' in labels, (expected, labels)
        assert source != 'camera' or dish in labels
        assert not set(DISHES).intersection(self.ids())
        assert quote['events'] == before['events'] and not quote['gift']['active']
        blocked = self.tap(behind)
        assert blocked['modal'] == 'bunQuote' and blocked['events'] == before['events']
        # Both controls sit over food. Repeating the dismissing tap at 420 ms
        # must not start a bun or youtiao order behind the closed sheet.
        later = self.centre('bunLater')
        self.tap(later, 420)
        dismissed = self.tap(later)
        assert not dismissed['modal'] and dismissed['stage'] == before['stage']
        assert dismissed['events'] == before['events'], dismissed['events']
        if mode == 'later':
            before = self.cook(job, 'deferred-order')
            assert 'hangGift' not in before['events']
            before = self.reenter('deferred')
        if mode == 'street':
            after = self.reenter('hung', street_gift=True)
        else:
            if mode == 'drag':
                self.drag(gift, hook)
                self.wait(1200)
            else:
                self.tap('bunGift')
                confirm = self.centre('serveGift')
                installed = self.tap(confirm, 420)
                repeated = self.tap(confirm, 1350)
                assert installed['events'][-1] == 'hangGift'
                assert repeated['events'] == installed['events'], repeated['events']
                assert repeated['stage'] == 'map' and not repeated['modal']
            after = self.counter('hung')
        assert after['events'].count('hangGift') == 1 and after['gift']['active']
        assert after['cash'] == before['cash'] and after['log'] == before['log']
        assert after['rate'] == (17 if source == 'robot' else 12)
        assert not {'bunGift','serveGift'}.intersection(self.ids())
        return after

    def elapse(self, ms):
        self.start += ms
        self.page.evaluate('n => {Date.now=()=>n}', self.start)
        self.wait(520)

    def changed_drawer(self):
        # On the photo route, 9 to 10 pending changes whether the hire is possible.
        self.reenter('drawer')
        self.elapse(49900)
        old = self.frame('press')
        assert (old['cash'], old['pending']) == (110, 9)
        point = self.centre('bunCollect')
        self.touch('touchStart', point)
        self.elapse(200)
        assert self.frame('holding')['pending'] == 10
        self.touch('touchEnd')
        self.wait(650)
        new = self.frame('release')
        assert new['events'] == old['events'] and new['cash'] == 110 and new['pending'] == 10
        self.tap(point, 420)
        self.tap(point)
        paid = self.counter('collected')
        assert paid['cash'] == 120 and paid['pending'] == 0
        assert paid['events'].count('collect') == 1 and 'staffOffer' in self.ids()
        return paid

    def hire(self, before, job):
        assert before['cash'] >= 120 and 'staffOrder' not in self.ids()
        point = self.centre('staffOffer')
        offer = self.tap(point, 420)
        assert offer['modal'] == 'contract'
        repeat = self.tap(point)
        assert repeat['events'] == offer['events'] and repeat['cash'] == before['cash']
        if repeat['modal'] == 'contract':
            self.tap('resume')
        self.tap('staffOffer')
        contract = self.frame('offer')
        income = before['rate']
        remaining = before['cash'] - 100
        text = ''.join(contract['labels']).replace(' ', '')
        assert '阿福' in text and '100' in text and '20' in text and str(remaining) in text
        assert f'{income}→{income+18}' in text and DISHES[job][0] in text, text
        assert not set(DISHES).intersection(self.ids())
        self.suspend()
        point = self.centre('signContract')
        self.tap(point, 420)
        self.tap(point, 3000)
        t = self.frame('hired')
        assert t['events'] == contract['events'] + ['hireBun']
        assert t['staff']['bun'] == job and t['cash'] == remaining and t['rate'] == income + 18
        self.elapse(60000)
        paid = self.frame('one-minute')
        assert paid['pending'] == t['pending']+t['rate'] and paid['cash'] == remaining
        assert paid['events'] == t['events']
        final = self.reenter('staff')
        assert final['rate'] == t['rate'] and final['events'].count('collect') == before['events'].count('collect')
        return final

    def play(self, job, repair, mode, quiet):
        self.quiet = quiet
        if quiet:
            self.page.emulate_media(reduced_motion='reduce')
            self.refresh()  # The game reads matchMedia on boot.
            assert self.page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
        opened = self.counter('start')
        assert opened['cash'] == {'camera':70, 'robot':80, '':50}[repair]
        assert opened['gift']['source'] == repair and opened['parts'] == int(not repair)
        assert not {'bunGift','bunHook','serveGift'}.intersection(self.ids())
        origin = self.centre(job)
        first = self.cook(job, 'first', origin)
        assert first['rate'] == 12
        if repair:
            t = self.hang(first, job, mode)
        else:
            assert not {'bunGift','bunHook','serveGift'}.intersection(self.ids())
            assert not first['gift']['source']
            t = first
        if self.name == 'drawer':
            t = self.changed_drawer()
        elif self.name == 'doll':
            assert t['cash'] == 120 and t['events'].count('deliver') == 1
        else:
            if self.name == 'photo':
                assert t['cash'] == 110 and 'staffOffer' not in self.ids()
                assert self.centre(job) == origin
            t = self.cook(job, 'second', origin)
            if self.name == 'photo':
                assert t['cash'] == 158
                t = self.reenter('photo')
        final = self.hire(t, job)
        if self.name == 'doll':
            assert final['cash'] == 20 and final['rate'] == 35
        print(self.name, self.width, job, 'wallet', final['cash'], 'rate', final['rate'], 'OK', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', type=Path, default=BUILD)
    parser.add_argument('routes', nargs='*')
    args = parser.parse_args()
    build = args.build.resolve(strict=True)
    checksum = digest(build)
    SIZES[412] = 915
    with sync_playwright() as pw:
        edge = pw.chromium.launch(channel='msedge', headless=True)
        for name in args.routes or ROUTES:
            width, first, repair, job, mode, quiet = ROUTES[name]
            SLOTS['breakfast'] = opening(first, repair)
            t = Breakfast(edge, build, width, 'breakfast', 0)
            t.name = name
            t.folder = OUT/name
            t.folder.mkdir(parents=True, exist_ok=True)
            report = dict(build=checksum, name=name, job=job, mode=mode,
                          width=width, reducedMotion=quiet, errors=t.errors, steps=t.traces, shots=t.shots)
            try:
                t.play(job, repair, mode, quiet)
            finally:
                (t.folder/'trace.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), 'utf8')
                t.page.context.close()
        edge.close()
