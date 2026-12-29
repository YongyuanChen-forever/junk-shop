  // The same ledger is used by a foreground order, a return visit and a shop handover.
  let staffDetails=false,guildSite='',captain=0,pact=null,dispatchAt=-Infinity,receipt=null,anotherPort=false;
  function resetGuild(){guildSite='';captain=0;pact=receipt=null;anotherPort=false;dispatchAt=-Infinity;}
  const empireRate=n=>(n>=0?'+':'')+n+'/分';
  const ownerName=site=>landmarks[site]||'待派';
  const memberAt=g=>g.sites.find(a=>a.id===guildSite);
  function pickStore(g,id,keep=false){
    const a=g.sites.find(v=>v.id===id)||g.sites.find(v=>v.active)||g.sites[0];
    guildSite=a.id;
    if(keep)return;
    staffDetails=false;
    const best=g.people.findIndex(p=>p.unlocked&&p.match.includes(a.id));
    captain=a.manager>=0?a.manager:best>=0?best:0;
  }
  function pairView(g){
    return s.continuous&&(guildSite==='bun'||guildSite==='tea')&&
      ['bun','tea'].every(site=>s.milestones.ownSites.includes(site));
  }
  function stationCards(g,h){
    const person=g.people[captain],y=67,bottom=h-61,split=bottom-68;
    rounded(0,0,W,h+1,0,grad(0,h,'#103d33','#205448'));
    button(staffDetails?'moreStaff':'resume',11,6,98,55,staffDetails?'比两店':'回街上','beige',-1,16);
    type('掌柜派驻',187,32,21,paper,700,'kai','center',142);
    rounded(271,15,106,34,16,'#092e24','#dfb473',1.2);
    token(287,32,11);text(s.cash,336,32,18,paper,69);
    for(const [i,site] of ['bun','tea'].entries()){
      const x=11+187*i,mid=x+90,on=site===guildSite,here=person.site===site;
      const current=g.sites.find(a=>a.id===site),per=game.preview(s,captain,site);
      const key=site==='bun'?'previewBun':'previewTea';
      ctx.save();rounded(x,y,180,bottom-y,15);ctx.clip();
      storefrontArt(site,x,y,180,split-y+4,'pair');
      rounded(x,split-33,180,34,0,grad(split-33,34,'#082a2000','#082a20cb'));
      rounded(x,split,180,68,0,on?'#ffe6b1':'#fff6dc');
      ctx.restore();
      rounded(x,y,180,bottom-y,15,null,on?'#ffcd57':'#d9bf8b',on?3:1.3);
      rounded(x+6,y+6,89,29,13,'#113830ed',on?'#ffe587':'#f5e7b8',1);
      text(ownerName(site),x+51,y+20,16,paper,80);
      if(on)check(x+158,y+22,14);
      if(current.manager>=0)chiefPortrait(current.manager,x+125,split-21,38);
      const gain=per.gain;
      const price=!person.unlocked?'尚未解锁':here?'全镇 '+g.rate+' / 分':g.rate+' → '+per.rate+' / 分';
      text(price,mid,split+19,19,green,165);
      const left=on&&current.manager>=0&&!here?'换人 · ':'';
      const label=!person.unlocked?'请选择可用掌柜':here?person.name+'已在店':
        left+(gain>0?'多赚 '+gain:gain<0?'少赚 '+(-gain):'收入不变');
      rounded(mid-71,split+35,142,26,12,on?'#a23d20':'#ecdcba');
      text(label,mid,split+48,15,on?paper:ink,134);
      target(key,x,y,180,bottom-y);
    }
    const cy=h-30,many=g.sites.length>2;
    if(many){
      for(const dir of [-1,1]){
        const x=dir<0?30:360;
        type(dir<0?'‹':'›',x,cy,30,gold,700,'num');
        target(dir<0?'guildPrev':'guildNext',x-29,bottom+1,59,59);
      }
    }
    text(staffDetails?'全镇每分钟 · 两店试算':'点店铺试算 · 每分钟',many?138:110,cy,15,paper,165);
    const tx=many?285:318;
    text('扩建管理 ›',tx,cy,15,gold,93);target('toExpansion',tx-46,bottom+1,92,59);
  }
  function enterRoutes(g,preferred=-1){
    const leader=firstLeader(g,preferred);
    if(leader>=0){captain=leader;guildSite=g.people[leader].site;}
    else if(!g.people[captain]?.unlocked)captain=firstMentor(g);
    anotherPort=false;modal='routes';
  }
  function guildBar(g){
    const y=81,full=g.amount>=g.cap&&(s.continuous!==true||g.amount>0),hot=g.amount>0;
    rounded(10,59,135,43,15,'#f8ebcb','#e8bd70',1.4);
    tool(8,30,y,35);
    text(empireRate(g.rate),89,y,17,rust,83);text('›',136,y,17,green,12);
    if((s.continuous===true||s.day<=7)&&fx?.openRate&&age()<2080&&!modal){
      const p=clamp(age()/2080);
      rounded(8,57,139,47,16,null,'#ffdd65',2+Math.sin(p*5*tau));
      for(let i=0;i<3;i++)star(28+i*47,62+5*Math.sin(p*12+i*3),5*Math.sin(p*Math.PI),gold);
    }
    target('income',3,59,144,59);
    const light=streetPhase>1.5&&streetPhase<2.5?2:streetPhase>=.5&&streetPhase<=1.5?1:0;
    rounded(151,60,89,42,17,'#193a43',lightMode===3?'#ffe3a678':gold,1.2);
    hourIcon(light,170,y);
    text(s.continuous===true?['早市','夕照','夜灯'][light]+' ›':'第'+s.day+'天',208,y,15,paper,54);
    target('hour',148,59,95,59);
    rounded(246,59,134,43,15,hot?grad(61,42,'#d1512b','#a02712'):'#10362e',hot?'#ffe4a0':'#94b793',1.7);
    token(266,y,10.8);
    ctx.beginPath();ctx.arc(266,y,15,-Math.PI/2,-Math.PI/2+tau*(full?1:g.fill));paint(null,'#ffe181',2.5);
    text(full?'收满 '+g.amount:hot?'收账 '+g.amount:s.continuous?'待收 0':'攒钱中',328,y,16,paper,90);
    target('collect',244,59,143,59);
  }
  function guildDoor(g,q,base){
    const site=g.sites.find(v=>v.id===focus);
    if(!site?.active)return;
    const [a,b]=pointOf(focus),m=site.manager;
    const idle=g.people.findIndex(p=>p.unlocked&&!p.site&&p.match.includes(focus));
    const invite=m<0&&idle>=0;
    const cargo=s.continuous&&firstSaleDone()?null:g.order;
    const ready=g.completed===0&&m>=0&&g.offers[m]?.ready;
    const foot=topEdge+camera.y+facades[focus][1]*mapHeight(camera.z);
    if(!q&&foot+52<base&&openingPlan(g,a,foot))return;
    const first=firstTradeReady()&&!firstSaleDone();
    if(!first&&focus==='bun'&&s.business.staff.bun&&(s.continuous===true?game.watchDeal(s).available:shortWeek()&&s.day===1))return watchNote(a,foot,base);
    // Keep opening recommendations clear until the first two stores are established.
    const visible=!q&&foot+52<base&&(s.continuous!==true||cargo||game.rank(s).level>=4)&&(!first||cargo?.site===focus);
    if(visible){
      const x=clamp(a,115,225),y=Math.min(foot+79,base-32);
      const person=invite?idle:m;
      const label=cargo?cargo.name+'  多赚'+cargo.bonus:invite?'请'+g.people[idle].name+'看店':ready?'开第一条商路':landmarks[focus]+'  '+empireRate(site.rate);
      shade(4,3,()=>rounded(x-93,y-19,186,38,18,cargo||invite||ready?'#992f18':'#124236','#ffe0a2',1.6));
      if(cargo)workArt(cargo.job,x-70,y,45);
      else if(person>=0)chiefPortrait(person,x-70,y,44);
      else token(x-70,y,14);
      text(label,x+12,y,16,paper,118);
      text('›',x+78,y,21,gold,14);
      target(cargo?'cargo':ready?'firstRoute':'manageHere',x-94,y-27,188,54);
    }
    if(quiet)return;
    // The counter is live; only explicit collection moves these coins to the wallet.
    for(let i=0;i<2;i++){
      const p=(stamp/2650+i*.5)%1;
      ctx.save();ctx.globalAlpha=.92*Math.sin(p*Math.PI);
      const x=a+73+9*Math.sin(tau*p),y=b+43-p*78;
      token(x,y,10);
      if(i===0)star(x+12,y-7,5);
      ctx.restore();
    }
  }
  function guildFlight(g){
    if(!receipt||stamp-receipt.time>2250||modal)return;
    const t=stamp-receipt.time;
    if(!quiet&&!receipt.gift)for(let j=0;j<7;j++){
      const f=clamp((t-65*j)/610);
      if(f>0&&f<1)token(312-93*f+(38-j*11)*Math.sin(Math.PI*f),85-54*f+45*Math.sin(Math.PI*f),10);
    }
    if(t>320||quiet)sign(195,topEdge+87,receipt.gift?274:210,38,receipt.label,17,green);
  }
  function guildRender(){
    hits=[];
    const g=game.guild(s,Date.now());
    if(modal==='guildSign'){
      if(pact.from==='routes')routePage(g);else guildPage(g);
      guildConfirm(g);
    }else if(modal==='routes')routePage(g);
    else guildPage(g);
    if(roadPin?.state===s&&!pressed&&modal!=='guildSign'&&stamp-guideStarted<5500){
      const pt=guideTarget(roadPin.aim);
      if(pt){
        circle(...pt,22+3*waver(215),null,gold,3);
        if(!quiet)handHint(pt[0],pt[1]+4*waver(240),true);
      }
    }
  }
  function guildAction(id){
    if(s.stage!=='map'||!expanded())return false;
    if(id==='moreStaff'&&modal==='guild'){staffDetails=!staffDetails;music.cue('tap');nextFrame();return true;}
    if(!['guild','manageHere','firstRoute','guildPrev','guildNext','guildBack','guildCancel','guildSeal',
      'collect','routes','partners','cargo','shipNow','goStore','place','train','helper','resume','previewBun','previewTea','nextPort','routeCollect','routeEarn','routeOpen'].includes(id)&&
      !/^(route|captain|person)[0-5]$/.test(id))return false;
    if(id==='resume'&&modal!=='guild')return false;
    const ms=Date.now(),g=game.guild(s,ms),a=memberAt(g),p=g.people[captain];
    let cue='tap',event='';
    if(s.continuous&&(id==='previewBun'||id==='previewTea')){
      if(modal!=='guild'||!pairView(g))return true;
      pickStore(g,id==='previewBun'?'bun':'tea',true);
    }else if(s.continuous&&id==='nextPort'&&modal==='routes'){
      anotherPort=true;
    }else if(s.continuous&&id==='routeCollect'&&modal==='routes'){
      if(g.completed||!g.amount||firstQuote(g).id!==id)return true;
      event='collect';
    }else if(s.continuous&&id==='routeOpen'&&modal==='routes'){
      const site=s.business.owned.find(k=>!s.milestones.ownSites.includes(k))||nextPurchase()?.id;
      if(site){modal='';manual=false;frameSite(site,true);act(site);}
      else modal='road';
      return true;
    }else if(s.continuous&&id==='routeEarn'&&modal==='routes'){
      if(g.completed||firstQuote(g).id!==id)return true;
      const site=p?.site||g.sites.find(x=>x.active)?.id;
      if(site){modal='';manual=false;frameSite(site,true);act(site);}
      return true;
    }else if(id==='guild'||id==='manageHere'||id==='firstRoute'){
      if(!g.sites.length)return false;
      if(modal!=='routes')pickStore(g,focus);
      if(s.continuous&&id==='firstRoute')enterRoutes(g);
      else modal=id==='firstRoute'?'routes':'guild';
    }else if(id==='resume'||id==='guildBack'){
      modal='';pact=null;
    }else if(id==='collect'){
      if(!g.amount){
        if(!modal){modal='income';}
      }else event='collect';
    }else if(id==='routes'){if(s.continuous)enterRoutes(g,captain);else modal='routes';}
    else if(id==='partners'){
      modal='guild';
      const post=p.site||g.sites.find(v=>v.active&&p.match.includes(v.id))?.id||g.sites.find(v=>v.active)?.id;
      if(post)pickStore(g,post,true);
    }else if(id==='goStore'||id==='cargo'||id==='shipNow'){
      const site=id==='goStore'?guildSite:g.order?.site;
      if(site){
        modal='';manual=false;frameSite(site,true);
        act(site);
      }
      return true;
    }else if(id==='guildPrev'||id==='guildNext'){
      const n=g.sites.length,idx=g.sites.indexOf(a);
      pickStore(g,g.sites[(idx+n+(id==='guildNext'?1:-1))%n].id);
    }else if(/^(captain|person)/.test(id))captain=+id.slice(-1);
    else if(id==='guildCancel'){modal=pact.from;pact=null;}
    else if(id==='guildSeal'){
      if(modal!=='guildSign'||!pact)return true;
      const current=pactKey();
      if(current&&current===pact.key)event=pact.event;
      else cue='wrong';
      modal=pact.from;pact=null;
    }else{
      const site=guildSite,j=g.routes[g.completed],offer=g.offers[captain];
      if(id==='place'&&a.active&&p.unlocked){
        const withdrawing=p.site===site,to=withdrawing?'':site;
        const preview=game.preview(s,captain,to);
        const prior=a.manager>=0&&a.manager!==captain?g.people[a.manager].name:'';
        const description=withdrawing?'离开'+ownerName(site):p.site?ownerName(p.site)+' → '+ownerName(site):'前去'+ownerName(site);
        event='place'+captain+':'+to;
        if(p.site||prior)pact={title:withdrawing?'撤回'+p.name:'改派'+p.name,sub:description+(prior?' · 替下'+prior:''),event,cost:0,gain:preview.gain};
      }else if(id==='helper'&&a.cost&&s.business.staff[a.id]){
        pact={title:'招一名帮工',sub:ownerName(site)+' · 协助当班店员',event:'helper:'+site,cost:a.cost,gain:a.gain};
      }else if(id==='train'&&p.unlocked&&p.cost){
        pact={title:p.name+'进修',sub:'手艺 '+p.level+' 级 → '+(p.level+1)+' 级',event:'train'+captain,cost:p.cost,gain:p.gain};
      }else if(id==='route'+captain&&offer?.ready&&j){
        pact={title:'开通'+j.name,sub:p.name+'带队 · 商路加成 +'+j.bonus+'%',event:'route'+captain,cost:j.fee,gain:offer.gain};
      }
      if(pact){
        pact.key=pactKey();pact.from=modal;modal='guildSign';event='';
      }
    }
    if(event){
      const u=game.step(s,event,ms);
      if(s!==u){
        const at=now(),row=u.log.length>s.log.length?u.log[u.log.length-1]:null;
        s=u;events.push(event);times.push(ms);save();
        fx={time:at,id:event,row};
        if(s.continuous&&event.startsWith('place')){
          fx.placement={site:u.guild.posts[captain],name:p.name,from:g.rate,rate:game.guild(u).rate};
        }
        if(s.continuous&&row?.shipOrder)anotherPort=false;
        if(event==='collect'){
          cue='sell';receipt={time:at,label:'待收 → 钱包  +'+row.got};morning=promotion=null;
        }else{cue='celebrate';dispatchAt=at;}
      }else cue='wrong';
    }
    if(modal!=='routes'&&modal!=='guildSign'&&/^route[0-5]$/.test(fx?.id))fx=null;
    guard=now()+260;music.cue(cue);nextFrame();return true;
  }
  function pairPanel(g,a,p,here){
    const h=H-306,y=h+89;
    stationCards(g,h);
    rounded(0,h,W,H-h+24,16,grad(h,H-h,'#fff9e8','#f3dfb7'),'#b98241',1.5);
    const v=game.preview(s,captain,a.id),fee=p.site||a.manager>=0;
    const done=here&&fx?.placement?.site===a.id&&fx.placement.name===p.name?fx.placement:null;
    text(done?'已到店 · '+p.name:'选掌柜',18,h+28,19,green,190,'left');
    if(g.people.length>3){
      text('换一组 ›',329,h+28,16,green,104);target('swapTeam',275,h,106,54);
    }
    g.people.forEach((q,i)=>{
      if(Math.floor(i/3)!==Math.floor(captain/3))return;
      const x=75+i%3*120,on=i===captain;
      rounded(x-54,y-34,108,109,14,on?'#ffe0a2':'#fffae8',on?green:'#d8b176',on?2:1);
      ctx.save();if(!q.unlocked)ctx.globalAlpha=.52;
      chiefPortrait(i,x,y-3,58);ctx.restore();
      if(on)check(x+36,y-17,11);
      text(q.name,x,y+37,16,green,98);
      text(!q.unlocked?q.need:q.site?ownerName(q.site):'可派驻',x,y+59,14,ink,98);
      target('person'+i,x-54,y-34,108,109);
    });
    const destination=ownerName(a.id),live=here?g.rate:v.rate;
    const heading=!a.active?destination+'尚未开张':!p.unlocked?p.need:
      p.name+(here?' · 已在':' → ')+destination;
    const delta=here&&!done?'全镇 '+live+' / 分':(done?done.from:g.rate)+' → '+live+' / 分';
    text(heading,18,h+200,17,green,p.unlocked?187:350,'left');
    if(p.unlocked&&a.active)text(delta,371,h+200,19,rust,166,'right');
    button('moreStaff',14,H-75,131,60,'店务管理','beige',-1,17);
    const key=!a.active?'goStore':!p.unlocked?'':here?g.order?'cargo':'routes':'place';
    const title=!a.active?'去交第一单':here?g.order?'去做船单':g.completed?'查看商路':'看第一条商路':
      '派去'+destination+(fee?' · 调整':' · 免费');
    if(key)button(key,154,H-75,222,60,title,'gold',-1,19);
    else sign(265,H-45,219,54,'请先选已加入的掌柜',16);
  }
  function pactKey(){
    if(!pact)return '';
    const {event,cost,gain}=pact,after=game.step(s,event,s.guild.last);
    if(after===s||after.cash!==s.cash-cost||game.guild(after).rate!==game.guild(s).rate+gain)return '';
    return [event,guildSite,captain,s.cash,cost,gain,s.guild.completed,s.guild.posts.join(',')].join('/');
  }
  function guildPage(g){
    const a=memberAt(g),m=a.manager,person=g.people[captain],here=person.site===a.id;
    const shop=game.business(s,a.id),extra=Math.max(0,H-675);
    const h=H-425-Math.round(extra*.16),u=(H-h-425)/4;
    const n=g.sites.length,back=()=>button('resume',11,9,90,50,'回街上','beige',-1,16);
    const pair=pairView(g),dragging=!pair&&modal==='guild'&&pressed?.drag&&/^person[0-5]$/.test(pressed.id);
    if(pair&&!staffDetails)return pairPanel(g,a,person,here);
    if(pair)stationCards(g,h);
    else{
    shopFloor(a.id,0,65,W,h-60,g);
    rounded(0,0,W,94,0,grad(0,94,'#0d362efc','#0b2c2000'));
    rounded(0,h-77,W,80,0,grad(h-77,80,'#25150000','#331500c9'));
    rounded(0,0,W,67,0,'#113f36');
    back();
    type(shop.name+' · '+shop.level+'级',187,31,20,paper,700,'kai','center',144);
    rounded(270,16,109,34,15,'#08291fee','#edcf90',1);
    token(287,32,11);text(s.cash,336,33,18,paper,70);
    const mid=Math.min(144,(h+66)/2);
    if(n>1){
      for(const dir of [-1,1]){
        const x=dir<0?29:361;
        shade(3,2,()=>circle(x,mid,20,'#163d32e8','#ffdd88',1.5));
        line([[x-4*dir,mid-8],[x+4*dir,mid],[x-4*dir,mid+8]],paper,3);
        target(dir<0?'guildPrev':'guildNext',x-27,mid-29,54,58);
      }
    }
    if(m>=0&&stamp-dispatchAt<930&&!quiet)spill(178,132,stamp-dispatchAt);
    const y=h-20;
    shade(4,2,()=>rounded(14,y-18,177,35,17,'#113c30ed','#ffd989',1.5));
    token(35,y,11);
    text(a.active?'本店 '+empireRate(a.rate):'交首单开张',113,y,16,paper,130);
    sign(309,y,134,35,shop.action?'扩建 '+shop.cost+' ›':'进店开工 ›',16,rust);
    target('toExpansion',237,h-54,144,54);
    if(g.order&&!dragging){
      const o=g.order;
      rounded(211,69,173,36,15,'#98361a','#ffe799',1.6);
      workArt(o.job,232,88,40);
      text('船单 '+o.name+' +'+o.bonus,316,87,14,paper,120);
      target('cargo',208,66,180,54);
    }
    }
    if(dragging){
      const d=g.people[+pressed.id.slice(-1)];
      if(a.active&&d.unlocked&&d.site!==a.id){
        hits=[];
        rounded(5,70,W-10,h-75,19,'#ffdb673d',gold,3);
        sign(195,113,225,41,'放到'+shop.name+' · '+empireRate(game.preview(s,+pressed.id.slice(-1),a.id).gain),17);
        target('guildDrop',0,67,W,h-67);
      }
    }
    rounded(0,h,W,H-h+30,17,grad(h,H-h,'#fffae9','#f3dfb5'),'#b88043',1.4);
    const cashY=h+34;
    gearLink(a.id,12,cashY,175);
    const cashLabel=g.amount?'收账 '+g.amount:'正在攒钱';
    rounded(200,cashY-20,172,42,19,g.amount?'#aa3518':'#245445','#c99a54',1.3);
    token(223,cashY,12);
    text(cashLabel,299,cashY,18,paper,119);
    rounded(250,cashY+12,101,3,1,'#193a2e88');
    if(g.cap&&g.amount)rounded(250,cashY+12,101*g.amount/g.cap,3,1,gold);
    target('collect',192,h+6,190,56);
    line([[17,h+68],[373,h+68]],'#bb87417d',1.2);
    const cy=h+113+u;
    g.people.forEach((p,i)=>{
      if(Math.floor(i/3)!==Math.floor(captain/3))return;
      const x=75+i%3*120,on=i===captain,match=p.match.includes(a.id);
      if(on)rounded(x-54,cy-38,108,122,17,'#fae8bf','#b45124',2.2);
      ctx.save();
      if(!p.unlocked)ctx.globalAlpha=.57;
      chiefPortrait(i,x,cy,61);
      ctx.restore();
      if(m===i)check(x+24,cy+15,10);
      else if(match&&p.unlocked){
        star(x+23,cy-18,13,'#ad4826');star(x+23,cy-18,9,'#ffed85');
      }
      text(p.name+(p.unlocked?' '+p.level+'级':''),x,cy+47,16,on?rust:green,105);
      const sub=!p.unlocked?p.need:p.site?ownerName(p.site):match?'拿手好店':'等你派驻';
      text(sub,x,cy+68,14,match&&p.unlocked?rust:'#694522',103);
      target('person'+i,x-57,cy-40,114,126);
    });
    const v=game.preview(s,captain,here?'':a.id);
    const names=person.match.map(ownerName).join('、');
    const result=s.continuous&&fx?.placement&&fx.placement.site===a.id&&here?fx.placement:null;
    const info=result?result.name+'已到'+shop.name+' · 全镇 '+result.from+' → '+result.rate+' / 分':
      person.unlocked?'擅长'+names:person.need+'后加入';
    const y2=cy+112+u;
    if(g.people.length===6){
      text(info,16,y2,14,'#694822',214,'left');
      rounded(240,y2-19,134,37,15,'#fce8b8','#ad7641',1);
      text(captain>=3?'街坊掌柜  ›':'新掌柜  ›',307,y2,16,green,123);
      target('swapTeam',235,y2-27,144,54);
    }else text(info,195,y2,15,'#694822',357);
    let move='place',label=here?'撤回  '+empireRate(v.gain):'派'+person.name+'看店  '+empireRate(v.gain);
    if(!a.active){move='goStore';label='去交第一单';}
    else if(!person.unlocked){move='';label=person.need;}
    else if(here)label='撤回'+person.name+'  '+empireRate(v.gain);
    if(s.continuous&&move==='place'&&!here)label='派去'+shop.name+(person.site||m>=0?' · 改派':' · 免费');
    if(move)button(move,16,y2+(g.people.length===6?27:18),209,50,label,here?'beige':'gold',-1,17);
    else sign(120,y2+43,202,43,label,16,'#795c3c');
    const train=person.unlocked&&person.cost>0;
    if(train)button('train',234,y2+(g.people.length===6?27:18),140,50,'进修 '+person.cost,'jade',-1,16);
    else if(captain>=3&&!person.unlocked)button('meetNew',234,y2+27,140,50,'去招募','jade',-1,17);
    else sign(304,y2+43,131,44,person.unlocked?'已满级':'未加入',16,'#825c37');
    const yy=H-91;
    const hiring=!shop.staff;
    const action=hiring?s.continuous===true&&!shop.hireName?'先教一单':'雇店员':a.cost?'添帮工 '+a.cost:'帮工已满';
    if(hiring||a.cost)button(hiring?'goStore':'helper',16,yy-24,165,50,action,'beige',hiring?8:-1,17);
    else sign(99,yy,160,42,action,16);
    const ready=s.continuous&&!g.completed&&g.people.some(v=>v.unlocked&&v.site);
    button('routes',190,yy-24,184,50,ready?'看第一条商路 ›':g.completed===g.routes.length?'全线通航':'跑商  '+g.completed+'/'+g.routes.length+'  ›',pair&&!ready?'jade':'gold',-1,18);
    const detail=(!a.active?'先在自家店交货，回来就有进账':!person.unlocked?'换一位掌柜试试':
      here&&!g.completed?'派驻完成！带掌柜去开第一条商路':m<0?'把掌柜拖进店，拿手的生意赚得多':
      '当班店员 '+(hiring?'0':'1')+'  ·  帮工 '+a.helpers+'/2  ·  商路 +'+g.bonus+'%');
    if(a.id==='bun'&&game.gift(s).canHang&&!dragging)giftPlate(195,H-34,game.gift(s));
    else if(pair){
      const change=result&&result.rate-result.from;
      const tip=result?'本次派驻 · 全镇每分钟 '+(change>0?'多赚 '+change:change<0?'少赚 '+(-change):'收入不变'):
        '店员照常当班，掌柜能帮店里多赚钱';
      text(tip,195,H-34,16,result?rust:green,351);
    }else text(detail,195,H-36,15,green,350);
    if(dragging){
      shadow(pressed.x,pressed.y+29,83);
      chiefPortrait(+pressed.id.slice(-1),pressed.x,pressed.y,81);
    }
    if(fx?.id==='collect'&&age()<1250){
      const t=age();
      for(let i=0;i<6;i++){
        const f=clamp((t-55*i)/760);
        if(f>0&&f<1)token(278+80*Math.sin(f*Math.PI)*(i/4-.75),cashY-(cashY-32)*ease(f),11);
      }
      sign(192,h-73,146,33,'收账 +'+fx.row.got,16,rust);
    }
  }
  function guildConfirm(g){
    const y=sheetTop(388,305,59);
    parchment(y,388);
    const {event,title,sub,cost,gain}=pact;
    sign(195,y+17,240,45,title,21);
    if(event.startsWith('helper'))tool(9,195,y+100,91);
    else chiefPortrait(captain,195,y+97,77);
    text(sub,195,y+172,17,green,308);
    const port=s.continuous&&event.startsWith('route');
    const reserve=port?game.business(s,g.people[captain].site).reserve:20;
    const affordable=!!pact.key&&pact.key===pactKey()&&(!cost||s.cash>=cost+reserve);
    text('全镇每分钟',195,y+206,15,'#855132');
    type(g.rate+'   →   '+(g.rate+gain),195,y+237,26,gain<0?rust:green,700,'num','center',296);
    const order=event.startsWith('route')?g.routes[g.completed]:null;
    if(order)text((port?'船单一次加价 +':'到港接船单  ·  额外 +')+order.shipBonus,195,y+142,15,rust,249);
    const info=cost?affordable?'付完还剩 '+(s.cash-cost)+' · 至少留 '+reserve+' 周转':'留 '+reserve+' 周转，还差 '+(cost+reserve-s.cash):'免费调整 · 随时能换回来';
    text(info,195,y+273,17,affordable?green:rust,309);
    if(affordable){
      button('guildCancel',38,y+305,120,55,'再想想','beige',-1,17);
      button('guildSeal',168,y+305,184,55,cost?'确认  −'+cost:'确认调整','gold',-1,19);
    }else button('guildCancel',60,y+305,270,51,'再攒一点','jade',-1,18);
  }
