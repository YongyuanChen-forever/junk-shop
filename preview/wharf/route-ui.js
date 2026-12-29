  function firstQuote(g){
    const line=g.routes[g.completed],person=g.people[captain],offer=g.offers[captain];
    const reserve=game.business(s,person.site||guildSite||'bun').reserve;
    const left=s.cash-line.fee,short=Math.max(0,reserve-left);
    const alternate=g.offers.findIndex(o=>o.ready);
    let id='route'+captain,label='看合约 · '+line.fee+' 金币',hint='付后剩 '+left+' · 至少留 '+reserve+' 周转';
    if(!offer.ready){
      hint=offer.reason;
      if(alternate>=0){
        id='captain'+alternate;label='改选'+g.people[alternate].name;
      }else if(!person.unlocked){
        const available=firstMentor(g);
        id=available>=0?'captain'+available:'routeOpen';
        label=available>=0?'换可用掌柜':'去开张';
      }else if(!person.site){
        id='partners';label='去派驻';
      }else if(s.milestones.ownSites.length<line.stores){
        id='routeOpen';label='去开张';
      }else if(offer.power<line.need){
        id='partners';label='提升能力';
      }else if(short){
        id=g.amount>=short?'routeCollect':'routeEarn';
        label=id==='routeCollect'?'收账 +'+g.amount:'去'+ownerName(person.site)+'接单';
        hint='还差 '+short+' · 至少留 '+reserve+' 周转';
      }
    }
    return {line,person,offer,reserve,left,short,id,label,hint};
  }
  function firstInvestment(g,base){
    const {line,person,offer,reserve,left,id,label,hint}=firstQuote(g);
    type('开通'+line.name,23,base+25,21,green,700,'kai','left',210);
    text('需能力 '+line.need,364,base+25,16,rust,112,'right');
    if(g.people.length>3){
      text('换人 ›',218,base+24,15,green,58);target('swapTeam',181,base,76,50);
    }
    g.people.forEach((p,i)=>{
      if(Math.floor(i/3)!==Math.floor(captain/3))return;
      const x=75+i%3*120,y=base+95,on=i===captain;
      rounded(x-55,y-43,110,91,14,on?'#ffe0a2':'#fffae8',on?rust:'#dbb277',on?2:1);
      ctx.save();if(!p.unlocked)ctx.globalAlpha=.55;
      chiefPortrait(i,x-28,y-12,43);ctx.restore();
      text(p.name,x+21,y-18,15,on?rust:green,61);
      text(p.site?'能力 '+g.offers[i].power:p.unlocked?'待命':'未加入',x+21,y+2,14,ink,62);
      text(p.site?ownerName(p.site):p.unlocked?'尚未派驻':p.need,x,y+30,14,green,98);
      if(on)check(x-38,y-35,10);
      target('captain'+i,x-55,y-43,110,91);
    });
    rounded(17,base+154,356,84,14,green,'#d1a85c',1.5);
    lineDivider();
    text('持续 · 全镇每分钟',107,base+175,15,paper);
    text(g.rate+' → '+(g.rate+offer.gain),107,base+210,23,gold,150);
    text('仅本单 · 交货加价',282,base+175,15,paper);
    text('+'+line.shipBonus+' 金币',282,base+210,22,gold,146);
    text('开通花 '+line.fee+' · 钱包 '+s.cash+(left>=0?' · 付后剩 '+left:''),195,base+259,16,green,346);
    const ready=offer.ready;
    text(ready?'周转金至少留 '+reserve:hint,195,base+281,15,ready?ink:rust,351);
    button('guildBack',16,H-65,115,55,'回小镇','beige',-1,17);
    button(id,140,H-65,234,55,label,ready?'gold':'jade',-1,18);
    function lineDivider(){rounded(194,base+165,1,63,0,'#ffecac75');}
  }
  function firstTicket(g,base){
    const o=g.order,a=game.business(s,o.site),job=a.jobs.find(w=>w.id===o.job);
    type(o.port+' · 首张船单',195,base+29,21,green,700,'kai','center',340);
    rounded(20,base+55,350,107,16,'#ffedcb','#be8745',1.5);
    circle(76,base+108,43,'#e6c48e','#fffcde',2);
    workArt(o.job,76,base+108,89);
    text(a.name+' · '+o.name,135,base+82,19,green,214,'left');
    token(148,base+111,11);
    text('合计到账 '+job.earn,167,base+111,19,rust,180,'left');
    text('已含船单加价 +'+o.bonus,135,base+139,15,ink,214,'left');
    text(g.pending>1?'另有 '+(g.pending-1)+' 单排队 · 先做这一单':'点对应的手作，做好自动交付',195,base+185,15,ink,348);
    button(g.routes[g.completed]?'nextPort':'guildBack',16,H-70,125,55,g.routes[g.completed]?'看下一站':'回小镇','beige',-1,17);
    button('shipNow',150,H-70,224,55,'去做船单  ›','gold',-1,20);
  }
  // Each stop is a bend in the same path the boat follows.
  function routePage(g){
    const n=g.completed,next=g.routes[n],offer=g.offers[captain],person=g.people[captain];
    const recent=n>0&&/^route[0-5]$/.test(fx?.id),t=recent?age():10000;
    const progress=n-1+ease(clamp(t/1250)),tick=quiet?0:stamp*.002;
    const order=g.order,invest=s.continuous&&!n&&next;
    const ticket=s.continuous&&order&&!anotherPort&&!firstSaleDone();
    const base=H-(invest?360:279),start=base-34,step=(start-(order&&!ticket?181:134))/g.routes.length;
    const mid=u=>195+23*Math.sin(u*1.18-.6),side=i=>i%2?1:-1;
    const pos=u=>[mid(u)-37*Math.cos(Math.PI*u),start-step*u];
    const edge='#633421',bright='#ffdf8d';

    // Reuse the orchard, east market and a strip of open water from the town.
    const span=base-51,bank=[];
    ctx.drawImage(sprites.hills,0,0,772,1448,-8,74,228,span);
    ctx.drawImage(sprites.east,0,0,640,1448,210,74,190,span);
    for(const d of [1,-1])for(let j=0;j<=90;j++){
      const y=71+span*(d>0?j:90-j)/90;
      bank.push([mid((start-y)/step)+d*(92+5*Math.sin(y*.046)),y]);
    }
    poly(bank,green,'#643e25',12);
    poly(bank,null,'#ebc282',9);
    poly(bank,null,'#fff0b7',4);
    ctx.save();poly(bank,grad(80,span,'#76c5af','#167775'));ctx.clip();
    ctx.globalAlpha=.68;
    for(let i=0;i<4;i++)trans(195,74+(i+(i%2))*span/4,0,()=>{
      ctx.scale(1,i%2?-1:1);
      ctx.drawImage(sprites.town,631,1227,172,212,-128,0,256,span/4+1);
    });
    ctx.globalAlpha=1;
    poly(bank,null,'#0e505d50',28);
    poly(bank,null,'#c8fce2af',7);
    for(const i of [0,1,3,4,6,7,8]){
      const d=-side(i),x=mid(i)+d*77,y=start-step*i;
      oval(x,y,9,4,'#579042','#e7f0a3',.8);
      oval(x-d*12,y+5,6,3,'#82b946','#d4e38a',.8);
      flower(x-2,y-4,5,'#ffc3c4','#fbd773');
    }
    for(let i=0;i<26;i++){
      const u=i*.33;
      springGlimmer(mid(u)+side(i)*(13+i*19%57),start-step*u,8,tick+i*2.6,false);
    }
    ctx.restore();
    function trail(end,color,w){
      const a=[];
      for(let u=0;u<end;u+=.05)a.push(pos(u));
      a.push(pos(end));line(a,color,w);
    }
    trail(g.routes.length,'#103e46a6',5);
    for(let i=1;i<g.routes.length*8;i++)circle(...pos(i/8),1.7,paper);
    if(progress>0)trail(progress,bright,3);

    for(let i=0;i<=g.routes.length;i++){
      const d=side(i),[x,y]=pos(i),done=i<=n,goal=i===n+1;
      const label=i?g.routes[i-1].name:'河街';
      trans(x,y,0,()=>{
        ctx.scale(d,1);
        rounded(13,-4,54,15,3,'#26534b96');
        for(let k=0;k<7;k++)rounded(14+k*7,-6,7,13,1,'#d79453',edge,1);
        for(const v of [-8,5]){
          rounded(16,v-4,5,9,2,'#804a29',edge,1);
          oval(18.5,v-4,3,2,'#ffdb8f',edge,1);
        }
      });
      const cx=x+d*83;
      if(goal)glow(cx,y,69);
      shade(4,2,()=>rounded(cx-42,y-15,84,30,8,goal?rust:done?green:'#fff3cd',goal?bright:done?paper:edge,goal?2.4:1.4));
      if(done)check(cx-27,y,9);
      else type(i,cx-27,y,16,goal?bright:rust,700,'num');
      text(label,cx+10,y,16,done||goal?paper:edge,52);
      if(goal){
        glow(x,y,32);
        circle(x,y,14+1.5*waver(300),null,paper,2);
        circle(x,y,10,rust,bright,2);star(x,y,8);
      }else circle(x,y,6,done?bright:green,done?edge:paper,2);
    }

    // Lantern, bamboo ribs, gunwale and a pennant visible above the roof.
    const [bx,by]=pos(progress),direction=side(Math.ceil(progress));
    trans(bx,by+1.25*waver(385),waver(510)*.024,()=>{
      ctx.scale(direction*.92,.92);
      oval(0,6,36,7,'#0d464ea6');
      for(const k of [-1,1])line([[k*13,11],[k*29,9],[k*41,3]],'#fff9cdb8',1.7);
      line([[-23,-5],[-23,-34]],edge,3);
      poly([[-24,-34],[-42,-32+waver(220)*2],[-35,-28],[-42,-24],[-24,-24]],rust,bright,1.2);
      flower(-29,-29,3,paper,bright);
      rounded(-15,-18,32,18,3,'#673521',edge);
      for(let j=-12;j<=12;j+=12)rounded(j,-15,8,12,2,'#ffe8a4','#d8873a',1);
      ctx.beginPath();ctx.moveTo(-21,-12);ctx.quadraticCurveTo(-20,-27,-10,-27);
      ctx.lineTo(10,-27);ctx.quadraticCurveTo(21,-27,22,-12);ctx.closePath();
      paint(grad(-27,15,'#fff1a7','#d57e29'),edge,1.8);
      for(let j=-8;j<=9;j+=8){
        ctx.beginPath();ctx.moveTo(j,-26);ctx.quadraticCurveTo(j+6,-24,j+7,-13);paint(null,'#9a551a',1.5);
      }
      line([[17,-10],[24,-10],[24,-6]],edge,2);
      glow(24,-7,12);oval(24,-7,4,5,'#e85226',bright,1);
      poly([[-36,-7],[-18,-3],[15,-4],[37,-10],[28,4],[12,7],[-19,8],[-29,5]],'#944923',edge,2);
      line([[-34,-5],[-17,-1],[14,-2],[35,-8]],bright,2.4);
      line([[-29,3],[-12,5],[16,4],[28,1]],'#e69b53',1.5);
      flower(0,1,4,paper,rust);
    });
    if(t>880&&t<1450)spill(bx,by,(t-880)*1.8);

    rounded(0,0,W,85,0,'#10362f');
    line([[0,85],[W,85]],gold,2);
    rounded(12,9,87,40,15,pressed?.id==='guild'?bright:paper);
    line([[30,23],[24,29],[30,35]],green,2);
    text('回商号',62,29,16,green);
    target('guild',3,0,106,59);
    type('沿河跑商',186,29,22,paper,700,'kai');
    rounded(266,9,113,40,18,pressed?.id==='fleetView'?bright:paper);
    text('船队 '+fleetCount(n)+' 艘 ›',322,29,16,green,103);target('fleetView',260,0,129,59);
    const notice=recent&&(quiet||t<1420)?g.routes[n-1].name+'通航！':n+' / '+g.routes.length+' 站';
    text(notice+'    商路 +'+g.bonus+'%    每分 '+g.rate,138,67,15,bright,253);
    token(289,67,9);type(s.cash,335,67,16,paper,700,'num','center',66);
    if(!ticket&&order&&t>=1250){
      const enter=ease(clamp((t-1250)/170));
      trans(0,116-11*(1-enter)+(pressed?.id==='cargo'?2:0),0,()=>{
        ctx.globalAlpha=enter;
        shade(4,2,()=>rounded(14,-26,362,52,14,'#ffedc4',edge,1.6));
        rounded(18,-22,354,44,11,null,'#bc8549',1);
        circle(46,0,26,green,bright,2);
        workArt(order.job,46,0,49);
        type(order.port+' · '+order.name,166,g.pending>1?-8:0,19,green,700,'kai','center',177);
        if(g.pending>1)text('还有 '+(g.pending-1)+' 单排队',166,12,13,rust,154);
        rounded(260,-21,111,42,11,rust);
        text('多赚 '+order.bonus,308,0,17,paper,83);
        line([[352,-5],[357,0],[352,5]],paper,2.2);
      });
      if(enter>.7)target('cargo',11,88,368,58);
    }

    shade(6,-3,()=>rounded(-1,base,W+2,H-base+24,22,grad(base,H-base,'#fff9e5','#f7e5c3')));
    for(let i=0;i<4;i++)for(const x of [0,W])wave(x,H+8-i*17,40,'#cd93503a');
    if(invest)return firstInvestment(g,base);
    if(ticket)return firstTicket(g,base);
    if(!next){
      sign(195,base+18,198,44,'八站全线通航',22,rust);
      for(let i=0;i<3;i++)portrait(i,195+(i-1)*83,base+96,73);
      text('商路永久加成 +'+g.bonus+'%  ·  每分 '+g.rate,195,base+164,19,green);
      button('guild',24,H-85,342,61,'回商号','jade');return;
    }
    type('选掌柜去'+next.name,25,base+26,20,green,700,'kai','left',156);
    text('需能力 '+next.need,363,base+26,17,rust,135,'right');
    if(g.people.length===6){
      text('换人 ›',219,base+24,15,green,64);
      target('swapTeam',180,base-14,78,54);
    }
    g.people.forEach((p,i)=>{
      if(Math.floor(i/3)!==Math.floor(captain/3))return;
      const id='captain'+i,x=75+i%3*120,y=base+82+(pressed?.id===id?2:0);
      const chosen=captain===i,col=chosen?rust:green;
      if(chosen){glow(x,y,59);circle(x,y,37,paper,rust,3);}
      ctx.save();if(!p.unlocked)ctx.globalAlpha=.55;
      chiefPortrait(i,x,y,66);ctx.restore();
      if(chosen)check(x+28,y+18,11);
      if(p.skill===g.people[next.match].skill){
        rounded(x-53,y-33,38,22,7,'#90491c',bright,1.3);
        text('熟路',x-34,y-22,13,paper);
      }
      text(p.name,x,base+132,17,col);
      text(!p.unlocked?p.need:!p.site?'待派驻':'能力 '+g.offers[i].power,x,base+153,15,col,109);
      target(id,x-57,base+40,114,125);
    });
    line([[25,base+169],[365,base+169]],'#bb874f63',1);
    const gain='每分 +'+offer.gain,price=next.fee+' 金币';
    if(offer.ready){
      const extra=next.shipBonus?'带回船单，多赚 '+next.shipBonus:'每分 '+g.rate+' → '+(g.rate+offer.gain);
      text('永久加成 +'+next.bonus+'%    '+extra,195,H-90,16,green,345);
      const id='route'+captain;
      trans(195,H-44+(pressed?.id===id?2:0),0,()=>{
        enamel(-176,-28,352,56,'gold',17);
        type('花 '+price+'开通',-66,1,21,paper,700,'kai','center',188);
        line([[43,-12],[43,12]],bright,1.3);
        text(gain,105,0,19,paper,103);
      });
      target(id,19,H-72,352,60);
    }else{
      const alt=g.offers.findIndex(o=>o.ready);
      let to='guild',action='回商号',hint=offer.reason;
      if(alt>=0){
        to='captain'+alt;action='选'+g.people[alt].name;
        hint+=' · '+g.people[alt].name+'能跑这趟';
      }else if(!person.unlocked){
        hint+='后解锁'+person.name;
      }else if(!person.site){
        hint='先给'+person.name+'安排一家营业店铺';
        to='partners';action='去派驻';
      }else if(hint.startsWith('能力')){
        if(person.cost){
          hint+=' · 进修或升级店铺提升收入';
          to='partners';action='去进修';
        }else hint+=' · 雇帮工或升级店铺提升收入';
      }else if(hint.includes('币'))hint+=' · 收钱或接单，留 20 周转';
      else if(hint.includes('店'))hint+=' · 买店后自营交一单';
      if(order&&alt<0&&person.site&&t>=1400){
        hint=offer.reason+'  ·  先给'+order.port+'送货';
        to='shipNow';action='去做船单  +'+order.bonus;
      }
      text(hint,195,H-90,16,rust,350);
      text('开通需 '+price,95,H-50,15,ink,155);
      text(g.rate?gain:'永久 +'+next.bonus+'%',95,H-27,18,green,155);
      button(to,184,H-69,186,53,action,'jade',-1,18);
    }
  }
