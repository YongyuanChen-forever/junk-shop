"""Capture a continuous run of the actual isolated HTML using browser touch events."""
from pathlib import Path
from datetime import datetime, timezone
import base64,hashlib,json,subprocess,sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'tmp/a1-film'
BUILD=ROOT/'artifacts/a1/quick.html'
START=1797926400000
key='a1-quick/hejie-continuous-v100'
def run(browser,width=390,hidden=False,video=True,old=False):
    output=OUT/('old' if old else 'plain' if hidden else str(width))
    output.mkdir(parents=True,exist_ok=True)
    file=ROOT/'../backup/A.html' if old else BUILD
    h={320:568,390:844,412:915}[width]
    p=browser.new_page(viewport={'width':width,'height':h},device_scale_factor=2,offline=True,
                     is_mobile=True,has_touch=True,service_workers='block')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    if hidden:p.add_init_script("for(const k of ['fillText','strokeText'])CanvasRenderingContext2D.prototype[k]=function(){}")
    if old:
        demo=json.loads((OUT/'initial.json').read_text(encoding='utf8'))
        demo.pop('kitchen',None);demo.pop('kitchenInside',None)
        p.add_init_script("localStorage.setItem('hejie-continuous-v100',"+json.dumps(json.dumps(demo))+")")
    p.clock.install(time=datetime.fromtimestamp((START-2000)/1000,tz=timezone.utc))
    p.clock.pause_at(datetime.fromtimestamp(START/1000,tz=timezone.utc))
    p.goto(file.resolve().as_uri())
    if width==412:p.evaluate("document.body.style.padding='94px 0 34px';dispatchEvent(new Event('resize'))")
    if width==320:p.evaluate("document.body.style.padding='60px 0 0';dispatchEvent(new Event('resize'))")
    p.clock.fast_forward(1250);p.clock.run_for(150)
    view=lambda:p.evaluate('__week()')
    assert view()['ready'] and view()['cash']==110 and not errors,errors
    p.screenshot(path=output/'00-start.png')
    if old:
        p.context.close()
        return
    if video:
        (OUT/'initial.json').write_text(json.dumps(p.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',key)),'utf8')
    box=p.locator('canvas').first.bounding_box()
    cdp=p.context.new_cdp_session(p)
    p.evaluate("""()=>{const c=document.createElement('canvas');c.width=780;c.height=1688;const g=c.getContext('2d');
      window.frame=([point,opacity])=>{
        g.drawImage(document.querySelector('canvas'),0,0,780,1688);
        if(point&&opacity){
          g.save();g.scale(2,2);g.globalAlpha=opacity;g.beginPath();
          g.arc(point[0],point[1],15+(1-opacity)*8,0,Math.PI*2);g.lineWidth=3;
          g.strokeStyle='#fffef6';g.fillStyle='#ed7b2b7a';g.fill();g.stroke();g.restore();
        }
        return c.toDataURL('image/jpeg',.94).split(',')[1]
      }}""")
    rec=None
    if video:
        rec=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-vcodec','mjpeg',
                '-framerate','20','-i','-','-c:v','libx264','-preset','veryfast','-crf','17',
                '-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',str(OUT/'kitchen.mp4')],stdin=subprocess.PIPE)
    actions={800:'prep0',1250:'prep1',3500:'pot0',4350:'pot1',
             5900:'prep2',6350:'prep3',8800:'seat0',9600:'pot3',11400:'staffOffer',
             13200:'signContract',15600:'prep0',16100:'prep1',18400:'pot1',19200:'pot0'}
    shots={1000:'01-bun-drop',1400:'02-oil-drop',1700:'02-pan',1850:'03-dual',2250:'04-fry',3100:'05-ready',
           3800:'06-bun-pass',4100:'07-bun-taken',4200:'07-bun-paid',4600:'08-oil-pass',5100:'09-oil-paid',
           5650:'10-egg-soy',6100:'11-drop',6300:'11-shell',6450:'12-white',7000:'13-mill',7350:'14-pour',7750:'14-boil',
           8500:'15-ready',9100:'16-egg-pass',9900:'17-soy-pass',11100:'18-before-hire',
           12750:'19-contract',15100:'20-after-hire',17200:'21-dual-staff',18100:'22-ready-staff',
           19550:'23-staff-pass',20900:'24-staff-new'}
    records=[];point=None;last=-1000;ledger=[];oldCash=110;minHit=1000
    try:
        for ms in range(0,21100,50):
            if ms:p.clock.run_for(50)
            if ms in actions:
                id=actions[ms];s=view()
                b=next((a for a in s['hits'] if a['id']==id),None)
                assert b,(ms,id,[x['id'] for x in s['hits']],s['cash'],errors)
                k=box['width']/390
                pt=[b['x']+b['w']/2,b['y']+b['h']/2]
                point=[box['x']+k*pt[0],box['y']+k*pt[1]]
                cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=point[0],y=point[1],id=1)]))
                last=ms
            if ms-last==100:
                cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            if ms in shots or ms in actions or ms-last==100 or ms%200==0:
                s=view()
                assert not s['diskError'] and not errors,errors
                if s['cash']!=oldCash:
                    ledger.append({'ms':ms,'from':oldCash,'to':s['cash'],'row':s['log'][-1]})
                    oldCash=s['cash']
                records.append(dict(at=ms,cash=s['cash'],rate=s['shopIncome']['rate'],
                             pending=s['shopIncome']['amount'],kitchen=s['kitchen'],action=actions.get(ms),hits=s['hits']))
                for a in s['hits']:
                    size=min(a['w'],a['h'])*box['width']/390
                    minHit=min(minHit,size)
                    assert size>=43.99,(width,ms,a,size)
                    assert 0<=a['y']<=s['height']-a['h']+.1 and 0<=a['x']<=390-a['w']+.1,a
            if ms in shots and (video or ms in (1850,3100,5650,8500,11100,12750,15100,17200,18100,20900)):
                p.screenshot(path=output/(shots[ms]+'.png'))
            if rec:rec.stdin.write(base64.b64decode(p.evaluate('a=>frame(a)',[point,max(0,min(1,1-(ms-last-100)/200))])))
        assert [e['to'] for e in ledger]==[158,209,267,322,222,273,321],ledger
        assert view()['shopIncome']['rate']==30
        print(width,hidden,'min logical hit',minHit,'passed',flush=True)
    finally:
        if rec:
            rec.stdin.close();assert rec.wait()==0
        (output/'trace.json').write_text(json.dumps(dict(build=hashlib.sha256(file.read_bytes()).hexdigest(),
           records=records,ledger=ledger,minHit=minHit,errors=errors),ensure_ascii=False,indent=1),'utf8')
        p.context.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        for mode in sys.argv[1:] or ['390','old','320','412','plain']:
            run(browser,int(mode) if mode.isnumeric() else 390,mode=='plain',mode=='390',mode=='old')
        browser.close()
