"""Fresh production HTML with old saves already present, plus paid kitchen fixtures."""
import json
import a1_safety as safety
from a1_journey import journey
from playwright.sync_api import sync_playwright


def opening():
    events=('buy wipe sell camera buy fix sell robot buy sell bun buyBun '
            'makeBun dough steam deliver hangGift bun').split()
    return dict(v=100,legacyCount=0,events=events,times=[safety.CLOCK]*len(events),seed=12,muted=True)


def damaged(t):
    # A malformed A1 record must remain byte-for-byte intact after a sale.
    t.page.evaluate("""k=>{
      localStorage.setItem(k,'{broken');
    }""",t.key)
    t.page.reload()
    t.load()
    s=t.page.evaluate('__week()')
    assert s['modal']=='broken'
    hit=next(b for b in s['hits'] if b['id']=='resume')
    t.tap((t.box['x']+(hit['x']+hit['w']/2)*t.k,t.box['y']+(hit['y']+hit['h']/2)*t.k),850)
    journey(t, readonly=True)
    assert t.page.evaluate('k=>localStorage.getItem(k)',t.key)=='{broken'
    assert all(t.page.evaluate('k=>localStorage.getItem(k)',k)==v for k,v in t.sentinels.items())


def main():
    safety.OUT=safety.ROOT/'tmp/a1-release'
    scenarios=[
        ('readonly',390,damaged,None),
        ('journey',390,journey,None),
        ('reverse',320,lambda t:safety.order(t,1),opening()),
        ('four',412,safety.all_pots,opening()),
        ('retry',390,safety.writes,opening()),
        ('boat',320,lambda t:safety.ship(t,1),safety.fixture('tea','place0:tea','route0','bun')),
    ]
    digest=safety.digest(safety.RELEASE)
    with sync_playwright() as p:
        edge=p.chromium.launch(channel='msedge',headless=True)
        for name,w,fn,seed in scenarios:
            t=safety.Run(edge,name,w,seed=seed,quick=False,production=True)
            try:
                fn(t)
                if fn not in (journey,damaged):t.finish()
                print('PASS',name,t.read()['cash'],flush=True)
                t.report.update(build=digest,oldKeysIntact=True)
                (t.folder/'trace.json').write_text(json.dumps(t.report,ensure_ascii=False,indent=1),'utf8')
            finally:
                t.page.context.close()
        edge.close()


if __name__=='__main__':
    main()
