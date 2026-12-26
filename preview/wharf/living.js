  // HJ-LIFE-84 · visual time is independent of game days, production and money.
  let promenade=false,streetOffer=null,streetPhase=0,lightMode=3;
  let lastStreet=0,streetTime=0,litDay=0,lightChange=-2000,litStart=0,sceneBefore=null;
  function resetLife(){
    promenade=false;streetOffer=sceneBefore=null;streetPhase=lastStreet=streetTime=litDay=0;
    lightMode=3;lightChange=-2000;
  }
  function livingTick(){
    streetOffer=null;
    if(s.day!==litDay){
      litDay=s.day;streetTime=0;lastStreet=stamp;
      if(lightMode===3)lightChange=-2000;
    }
    const delta=stamp-lastStreet;
    if(delta>=0&&delta<750&&!modal&&!quiet)streetTime+=delta;
    lastStreet=stamp;
    const time=streetTime%150000;
    const auto=isDusk()?2:time<65000?0:time<79000?(time-65000)/14000:
      time<97000?1:time<111000?1+(time-97000)/14000:time<135000?2:2+(time-135000)/15000;
    const to=lightMode===3?(s.continuous?0:auto):lightMode,u=quiet?1:ease(clamp((stamp-lightChange)/540));
    streetPhase=litStart+(to-litStart)*u;
  }
  function lifeAction(id){
    if(modal||s.stage!=='map'||!expanded())return false;
    if(id==='hour'||/^sky[0-3]$/.test(id)){
      litStart=streetPhase;lightChange=now();
      lightMode=s.continuous&&id==='hour'?((lightMode%3)+1)%3:id==='hour'?(lightMode===3?(isDusk()?0:1):lightMode===0?3:lightMode===2?0:2):+id.slice(-1);
    }else if(id==='stroll'&&!promenade){
      sceneBefore={...camera};promenade=true;frameAll();
    }else if(id==='returnStreet'&&promenade){
      promenade=false;frameAll();
      if(sceneBefore)Object.assign(camera,sceneBefore);
    }else if(promenade&&game.businessSites.includes(id)){
      promenade=false;topEdge=game.guild(s).rate?124:87;mapH=H;manual=false;
      if(s.business.levels[id]){frameSite(id,true);act(id);return true;}
      frameSite(id);
    }else if(id==='visitBoat'&&s.guild.fleet?.trip){
      enterConvoy(game.exchange(s,Date.now()));
    }else if(id==='guestOrder'&&streetOffer&&focus===streetOffer.site){
      const site=focus,job=streetOffer.id;
      // Use the ordinary visit, recipe and delivery rules. Taking the order is free.
      const a=game.business(s,site);
      if(!a?.owned||!a.open||!a.jobs.some(j=>j.id===job))return true;
      act(site);
      if(s.stage==='crafts'&&shopNow().id===site)act(job);
      return true;
    }else return false;
    music.cue('tap');guard=now()+212;nextFrame();return true;
  }
  function sceneEye(x,y){
    trans(x,y,0,()=>{
      ctx.beginPath();ctx.moveTo(-13,0);ctx.quadraticCurveTo(0,-16,13,0);
      ctx.quadraticCurveTo(0,16,-13,0);paint(paper,gold,1);
      circle(0,0,5,green);circle(-1,-1,1.6,paper);
    });
  }
  function mapMark(x,y,inward){
    trans(x,y,.06,()=>{
      if(inward){
        circle(-2,-2,8,null,green,2.5);line([[4,4],[11,11]],green,3);
        line([[-6,-2],[2,-2]],green,2);line([[-2,-6],[-2,2]],green,2);
      }else{
        poly([[-13,-7],[-4,-11],[4,-7],[13,-11],[13,8],[4,12],[-4,8],[-13,12]],'#d99b52',green,1.5);
        poly([[-4,-10],[4,-6],[4,11],[-4,7]],'#9dc096');
        line([[-11,5],[-6,0],[4,4],[10,-2]],paper,2);
        circle(7,-5,4,rust,paper,1);
      }
    });
  }
  function hourIcon(k,x,y){
    trans(x,y,0,()=>{
      if(k===2){
        circle(0,0,10,'#fff4bb');circle(4,-4,8,'#193a43');star(9,-7,4);
      }else if(k===3){
        circle(0,0,10,paper,gold,1.5);line([[0,-6],[0,0],[5,3]],green,2.5);
      }else{
        for(let i=0;i<8;i++)trans(0,0,tau*i/8,()=>line([[0,-10],[0,-13]],gold,1.8));
        circle(0,0,8,k?'#ff8242':'#ffcd4c',paper,1);
        if(k){rounded(-14,3,28,12,1,'#193a43');line([[-12,4],[12,4]],gold,2);line([[-7,9],[7,9]],paper,1.8);}
      }
    });
  }
  function scenicTools(){
    shade(3,2,()=>rounded(9,12,100,43,19,'#10342ded','#ffe5ad',1.5));
    text('‹ 回经营',58,34,17,paper,89);target('returnStreet',4,5,111,56);
    rounded(127,10,253,47,20,'#14352ef0','#e3bd80',1.5);
    for(let i=0;i<4;i++){
      const x=160+i*62;
      if(i===lightMode)rounded(x-30,12,60,43,18,'#a34120','#ffedb1',1.5);
      trans(x,24,0,()=>{ctx.scale(.72,.72);hourIcon(i,0,0);});
      text(['早市','夕照','夜灯','自动'][i],x,44,14,paper);
      target('sky'+i,x-30,5,60,56);
    }
    if(!focus){
      rounded(51,H-60,288,43,20,'#102f29dc','#ffdf9c',1.2);
      text(['早市','夕照','夜灯','自动变换'][lightMode],109,H-39,16,gold,89);
      text('点自家店进门 · 可缩放',235,H-39,15,paper,172);
      for(const [u,id] of [[26,'zoomOut'],[364,'zoomIn']]){
        circle(u,H-39,21,'#163e36',gold,1);
        line([[u-8,H-39],[u+8,H-39]],paper,2.5);
        if(id==='zoomIn')line([[u,H-47],[u,H-31]],paper,2.5);
        target(id,clamp(u-27,0,336),H-66,54,54);
      }
    }
    for(const id of game.businessSites){
      const [cx,cy]=pointOf(id),half=Math.min(88,46*camera.z);
      const x=clamp(cx-half,0,W),y=clamp(cy-half,62,H);
      const w=Math.min(W,cx+half)-x,h=Math.min(H-63,cy+half)-y;
      if(w>=54&&h>=54)target(id,x,y,w,h);
    }
  }
  function riverHeader(g){
    const r=game.rank(s),night=streetPhase>1.48&&streetPhase<2.52;
    rounded(0,0,W,topEdge,0,grad(0,topEdge,night?'#152c43':'#092f29',night?'#234960':'#205c4b'));
    line([[1,topEdge-3],[389,topEdge-3]],'#dfb46b',2);
    for(let j=0;j<=13;j++)wave(15+j*30,topEdge-9,13,'#ffd77725');
    shade(3,2,()=>rounded(11,7,158,41,20,'#0b2824','#e7b961',1.4));
    circle(34,27,19,'#ac4625','#ffda93',1.4);
    type(r.level,34,27,21,paper,800,'num','center',32);
    text(r.title,100,28,18,paper,88);text('›',155,27,19,gold,11);
    target('rank',1,0,171,54);
    rounded(176,10,106,36,17,'#102a24ed','#f2d48c91',1.2);
    token(193,28,12);type(s.cash,240,28,20,paper,800,'num','center',69);
    icons(310,28,false);icons(362,28,true);
    target('music',286,2,48,51);target('book',338,2,51,51);
    if(g.rate)guildBar(g);
    else text(s.continuous?'河街 · 持续经营':'第 '+s.day+' 天 · 河街早市',195,67,16,gold,190);
  }
  function counterGuest(g,base){
    const a=game.business(s,focus);
    if(!a?.owned||!a.open||camera.z<1.72||pinching)return;
    const [u,v]=pointOf(focus),side=u<=195?1:-1;
    const x=clamp(u+side*145,52,338),y=clamp(v+17,topEdge+114,base-163);
    if(Math.abs(u-x)<127||v<topEdge+63||v>base-36)return;
    if(hits.some(b=>x>b.x-48&&x<b.x+b.w+48&&y>b.y-42&&y<b.y+b.h+42))return;
    const {job,priority}=nextGuest(a);
    streetOffer=job;
    const held=pressed?.id==='guestOrder',dy=held?3:2*waver(310);
    const foot=Math.min(base-31,y+104);
    drawWalker((staffFace(focus)+2)%8,x,foot,55,stamp,quiet,-side,false);
    trans(x,y+dy,0,()=>{
      shade(5,2,()=>rounded(-44,-41,88,81,17,held?'#ffe2a3':'#fffbdf','#88421c',1.6));
      poly([[-10,38],[0,48],[9,38]],'#fff8d6','#88421c',1);
      oval(0,0,32,12,'#f6de9a');
      workArt(job.id,0,-13,59);
      rounded(-39,12,78,24,11,g.order?.site===focus?rust:green);
      token(-24,24,8);text('+'+job.earn,9,24,17,paper,51);
      if(priority)star(30,-30,10,'#eb9623');
      else{circle(32,-32,10,rust,paper,1.4);text('›',32,-33,18,paper,15);}
    });
    target('guestOrder',x-45,y-44,90,91);
  }

  function deliveryLane(x,y,w,h,g,bridge){
    // Each path follows a delivery lane in banks.png, expressed in map space.
    const service=!!g.rate;
    if(!service&&!promenade)return;
    const i=Math.floor(streetTime/11300),slot=i%3;
    const load=g.order?.site||s.guild.freight?.pending?.site||s.guild.fleet?.trip?.site;
    const item=load==='bun'?'milk':load==='tea'?'fruit':load==='noodle'?'wheat':null;
    const t=quiet?.78:(streetTime%11300)/11300;
    const p=ease(clamp((t-.05)/.9)),dir=bridge?-1:1;
    let u,v,grade=0;
    if(bridge){
      // Follow the same crown as the front rail, easing into the flat approaches.
      u=.721-.45*p;
      const a=u*1024-532;
      const road=x=>Math.min(990,899+62*(x/137)**2);
      v=road(a)/1536;
      grade=Math.atan((road(a+45)-road(a-45))*h/(135*w));
    }else{
      u=.027+.413*p;
      v=.408+.063*ease(clamp((p-.47)/.53))+.009*Math.sin(p*6.28);
    }
    const cx=x+w*u,cy=y+h*v,d=clamp(w*.168,57,125);
    if(cx<-d||cx>W+d||cy<topEdge||cy>groundEnd()+d)return;
    const product=bridge?'fruit':item||['wheat','milk','wheat'][slot];
    ctx.save();
    if(!quiet)ctx.globalAlpha=clamp(t*9)*clamp((1-t)*10);
    riverWagon(product,bridge?'tea':'bun',cx,cy,d,dir,p,!quiet&&p>.003&&p<.995,grade);
    ctx.restore();
  }
  function liveHarbor(dx,dy,w,h,g){
    const trip=s.guild.fleet?.trip&&game.exchange(s,Date.now()).trip;
    if(!trip){
      fleetPainting(dx-w*.226,dy-h*.072,w*.452,h*.152,g.completed,stamp,quiet);
      return;
    }
    const done=1-trip.left/trip.duration;
    const d=clamp(w*.385,137,302),z=quiet?0:6*waver(950);
    const cx=dx+32*(.5-done)+z,cy=dy-14+3*waver(670);
    fleetPainting(cx-d/2,cy-d*.28,d,d*.56,Math.max(1,g.completed),stamp,quiet);
    exportBox(trip,cx+7,cy+4,clamp(d*.19,28,43));
  }
  function harborLabel(){
    if(!promenade&&!focus&&s.guild.fleet?.trip&&camera.z<=1.05){
      const [dx,dy]=pointOf('dock'),trip=game.exchange(s,Date.now()).trip;
      const x=clamp(dx,80,310),y=dy+15;
      rounded(x-51,y-13,102,26,13,trip.ready?rust:green,gold,1.4);
      if(trip.ready)token(x-33,y,9);else workArt(trip.job,x-33,y-2,26);
      text(trip.ready?'收款 '+trip.price:returnClock(trip.left),x+10,y,15,paper,67);
    }
  }
  function riverSkiff(x,top,w,h){
    // The approach narrows between the two piers. The smaller local boat stays
    // clear of both the pier controls and the player's chartered cargo vessel.
    const crossingCycle=streetTime/14300,reverse=Math.floor(crossingCycle)%2;
    const p=quiet?.43:crossingCycle%1,t=reverse?1-p:p;
    const a=top+h*(1.03-t*.26),u=x+w*(.499+.036*Math.sin(t*3.55));
    if(a<topEdge-65||a>groundEnd()+64||u<-50||u>W+50)return;
    const d=clamp(w/390,.88,2.3)*(1-t*.3);
    ctx.save();ctx.globalAlpha=clamp((1-t)*6);
    trans(u,a,.14-.22*t,()=>{
      ctx.scale(d,d);
      for(let i=0;i<7;i++){
        const k=quiet?i/7:(streetTime/1550+i/7)%1;
        const y=(reverse?-1:1)*(12+24*k);
        oval(0,y,9+k*9,2+k,null,'#d3fcea88',.8);
      }
      oval(1,5,12,25,'#0f503f90');
      const pts=[[0,-28],[-10,-12],[-9,15],[-2,27],[3,27],[10,11],[10,-13]];
      poly(pts,'#a45321','#492912',1.4);
      for(const sign of [-1,1])line([[0,-25],[sign*8,-12],[sign*7,11],[sign*2,23]],gold,1);
      const dir=reverse?-1:1;
      drawWalker(2,0,dir*16,20,streetTime,quiet,dir,false);
      line([[-4,dir*8],[-16,dir*20+5*waver(325)]],'#582817',2.3);
      rounded(-11,-10,22,19,6,'#b84328','#481c0b',1.2);
      for(let k=-1;k<2;k++)line([[-9,5*k],[9,5*k]],'#f9b34b',1.5);
      rounded(-4,-10,8,19,1,green);flower(0,0,4,gold,paper);
      const v=dir*-16;
      if(streetPhase>.4)glow(0,v,16,'#ffe163c0');
      circle(0,v,3,'#ffd154',rust,1);
    });
    ctx.restore();
  }
  function townSale(id,cx,feet,h,start,idx){
    const turn=quiet?.54:((streetTime+idx*1407)%6300)/6300;
    const slide=ease(clamp(turn/.35)),leave=ease(clamp((turn-.66)/.34));
    const sign=idx%2?-1:1;
    const x=cx+sign*h*(1.12*(1-slide)-1.45*leave),y=feet+h*(.18+.24*(1-slide)+.13*leave);
    const person=(start+Math.floor((streetTime+idx*1407)/6300))%8;
    drawWalker(person===3?1:person,x,y,h,stamp,quiet,sign,slide<1||leave>0);
    const b=s.business,gear=s.guild.gear?.[id],product=gear?.levels[0]?gear.featured:b.staff[id]||b.last[id];
    if(!product)return;
    if(turn>.38){
      const t=ease(clamp((turn-.38)/.22));
      workArt(product,cx+(x-cx)*t,feet-h*(1.12-.83*t),h*.64);
    }
    if(!quiet&&turn>.43&&turn<.75){
      const q=(turn-.43)/.32;
      ctx.save();ctx.globalAlpha=Math.sin(q*Math.PI);
      token(cx+h*.41,feet-h*(.62+q),h*.25);ctx.restore();
    }
  }
