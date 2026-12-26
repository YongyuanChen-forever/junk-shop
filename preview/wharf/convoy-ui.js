  // HJ-CONVOY-83. Only a deliberate dispatch or collection changes the ledger.
  let convoyIndex=0,convoyPaid=null,convoySince=0,charterUp=false;
  function resetConvoy(){
    convoyIndex=convoySince=0;convoyPaid=null;charterUp=false;
  }
  function recordCharter(previous){
    charterUp=game.exchange(s,Date.now()).grade>previous.grade;
  }
  function charterResult(f,y,t){
    const msg=charterUp?'晋升 · '+f.title+'   每箱 +'+4*(f.grade-1):f.title+' · 已发 '+f.count+' 箱 · 净赚 '+f.earned;
    if(charterUp){
      glow(195,y,109,'#ffc4538a');
      sign(195,y,277,41,msg,18,rust);
      if(!quiet&&t<1800)for(let i=0;i<8;i++){
        const k=(t/1320+i/8)%1;
        star(40+310*i/7,y-30*k,7*Math.sin(k*Math.PI));
      }
    }else text(msg,195,y,17,'#7e4e27',343);
  }
  function returnClock(ms){
    const seconds=Math.ceil(ms/1000),n=seconds%60;
    return Math.floor(seconds/60)+':'+(n<10?'0':'')+n;
  }
  function convoyLink(f,phase){
    const vessel=f.trip,ready=vessel?.ready;
    const caption=ready?'收货款':vessel?returnClock(vessel.left):f.count?'派商队':'商队';
    if(phase!=='make'){
      shade(3,2,()=>rounded(9,71,116,39,17,'#113e34ed',gold,1.5));
      diamond(26,90,12,'#df9d38');text(f.grade,26,90,14,ink,18);
      text(f.title,78,91,16,paper,79);
    }
    shade(3,2,()=>rounded(266,71,114,39,16,ready?'#ac3819':'#163e36ed','#ffdd8a',1.5));
    if(ready)token(286,90,13);
    else fleetPainting(264,75,55,30,1,stamp,quiet);
    text(caption,339,91,16,paper,61);
    text('›',372,90,17,gold,10);
    if(ready||!vessel&&f.count)star(374,73,7+waver(200));
    target('convoy',260,64,126,55);
  }
  function enterConvoy(f){
    modal='convoy';convoyPaid=null;convoySince=now();
    const hot=f.orders.findIndex(o=>o.hot&&o.active);
    convoyIndex=hot>=0?hot:f.orders[shipChoice]?.active?shipChoice:Math.max(0,f.orders.findIndex(o=>o.active));
  }
  function convoyAction(id){
    let cue='tap';
    if(modal==='freight'&&id==='convoy'&&shipInfo<0){
      enterConvoy(game.exchange(s,Date.now()));
    }else if(modal==='convoy'){
      const f=game.exchange(s,Date.now()),p=f.plans[convoyIndex],voyage=f.trip;
      if(id==='manualDesk'){
        modal='freight';shipReceipt=null;shipInfo=-1;
        const hot=f.orders.findIndex(o=>o.hot&&o.active);
        shipChoice=hot>=0?hot:Math.max(0,f.orders.findIndex(o=>o.active));
        shipStart=now();
      }else if(id==='convoyHome'){modal='';shipReceipt=null;}
      else if(id==='convoyMore'&&convoyPaid)enterConvoy(f);
      else if(/^boatPick[0-2]$/.test(id)&&!voyage&&!convoyPaid)convoyIndex=+id.slice(-1);
      else if(id==='dispatchBoat'&&!voyage&&!convoyPaid&&p.canPay){
        if(!chamberStep(p.action))return true;
        convoySince=now();cue='celebrate';
      }else if(id==='unloadBoat'&&voyage?.ready){
        if(!chamberStep(voyage.action))return true;
        recordCharter(f);convoySince=now();convoyPaid=voyage;cue='sell';
      }else if(id==='convoyStore'&&!voyage&&!convoyPaid){
        modal='';manual=false;frameSite(p.site,true);act(p.site);return true;
      }else return false;
    }else return false;
    guard=now()+320;music.cue(cue);nextFrame();return true;
  }
  function charterRibbon(f,y){
    const desc=f.goal?'再发 '+(f.goal-f.count)+' 箱升'+f.nextTitle:'已满阶 · 累计 '+f.count+' 箱';
    text(f.title,15,y+20,19,green,106,'left');
    text(desc,372,y+20,15,rust,235,'right');
    const progress=f.goal?f.count/f.goal:1;
    rounded(18,y+39,354,8,4,'#d8b786');
    if(progress)rounded(18,y+39,354*progress,8,4,'#298361');
    diamond(18+354*progress,y+43,9,'#ad461c');diamond(18+354*progress,y+43,5,'#ffda72');
    text('每箱加价 '+4*(f.grade-1)+'  ·  运力 '+f.capacity+' 箱  ·  累计净赚 '+f.earned,195,y+66,15,green,359);
    line([[18,y+85],[372,y+85]],'#c3a366',1.3);
  }
  function convoyPage(){
    const f=game.exchange(s,Date.now()),trip=f.trip,paid=convoyPaid;
    const p=paid||trip||f.plans[convoyIndex];
    const time=stamp-convoySince,top=230+Math.round(clamp((H-675)/205)*85);
    const pct=paid?1:trip?clamp(1-trip.left/trip.duration):0;
    const position=quiet?pct:trip&&!trip.ready?Math.max(pct*.93,.23*ease(clamp(time/1900))):pct;
    ctx.save();ctx.beginPath();ctx.rect(0,60,W,top-54);ctx.clip();
    ctx.drawImage(sprites.harbor,0,58,390,(top-58)*1.6);
    for(let i=0;i<18;i++){
      const a=32+i*33%340,b=top-46-i*27%61;
      oval(a+5*waver(270+i*22),b,4+i%5,1.2,'#fff6bca8');
    }
    const x=82+220*position,cy=top-60;
    fleetPainting(x-113,cy-85,226,119,p.boxes===1?1:p.boxes===2?3:5,stamp,quiet);
    for(let i=0;i<p.boxes;i++)exportBox(p,x+(i-(p.boxes-1)/2)*27,cy-6,33);
    ctx.restore();
    rounded(0,0,W,64,0,'#113e34');
    button('manualDesk',9,5,95,50,'亲手做','beige',-1,16);
    type(paid?'货款到账':trip?'商队航程':'自动商队',183,31,21,paper,700,'kai','center',144);
    rounded(266,14,112,35,16,'#092d24',gold,1);
    token(284,31,11);text(s.cash,332,32,18,paper,69);
    const tag=paid?'交付 '+p.boxes+' 箱':trip?trip.ready?'已到港 · 可收款':'到港还需 '+returnClock(trip.left):
      f.market.name+'  '+f.orders.find(a=>a.hot).name+' +'+f.market.bonus;
    sign(195,88,241,36,tag,16,rust);
    rounded(0,top-40,390,42,0,grad(top-40,42,'#14352c00','#092e25e8'));
    text('河街',36,top-18,15,paper,60);
    text(p.port,340,top-18,15,paper,88);
    line([[72,top-18],[288,top-18]],'#fff2c1b2',3);
    if(pct)line([[72,top-18],[72+216*pct,top-18]],gold,4);
    for(const u of [72,288])circle(u,top-18,5,'#fff4be',green,1.5);
    diamond(72+216*pct,top-18,9,gold);
    rounded(-1,top,392,H-top+20,16,grad(top,H-top,'#fffbe9','#f5dcae'),'#a96423',1.8);
    charterRibbon(f,top);
    const a=top+96,b=H-177,h=b-a;
    if(!trip&&!paid){
      for(let i=0;i<3;i++){
        const v=f.plans[i],o=f.orders[i],sel=convoyIndex===i,u=73+i*122;
        rounded(u-58,a,116,h,15,sel?green:'#efdfbc',sel?'#a9682a':'#c79459',1.5);
        if(sel)rounded(u-54,a+4,108,h-8,11,null,gold,1.3);
        exportDish(o,u,a+(h-39)*.53,Math.min(105,h-53));
        if(o.hot)sign(u-27,a+16,60,26,'热卖',14,rust);
        if(sel)check(u+39,a+17,10);
        text(o.name,u,b-38,16,sel?paper:green,102);
        text(o.active?'赚 '+v.profit:'待开张',u,b-16,16,sel?gold:rust,100);
        target('boatPick'+i,u-58,a,116,h);
      }
    }else{
      const mid=a+h*.48;
      glow(90,mid,78,'#ec9b3b91');
      exportBox(p,86,mid+6,105);
      text(p.name+' × '+p.boxes,248,mid-36,19,green,204);
      if(paid){
        type('+'+p.price,248,mid+1,34,rust,800,'num','center',184);
        text(charterUp?'晋升 · '+f.title:'已结清 · 净赚 '+p.profit,248,mid+40,17,green,206);
        spill(95,mid,time);
        if(!quiet)for(let i=0;i<6;i++){
          const q=clamp((time-65*i)/690);
          if(q>0&&q<1)token(102+212*q+44*Math.sin(Math.PI*q),mid-q*(mid-32),12);
        }
      }else{
        type(trip.ready?'已到港':returnClock(trip.left),250,mid,31,rust,800,'num','center',162);
        text(trip.ready?'可收整批货款':'离开也会继续航行',249,mid+39,16,green,214);
      }
    }
    shipPrices(p,H-137,'预付');
    const fee=p.cost-p.fee;
    const tip=!trip&&!paid&&!p.canPay?p.reason:'市购 '+fee+' + 船工 '+p.fee+'  ·  '+p.boxes+' 箱  '+p.duration/60000+' 分钟';
    text(tip,195,H-92,16,green,354);
    const v=f.orders[convoyIndex];
    let id='dispatchBoat',label='派船   −'+p.cost;
    if(paid){id='convoyMore';label='再派一趟';}
    else if(trip&&trip.ready){id='unloadBoat';label='收货款  +'+p.price;}
    else if(trip||!f.count){id='manualDesk';label=trip?'继续手作':'先亲手发一船';}
    else if(!p.canPay){id='convoyStore';label=v.active?'去接单攒钱':'去'+landmarks[v.site];}
    button('convoyHome',15,H-74,124,54,'回河街','beige',-1,17);
    button(id,148,H-74,227,54,label,id==='manualDesk'?'jade':'gold',-1,19);
  }
