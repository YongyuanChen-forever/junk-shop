"""Repeat the entry touch after a sheet opens. Run after both builds and fixtures."""
import json
from contracts import ROOT, SLOTS, Trial, sync_playwright

OUT=ROOT/'tmp/round/attention'
BUILD=ROOT/'artifacts/v101/我的破烂小店-V10.1.html'
BASE=ROOT/'tmp/round/before'/BUILD.name


def sales(edge,width,old=False):
    src=SLOTS['tea']
    SLOTS['three']=dict(src,events=src['events'][:9],times=src['times'][:9])
    t=Trial(edge,BASE if old else BUILD,width,'three',0)
    def snap(key):
        t.page.screenshot(path=OUT/f"{width}-{'before' if old else 'after'}-{key}.png")
    x,y=t.xy('item');u,v=t.xy('buyer')
    t.touch('touchStart',(x,y))
    for i in range(1,11):t.touch('touchMove',(x+(u-x)*i/10,y+(v-y)*i/10))
    t.touch('touchEnd');t.wait(1700)
    assert t.state()['cash']==150
    if not old:
        # Test a point inside the old card/sign overlap, not the centre of the CTA.
        box=next(b for b in t.state()['hits'] if b['id']=='saleBun')
        cx,cy=t.xy('saleBun')
        scale=t.page.locator('canvas').first.bounding_box()['width']/390
        origin=[cx+50*scale,cy+(22-box['h']/2)*scale]
        a=t.tap(origin,420);b=t.tap(origin)
        assert a['modal']==b['modal']=='contract' and a['events']==b['events'] and b['cash']==150
        t.tap('resume')
        t.tap('back')
    else:
        t.tap('serveBack')
    t.wait(1450)
    snap('street')
    if not old:
        t.tap('saleBun');t.tap('signContract')
        assert t.state()['cash']==70
        t.tap('back');t.wait(1300);snap('closed')
        t.tap('bun')
        if t.state()['stage']=='map':t.tap('bun')
        assert t.state()['stage']=='crafts'
        assert not any(key.startswith('rack') for key in t.ids())
        for i,key in enumerate(('makeBun','makeYoutiao')):
            assert t.ids().count(key)==2 and t.tap(key)['stage']=='making'
            assert t.state()['events'][-1]==key
            if not i:t.tap('back')
    else:
        t.tap('bun')
        if t.state()['stage']=='map':t.tap('bun')
        if t.state()['modal']!='contract':t.tap('buyBun')
        t.tap('signContract')
        t.tap('back');t.wait(1300);snap('closed')
    t.page.context.close()
    return t.traces


def post(edge,width):
    t=Trial(edge,BUILD,width,'tea',5000)
    t.page.emulate_media(reduced_motion='reduce')
    before=t.state()
    t.tap('businessHub')
    assert {'crew','league','freight','roadBook'}<=set(t.ids())
    t.tap('resume');t.tap('dMain')
    assert t.state()['modal']=='guild'
    t.tap('moreStaff');assert 'helper' in t.ids();t.tap('moreStaff')
    origin=t.xy('toExpansion')
    a=t.tap(origin,420);b=t.tap(origin)
    assert a['modal']==b['modal']=='contract' and a['events']==b['events'] and b['cash']==97
    t.tap('resume');t.tap('back')
    t.tap('dLedger');t.tap('dGo')
    assert t.state()['modal']=='guild'
    t.tap('place')
    assert t.state()['rate']==60
    t.tap('previewTea');t.tap('place')
    assert t.state()['modal']=='guildSign'
    t.tap('guildCancel')
    assert t.state()['rate']==60
    t.tap('place')
    pt=t.xy('guildSeal')
    t.tap(pt,420);t.tap(pt)
    assert t.state()['rate']==52 and t.state()['cash']==before['cash']
    if t.state()['modal']=='guildSign':t.tap('guildCancel')
    t.tap('routes');t.tap('route0');t.tap('guildCancel')
    assert t.state()['cash']==97
    t.tap('route0');t.tap('guildSeal')
    t.refresh()
    assert t.state()['cash']==62 and t.state()['rate']==57
    t.tap('dMain')
    t.tap('counterTools')
    assert 'manageShop' in t.ids()
    t.tap('counterTools')
    assert t.tap('makeYoutiao')['stage']=='making'
    t.page.context.close()
    return t.traces


def changed_goal(edge):
    """While the finger is down, income crosses the hire reserve boundary."""
    src=SLOTS['tea']
    end=src['events'].index('hangGift')+1
    SLOTS['saving']=dict(src,events=src['events'][:end],times=src['times'][:end])
    t=Trial(edge,BUILD,320,'saving',49900)
    old=t.state()
    assert (old['cash'],old['pending'])==(110,9)
    t.touch('touchStart',t.xy('dMain'))
    t.start+=200
    t.page.evaluate('t=>{Date.now=()=>t}',t.start)
    t.wait(520)
    t.touch('touchEnd');t.wait(900)
    after=t.mark('changed-goal')
    assert after['pending']==10 and after['modal']=='' and after['stage']=='map'
    assert after['events']==old['events'] and after['cash']==110
    assert t.tap('dMain')['modal']=='dLedger'
    t.page.context.close()
    (OUT/'changed-goal.json').write_text(json.dumps(t.traces,ensure_ascii=False),encoding='utf8')
    print('Goal change 9 -> 10, stable wallet 110, release ignored')


if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        edge=pw.chromium.launch(channel='msedge',headless=True)
        changed_goal(edge)
        for w in (320,390,430):
            for label,fn in [('before',lambda: sales(edge,w,True)),('after',lambda: sales(edge,w)),('post',lambda:post(edge,w))]:
                data=fn()
                (OUT/f'{w}-{label}.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
                print(w,label,len(data),'passed',flush=True)
        edge.close()
