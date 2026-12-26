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
  function contractReady(){
    if(s.stage!=='crafts')return false;
    const shop=shopNow();
    return shop.hire===contractId?shop.canHire:contractId===shop.action&&(shop.canBuy||shop.canUpgrade);
  }
  function counterAction(id){
    if(id==='dContractCollect'&&s.continuous===true&&modal==='contract'&&s.stage==='crafts'){
      const a=shopNow(),key=contractId,hire=key===a.hire;
      const short=(hire?a.hireCost:a.cost)+a.reserve-s.cash;
      if((!hire||a.hireName)&&short>0&&game.guild(s,Date.now()).amount>=short){
        modal='';act('back');act('collect');manual=false;frameSite(a.id,true);act(a.id);
        if(s.stage==='crafts'&&s.business.site===a.id){contractId=key;modal='contract';}
      }
      guard=now()+320;nextFrame();return true;
    }
    if(s.stage!=='crafts'||modal)return false;
    const shop=shopNow();
    if(id==='manageShop'&&shop.owned){
      // Return the live shop to the management view, which operates on the map ledger.
      act('back');frameSite(shop.id,true);act('guild');return true;
    }
    if(!shop.eligible&&(id===shop.action||id==='needShop'))modal='rank';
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
  function craftCounter(){
    const shop=shopNow(),four=shop.jobs.length===4;
    const header=Math.min(550,H-247),base=H-109,desk=base-header;
    const guild=game.guild(s,Date.now()),owned=shop.owned,onDuty=shop.staffName;
    const o=guild.order?.site===shop.id?guild.order:null;
    const building=/^up[A-Z]/.test(fx?.id)&&age()<1640;
    rounded(0,0,W,119,0,green);
    if(shop.open&&!building)shopFloor(shop.id,0,110,W,header-106,guild);
    else storefrontArt(shop.id,0,80,W,header-76,'counter');
    rounded(0,header-89,W,90,0,grad(header-89,90,'#170d0200','#2f1607b5'));
    if(fx?.id===shop.id&&owned&&age()<390)openDoors(header-110,age()/390);
    hud(shop.name+(owned?' · '+shop.level+'级':''));
    button('back',10,58,94,54,'回小镇','beige',-1,16);
    sign(334,86,89,38,shop.level===3?'看全楼 ›':'看扩建 ›',16);
    target('growView',281,58,106,54);
    const fit=owned?game.fitout(s,shop.id):null;
    if(owned){
      gearLink(shop.id,116,85,157);
      if(!fx?.shift)sign(304,header-47,144,34,fit.active?'本店 '+empireRate(fit.rate):'首单开张',16);
    }
    if(fx?.shift&&onDuty&&shop.id==='bun'){shiftThanks(shop,header);return;}
    if(onDuty)shiftBadge(shop,header-75);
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
    if(s.continuous&&o){
      sign(195,header+2,255,36,o.port+'船单 · '+o.name,17,rust);
    }else if(planHire){
      rounded(0,header-17,W,35,0,'#153d32');
      text(planHire.text,195,header,18,paper);
    }else sign(195,header+2,o||saving||ready?229:173,36,lineTitle,17,o?rust:green);
    // A visitor can only collect commission when that work is open. Otherwise show the
    // actual first-level offer after purchase, using the same prices as the contract.
    const menu=shop.open?shop.jobs:shop.nextJobs;
    // One shelf for every shop. The ware, name and quote form a single tap target.
    const pitch=372/menu.length,span=Math.min(144,desk-26),start=header+18+(desk-span-22)*.45;
    menu.forEach((work,i)=>{
      const x=9+pitch*(i+.5),d=Math.min(four?75:96,span-46);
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
      shade(3,2,()=>rounded(x-41,detail-22,82,47,13,selected?rust:green,'#efc081',1.6));
      text(work.name,x,detail-10,16,paper,77);
      if(shop.open||shop.eligible){
        token(x-23,detail+12,8);
        type('+'+work.earn,x+8,detail+12,17,'#ffdf83',700,'num','center',54);
      }else text('未解锁',x,detail+12,14,gold);
      const left=saving?plan.gap-work.earn:0;
      const mark=saving?left<=0?'够了':'差'+left:order?'船单':featured?'主打':'';
      if(mark)sign(x,start+9,58,22,mark,14,left>0?green:rust);
      target(shop.open?work.id:shop.eligible?'needShop':'rank',x-pitch/2+1,start,pitch-2,span);
    });
    const hint=!shop.eligible?(shop.open?'代工赚钱 · 接手才算自营':game.rank(s).need):onDuty?'店员 · '+onDuty+(s.continuous===true?'   本店每分 +'+fit.rate:'   全镇每分 +'+guild.rate):
      owned?shopHint(shop):
      shop.open?'可代工 · 自营每单 '+shop.nextEarn+' 起':'接手后每单赚 '+shop.nextEarn+' 起';
    const tip=ready?'点「'+(owned?'雇人':'买下'+shop.name)+'」看合约':o&&saving?o.port+' · '+o.name+' 已含奖励 '+o.bonus:
      saving?menu.some(w=>w.earn>=plan.gap)?'点「够了」的成品开工':'选份成品 · 看交货后还差多少':hint;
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
    const shop=shopNow(),hire=shop.hire===contractId,upgrade=shop.owned&&!hire;
    if(!shop.eligible){rankPage();return;}
    const cost=hire?shop.hireCost:shop.cost,ready=contractReady(),d=s.continuous===true;
    const till=d&&!ready&&(!hire||shop.hireName)?game.guild(s,Date.now()).amount:0;
    const y=(H-456)*.5;
    parchment(y,456);
    const title=(hire?'雇店员':upgrade?'扩建':'买下')+' · '+shop.name;
    sign(195,y+21,221,49,title,21);
    ctx.save();rounded(38,y+62,314,123,13);ctx.clip();
    shopLandscape(shop.id,38,y+62,314,123);
    if(!upgrade)facade(shop.id,Math.max(1,shop.level),hire?131:152,y+177,156,107);
    rounded(38,y+62,314,123,0,grad(y+62,123,'#110c0709','#180b01ad'));
    ctx.restore();
    if(hire){
      portrait(staffFace(shop.id),270,y+116,81);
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
    const help=hire?shop.hireName?(d?'当班 · ':'每晚自动 · ')+shop.hireName:'先亲手交一单':upgrade?shop.level+' 级  →  '+(shop.level+1)+' 级':'开业 · '+shop.jobs.length+' 种工作';
    sign(195,y+185,194,33,help,16,'#95381d');
    const quote=(hire&&shop.hireName&&(d||ready)||upgrade&&ready&&(d||shop.staff))?wagePlan(shop,hire):null;
    const gain=hire?(d?quote?.gain:shop.hireAuto):shop.nextEarn;
    const breakfast=hire&&shop.id==='bun';
    const label=d&&hire?'每分钟多赚':breakfast&&ready?'每晚另收':hire?'每晚入账':upgrade?'扩建后每单起赚':'每单起赚';
    line([[195,y+220],[195,y+280]],'#dbbf8c',1.5);
    for(const [x,name,n,col] of [[115,hire?'雇佣费':upgrade?'扩建费':'店铺售价',cost,rust],[273,label,gain,green]]){
      text(name,x,y+231,16,ink,130);
      type(n?d&&hire&&x===273?'+'+n:money(n):'待教学',x,y+266,26,col,800,'num','center',136);
    }
    const reason=(breakfast||d&&hire)&&ready?'雇后剩 '+(s.cash-cost)+' 金币，含周转金 '+shop.reserve:hire&&!shop.hireName?'做给顾客看一次，店员才会做':ready?'付款后还剩 '+money(s.cash-cost):
      '还差 '+money(cost+shop.reserve-s.cash)+'  ·  留 '+money(shop.reserve)+' 周转';
    text(reason,195,y+309,18,green,301);
    if(breakfast&&!ready&&!d){
      text(hireTerms(shop),195,y+340,15,green,301);
    }else if(quote){
      rounded(42,y+324,306,32,13,'#184e41','#dbad66',1.3);
      text(quote.label,195,y+340,d||breakfast?16:17,'#ffe694',293);
    }else if(d){
      const hint=hire?hireTerms(shop):upgrade?'攒够周转金再扩建':
        shop.open?'可先代工，买店后的首单才算开张':'买店后，亲手交一单开张';
      text(hint,195,y+340,16,green,312);
    }else text(hire?'只学已交付的活，每晚自动交货':ready?upgrade?shop.level===1?'多一个设备位 · 两台都能升到二级':'设备可升到三级 · 店员收入提高':shop.id==='bun'?'亲手卖出一份早餐，店铺开始赚钱':'学会一件活，就能花钱请人做':'茶馆、照相馆和玩具铺都能代工',195,y+339,14,'#7b5034',306);
    if(ready){
      button('resume',39,y+370,120,54,'再想想','beige',-1,17);
      button('signContract',169,y+370,182,54,(hire?'雇人':upgrade?'扩建':'买店')+' −'+money(cost),'gold',-1,18);
    }else if(till>0&&s.cash<cost+shop.reserve&&s.cash+till>=cost+shop.reserve){
      button('resume',39,y+370,120,54,'再想想','beige',-1,17);
      button('dContractCollect',169,y+370,182,54,'收账 +'+till,'gold',-1,18);
    }else button('resume',67,y+370,256,54,'知道了','jade',-1,18);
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
