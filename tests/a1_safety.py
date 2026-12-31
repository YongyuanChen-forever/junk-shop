"""Black-box A1 kitchen checks. Run node preview/wharf/d10-rules.cjs and build A1 first.

Only temporary Edge contexts, isolated fixtures and CDP touch events. Re-check
the resulting on-disk event logs against the unchanged RiverGuild.replayD.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import traceback

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'tmp/a1-safety'
BUILD = ROOT/'artifacts/a1'
RELEASE = ROOT/'artifacts/v101/我的破烂小店-V10.1.html'
SLOTS = json.loads((ROOT/'artifacts/v10/rules/fixtures.json').read_text('utf8'))
DISHES = ['makeBun', 'makeYoutiao', 'makeEgg', 'makeSoy']
KEY = 'hejie-continuous-v100'
OLD = 'hejie-guild-v78'
SIZES = {320: 568, 390: 844, 412: 915}
CLOCK = 1797926400000


def fixture(name, *events):
    slot = SLOTS[name]
    return dict(slot, events=slot['events']+list(events),
                times=slot['times']+[slot['times'][-1]]*len(events))


def when(ms):
    return datetime.fromtimestamp(ms/1000, timezone.utc)


def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()


class Run:
    """Time advances only under the test clock. No state setter in the game."""
    def __init__(self, edge, name, width=390, seed=None, quick=True, reduced=False, production=False):
        self.name = name
        self.file = BUILD/('quick.html' if quick else 'full.html')
        self.v78 = bool(seed and seed['v']==78)
        self.key = ('a1-quick/' if quick else 'a1-full/')+(OLD if self.v78 else KEY)
        if production:
            self.file = RELEASE
            self.key = 'hejie-continuous-a1'
            assert not self.v78, 'Only new saves can go in the production slot'
        self.folder = OUT/name
        self.folder.mkdir(parents=True, exist_ok=True)
        self.width = width
        self.trace, self.errors, self.inputs, self.receipts = [], [], [], []
        self.report = dict(width=width, height=SIZES[width], reduced=reduced, source=self.file.name,
                           browser=edge.version, simulation=True, steps=self.trace,
                           errors=self.errors, touches=self.inputs, receipts=self.receipts)
        self.page = p = edge.new_page(viewport=dict(width=width, height=SIZES[width]),
                                      has_touch=True, device_scale_factor=1, is_mobile=True,
                                      offline=True, service_workers='block',
                                      reduced_motion='reduce' if reduced else 'no-preference')
        p.on('pageerror', lambda error: self.errors.append(str(error)))
        self.cdp = p.context.new_cdp_session(p)
        # Exercise the isolation barrier with genuine, distinct old slots.
        self.sentinels = {
            KEY: json.dumps(SLOTS['after-hire']),
            OLD: json.dumps(dict(v=78, legacyCount=0, events=[], times=[], seed=12, muted=True)),
        }
        if production:
            self.sentinels.update({'hejie-ranks-v77':'unreadable','hejie-business-v76':'unreadable',
                                   'a1-quick/'+KEY:json.dumps(SLOTS['before-hire']),
                                   'a1-full/'+KEY:json.dumps(SLOTS['tea'])})
            p.add_init_script("""const get=Storage.prototype.getItem;
                window.slotReads=[];
                Storage.prototype.getItem=function(k){slotReads.push(k);return get.apply(this,arguments)};""")
        boot = self.sentinels.copy()
        if seed:
            boot[self.key] = json.dumps(seed)
        p.add_init_script("""if (location.protocol==='file:' && !localStorage.length) {
          for(const [k,v] of Object.entries("""+json.dumps(boot)+""")) localStorage.setItem(k,v);
        }
        const write = Storage.prototype.setItem;
        window.failedWrites = 0;
        Storage.prototype.setItem=function(k,v){
          if(window.noWrite) {
            window.failedWrites++;
            throw new DOMException('isolated storage full', 'QuotaExceededError');
          }
          return write.apply(this, arguments);
        }""")
        self.start = max(CLOCK, seed['times'][-1] if seed and seed['times'] else 0)
        p.clock.install(time=when(self.start-1100))
        p.clock.pause_at(when(self.start))
        p.goto(self.file.as_uri())
        self.load()
        if production:
            assert p.evaluate('slotReads') == [self.key], 'production consulted another slot'

    def load(self):
        # A simulated safe top and bottom, including a capsule-sized reserve.
        top, bottom = {320: (60, 0), 390: (0, 0), 412: (94, 34)}[self.width]
        self.page.evaluate("""([t,b])=>{
          document.body.style.padding=t+'px 0 '+b+'px';
          dispatchEvent(new Event('resize'));
        }""", [top, bottom])
        self.wait(1350)
        self.box = self.page.locator('canvas').first.bounding_box()
        self.k = self.box['width']/390
        assert self.box['y'] >= top-1
        assert self.box['y']+self.box['height'] <= SIZES[self.width]-bottom+1
        self.report['canvas'] = self.box

    def read(self):
        assert not self.errors, self.errors
        s = self.page.evaluate("""()=>{
          const w=__week(), g=w.shopIncome;
          return {t:Date.now(),stage:w.stage,modal:w.modal,ready:w.ready,
            err:w.diskError, cash:w.cash,rate:g.rate, pending:g.amount,order:g.order,
            serial:w.guild.d10?.deliveries, log:w.log, milk:w.empire.stock.milk,
            posts:w.guild.posts,staff:w.business.staff.bun,kitchen:w.kitchen,muted:w.muted,
            hits:w.hits, serving:w.serving};
        }""")
        assert s['ready'] and s['modal'] != 'broken', s
        # The radio is paid for at purchase. Its receipt is created only at sale.
        radio_purchase = 20 if not s['log'] and s['stage']=='clean' else 0
        assert s['cash'] == 60-radio_purchase+sum(r['profit'] for r in s['log']), s['log'][-3:]
        return s

    def save(self):
        return self.page.evaluate('k=>JSON.parse(localStorage.getItem(k))', self.key)

    def wait(self, ms):
        self.page.clock.run_for(ms)
        assert not self.errors, self.errors

    def hide(self, ms):
        self.page.evaluate("""()=>{
            Object.defineProperty(document,'hidden',{value:true,configurable:true});
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
        self.wait(ms)
        self.page.evaluate("""()=>{
            delete document.hidden;
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
        self.wait(300)

    def mark(self, name, picture=False):
        s = self.read()
        item = dict(s, name=name)
        item['log'] = s['log'][-2:]
        item['hits'] = [b['id'] for b in s['hits']]
        if picture:
            self.page.screenshot(path=self.folder/(name+'.png'))
        self.trace.append(item)
        return s

    def home(self):
        a = self.mark('start', True)
        assert (a['cash'],a['rate']) == (110,12)
        assert [q['job'] for q in a['kitchen']['seats']] == DISHES[:2], a
        assert a['kitchen']['pots'] == [None]*4
        return a

    def size_check(self, tag):
        s = self.read()
        boxes = {}
        for b in s['hits']:
            if not b['id'].startswith(('prep','pot','seat')):
                continue
            x,y = self.box['x']+b['x']*self.k, self.box['y']+b['y']*self.k
            w,h = b['w']*self.k, b['h']*self.k
            assert 0 <= b['x'] <= 390-b['w']+.01
            assert 0 <= b['y'] <= self.box['height']/self.k-b['h']+.15
            assert min(w,h)>=44, (b,self.k)
            for key,(xx,yy,ww,hh) in boxes.items():
                assert min(x+w,xx+ww)<=max(x,xx)+.02 or min(y+h,yy+hh)<=max(y,yy)+.02, (b,key)
            boxes[b['id']] = [x,y,w,h]
        assert len(boxes)>=4, boxes
        self.report.setdefault('hitboxes',{})[tag] = boxes

    def xy(self, target):
        if not isinstance(target,str):
            return target
        hits = self.read()['hits']
        points = [b for b in hits if b['id']==target]
        assert len(points)==1, (target,[b['id'] for b in hits])
        b = points[0]
        return (self.box['x']+(b['x']+b['w']/2)*self.k, self.box['y']+(b['y']+b['h']/2)*self.k)

    def touch(self, kind, at=None):
        xy = self.xy(at)
        self.inputs.append([self.page.evaluate('Date.now()')-self.start,kind,at,xy])
        pts = [dict(x=xy[0], y=xy[1], id=1)] if xy else []
        self.cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=pts))

    def tap(self, target, after=85):
        self.touch('Start',target)
        self.wait(45)
        self.touch('End')
        self.wait(after)

    def pay(self, i, target=None, duplicate=False):
        before = self.read()
        xy = self.xy(target or 'pot'+str(i))
        self.tap(xy,after=30)
        moving = self.mark('passing-'+str(i))
        assert moving['cash']==before['cash'] and moving['kitchen']['pots'][i]['phase']=='passing'
        if duplicate:
            self.tap(xy)
            self.tap(xy)
        self.wait(1200)
        after = self.mark('paid-'+str(i))
        assert after['serial']==before['serial']+1 and len(after['log'])==len(before['log'])+1
        row = after['log'][-1]
        assert row['id']==DISHES[i] and row['site']=='bun' and not row['paid'], row
        assert after['cash']-before['cash']==row['got'] and not after['kitchen']['pots'][i]
        self.receipts.append(dict(row, wallet=after['cash'],pending=after['pending']))
        return after

    def refresh(self):
        self.page.reload()
        self.load()
        return self.mark('refresh')

    def reopen(self):
        if 'prep0' in self.ids():
            return
        if 'bun' not in self.ids():
            self.tap('atlas',700)
        self.tap('bun',1050)
        if 'prep0' not in self.ids():
            self.tap('bun',1050)
        assert 'prep0' in self.ids(), self.ids()

    def ids(self):
        return [b['id'] for b in self.read()['hits']]

    def finish(self):
        s = self.mark('end',True)
        assert not s['err'] and not self.errors
        saved = self.save()
        assert saved and saved['v']==(78 if self.v78 else 100)
        assert all(self.page.evaluate('k=>localStorage.getItem(k)',k)==raw
                   for k,raw in self.sentinels.items())
        # The existing engine must independently reconstruct all business
        # state without access to the new kitchen or its animations.
        replay = subprocess.run(['node','-e',"""
          const game=require('./preview/wharf/guild.js');
          const raw=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
          const s=raw.v===78 ? game.replay(raw) : game.replayD(raw);
          console.log(JSON.stringify({cash:s.cash,log:s.log,n:s.guild.d10?.deliveries??null}));
        """],input=json.dumps(saved),text=True,encoding='utf8',cwd=ROOT,
                                capture_output=True,check=True)
        out = json.loads(replay.stdout)
        assert (s['cash'],s['log'],s['serial'])==(out['cash'],out['log'],out['n'])
        self.report.update(events=saved['events'],times=saved['times'],replay=True)
        return s['cash']

def order(t, first):
    start = t.home()
    assert [x['who'] for x in start['kitchen']['seats']]==[0,4]
    t.size_check('start')
    t.tap('prep0')
    t.tap('prep1')
    pots = t.mark('two-cooking', True)['kitchen']['pots']
    assert [p['phase'] for p in pots[:2]]==['cooking','cooking']
    assert len({p['id'] for p in pots[:2]})==2
    assert all(1200<=p['end']-p['start']<=1800 for p in pots[:2])
    t.wait(1900)
    cooked = t.mark('ready',True)
    t.size_check('ready')
    assert cooked['cash']==start['cash'] and all(p['phase']=='ready' for p in cooked['kitchen']['pots'][:2])
    a=t.pay(first,duplicate=True)
    assert a['cash']==[158,161][first]
    other=1-first
    assert a['kitchen']['seats'][other]==start['kitchen']['seats'][other]
    assert a['kitchen']['pots'][other]['phase']=='ready'
    b=t.pay(other,'seat'+str(other))
    assert b['cash']==209 and b['serial']==start['serial']+2
    t.wait(2300)
    assert t.refresh()['cash']==209


def early(t):
    init=t.home()
    prep=t.xy('prep0')
    t.touch('Start',prep)
    t.touch('Move','prep1')
    t.touch('End')
    t.wait(300)
    t.touch('Start',prep)
    t.touch('Cancel')
    t.wait(250)
    assert t.read()['kitchen']['pots']==[None]*4
    t.tap(prep)
    p=t.read()['kitchen']['pots'][0]
    t.tap(prep)
    assert t.read()['kitchen']['pots'][0]['id']==p['id']
    t.tap('pot0')
    t.tap('seat0')
    t.touch('Start','pot0')
    t.wait(1700)
    t.touch('End')
    t.wait(800)
    t.tap('seat1')
    t.wait(850)
    a=t.mark('no-queued-touch',True)
    assert a['cash']==110 and a['serial']==init['serial']
    assert a['kitchen']['pots'][0]['phase']=='ready'
    t.touch('Start','pot0')
    t.hide(650)
    t.touch('End')
    t.wait(700)
    assert t.read()['cash']==110
    assert t.pay(0)['cash']==158


def all_pots(t):
    start=t.home()
    for i in [2,3,0,1]:
        t.tap('prep'+str(i))
    pots=t.mark('four-cooking',True)['kitchen']['pots']
    assert all(p and p['phase']=='cooking' for p in pots)
    assert len({p['id'] for p in pots})==4
    t.wait(1900)
    t.page.clock.fast_forward(75000)
    t.wait(250)
    t.tap('pot2')
    t.tap('pot3')
    t.wait(600)
    a=t.mark('four-ready',True)
    t.size_check('four-ready')
    assert a['cash']==110 and a['pending']>0
    assert all(p['phase']=='ready' for p in a['kitchen']['pots'])
    t.tap('pot0',after=35)
    t.tap('pot1',after=35)
    both=t.mark('two-passing',True)
    assert both['cash']==110
    assert [p['phase'] for p in both['kitchen']['pots'][:2]]==['passing','passing']
    t.wait(430)
    t.tap('pot2',after=40)
    swapping=t.mark('customer-exchange',True)
    assert swapping['cash']==209 and swapping['kitchen']['pots'][2]['phase']=='ready'
    t.wait(1200)
    b=t.mark('prepped-first',True)
    assert b['serial']==a['serial']+2 and b['cash']==209
    assert set(q['job'] for q in b['kitchen']['seats'])==set(DISHES[2:])
    t.pay(3)
    c=t.pay(2)
    assert c['cash']==322 and c['serial']==start['serial']+4
    assert c['kitchen']['pots']==[None]*4


def restore(t):
    t.home()
    t.tap('prep0')
    t.tap('prep1')
    old=t.read()['kitchen']
    t.hide(5200)
    t.wait(2050)
    a=t.mark('foreground',True)
    assert a['cash']==110 and a['kitchen']['seats']==old['seats']
    assert [p['id'] for p in a['kitchen']['pots'][:2]]==[p['id'] for p in old['pots'][:2]]
    t.tap('prep2')
    t.refresh()
    t.reopen()
    t.wait(2000)
    b=t.mark('after-reload',True)
    assert b['cash']==110 and b['kitchen']['seats']==old['seats']
    assert all(p['phase']=='ready' for p in b['kitchen']['pots'][:3])
    t.tap('pot1',after=70)
    assert t.read()['kitchen']['pots'][1]['phase']=='passing'
    t.refresh()
    t.reopen()
    t.wait(1200)
    c=t.mark('resume-passing',True)
    assert c['cash']==161 and not c['kitchen']['pots'][1]
    assert c['kitchen']['pots'][0]['phase']==c['kitchen']['pots'][2]['phase']=='ready'
    assert t.pay(0)['cash']==209
    assert t.pay(2)['cash']==267
    assert t.refresh()['cash']==267


def street(t):
    t.home()
    t.tap('prep0')
    t.tap('prep1')
    old=t.read()['kitchen']
    t.tap('bunTools',after=350)
    assert t.mark('tools',True)['modal']=='bunTools'
    t.tap('resume',after=600)
    t.tap('serveBack' if 'serveBack' in t.ids() else 'back',after=1350)
    a=t.mark('street',True)
    assert a['stage']=='map' and not a['serving'] and a['cash']==110
    t.refresh()
    t.reopen()
    t.wait(2050)
    b=t.mark('inside',True)
    assert b['kitchen']['seats']==old['seats']
    assert all(p['phase']=='ready' for p in b['kitchen']['pots'][:2])
    assert t.pay(1)['cash']==161
    assert t.pay(0)['cash']==209


def ship(t, first):
    a=t.mark('boat',True)
    assert a['cash']==62 and a['posts'][0]=='tea'
    assert a['order']['job']==DISHES[1] and a['order']['bonus']==25
    assert {q['job'] for q in a['kitchen']['seats']}==set(DISHES[:2])
    assert all(q['who']!=0 for q in a['kitchen']['seats'])
    t.tap('prep0')
    t.tap('prep1')
    t.wait(2050)
    b=t.pay(first,duplicate=True)
    assert b['cash']==[110,138][first]
    assert bool(b['order'])==(first==0)
    c=t.pay(1-first)
    assert c['cash']==186 and not c['order']
    assert sum('shipBonus' in r for r in c['log'])==1
    assert all(q['who']!=0 for q in c['kitchen']['seats'])
    assert t.refresh()['cash']==186
    t.reopen()
    for _ in range(5):
        a=t.read()
        assert all(q['who']!=0 for q in a['kitchen']['seats'])
        targets=[DISHES.index(q['job']) for q in a['kitchen']['seats']]
        i=1 if 1 in targets else targets[0]
        t.tap('prep'+str(i))
        t.wait(2100)
        d=t.pay(i)
        if i==1:
            assert d['log'][-1]['got']==51
            assert sum('shipBonus' in r for r in d['log'])==1
            return
    raise AssertionError('no repeat youtiao order')


def stock(t, first):
    a=t.mark('milk-stock')
    assert a['cash']==152 and a['milk']==1
    # Capture the visible counter prices from the last painted frame, not only
    # the observer's prices. Avoid modifying any artwork or the game state.
    t.page.evaluate("""()=>{
      const c=document.querySelector('canvas').getContext('2d');
      const start=c.fillRect, draw=c.fillText;
      const h=__week().height;
      window.painted=[];
      c.fillRect=function(x,y,w,h){
        if(!x&&!y&&w===390&&h>=675)window.painted=[];
        return start.apply(this,arguments);
      };
      c.fillText=function(txt,x,y){
        if(y>=h*.90&&y<h*.96&&/^\\d+$/.test(txt))window.painted.push(String(txt));
        return draw.apply(this,arguments);
      };
    }""")
    t.tap('prep0')
    t.tap('prep1')
    t.wait(2300)
    assert t.read()['kitchen']['quotes'][:2]==[73,76]
    initial=t.page.evaluate('window.painted')
    assert '73' in initial and '76' in initial,initial
    t.tap('pot'+str(first),after=65)
    reserved=t.mark('first-dispatched',True)
    assert reserved['cash']==152 and reserved['milk']==1
    assert reserved['kitchen']['pots'][first]['phase']=='passing'
    quote=[73,51] if not first else [48,76]
    second=1-first
    assert reserved['kitchen']['quotes'][:2]==quote
    visible=t.page.evaluate('window.painted')
    assert str(quote[second]) in visible and str(quote[second]+25) not in visible, visible
    t.report.update(before=initial, afterDispatch=visible)
    t.tap('pot'+str(second),after=25)
    t.wait(1350)
    b=t.mark('after-sale',True)
    assert b['cash']==276 and b['milk']==0
    assert [r['id'] for r in b['log'][-2:]]==[DISHES[first],DISHES[second]]
    assert [r['got'] for r in b['log'][-2:]]==[quote[first],quote[second]]
    assert sum(r.get('resource')=='milk' for r in b['log'][-2:])==1
    assert t.refresh()['cash']==276


def hire(t):
    t.home()
    t.tap('prep0')
    t.tap('prep1')
    t.wait(1900)
    a=t.pay(0)
    assert a['cash']==158
    t.tap('staffOffer',after=700)
    assert t.mark('contract',True)['modal']=='contract'
    confirm=t.xy('signContract')
    t.tap(confirm,after=420)
    t.tap(confirm,after=2650)
    b=t.mark('hired',True)
    assert b['staff']=='makeBun' and b['cash']==58 and b['rate']==30
    assert b['kitchen']['pots'][1]['phase']=='ready' and 'hireVisit' in t.ids()
    assert t.save()['events'].count('hireBun')==1
    t.page.clock.fast_forward(60000)
    t.wait(230)
    c=t.mark('minute',True)
    assert c['cash']==58 and c['pending']==b['pending']+30
    assert t.pay(1)['cash']==109
    before=t.read()
    t.page.touchscreen.tap(*t.xy('bunCollect'))
    t.wait(850)
    after=t.mark('collected',True)
    assert after['cash']==before['cash']+before['pending']
    assert t.save()['events'].count('collect')==1
    t.tap('prep2')
    t.wait(2000)
    t.pay(2)
    assert 'serveBill' in t.ids()
    assert t.refresh()['staff']=='makeBun'


def writes(t):
    t.home()
    t.tap('prep0')
    t.tap('prep1')
    t.wait(2000)
    t.tap('pot0',after=60)
    assert t.save()['kitchen']['pots'][0]['phase']=='passing'
    t.page.evaluate('window.noWrite=true')
    t.wait(730)
    a=t.mark('save-failed',True)
    assert a['err'] and t.page.evaluate('window.failedWrites')>0
    assert t.save()['events'][-1]!='deliver'
    t.page.evaluate('window.noWrite=false')
    t.wait(1200)
    if t.read()['err']:
        assert a['cash']==110 and 'retryStove' in t.ids(), t.ids()
        t.tap('retryStove',after=1200)
    b=t.mark('recover',True)
    assert b['cash']==158 and not b['err']
    assert not b['kitchen']['pots'][0] and b['kitchen']['pots'][1]['phase']=='ready'
    t.refresh()
    t.reopen()
    assert t.pay(1)['cash']==209
    assert t.refresh()['cash']==209


def legacy(t):
    """Load a copy of the historical v100 event log without A1 extensions."""
    a=t.mark('legacy',True)
    assert a['cash']==158 and a['rate']==12 and a['muted']
    t.tap('prep0')
    t.wait(2050)
    assert t.pay(0)['cash']==206
    assert t.refresh()['cash']==206


def fresh(t):
    a=t.mark('new',True)
    assert a['cash']==60 and a['stage']=='buy' and not (a.get('kitchen') or {}).get('active',False)
    t.tap('item',after=500)
    assert t.read()['cash']==40 and t.read()['stage']=='clean'
    assert t.save()['events']==['buy']
    assert t.refresh()['cash']==40


def old_campaign(t):
    fresh(t)
    assert not t.page.evaluate("localStorage.getItem('a1-full/'+ " + json.dumps(KEY) + ")")
    assert t.page.evaluate('k=>localStorage.getItem(k+"-before-d10")',t.key)==t.sentinels[OLD]


def old_ready(t):
    # The old single-order scene is already finished in a historical D log.
    # Retain its automatic delivery once. No ingredient or reveal tap is needed.
    t.wait(1500)
    a=t.mark('old-ready',True)
    assert a['cash']==206 and a['log'][-1]['id']=='makeBun'
    assert t.save()['events'][-1]=='deliver'
    assert t.refresh()['cash']==206
    t.reopen()
    assert t.read()['kitchen']['pots']==[None]*4


def doll(t):
    t.page.evaluate("""()=>{
      const c=document.querySelector('canvas').getContext('2d'), f=c.fillText;
      window.hints=[];
      c.fillText=function(txt){
        if(String(txt).includes('挂上'))hints.push(txt);
        return f.apply(this,arguments);
      }
    }""")
    t.tap('prep0',after=2000)
    t.pay(0)
    before=t.mark('doll-first',True)
    assert (before['cash'],before['rate'])==(120,12)
    assert '挂上迎宾玩偶，每分多收 5' in t.page.evaluate('hints')
    t.tap('bunGift',after=700)
    t.mark('doll-preview',True)
    t.tap('serveGift',after=1500)
    after=t.mark('doll-hung',True)
    assert (after['cash'],after['rate'])==(120,17)
    assert before['kitchen']['quotes']==after['kitchen']['quotes']==[40,43,50,47]
    assert t.refresh()['rate']==17


def main():
    robot='buy wipe sell robot buy fix sell camera buy sell bun buyBun'.split()
    shop=dict(v=100,legacyCount=0,seed=12,muted=True,events=robot,times=[CLOCK]*len(robot))
    boat = fixture('tea','place0:tea','route0','bun')
    cases = {
        'doll': (doll,dict(seed=shop,quick=False)),
        'bun-first': (lambda t: order(t,0), dict(width=390)),
        'oil-first': (lambda t: order(t,1), dict(width=320)),
        'early': (early, dict(width=412)),
        'four': (all_pots, dict(width=412)),
        'restore': (restore, {}),
        'street': (street, {}),
        'ship-bun': (lambda t: ship(t,0), dict(seed=boat, quick=False)),
        'ship-oil': (lambda t: ship(t,1), dict(seed=boat, quick=False, width=320)),
        'stock': (lambda t: stock(t,0), dict(seed=fixture('milk','bun'),quick=False)),
        'stock-oil': (lambda t: stock(t,1), dict(seed=fixture('milk','bun'),quick=False,width=320)),
        'hire': (hire, {}),
        'retry': (writes, {}),
        'legacy': (legacy, dict(seed=fixture('before-hire','bun'),quick=False,reduced=True)),
        'fresh': (fresh, dict(quick=False)),
        'v78': (old_campaign, dict(seed=dict(v=78,legacyCount=0,events=[],times=[],seed=12,muted=True),quick=False)),
        'pending': (old_ready, dict(seed=fixture('before-hire','bun','makeBun','dough','steam'),quick=False)),
    }
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cases',nargs='*')
    args = parser.parse_args()
    hashes = {p.name:digest(p) for p in BUILD.glob('*.html')}
    OUT.mkdir(parents=True, exist_ok=True)
    results = {}
    with sync_playwright() as pw:
        edge=pw.chromium.launch(channel='msedge',headless=True)
        for key in args.cases or cases:
            fn, kw = cases[key]
            t = None
            try:
                t = Run(edge,key,**kw)
                fn(t)
                cash=t.finish()
                results[key] = dict(passTest=True, cash=cash)
                print('PASS',key,cash,flush=True)
            except Exception as e:
                results[key] = dict(passTest=False,reason=str(e))
                traceback.print_exc()
                if t:
                    t.page.screenshot(path=t.folder/'failure.png')
                    if not t.errors:
                        t.trace.append({'failure':t.page.evaluate('__week()')})
            finally:
                if t:
                    t.page.context.close()
                    t.report.update(result=results[key],sha256=hashes[t.file.name])
                    (t.folder/'trace.json').write_text(json.dumps(t.report,ensure_ascii=False,indent=2),'utf8')
        edge.close()
    output = OUT/('report.json' if not args.cases else 'report-'+'-'.join(args.cases)+'.json')
    output.write_text(json.dumps(dict(hashes=hashes,cases=results),ensure_ascii=False,indent=2),'utf8')
    assert all(r['passTest'] for r in results.values()), [k for k,r in results.items() if not r['passTest']]


if __name__=='__main__':
    main()
