"""Headless TT-host smoke. Uses the actual packaged JS, images and a mock tt, no user data.
Run after d10-rules.cjs and tt/build.cjs with Python Playwright and installed Edge.
"""
import base64
import hashlib
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / 'douyin-v73'
OUT = ROOT / 'tmp/round/tt'
KEY = 'hejie-continuous-a1'
V100 = 'hejie-continuous-v100'
DISHES = ['makeBun', 'makeYoutiao', 'makeEgg', 'makeSoy']
ART = ['breakfast/art/afu.png', 'breakfast/art/hearthArt.png', 'breakfast/art/stoveRoom.jpg']
CAMPAIGN = 'hejie-guild-v78'

MOCK = """({w,h,top,inset,menuBottom,store,epoch,failFirst})=>{
  window.localSave=store;
  window.ioLog={reads:[],writes:[],packages:[],images:[]};
  let available=false;
  window.cb={};
  window.buf=null;
  window.playTime=epoch;
  Date.now=()=>window.playTime;
  const area={left:0,right:w,top,bottom:h-inset,width:w,height:h-inset-top};
  const info={windowWidth:w,windowHeight:h,screenWidth:w,screenHeight:h,safeArea:area,
              platform:'android',statusBarHeight:top,pixelRatio:2};
  window.tt={
    getSystemInfoSync:()=>info,
    getMenuButtonBoundingClientRect:()=>({left:w-104,top:menuBottom-30,right:w-8,bottom:menuBottom,width:96,height:30}),
    createCanvas:()=>{
      const c=document.createElement('canvas');
      if(!buf){window.buf=c;document.body.append(c);}
      return c;
    },
    loadSubpackage:({name,success,fail})=>{
      if(name!=='breakfast')throw Error('Unexpected subpackage '+name);
      const ok=!failFirst||ioLog.packages.length>0;
      ioLog.packages.push({name,ok});
      setTimeout(()=>{
        available=ok;
        if(ok)success({errMsg:'loadSubpackage:ok'});
        else fail({errMsg:'loadSubpackage:fail simulated offline'});
      },0);
      return {};
    },
    createImage:()=>{
      const image=new Image();
      image.addEventListener('load',()=>{
        const src=new URL(image.src).pathname.slice(1);
        if(src.startsWith('breakfast/')){
          if(tt.loadSubpackage&&!available)throw Error('Image before package load: '+src);
          ioLog.images.push(src);
        }
      });
      return image;
    },
    getStorageSync:k=>{ioLog.reads.push(k);return store[k]||'';},
    setStorageSync:(k,v)=>{
      ioLog.writes.push(k);
      if(window.noWrite)throw Error("mock full");
      store[k]=v;
    },
    createInnerAudioContext:()=>({pause(){},play(){},stop(){},destroy(){},onError(){}}),
    getLaunchOptionsSync:()=>({}),
    checkShortcut:o=>o.success({status:{exist:false}}),addShortcut:()=>{},
    checkScene:o=>o.success({isExist:true}),navigateToScene:()=>{}
  };
  for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize']){
    tt['on'+name]=fn=>{if(cb[name])throw Error('duplicate '+name);cb[name]=fn};
  }
  window.touch=([phase,x,y])=>{
    const point={clientX:x,clientY:y,identifier:4};
    cb['Touch'+phase]({changedTouches:[point],touches:phase==='End'?[]:[point]});
  };
  window.tick=async ms=>{
    window.playTime+=ms;
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
  };
}"""


def check(browser, code, slot, dims):
    w,h,top,inset,menu = dims
    epoch = slot['times'][-1]+5000
    rows = []
    trace = []
    errors = []
    page = None
    boots = []
    # Old slots remain byte-identical and are never replayed as the A1 world.
    prior = json.dumps(dict(v=78,seed=26,events=[],times=[],legacyCount=0,muted=True))
    legacy = {V100:json.dumps(slot), CAMPAIGN:prior,
              'hejie-ranks-v77':'old v77', 'hejie-business-v76':'old v76',
              'a1-quick/'+V100:json.dumps(slot), 'a1-full/'+V100:json.dumps(slot)}

    def relay(route):
        suffix = route.request.url.removeprefix('https://shop.invalid/')
        if not suffix:
            route.fulfill(content_type='text/html', body='<body></body>')
        elif suffix in ART or re.fullmatch(r'art/\w+\.(?:jpg|png)',suffix):
            route.fulfill(path=PKG / suffix)
        else:
            route.abort()

    def state():
        assert not errors, errors
        return page.evaluate('inspectLocal()')

    def audit(failed=False, bundled=False):
        io = page.evaluate('ioLog')
        assert legacy.keys().isdisjoint(io['reads'] + io['writes']), io
        assert {k:v for k,v in saved().items() if k!=KEY} == legacy, io
        assert all(not k.startswith('hejie-') or k==KEY for k in io['writes']), io
        if bundled:
            assert not io['packages'], io
        else:
            assert io['packages'] and io['packages'][-1]['ok'] != failed, io
        assert sorted(io['images']) == ([] if failed else sorted(ART)), io
        boots.append(io)

    def loaded():
        page.wait_for_function('ioLog.images.length >= 3', timeout=9000)
        tick(100)

    def boot(store, fail_first=False, bundled=False):
        nonlocal page, epoch
        if page:
            # An in-flight plate keeps its absolute deadline on cold boot.
            epoch = page.evaluate('Date.now()')
            audit()
            page.context.close()
        page = browser.new_page(viewport={'width':w,'height':h},service_workers='block')
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*', relay)
        page.goto('https://shop.invalid/')
        page.evaluate(MOCK,dict(w=w,h=h,top=top,inset=inset,menuBottom=menu,store={**legacy,**store},epoch=epoch,failFirst=fail_first))
        if bundled:
            page.evaluate("delete tt.loadSubpackage")
        page.add_script_tag(content=code)
        assert not errors, errors
        page.wait_for_function('inspectLocal().ready && inspectLocal().hits.length>0', timeout=9000)
        if not fail_first:
            loaded()
        tick(1260)
        return state()

    def tick(ms):
        page.evaluate('ms=>tick(ms)',ms)
        assert not errors, errors

    def snap(name):
        a = state()
        frame = a['frame']
        ox, oy, k = frame['x'], frame['y'], frame['scale']
        assert oy>=menu and oy>=top and oy+a['height']*k<=h-inset+0.01
        assert ox>=0 and ox+390*k<=w+0.01
        rects={}
        for b in a['hits']:
            x,y=ox+k*b['x'],oy+k*b['y']
            rects.setdefault(b['id'],[round(n,2) for n in (x,y,k*b['w'],k*b['h'])])
        for action,rect in rects.items():
            assert min(rect[2:])>=44,(name,action,rect)
        rows.append(dict(scene=name,frame=frame,cash=a['cash'],stage=a['stage'],modal=a['modal'],
                         rate=a['shopIncome']['rate'],pending=a['shopIncome']['amount'],
                         kitchen=a.get('kitchen'),staff=a['business']['staff'].get('bun'),
                         last=a['log'][-1:],logical=rects))
        data=page.evaluate("buf.toDataURL()")
        (OUT/f'{w}-{name}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        return a

    def center(key):
        a=state()
        b=next((e for e in a['hits'] if e['id']==key),None)
        assert b,(key,a['stage'],[q['id'] for q in a['hits']])
        f=a['frame']
        return [f['x']+f['scale']*(b['x']+b['w']/2),f['y']+f['scale']*(b['y']+b['h']/2)]

    def send(phase,pt,after=None):
        trace.append([phase,*pt])
        page.evaluate('a=>touch(a)',[phase,*pt])
        tick(after if after is not None else (70 if phase=='Start' else 480))

    def tap(key,after=480):
        pt = center(key)
        send('Start',pt)
        send('End',pt,after)

    def saved():
        return page.evaluate('localSave')

    def events():
        return json.loads(saved()[KEY])['events']

    def snapshot():
        # Hide can persist the kitchen's first snapshot. A cancelled tap may
        # never change the business log, orders or stove state.
        a=state()
        return (a['cash'],a['log'],a.get('kitchen'),events() if KEY in saved() else [])

    def interruption(key):
        pt=center(key)
        before=snapshot()
        send('Start',pt)
        page.evaluate("cb.Hide({})")
        tick(1500)
        page.evaluate("cb.Show({})")
        tick(450)
        send('End',pt)
        assert snapshot()==before
        send('Start',pt)
        send('Cancel',pt)
        send('End',pt)
        assert snapshot()==before

    boot({})
    a=snap('start')
    assert a['continuous'] and a['stage']=='buy' and a['cash']==60 and not a['muted']
    assert saved()==legacy
    interruption('item')
    assert state()['cash']==60
    page.evaluate('window.noWrite=true')
    tap('item')
    a=snap('write-failed')
    assert a['cash']==40 and a['stage']=='clean' and a['diskError'] and KEY not in saved()
    page.evaluate('window.noWrite=false')
    tap('music')
    assert state()['muted'] and not state()['diskError']
    assert json.loads(saved()[KEY])['events']==['buy']
    a=boot(saved())
    assert a['cash']==40 and a['stage']=='clean' and not a['diskError']
    snap('resume')
    a=boot({KEY:json.dumps(slot)})
    assert a['continuous'] and a['cash']==97 and a['muted']
    snap('town')
    tap('dMain')
    assert snap('compare')['modal']=='guild'
    tap('previewTea')
    assert state()['guildSite']=='tea' and json.loads(saved()[KEY])==slot
    tap('place')
    a=snap('post')
    assert a['cash']==97 and a['shopIncome']['rate']==52
    tap('routes')
    snap('route')
    pt=center('route0')
    tap('route0')
    assert snap('contract')['modal']=='guildSign'
    send('Start',pt)
    send('End',pt)
    assert state()['cash']==97 and state()['modal']=='guildSign'
    tap('guildCancel')
    assert state()['cash']==97 and state()['modal']=='routes'
    tap('route0')
    interruption('guildSeal')
    assert state()['cash']==97 and state()['modal']=='guildSign'
    pt=center('guildSeal')
    tap('guildSeal')
    assert snap('booked')['cash']==62
    send('Start',pt)
    send('End',pt)
    assert state()['cash']==62 and state()['modal']=='routes'
    assert json.loads(saved()[KEY])['events'][len(slot['events']):]==['place0:tea','route0']
    a=boot(saved())
    assert a['cash']==62 and a['shopIncome']['order']['job']=='makeYoutiao'
    tap('dMain')
    a=snap('cargo')
    assert a['stage']=='crafts' and a['cash']==62 and not a['diskError']
    assert a['shopIncome']['order']['bonus']==25
    assert {q['job'] for q in a['kitchen']['seats']}==set(DISHES[:2])
    assert all(q['who']!=0 for q in a['kitchen']['seats'])

    def pay(i, expected, label, fail_write=False):
        old=state()
        key='pot'+str(i)
        assert old['kitchen']['pots'][i]['phase']=='ready'
        tap(key,35)
        sent=state()
        assert sent['cash']==old['cash'] and sent['kitchen']['pots'][i]['phase']=='passing'
        tap(key,45)
        if fail_write:
            durable=saved()
            assert json.loads(durable[KEY])['kitchen']['pots'][i]['phase']=='passing'
            page.evaluate('window.noWrite=true')
            tick(800)
            stalled=snap('payout-failed')
            assert stalled['diskError'] and saved()==durable
            assert stalled['cash']==old['cash'] and stalled['log']==old['log']
            page.evaluate('window.noWrite=false')
            tap('retryStove')
        tick(1450)
        a=snap(label)
        assert not a['diskError'] and a['cash']==expected and len(a['log'])==len(old['log'])+1
        assert a['log'][-1]['id']==DISHES[i] and a['log'][-1]['got']==expected-old['cash']
        assert a['kitchen']['pots'][i] is None
        assert a['guild']['d10']['deliveries']==old['guild']['d10']['deliveries']+1
        return a

    # Change delivery order across layouts. Only the youtiao can pay the ship.
    tap('prep0',40)
    tap('prep1',40)
    tick(1900)
    first=1 if w==390 else 0
    a=pay(first,[110,138][first],'cargo-first',fail_write=first==1)
    assert bool(a['shopIncome'].get('order'))==(first==0)
    a=pay(1-first,186,'cargo-final',fail_write=first==0)
    assert not a['shopIncome'].get('order')
    assert [r['shipBonus'] for r in a['log'] if 'shipBonus' in r]==[25]
    a=boot(saved())
    assert a['cash']==186 and not a['shopIncome'].get('order')
    assert sum('shipBonus' in r for r in a['log'])==1

    # Seed only a priced event prefix. Purchase, cooking, handoff, the
    # storefront gift and hiring then use the packaged TT touch bridge.
    def prefix(n):
        return {KEY:json.dumps(dict(slot,events=slot['events'][:n],times=slot['times'][:n]))}

    a=boot(prefix(slot['events'].index('bun')+1))
    assert a['cash']==150 and a['stage']=='crafts'
    if a['modal']!='contract':
        snap('shutters')
        tap('buyBun')
    pt=center('signContract')
    send('Start',pt);send('End',pt);send('Start',pt);send('End',pt)
    a=snap('breakfast')
    assert a['cash']==70 and a['stage']=='crafts' and events().count('buyBun')==1
    assert [q['job'] for q in a['kitchen']['seats']]==DISHES[:2]
    assert a['kitchen']['pots']==[None]*4
    tap('bunTools')
    assert snap('management')['modal']=='bunTools'
    tap('resume')
    tick(700)
    tap('prep0',30)
    first_plate=state()['kitchen']['pots'][0]['id']
    tap('prep0',30)
    tap('pot0',30)
    for i in [1,2,3]:
        tap('prep'+str(i),30)
    a=snap('four-cooking')
    k=a['kitchen']
    assert k['pots'][0]['id']==first_plate and len({p['id'] for p in k['pots']})==4
    assert all(p['phase']=='cooking' and 1200<=p['end']-p['start']<=1800 for p in k['pots'])
    assert [p['customer'] for p in k['pots']]==[q['id'] for q in k['seats']]+[None,None]
    # Invalidate an unfinished gesture and require a new tap after foreground.
    pt=center('pot0')
    send('Start',pt)
    page.evaluate('cb.Hide({})')
    tick(5200)
    page.evaluate('cb.Show({})')
    tick(2000)
    send('End',pt)
    tick(75000)
    tap('pot2')
    tap('pot3')
    a=snap('keep-warm')
    assert a['cash']==70 and a['kitchen']['seats']==k['seats']
    assert [p['id'] for p in a['kitchen']['pots']]==[p['id'] for p in k['pots']]
    assert all(p['phase']=='ready' for p in a['kitchen']['pots'])
    tap('pot0',45)
    a=snap('passing')
    assert a['cash']==70 and a['kitchen']['pots'][0]['phase']=='passing'
    boot(saved())
    tick(1500)
    a=snap('gift')
    assert a['cash']==110 and events().count('deliver')==1
    assert a['kitchen']['pots'][0] is None
    assert all(p['phase']=='ready' for p in a['kitchen']['pots'][1:])
    interruption('bunGift')
    tap('bunGift')
    assert snap('quote')['modal']=='bunQuote'
    pt=center('serveGift')
    send('Start',pt);send('End',pt);send('Start',pt);send('End',pt)
    a=snap('photo')
    assert a['cash']==110 and events().count('hangGift')==1
    assert a['kitchen']['quotes'][:2]==[48,51]
    a=pay(1,161,'vacant')
    assert {q['job'] for q in a['kitchen']['seats']}==set(DISHES[2:])
    tap('staffOffer')
    assert snap('offer')['modal']=='contract'
    interruption('signContract')
    pt=center('signContract')
    send('Start',pt);send('End',pt);send('Start',pt);send('End',pt)
    tick(2100)
    a=snap('shift')
    assert a['cash']==61 and a['shopIncome']['rate']==30 and a['stage']=='crafts'
    assert a['business']['staff']['bun']=='makeYoutiao' and events().count('hireBun')==1
    tick(60000)
    b=snap('staff')
    assert b['cash']==61 and b['shopIncome']['amount']==a['shopIncome']['amount']+30
    pay(2,119,'staff-egg')
    a=pay(3,174,'staff-soy')
    assert a['kitchen']['pots']==[None]*4 and events().count('deliver')==4

    managed=dict(slot,events=slot['events']+['place0:bun','bun'],
                 times=slot['times']+[slot['times'][-1]]*2)
    a=boot({KEY:json.dumps(managed)},fail_first=True)
    assert a['stage']=='crafts' and a['guild']['posts'][0]=='bun'
    assert a['business']['staff']['bun']=='makeBun'
    page.wait_for_function("inspectLocal().hits.some(h=>h.id==='retryBreakfast')",timeout=5500)
    assert not page.evaluate('ioLog.images')
    snap('package-failed')
    tap('retryBreakfast')
    loaded()
    tick(1200)
    assert [v['ok'] for v in page.evaluate('ioLog.packages')]==[False,True]
    b=snap('managed')
    assert b['shopIncome']['rate']==60 and b['cash']==a['cash'] and events()==managed['events']
    assert b['business']['staff']['bun']=='makeBun' and b['guild']['posts'][0]=='bun'
    center('prep0')
    a=boot({KEY:json.dumps(managed)},fail_first=True)
    tap('back',1200)
    b=snap('package-return')
    assert b['stage']=='map' and not b['serving'] and b['cash']==a['cash']
    audit(failed=True)
    page.context.close()
    page=None
    a=boot({KEY:json.dumps(managed)},bundled=True)
    center('prep0')
    assert a['cash']==b['cash']
    audit(bundled=True)
    page.context.close()
    return dict(width=w,height=h,safeTop=top,safeInset=inset,menuBottom=menu,
                screens=rows,inputs=trace,errors=errors,boots=boots,untouched=list(legacy))


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    slot=json.loads((ROOT/'artifacts/v10/rules/fixtures.json').read_text('utf8'))['tea']
    manifest=json.loads((PKG/'game.json').read_text('utf8'))
    assert any(p.get('name')=='breakfast' and p['root'].rstrip('/')=='breakfast'
               for p in manifest['subPackages'])
    art={f:hashlib.sha256((PKG/f).read_bytes()).hexdigest() for f in ART}
    raw=(PKG/'game.js').read_bytes()
    # Export only the existing observer in an ephemeral document, never in a build.
    hook='function inspectWeek(){'
    code=raw.decode('utf8')
    assert code.count(hook)==1
    code=code.replace(hook,'window.inspectLocal=inspectWeek;'+hook)
    result=dict(type='tt-mock-canvas',art=art,sha256=hashlib.sha256(raw).hexdigest(),cases=[])
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        for dims in [(320,568,20,0,60),(390,844,44,34,84),(412,915,54,34,94)]:
            case=check(browser,code,slot,dims)
            print(dims,next(s['logical']['dMain'] for s in case['screens'] if s['scene']=='town'),flush=True)
            result['cases'].append(case)
            (OUT/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')
        browser.close()


if __name__=='__main__':
    main()
