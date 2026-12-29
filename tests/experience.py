"""Isolated touch checks for both builds. Generate fixtures with d10-rules.cjs first."""
from pathlib import Path
from datetime import datetime,timezone
import sys,json,math,hashlib
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'tmp/round'
startSave=json.loads((root/'artifacts/v10/rules/fixtures.json').read_text(encoding='utf8'))['tea']
TICK=50
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def run(edge,mode,width,shop,fresh=False):
    seed=None if fresh else startSave
    build=(out/'before' if mode=='before' else root/'artifacts/v101')/'我的破烂小店-V10.1.html'
    key='hejie-continuous-v100'
    folder=out/mode/('fresh' if fresh else shop)
    screen={'width':width,'height':{320:568,390:844,412:915}[width]}
    DATE=1797926400000
    folder.mkdir(parents=True,exist_ok=True)
    p=edge.new_page(viewport=screen,device_scale_factor=2,is_mobile=True,has_touch=True,offline=True,service_workers='block')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script('Math.random=()=>0')
    start=DATE if seed is None else seed['times'][-1]
    if seed:
        p.add_init_script("if(location.protocol==='file:'&&!localStorage.length)localStorage.setItem(..."+json.dumps([key,json.dumps(seed)])+")")
    p.clock.install(time=datetime.fromtimestamp((start-1300)/1000,tz=timezone.utc))
    p.clock.pause_at(datetime.fromtimestamp(start/1000,tz=timezone.utc))
    p.goto(build.as_uri())
    if width==412:
        p.evaluate("document.body.style.padding='54px 0 34px';window.dispatchEvent(new Event('resize'))")

    p.clock.fast_forward(1230)
    p.clock.run_for(90)
    canvas=p.locator('canvas').first.bounding_box()
    k=canvas['width']/390
    cdp=p.context.new_cdp_session(p)
    def st():
        s=p.evaluate('window.__week()')
        assert s['ready'] and not s['diskError'] and not errors,errors
        return s
    def hits():return [b['id'] for b in st()['hits']]
    def save():return p.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',key)
    def point(a):
        if not isinstance(a,str):return a
        y=st()['hits']
        b=next((v for v in y if v['id']==a),None)
        assert b,(a,st()['stage'],hits())
        return b['x']+b['w']/2,b['y']+b['h']/2
    def here():return int(p.evaluate('performance.now()'))
    label=""
    hand=None
    trace=[];inputs=[];records=[];shots={}
    z=here()
    def touch(kind,xy=None):
        nonlocal hand
        hand=None if xy is None else (canvas['x']+xy[0]*k,canvas['y']+xy[1]*k)
        inputs.append((here()-z,kind,hand))
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if hand is None else [dict(x=hand[0],y=hand[1],id=1)]))
    def advance(n,live=False):
        if n<=2 or live:p.clock.run_for(n*TICK)
        else:
            p.clock.fast_forward((n-1)*TICK)
            p.clock.run_for(TICK)
        assert not errors,errors
    def tap(a,hold=17):
        touch('touchStart',point(a));advance(2);touch('touchEnd')
        advance(hold)
    def drag(a,b,dur=10):
        x,y=point(a);u,v=point(b)
        for j in range(dur+1):
            f=.5-.5*math.cos(math.pi*j/dur)
            touch('touchStart' if j==0 else 'touchMove',(x+(u-x)*f,y+(v-y)*f))
            advance(1)
        touch('touchEnd')
    def step(name,snap=False):
        s=st();g=s['shopIncome']
        info=dict(label=name,stage=s['stage'],modal=s['modal'],at=here()-z,cash=s['cash'],pending=g['amount'],rate=g['rate'],cap=g['cap'],staff=s['business']['staff']['bun'],rank=s['rank']['level'],hits=hits())
        info.update(parts=s['parts'],buttons=s['hits'],stock=s['empire']['stock'],note=label,frame=s['camera'],port=g['completed'],ships=g['pending'],order=g.get('order'),posts=s['guild']['posts'],events=len(save()['events']) if save() else 0,goal=s.get('roadLabel'),who=s['captain'],site=s['guildSite'])
        trace.append(info)
        if snap:
            file=folder/f'{width}-{name}.png'
            p.screenshot(path=file)
            shots[file.name]=digest(file)
        print(width,name,info['stage'],info['modal'],s['cash'],g['amount'],g['rate'],flush=True)
        return s
    def craft(job=None):
        if job:tap(job,13)
        initial=st()
        assert initial['stage']=='making',(job,hits())
        while st()['stage']=='making':
            g=st()['workGesture']
            drag(g['from'],g['to'],12)
            if st()['stage']=='making':advance(12)
        released=here()-z
        assert st()['stage']=='customer' and st()['cash']==initial['cash']
        if job:step('ready-'+job,True)
        assert not {'finished','deliver'}.intersection(hits())
        advance(54,True)
        assert inputs[-1][0]==released
        s=st()
        assert s['serving'] and s['stage']=='map' and len(s['log'])==len(initial['log'])+1,(s['stage'],s['cash'],hits())
        assert s['cash']==initial['cash']+s['log'][-1]['got']
        records.append(dict(releaseMs=released,observedMs=here()-z,paid=s['log'][-1],cash=s['cash']))
    def prepare():
        nonlocal label
        entry=st()
        advance(20)
        step('start',True)
        if fresh:
            assert entry['cash']==60 and not save()
            label='擦净收音机，交给周师傅'
            tap('item',10)
            x,y=point('item')
            drag((x-85,y),(x+85,y),11)
            advance(18)
            drag('item','buyer')
            advance(28)
            assert step('radio')['cash']==90
            label='修好相机，留下招牌照'
            tap('camera');tap('buy' if 'buy' in hits() else 'item',10);step('part',True);drag('fix','item');advance(18)
            drag('item','buyer');advance(23)
            assert step('camera')['cash']==130
            label='原样卖出机器人'
            tap('robot');tap('buy' if 'buy' in hits() else 'item',12);drag('item','buyer');advance(22)
            assert step('robot',True)['cash']==150
            label='花 80 接手早餐店'
            tap('saleBun',32);step('contract',True)
            if mode=='sceneA':
                tap('resume',16);step('unopened',True)
                tap('buyBun',23)
            tap('signContract',27)
            assert step('breakfast',True)['cash']==70
            label='亲手蒸第一笼包子'
            craft('makeBun')
            assert step('first',True)['cash']==110
            advance(13)
            label='挂上招牌照，再蒸一笼'
            if 'bunGift' in hits():
                step('before-gift',True);tap('bunGift',16);step('preview',True)
            tap('serveGift',28);step('gift',True)
            if 'staffOrder' in hits():tap('staffOrder',14)
            elif 'makeBun' in hits():tap('makeBun',14)
            else:tap('bun');tap('makeBun',14)
            craft()
            assert step('second',True)['cash']==158
            advance(8)
            label='请店员照看早餐店'
            step('before-hire',True);tap('staffOffer',6)
        else:
            assert entry['cash']==158 and entry['stage']=='crafts'
            label='请店员照看早餐店'
            tap('hireBun',6)
        assert step('offer',True)['modal']=='contract'
        checkpoint=save()
        if fresh:
            assert checkpoint['events'][-1]=='bun' and checkpoint['events'].count('deliver')==2
            assert checkpoint['v']==(100)
        advance(55);tap('signContract',25)
        s=step('shift',True)
        assert s['cash']==58 and s['shopIncome']['rate']==30
        advance(15);step('pass',True);advance(39);step('employee',True);advance(12)
        label='回旧铺，免费试走老表'
        tap('hireVisit',26);step('watch',True)
        tap('watchInspect',30)
        label='原样卖表，营业款另收'
        tap('watchKeep',28)
        assert step('sold',True)['cash']==76
        advance(14)
        label='把早餐店积下的店款收进钱包'
        if 'dWatchPay' in hits():tap('dWatchPay',41)
        else:tap('resume',10);tap('collect',29)
        s=step('map',True);assert s['cash']>76
        label='看掌柜手册，筹备茶馆'
        tap('roadBook',31);step('book',True);advance(14)
        tap('roadTo0',16)
        label='亲手煎鸡蛋'
        craft('makeEgg');step('egg');advance(7)
        label='再炸一份油条'
        tap('makeYoutiao' if 'makeYoutiao' in hits() else 'serveOrder',12);craft()
        s=step('youtiao',True)
        assert s['cash']>=180
        advance(6)
        label='花 160 接手茶馆'
        if 'serveBill' in hits():tap('serveBill',8)
        else:
            tap('serveBack',15)
            if 'tea' not in hits():tap('atlas',14)
            tap('tea',16)
            if st()['stage']=='map' and 'tea' in hits():tap('tea',16)
            if st()['modal']!='contract':tap('buyTea',7)
        assert step('tea-offer',True)['modal']=='contract'
        advance(42)
        tap('signContract',22)
        assert step('tea-shelf',True)['cash']==s['cash']-160
        label='沏新茶，茶馆首单开张'
        craft('makeTea')
        s=step('both',True)
        assert s['shopIncome']['rate']==45
        advance(20)
        tap('serveBack',21)
    def travel():
        nonlocal label
        if fresh:prepare()
        account=save()
        initial=step('01-town',True)
        if not fresh:assert initial['cash']==97
        assert initial['shopIncome']['rate']==45
        advance(21)
        tap('dLedger',19);step('02-ledger',True);tap('resume',10)
        tap('roadBook',24);step('03-book',True)
        label='比较两店的增收 · 切换只预览'
        if mode=='before':tap('roadTo0',24)
        else:tap('resume',10);tap('dMain',14)
        snap=step('04-preview',True)
        assert snap['modal']=='guild'
        if mode!='before':assert snap['camera']==initial['camera']
        assert snap['guildSite']=='bun' and snap['captain']==0
        tap('previewTea' if shop=='tea' else 'previewBun',27)
        assert st()['guildSite']==shop and st()['captain']==0
        assert save()==account
        step('05-select',True)
        label='确认派驻 · 看全镇每分钟的变化'
        tap('place',29)
        rate=60 if shop=='bun' else 52
        post=step('06-post',True)
        assert post['shopIncome']['rate']==rate and post['cash']==initial['cash']
        advance(18)
        label='看商路 · 持续增收与单次加价'
        tap('routes',38)
        step('07-offer',True)
        label='核对周转金 · 确认后才付款'
        tap('route0',30)
        contract=step('08-confirm',True)
        assert contract['cash']==initial['cash'] and contract['modal']=='guildSign'
        label='开通晨雾埠 · 接到第一笔船单'
        tap('guildSeal',43)
        booked=step('09-ticket',True)
        order=booked['shopIncome']['order']
        assert booked['cash']==initial['cash']-35 and booked['shopIncome']['rate']==rate+5
        assert order['site']==('tea' if shop=='bun' else 'bun') and order['job']==('makeTeapot' if shop=='bun' else 'makeYoutiao')
        advance(15)
        label='自己选配方 · '+('茶馆' if shop=='bun' else '早餐店')+'做'+order['name']
        tap('shipNow',29)
        menu=step('10-menu',True)
        assert menu['stage']=='crafts' and order['job'] in hits()
        label='按原工序手作 · 完成即自动交付'
        craft(order['job'])
        sold=step('11-paid',True)
        bill=sold['log'][-1]
        assert bill['shipBonus']==order['bonus']==25 and bill['got']==(85 if shop=='bun' else 76)
        assert sold['cash']==initial['cash']-35+bill['got'] and not sold['shopIncome']['pending']
        assert sold['shopIncome']['rate']==rate+5
        advance(23)
        label='船单已到账 · 回到扩店目标'
        tap('serveBack',24)
        step('12-back',True)
        tap('roadBook',32)
        step('13-next',True)
        advance(7)
        final=save()
        actions=final['events'][len(account['events']):]
        assert actions.count('route0')==1 and actions.count('deliver')==1 and 'collect' not in actions
        return final
    try:
        final=travel()
    finally:
        p.context.close()
    report=dict(build=digest(build),mode=mode,shop=shop,width=width,steps=trace,shots=shots,records=records,final=final,inputs=inputs,errors=errors)
    (folder/(str(width)+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=1),encoding='utf-8')
if __name__=='__main__':
    with sync_playwright() as pw:
        edge=pw.chromium.launch(channel='msedge',headless=True)
        for w in ([int(sys.argv[2])] if len(sys.argv)>2 else [390,320,412]):
            for path in (sys.argv[3:] or ['fresh','bun','tea']):
                run(edge,sys.argv[1],w,'tea' if path=='tea' else 'bun',path=='fresh')
        edge.close()
