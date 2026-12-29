  // The breakfast counter is a camera shared by the crafts and paid-map
  // stages. No order, gift or hire is granted by the camera or its animation.
  function bunAtDesk(){
    return s.continuous&&(s.stage==='crafts'&&s.business.site==='bun'||
      s.stage==='map'&&(service?.w?.site==='bun'||service?.bakery));
  }
  let bunTrial,arrivalGift;
  function bunPreview(){
    if(bunTrial?.state===s)return bunTrial;
    const map=s.stage==='map'?s:game.step(s,'back',s.guild.last);
    const gift=game.gift(map),job=map.business.last.bun;
    const dish=a=>game.business(a,'bun').jobs.find(j=>j.id===job);
    const after=gift.canHang?game.step(map,'hangGift',map.guild.last):map;
    const before=dish(map);
    const change=!gift.canHang?'':gift.hand?
      before.name+' '+before.earn+' → '+dish(after).earn:'每分 '+bunRate(map)+' → '+bunRate(after);
    return bunTrial={state:s,gift,job,change};
  }
  function bunIntent(id){
    const a=game.business(s,'bun'),g=game.guild(s,Date.now()),v=bunPreview();
    return [id,v.gift.source,v.gift.active,v.job,a.hireCost,a.staff,s.cash,
      id==='bunCollect'?g.amount:'',modal].join('/');
  }
  function hangAtCounter(point){
    const v=bunPreview();
    if(!v.gift.canHang)return;
    modal='';
    // Installation is only legal on the map. A player returning from the
    // street closes their crafts visit once, just as for the street hook.
    if(s.stage==='crafts')act('back');
    if(s.stage!=='map'||!game.gift(s).canHang||!chamberStep('hangGift'))return;
    service={bakery:true};arrivalGift={from:point,change:v.change,job:v.job};
    music.cue('celebrate');guard=now()+550;nextFrame();
  }
  function bunAction(id){
    if(!bunAtDesk())return false;
    const closing=modal==='bunQuote'||modal==='bunTools';
    if(modal==='bunQuote'){
      if(id==='serveGift'){hangAtCounter();return true;}
      if(id!=='bunLater')return true;
      modal='';
    }else if(modal==='bunTools'){
      modal='';
      if(id!=='resume'){
        if(s.stage==='map'){service=null;act('bun');}
        if(s.stage==='crafts')act(id);
        return true;
      }
    }else if(modal)return false;
    else if(id==='bunTools')modal=id;
    else if(id==='bunGift'||id==='bunHook'){
      if(!bunPreview().gift.canHang)return true;
      modal='bunQuote';
    }else if(id==='serveGift')return true;
    else if(id==='bunCollect'){
      if(!game.guild(s,Date.now()).amount)return true;
      if(s.stage==='crafts')act('back');
      service={bakery:true};
      guildAction('collect');return true;
    }else if(s.stage==='map'&&game.business(s,'bun').jobs.some(j=>j.id===id)){
      service=null;act('bun');
      if(s.stage==='crafts')act(id);
      return true;
    }else return false;
    guard=now()+(closing?540:220);music.cue('tap');nextFrame();return true;
  }
  function bunSheet(){
    const a=game.business(s,'bun');
    if(modal==='bunQuote'){
      const v=bunPreview(),y=(H-308)/2;
      parchment(y,308);
      sign(195,y+20,202,46,'开店礼 · '+v.gift.name,20);
      giftIcon(v.gift.source,195,y+105,108);
      text(v.change,195,y+178,23,green,309);
      text(giftText(v.gift.source)+' · 从现在起',195,y+207,15,ink,302);
      button('bunLater',36,y+230,119,59,'稍后再挂','beige',-1,17);
      button('serveGift',165,y+230,189,59,'免费挂上','gold',-1,19);
      return;
    }
    const y=(H-420)/2;
    parchment(y,420);
    sign(195,y+18,219,46,'早餐店 · 店务',20);
    text(a.level+' 级   ·   本店每分 '+bunRate(s),195,y+73,18,green);
    const cells=[['manageShop','管店与掌柜'],['equipment','改造设备'],
      ['growView','看扩建'],[a.action,a.action?'扩建 '+a.cost:'已满级'],
      [a.staff?'roster':a.hire,a.staff?'安排当班':'雇阿福 '+a.hireCost]];
    cells.forEach(([id,name],i)=>{
      const x=i===4?41:41+i%2*158,v=y+101+Math.floor(i/2)*76;
      if(id)button(id,x,v,i===4?308:150,59,name,'jade',-1,17);
      else text(name,x+75,v+28,17,ink);
    });
    text(a.staff?'阿福当班 · '+a.staffName:a.hireName?'雇人后至少留 '+a.reserve+' 周转':'亲手交一单后可雇店员',195,y+332,16,ink,305);
    button('resume',80,y+347,230,59,'回木案','beige',-1,17);
  }
  // One projection for the countertop, all four picking areas and the hook.
  function bunLayout(){
    const edge=Math.round(H*.515),base=edge-62,h=H-edge;
    const top=edge+h*.225,low=edge+h*.696;
    const jobs=[
      [107,top,Math.min(177,h*.455),6,edge,205,h*.515],
      [299,top+3,Math.min(130,h*.378),213,edge,171,h*.515],
      [292,low,Math.min(124,h*.33),204,edge+h*.52,180,h*.47],
      [104,low,Math.min(137,h*.364),6,edge+h*.52,196,h*.47]
    ];
    return {edge,base,h,jobs,hx:325,hy:Math.round(H*.245),gx:161,gy:edge-42};
  }
  function bunStrip(x,y,w,h,fill){
    rounded(x,y,w,h,4,grad(y,h,fill,'#64311f'),'#532917',1.6);
    line([[x+2,y+2],[x+w-2,y+2]],'#ffcf80',1.6);
    line([[x+5,y+h*.48],[x+w*.64,y+h*.48]],'#ffe0a14a',1);
  }
  // The veranda looks down the river lane. Crop out the cat and the
  // foreground in the source; the till, counter, shutters and light move separately.
  function bunVeranda(l,open){
    const {base,hx,hy}=l,a=sprites.lane;
    ctx.drawImage(a,0,0,a.width*.794,a.height*.463,-3,39,330,base-33);
    rounded(0,40,325,base-35,0,grad(50,base-53,'#e5bd7915','#ffefa756'));
    const wall=sprites.interior;
    ctx.drawImage(wall,wall.width*.76,wall.height*.092,wall.width*.24,wall.height*.35,273,42,122,base-39);
    rounded(271,48,121,base-45,0,'#56251264');
    for(let x=275;x<390;x+=18){
      rounded(x,60,16,base-58,1,grad(70,base,'#a15e38','#613122'),'#502412',1);
      line([[x+2,68],[x+2,base]],'#ffc36b55',1.5);
    }
    const lift=!open?0:fx?.id==='buyBun'?ease(clamp(age()/575)):1;
    if(lift<1){
      const sill=(base-65)*(1-lift)+65;
      for(let n=0;n<14;n++)bunStrip(n*20,63,20,sill-59,'#bb7750');
      bunStrip(0,sill-62,277,19,'#bd7236');
      for(let x=24;x<272;x+=40)circle(x,sill-53,2.2,gold,'#643416',1);
      for(const x of [112,164]){
        rounded(x-10,sill-136,20,35,5,'#6c432a','#eda95d',1);
        circle(x,sill-116,8,'#8b4723','#fdd681',2.8);
      }
    }
    for(const x of [1,258,378]){
      rounded(x,49,13,base-39,3,'#633923','#432115',1.8);
      line([[x+3,55],[x+3,base]],'#edac65',2);
      for(const y of [104,base-21])rounded(x-1,y,15,8,2,green,'#cc924e',1);
    }
    // The roof has the same red and white valance as the street sprite.
    bunStrip(0,52,390,20,'#cb7440');
    for(let i=-1;i<13;i++){
      const x=i*32,y=85+1.5*waver(560+i*8);
      const fill=i%2?grad(60,40,'#fff7ce','#e7b876'):grad(60,40,'#ea6639','#992817');
      rounded(x,y-6,32,30,12,'#44160c55');
      rounded(x,y-17,32,34,12,fill,'#753617',1);
      rounded(x,59,32,y-56,0,fill);
      line([[x+2,59],[x+2,y+3]],'#fff6c675',1.4);
      circle(x+16,y+9,1.7,'#ffefc9');
    }
    bunStrip(0,55,W,7,'#db9c52');
    if(open){
      ctx.save();ctx.globalAlpha=.21;
      poly([[36,100],[92,100],[226,base],[94,base]],'#fffbd0');
      poly([[105,100],[116,100],[269,base],[243,base]],'#fffbd0');
      ctx.restore();
      for(let i=0;i<5&&!quiet;i++)star(40+i*38,113+((stamp/63+i*42)%(base-134)),1.9+1.3*waver(600+i*3));
    }
    bunStrip(274,hy+52,105,11,'#cc7936');
    bunStrip(274,hy+62,105,5,'#994020');
    // A real hook and picture wire, not a button painted over the wall.
    if(open){
      const {gift}=bunPreview(),y=hy-42;
      if(gift.canHang||gift.active){
        if(gift.canHang){
          const held=pressed?.id==='bunGift';
          glow(hx,hy,held?77:52,held?'#fff3a9':'#ffbc4d72');
          rounded(hx-43,hy-27,86,66,6,'#451c1855',held?'#fff7a3':'#ffda917e',held?3:1.5);
          if(held){ctx.save();ctx.globalAlpha=.45;giftIcon(gift.source,hx,hy+7,77);ctx.restore();}
        }
        circle(hx,y,6,'#7a3816',gold,1.4);
        line([[hx,y],[hx+1,y+8],[hx+6,y+8],[hx+6,y+4]],'#ffde81',3);
        if(gift.active){
          const p=fx?.id==='hangGift'&&arrivalGift&&!quiet?ease(clamp(age()/530)):1;
          const [ax,ay]=arrivalGift?.from||[l.gx,l.gy];
          const u=ax+(hx-ax)*p,v=ay+(hy+7-ay)*p-44*Math.sin(p*Math.PI);
          if(p>.9)line([[hx-30,hy-17],[hx,y+6],[hx+30,hy-17]],'#edc577',2);
          shade(6,4,()=>giftIcon(gift.source,u,v,91+20*Math.sin(Math.PI*p)));
          if(p<1)star(u+33,v-25,10);
        }
      }else{
        workBeans(hx,hy+30);
        for(const x of [hx-23,hx+18])workArt('makeSoy',x,hy+32,42);
      }
    }
  }
  function bunDeskWood(l,work){
    const {edge,base}=l,a=sprites.lane;
    // Waxed board, bevels, brass nails and a fabric liner share a single vanishing line.
    ctx.drawImage(a,0,a.height*.51,a.width,a.height*.46,0,base,W,H-base);
    line([[0,base],[390,base]],'#673316',5);
    line([[0,base+2],[390,base+2]],'#ffe597',2.4);
    rounded(0,base+3,W,edge-base-4,0,grad(base,edge-base,'#e996472a','#57261061'));
    bunStrip(-2,edge-9,W+4,13,'#9e4e26');
    for(let i=0;i<8;i++)circle(i*54+7,edge-2,2,'#ebc978','#632719',1);
    if(!work){
      const h=H-edge;
      // Narrow hexagonal cloth border leaves the wood grain visible.
      poly([[110,edge+3],[369,edge+3],[400,edge+h*.74],[400,H],[152,H]],'#235b5047');
      for(let i=0;i<6;i++)line([[-30+100*i,edge+7],[-65+i*115,H]],'#7235165e',1.5);
    }
    rounded(0,edge+4,W,H-edge,0,grad(edge,H-edge,'#5d22082f','#42180561'));
  }
  function bunSteam(x,y,scale){
    if(quiet)return;
    for(let i=0;i<3;i++){
      const t=(stamp/2240+i*.37)%1;
      ctx.save();ctx.translate(x+(i-1)*26*scale,y-26*t*scale);
      ctx.scale(scale,scale);ctx.globalAlpha=.8*Math.sin(Math.PI*t);
      const z=7*Math.cos(t*6+i*1.8);
      ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(19,-22,-16,-25,z,-46);paint(null,'#fff8d4b0',4);
      ctx.restore();
    }
  }
  function bunPlate(l,j,i,mark){
    const [x,y,d,bx,by,bw,bh]=l.jobs[i],held=pressed?.id===j.id;
    const big=!i,k=held?.955:1,w=big?d*.557:d*.57;
    const v=y+(held?5:0),label=l.edge+l.h*(i<2?.427:.895);
    if(mark){
      glow(x,v,d*.85,'#fff5a690');
      oval(x,v+d*.16,w+3,d*.302,null,'#ffd65c',2.5);
    }
    oval(x+7,v+d*.31,w,d*.178,'#42170c64');
    oval(x,v+d*.217,w,d*.242,'#7b351a','#502019',1.5);
    oval(x,v+d*.178,w,d*.244,'#b96531','#ffce70',1.8);
    oval(x,v+d*.177,w*.93,d*.205,big?'#65280f':'#154a3c','#fcba66',1.3);
    if(big){
      // Extra tier under the open bamboo basket.
      rounded(x-w*.78,v-d*.018,w*1.56,d*.30,10,grad(v,d*.3,'#f3b960','#a85425'),'#652611',2);
      oval(x,v+d*.26,w*.78,d*.13,'#cf7d3b','#672819',2);
      for(let n=-3;n<=3;n++){
        const tx=x+n*w*.208;
        line([[tx,v+.09*d],[tx,v+.35*d-.003*d*n*n]],'#a25828',2);
      }
      bunSteam(x,v-.23*d,d/144);
    }
    workArt(j.id,x,v-3,d*k);
    if(mark){
      for(let n=0;n<3;n++)star(x+(n-1)*w*.79,v-d*(n===1?.38:.29),5+waver(225+n*50)*2);
    }
    const gift=arrivalGift&&fx?.id==='hangGift'&&arrivalGift.job===j.id&&game.gift(s).hand;
    const flip=gift&&!quiet?Math.sin(clamp((age()-340)/470)*Math.PI):0;
    const name=['包子','油条','豆浆','煎蛋'][i];
    trans(x,label+(held?3:0),0,()=>{
      ctx.scale(1,1-flip*.8);
      const active=mark||held;
      shade(4,3,()=>rounded(-63,-19,126,38,10,active?rust:'#fff0c8','#653416',1.6));
      rounded(-60,-16,120,32,8,null,active?gold:'#c78a46',1);
      text(name,-33,0,17,active?paper:ink,42);
      token(-1,0,10);
      type(j.earn,30,0,20,active?paper:green,800,'num','center',45);
    });
    if(mark&&s.guild.orders[0]?.job===j.id){
      sign(x,v-d*.33,94,29,'船单 +'+s.guild.orders[0].bonus,15,rust);
    }else if(gift&&stamp-fx.time<3300){
      sign(x,v-d*.34,135,29,'含招牌照 +'+gift,15);
    }
    target(j.id,bx,by,bw,bh);
  }
  function bunTill(l,g,live,rate){
    const x=329,y=l.edge-39;
    oval(x,y+21,56,11,'#451b0f70');
    poly([[x-50,y-12],[x-42,y-27],[x+43,y-27],[x+50,y-12]],'#e1a052','#411d0b',2);
    rounded(x-50,y-16,100,43,6,grad(y-18,43,'#93502a','#562719'),'#411d0b',1.5);
    rounded(x-44,y-23,88,6,3,'#3b1b0c');
    for(const m of [-1,1])rounded(x+m*45-3,y-15,6,40,2,'#efb24e','#773415',1);
    if(g.amount){
      for(let i=0;i<Math.min(5,g.amount);i++)token(x+7*(i-2),y-21-i*2,9);
    }
    rounded(x-40,y-12,80,34,6,'#103d34','#ffcf77',1.2);
    text((g.amount?'收账 ':'待收 ')+g.amount,x,y+5,15,paper,76);
    if(live&&rate){
      const bump=fx?.id==='hireBun'&&age()<3650||fx?.id==='hangGift'&&game.gift(s).rate&&age()<2550;
      if(bump)glow(x,y-56,56);
      sign(x,y-55,108,31,'+'+rate+' / 分',17,bump?rust:green);
      if(g.amount)target('bunCollect',274,y-32,111,62);
    }
  }
  function bunOrderTag(x,y,j){
    rounded(x-52,y-24,104,48,16,paper,'#784527',1.7);
    poly([[x-7,y+21],[x+6,y+21],[x,y+33]],paper);
    workArt(j.id,x-25,y,43);
    text('+'+j.earn,x+20,y,17,rust,49);
  }
  function bunGuest(l,index,job,leave,paid=false){
    const size=clamp(l.base*.415,107,135),x=231+125*leave;
    if(leave>=1)return;
    const foot=l.base+size*.24;
    // Customers pass behind the door jamb, never through the hanging gift or till.
    ctx.save();ctx.beginPath();ctx.rect(0,0,274,l.base+2);ctx.clip();
    drawWalker(index,x,foot,size,stamp,quiet,paid&&leave>0?1:-1,leave>0,'');
    if(paid){
      const u=x-41+58*leave,v=l.base-27-10*leave;
      oval(u,v+17,24,6,'#642a1754');
      workArt(job,u,v,58);
      for(const m of [-1,1])circle(u+24*m,v+9,6,'#ffcb91','#5d2f20',1.5);
    }
    ctx.restore();
  }
  function bunWaiting(l,first,approach=0){
    if(first)visitor(0,l.base,222,clamp(l.base*.436,110,144));
    else bunGuest(l,5,'',approach);
  }
  function bunStation(l){
    const x=68,y=l.base-43;
    for(const u of [28,96])bunStrip(u,y+10,9,34,'#873c25');
    bunStrip(20,y,98,11,'#b8713a');
    // A folded, flower-embroidered apron marks the vacant post.
    for(const d of [0,-9])rounded(x-30,y+d-13,58,15,6,grad(y+d-13,15,'#fffbdc','#efbf79'),'#603420',1.6);
    rounded(x-17,y-22,34,29,3,paper,'#9a5424',1);
    line([[x-17,y+2],[x+17,y+2]],'#244f61',2.2);
    flower(x,y-11,7,'#b9311b',gold);
  }
  function bunOnDuty(l,staff,justHired,paid){
    // This is an idle illustration. Only the existing income clock pays staff.
    const clock=justHired?age():paid?age()+2480:stamp+4200;
    const t=quiet?5400:clock<7600?clock:800+(clock-7600)%6800;
    const enter=ease(clamp(t/800)),take=ease(clamp((t-880)/500));
    const reach=ease(clamp((t-1400)/600))-ease(clamp((t-2120)/520));
    const leave=ease(clamp((t-2340)/1150)),d=clamp(l.base*.51,132,166);
    const x=82-(1-enter)*165+reach*35,foot=l.base+.18*d;
    if(t<2050)bunGuest(l,5,'',0);
    bunClerk(x,foot,d,enter<1?Math.sin(t*.024):0,reach,t>=1380&&t<2050?staff:'');
    // Pick up from the side tray. Its rim stays above the counter line.
    oval(80,l.base-3,42,10,'#493225','#ffd892',2);
    if(t<1380){
      const u=80+(x+d*.25-80)*take,v=l.base-18-(d*.22-18)*take;
      workArt(staff,u,v,d*.4);
      if(t<880&&staff==='makeBun')bunSteam(u,v-5,.42);
    }
    // Hands meet at the front edge before the buyer turns to leave.
    if(t>=2050)bunGuest(l,5,staff,leave,true);
    if(leave>=1)bunGuest(l,5,'',1-ease(clamp((t-3420)/510)));
  }
  function bunHeader(back,tools){
    rounded(0,0,W,56,0,grad(0,58,'#1b5347','#092c24'));
    if(back){
      rounded(9,9,77,38,17,'#fff1d0','#d8ae66',1.3);
      text(back==='backWork'?'‹ 换菜':'‹ 回街',47,28,16,green,69);
      target(back==='backWork'?'back':back,0,0,91,59);
    }else text('交货中',47,28,16,paper);
    if(tools){
      text('店务 ›',126,28,17,paper,66);
      target('bunTools',93,0,72,59);
    }else text('早餐店',130,28,16,paper,70);
    rounded(174,10,95,36,17,'#082d23','#e7bf70',1.1);
    token(193,28,11);
    text(s.cash,234,28,19,paper,58);
    icons(302,28,false);icons(361,28,true);
    target('music',272,0,59,59);target('book',331,0,59,59);
  }
  function bunWork(w,layout,ready){
    const l=bunLayout(),a=game.business(s,'bun');
    const t=quiet?1:fx?.id===w.id?ease(clamp(age()/330)):1;
    bunStrip(-2,50,394,54,'#9f5231');
    // The joint where the board meets the counter is the camera pivot.
    const lip=layout.lip,up=l.edge+t*(lip-l.edge),zoom=1+t*.1;
    ctx.save();ctx.translate(195,up);ctx.scale(zoom,zoom);ctx.translate(-195,-l.edge);
    bunVeranda(l,true);
    if(a.staff)bunClerk(70,l.base+25,145,0,0,'');
    else bunStation(l);
    bunWaiting(l,!s.milestones.breakfast);
    bunDeskWood(l,true);
    bunOrderTag(311,l.edge-35,w);
    ctx.restore();
    if(t<1){
      ctx.save();ctx.globalAlpha=1-t;
      for(const [i,j] of a.jobs.entries()){
        const [x,y,d]=l.jobs[i];
        workArt(j.id,x+(x-195)*t,y+t*240,d);
      }
      ctx.restore();
    }
    const by=lip-35;
    if(!ready){
      if(!s.milestones.breakfast)sign(169,by,160,33,'周师傅 · '+w.name,16);
      bunHeader('backWork',false);
    }else{
      bunHeader('',false);
    }
  }
  function bunDelivery(w,pose,p){
    const l=bunLayout(),v=workLayout().lip-90;
    const x=pose.x+(198-pose.x)*p,y=pose.y+(v-pose.y)*p-26*Math.sin(Math.PI*p);
    const d=pose.d+(58-pose.d)*p;
    if(p>.8)for(const a of [-1,1])circle(x+24*a,y+10,6,'#ffc995','#622f18',1.4);
    workArt(w.id,x,y,d);
  }
  function bunRoom(){
    const l=bunLayout(),{edge,base,hx,hy,gx,gy}=l;
    const a=game.business(s,'bun'),g=game.guild(s,Date.now());
    const site=g.sites.find(v=>v.id==='bun');
    const paid=service?.w?.site==='bun'&&fx?.id==='deliver',ms=paid?age():1e5;
    const recap=ms<1220,shift=fx?.id==='hireBun'&&fx.shift;
    const {job,gift}=bunPreview();
    const showGift=gift.canHang&&!recap,walking=pressed?.id==='bunGift'&&pressed.drag;
    const ship=g.order?.site==='bun'?g.order:null;
    const hiring=staffPlan(a,g),first=!s.milestones.breakfast;
    const before=fx?.id==='buyBun'&&age()<610;
    const move=1-ease(clamp(ms/430));
    ctx.save();
    if(move){
      bunStrip(-2,50,394,54,'#9f5231');
      ctx.translate(195,edge+(workLayout().lip-edge)*move);
      ctx.scale(1+.1*move,1+.1*move);ctx.translate(-195,-edge);
    }
    bunVeranda(l,a.owned);
    if(a.owned){
      const jobId=ship?.job||job||a.jobs[0].id;
      const next=a.jobs.find(q=>q.id===jobId);
      if(before){ctx.save();ctx.globalAlpha=ease(clamp((age()-220)/370));}
      if(site?.manager>=0){
        chiefPortrait(site.manager,36,133,52);
        sign(94,132,65,27,'掌柜',14);
      }
      if(ms<925){
        const v=ease(clamp((ms-310)/610)),w=service.w;
        if(a.staff)bunClerk(70,base+25,145,0,0,'');
        else bunStation(l);
        if(fx.openRate){
          ctx.save();ctx.beginPath();ctx.rect(0,0,283,base+2);ctx.clip();
          visitor(0,base,222+153*v,clamp(base*.436,110,144));
          const x=198+153*v;
          workArt(w.id,x,base-27,58);
          for(const side of [-1,1])circle(x+24*side,base-17,6,'#ffc995','#622f18',1.4);
          ctx.restore();
        }else bunGuest(l,5,w.id,v,true);
      }else if(a.staff){
        bunOnDuty(l,a.staff,shift,paid);
      }else{
        bunStation(l);
        bunWaiting(l,first,1-ease(clamp((ms-925)/295)));
        if(!recap&&(first||!showGift&&hiring?.key!=='staffOffer')){
          bunOrderTag(first?149:211,base-clamp(base*.415,107,135)-19,next);
        }
      }
      if(before)ctx.restore();
    }
    bunDeskWood(l,false);
    if(a.owned){
      bunTill(l,g,!recap,site?.rate||0);
      if(!a.staff){
        const can=hiring?.key==='staffOffer',x=65,y=base-64;
        if(can&&!recap){
          glow(x,y-25,62);
          bunClerkPortrait(x,y-39,68);
          sign(x,y,116,34,'雇阿福 '+a.hireCost,16,rust);
          target('staffOffer',6,y-76,117,98);
        }else{
          if(first){
            sign(66,base-83,97,27,'待招人',15);
          }else if(hiring&&!recap){
            const gap=a.hireCost+a.reserve-s.cash;
            sign(69,base-83,123,30,hiring.key==='staffCollect'?'收账可雇人':'雇人还差 '+gap,15);
          }
        }
      }else{
        const name=a.jobs.find(v=>v.id===a.staff).name;
        sign(77,base+18,141,33,'阿福 · '+name,16);
        if(shift&&age()<3850)sign(site?.manager>=0?220:191,128,178,36,'每分 '+shift.before+' → '+shift.after,18);
      }
      if(showGift){
        if(!walking){
          glow(gx,gy,61);
          shade(4,3,()=>giftIcon(gift.source,gx,gy,77));
          sign(gx+62,gy,69,29,'挂上 ›',15,rust);
        }
        target('bunGift',gx-42,gy-36,142,73);
        target('bunHook',hx-51,hy-43,103,92);
      }else if(!recap){
        if(first)sign(157,edge-31,181,34,'开张 · 点份早餐',17);
        else if(shift&&age()>2770)button('hireVisit',151,base-1,119,59,shift.to==='roadBook'?'看下一步':'回旧铺','beige',-1,16);
        else if(a.staff&&service?.w&&counterPlan()?.site==='tea')
          button('serveBill',151,base-1,119,59,'看茶馆合约','beige',-1,15);
        else if(ship)sign(203,edge-32,127,30,'船单 · '+ship.name,15);
        else if(a.staff&&age()<5200)text('右侧收账 ›',207,edge-32,15,paper,113);
      }
      const focusId=ship?.job||(!a.staff&&(!showGift||!first)&&hiring?.key!=='staffOffer'?job||a.jobs[0].id:'');
      ctx.save();ctx.translate(0,move*154);
      for(const [i,j] of a.jobs.entries())bunPlate(l,j,i,j.id===focusId&&!recap);
      ctx.restore();
      if(recap){
        const bill=fx.row;
        sign(187,edge-32,170,34,'已收 +'+bill.got,18);
        if(!quiet)for(let i=0;i<7;i++){
          const p=ease(clamp((ms-115-i*65)/685));
          if(p>0&&p<1)token(139+(i-4)*15*Math.sin(p*Math.PI)+81*p,base-(base-28)*p,12);
        }
      }
      if(fx?.id==='collect'&&age()<1220){
        sign(195,138,155,34,'收账 +'+fx.row.got,17);
        for(let i=0;i<6;i++){
          const p=ease(clamp((age()-i*58)/740));
          if(p>0&&p<1)token(326-132*p+24*Math.sin(p*Math.PI),base-(base-28)*p,11);
        }
      }
      if(paid&&fx.row.shipBonus&&ms<4200)sign(192,139,227,33,'到账 '+fx.row.got+' · 已含船单加价 +'+fx.row.shipBonus,16);
      if(shift&&age()<900||recap||before)hits=[];
    }else{
      sign(195,base-56,173,41,'早餐店 · 待接手',19);
      // Stored cookware, no hot food on an unopened stall.
      const y=edge+l.h*.317;
      oval(126,y+44,89,26,'#45150e58');
      workUnit(122,y,152,()=>{
        marketBasket('basket');
        trans(0,-18,0,()=>marketBasket('basket'));
        trans(0,-39,0,()=>marketBasket('lid'));
      });
      for(const [x,v] of [[258,y-10],[303,y+13],[245,y+27]]){
        oval(x,v+20,40,10,'#47150e60');
        oval(x,v+3,35,18,'#fceac6','#613420',1.6);
        rounded(x-20,v-17,40,13,4,'#649393','#483424',1);
        oval(x,v-14,19,5,'#fbe7c4','#414436',1);
        oval(x,v-13,14,3,'#b8813c');
      }
      text('开门迎客，亲手做第一份早餐',195,edge+l.h*.57,17,paper);
      button(a.eligible?a.action:'rank',61,H-100,268,63,a.eligible?'看早餐店合约 · '+a.price:'查看接手条件');
    }
    ctx.restore();
    bunHeader(service?'serveBack':'back',a.owned);
    if(walking){
      const {x,y}=pressed;
      line([[x,y],[hx,hy]],'#fff2a5c2',2);
      giftIcon(gift.source,x,y,87);
    }
  }
