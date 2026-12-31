"""Measure 60 s of breakfast orders in isolated offline Edge contexts.

Example: python -B tests/a1_pace.py --baseline ../backup/A.html --candidate path/to/full.html
Output in tmp/pace. The synthetic save only establishes the initial business state.
All operations in the measurement go through CDP touch input. The clock always runs
all intermediate callbacks, and the game provides prices, transactions and balances.
"""
import argparse
import csv
import hashlib
import json
import math
import subprocess
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tmp/pace'
START = 1797926400000
EVENTS = ('buy wipe sell camera buy fix sell robot buy sell bun buyBun '
          'makeBun dough steam deliver hangGift bun').split()
SLOT = dict(v=100, legacyCount=0, seed=0, events=EVENTS, times=[START] * len(EVENTS), muted=True)
DISHES = ['makeBun', 'makeYoutiao', 'makeEgg', 'makeSoy']
FOOD = dict(zip(DISHES, ['包子','油条','煎蛋','豆浆']))
DURATION, REACTION, TAP, STROKE, TICK = 60000, 400, 100, 400, 100


def when(ms):
    return datetime.fromtimestamp(ms/1000, tz=timezone.utc)


def verify_saved(file, at):
    """Rebuild the balance independently from the unmodified game event log."""
    script = """
    const game=require('./preview/wharf/guild');
    const {file,at}=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    const state=game.replayD(file), shop=game.business(state,'bun');
    console.log(JSON.stringify({
      cash:state.cash, pending:game.guild(state,at).amount, count:state.guild.d10.deliveries,
      hireMinimum:shop.hireCost+shop.reserve, profit:state.log.map(q=>q.profit)
    }));
    """
    return json.loads(subprocess.check_output(['node','-e',script],cwd=ROOT,
                                              input=json.dumps(dict(file=file,at=at)).encode()))


class Trial:
    def __init__(self, edge, path, label, key):
        self.label = label
        self.key = key
        self.errors, self.inputs, self.actions, self.receipts = [], [], [], []
        self.elapsed = self.waiting = self.blocked = self.response = self.moving = 0
        self.first_offer = self.first_cash = None
        self.hash = hashlib.sha256(path.read_bytes()).hexdigest()
        page = self.page = edge.new_page(viewport=dict(width=390, height=844),
            device_scale_factor=1, is_mobile=True, has_touch=True, offline=True, service_workers='block')
        page.on('pageerror', lambda e: self.errors.append(str(e)))
        page.add_init_script("if(location.protocol==='file:'&&!localStorage.length)localStorage.setItem(..."
                             +json.dumps([key, json.dumps(SLOT)])+")")
        page.clock.install(time=when(START-1000))
        page.clock.pause_at(when(START))
        page.goto(path.resolve().as_uri())
        page.clock.run_for(1500)
        self.canvas = page.locator('canvas').first.bounding_box()
        self.scale = self.canvas['width']/390
        self.cdp = page.context.new_cdp_session(page)
        self.zero = page.evaluate('Date.now()')
        self.initial = self.read()
        assert self.initial['cash']==110 and self.initial['rate']==12 and self.initial['pending']==0
        assert self.initial['gift']['source']=='camera' and self.initial['gift']['active']
        assert self.initial['muted'] and not self.initial['staff']
        self.snap('start')

    def snap(self, tag):
        self.page.screenshot(path=OUT/f'{self.label}-{tag}.png')

    def read(self):
        s = self.page.evaluate("""() => {
            const w = __week(), g = w.shopIncome;
            return {t:Date.now(), ready:w.ready, muted:w.muted, stage:w.stage,
                    modal:w.modal, err:w.diskError, hits:Object.fromEntries(w.hits.map(b=>
                    [b.id,[b.x+b.w/2,b.y+b.h/2]])), gesture:w.workGesture, log:w.log,
                    count:w.guild.d10.deliveries, cash:w.cash, rate:g.rate, pending:g.amount,
                    gift:w.shopGift, staff:w.business.staff.bun, kitchen:w.kitchen};
        }""")
        assert s['ready'] and not s['err'] and not self.errors and not s['modal'], (self.errors,s)
        assert s['t']==self.zero+self.elapsed, (s['t']-self.zero,self.elapsed)
        return s

    def poll(self):
        s = self.read()
        owed = s['count']-self.initial['count']-len(self.receipts)
        assert 0 <= owed <= 1, ('unexpected delivery count',owed)
        if owed:
            row = s['log'][-1]
            assert row['id'] in DISHES and row['site']=='bun' and not row['paid'], row
            self.receipts.append(dict(n=len(self.receipts)+1, observedMs=self.elapsed,
                                      cash=s['cash'], pending=s['pending'], **row))
            if self.first_cash is None:
                self.first_cash = self.elapsed
        assert s['cash'] == self.initial['cash']+sum(q['got'] for q in self.receipts), s['log'][-2:]
        assert not s['staff'] and s['rate']==self.initial['rate']
        if self.first_offer is None and 'staffOffer' in s['hits']:
            self.first_offer = self.elapsed
        self.s = s
        return s

    def advance(self, kind, ms):
        while ms:
            inc = min(TICK, ms)
            self.page.clock.run_for(inc)
            self.elapsed += inc
            setattr(self,kind,getattr(self,kind)+inc)
            self.poll()
            if self.elapsed in (30000, 60000):
                self.snap(str(self.elapsed//1000)+'s')
            ms -= inc

    def touch(self, kind, pt=None):
        physical = {} if pt is None else dict(id=1, x=self.canvas['x']+pt[0]*self.scale,
                                                y=self.canvas['y']+pt[1]*self.scale)
        self.inputs.append([self.elapsed,kind,physical])
        self.cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[physical] if pt else []))

    def plan(self):
        s = self.s
        if self.label == 'A':
            if s['gesture']:
                return s['gesture']['id']
            order = DISHES[len(self.receipts) % len(DISHES)]
            return order if order in s['hits'] else None
        kitchen = s['kitchen']
        orders = [DISHES.index(q['job']) for n,q in enumerate(kitchen['seats'])
                  if q and q.get('job') in DISHES and 'seat'+str(n) in s['hits']]
        for phase in ('ready', 'empty'):
            for i in orders:
                pot = kitchen['pots'][i]
                tag = (pot or {}).get('phase', 'empty')
                target = ('pot' if phase=='ready' else 'prep')+str(i)
                if phase == tag and target in s['hits']:
                    return target
        return None

    def act(self, name):
        s, t = self.s, self.elapsed
        g = s['gesture']
        if g:
            assert name==g['id']
            x,y = g['from']
            u,v = g['to']
            self.touch('touchStart',(x,y))
            for j in range(1,9):
                self.advance('moving',STROKE//8)
                a = math.pi*j/8
                xj,yj = x+(u-x)*j/8,y+(v-y)*j/8
                if g['kind']=='spin':
                    xj,yj = (x+u)/2 - math.cos(a)*(u-x)/2, y+math.sin(a)*(u-x)/2
                self.touch('touchMove',(xj,yj))
        else:
            self.touch('touchStart', s['hits'][name])
            self.advance('moving',TAP)
        self.touch('touchEnd')
        after = self.poll()
        self.actions.append(dict(start=t, end=self.elapsed, target=name, stage=after['stage'],
                                 cash=after['cash'], pending=after['pending']))
        if self.label=='A':
            assert after['stage'] in ('making','customer') and after['gesture']!=g, (name,t,g,after)
        else:
            q = after['kitchen']['pots'][int(name[-1])]
            assert q and q['phase']==('passing' if name.startswith('pot') else 'cooking'), (name,t,q)

    def run(self):
        self.poll()
        while self.elapsed < DURATION:
            name = self.plan()
            if not name:
                kitchen = self.s.get('kitchen')
                if self.label == 'A' or not any(
                        pot is None and 'prep'+str(i) in self.s['hits']
                        for i,pot in enumerate(kitchen['pots'])):
                    self.blocked += min(TICK, DURATION-self.elapsed)
                self.advance('waiting',min(TICK, DURATION-self.elapsed))
                continue
            self.advance('response',min(REACTION, DURATION-self.elapsed))
            gesture = self.s['gesture']
            if self.elapsed+(STROKE if gesture else TAP)>DURATION:
                self.advance('response',DURATION-self.elapsed)
                break
            self.act(name)
        assert self.waiting+self.moving+self.response==DURATION
        file = self.page.evaluate('k=>JSON.parse(localStorage.getItem(k))',self.key)
        assert file['events'][:len(EVENTS)]==EVENTS, file['events'][:len(EVENTS)]
        assert 'collect' not in file['events']
        deliveries = [t-self.zero for action,t in zip(file['events'][len(EVENTS):],file['times'][len(EVENTS):])
                      if action=='deliver']
        assert len(deliveries)==len(self.receipts)>0
        for row,at in zip(self.receipts,deliveries):
            row['paidMs'] = at
            assert 0<=row['observedMs']-at<=TICK, row
        assert self.s['pending']-self.initial['pending']==self.initial['rate']
        replay = verify_saved(file, self.zero+DURATION)
        for key in ('cash','pending','count'):
            assert replay[key] == self.s[key]
        assert replay['profit'] == [row['profit'] for row in self.s['log']]
        assert self.initial['cash'] < replay['hireMinimum'] <= self.receipts[0]['cash']
        summary = dict(version=self.label, htmlSha256=self.hash, ms=self.elapsed,
                       initialCash=self.initial['cash'], finalCash=self.s['cash'],
                       handmade=self.s['cash']-self.initial['cash'],
                       passive=self.s['pending']-self.initial['pending'],
                       payments=len(self.receipts), gestures=len(self.actions),
                       idleMs=self.waiting, blockedMs=self.blocked, reactionMs=self.response, movingMs=self.moving,
                       hireFundsMs=deliveries[0], visibleOfferMs=self.first_offer)
        data = dict(summary=summary, browser=self.page.context.browser.version,
                    simulation=True, replay=replay, initialSlot=SLOT, firstObservedMs=self.first_cash,
                    reaction=REACTION, stroke=STROKE, tap=TAP, poll=TICK,
                    receipts=self.receipts, actions=self.actions, inputs=self.inputs, stored=file)
        (OUT/(self.label+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
        with (OUT/(self.label+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.writer(f)
            w.writerow(['单号','实收时点（秒）','手作商品','入账','钱包','待收'])
            for row in self.receipts:
                product=FOOD[row['id']]
                w.writerow([row['n'],row['paidMs']/1000,product,row['got'],row['cash'],row['pending']])
        print(summary,flush=True)
        return summary



def compare():
    docs = [json.loads((OUT/(v+'.json')).read_text('utf8')) for v in ('A','A1')]
    a,b = [doc['summary'] for doc in docs]
    assert docs[0]['initialSlot']==docs[1]['initialSlot']
    rows = [
        ('成交单数', 'payments'), ('手作进钱包', 'handmade'), ('自动进待收', 'passive'),
        ('期末钱包', 'finalCash'), ('触控手势数', 'gestures'),
        ('首笔到账，余额满足雇人条件', 'hireFundsMs'),
        ('首次观察到柜边雇人入口', 'visibleOfferMs'),
        ('等待现有订单下一步', 'idleMs'), ('其中连提前备餐也不可用', 'blockedMs'),
        ('操作反应及尾段不足一次操作', 'reactionMs'), ('手指操作时长', 'movingMs')]
    def cell(s,k):
        if s[k] is None:
            return '未出现'
        return f"{s[k]/1000:g} 秒" if k.endswith('Ms') else str(s[k])
    text = ['# 早餐铺同起点 60 秒对照', '',
            '离线 Edge 触控自动化，每版按同一策略各跑一次。固定游戏时钟逐步推进，包含全部动画和原有交付延迟。'
            '所有结果仅反映此操作策略，不代表真人的平均表现。', '',
            '| 项目 | A 原版 | A1 多灶 |', '|---|---:|---:|']
    text.extend(f'| {label} | {cell(a,k)} | {cell(b,k)} |' for label,k in rows)
    text.extend(['',f"成交增加 {b['payments']-a['payments']} 单，手作多收 {b['handmade']-a['handmade']}。"
                 f"原版每单平均 {a['handmade']/a['payments']:.2f}，"
                 f"多灶版每单平均 {b['handmade']/b['payments']:.2f}。"
                 '菜品结构也会影响收入，我们同时列出成交单量及各品种明细。', '',
                 '## 比较口径', '',
                 '- 两个隔离窗口重放同一合法经营记录，挂照后第一家早餐店，起步钱包 110，待收 0，每分 12。未雇人、未收账、未升级。'
                 '钱包达到 120 就满足雇佣价格和最低周转金。按存档事件时点记账，屏幕入口按采样时点记录。',
                 '- 390×844 竖屏，静音、正常动效。看到可执行动作后反应 400 毫秒，轻点 100 毫秒，原版必要的滑动或拖动 400 毫秒。'
                 '每次完整滑动算一次手势。60 秒到点停止，只算已入账订单。手势数包含已开始但尚未成交的订单所做的操作。',
                 '- A 原版自由选择餐品，按包子、油条、煎蛋、豆浆循环。A1 等顾客入场并可点击后，只做在场客人已点的组合，先出餐再开灶。'
                 '两版沿用游戏实际价签。订单数量受配方、顾客补位与操作节奏共同影响。',
                 '- 空等每 100 毫秒观察一次，指当时没有能推进当前订单的操作，包括自动交付、等熟、等下一人。'
                 '若仍能提前备餐，单列在“连提前备餐也不可用”之外。空等与首次显示入口为估计值，单次边界误差约 0.1 秒。'
                 '此处只统计做饭和出餐，店务、离店等其他操作不在比较范围。', '',
                 '## 逐单流水', '', '| 序号 | A 到账 | 餐品 | 收入 | 钱包 | A1 到账 | 餐品 | 收入 | 钱包 |',
                 '|---:|---:|---|---:|---:|---:|---|---:|---:|'])
    for i in range(max(a['payments'],b['payments'])):
        row = [str(i+1)]
        for d in docs:
            if i>=len(d['receipts']):
                row.extend(['','','',''])
                continue
            q=d['receipts'][i]
            row.extend([f"{q['paidMs']/1000:g} 秒", FOOD[q['id']], str(q['got']), str(q['cash'])])
        text.append('| '+' | '.join(row)+' |')
    text.extend(['', '## 复核', ''])
    for s in (a, b):
        text.append(f"- {s['version']} HTML 校验值 SHA-256 `{s['htmlSha256']}`")
    (OUT/'60s.md').write_text('\n'.join(text)+'\n', encoding='utf8')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline',type=Path)
    parser.add_argument('--candidate',type=Path)
    args=parser.parse_args()
    if not args.baseline and not args.candidate:
        parser.error('Specify --baseline and/or --candidate')
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        edge = pw.chromium.launch(channel='msedge',headless=True)
        for name,path,prefix in [('A',args.baseline,''),('A1',args.candidate,'a1-quick/')]:
            if not path:
                continue
            trial=Trial(edge,path,name,prefix+'hejie-continuous-v100')
            try:
                trial.run()
            finally:
                trial.page.context.close()
        edge.close()
    if args.baseline and args.candidate:
        compare()


if __name__=='__main__':
    main()
