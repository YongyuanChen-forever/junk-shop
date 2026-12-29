  // Views only. Determine affordability with wallet cash, never uncollected income.
  const staffTitle='给早餐店找位店员';
  const hireTerms=a=>'雇人花 '+a.hireCost+'，钱包里还得留 '+a.reserve;
  const storeRate=(id,state=s)=>game.guild(state).sites.find(b=>b.id===id)?.rate||0;
  const bunRate=state=>storeRate('bun',state);
  function staffPlan(a,g){
    if(a?.id!=='bun'||!a.owned||a.staff||!a.hireName||!s.milestones.breakfast||
      s.continuous!==true&&(s.day!==1||appointment()||g.order||savingsPlan()?.site==='tea'))return;
    const gap=Math.max(0,a.hireCost+a.reserve-s.cash);
    if(!gap&&!a.canHire)return;
    const take=gap&&g.amount>=gap;
    const text=take?'有 '+g.amount+' 金币可收，够雇人':gap?'还差 '+gap+' 金币就能雇人':'雇人后还剩 '+(s.cash-a.hireCost)+' 金币';
    return {text,key:take?'staffCollect':gap?'staffOrder':'staffOffer',
      label:take?'收账 · '+g.amount:gap?'再做一单':'雇店员 · '+a.hireCost};
  }
  function hireDestination(map){
    if(game.watchDeal(map).available)return 'watchView';
    if(map.continuous===true)return 'roadBook';
    return game.choices.some(k=>game.step(map,k,map.guild.last)!==map)?'stall':'roadBook';
  }
  function shiftAction(id){
    if(modal)return false;
    if(id==='hireContinue'||id==='hireVisit'){
      if(!fx?.shift||s.stage!=='crafts')return true;
      fx.shift=null;
      if(id==='hireContinue'){guard=now()+260;music.cue('tap');nextFrame();}
      else {act('back');act(hireDestination(s));}
      return true;
    }
    if(!['staffOffer','staffOrder','staffCollect'].includes(id))return false;
    const shop=game.business(s,'bun'),g=game.guild(s,Date.now());
    const plan=staffPlan(shop,g);
    if(!plan||plan.key!==id){nextFrame();return true;}
    const inside=s.stage==='crafts';
    service=null;
    if(id==='staffCollect'){
      if(inside)act('back');
      act('collect');
      if(inside)act('bun');
    }else{
      if(!inside){manual=false;frameSite('bun',true);act('bun');}
      if(s.stage==='crafts')act(id==='staffOrder'?s.business.last.bun:shop.hire);
    }
    return true;
  }
  function staffReceipt(a,p,lip,gift){
    const h=H-76-lip,y=lip+(h-180)*.45;
    rounded(0,lip,W,h+1,0,grad(lip,h,'#fff8df','#f6dfb8'));
    line([[0,lip],[390,lip]],gold,3);
    if(s.continuous){
      const next=nextGuest(a).job;
      if(gift.canHang){
        // Quote with a disposable state. Only a tap on serveGift writes the event.
        const preview=game.step(s,'hangGift',s.guild.last),last=s.business.last.bun;
        const dish=state=>game.business(state,'bun').jobs.find(j=>j.id===last);
        const before=dish(s),after=dish(preview);
        circle(47,y+53,35,'#e6c799','#fffcdf',2);
        item(game.catalog[gift.source].item,47,y+53,59);
        text('›',91,y+53,27,rust,18);
        circle(134,y+53,34,green,gold,2);giftIcon(gift.source,134,y+53,56);
        text('开店礼 · '+gift.name,179,y+24,19,green,200,'left');
        text(gift.hand?'每份手作 +'+gift.hand:'每分钟 +'+gift.rate,179,y+53,16,ink,190,'left');
        const quote=gift.hand?before.name+' '+before.earn+' → '+after.earn:'自动 '+bunRate(s)+' → '+bunRate(preview)+' / 分';
        text(quote,179,y+80,17,rust,195,'left');
        button('serveOrder',14,y+114,139,58,'做'+next.name,'beige',-1,17);
        button('serveGift',161,y+114,215,58,'挂上'+gift.name+' · 免费','gold',-1,18);
      }else{
        portrait(staffFace(a.id),55,y+52,73);
        text(staffTitle,105,y+22,19,green,257,'left');
        text(p.text,105,y+50,17,rust,264,'left');
        text('店员持续攒钱 · 右上角收账',105,y+78,16,ink,267,'left');
        button('again',14,y+114,139,58,'选别的活','beige',-1,17);
        button(p.key,161,y+114,215,58,p.label,'gold',-1,18);
      }
      return;
    }
    portrait(staffFace(a.id),40,y+34,53);
    text(staffTitle,76,y+21,19,green,174,'left');
    text(service.w.name+' +'+fx.row.got,374,y+21,17,rust,119,'right');
    text(s.continuous===true?'店员持续看店，离店后仍能攒店款':'店员每晚交一单，自动收入也会提高',76,y+47,15,ink,300,'left');
    line([[17,y+63],[373,y+63]],'#bb874173',1);
    text(p.text,18,y+82,18,rust,203,'left');
    text(hireTerms(a),18,y+106,14,ink,204,'left');
    button(p.key,229,y+67,148,54,p.label,'gold',-1,18);
    const buttons=[['roadBook','任务手册'],['again','换个活']];
    if(gift.canHang)buttons.push(['serveGift','挂'+gift.name]);
    buttons.push(['serveOrder',nextGuest(a).job.name]);
    const step=376/buttons.length;
    buttons.forEach(([key,t],i)=>{
      const x=7+(i+.5)*step,v=H-107;
      if(i)line([[x-step/2,v-10],[x-step/2,v+10]],'#ab754e78',1);
      text(t+' ›',x,v,16,green,step-9);
      target(key,x-step/2,v-27,step,54);
    });
  }
  function shiftThanks(a,header){
    const v=fx.shift,y=(header+H-222)/2;
    rounded(0,header,W,H-header,0,grad(header,H-header,paper,'#f4ddb7'));
    line([[0,header],[390,header]],gold,3);
    portrait(staffFace('bun'),54,y+53,74);
    text('早餐店有人照看了',102,y+28,22,green,260,'left');
    text('自动收入 '+v.before+' → '+v.after+' 金币／分钟',102,y+63,18,rust,274,'left');
    text(s.continuous===true?'回小镇，点右上角「收账」领店款':'回小镇，点右上角「收账」 · 每晚另收 '+a.auto+' 金币',195,y+100,16,ink,348);
    line([[20,y+119],[370,y+119]],'#bb874173',1);
    const old=v.to!=='roadBook';
    text(v.to==='watchView'?'旧铺有老表等你估价':old?'旧铺可接街坊委托':s.continuous===true?'老表已成交，看看下一件生意':'看看下一件生意',195,y+141,16,green,330);
    button('hireContinue',15,y+162,157,56,'继续做早餐','beige',-1,18);
    button('hireVisit',183,y+162,192,56,old?'回旧铺看货':'看下一步','gold',-1,19);
  }
