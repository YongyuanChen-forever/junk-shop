"""Art-only QA pass, using the shipping candidate unchanged with a draw-call filter.
No state edits or compositing. Also capture the normal text-hidden check with a1_film.py plain.
"""
from a1_safety import Run, OUT, BUILD, digest, sync_playwright, json

FILTER = r"""() => {
  const c=document.querySelector('canvas').getContext('2d');
  for(const key of ['drawImage','stroke','fill','fillText','strokeText']){
    const fn=c[key];
    c[key]=function(...args){
      if(key.endsWith('Text'))return;
      const stack=new Error().stack;
      if(/at (kitchenBar|stoveLabel|kitchenNote|token|star|chefPortrait) /.test(stack))return;
      if(/at counterGuestA1 /.test(stack)&&!/at folk /.test(stack))return;
      if(/at kitchenShelf /.test(stack)&&key!=='drawImage'&&!/at giftIcon /.test(stack))return;
      if(/at stoveDraw /.test(stack)&&/at (rounded|line|glow) /.test(stack))return;
      if(/at stoveDraw /.test(stack)&&/at oval /.test(stack)&&this.strokeStyle==='#fff0a9de')return;
      return fn.apply(this,args);
    }
  }
}"""
if __name__=='__main__':
    with sync_playwright() as p:
        edge=p.chromium.launch(channel='msedge',headless=True)
        t=Run(edge,'art')
        t.page.evaluate(FILTER)
        folder=OUT.parent/'a1-film'/'art'
        folder.mkdir(exist_ok=True,parents=True)
        def shot(name):
            t.wait(90)
            t.page.screenshot(path=folder/(name+'.png'))
        shot('idle')
        t.tap('prep0')
        t.tap('prep1')
        t.wait(530)
        shot('cook')
        t.wait(1300)
        shot('hot')
        t.pay(0)
        t.tap('staffOffer',after=700)
        t.tap('signContract',after=3400)
        shot('staff')
        t.finish()
        (folder/'trace.json').write_text(json.dumps(dict(t.report,sha256=digest(BUILD/'quick.html')),
                 ensure_ascii=False,indent=1),encoding='utf8')
        edge.close()
