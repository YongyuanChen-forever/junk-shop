'use strict';

(() => {
  const game=RiverGuild, canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
  const files=TownFiles, sprites={}, music=createRiverMusic(files);
  // Development switch. D owns a separate event log. Never replay a campaign as D.
  const D_MODE=true;
  const continuousSlot='hejie-continuous-v100';
  const separateWeb=D_MODE&&location.hash==='#continuous';
  // Copy the exact campaign strings once. A failed copy cannot redirect
  // writes to a previous slot or turn an unreadable save into a new game.
  function backupCampaign(){
    for(const slot of [key,'hejie-ranks-v77','hejie-business-v76']){
      const raw=localStorage.getItem(slot),target=slot+'-before-d10';
      if(raw!==null&&localStorage.getItem(target)===null){
        localStorage.setItem(target,raw);
        if(localStorage.getItem(target)!==raw)throw Error('Backup failed');
      }
    }
  }
  let key='hejie-guild-v78';
  const W=390, gold='#f5cc84', paper='#fff5d9', ink='#283d33', green='#14473e';
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)), ease=p=>p*p*(3-2*p), tau=Math.PI*2;
  const makeSeed=()=>Math.floor(Math.random()*4294967296)>>>0;
  let s=game.fresh(makeSeed()),events=[],times=[],legacyCount=0,muted=false,ready=false,locked=false,diskError=false;
  let H,scale,hits=[],fx=null,pressed=null,invalid=null,modal='',raf=null,guard=0,stamp=0;
  const now=()=>performance.now(), money=n=>s.continuous?n+'金币':'¥'+n, last=()=>s.log[s.log.length-1];
  const spec=()=>game.current(s);
  const age=()=>quiet?10000:parcel?parcelAge():!fx?10000:now()-fx.time;
  const job=()=>s.order==='camera'||s.order==='robot';
  const soundLevel=()=>Math.min(4,s.opened.length+s.owned.length+(s.stage==='auction'?1:0));
  function save(){
    if(locked)return;
    try{localStorage.setItem(key,JSON.stringify({v:s.continuous?100:78,seed:s.seed,events,times,legacyCount,muted}));diskError=false;}
    catch(_){diskError=true;}
  }
  try{
    if(D_MODE){try{backupCampaign();}catch(_){locked=true;}}
    const active=D_MODE?localStorage.getItem(continuousSlot):null;
    const own=active===null?localStorage.getItem(key):null;
    const prior=active===null&&own===null?localStorage.getItem('hejie-ranks-v77'):null;
    const previous=active===null&&own===null&&prior===null?localStorage.getItem('hejie-business-v76'):null;
    const hasCampaign=own!==null||prior!==null||previous!==null;
    if(D_MODE&&(!hasCampaign||separateWeb)){
      key=continuousSlot;
      s=game.freshD(s.seed);
      if(active!==null){
        const data=JSON.parse(active);
        s=game.replayD(data);events=data.events;times=data.times;muted=data.muted;
      }
    }else if(hasCampaign){
      const data=own!==null?JSON.parse(own):prior!==null?game.fromV77(JSON.parse(prior),Date.now()):game.fromV76(JSON.parse(previous),Date.now());
      s=game.replay(data);events=data.events;times=data.times;legacyCount=data.legacyCount;muted=data.muted===true;
      if(own===null)save();
    }
  }catch(_){modal='broken';locked=true;}
  if(muted)music.mute(true);
  function mixScene(){
    music.mix(s.stage==='sell'&&s.order==='tea'?1:soundLevel(),isDusk()||modal==='photo'||modal==='memory'||modal==='voyagePhoto');
  }

  function rounded(x,y,w,h,r=0,fill,line,width=1.5){
    const c=ctx;r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();paint(fill,line,width);
  }
  function paint(fill,line,w=1.5){
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(line){ctx.lineWidth=w;ctx.strokeStyle=line;ctx.stroke();}
  }
  function oval(x,y,w,h,fill,line,width){
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);paint(fill,line,width);
  }
  const circle=(x,y,r,f,l,w)=>oval(x,y,r,r,f,l,w);
  function poly(arr,f,l,w){
    ctx.beginPath();
    arr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    if(f)ctx.closePath();paint(f,l,w);
  }
  const line=(p,l,w=2)=>poly(p,null,l,w);
  function star(x,y,r,tint='#fff4a6'){
    if(r<.1)return;
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.moveTo(0,-r);
    for(let i=0;i<4;i++){ctx.quadraticCurveTo(0,0,r,0);ctx.rotate(Math.PI/2);}
    paint(tint);ctx.restore();
  }
  function text(t,x,y,n=16,col=ink,max=350,align='center',font=700){
    ctx.font=font+' '+n+'px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;
    ctx.fillText(t,x,y+.4,max);
  }
  function glow(x,y,r,tint='rgba(255,212,78,.56)'){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,tint);g.addColorStop(1,'rgba(255,217,84,0)');
    circle(x,y,r,g);
  }
  function grad(y,h,a,b){
    const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  // SPRING_PAINTER
  // SPRING_AMBIENCE
  function cut(id,sx,sy,sw,sh,x,y,size){
    const k=size/Math.max(sw,sh);
    ctx.drawImage(sprites[id],sx,sy,sw,sh,x-sw*k/2,y-sh*k/2,sw*k,sh*k);
  }
  function item(id,x,y,size){
    cut('finds',id%3*330+1,id>=3?331:1,328,328,x,y,size);
  }
  function folk(i,x,y,d){
    const sx=[0,531,1005,0,535,1020][i],w=[496,464,510,522,462,508][i];
    ctx.drawImage(sprites.neighbors,sx*990/1536,i>=3?330:0,w*990/1536,318,x-d/2,y-d,d,d);
  }
  const tool=(id,x,y,d)=>cut('tools',id%4*224+1,Math.floor(id/4)*224+1,222,222,x,y,d);
  const goods=(id,x,y,d)=>cut('goods',id%2*627+2,id>=2?629:2,623,623,x,y,d);
  function target(id,x,y,w,h){
    // Preserve generous hit areas without pushing adjacent icons into each other.
    if(id==='music'||id==='book'){x=id==='music'?272:331;w=59;if(y<8){y=0;h=59;}}
    if(h<54&&['music','book','back','knob','clue0','clue1','view0','view1'].includes(id)){
      y=Math.max(0,y-(54-h)/2);h=54;
      if(w<54){x-=(54-w)/2;w=54;}
    }
    hits.push({id,x,y,w,h});
  }
  const hit=([x,y])=>hits.find(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h&&(!q.door||doorHit(q,x,y)));

  function check(x,y,r=11){
    circle(x,y,r,green,paper,1.5);
    line([[x-r*.53,y],[x-r*.09,y+r*.4],[x+r*.58,y-r*.43]],'#fff6c1',2.8);
  }

  function spill(x,y,age){
    const p=clamp(age/980);
    if(quiet||p>=1)return;
    ctx.save();ctx.globalAlpha=Math.min(1,(1-p)*5);
    for(let i=0;i<16;i++){
      const a=2.4*i;
      star(x+Math.cos(a)*p*126,y+Math.sin(a)*p*107+11*p*p,(1-p)*(6+i%6),i%2?gold:paper);
    }
    ctx.restore();
  }

  function deskStart(){return Math.round(H*.537);}
  function background(lip){
    const a=sprites.hall,w=a.width;
    // Three slices keep the counter lip and the felt stitched edge in place for every task.
    ctx.drawImage(a,0,0,w,953,0,0,W,lip+1);
    ctx.drawImage(a,0,953,w,487,0,lip,W,H-lip-110);
    ctx.drawImage(a,0,1440,w,a.height-1440,0,H-111,W,111);
    springWindow(lip);
  }
  function visitor(index,lip,x,d){
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,lip);ctx.clip();
    shade(6,2,()=>folk(index,x,lip+6,d));ctx.restore();
  }
  function customer(lip,order){
    const t=age(),shipping=s.stage==='sell',want=order==='store'||order==='snack',a=spec();
    const enter=t<380&&s.stage==='buy'&&order!=='snack'?ease(t/380):1;
    visitor(a.who,lip,99-55*(1-enter),Math.min(203,lip*.48));
    const bx=187,by=lip-150;
    if(order==='tea'&&!s.log.length){
      talk(bx-12,by-13,204,137,'茶馆 · 周师傅');
      const [one,two]=shipping?['开市曲又响了！','等你开店，我来买早点！']:
        s.stage==='clean'?['灰把喇叭堵住了。','擦掉灰，听听看。']:['茶馆少台收音机。','擦干净了我就买！'];
      text(one,277,by+43,16,ink,186);
      text(two,277,by+66,16,ink,186);
      token(224,by+97,11);
      text(shipping?'我付 50':'我出 50',292,by+97,19,rust,104);
      if(shipping)target('buyer',8,by-21,371,166);
      return;
    }
    talk(bx,by,189,117,a.shop+' · '+a.buyer);
    if(want){
      game.list(s).forEach((n,i)=>{
        const cx=bx+33+i*49;
        goods(n,cx,by+76,48);
        if(s.packed.includes(n))check(cx+14,by+92,9);
      });
      text('求购',bx+144,by+56,14,ink);
      text(money(a.base),bx+144,by+86,26,rust,75);
    }else{
      const q=job()&&!shipping?(s.stage==='choose'&&inspection?a.full:a.base):game.sale(s);
      const caption=job()&&!shipping?s.stage==='choose'&&inspection?'修好收':'原样收':order==='tea'||order==='staff'?'擦亮后，我出':'我出';
      const sold=order==='staff'?'就要这块！':order==='robot'?'就要这个！':'就要这台！';
      text(shipping?sold:caption,bx+18,by+56,16,ink,100,'left');
      type(money(q),bx+18,by+90,33,rust,700,'num','left',90);
      shade(2,2,()=>item(a.item,329,by+75,63));
      star(353,by+53,6,'#f0bc50');
    }
    if(shipping){
      target('buyer',8,by-19,371,165);
      if(pressed?.drag)shade(8,1,()=>rounded(bx-3,by-3,195,123,20,null,'#fff59f',3),'#ffda4e');
    }
  }
  function shadow(x,y,d){
    ctx.save();ctx.translate(x,y);ctx.scale(1,.18);
    const g=ctx.createRadialGradient(0,0,0,0,0,d*.67);
    g.addColorStop(0,'#170d06d9');g.addColorStop(1,'#16100400');
    circle(0,0,d*.67,g);ctx.restore();
  }
  function cloth(x,y,a,z=1){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(z,z);
    for(const [i,f] of [[3,'#864115'],[0,'#e69829'],[-5,'#ffe588']]){
      rounded(-31,-16+i,63,39,7,f,'#723b20',1.6);
    }
    for(let j=0;j<2;j++)line([[-20+j*6,-19],[-20+j*6,16]],'#1c877d',2.7);
    line([[-9,-15],[22,-15]],'#fff4c4',2.4);ctx.restore();
  }
  // A stable dust pattern avoids crawling speckles on the grille or the hands of the watch.
  const flecks=(()=>{
    let z=53;
    const random=()=>((z=Math.imul(z,1664525)+1013904223>>>0)/4294967296);
    return Array.from({length:290},(_,i)=>{
      const corner=i%4===0;
      return [corner?31+random()*38:random()*150-75,
        corner?30+random()*15:-26+Math.pow(random(),3)*42,random()*2+.5];
    });
  })();
  function dirt(x,y,d,amount){
    if(amount>=1)return;
    ctx.save();ctx.translate(x,y);ctx.scale(d/170,d/170);
    ctx.beginPath();ctx.rect(-85+amount*170,-78,172*(1-amount),155);ctx.clip();
    if(s.order==='staff'||s.stage==='assistWipe'||s.stage==='making'&&s.business.site==='shop'){circle(-15,-2,44);ctx.clip();}
    for(const [dx,dy,r] of flecks){
      ctx.fillStyle=r<1?'#46312185':'#dbc5968c';ctx.fillRect(dx,dy,r*1.35,r);
    }
    ctx.restore();
  }
  function notes(x,y,d){
    for(let k=0;k<3;k++){
      const p=quiet ? .55:(stamp/1550+k*.33)%1;
      ctx.save();ctx.globalAlpha=Math.sin(p*Math.PI);ctx.translate(x+d*.35+p*34,y-d*.15-p*60);
      ctx.rotate(.23*k-.18);text(k%2?'♫':'♪',0,0,19+k*4,'#ffe77b');ctx.restore();
    }
  }
  function orderItem(x,y,d){
    const a=age(),id=spec().item,drag=pressed?.drag;
    const staff=s.order==='staff',clean=s.stage==='clean',radio=s.order==='tea';
    const swipe=clean&&drag?clamp(Math.abs(pressed.x-pressed.from[0])/(d*.6)):0;
    const p=s.stage==='sell'?ease(clamp(a/560)):swipe;
    if(drag&&pressed.id==='item'&&(s.stage==='sell'||s.stage==='choose')){x=pressed.x;y=pressed.y;d*=.85;}
    shadow(195,y+d*.38,d*.99);
    if(s.stage==='sell')glow(x,y,d*.8,'rgba(255,206,75,.39)');
    item(id,x,y,d);
    if(clean&&radio&&introOrder()){radioDust(x,y,d);return;}
    if(radio||staff){
      dirt(x,y,d,p);
      if(clean||p<1){
        const tx=clean&&drag?pressed.x:clean?x+Math.sin(stamp/460)*d*.21:x+d*(p-.5);
        const ty=clean&&drag?pressed.y:clean?y-10+Math.cos(stamp/420)*8:y+Math.cos(stamp/270)*7;
        if(s.stage!=='buy')cloth(tx,ty,-.26,.93);
        if(clean)star(x-d*.28,y-d*.16,7+1.8*waver(230));
      }
      if(radio&&s.stage==='sell'){
        glow(x+d*.209,y-d*.038,28);notes(x,y,d);
        for(let j=0;j<3;j++){
          const q=quiet ? .5:(stamp/1150+j/3)%1;
          ctx.beginPath();ctx.arc(x-d*.289,y+d*.07,(.27+.22*q)*d,2.75,3.55);
          ctx.strokeStyle='rgba(255,230,125,'+(.85-q*.8)+')';ctx.lineWidth=2;ctx.stroke();
        }
      }
    }
    if(job()&&s.stage==='sell'&&s.fixed){
      const travel=1-p;
      const tx=x+(id===2 ? .035:.02)*d+travel*102,ty=y+.054*d+79*travel;
      if(id===2){
        if(p<1){circle(tx,ty,d*.133,'#28587580','#e5c77a',4);}
        star(tx-11,ty-7,7);
        if(a>480&&a<760)glow(tx,ty,94,'#fff9e5d4');
      }else{
        ctx.save();ctx.translate(tx,ty);ctx.rotate(p*5);tool(3,0,0,45-16*p);ctx.restore();
        star(x,y-d*.396,10,'#fff679');
      }
      spill(x,y,a);
    }
    if(s.stage==='sell'&&!drag)for(let i=0;i<4;i++)star(x+(i%2?1:-1)*d*(.42+i*.035),y+d*(.28-i*.2),
      (quiet?6:6+3*Math.sin(stamp/360+i*3)),paper);
  }
  function packet(x,y,d){
    shadow(x,y+d*.41,d);
    tool(4,x,y,d);
  }
  function counter(){
    if(s.continuous&&introOrder()&&['buy','clean','choose','sell'].includes(s.stage))return openingCounter();
    const lip=deskStart(), room=H-lip-124;
    const a=spec(),id=s.order, grocery=id==='store'||id==='snack', selling=s.stage==='sell';
    background(lip);
    const tall=id==='staff'||id==='robot';
    const y=lip+room*(s.stage==='sort' ? .516:tall ? .428:.439);
    // Tall silhouettes leave space for the caption and profit at all screen heights.
    const d=Math.min(211,room*(tall ? .63:.79));
    customer(lip,id);
    if(s.stage==='buy'&&!modal)springCat(lip);
    if(grocery&&s.stage==='sort'){
      const z=Math.min(105,room*.426);
      for(let i=0;i<4;i++){
        const n=(i*3+1+s.count)%4;
        const px=126+(i%2)*142,py=y+(i<2?-1:1)*(room*.21);
        const selected=s.packed.includes(n);
        const miss=invalid&&invalid.id===n&&stamp-invalid.at<480;
        const dx=miss?Math.sin((stamp-invalid.at)/29)*4:0;
        shadow(px,py+z*.36,104);
        ctx.save();if(selected)ctx.globalAlpha=.42;
        if(!(pressed?.drag&&pressed.id==='good'+n))goods(n,px+dx,py,z*.94);ctx.restore();
        if(selected)check(px+30,py+9,14);
        else target('good'+n,px-57,py-z*.5,114,z);
        if(miss)text('×',px+27,py-12,26,'#ff9d75');
      }
      target('basket',9,lip-168,370,160);
      if(pressed?.drag&&pressed.id.startsWith('good'))goods(+pressed.id[4],pressed.x,pressed.y,z);
      const assisted=id==='store'&&s.job===2;
      sign(195,H-60,292,54,assisted?'拖给客人，补齐另一件':'照清单拖给客人    '+s.packed.length+' / 2',17);
    }else{
      if(grocery){
        const pack=id==='snack'&&selling?ease(clamp(age()/370)):1;
        packet(pressed?.drag?pressed.x:195,pressed?.drag?pressed.y:y,d*(.48+.37*pack));
        if(pack<1)for(let i=0;i<2;i++)goods(i,195+(i?1:-1)*75*(1-pack),y-69*Math.sin(pack*Math.PI),71*(1-pack));
        if(!selling)game.list(s).forEach((n,i)=>{
          const p=id==='snack'?ease(clamp(age()/395)):1;
          goods(n,(104+(i?24:-23))*(1-p)+(195+(i?1:-1)*79)*p,y-26*p-38*Math.sin(p*Math.PI),75);
        });
      }else orderItem(195,y,d);
      if(id==='staff'&&s.job!==2){
        const cx=63,cy=lip+48;
        circle(cx,cy,36,'#ffdc92',paper,2);
        ctx.save();circle(cx,cy,35);ctx.clip();folk(1,cx,cy+37,71);ctx.restore();
        sign(cx,cy+41,90,26,selling?'已擦亮':'小满代擦',13);
      }
      if(s.stage==='buy'){
        if(job()){
          const label=s.parts?'修好可卖 '+money(a.full):'零件用完了 · 原样卖';
          sign(195,lip+5,187,31,label,15);
        }else if(id==='store')sign(195,lip+4,148,31,'一箱两件',15);
        target('item',53,lip+6,284,room-6);
        matNote(lip+room*.835,grocery?'点货箱进货':introOrder()?'点旧货，花 '+a.buy+' 收下':'点物品收下');
        actionBar('buy',grocery?'进货':'收下',-a.buy,job()&&s.parts?'修好赚 '+(a.full-a.buy):'能赚 '+(a.base-a.buy));
  
      }else if(s.stage==='clean'){
        target('item',54,lip+5,282,room-6);
        if(introOrder()){
          matNote(lip+room*.835,'横着擦过三个亮圈',true);
          polishBand();
        }else{
          matNote(lip+room*.835,'左右擦亮',true);
          ticket(H-72,'横着擦干净再卖',0);
        }
      }else if(s.stage==='choose'&&introOrder()){
        openingChoice(a,lip);
      }else if(s.stage==='choose'){
        sign(195,lip+5,210,32,s.day===1&&s.opened.length===1?'只剩一枚零件':'零件 ×1',15);
        target('buyer',10,lip-176,366,168);
        target('item',62,lip+24,266,room-25);
        matNote(lip+room*.835,'点物件修 · 点人卖');
        objectChoice('raw',103,H-63,'原卖',a.base-a.buy,(x,y,d)=>portrait(a.who,x,y,d));
        objectChoice('fix',290,H-63,a.job,a.full-a.buy,(x,y,d)=>tool(3,x,y,d));
      }else if(selling){
        target('item',58,lip+8,274,room-10);
        const value=game.sale(s);
        if(!pressed?.drag){
          matNote(lip+room*.835,'把物品拖给顾客');
          risingArrows(306,lip+29);
          if(stamp-tryAt<1850)sign(195,lip,240,33,'按住物品，拖给'+a.buyer,16,rust);
  
        }
        ticket(H-73,'上拖交货 · 净赚 '+(value-a.buy),value);
      }
    }
    if(introOrder()){firstHeader();return;}
    hud(s.day>1?dayTitle():grocery?'河街杂货摊':'我的破烂小店');
    if(game.canReturn(s))button('back',12,69,84,42,'回街上','beige',-1,15);
    if(s.day===3&&!s.done&&s.job)floatingText((id==='staff'?'1 / 2　':'2 / 2　')+(s.job===1?'小满负责擦货':'小满负责配货'),101);
    if(s.stage!=='sort'&&s.stage!=='choose'&&s.stage!=='clean'&&age()<660&&fx?.id==='buy'){
      const p=clamp(age()/660);
      ctx.save();ctx.globalAlpha=1-p;
      text('−'+money(a.buy),229,84+p*30,24,'#43190c');
      text('−'+money(a.buy),229,82+p*30,24,'#ffdf8a');ctx.restore();
    }
  }

  // The week is advanced by decisions, never the local clock.
  const tasks=['','开张','茶馆回礼','小满上工','消暑货架','夜市鉴宝','张灯留影','河灯会','旧电视','桥头开店','小满当班','一根发条','夜船寻壶','挂招牌','开业夜','找渡船','配齿轮','茶馆送行','老照片','试船铃','装船','首航'];
  const signed=v=>(v<0?'−':v>0?'+':'')+money(Math.abs(v));
  const has=id=>s.unlocks.includes(id);
  const isDusk=()=>['auction','rostrum','relic','festival','summary','seats','cord','screening','kettle','bidding','teaTray'].includes(s.stage)||
    (s.stage==='voyage'&&s.day===21)||(s.stage==='map'&&[5,7,12,14,21].includes(s.day))||(s.stage==='install'&&s.project==='lantern');
  const waver=(speed=450)=>quiet?0:Math.sin(stamp/speed);
  const unit=(n,x,y,d)=>cut('pots',(n%2)*627+1,n>1?628:1,625,625,x,y,d);
  const object=(n,x,y,d)=>cut('objects',n%3*326+1,Math.floor(n/3)*326+1,323,322,x,y,d);
  const accents=['#135341','#772333','#7c3620'];
  const dayTitle=()=>s.day<=21?'第'+s.day+'天 · '+tasks[s.day]:'第'+s.day+'天 · '+(empireDayNames[s.empire.day-22]||'小镇');
  function nav(title=dayTitle()){
    hud(title);
    button('back',12,69,82,42,s.stage==='pot'?'返回':'回街上','beige',-1,15);
  }
  function panelFloor(y){
    rounded(0,y,W,H-y+1,0,grad(y,H-y,'#10483e','#0c342f'));
    line([[0,y],[390,y]],'#ffdf9e',2);
    for(const x of [0,W])for(let i=0;i<3;i++)wave(x,H+8-i*15,38,'#f4cea127');
  }
  function floatingText(label,y,max=345){
    const w=Math.min(max,label.length*16+48);
    rounded((W-w)/2,y-17,w,34,16,'#2b170fe8','#e9b35f',1.4);
    text(label,195,y,15,paper,w-15);
  }
  // Returning customers come to the same counter; the two jobs are illustrated on the felt.
  function request(who,name,caption,lip,icon){
    visitor(who,lip,93,Math.min(188,lip*.48));
    const y=lip-162;
    talk(178,y,197,124,name);
    text(caption,276,y+(icon?55:80),icon?15:17,ink,176);
    if(icon)icon(276,y+92);
  }
  function twoJobs(left,right,lip){
    const h=H-124-lip, cy=lip+h*.47;
    [left,right].forEach(([id,label,caption,paint],i)=>{
      const x=104+i*182, d=Math.min(147,h*.70);
      if(pressed?.id===id)glow(x,cy,97);
      shadow(x,cy+h*.235,125);paint(x,cy,d);
      text(label,x,lip+h*.843,18,paper,153);
      text(caption,x,H-65,16,'#ffedb9',162);
      target(id,x-86,lip+17,172,H-lip-33);
    });
    line([[195,lip+33],[195,H-156]],'#f6deb456',1);
  }
  function teaRoom(){
    const lip=deskStart();background(lip);nav();
    request(0,'茶馆 · 周师傅',s.milestones.breakfast?'早点我吃过啦，茶馆还缺…':'曲子一响，茶客就来了！',lip,(x,y)=>{item(0,x,y,48);notes(x+10,y,45);});
    twoJobs(['snack','送茶点','添一桌茶座',(x,y,d)=>{goods(0,x-23,y,d*.73);goods(1,x+24,y+12,d*.68);}],
      ['pot','淘茶壶','留一把老壶',(x,y,d)=>unit(0,x,y,d)],lip);
    sign(195,lip,202,32,'点一件 · 净赚 ¥60',15);
  }
  function pots(){
    const lip=deskStart(), q=game.pots(s),cy=(lip+H-117)/2;
    background(lip);nav('第2天 · 寻老壶');
    const p=fx?.id==='pot'?ease(clamp(age()/360)):1;
    request(0,'周师傅','找花纹一样的壶',lip,(x,y)=>unit(q.target,x+(286-x)*(1-p),y-2+(lip+(H-lip-124)*.47-y+2)*(1-p),132-60*p));
    q.options.forEach((n,i)=>{
      const x=75+i*120,miss=invalid&&invalid.pot===i&&stamp-invalid.at<490;
      ctx.save();ctx.globalAlpha=p;
      shadow(x,cy+47,100);
      if(!(pressed?.drag&&pressed.id==='pot'+i))unit(n,x+(miss&&!quiet?6*Math.sin(stamp/27):0),cy+36*(1-p),110);
      ctx.restore();
      if(miss)sign(x,cy+52,94,29,'再瞧瞧',14,'#8a291b');
      target('pot'+i,x-57,cy-66,114,132);
    });
    target('zhou',8,lip-182,374,175);
    if(pressed?.drag&&/^pot[0-2]$/.test(pressed.id))unit(q.options[+pressed.id[3]],pressed.x,pressed.y,105);
    sign(195,H-61,274,49,'把同款茶壶拖给周师傅',18);
  }
  function assign(){
    const lip=deskStart();background(lip);nav();
    request(1,'小满','今天我先来旧铺帮个忙。',lip,(x,y)=>tool(9,x,y,53));
    twoJobs(['job1','帮擦货','手表自动擦亮',(x,y,d)=>{item(5,x,y,d);cloth(x+32,y+29,-.18,.72);}],
      ['job2','帮配货','先替你拣一件',(x,y,d)=>{tool(4,x,y,d*.95);goods(2,x+26,y-29,d*.61);}],lip);
    sign(195,lip,240,32,'点一件交给小满 · 今日帮忙',15);
    if(pressed?.id==='helper'&&pressed.drag){
      const {x,y}=pressed;circle(x,y,42,'#ffd175',paper,2);
      ctx.save();circle(x,y,39);ctx.clip();folk(1,x,y+41,82);ctx.restore();
    }
    target('helper',6,lip-164,164,161);
  }
  function shelf(){
    const lip=Math.round(H*.446),h=H-lip-127,center=lip+h*.50;
    background(lip);nav();
    request(5,'桂奶奶','天热，想买这两样',lip,(x,y)=>{
      game.demand.forEach((n,i)=>goods(n,x-35+i*70,y-2,54));
    });
    sign(195,lip,238,31,'选两种上架 · 每种 ¥10',15);
    for(let n=0;n<4;n++){
      const x=119+(n%2)*152,y=center+(n<2?-1:1)*h*.193;
      const d=Math.min(78,h*.23),half=h*.165,on=s.shelf.includes(n);
      const miss=invalid?.id===n&&stamp-invalid.at<400;
      rounded(x-65,y-half,130,half*2,14,on?paper:'#072e2955',on?'#f0ca7d':'#f4dbb663',1.35);
      goods(n,x+(miss?4*Math.sin(stamp*.05):0),y-half*.18,d);
      text(game.goods[n],x,y+half*.66,15,on?green:paper);
      if(on)check(x+43,y-half+16,11);
      target('good'+n,x-65,y-half,130,half*2);
    }
    const net=s.shelf.filter(i=>game.demand.includes(i)).length*35-20;
    if(s.shelf.length===2){
      rounded(16,H-91,102,66,13,paper);
      text('预计净收',67,H-73,14,ink);
      text(signed(net),67,H-46,20,net<0?rust:green,96);
      button('confirm',132,H-89,242,60,'上架 −¥20','gold');
    }else sign(195,H-61,240,48,'已选 '+s.shelf.length+' / 2   ·   再点可撤',16);
  }
  // Front and reverse drawing uses exactly the same V6 ceramic surface.
  let showing=0,flipAt=-Infinity,flipFrom=0;
  const sweep=(p,x)=>clamp((x-p.from[0])/120,-1,1);
  function turnBottle(p,x){
    const delta=sweep(p,x),previous=showing;
    if(Math.abs(delta)>.34)showing=1-previous;
    // Continue towards the closest orientation instead of unwinding the last swipe.
    const current=previous+delta;
    flipFrom=current-2*Math.round((current-showing)/2);
    flipAt=now();music.cue('tap');nextFrame();
  }
  function inspectLot(){
    const floor=H-233,d=Math.min(340,floor*.754-84),bottom=floor*.754;
    ctx.drawImage(sprites.bench,0,0,W,floor+1);
    const p=quiet?1:ease(clamp((stamp-flipAt)/420));
    const turning=pressed?.id==='turn'&&pressed.drag;
    const side=turning?showing+sweep(pressed,pressed.x):flipFrom+(showing-flipFrom)*p;
    const angle=side*Math.PI;
    shadow(195,bottom+2,d*.6);
    ctx.save();ctx.translate(195,bottom-d);
    AntiqueModel.paint(ctx,{objects:sprites.faceA,reverse:sprites.faceB},0,angle,d);
    ctx.restore();
    nav();
    button('skip',296,65,82,50,'不接','beige',-1,15);
    if(s.returned)floatingText('余货回款 +'+money(s.returned),89,186);
    const lot=game.lot(s);
    const px=195+(showing?-.128:.124)*d,py=bottom-(showing ? .32 : .39)*d;
    target('turn',195-d*.31,bottom-.875*d,d*.62,d*.875);
    if(p===1&&!turning){
      circle(px,py,15,'#62381e95','#ffe8a2',1.6);
      if(s.clues.includes(showing))check(px,py,11);
      else star(px,py,11+2*waver(220));
    }
    panelFloor(floor);
    sign(195,floor,244,34,s.clues.length===2?'线索不保证真伪':'横划转瓶 · 点瓶身看线索',16,'#712e1c');
    for(let i=0;i<2;i++){
      const x=16+i*184,seen=s.clues.includes(i);
      rounded(x,floor+30,174,52,12,seen?paper:'#0b302b',showing===i?gold:'#ca9559',2);
      tool(0,x+24,floor+56,32);
      text(seen?lot.clues[i]:i?'翻看背面':'查看正面',x+103,floor+56,16,seen?green:paper,120);
      target(seen?'view'+i:'clue'+i,x,floor+30,174,52);
    }
    auctionTools(H-78,lot.maxLoss);
  }

  function project(){
    const lip=deskStart();
    background(lip);nav();
    request(2,'阿远','灯会前，帮哪家？',lip,(x,y)=>unit(3,x,y,62));
    twoJobs(['lens','装镜头','照相馆 · 留影',(x,y,d)=>item(2,x,y,d)],
      ['lantern','挂灯笼','茶馆 · 亮灯',(x,y,d)=>goods(3,x,y,d)],lip);
    sign(195,lip,212,34,'点一件 · 酬谢 ¥90',16);
  }
  function pin(x,y,n,id,done){
    if(done){
      if(fx?.id===id)spill(x,y,age());
      check(x,y,13);
      return;
    }
    glow(x,y,34);
    circle(x,y,20,'#5e2417',gold,2.4);
    circle(x,y,16,'#ffde89',paper,1.2);
    text(n+1,x,y+1,19,ink);
    circle(x,y,24+2*waver(185),null,'#fff2bbbd',1.5);
    target(id,x-29,y-29,58,58);
  }
  function install(){
    const lantern=s.project==='lantern',n=s.spots.length;
    if(lantern){
      const h=H-121;
      ctx.drawImage(sprites.dusk,0,0,623,765,0,0,W,h+4);
      oldRail(0,0,W*1086/623,(h+4)*1448/765,true);
      ctx.fillStyle=grad(0,184,'#121832b0','#11193100');ctx.fillRect(0,0,390,184);
      line([[0,h*.34],[100,h*.395],[190,h*.411],[280,h*.395],[390,h*.34]],'#5c3318',3);
      for(let i=0;i<3;i++){
        const x=76+i*119,y=h*(i===1 ? .41:.38)+53;
        const done=s.spots.includes(i);
        if(done)glow(x,y,81,'#ffbf36d0');
        ctx.save();ctx.translate(x,y-55);ctx.rotate(waver(460+i*100)*.05);
        if(!done){ctx.globalAlpha=.47;ctx.filter='grayscale(.95)';}
        goods(3,0,55,113);ctx.restore();
        pin(x,y+(done?42:0),i,'spot'+i,done);
      }
    }else{
      const lip=Math.round(H*.435),cy=(lip+H-121)/2;
      background(lip);
      request(2,'照相馆 · 阿远','装好镜头，一起合影！',lip,(x,y)=>item(2,x,y,58));
      const d=Math.min(329,H-lip-84);
      shadow(195,cy+.316*d,166);item(2,195,cy,d);
      for(let i=0;i<3;i++){
        const a=i*tau/3-.65;
        const x=195+d*(.034+.155*Math.cos(a)),y=cy+d*(.051+.155*Math.sin(a));
        pin(x,y,i,'spot'+i,s.spots.includes(i));
      }
    }
    hud('第6天 · '+(lantern?'挂灯笼':'装镜头'));
    panelFloor(H-119);
    sign(195,H-120,122,34,n+' / 3',17,'#843a1e');
    text(lantern?'点亮三个灯笼':'点三处，扣紧镜头',195,H-59,21,paper,324);
  }
  const route=[[.63,.16],[.545,.37],[.452,.539],[.593,.673],[.816,.889]];
  function flowers(y,h,interactive){
    for(let i=0;i<5;i++){
      const [u,v]=route[i],x=W*u,b=y+h*v+2*waver(630+i*73);
      const done=!interactive||s.lit.includes(i);
      const d=interactive?76:49;
      if(done){
        const appear=fx?.id==='light'+i?ease(clamp(age()/400)):1;
        glow(x,b,d*1.04,'rgba(255,202,55,.80)');
        unit(3,x,b,d*(.75+appear*.25));
        star(x,b-6,8+3*waver(400),'#fffec8');
        if(appear<1)spill(x,b,age());
        for(let k=0;k<4;k++){
          const py=(quiet ? .5:((stamp+i*316+k*487)%1910)/1910);
          star(x+Math.sin(k*3.9+py)*23,b-17-py*61,4*Math.sin(py*Math.PI),gold);
        }
      }else{
        ctx.save();ctx.filter='grayscale(.8) brightness(.53)';unit(3,x,b,d);ctx.restore();
        pin(x,b,i,'light'+i,false);
      }
    }
  }
  function skyBurst(x,y,r,offset){
    if(quiet)return;
    const p=((stamp+offset)%2140)/2140;
    if(p>.79)return;
    ctx.save();ctx.globalAlpha=clamp((.79-p)*2.1);
    const dist=r*(1-Math.pow(1-p,4));
    for(let n=0;n<31;n++){
      const a=n*tau/31,dx=Math.cos(a)*dist,dy=Math.sin(a)*dist;
      const xx=x+dx,yy=y+dy+p*p*40;
      const tint=['#ffcf60','#ff928e','#fff7bd'][n%3];
      line([[x+.90*dx,y+.9*dy+p*p*38],[xx,yy]],tint,1.45);
      star(xx,yy,n%3?2.1:3.8,tint);
    }
    ctx.restore();
  }
  function riverFestival(){
    const h=H-132,c=s.lit.length;
    ctx.drawImage(sprites.dusk,0,0,390,h+2);
    springWater(0,h,true);
    oldRail(0,0,W,h+2,true);
    ctx.fillStyle='rgba(7,12,52,'+(.46-c*.092)+')';ctx.fillRect(0,0,W,h+2);
    if(has('lantern'))strings(68);
    flowers(0,h,true);
    if(c===5){skyBurst(110,142,83,0);skyBurst(297,265,68,910);}
    hud('第7天 · 河灯会');
    button('back',12,69,82,42,'回街上','beige',-1,15);
    panelFloor(h);sign(195,h,190,36,'放河灯  '+c+' / 5',18,'#86311c');
    if(c===5)button('celebrate',34,H-90,322,62,'放河灯 · 看合影','gold',-1,21);
    else {
      for(let i=0;i<5;i++){
        ctx.save();if(!s.lit.includes(i))ctx.globalAlpha=.36;unit(3,123+36*i,h+47,34);ctx.restore();
      }
      text('点一盏，或沿河划亮五盏灯',195,h+91,18,paper,324);
    }
  }
  function strings(y){
    line([[0,y],[106,y+32],[195,y+43],[289,y+32],[390,y]],ink,2.4);
    for(let i=0;i<6;i++){
      const x=25+i*68,cy=y+20+42*Math.sin((.5+i)*Math.PI/6);
      glow(x,cy,42);object(3,x,cy,53);
    }
  }
  function summary(){
    const base=H-234;
    ctx.drawImage(sprites.dusk,0,0,390,base+18);
    oldRail(0,0,W,base+18,true);
    ctx.fillStyle=grad(0,180,'#1d144499','#1d144400');ctx.fillRect(0,0,W,180);
    flowers(0,base,false);
    skyBurst(88,base*.32,73,150);skyBurst(302,base*.3,81,1140);
    if(has('lantern'))strings(62);
    sign(195,44,250,50,'河街 · 七日留影',23,'#7e271e');
    const yy=base-36;
    const photoTop=yy-129;
    trans(302,photoTop-72,-.12,()=>oldDockPrint(0,0,118));
    shade(4,2,()=>type('阿远翻出了旧照',113,photoTop-80,19,paper,700,'kai'));
    sign(119,photoTop-44,208,32,'老渡船！去找旧录像。',14);
    rounded(17,yy-129,356,164,7,'#fff1c6','#762c18',3);
    ctx.save();ctx.beginPath();ctx.rect(25,yy-120,340,119);ctx.clip();
    ctx.drawImage(sprites.dusk,135,440,856,440,23,yy-120,346,160);
    oldRail(23-135*346/856,yy-280,1086*346/856,1448*160/440,true);
    for(const [n,x,b,d] of [[0,65,yy-15,90],[2,160,yy-22,97],[3,242,yy-15,95],[5,322,yy-14,90],
      [1,128,yy+12,98],[4,265,yy+12,91]])folk(n,x,b,d);
    if(has('pot'))unit(game.pots(s).target,195,yy-28,64);
    else{goods(0,183,yy-27,52);goods(1,211,yy-19,43);}
    ctx.restore();
    text('周师傅和街坊们  ·  '+(has('lens')?'照相馆合影':'茶馆灯下合影'),195,yy+14,15,ink,310);
    panelFloor(base);sign(195,base+5,165,34,'本周小账',17,'#793724');
    const endCash=s.history.find(v=>v.day===7)?.cash??s.cash;
    const total=endCash-60;
    for(const [i,title,value] of [[0,'节日结余',money(endCash)],[1,'点亮店铺','3 / 3'],[2,'现金变化',signed(total)]]){
      const x=71+i*124;
      text(title,x,base+53,14,paper);text(value,x,base+82,23,gold,113);
    }
    if(modal==='photo')text('明早，桥头有人卖旧电视',195,base+122,16,paper,340);
    else{
      sign(195,base+121,229,38,'七盏全亮 · 看心愿册  ›',17,'#882e1a');
      target('wishBook',70,base+93,250,54);
    }
    if(modal==='photo')button('closePhoto',28,H-88,334,62,'返回小店','gold',11);
    else button('next',28,H-88,334,62,'第二章 · 今晚桥头见','gold',-1,21);
    if(age()<740&&has('lens')){
      ctx.fillStyle='rgba(255,251,220,'+.85*(1-clamp(age()/520))+')';ctx.fillRect(0,0,W,H);
    }
  }
  // BRIDGE_SCENES
  // RIVER_MAP
  // WHARF_SCENES
  // MARKET_SCENES
  // WORKBENCH
  // COUNTERS
  // RANKS_UI
  // GUILD_UI
  // GROWTH_UI
  // DISTRICTS
  // WAYFINDER

  function auction(){
    const h=H-190;
    ctx.drawImage(sprites.rostrum,0,0,W,H);
    const pair=s.stage==='bidding';
    const risk=(s.stage==='rostrum'||pair)&&s.mode==='buyout';
    const lot=pair?game.kettleLot(s):game.lot(s);
    hud((risk?'自营竞拍 ':'古董代拍 ')+(s.round+1)+'/3');
    const d=Math.min(H*.31,244);
    if(pair){
      shadow(195,H*.56,205);unit(game.pots(s).target,195,H*.563-d*.44,d);
    }else if(s.stage==='rostrum'){
      ctx.save();ctx.translate(195,H*.563-d);
      AntiqueModel.paint(ctx,{objects:sprites.faceA,reverse:sprites.faceB},0,0,d);
      ctx.restore();
    }else cut('objects',60,0,214,318,195,H*.563-d*.5,d);
    for(let i=0;i<3;i++)star(195+Math.cos(i*2.27)*d*.36,H*.423+Math.sin(i*2.27)*d*.33,quiet?5:5+2*Math.sin(stamp*.006+i));
    sign(195,H*.594,220,32,(risk?(lot.real?'真品 · ':'仿品 · '):'')+(pair?'桥头老壶':'青花牡丹瓶'),16,'#64281c');
    rounded(17,h-26,356,121,18,'#2b1415e8','#eeb469',2);
    const amount=game.offer(s);
    const buyer=(s.round*2+s.count)%6;
    circle(70,h+30,35,'#ffda8c',paper);
    ctx.save();circle(70,h+30,34);ctx.clip();folk(buyer,70,h+69,71);ctx.restore();
    text('出价',169,h+4,15,paper);
    text(money(amount),169,h+36,30,gold);
    const net=risk?amount-80:Math.round(amount*.2);
    text(risk?'本单盈亏':'佣金 20%',291,h+4,15,paper);
    text(signed(net),291,h+36,26,net>=0?'#c0f9c2':'#ffad88');
    text(s.round<2?'换人后，上一口价作废':'最后一口价',195,h+75,15,paper);
    if(s.stage==='auction')button('leave',14,73,92,44,'回街上','beige',-1,16);
    if(s.round<2){
      const nextBuyer=((s.round+1)*2+s.count)%6;
      portrait(nextBuyer,59,H-51,53);
      text('换人',121,H-51,17,paper,62);
      target('wait',14,H-91,148,78);
    }
    const px=s.round<2?258:187;
    glow(px-30,H-51,41);
    trans(px-30,H-51,-.1+waver(470)*.08,()=>tool(7,0,0,70));
    text('落槌',px+36,H-51,21,paper,68);
    target('hammer',px-80,H-91,170,80);
  }
  function settings(){
    hits=[];
    rounded(0,0,W,H,0,'#1410089e');
    const y=(H-454)*.5;
    rounded(18,y+6,354,454,23,'#51271d',ink,2);
    rounded(18,y,354,454,23,paper,ink,2.5);
    rounded(24,y+6,342,442,18,null,'#bc8448',1.6);
    const book=modal==='book',broken=modal==='broken';
    sign(195,y+8,202,47,book?'掌柜账本':broken?'进度无法读取':'重新试营业？',20);
    if(book){
      const profit=s.log.reduce((n,l)=>n+l.profit,0);
      text('累计净赚',67,y+65,16);
      text(signed(profit),164,y+65,23,green,97);
      if(game.eastIncome(s)){
        sign(289,y+64,113,34,'每晚 +'+game.eastIncome(s)+' ›',15);
        target('earnings',230,y+39,118,50);
      }else text(s.continuous?game.rank(s).title:'第 '+s.day+' 天',285,y+65,15,ink,115);
      line([[39,y+89],[351,y+89]],'#cda865',1.3);
      if(!s.log.length)text('卖出第一件，看看赚了多少',195,y+169,17);
      s.log.slice(-3).reverse().forEach((r,i)=>{
        const cy=y+119+i*48;
        const a=game.catalog[r.id];
        if(r.id==='collect')token(59,cy,17);
        else if(/^train|^route[0-5]$|^leagueHire/.test(r.id)&&/\d$/.test(r.id))chiefPortrait(+r.id.slice(-1),59,cy,39);
        else if(r.job||r.id.startsWith('make'))workArt(r.job||r.id,59,cy,43);
        else if(r.site)shopEmblem(r.site,59,cy,43);
        else if(r.id==='night'||r.hammer)tool(7,59,cy,39);
        else if(r.id==='tvKeep'||r.id==='tvSell'||r.id==='screening')item(3,59,cy,41);
        else if(r.id.startsWith('watch')||r.id==='repair')item(5,59,cy,41);
        else if(r.id==='windSale'||r.id==='windWindow'||r.id==='collector')item(1,59,cy,41);
        else if(r.id==='nightOrder'||r.id==='grocery')goods(1,59,cy,41);
        else if(r.id==='store'||r.id==='snack')tool(4,59,cy,39);
        else if(Number.isInteger(a?.item))item(a.item,59,cy,40);
        else if(r.id==='pot')unit(game.pots(s).target,59,cy,40);
        else if(r.id==='festival')unit(3,59,cy,40);
        else tool(8,59,cy,40);
        text(r.id==='night'?'代拍佣金':a?.name||'河街订单',92,cy,16,ink,94,'left');
        text(r.hammer?'落槌 '+r.hammer:r.paid+' → '+r.got,231,cy,15,ink,91);
        text((r.profit>=0?'+':'')+r.profit,342,cy,19,r.profit>=0?green:'#a9351f',59,'right');
      });
      if(s.continuous){
        const income=game.guild(s,Date.now());
        text('自营交货 '+s.guild.d10.deliveries+' 单 · 开张 '+s.milestones.ownSites.length+' 家',195,y+255,16,green,304);
        text('全镇每分 +'+income.rate+'  ·  待收 '+income.amount+' / '+income.cap,195,y+309,16,rust,304);
      }else if(s.day>7){
        const second=s.bridge?.balance!=null;
        button('photo',second?34:100,y+237,second?154:190,43,'河灯会合影','jade',-1,16);
        if(second)button('memory',201,y+237,154,43,'桥头放映夜','jade',-1,16);
      }else text('第'+s.day+'天 · 今日现金变化 '+signed(game.net(s)),195,y+259,15,'#835632');
      if(!s.continuous&&s.empire.ending){
        button('voyagePhoto',34,y+294,154,47,'渡船首航','light',-1,16);
        button('marketPhoto',201,y+294,154,47,'小镇留影','light',-1,16);
      }else if(!s.continuous&&s.wharf?.ending)button('voyagePhoto',39,y+294,312,47,'渡船首航 · '+s.wharf.ending,'light',-1,17);
      else if(!s.continuous){
        const part=Math.min(3,Math.ceil(s.day/7));
        const count=Math.min(21,s.day-(s.done?0:1));
        for(let i=0;i<21;i++){
          const x=52+i*14+Math.floor(i/7)*4;
          circle(x,y+328,4.5,i<count?green:i===count?rust:'#dbc8a1');
        }
        text(['','第一章 · 河灯会','第二章 · 今晚桥头见','第三章 · 渡船回来了'][part],195,y+300,16,green);
      }
      button('reset',38,y+362,130,56,'重新开始','beige',-1,17);
      button('resume',184,y+362,166,56,'继续经营','jade');
    }else{
      tool(8,195,y+133,115);
      text(broken?'当前存档无法读取':'从收音机这一单重新开始？',195,y+225,18);
      text('确定后会替换当前经营进度',195,y+259,15,'#855229');
      button('resume',38,y+318,146,56,broken?'只读试玩':'取消','jade');
      button('restart',202,y+318,148,56,'重新开始','gold',-1,17);
    }
  }
  function render(){
    if(!ready||document.hidden)return;
    if(s.stage!=='making'&&s.stage!=='customer')roomBuffer=null;
    stamp=now();hits=[];
    ctx.setTransform(scale,0,0,scale,0,0);
    // No transparent seam or residual controls when changing scenes.
    ctx.fillStyle=green;ctx.fillRect(0,0,W,H);
    ctx.lineCap='round';ctx.lineJoin='round';
    const drawScene={map,voyage,eastStory:marketScene,crafts:craftCounter,making:workScene,customer:workScene,teaRoom,pot:pots,job:assign,shelf,relic:inspectLot,auction,rostrum:auction,project,install,festival:riverFestival,summary};
    const chamber=chamberOpen();
    const management=modal==='convoy'||modal==='freight'||modal==='equipment'||modal==='guild'||modal==='routes'||modal==='guildSign';
    if(!chamber&&!management&&modal!=='facade'&&modal!=='fleet')(drawScene[s.stage]||bridgeScenes[s.stage]||counter)();
    if(modal==='photo'){hits=[];summary();}
    else if(modal==='memory'){hits=[];screening();}
    else if(modal==='voyagePhoto'){hits=[];voyageEnding();}
    else if(modal==='marketPhoto'){hits=[];marketEnding();}
    else if(modal==='convoy')convoyPage();
    else if(modal==='freight')freightPage();
    else if(chamber)chamberPage();
    else if(modal==='equipment')equipmentPage();
    else if(management)guildRender();
    else if(modal==='facade')facadePage();
    else if(modal==='fleet')portPage();
    else if(modal==='rank')rankPage();
    else if(modal==='stall')stallPage();
    else if(modal==='earnings')earningsPage();
    else if(modal==='bunTools'||modal==='bunQuote')bunSheet();
    else if(modal==='contract')contractPage();
    else if(modal==='roster')rosterPage();
    else if(modal==='watchView')watchView();
    else if(modal==='wishBook')wishSheet();
    else if(modal==='road')roadPage();
    else if(modal==='businessHub')businessHub();
    else if(modal==='dLedger')dLedger();
    else if(modal)settings();
    if(s.stage!=='map'&&!modal)morningFlight();
    if(!modal&&pressed?.drag&&pressed.id==='hangGift'){
      const [x,y]=pointOf('bun');
      glow(x,y,91,'#ffea848e');giftIcon(game.gift(s).source,pressed.x,pressed.y,71);
    }
    if(!service&&!modal&&!locked&&!promenade&&!bunAtDesk()){storySound();animateGuide();showPromotion();}
    if(diskError||locked&&!modal)sign(195,92,298,36,locked?'只读试玩 · 保留原记录':'进度未保存，下次操作时重试',14,'#973719');
  }
  // Coalesce movement only. A release still changes the order and paints immediately.
  let movePending=false,roomBuffer;
  function paintMove(){
    if(movePending)return;
    movePending=true;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(nextFrame);
  }
  function workRoom(key,lip){
    const hold=pressed&&!modal&&(s.stage==='making'||s.stage==='customer');
    if(hold&&pressed.room===s&&roomBuffer){
      ctx.drawImage(roomBuffer,0,55,W,roomBuffer.height/scale);
      return;
    }
    shopFloor(key,0,55,W,lip-54,game.guild(s,Date.now()));
    if(!hold)return;
    const w=canvas.width,h=Math.ceil((lip-54)*scale);
    if(!roomBuffer)roomBuffer=document.createElement('canvas');
    if(roomBuffer.width!==w||roomBuffer.height!==h){roomBuffer.width=w;roomBuffer.height=h;}
    roomBuffer.getContext('2d').drawImage(canvas,0,55*scale,w,h,0,0,w,h);
    pressed.room=s;
  }
  function idleFrame(){
    // Keep scenery alive between trades without redrawing the whole counter on every refresh.
    if(!document.hidden&&!pressed&&now()-stamp<(quiet?280:40))raf=requestAnimationFrame(idleFrame);
    else nextFrame();
  }
  function nextFrame(){
    movePending=false;
    cancelAnimationFrame(raf);render();
    const live=bunAtDesk()||(s.stage==='map'||s.stage==='crafts'&&s.business.site==='bun'&&!s.business.staff.bun)&&s.milestones.ownSites.length>0;
    const moneyView=s.continuous&&['road','dLedger','contract','book','watchView','routes','guild'].includes(modal);
    const loop=moneyView||(!quiet||live)&&(!modal||modal==='watchView'&&!quiet||modal==='convoy'||modal==='freight'||modal==='equipment'||chamberOpen()||modal==='facade'||modal==='fleet'||modal==='guild'||modal==='routes'||modal==='photo'||modal==='memory'||modal==='voyagePhoto'||modal==='marketPhoto')&&(age()<1450||
      (['buy','choose','sort','teaRoom','pot','job','shelf','project','install',
        'clean','sell','map','voyage','eastStory','crafts','making','customer','auction','festival','rostrum','summary'].includes(s.stage))||
      !!bridgeScenes[s.stage]||s.stage==='relic'||modal==='photo'||modal==='memory'||modal==='voyagePhoto'||modal==='marketPhoto');
    const feedback=(modal==='road'&&!quiet&&stamp-roadStart<5450)||(invalid&&stamp-invalid.at<500)||(modal==='equipment'&&stamp-rackTime<2100);
    if(ready&&!document.hidden&&(loop||feedback)){
      const idle=(!feedback||quiet)&&!pressed&&age()>1450&&s.stage!=='relic';
      raf=requestAnimationFrame(idle?idleFrame:nextFrame);
    }
  }
  function fit(){
    const cs=getComputedStyle(document.body);
    const avail=document.body.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
    const width=Math.min(innerWidth,avail*W/675,510);
    H=Math.min(880,Math.round(avail*W/width));
    scale=width/W*clamp(devicePixelRatio||1,2,2.5);
    canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
    canvas.style.width=width+'px';canvas.style.height=width*H/W+'px';
    releaseTouches();constrainCamera();pressed=null;syncParcel();nextFrame();
  }
  function local(ev){
    const r=canvas.getBoundingClientRect();
    return [(ev.clientX-r.x)*W/r.width,(ev.clientY-r.y)*H/r.height];
  }
  // An entry tap must never become the confirmation for the next sheet.
  // The origin stays fixed through collection, backgrounding and redraws.
  let sheetOrigin=-1;
  function sheetTop(height,row,span,pref=(H-height)/2){
    if(sheetOrigin<pref+row-16||sheetOrigin>pref+row+span+16)return pref;
    const above=sheetOrigin-row-span-16;
    return above>=12?above:Math.min(sheetOrigin-row+16,H-height-12);
  }
  function act(id){
    try{applyAction(id);}
    finally{syncParcel();}
  }
  function applyAction(id){
    if(bunAction(id)||deskAction(id)||shiftAction(id)||serviceAction(id))return;
    if(roadAction(id)||watchAction(id)||wishDispatch(id)||openingAction(id)||firstShopAction(id)||lifeAction(id)||convoyAction(id)||freightAction(id)||equipmentAction(id)||chamberAction(id)||growthAction(id)||guildAction(id)||rankAction(id)||worldAction(id)||counterAction(id))return;
    const contractFromMap=id==='offerShop'&&s.stage==='map'&&focus;
    if(contractFromMap)id=focus;
    if(modal==='stall'&&id!=='resume')modal='';
    if(s.stage==='map'&&id==='again'&&last()?.site)id=last().site;
    if(s.stage==='map'&&id==='goalShop')id=nextPurchase()?.id||'';
    if(id==='signContract'){
      if(modal!=='contract'||!contractId||!contractReady())return;
      id=contractId;modal='';
    }else if(modal==='roster'&&id!=='resume')modal='';
    if(id==='item'&&s.stage==='buy')id='buy';
    if(id==='item'&&s.stage==='choose')id='fix';
    if(id==='music'){
      muted=!muted;music.mute(muted);save();nextFrame();return;
    }
    if(s.stage==='relic'&&/^(view|clue)[01]$/.test(id)){
      const side=Number(id.slice(-1));
      if(side!==showing){flipFrom=showing;showing=side;flipAt=now();}
      if(id.startsWith('view')){music.cue('tap');nextFrame();return;}
    }
    if(id==='book')modal='book';
    else if(id==='photo'||id==='memory'||id==='voyagePhoto'||id==='marketPhoto'){modal=id;music.mix(4,true);}
    else if(id==='closePhoto'){modal='';mixScene();}
    else if(id==='resume')modal='';
    else if(id==='reset')modal='reset';
    else if(id==='restart'){
      service=saving=null;s=key===continuousSlot?game.freshD(makeSeed()):game.fresh(makeSeed());fx=null;events=[];times=[];legacyCount=0;resetGuild();resetChamber();resetEquipment();resetFreight();resetConvoy();resetLife();cleaned=0;inspection=false;litAt=-Infinity;tryAt=spareAt=-10000;locked=false;modal='';invalid=null;resetMap();guideStarted=now();
      resetBridgeView();mixScene();save();
    }else{
      const atMs=Date.now(),u=game.step(s,id,atMs);
      if(u===s){
        if(id.startsWith('good')){music.cue('wrong');invalid={id:Number(id[4]),at:now()};}
        if(/^(pack|stock)[0-3]$/.test(id)){music.cue('wrong');invalid={id:Number(id.slice(-1)),at:now()};}
        if(id.startsWith('pot')){music.cue('wrong');invalid={pot:Number(id[3]),at:now()};}
        nextFrame();return;
      }
      if(u.stage==='relic'&&s.stage!=='relic'){showing=0;flipAt=-Infinity;}
      if(u.stage!==s.stage){invalid=null;resetBridgeView();}
      const row=u.log.length>s.log.length?u.log[u.log.length-1]:null;
      const before=s,at=now();
      s=u;events.push(id);times.push(atMs);fx={id,time:at,row};
      guideStarted=at;
      followTrade(before,id);
      if(id==='hireBun'&&row&&(s.continuous||!appointment()&&!game.guild(s).order)){
        const map=game.step(s,'back',atMs);
        fx.shift={before:bunRate(before),after:bunRate(s),to:hireDestination(map)};
      }
      if(row&&u.stage==='map'&&(before.day===1&&before.opened.length<3&&game.street.includes(row.id)||
        before.day===2&&(row.id==='snack'||row.id==='pot'))){
        service={story:row,from:saleFrom};
      }
      saleFrom=null;
      if(id==='deliver'&&before.stage==='customer'&&u.stage==='map'&&row){
        service={w:game.craft(before)};
      }
      if(s.done&&!before.done&&s.day<=7)litAt=at;
      if(contractFromMap&&u.stage==='crafts'){
        const shop=shopNow();
        if(shop.eligible&&!shop.owned){contractId=shop.action;modal='contract';}
      }
      save();
      mixScene();
      const cue={bell:'fix',axle:'fix',gearBig:'fix',gearSmall:'fix',mount:'fix',ring:'fix',teaPack:'sell',photoSell:'sell',
        teaSeat:'store',photoCard:'store',routeGoods:'store',routeGuests:'store',sail:'celebrate',raw:'sell',tvBuy:'buy',tvSell:'sell',tvKeep:'fix',lift:'next',pull:'celebrate',
        signal:'fix',hang:'fix',windSale:'sell',windWindow:'fix',shift1:'staff',shift2:'store'};
      music.cue(id==='wipe'&&!s.log.length||s.stage==='eastStory'&&s.empire.ending?'fix':cue[id]||tradeCue(before,id)||id);
    }
    guard=now()+(id==='delegate'?1100:id==='buyBun'||id==='hireBun'?555:280);nextFrame();
  }
  // Sample the whole stroke, including between sparse pointer events on older devices.
  function traceLights(p,xy){
    const dx=xy[0]-p.x,dy=xy[1]-p.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
    for(let j=0;j<=n;j++){
      const b=hit([p.x+dx*j/n,p.y+dy*j/n]);
      if(b?.id.startsWith('light'))act(b.id);
    }
  }
  // BRIDGE_INPUT
  canvas.addEventListener('pointerdown',e=>{
    if(!ready||e.button!==0)return;
    if(trackFinger(e,'start')||!e.isPrimary||pressed)return;
    const pos=local(e),b=hit(pos)||(panAllowed(pos)?{id:'ground'}:null);
    if(!b||!modal&&service?.w&&age()<650&&b.id!=='book'&&b.id!=='music'||(now()<guard&&(b.id!=='serveBack'||service?.w)&&!(s.stage==='festival'&&b.id.startsWith('light'))))return;
    if(b.id!=='music')music.start();
    pressed={id:b.id,goal:dTouchKey(b.id),from:pos,pid:e.pointerId,x:pos[0],y:pos[1],drag:false};
    canvas.setPointerCapture(e.pointerId);nextFrame();
  });
  canvas.addEventListener('pointermove',e=>{
    if(trackFinger(e,'move'))return;
    const xy=local(e);
    canvas.style.cursor=hit(xy)?'pointer':'default';
    if(!pressed||pressed.pid!==e.pointerId)return;
    const moved=pressed.drag||Math.hypot(xy[0]-pressed.from[0],xy[1]-pressed.from[1])>6;
    if((modal==='contract'||modal==='guildSign'||modal==='bunQuote'||bunAtDesk()&&pressed.id!=='bunGift')&&moved)pressed.drag=true;
    if(modal==='watchView'&&pressed.id==='watchInspect'&&moved){
      pressed.drag=true;pressed.y=xy[1];nextFrame();return;
    }
    if(modal==='guild'&&/^person[0-5]$/.test(pressed.id)&&moved){
      pressed.drag=true;pressed.x=xy[0];pressed.y=xy[1];nextFrame();return;
    }
    if(modal==='freight'&&moved&&['freightBox','freightMix','freightCook'].includes(pressed.id)){
      pressed.x=xy[0];pressed.y=xy[1];pressed.drag=true;nextFrame();return;
    }
    if(!modal&&moved&&((s.stage==='pot'&&/^pot[0-2]$/.test(pressed.id))||(s.stage==='sort'&&/^good[0-3]$/.test(pressed.id)))){
      pressed.drag=true;pressed.x=xy[0];pressed.y=xy[1];paintMove();return;
    }
    if(!modal&&pressed.id==='bunGift'&&moved){
      pressed.drag=true;pressed.x=xy[0];pressed.y=xy[1];paintMove();return;
    }
    if(!modal&&moved&&((['fix','raw'].includes(pressed.id)&&introOrder()&&s.stage==='choose')||
      (pressed.id==='hangGift'&&s.stage==='map'))){
      pressed.drag=true;pressed.x=xy[0];pressed.y=xy[1];nextFrame();return;
    }
    if(introOrder()&&s.stage==='clean'&&pressed.id==='item'&&moved){
      dustStroke(pressed,xy);pressed.drag=true;pressed.x=xy[0];pressed.y=xy[1];paintMove();return;
    }
    if(panMove(pressed,xy,moved)||workMove(pressed,xy,moved)||marketMove(pressed,xy,moved))return;
    if(voyageMove(pressed,xy,moved))return;
    if(s.stage!=='making'&&s.stage!=='customer'&&bridgeMove(pressed,xy,moved))return;
    if(s.stage==='festival'&&moved&&pressed.id.startsWith('light')){
      pressed.drag=true;traceLights(pressed,xy);
    }else if(moved&&['item','helper','turn','spare'].includes(pressed.id))pressed.drag=true;
    pressed.x=xy[0];pressed.y=xy[1];
    if(pressed.drag)paintMove();
  });
  canvas.addEventListener('pointerup',e=>{
    if(trackFinger(e,'end'))return;
    if(!pressed||pressed.pid!==e.pointerId)return;
    const p=pressed,release=local(e),to=hit(release)?.id;
    if(modal!=='contract'&&modal!=='guildSign')sheetOrigin=release[1];
    if(!modal&&(s.stage==='making'||s.stage==='customer')){
      p.x=release[0];p.y=release[1];
      if(Math.hypot(p.x-p.from[0],p.y-p.from[1])>6)p.drag=true;
    }
    pressed=null;
    if(p.goal!==dTouchKey(p.id)||((modal==='contract'||modal==='guildSign'||modal==='bunQuote'||bunAtDesk()&&p.id!=='bunGift')&&(p.drag||Math.hypot(release[0]-p.from[0],release[1]-p.from[1])>10))){nextFrame();return;}
    if(!modal&&p.id==='bunGift'){
      const moved=p.drag||Math.hypot(release[0]-p.from[0],release[1]-p.from[1])>8;
      if(moved&&to==='bunHook')hangAtCounter(release);
      else if(!moved&&to===p.id)act(p.id);
      else nextFrame();
      return;
    }
    if(modal==='watchView'&&p.id==='watchInspect'&&p.drag&&p.from[1]-p.y>26){act(p.id);return;}
    if(modal==='guild'&&p.drag&&/^person[0-5]$/.test(p.id)){
      if(to==='guildDrop'){
        captain=+p.id.slice(-1);
        if(s.guild.posts[captain]!==guildSite){act('place');return;}
      }
      nextFrame();return;
    }
    if(modal==='freight'&&p.drag){
      if(p.id==='freightBox'){if(to==='freightShip')act(to);else nextFrame();}
      else if(to===p.id)act(to);
      else nextFrame();
      return;
    }
    if(!modal&&s.continuous&&introOrder()&&openingRelease(p,to,release))return;
    if(!modal&&p.id==='fix'&&!p.drag&&introOrder()){motionMiss();return;}
    if(!modal&&p.drag&&(p.id==='hangGift'||p.id==='fix'&&introOrder())){
      if(p.id==='hangGift'&&to==='bun'||p.id==='fix'&&to==='item')act(p.id);
      else nextFrame();
      return;
    }
    if(finishStroke(p,local(e)))return;
    if(panUp(p,local(e))||workUp(p,local(e))||marketUp(p,local(e),to))return;
    if(p.id==='spare'){
      if(p.drag&&['camera','robot'].includes(to))act(to);
      else if(introOrder())act('spare');
      else{fx={id:'spare',time:now()};music.cue('tap');nextFrame();}
      return;
    }
    if(voyageUp(p,local(e),to))return;
    if(s.stage!=='making'&&s.stage!=='customer'&&bridgeUp(p,local(e),to))return;
    if(p.id==='turn'){
      if(p.drag||Math.abs(local(e)[0]-p.from[0])>6)turnBottle(p,local(e)[0]);
      else if(to==='turn')act(s.clues.includes(showing)?'view'+(1-showing):'clue'+showing);
      else nextFrame();
      return;
    }
    if(s.stage==='festival'&&p.drag&&p.id.startsWith('light')){traceLights(p,local(e));nextFrame();return;}
    if(!modal&&(s.stage==='pot'&&/^pot[0-2]$/.test(p.id)||s.stage==='sort'&&/^good[0-3]$/.test(p.id))){
      if(p.drag&&to===(s.stage==='pot'?'zhou':'basket')){
        if(s.stage==='pot')saleFrom=release;
        act(p.id);saleFrom=null;
      }else motionMiss();
      return;
    }
    if(!modal&&s.stage==='sell'&&['item','buyer'].includes(p.id)){
      if(p.id==='item'&&to==='buyer'&&p.from[1]-release[1]>24){
        saleFrom=release;act('sell');
      }else{tryAt=now();motionMiss();}
      return;
    }
    if(!modal&&s.stage==='choose'&&introOrder()){
      if(p.id==='item'&&p.drag&&['buyer','raw'].includes(to)){
        saleFrom=release;act('raw');return;
      }
      if(['fix','buyer','raw'].includes(p.id)){motionMiss();return;}
    }
    if(s.stage==='choose'&&p.id==='item'&&to==='buyer'&&p.drag)act('raw');
    else if(p.id==='helper'&&['job1','job2'].includes(to))act(to);
    else if(p.id==='item'&&s.stage==='clean'){if(Math.abs(p.from[0]-release[0])>22)act('wipe');else motionMiss();}
    else if(p.id===to)act(to);
    else nextFrame();
  });
  canvas.addEventListener('pointercancel',()=>{releaseTouches();pressed=null;nextFrame();});
  document.addEventListener('visibilitychange',()=>{
    pressed=null;
    releaseTouches();
    if(document.hidden){syncParcel();music.pause();cancelAnimationFrame(raf);}
    else{music.resume();fit();}
  });
  canvas.addEventListener('wheel',ev=>{
    const p=local(ev);
    if(!panAllowed(p)||!ready)return;
    ev.preventDefault();zoomTo(camera.z*Math.exp(-ev.deltaY*.0018),p);nextFrame();
  },{passive:false});
  window.addEventListener('blur',()=>{pressed=null;releaseTouches();nextFrame();});
  window.addEventListener('resize',fit);
  window.__week=()=>{
    const {seed,...visible}=s;
    return JSON.parse(JSON.stringify({...visible,ready,muted,hits,height:H,serving:!!service,storyPaid:!!service?.story,workGesture:!modal&&s.stage==='making'?workHint():null,savings:savingsPlan(),roadLabel:(s.stage==='map'||introOrder())?roadList()[0].title:'',tracked:roadPin?.state===s?roadPin.aim:'',watchOffer:game.watchDeal(s),wishCount:lamps(),wishPage:modal==='wishBook'?leaf:0,cleaned,inspection,shopGift:game.gift(s),focus,promenade,lightMode,streetPhase,streetOffer:streetOffer?.id,fleetSize:fleetCount(s.guild.completed),inspectLevel,leagueStatus:game.league(s),leader,shopIncome:game.guild(s,Date.now()),guildSite,captain,freightState:(modal==='freight'||modal==='convoy')?game.exchange(s,Date.now()):null,shopFit:modal==='equipment'?game.fitout(s,rackStore):null,rackSide,rank:game.rank(s),zoom:camera.z,camera:{x:camera.x,y:camera.y},guideActive:showWorkGuide(),autoIncome:game.eastIncome(s),route:game.choices.includes(s.order)?s.order:null,
      ...(s.bridge?{packList:game.packList(s)}:{}),
      ...(s.stage==='relic'?{face:showing}:{}),
      ...(s.stage==='pot'?{pots:game.pots(s)}:{}),...(s.stage==='sort'?{goods:game.list(s)}:{}),
      ...(['rostrum','auction','bidding'].includes(s.stage)?{price:game.offer(s)}:{}),
    audio:music.status(),modal,diskError}));
  };
  resetMap();
  mixScene();
  const entries=Object.entries(files).filter(([,url])=>url.startsWith('data:image/'));
  Promise.all(entries.map(([id,url])=>new Promise((ok,fail)=>{
    const i=new Image();i.onload=()=>{sprites[id]=i;ok();};i.onerror=fail;i.src=url;
  }))).then(()=>{
    document.getElementById('surround').style.backgroundImage='url('+files.town+')';
    document.getElementById('boot').remove();ready=true;fit();
  }).catch(()=>{document.getElementById('boot').textContent='画面未载入，请重新打开试玩文件';});
})();
