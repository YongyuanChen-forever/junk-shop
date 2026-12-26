  // HJ-CARGO-82 · selection and feedback are local. Committed steps live in the ledger.
  let shipChoice=0,shipBack='',shipReceipt=null,shipInfo=-1,shipStart=0,returnSupply='';
  const exportIngredient=id=>({wheat:'面粉',milk:'牛奶',fruit:'鲜果'})[id];
  function resetFreight(){
    shipChoice=shipStart=0;shipBack=returnSupply='';shipInfo=-1;shipReceipt=null;
  }
  function exportDish(order,x,y,d){
    if(order.site!=='tea'){workArt(order.job,x,y,d);return;}
    workUnit(x,y,d,()=>{
      workCup('tea');
      oval(0,-13,32,10,'#efb36b','#9b612d',1.1);
      for(const [a,b] of [[-6,-14],[4,-9],[12,-16],[20,-11]]){
        circle(a,b,3,'#bc5321');circle(a-1,b-1,1,paper);
      }
      trans(-24,-23,-.24,()=>{
        circle(0,0,18,'#f48618','#b95114',1.7);
        circle(0,0,15,'#ffa024',paper,2.6);
        for(let j=0;j<8;j++){
          line([[0,0],[0,14]],'#ffed9f',1.4);ctx.rotate(tau/8);
        }
        marketLeaf(0,-16,-.55,.8);
      });
    });
  }
  function exportBox(order,x,y,d){
    workUnit(x,y,d,()=>{
      const edge='#643318',wood='#efaf52',trim='#ffdd87';
      oval(0,38,53,11,'#47230e47');
      poly([[-52,-24],[1,-40],[52,-24],[51,32],[0,46],[-51,32]],wood,edge,3);
      poly([[0,-9],[52,-24],[51,32],[0,46]],'#bd692e',edge,2);
      if(order){
        exportDish(order,0,-21,86);
        poly([[-52,-23],[0,-7],[51,-23],[51,31],[0,45],[-51,31]],'#cc7938',edge,2);
      }
      for(let j=0;j<3;j++){
        const v=-22+18*j;
        poly([[-51,v],[0,v+14],[0,v+30],[-51,v+16]],j%2?'#e2973b':wood,edge,1.3);
        line([[0,v+14],[51,v]],edge,1.5);
        line([[-48,v+3],[0,v+16],[49,v+3]],trim,1.3);
      }
      for(const k of [-1,1]){
        line([[k*35,-19],[k*35,34]],edge,10);
        line([[k*35,-19],[k*35,34]],trim,6);
        for(const a of [-14,29])circle(k*35,a,1.9,edge);
      }
      diamond(0,15,21,edge);diamond(0,15,18,'#b22d19');flower(0,15,10,paper,trim);
      if(!order)marketBow(0,-28,1);
    });
  }
  function freightAction(id){
    if(id==='freightBox'&&modal==='freight')id='freightShip';
    if(id==='freight'&&s.stage==='map'&&s.milestones.breakfast&&(!modal||modal==='fleet')){
      const f=game.exchange(s,Date.now()),at=f.orders.findIndex(o=>o.active&&o.hot);
      const supplier=fx?.delivered===focus&&exportIngredient(focus)&&s.empire.stock[focus];
      const linked=supplier?f.orders.findIndex(o=>o.active&&o.site===returnSupply&&o.parts.some(p=>p.id===focus)):-1;
      const match=supplier?f.orders.findIndex(o=>o.active&&o.parts.some(p=>p.id===focus)):-1;
      const here=f.orders.findIndex(o=>o.active&&o.site===focus);
      shipChoice=[linked,match,at,here,f.orders.findIndex(o=>o.active),0].find(i=>i>=0);
      shipBack=modal;shipReceipt=null;shipInfo=-1;modal='freight';
      if(f.trip?.ready&&!f.pending)enterConvoy(f);
    }else if(modal==='freight'){
      const f=game.exchange(s,Date.now()),o=f.pending||shipReceipt||f.orders[shipChoice];
      let cue='tap';
      if(id==='shipBack'||id==='shipHome'){modal=id==='shipHome'?'':shipBack;shipReceipt=null;shipInfo=-1;}
      else if(id==='shipAnother'&&shipReceipt){
        const next=f.orders.findIndex(i=>i.active&&i.hot);
        shipChoice=next>=0?next:f.orders.findIndex(i=>i.site===o.site);
        shipReceipt=null;
      }else if(id==='shipClose')shipInfo=-1;
      else if(/^crate[0-2]$/.test(id)&&!f.pending&&!shipReceipt)shipChoice=+id.slice(-1);
      else if(/^supply[01]$/.test(id)&&!f.pending&&!shipReceipt)shipInfo=+id.slice(-1);
      else if(id==='shipShop'||id==='shipVisit'||id==='shipSupplier'){
        const farm=id==='shipSupplier',site=farm?o.parts[shipInfo].id:o.site;
        returnSupply=farm?o.site:'';
        modal='';shipInfo=-1;manual=false;frameSite(site,true);
        act(site);
        if(s.stage==='crafts'){
          const a=shopNow();
          if(a.eligible&&!a.owned&&!a.open){contractId=a.action;modal='contract';}
          else if(farm&&a.open)act(a.jobs[0].id);
        }
      }else if(id==='shipOrder'&&!f.pending&&!shipReceipt&&o.canPay){
        if(!chamberStep(o.action))return true;
        returnSupply='';cue='buy';
      }else if(f.pending&&(['freightMix','freightCook','freightShip'][o.step]===id)){
        if(!chamberStep(o.action))return true;
        if(o.step===2){shipReceipt=o;recordCharter(f);cue='sell';}
        else cue='fix';
      }else return false;
      shipStart=guideStarted=now();guard=shipStart+290;music.cue(cue);nextFrame();return true;
    }else return false;
    shipStart=guideStarted=now();guard=shipStart+250;music.cue('tap');nextFrame();return true;
  }
  function shipRoute(o,cy,d){
    const two=o.parts.length===2;
    o.parts.forEach((p,i)=>{
      const x=two?61+111*i:115;
      const source=p.source==='market'?'集市 −'+p.cost:p.source==='staff'?'店员直供':'现货 1 份';
      const foot=cy+14;
      oval(x,foot,d*.56,d*.10,'#87532b32');
      facade(p.id,s.business.levels[p.id],x-6,foot,d*.99,d*.87);
      circle(x+27,foot-9,22,'#fffbed','#d59a46',1.5);
      workArt(p.id,x+27,foot-10,42);
      text(landmarks[p.id]+' · '+p.name,x,foot+25,15,green,104);
      rounded(x-46,foot+38,92,27,12,p.cost?'#f6d6a0':'#226351');
      text(source,x,foot+52,15,p.cost?rust:paper,87);
      target('supply'+i,x-53,cy-d*.7,106,d*.7+82);
    });
    const u=two?239:211;
    for(let i=0;i<2;i++){
      const x=u-9+14*i+2*waver(230);
      line([[x-4,cy-12],[x+4,cy-4],[x-4,cy+4]],'#b96529',4);
    }
    facade(o.site,s.business.levels[o.site],315,cy+19,d*1.24,d*1.07);
    text(landmarks[o.site],315,cy+39,17,green,112);
    const caption=o.active?'去店里 ›':s.business.levels[o.site]?'交首单 ›':'看店铺 ›';
    text(caption,315,cy+66,15,rust,107);
    target('shipVisit',259,cy-d*.81,118,d*.81+82);
  }
  function shipOffer(o,y){
    const margin=H-142-y,art=Math.min(101,77+(margin-300)*.25);
    const band=Math.min(145,104+(margin-300)*.32);
    const f=game.exchange(s,Date.now());
    for(let i=0;i<3;i++){
      const x=73+122*i,p=f.orders[i],on=i===shipChoice;
      rounded(x-58,y+10,116,band,14,on?green:'#f5e2b9',on?'#b47d2f':'#cfa873',1.5);
      if(on)rounded(x-54,y+14,108,band-8,11,null,'#ffdf8a',1.4);
      const cy=y+band*.42;
      exportDish(p,x,cy,Math.min(85,band*.64));
      if(p.hot){
        trans(x-34,y+24,-.12,()=>{
          rounded(-22,-12,44,24,6,rust,gold,1);
          text('热卖',0,0,14,paper,37);
        });
      }
      if(on)check(x+40,y+27,10);
      text(p.name,x,y+band-25,16,on?paper:green,104);
      text(p.active?'赚 '+p.profit:'待开张',x,y+band-4,15,on?gold:rust,101);
      target('crate'+i,x-58,y+10,116,band);
    }
    const a=y+band+33,b=H-148;
    const extra=o.gearBonus+o.levelBonus;
    const quote=o.hot?'热卖 +'+o.hotBonus:o.routeBonus?'商路 +'+o.routeBonus:extra?'店铺 +'+extra:'沿河收货';
    text('点产地备货 · 缺料自动代购',195,a,15,'#72502c',330);
    const mid=(a+b)*.5;
    shipRoute(o,mid,art);
    line([[18,b+5],[372,b+5]],'#bf8c49',1);
    const locked=!o.active;
    if(!locked)shipPrices(o,b+36);
    else text(landmarks[o.site]+' · '+o.reason,195,b+36,19,rust,342);
    const label=locked?'去'+landmarks[o.site]:!o.canPay?'去接单攒钱':o.cost?'买料开工   −'+o.cost:'用自家料开工';
    const hint=locked?'开张后可发货':!o.canPay?o.reason+' · 留20':quote;
    text(hint,79,H-50,16,green,134);
    button(o.canPay?'shipOrder':'shipShop',147,H-78,226,54,label,'gold',-1,19);
  }
  function shipPrices(o,y,costLabel='料钱'){
    for(const [x,key,v,c] of [[64,'收款',o.price,green],[189,costLabel,o.cost,rust],[316,'净赚',o.profit,green]]){
      text(key,x,y-11,15,'#7d5336',94);
      type(v,x,y+13,23,c,800,'num','center',106);
    }
    text('−',126,y,23,'#9a6a37');text('=',251,y,23,'#9a6a37');
  }
  function supplyCard(o){
    const p=o.parts[shipInfo],a=game.business(s,p.id),y=(H-378)/2;
    parchment(y,378);
    sign(195,y+13,212,43,a.name+' · '+p.name,21);
    ctx.save();rounded(36,y+47,318,122,13);ctx.clip();
    shopLandscape(a.id,36,y+47,318,122);
    facade(a.id,a.level,150,y+163,163,106);
    circle(275,y+110,44,'#fffbdfed',gold,2);
    workArt(p.id,275,y+110,86);ctx.restore();
    const source=p.source==='staff'?'当班店员直供':p.source==='stock'?'用一份库存':'集市代购';
    text(source+'  ·  '+(p.cost?'花 '+p.cost:'省 '+p.price)+' 币',195,y+201,20,rust,300);
    const label=p.source==='stock'?'开工时用掉，普通接单也会用到':p.source==='staff'?(s.continuous?'开工时才用掉这份直供':'每天可直供一份，开工才用掉'):
      a.open?'去'+a.name+'做一单，就有一份现货':a.eligible?'接手后自己备货，能省料钱':a.requiredTitle+'可接手 · 现在可先从集市买';
    text(label,195,y+239,16,green,314);
    text(s.continuous?p.staffRemaining?'还需自营交货 '+p.staffRemaining+' 单可再供货':'安排'+a.jobs[0].name+' · 每 '+game.d10Config.supplyInterval+' 笔自营单可供 1 份':'派店员'+a.jobs[0].name+'，每天能直供 1 份',195,y+265,15,'#79542e',310);
    if(p.cost&&(a.open||a.eligible)){
      button('shipClose',38,y+297,111,54,'返回','beige',-1,17);
      button('shipSupplier',159,y+297,193,54,a.open?'去'+a.jobs[0].name:'看'+a.name+'合约','gold',-1,18);
    }else button('shipClose',47,y+297,296,54,'回货单','jade',-1,18);
  }
  function shipWork(o,y,t){
    const k=o.step,loading=k===2;
    const [first,second,one,two]=o.site==='bun'?['揉面团','上笼蒸','dough','steam']:
      o.site==='tea'?['榨鲜果','冲奶茶','squeeze','pour']:['和面','压面条','dough','stretch'];
    const steps=[first,second,'装船'];
    const start=y+52,end=H-121,d=Math.min(196,(end-start)*.81);
    const mid=(start+end)/2;
    rounded(0,y-4,W,H-y,0,grad(y,206,'#884727','#d08a49'));
    for(let j=0;j<10;j++){
      const v=y+48+50*j;
      line([[0,v],[W,v]],'#7b3c1e77',2);
      line([[0,v+2],[W,v+2]],'#ffe1a475',1);
    }
    rounded(12,y+48,366,end-y-42,19,grad(y+45,end-y,'#397364','#164237'),'#63331c',2);
    rounded(19,y+55,352,end-y-56,13,null,'#cea266',1.5);
    for(let j=0;j<3;j++){
      const x=73+j*122;
      if(k===j)rounded(x-57,y+4,114,38,16,'#fff1c6','#f2c572',1.6);
      if(k>j)check(x-34,y+23,10);
      else text(j+1,x-34,y+23,16,k===j?rust:gold,22);
      text(steps[j],x+12,y+23,17,k===j?rust:paper,75);
    }
    if(loading){

      const drag=pressed?.id==='freightBox'&&pressed.drag;
      if(drag||!quiet){
        for(let j=0;j<3;j++){
          const p=quiet?.5:((stamp/1250)+j/3)%1;
          const v=y+118-p*52;
          ctx.save();ctx.globalAlpha=Math.sin(Math.PI*p);
          line([[181,v+6],[195,v-4],[209,v+6]],'#ffd975',4);
          ctx.restore();
        }
      }
      if(!drag)exportBox(o,195,mid+12+3*waver(320),d*.9);
      target('freightBox',64,start+4,262,end-start-4);
      sign(195,y-22,170,33,'点船发货  +'+o.price,16,rust);
    }else{
      const name=k?'freightCook':'freightMix',held=pressed?.id===name;
      const dx=held?pressed.x-pressed.from[0]:0;
      const dy=held?pressed.y-pressed.from[1]:0;
      const u=held?clamp((dx+dy)*2/d,-1,1):waver(380);
      const z=quiet?1:ease(clamp(t/580)),z2=held?.96:1;
      glow(195,mid,d*.71,'#ffd87450');
      workUnit(195+clamp(dx,-40,40)*.36,mid+clamp(dy,-26,26)*.44,d*z2,()=>{
        if(k&&o.site==='noodle')gearArt('noodle',0,0,u*3,121);
        else workKitchen(k?two:one,o.site,u,z,quiet?0:t*.0035);
      });
      if(!k&&z<1)o.parts.forEach((p,i)=>{
        const side=i?1:-1;
        workArt(p.id,195+122*side*(1-z),mid-97*(1-z),72*(1-z));
      });
      target(name,30,start+4,330,end-start-6);
      if(!pressed&&t>500&&t<5400&&!quiet){
        const u=(t%1650)/1650;
        ctx.save();ctx.translate(230+43*Math.sin(u*6.28),mid+52+7*Math.sin(u*6.28));
        ctx.globalAlpha=Math.min(1,u*6,(1-u)*6);
        handHint(0,0);ctx.restore();
      }
    }
    rounded(-2,H-111,W+4,119,18,grad(H-111,111,'#fff9e6','#f9e3bf'),'#9f6a38',1.8);
    text(loading?'拖箱子上船，或点船发货':'点一下或划动 · '+steps[k],195,H-78,20,green,346);
    text(o.name+'  ·  料钱已结  ·  发船收 '+o.price,195,H-40,16,rust,348);
    if(pressed?.id==='freightBox'&&pressed.drag)exportBox(o,pressed.x,pressed.y,103);
  }
  function shipPaid(o,y,t,f){
    const mid=(y+H-223)*.5;
    const u=quiet?1:ease(clamp(t/610));
    glow(195,mid,113+6*waver(380),'#fed365ab');
    text(o.port+' 已收货 · '+o.name,195,y+38,20,green,335);
    token(128,mid+7,22);
    type('+'+Math.round(u*o.price),220,mid+9,52,rust,800,'num','center',148);
    spill(195,mid,t);
    const saved=o.parts.reduce((r,p)=>r+p.price-p.cost,0);
    text((o.cost?'料钱 −'+o.cost:'免购料')+'    本船净赚 '+o.profit+(saved?'    自供省 '+saved:''),195,H-232,18,green,335);
    line([[24,H-199],[366,H-199]],'#bb8348',1.3);
    charterResult(f,H-167,t);
    const hot=f.orders.find(i=>i.hot);
    exportDish(hot,64,H-120,55);
    text(f.market.name+'  '+hot.name+'  +'+hot.hotBonus,219,H-119,18,rust,252);
    button('shipHome',14,H-80,133,54,'回河街','beige',-1,18);
    button('shipAnother',155,H-80,221,54,'再发一船  ›','gold',-1,19);
    if(!quiet)for(let i=0;i<9;i++){
      const p=clamp((t-i*66-160)/750);
      if(p>0&&p<1){
          const x=132+182*ease(clamp(p*3))+(28+9*Math.sin(i))*Math.sin(Math.PI*p);
          const v=mid-8-(mid-40)*p*p;
          token(x,v,12);
        }
    }
  }
  function freightPage(){
    const f=game.exchange(s,Date.now()),o=f.pending||shipReceipt||f.orders[shipChoice];
    const phase=shipReceipt?'sailing':!f.pending?'source':o.step===2?'load':'make';
    const t=stamp-shipStart,bh=Math.round(164+85*clamp((H-675)/205)),y=63+bh;
    if(phase==='make')shopFloor(o.site,0,63,W,bh+4,game.guild(s,Date.now()));
    else dispatchScene(0,63,W,bh+4,o,phase,t);
    if(phase==='load')target('freightShip',101,63+bh*.28,188,bh*.72);
    rounded(0,0,W,64,0,'#113e34');
    line([[0,63],[W,63]],gold,2);
    button('shipBack',10,5,84,50,'返回','beige',-1,17);
    const title=shipReceipt?'发货成功':phase==='make'?landmarks[o.site]+' · 加工':phase==='load'?'码头装船':'河街货运';
    type(title,179,31,21,paper,700,'kai','center',155);
    rounded(266,14,112,35,16,'#092d24',gold,1);
    token(284,31,11);text(s.cash,333,32,18,paper,73);
    if(phase!=='load')convoyLink(f,phase);
    if(phase==='make'||phase==='load')shipWork(o,y,t);
    else{
      rounded(-1,y,W+2,H-y+20,15,grad(y,H-y,'#fffae8','#f5ddb2'),'#b77a38',1.6);
      if(shipReceipt)shipPaid(o,y,t,f);
      else{
        sign(195,y-22,244,35,f.market.name+' · 发往'+o.port,16);
        shipOffer(o,y);
        if(shipInfo>=0)supplyCard(o);
      }
    }
  }
