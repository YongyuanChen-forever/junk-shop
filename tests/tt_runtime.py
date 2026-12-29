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
KEY = 'hejie-continuous-v100'
CAMPAIGN = 'hejie-guild-v78'

MOCK = """({w,h,top,inset,menuBottom,store,epoch})=>{
  window.localSave=store;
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
    createImage:()=>new Image(),
    getStorageSync:k=>store[k]||'',
    setStorageSync:(k,v)=>{if(window.noWrite)throw Error("mock full");store[k]=v},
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

    def relay(route):
        suffix = route.request.url.removeprefix('https://shop.invalid/')
        if not suffix:
            route.fulfill(content_type='text/html', body='<body></body>')
        elif re.fullmatch(r'art/\w+\.(?:jpg|png)',suffix):
            route.fulfill(path=PKG / suffix)
        else:
            route.abort()

    def state():
        assert not errors, errors
        return page.evaluate('inspectLocal()')

    def boot(store):
        nonlocal page
        if page:
            page.context.close()
        page = browser.new_page(viewport={'width':w,'height':h},service_workers='block')
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*', relay)
        page.goto('https://shop.invalid/')
        page.evaluate(MOCK,dict(w=w,h=h,top=top,inset=inset,menuBottom=menu,store=store,epoch=epoch))
        page.add_script_tag(content=code)
        assert not errors, errors
        page.wait_for_function('inspectLocal().ready && inspectLocal().hits.length>0', timeout=9000)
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
                         rate=a['shopIncome']['rate'],logical=rects))
        data=page.evaluate("buf.toDataURL()")
        (OUT/f'{w}-{name}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        return a

    def center(key):
        a=state()
        b=next((e for e in a['hits'] if e['id']==key),None)
        assert b,(key,a['stage'],[q['id'] for q in a['hits']])
        f=a['frame']
        return [f['x']+f['scale']*(b['x']+b['w']/2),f['y']+f['scale']*(b['y']+b['h']/2)]

    def send(phase,pt):
        trace.append([phase,*pt])
        page.evaluate('a=>touch(a)',[phase,*pt])
        tick(70 if phase=='Start' else 480)

    def tap(key):
        pt = center(key)
        send('Start',pt)
        send('End',pt)

    def saved():
        return page.evaluate('localSave')

    def interruption(key):
        pt=center(key)
        before=saved()
        send('Start',pt)
        page.evaluate("cb.Hide({})")
        tick(1500)
        page.evaluate("cb.Show({})")
        tick(450)
        send('End',pt)
        assert saved()==before
        send('Start',pt)
        send('Cancel',pt)
        send('End',pt)
        assert saved()==before

    boot({})
    a=snap('start')
    assert a['stage']=='buy' and a['cash']==60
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
    prior=json.dumps(dict(v=78,seed=26,events=[],times=[],legacyCount=0,muted=True))
    a=boot({CAMPAIGN:prior})
    assert not a.get('continuous') and saved()[CAMPAIGN]==saved()[CAMPAIGN+'-before-d10']==prior
    tap('item')
    assert KEY not in saved() and saved()[CAMPAIGN+'-before-d10']==prior
    assert json.loads(saved()[CAMPAIGN])['events']==['buy']
    a=boot({CAMPAIGN:prior,KEY:json.dumps(slot)})
    assert a['continuous'] and a['cash']==97 and a['muted']
    assert saved()[CAMPAIGN+'-before-d10']==prior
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
    assert saved()[CAMPAIGN]==saved()[CAMPAIGN+'-before-d10']==prior
    assert a['cash']==62 and a['shopIncome']['order']['job']=='makeYoutiao'
    tap('dMain')
    a=snap('cargo')
    assert a['stage']=='crafts' and a['cash']==62 and not a['diskError']
    center('makeYoutiao')

    # Replay only the documented v100 fixture prefix. From the unpurchased
    # shop on, all interactions go through the bundled host touch bridge.
    def counter_at(event):
        n=slot['events'].index(event)+1
        prefix=dict(slot,events=slot['events'][:n],times=slot['times'][:n])
        return boot({KEY:json.dumps(prefix)})
    a=counter_at('bun')
    assert a['cash']==150 and a['stage']=='crafts'
    if a['modal']!='contract':
        snap('shutters')
        tap('buyBun')
    pt=center('signContract')
    send('Start',pt);send('End',pt);send('Start',pt);send('End',pt)
    a=snap('breakfast')
    assert a['cash']==70 and a['stage']=='crafts'
    tap('bunTools')
    snap('management')
    tap('resume')
    tick(700)
    a=counter_at('deliver')
    assert a['cash']==110
    tap('bun')
    if state()['stage']=='map':tap('bun')
    snap('gift')
    interruption('bunGift')
    tap('bunGift')
    assert snap('quote')['modal']=='bunQuote'
    pt=center('serveGift')
    send('Start',pt);send('End',pt);send('Start',pt);send('End',pt)
    a=snap('photo')
    assert a['cash']==110 and json.loads(saved()[KEY])['events'][-1]=='hangGift'
    center('makeBun')
    n=slot['events'].index('hireBun')
    a=boot({KEY:json.dumps(dict(slot,events=slot['events'][:n],times=slot['times'][:n]))})
    assert snap('vacant')['cash']==158
    tap('staffOffer')
    assert snap('offer')['modal']=='contract'
    interruption('signContract')
    pt=center('signContract')
    send('Start',pt);send('End',pt);send('Start',pt);send('End',pt)
    tick(1005)
    a=snap('shift')
    assert a['cash']==58 and a['shopIncome']['rate']==30 and a['stage']=='crafts'
    tick(2300)
    assert snap('staff')['cash']==58
    assert json.loads(saved()[KEY])['events'].count('hireBun')==1
    # A returning shop with both roles must not lose its existing clerk.
    managed=dict(slot,events=slot['events']+['place0:bun','bun'],
                 times=slot['times']+[slot['times'][-1]]*2)
    a=boot({KEY:json.dumps(managed)})
    assert a['stage']=='crafts' and a['guild']['posts'][0]=='bun'
    assert a['business']['staff']['bun']=='makeBun'
    assert snap('managed')['shopIncome']['rate']==60
    center('makeBun')
    page.context.close()
    return dict(width=w,height=h,safeTop=top,safeInset=inset,menuBottom=menu,
                screens=rows,inputs=trace,errors=errors)


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    slot=json.loads((ROOT/'artifacts/v10/rules/fixtures.json').read_text('utf8'))['tea']
    raw=(PKG/'game.js').read_bytes()
    # Export only the existing observer in an ephemeral document, never in a build.
    hook='function inspectWeek(){'
    code=raw.decode('utf8')
    assert code.count(hook)==1
    code=code.replace(hook,'window.inspectLocal=inspectWeek;'+hook)
    result=dict(type='tt-mock-canvas',sha256=hashlib.sha256(raw).hexdigest(),cases=[])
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
