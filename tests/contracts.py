"""Offline touch regression for shop contracts; requires Playwright + installed Edge.
Run the project builds and d10-rules.cjs first, then python tests/contracts.py.
Optional --before path/to/old.html and --build path/to/candidate.html.
"""
from pathlib import Path
from datetime import datetime, timezone
import argparse
import hashlib
import json

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'tmp/round/contract'
SLOTS = json.loads((ROOT/'artifacts/v10/rules/fixtures.json').read_text(encoding='utf8'))
KEY = 'hejie-continuous-a1'
COLLECT = 'dContractCollect'
SIGN = 'signContract'
SIZES = {320:568,390:844,430:932}


class Trial:
    def __init__(self, edge, path, width, seed, delay=10000000, before=False):
        self.key = 'hejie-continuous-v100' if before else KEY
        self.traces = []
        self.shots = {}
        self.errors = []
        self.width = width
        self.slot = SLOTS[seed]
        self.start = self.slot['times'][-1] + delay
        p = self.page = edge.new_page(viewport=dict(width=width, height=SIZES[width]),
            device_scale_factor=1, is_mobile=True, has_touch=True, offline=True)
        p.on('pageerror', lambda e:self.errors.append(str(e)))
        p.add_init_script("if(!localStorage.length)localStorage.setItem(..."+
            json.dumps([self.key,json.dumps(self.slot)])+")")
        p.clock.install(time=datetime.fromtimestamp((self.start-2000)/1000,tz=timezone.utc))
        p.clock.pause_at(datetime.fromtimestamp(self.start/1000,tz=timezone.utc))
        # Business time is fixed. RAF, gesture thresholds and animation times advance.
        p.add_init_script("Date.now=()=>"+str(self.start))
        self.client = p.context.new_cdp_session(p)
        p.goto(path.as_uri())
        self.load()
        self.mark('load')

    def load(self):
        if self.width==430:
            self.page.evaluate("document.body.style.padding='55px 0 34px'; dispatchEvent(new Event('resize'))")
        self.wait(1850)

    def wait(self,ms):
        if ms>700:
            self.page.clock.fast_forward(ms-150)
            ms=150
        self.page.clock.run_for(ms)
        assert not self.errors,self.errors

    def state(self):
        return self.page.evaluate("""key => {
          const s=__week(), g=s.shopIncome, e=JSON.parse(localStorage.getItem(key));
          return {at:performance.now(), now:Date.now(), cash:s.cash, pending:g.amount, rate:g.rate,
            stage:s.stage, modal:s.modal, owned:s.business.owned, levels:s.business.levels,
            staff:s.business.staff, events:e.events, hits:s.hits, times:e.times, diskError:s.diskError}
        }""",self.key)

    def mark(self,action,xy=None):
        info = self.state()
        assert info['now']==self.start and not info['diskError']
        info.update(action=action,xy=xy)
        self.traces.append(info)
        return info

    def ids(self):
        return [x['id'] for x in self.state()['hits']]

    def xy(self,name):
        assert name in self.ids(),(name,self.ids(),self.traces[-1]['action'])
        return self.page.evaluate("""n=>{
          const s=__week(), a=document.querySelector('canvas').getBoundingClientRect(),
                b=s.hits.find(v=>v.id===n);
          return [a.x+(b.x+b.w/2)*a.width/390,a.y+(b.y+b.h/2)*a.height/s.height]
        }""",name)

    def tap(self,name,wait=920):
        pt=self.xy(name) if isinstance(name,str) else name
        self.page.touchscreen.tap(*pt)
        self.wait(wait)
        return self.mark(name if isinstance(name,str) else 'repeat',pt)

    def photo(self,name):
        file=OUT/self.mode/f'{self.width}-{name}.png'
        file.parent.mkdir(exist_ok=True,parents=True)
        self.page.screenshot(path=file)
        self.shots[file.name]=hashlib.sha256(file.read_bytes()).hexdigest()

    def enter(self,shop):
        self.tap('atlas')
        self.tap(shop)
        if self.state()['stage']=='map':
            self.tap(shop)
        assert self.state()['stage']=='crafts', self.ids()

    def refresh(self):
        old=self.state()
        self.page.reload()
        self.load()
        new=self.mark('reload')
        for key in ('events','times','cash','owned','levels','staff','pending','rate'):
            assert new[key]==old[key],key

    def buy(self,ms,before):
        self.enter('tea')
        offer=self.tap('buyTea')
        assert (offer['cash'],offer['pending'],offer['modal'])==(106,150,'contract')
        assert SIGN not in self.ids()
        if ms==420:self.photo('01-contract')
        point=self.xy(COLLECT)
        wallet=self.tap(COLLECT,ms)
        assert (wallet['cash'],wallet['pending'],wallet['modal'])==(256,0,'contract')
        assert wallet['events'].count('collect')==offer['events'].count('collect')+1
        assert wallet['events'].count('buyTea')==0
        assert SIGN in self.ids()
        if not before:
            a=next(t for t in offer['hits'] if t['id']==COLLECT)
            b=next(t for t in wallet['hits'] if t['id']==SIGN)
            assert a['x']+a['w']<=b['x'] or b['x']+b['w']<=a['x'] or a['y']+a['h']<=b['y'] or b['y']+b['h']<=a['y']
        if ms==420:self.photo('02-collected')
        assert self.page.evaluate('performance.now()')-offer['at']==ms
        check=self.tap(point)
        print(self.mode,self.width,ms,point,offer['cash'],wallet['cash'],check['cash'],check['owned'],flush=True)
        if ms==420:self.photo('03-repeat')
        if before and ms>=420:
            assert check['cash']==96 and 'tea' in check['owned']
            return
        assert check['events']==wallet['events'] and check['cash']==256 and 'tea' not in check['owned']
        assert check['modal']=='contract'
        self.tap('resume')
        assert self.state()['cash']==256
        self.refresh()
        if before:return
        self.tap('buyTea')
        self.abort()
        check=self.sign('buyTea',96)
        assert 'tea' in check['owned']
        if ms==420:self.photo('04-purchased')
        self.refresh()

    def touch(self,kind,pos=None):
        self.client.send('Input.dispatchTouchEvent',dict(type=kind,
            touchPoints=[dict(id=1,x=pos[0],y=pos[1])] if pos else []))
        self.wait(40)

    def requote(self):
        self.enter('tea')
        before=self.tap('buyTea')
        self.touch('touchStart',self.xy(COLLECT))
        self.start+=6000
        self.page.evaluate('t=>{Date.now=()=>t}',self.start)
        self.wait(510)
        self.touch('touchEnd')
        now=self.mark('balanceChangedDuringTouch')
        assert now['events']==before['events'] and now['pending']>before['pending']
        assert now['cash']==before['cash'] and COLLECT in self.ids()
        self.wait(500)
        collected=self.tap(COLLECT)
        assert collected['cash']==now['cash']+now['pending']
        self.suspend()
        self.tap('resume')
        assert self.state()['cash']==collected['cash']

    def suspend(self):
        old=self.state()
        self.touch('touchStart',self.xy(SIGN))
        # Simulate hiding, resuming and receiving an orphaned touchEnd.
        self.page.evaluate("""() => {
          Object.defineProperty(document,'hidden',{configurable:true,value:true});
          document.dispatchEvent(new Event('visibilitychange'));
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        self.wait(310)
        self.touch('touchEnd')
        self.wait(410)
        now=self.mark('syntheticResume')
        assert old['events']==now['events'] and old['cash']==now['cash']

    def abort(self):
        point=self.xy(SIGN)
        old=self.state()['events']
        for end in ('touchEnd','touchCancel'):
            self.touch('touchStart',point)
            self.touch('touchMove',[point[0],point[1]-100])
            self.touch('touchMove',point)
            self.touch(end)
            assert self.mark(end)['events']==old
        self.wait(400)

    def sign(self,key,left):
        p=self.xy(SIGN)
        first=self.tap(SIGN,100)
        again=self.tap(p)
        assert first['events']==again['events'] and again['events'].count(key)==1
        assert first['cash']==again['cash']==left
        return again

    def store(self,hire):
        self.enter('bun')
        key='hireBun' if hire else 'upBun'
        if key not in self.ids():self.tap('bunTools' if 'bunTools' in self.ids() else 'counterTools')
        old=self.tap(key)
        assert SIGN in self.ids()
        self.photo(key)
        self.tap('resume')
        assert self.state()['events']==old['events']
        if key not in self.ids():self.tap('bunTools' if 'bunTools' in self.ids() else 'counterTools')
        self.tap(key)
        self.abort()
        if self.width==390:self.suspend()
        record=self.sign(key,58 if hire else 66)
        assert record['staff']['bun'] if hire else record['levels']['bun']==2
        self.refresh()


def play(build,before):
    path=Path(build).resolve()
    mode='before' if before else 'after'
    report=dict(source='Isolated Edge touch, fixed Date.now(), advancing gesture clock',simulation=True,
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),runs=[])
    with sync_playwright() as pw:
        edge=pw.chromium.launch(channel='msedge',headless=True)
        report.update(browser=edge.version)
        for w in SIZES:
            cases=[420] if before else [420,100,700,'hire','up']
            if not before and w==390:cases.append('requote')
            for k in cases:
                t=Trial(edge,path,w,'before-hire' if k=='hire' else 'after-hire',
                        160000 if k=='requote' else 10000000, before=before)
                t.mode=mode
                try:
                    if isinstance(k,int):t.buy(k,before)
                    elif k=='requote':t.requote()
                    else:t.store(k=='hire')
                    report['runs'].append(dict(width=w,key=k,shots=t.shots,traces=t.traces))
                finally:
                    t.page.context.close()
        edge.close()
    (OUT/mode/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=1),encoding='utf8')
    print('PASS',mode,len(report['runs']))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--before')
    parser.add_argument('--build',default=ROOT/'artifacts/v101/我的破烂小店-V10.1.html')
    args=parser.parse_args()
    play(args.before or args.build,bool(args.before))
