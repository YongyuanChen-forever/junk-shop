  let contractId='';
  const shopNow=()=>game.business(s,s.business.site);
  const staffFace=id=>3+game.businessSites.indexOf(id)%3;
  let wageQuote;
  function wagePlan(shop,hire){
    const id=hire?shop.hire:shop.action;
    if(wageQuote?.state!==s||wageQuote.id!==id){
      // Preview a pure rule transition. Only signing the contract commits a trade.
      const d=s.continuous===true;
      // An unfunded quote uses a disposable copy. No writes, no implicit collection.
      const source=d&&hire&&!shop.canHire?{...s,cash:Math.max(s.cash,shop.hireCost+shop.reserve)}:s;
      const after=game.step(source,id,s.guild.last);
      const from=storeRate(shop.id),to=storeRate(shop.id,after);
      wageQuote={state:s,id,gain:to-from,label:d||hire&&shop.id==='bun'?
        '本店自动收入 '+from+' → '+to+' 金币/分钟，需收账':
        '全镇每分 '+game.guild(s).rate+' → '+game.guild(after).rate+
        (hire?'':'   ·   每晚 '+shop.auto+' → '+shop.nextAuto)};
    }
    return wageQuote;
  }
  function shiftBadge(shop,y){
    const lift=waver(416)*2;
    glow(50,y,62,'#ffc24ec9');
    portrait(staffFace(shop.id),43,y,57);
    circle(79,y+6+lift,21,'#fff2c8','#ba692f',2);
    workArt(shop.staff,79,y+6+lift,41);
    star(93,y-14+lift,6+waver(210)*2);
    rounded(11,y+26,90,26,12,'#123f34','#ffce78',1.7);
    text(s.continuous===true?'当班中':'每晚 +'+shop.auto,56,y+39,16,'#ffe694',80);
  }
  function showWorkGuide(){
    return !modal&&s.stage==='making'&&!game.craft(s).learned;
  }
  function shopEmblem(id,x,y,d){
    const site=game.business(s,id);
    if(site)workArt(site.jobs[0].id,x,y,d);
    else tool(8,x,y,d);
  }
  let contractShown,shopTools;
  function contractTerms(){
    if(s.stage!=='crafts'||modal!=='contract'||!contractId)return;
    const a=shopNow(),hire=contractId===a.hire;
    if(!a.eligible||(!hire&&a.action!==contractId))return;
    const cost=hire?a.hireCost:a.cost,gap=cost+a.reserve-s.cash;
    const ready=hire?a.canHire:a.canBuy||a.canUpgrade;
    const till=s.continuous&&!ready&&gap>0&&(!hire||a.hireName)?game.guild(s,Date.now()).amount:0;
    const action=ready?'signContract':till>=gap&&till?'dContractCollect':'';
    const key=[action,a.id,contractId,a.level,a.hireName,cost,a.reserve,s.cash,till].join('/');
    return {action,key,cost,hire,ready,gap,till};
  }
  // The quote under the finger must still describe the live offer, including
  // its intended store. Re-read it again at commit, even if there was no RAF.
  function contractTouchKey(id){
    const v=contractTerms();
    return v&&v.action===id&&v.key===contractShown?v.key:null;
  }
  function contractReady(){return !!contractTouchKey('signContract');}
  function counterAction(id){
    if(id==='dContractCollect'){
      if(contractTouchKey(id)){
        const a=shopNow(),key=contractId;
        contractShown=null;
        modal='';act('back');act('collect');manual=false;frameSite(a.id,true);act(a.id);
        if(s.stage==='crafts'&&s.business.site===a.id){contractId=key;modal='contract';}
      }
      guard=now()+320;nextFrame();return true;
    }
    if(s.stage!=='crafts'||modal)return false;
    const shop=shopNow();
    if(id==='counterTools'){
      shopTools=shopTools===s?null:s;
    }else if(id==='manageShop'&&shop.owned){
      // Return the live shop to the management view, which operates on the map ledger.
      act('back');frameSite(shop.id,true);act('guild');return true;
    }else if(!shop.eligible&&(id===shop.action||id==='needShop'))modal='rank';
    else if(id==='roster'&&shop.staff)modal='roster';
    else if(id===shop.action||id===shop.hire||id==='needShop'){
      contractId=id==='needShop'?shop.action:id;modal='contract';
    }else return false;
    guard=now()+260;music.cue('tap');nextFrame();return true;
  }
  function openDoors(h,t){
    const slide=195*ease(t);
    for(const side of [-1,1])trans(195+side*slide,110,0,()=>{
      ctx.scale(side,1);
      rounded(0,0,198,h,0,'#693421','#e99c54',3);
      rounded(12,12,173,h-24,3,green,gold,2);
      for(let i=0;i<6;i++){
        const x=20+i*28;
        line([[x,13],[x,h-13]],'#975332',10);
        line([[x+4,14],[x+4,h-14]],'#eaa558',1);
      }
      for(let j=1;j<4;j++)rounded(2,j*h/4-6,195,12,1,'#8d4424','#d79550',1);
      const y=h*.5;
      diamond(36,y,23,gold);circle(36,y,14,rust,gold,2);
      circle(36,y+14,12,null,gold,4);
    });
  }
  // Reuse the awning, painted highlights and counter lip at both distances.
  function servingWindow(site,edge){
    const tea=site==='tea',dark=tea?'#174e46':'#8e2b1a',bright=tea?'#33957b':'#e35d34';
    ctx.save();
    ctx.beginPath();ctx.rect(0,110,W,edge-110);ctx.clip();
    rounded(0,110,W,edge-110,0,grad(110,edge-110,'#ffdf990c','#143a3044'));
    const beam=grad(110,22,'#c38040','#5c311d');
    for(const x of [0,381]){
      rounded(x,110,10,edge-110,1,'#703a22');
      line([[x+2,110],[x+2,edge]],'#dd9653',1.7);
      for(const y of [164,edge-52])rounded(x-1,y,12,8,2,'#ba7945','#47211b',1);
    }
    rounded(0,108,W,24,2,beam);
    for(let i=-1;i<16;i++){
      const x=i*26,y=130+1.3*waver(540+i*6);
      const fill=i%2?grad(111,28,'#ffedc6','#eab570'):grad(111,28,bright,dark);
      rounded(x,y-3,26,20,10,'#40180042');
      rounded(x,y-12,26,24,10,fill,'#5e361d',.8);
      rounded(x,110,26,y-110,0,fill);
      line([[x+1,111],[x+1,y]],'#ffe99f76',1.6);
      circle(x+13,y+6,1.3,'#ffe7a9');
    }
    rounded(0,edge-12,W,13,0,grad(edge-12,13,'#ce7a3a','#643619'));
    line([[0,edge-11],[W,edge-11]],'#ffdc94',2.5);
    ctx.restore();
  }
  function craftCounter(){
    if(bunAtDesk())return bunRoom();
    const shop=shopNow(),four=shop.jobs.length===4;
    const guild=game.guild(s,Date.now()),owned=shop.owned,onDuty=shop.staffName;
    const o=guild.order?.site===shop.id?guild.order:null;
    const first=s.continuous&&owned&&(shop.id==='bun'||shop.id==='tea')&&!s.milestones.ownSites.includes(shop.id);
    const simple=first||s.continuous&&!!o;
    const compact=simple&&shopTools!==s;
    const header=Math.min(550,H-(compact?262:247)),base=H-(compact?82:109),desk=base-header;
    const building=/^up[A-Z]/.test(fx?.id)&&age()<1640;
    rounded(0,0,W,119,0,green);
    if(shop.open&&!building)shopFloor(shop.id,0,110,W,header-106,guild,false,compact);
    else storefrontArt(shop.id,0,80,W,header-76,'counter');
    rounded(0,header-89,W,90,0,grad(header-89,90,'#170d0200','#2f1607b5'));
    if(compact&&!building&&(shop.id==='bun'||shop.id==='tea'))servingWindow(shop.id,header);
    if(fx?.id===shop.id&&owned&&age()<390)openDoors(header-110,age()/390);
    hud(shop.name+(owned?' · '+shop.level+'级':''));
    button('back',10,59,94,55,'回小镇','beige',-1,16);
    if(!compact){
      sign(334,86,89,38,shop.level===3?'看全楼 ›':'看扩建 ›',16);
      target('growView',281,58,106,54);
    }else{
      text(o?'点船单商品开工':'首单开张 · 点成品开工',247,85,18,paper,250);
    }
    const fit=owned?game.fitout(s,shop.id):null;
    if(owned&&!compact){
      gearLink(shop.id,116,85,157);
      if(!fx?.shift)sign(304,header-47,144,34,fit.active?'本店 '+empireRate(fit.rate):'首单开张',16);
    }
    if(fx?.shift&&onDuty&&shop.id==='bun'){shiftThanks(shop,header);return;}
    if(onDuty&&!compact)shiftBadge(shop,header-75);
    const a=sprites.hall;
    ctx.drawImage(a,0,953,a.width,487,0,header-3,W,desk+17);
    rounded(0,header,W,desk,0,grad(header,desk,'#56200319','#3111027a'));
    line([[0,header],[390,header]],gold,3);
    const opening=shop.id==='bun'&&owned&&!s.milestones.breakfast;
    const firstTea=s.continuous===true&&shop.id==='tea'&&owned&&!s.milestones.ownSites.includes(shop.id);
    const plan=!opening&&savingsPlan(),saving=shop.open&&plan?.gap>0;
    const ready=plan?.gap===0&&plan.site===shop.id&&
      (plan.aim===shop.hire?shop.canHire:plan.aim===shop.action&&shop.canBuy);
    const lineTitle=saving?plan.label+' · 还差 '+plan.gap:ready?plan.label+' · 钱够了':opening?'第一单 · 选份早餐':firstTea?'自营首单 · 任选一份':o?o.port+' · '+o.name:owned?'点成品开工':shop.open?'可以先代工':shop.eligible?'接手后开工':'先看看手艺';
    const planHire=staffPlan(shop,guild);
    if(compact&&!o)sign(195,header+2,166,36,shop.id==='bun'?'今日早餐':'茶馆招牌',17);
    else if(s.continuous&&o){
      sign(195,header+2,255,36,o.port+'船单 · '+o.name,17,rust);
    }else if(planHire){
      rounded(0,header-17,W,35,0,'#153d32');
      text(planHire.text,195,header,18,paper);
    }else sign(195,header+2,o||saving||ready?229:173,36,lineTitle,17,o?rust:green);
    // A visitor can only collect commission when that work is open. Otherwise show the
    // actual first-level offer after purchase, using the same prices as the contract.
    const menu=shop.open?shop.jobs:shop.nextJobs;
    // One shelf for every shop. The ware, name and quote form a single tap target.
    const pitch=372/menu.length,span=Math.min(compact?169:144,desk-26),start=header+18+(desk-span-22)*.45;
    menu.forEach((work,i)=>{
      const x=9+pitch*(i+.5),d=Math.min(four?compact?87:75:compact?111:96,span-46);
      const held=pressed?.id===work.id,y=start+(span-47)*.52+(held?4:0);
      const order=o?.job===work.id,featured=fit?.hand&&fit.featured===work.id;
      const selected=order||featured||held;
      if(order&&s.continuous){
        rounded(x-pitch/2+3,start+1,pitch-6,span-2,16,'#ffd35133','#ffdc76',2.3);
      }
      if(selected)glow(x,y,d*(.9+.07*waver(285)),'#ffce5cde');
      shadow(x,y+d*.32,d);
      oval(x,y+d*.28,d*.5,d*.13,'#863f18','#fbd78f',1.5);
      workArt(work.id,x,y,d);
      if(work.learned)check(x+d*.39,y-d*.26,9);
      if(shop.staff===work.id)star(x-d*.4,y-d*.27,10);
      const detail=start+span-27;
      if(compact&&!selected){
        shade(3,2,()=>rounded(x-41,detail-24,82,51,11,'#fff3d5','#9e5726',1.6));
      }else shade(3,2,()=>rounded(x-41,detail-22,82,47,13,selected?rust:green,'#efc081',1.6));
      text(work.name,x,detail-10,compact?17:16,compact&&!selected?green:paper,77);
      if(shop.open||shop.eligible){
        token(x-23,detail+12,8);
        type('+'+work.earn,x+8,detail+12,17,compact&&!selected?ink:'#ffdf83',700,'num','center',54);
      }else text('未解锁',x,detail+12,14,gold);
      const left=saving?plan.gap-work.earn:0;
      const mark=order?'船单':saving?left<=0?'够了':'差'+left:featured?'主打':'';
      if(mark)sign(x,start+9,58,22,mark,14,left>0?green:rust);
      target(shop.open?work.id:shop.eligible?'needShop':'rank',x-pitch/2+1,start,pitch-2,span);
    });
    const hint=!shop.eligible?(shop.open?'代工赚钱 · 接手才算自营':game.rank(s).need):onDuty?'店员 · '+onDuty+(s.continuous===true?'   本店每分 +'+fit.rate:'   全镇每分 +'+guild.rate):
      owned?shopHint(shop):
      shop.open?'可代工 · 自营每单 '+shop.nextEarn+' 起':'接手后每单赚 '+shop.nextEarn+' 起';
    const tip=ready?'点「'+(owned?'雇人':'买下'+shop.name)+'」看合约':o&&saving?o.port+' · '+o.name+' 已含奖励 '+o.bonus:
      saving?menu.some(w=>w.earn>=plan.gap)?'点「够了」的成品开工':'选份成品 · 看交货后还差多少':hint;
    if(compact){
      rounded(0,base,W,H-base,0,paper);
      text(o?'已含船单加价 +'+o.bonus:'做好后自动交给顾客',119,H-42,17,green,216);
      button('counterTools',237,H-72,141,60,'店铺管理  ›','beige',-1,17);
    }else if(simple){
      ticket(base+18,'管店 · 扩建 · 雇人',0);
      button('manageShop',9,H-73,72,57,'管店','jade',-1,16);
      if(shop.action)button(shop.action,86,H-73,99,57,'扩建 '+shop.cost,'beige',-1,16);
      else sign(136,H-45,96,44,'已满级',16);
      button(onDuty?'roster':shop.hire,190,H-73,103,57,onDuty?'安排工作':'雇人 '+shop.hireCost,'beige',-1,16);
      button('counterTools',298,H-73,84,57,'收起','beige',-1,16);
    }else{
      ticket(base+18,s.continuous&&o?'选'+o.name+' · 已含船单加价 +'+o.bonus:planHire||opening?hireTerms(shop):/^up[A-Z]/.test(fx?.id)&&age()<2100?levelCaption(shop.id,shop.level)+(s.continuous===true?' · 扩建完成':' · 每单多赚 10'):o&&!saving&&!ready?'船单价已含奖励 '+o.bonus:tip,0);
      if(!shop.eligible){
        button('rank',32,H-73,326,61,'Lv.'+shop.requiredRank+' '+shop.requiredTitle+' 可接手  ›','jade',-1,18);
      }else if(!owned){
        button(shop.action,32,H-73,326,61,'买下'+shop.name+'   '+money(shop.price),'gold',-1,21);
      }else{
        button('manageShop',10,H-73,93,55,'管店 ›','jade',-1,17);
        if(shop.action)button(shop.action,109,H-73,125,55,'扩建 '+money(shop.cost),'beige',-1,17);
        else sign(171,H-46,120,43,'三级 · 已满',16);
        if(planHire)button(planHire.key==='staffOffer'?shop.hire:planHire.key,240,H-73,140,55,planHire.label,'gold',-1,17);
        else button(onDuty?'roster':shop.hire,240,H-73,140,55,onDuty?'安排工作':'雇人 '+money(shop.hireCost),opening?'beige':'gold',-1,17);
      }
    }
    if(fx&&age()<920&&/^buy[A-Z]|^hire|^up[A-Z]|^use[A-Z]/.test(fx.id))spill(195,header,age());
  }
  function parchment(y,h){
    hits=[];
    rounded(0,0,W,H,0,'#071f1bd4');
    shade(10,5,()=>rounded(17,y,356,h,22,grad(y,h,'#fff8df','#f6e2bf'),'#804524',2));
    rounded(24,y+7,342,h-14,17,null,'#d19c58',1.35);
    for(let j=0;j<4;j++){
      const x=j%2?350:40,v=y+(j<2?22:h-22);
      diamond(x,v,6,'#bf7f3b');
    }
  }
  function contractPage(){
    const offer=contractTerms(),shop=shopNow();
    if(!offer){rankPage();return;}
    contractShown=offer.key;
    const {cost,hire,ready}=offer,upgrade=shop.owned&&!hire,d=s.continuous===true;
    const y=sheetTop(530,310,66,14+(H-675)*.5);
    parchment(y,530);
    const title=(hire?d&&shop.id==='bun'?'雇阿福':'雇店员':upgrade?'扩建':'买下')+' · '+shop.name;
    sign(195,y+21,221,49,title,21);
    ctx.save();rounded(38,y+62,314,123,13);ctx.clip();
    shopLandscape(shop.id,38,y+62,314,123);
    if(!upgrade)facade(shop.id,Math.max(1,shop.level),hire?131:152,y+177,156,107);
    rounded(38,y+62,314,123,0,grad(y+62,123,'#110c0709','#180b01ad'));
    ctx.restore();
    if(hire){
      if(d&&shop.id==='bun')bunClerkPortrait(270,y+116,81);
      else portrait(staffFace(shop.id),270,y+116,81);
      if(shop.hireName){
        circle(310,y+143,24,'#fff2c8','#ba692f',2);
        workArt(s.business.last[shop.id],310,y+143,47);
      }
    }
    else if(upgrade)compareBuild(shop,y+122);
    else{
      circle(274,y+121,34,'#ffefc6f5','#ffcf83',2);
      shopEmblem(shop.id,274,y+121,66);
    }
    const help=hire?shop.hireName?(d?'当班 · ':'每晚自动 · ')+shop.hireName:'先亲手交一单':upgrade?shop.level+' 级  →  '+(shop.level+1)+' 级':'接手后 · '+shop.jobs.length+' 种手作';
    sign(195,y+180,208,33,help,16);
    const quote=(hire&&shop.hireName&&(d||ready)||upgrade&&ready&&(d||shop.staff))?wagePlan(shop,hire):null;
    const gain=hire?(d?quote?.gain:shop.hireAuto):shop.nextEarn;
    const label=hire?d?'每分钟多赚':'每晚入账':upgrade?'扩建后每单起赚':'每单起赚';
    line([[195,y+207],[195,y+260]],'#dbbf8c',1.5);
    for(const [x,name,n] of [[115,hire?'雇 1 人':upgrade?'扩建 1 级':'买 1 间店',cost],[273,label,gain]]){
      text(name,x,y+218,16,ink,130);
      if(n!=null){
        const value=(hire&&x===273?'+':'')+n;
        token(x-14-7*value.length,y+249,13);
        type(value,x+13,y+249,25,green,800,'num','center',96);
      }else text('待教学',x,y+249,18,green);
    }
    const hint=quote?quote.label:hire&&!shop.hireName?'先亲手交一单，店员才能学会':hire?hireTerms(shop):
      upgrade?'扩建后可升级设备':d?'接手后，亲手交一单开张':'学会一件活，就能请人做';
    text(hint,195,y+282,16,green,315);
    // The two trays are always separate. Paying is above the counter, so even
    // the second tap cannot land on a recipe after the contract disappears.
    button('resume',38,y+310,108,62,'再想想','beige',-1,17);
    if(ready){
      button('signContract',156,y+310,196,62,(hire?'雇人':upgrade?'扩建':'买店')+' −'+cost+' 金币','gold',-1,18);
    }else{
      rounded(156,y+310,196,62,15,'#e2d2b5','#c6ac82',1.3);
      text(hire&&!shop.hireName?'还没学会':'还差 '+offer.gap+' 金币',254,y+341,17,'#705236',170);
    }
    rounded(36,y+392,318,116,14,green,'#dba859',1.6);
    const info=ready?'支付后剩 '+(s.cash-cost)+' · 留 '+shop.reserve+' 周转':'需留 '+shop.reserve+' 周转';
    text(info,194,y+415,16,paper,289);
    text('钱包',83,y+446,15,paper);
    text(s.cash,83,y+476,22,gold,84);
    if(offer.action==='dContractCollect'){
      button(offer.action,141,y+433,202,61,'收账 +'+offer.till+' 金币','gold',-1,18);
    }else{
      line([[137,y+437],[137,y+491]],'#ddc37e88',1.3);
      text(d?'待收':'付后余额',241,y+446,15,paper);
      text(d?game.guild(s,Date.now()).amount:Math.max(0,s.cash-cost),241,y+476,22,gold,152);
    }
  }
  function rosterPage(){
    const shop=shopNow(),count=shop.jobs.length,h=226+count*76,y=(H-h)*.5;
    parchment(y,h);
    sign(195,y+17,206,44,shop.name+' · 派活',19);
    text(s.continuous===true?'换工种不改变本店每分钟收入':'每晚交一单 · 点成品换工作',195,y+79,16,green);
    shop.jobs.forEach((j,i)=>{
      const cy=y+134+76*i,active=shop.staff===j.id;
      rounded(38,cy-34,314,68,13,active?'#184e41':'#fff8e1','#d9b878',1);
      workArt(j.id,79,cy,61);
      text(j.name,126,cy,17,active?paper:ink,84,'left');
      text(j.learned?s.continuous===true?active?'当班中':'可改派':'每晚 +'+j.auto:'还没学会',251,cy,15,active?gold:'#785027',90);
      if(active)check(327,cy,11);
      else if(j.learned){target(j.assign,39,cy-34,312,68);text('›',329,cy,22,green);}
    });
    button('resume',76,y+h-79,238,53,'回店里','jade',-1,18);
  }
