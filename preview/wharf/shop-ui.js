  // HJ-GEAR-81. All amounts below come from a quote for the current shop.
  let rackStore='',rackSide=0,rackFrom='',rackNotice='',rackTime=-Infinity;
  function resetEquipment(){
    rackStore=rackFrom=rackNotice='';rackSide=0;rackTime=-Infinity;
  }
  const gearCells=[
    [10,3,250,274],[277,3,272,275],[581,5,221,273],[839,3,277,275],
    [4,280,268,276],[284,283,266,276],[553,283,269,274],[849,280,249,276],
    [24,560,247,274],[313,561,214,274],[567,560,256,274],[834,562,287,272],
    [1,841,282,260],[285,839,266,263],[582,837,244,273],[850,840,261,265],
    [1,1116,276,285],[287,1103,259,292],[554,1115,271,283],[865,1108,246,286]
  ];
  function gearArt(id,side,x,y,d){
    const box=gearCells[2*game.businessSites.indexOf(id)+side];
    cut('gear',...box,x,y,d);
  }
  function gearLink(id,x,y,w){
    const fit=game.fitout(s,id),side=fit.items[1].level&&!fit.hand?1:0;
    const ready=fit.items.some(i=>i.canPay);
    const hot=ready&&!fit.used;
    shade(3,2,()=>rounded(x+3,y-21,w-6,42,17,hot?'#a6361a':'#174638','#ffd787',1.5));
    gearArt(id,side,x+28,y,44);
    text('改造设备',x+w*.57,y,17,paper,w-74);
    text('›',x+w-17,y,22,gold,12);
    if(ready)star(x+w-12,y-17,8+1.4*waver(270));
    target('equipment',x,y-27,w,54);
  }
  function installedGear(fit,i,rack){
    const item=fit.items[i],level=item.level,selected=rack&&rackSide===i;
    const x=i?329:61,y=180,just=fx?.id==='equip:'+fit.site+':'+i+':'+level;
    const phase=just?clamp(age()/970):1;
    const pop=Math.sin(phase*Math.PI),d=(level?88+level*6:90)+pop*15;
    oval(x,y+39,50,13,'#39170079');
    if(selected||pop)glow(x,y,76+3*waver(240),'#ffde64e6');
    if(level>1){
      oval(x,y+37,50,12,'#773414','#fbc654',2);
      oval(x,y+33,50,11,green,'#ffe284',2.3);
    }
    ctx.save();
    if(!level)ctx.globalAlpha=selected?.91:.66;
    gearArt(fit.site,i,x,y-7*pop-(level>1?5:0),d);
    ctx.restore();
    if(!quiet&&level){
      if(!i&&['tea','bun','noodle'].includes(fit.site)){
        for(let j=0;j<4;j++){
          const p=(stamp/1600+j*.25)%1;
          ctx.save();ctx.globalAlpha=.45*Math.sin(p*Math.PI);
          circle(x-6+9*Math.cos(p*6+j),y-30-44*p,5+10*p,paper);ctx.restore();
        }
      }
      if(i){
        const p=(stamp/2100)%1;
        ctx.save();ctx.globalAlpha=Math.sin(p*Math.PI);
        token(x+17,y-30-40*p,11);ctx.restore();
      }
      if(level===3||pop)for(let j=0;j<4;j++){
        star(x+42*Math.cos(j*1.7),y+39*Math.sin(j*1.7),6+4*Math.sin(j+stamp/185));
      }
    }
    if(rack){
      const cy=y+46;
      rounded(x-47,cy-15,94,30,14,selected?'#ac3316':'#123c32',selected?'#ffe37d':paper,selected?2.5:1.1);
      text(level?level+'级 · '+(i?'揽客':'手艺'):(selected?'预览':'试摆')+' '+(i?'揽客':'手艺'),x,cy,15,paper,85);
      if(selected){
        const v=y-59+3*waver(200);
        poly([[x-10,v-10],[x+10,v-10],[x,v]],'#ffe777','#864214',1.3);
      }
    }else for(let j=0;j<level;j++)star(x+(j-(level-1)/2)*16,y+44,8,'#ffde62');
    if(pop)spill(x,y,age());
  }
  function specialQuote(view,item){
    const job=game.business(s,view.site).jobs.find(j=>j.id===view.featured);
    const extra=item.hand+item.extra-view.hand-view.extra;
    return job.name+' '+job.earn+(extra?' → '+(job.earn+extra):'');
  }
  function equipmentAction(id){
    const station=/^rack[01]$/.test(id);
    if(modal!=='equipment'){
      if(id!=='equipment'&&!station)return false;
      if(modal==='guild')rackStore=guildSite;
      else if(!modal&&s.stage==='crafts'&&shopNow().owned)rackStore=shopNow().id;
      else return false;
      const fit=game.fitout(s,rackStore);
      rackFrom=modal;rackSide=station?+id.slice(-1):fit.items[1].level&&!fit.hand?1:0;
      rackTime=-Infinity;modal='equipment';
    }else{
      const view=game.fitout(s,rackStore),item=view.items[rackSide];
      const note=t=>{rackNotice=t;rackTime=now();};
      rackTime=-Infinity;
      let cue='tap';
      if(station||/^gearPick[01]$/.test(id))rackSide=+id.slice(-1);
      else if(id==='gearExit')modal=rackFrom;
      else if(id==='gearWork'||id==='gearExpand'){
        modal='';
        if(s.stage==='map'){manual=false;frameSite(rackStore,true);act(rackStore);}
        if(id==='gearExpand'&&s.stage==='crafts'&&shopNow().action){
          contractId=shopNow().action;modal='contract';
        }
      }else if(id==='gearPay'&&item.canPay&&chamberStep(item.action)){
        cue='celebrate';
        const next=game.fitout(s,rackStore);
        const gain=specialQuote(next,next);
        note(item.name+' '+(item.level+1)+'级 · '+(rackSide?'每分 '+view.rate+' → '+next.rate:gain+' 币'));
      }else if(/^special[0-3]$/.test(id)){
        const job=view.choices[+id.slice(-1)];
        if(!view.hand)note('装好'+item.name+'，就能选主打');
        else if(view.featured===job.id)note('本店主打 · '+job.name);
        else if(!job.learned)note('先亲手做一次「'+job.name+'」');
        else if(chamberStep('feature:'+rackStore+':'+job.id)){
          note('新主打 · '+job.name+'  额外 +'+view.extra);cue='fix';
        }
      }else return false;
      guard=now()+280;music.cue(cue);nextFrame();return true;
    }
    guard=now()+260;music.cue('tap');nextFrame();return true;
  }
  function equipmentPage(){
    hits=[];
    const id=rackStore,shop=game.business(s,id),q=game.fitout(s,id),g=game.guild(s,Date.now());
    const side=rackSide,item=q.items[side],full=!item.cost,expansion=item.reason.startsWith('先扩');
    const roomy=Math.max(0,H-675)*.38,top=Math.round(H-351-roomy);
    shopFloor(id,0,63,W,top-59,g,true);
    rounded(0,0,W,65,0,'#123f35');
    line([[0,64],[W,64]],'#ffda89',2);
    button('gearExit',11,6,84,50,'返回','beige',-1,17);
    type(shop.name+' · '+shop.level+'楼',181,32,21,paper,700,'kai','center',159);
    rounded(267,15,111,34,15,'#08291fee','#edcf90',1);
    token(285,32,11);text(s.cash,332,32,18,paper,72);
    const notice=stamp-rackTime<2080;
    rounded(0,top-59,W,64,0,grad(top-59,62,'#25150000','#271506d9'));
    const cap=!q.active?'交首单后开放':q.slots===1?'一楼选一台 · 二楼可兼装':'已安装  '+q.used+' / '+q.slots+' 台';
    if(notice)sign(195,top-23,292,36,rackNotice,17,rust);
    else sign(195,top-22,200,33,cap,15);
    rounded(-1,top,W+2,H-top+25,16,grad(top,H-top,'#fff9e6','#f3deb8'),'#b67940',1.8);
    const ch=99+Math.round(roomy*.3),a=top+12;
    for(let j=0;j<2;j++){
      const unit=q.items[j],x=12+186*j,on=side===j,y=a+ch*.46;
      rounded(x,a,180,ch,14,on?'#164c40':'#f3e3c0',on?'#a77326':'#c9a16b',1.4);
      if(on)rounded(x+4,a+4,172,ch-8,11,null,'#ffe188',1.25);
      oval(x+42,y+21,28,8,on?'#0c2f29':'#9d6a394d');
      gearArt(id,j,x+42,y-4,68+roomy*.08);
      text(unit.name,x+122,y-17,18,on?paper:green,92);
      text(unit.level?'已装 '+unit.level+' 级':'未安装',x+122,y+7,14,on?gold:'#755030',84);
      const value=j?q.rate:q.hand;
      const from=j?'本店每分 '+value:'每单加成 +'+value;
      const to=j?unit.rate:'+'+unit.hand;
      const comparison=!q.active?(j?'自动揽客':'手工增收'):from+(unit.cost?' → '+to:' · 满级');
      text(comparison,x+90,a+ch-17,16,on?'#ffebaf':rust,158);
      target('gearPick'+j,x,a,180,ch);
    }
    const start=a+ch+5,end=H-117,mid=(start+end)/2;
    if(!side){
      const label=(q.hand?'点图换主打':'含主打奖励 +'+item.extra)+'  ·  '+specialQuote(q,item);
      text(label,195,start+14,16,green,348);
      const width=352/shop.jobs.length;
      shop.jobs.forEach((job,k)=>{
        const x=19+width*(k+.5),y=mid+10,d=Math.min(76,end-start-61);
        const chosen=q.featured===job.id;
        if(chosen){
          glow(x,y,d*.8,'#f4b035a6');oval(x,y+d*.27,d*.58,9,'#dca653');
        }
        workArt(job.id,x,y,d);
        if(chosen)check(x+23,y-d*.32,10);
        const label=chosen?'主打':!job.learned&&q.hand?'待学':job.name;
        text(label,x,end-10,14,chosen?rust:green,width-7);
        target('special'+k,x-width/2,start+28,width,end-start-24);
      });
    }else{
      const old=q.rate,after=item.rate;
      text(q.active?'本店自动收入 · 每分钟':'先完成首单，再看自动收入',195,start+16,16,green,320);
      const v=mid+4;
      const total=full?1:old/Math.max(after,1);
      for(let j=0;j<2;j++){
        const y=v+(j?19:-19);
        text(j?(full?'满级':item.level?'升级后':'安装后'):'现在',52,y,16,green,64);
        rounded(91,y-8,188,16,8,'#dbbd89');
        const b=q.active?188*(j?1:total):0;
        if(b)rounded(91,y-8,b,16,8,j?'#d05725':'#227060');
        token(301,y,10);text(j?after:old,340,y,19,j?rust:green,52);
      }
      text('全镇每分 '+g.rate+(full?'':' → '+(g.rate+after-old)),195,end-10,15,green,321);
    }
    line([[19,H-110],[371,H-110]],'#b484498f',1.3);
    const tip=!q.active?'先亲手交一单，开张再添设备':full?'已升满，去店里看看吧':
      expansion?item.reason+' · '+item.name+' 需 '+item.cost+' 币':
      item.canPay?'付后剩 '+(s.cash-item.cost)+' 币  ·  留 20 周转':'需 '+item.cost+' 币 · 留 20 周转，'+item.reason;
    text(tip,195,H-91,16,green,352);
    const action=item.canPay?'gearPay':expansion?'gearExpand':'gearWork';
    const buy=item.level?'升到'+(item.level+1)+'级':'安装'+item.name;
    const hint=item.canPay?buy+'   −'+item.cost:expansion?'看扩建  ›':full?'开工赚钱  ›':q.active?'再接一单  ›':'去开张  ›';
    if(action==='gearWork'){
      button(action,36,H-71,318,50,hint,'jade',-1,19);
    }else{
      button('gearWork',14,H-71,106,50,'去开工','beige',-1,17);
      button(action,129,H-71,247,50,hint,'gold',-1,19);
    }
  }
