  // Chapter II: every scene paints the current rule state. Optional gestures also have a tap path.
  const bridgeScenes={tvBuy:television,tune:television,tvChoice:television,shutter:storefront,
    furnish:storefront,dispatch:twoShops,assistSort:deliverTray,teaTray:deliverTray,
    assistWipe:serviceWatch,wind:robots,kettle:choosePot,bidding:auction,board:storefront,
    seats:invite,cord:invite,screening};
  const jobName=k=>k==='repair'?'修理铺':k==='grocery'?'杂货铺':'桥头分店';
  let tvNoise=null;
  function snowFilm(){
    if(tvNoise)return tvNoise;
    const film=document.createElement('canvas');
    film.width=150;film.height=100;
    const pen=film.getContext('2d');
    let z=13;
    for(let y=0;y<100;y++)for(let x=0;x<150;x++){
      z=(Math.imul(z,1664525)+1013904223)>>>0;
      pen.fillStyle=['#243a3a','#536563','#ced8cc','#7b9190','#b0c4bc','#354444','#ebf1dc','#637873'][z>>>29];
      pen.fillRect(x,y,1,1);
    }
    tvNoise=film;return film;
  }
  function bridgeHead(){
    hud(dayTitle());
    if(game.goal(s)||s.stage==='teaTray'||s.stage==='board'){
      button('back',12,69,84,42,'回街上','beige',-1,15);
    }
  }
  function cell(x,y,w,h,on){
    rounded(x-w/2,y-h/2,w,h,13,on?'#fff4d6':'#102e29a8',on?gold:'#ffecba93',on?2:1.2);
    if(on)check(x+w/2-11,y-h/2+10,10);
  }
  function storyQuote(who,x,y,name,line1,line2){
    shade(4,2,()=>rounded(x,y,304,75,17,'#fff8e7f7','#d6a967',1.25));
    circle(x+34,y+37,26,'#f0ca86');
    ctx.save();circle(x+34,y+37,26);ctx.clip();folk(who,x+34,y+65,54);ctx.restore();
    text(name,x+70,y+20,14,rust,205,'left');
    text(line1,x+70,y+42,16,ink,224,'left');
    text(line2,x+70,y+61,14,green,216,'left');
  }
  // The print and the tape show the same boat before the player's repairs.
  function oldDockPrint(x,y,d){
    trans(x,y,0,()=>{
      ctx.scale(d/100,d/100);
      shade(4,2,()=>rounded(-50,-40,100,80,2,'#ffedc3','#774823',1.4));
      ctx.drawImage(sprites.town,638,1003,448,276,-46,-36,92,58);
      rounded(-46,-36,92,58,0,'#b16a2f50','#bb804f',.7);
      type('旧 渡 口',0,31,12,'#704322',700,'kai');
      for(const u of [-39,39])diamond(u,31,3,'#b2502a');
    });
  }
  function dockTape(x,y,w,h){
    ctx.save();rounded(x,y,w,h,w*.17);ctx.clip();
    ctx.drawImage(sprites.dusk,634,997,452,308,x,y,w,h);
    for(let n=0;n<3;n++)star(x+w*(.3+.21*n),y+h*(.75-.19*n),w*(.018+.011*waver(320+76*n)));
    ctx.restore();
  }
  function bellEcho(x,y,r,t){
    if(quiet||t<0||t>620)return;
    const p=t/620;
    ctx.save();ctx.globalAlpha*=1-p;
    for(const side of [0,Math.PI]){
      ctx.beginPath();ctx.arc(x,y,r*(1+1.7*p),side-.58,side+.58);
      paint(null,'#79421f',4);paint(null,'#fff7a5',2.4);
    }
    ctx.restore();
  }
  function television(){
    const choose=s.stage==='tvChoice',tune=s.stage==='tune',area=H-150;
    const lip=Math.round(area*.531),size=Math.min(303,area*.512),cy=area-size*.50-7;
    ctx.drawImage(sprites.lane,0,0,702,423,0,0,W,lip);
    ctx.drawImage(sprites.lane,0,422,702,472,0,lip-1,W,area-lip+36);
    if(!quiet)springGlimmer(70,lip*.76,7,stamp*.0018,false);
    shadow(195,cy+size*.42,size*.97);
    item(3,195,cy,size);
    // Clip to the CRT glass, leaving the original bevel, aerial and speaker untouched.
    const x=195-size*.366,y=cy-size*.108,w=size*.49,h=size*.39;
    ctx.save();rounded(x,y,w,h,size*.092);ctx.clip();
    dockTape(x,y,w,h);
    const noise=choose?0:tune?clamp(Math.abs(dialX-255)/139):1;
    const phase=quiet?0:Math.floor(stamp/130);
    if(noise){
      ctx.globalAlpha=noise;
      const film=snowFilm();
      ctx.drawImage(film,(phase*11)%42,(phase*7)%19,106,80,x,y,w,h);
    }
    ctx.globalAlpha=.18;ctx.fillStyle='#001d28';
    for(let k=0;k<h;k+=3)ctx.fillRect(x,y+k,w,1);
    ctx.restore();
    const knobX=195+size*.241,knobY=cy-size*.037;
    if(tune){
      const r=size*.064;
      trans(knobX,knobY,(dialX-195)*.016,()=>{
        circle(0,0,r,grad(-r,r*2,'#ffe2a3','#ad6329'),'#693411',2);
        line([[0,-r*.77],[0,-r*.14]],paper,3.5);
      });
      target('knob',knobX-26,knobY-26,52,52);
    }
    bridgeHead();
    trans(74,lip-35,-.12,()=>oldDockPrint(0,0,Math.min(104,(lip-204)*.85)));
    storyQuote(choose?3:2,24,124,choose?'陈叔':'阿远',choose?'是那艘船！电视卖我吧。':tune?'听，是周师傅的开市曲！':'旧照背面写着录像带的编号。',
      choose?'我出 ¥140，放映那晚借给你。':tune?'调清楚些，看看是哪艘船。':'带子找到了，得有台电视放。');
    ticket(area+19,choose?'点陈叔卖出 · 点店铺留用':tune?'滑动调台 · 对准绿色区':'旧电视 · 雪花屏',0);
    if(choose){
      target('tvSell',26,126,68,70);
      objectChoice('tvSell',102,H-60,'卖给陈叔',80,(x,y,d)=>portrait(3,x,y,d));
      objectChoice('tvKeep',288,H-60,'留店放映',null,(x,y,d)=>frontView(x,y,d*1.2,d),'4晚 ×40');
    }else if(!tune&&s.cash<60){
      button('back',32,H-94,326,62,'差 '+money(60-s.cash)+' · 回街代工','jade',-1,20);
    }else if(!tune){
      target('tvBuy',55,Math.max(202,cy-size*.39),280,area-Math.max(202,cy-size*.39)-4);
      actionBar('tvBuy','收电视',-60,'放老录像');
    }
    else{
      const ty=H-66;
      rounded(43,ty-11,304,22,11,'#d4b57e','#926442',1.5);
      for(let n=0;n<21;n++)line([[55+n*14,ty-9],[55+n*14,ty-(n%5?5:2)]],'#956e3d',1.2);
      rounded(227,ty-13,56,26,9,green,paper,1.5);
      poly([[248,ty-25],[262,ty-25],[255,ty-16]],green);
      circle(dialX,ty,16,rust,paper,3);
      diamond(dialX,ty,7,paper);
      text('拖动红钮，或点绿色区',195,H-24,14,green);
      target('dial',35,ty-27,192,54);target('signal',227,ty-27,56,54);target('dialEnd',283,ty-27,72,54);
    }
  }
  function shutters(y,bottom,t){
    const low=y+(bottom-y)*(1-t);
    if(low<=y+1)return;
    ctx.save();ctx.beginPath();ctx.rect(39,y,312,low-y);ctx.clip();
    for(let i=0;i<24;i++){
      const yy=low-14-i*14;
      rounded(40,yy,310,14,1,grad(yy,14,'#bd7847','#865029'),'#573119',.8);
      line([[41,yy+2],[349,yy+2]],'#edb56b90',1.3);
    }
    for(const x of [69,321])line([[x,y],[x,low]],'#57321495',4);
    rounded(40,low-12,310,14,2,'#4a3020','#c98842',1);
    rounded(157,low-31,76,25,10,'#633620','#f1c778',2);
    line([[171,low-19],[219,low-19]],gold,3);
    ctx.restore();
  }
  function storefront(){
    const b=s.bridge,isRent=s.stage==='shutter',furnish=s.stage==='furnish';
    const base=H-(furnish?204:178),h=base+33,lip=h*.642;
    ctx.drawImage(sprites.front,0,0,W,h);
    const preview=b.kind;
    const name=isRent?'桥 头 联 营':furnish?'桥 头 新 铺':!preview?'试 挂 招 牌':preview==='repair'?'河 街 修 理 铺':'河 街 杂 货 铺';
    type(name,195,h*.254,25,paper,700,'kai','center',196);
    for(const k of [-1,1])diamond(195+98*k,h*.254,5,gold);
    if(isRent){
      const progress=pressed?.id==='roll'||pressed?.id==='lift'?clamp((pressed.from[1]-pressed.y)/108):0;
      shutters(h*.406,lip,progress);
      for(let i=0;i<2;i++){
        const y=lip-48-i*12+waver(300)*4;
        line([[183,y],[195,y-9],[207,y]],'#774225',5);
        line([[183,y],[195,y-9],[207,y]],paper,2.8);
      }
      if(s.cash>=120)target('roll',41,h*.42,308,h*.222);
    }else{
      const d=Math.min(93,h*.164);
      if(furnish){
        for(let i=0;i<2;i++){
          const x=137+116*i,y=lip-d*.49;
          if(b.goods.length>i){shadow(x,lip,d);goods(b.goods[i],x,y,d);}
          else{
            rounded(x-d*.47,y-d*.47,d*.94,d*.94,12,'#fff5be19','#ffdd88bc',1.4);
            text(i===0?'窗边':'柜上',x,y,16,paper);
          }
        }
        target('display',54,h*.42,282,h*.24);
      }else{
        shadow(190,lip,207);
        if(preview==='repair'){item(2,156,lip-d*.43,d);tool(5,246,lip-d*.37,d*.85);}
        else if(preview==='grocery'){
          [0,1,2].forEach((n,i)=>goods(n,120+i*74,lip-d*.34,d*.78));
        }else b.goods.forEach((n,i)=>goods(n,142+i*105,lip-d*.42,d*.95));
      }
      const mini=h*.064;
      if(has('pot'))unit(game.pots(s).target,62,h*.588,mini);
      else goods(0,62,h*.588,mini);
      if(b.tv==='kept')item(3,324,h*.588,mini*1.35);
      if(fx?.id==='lift')shutters(h*.406,lip,ease(clamp(age()/550)));
    }
    bridgeHead();
    if(isRent){
      ticket(base+18,s.business.levels.shop?'放映前，给店里添点货':'桥头联营 · 给看录像的街坊备货',0);
      text(s.cash>=120?'点门帘或向上划 · 只付一次备货费':'做代工或进自家店接单都能赚钱',195,base+57,15,green);
      if(s.cash>=120)button('lift',32,H-94,326,62,'联营备货   −¥120','gold',-1,23);
      else button('back',32,H-94,326,62,'差 '+money(120-s.cash)+' · 回街代工','jade',-1,20);
    }else if(furnish){
      ticket(base+18,b.goods.length?'再摆一件就开张':'选两件货 · 先放窗边',0);
      const y=H-104;
      for(let i=0;i<4;i++){
        const x=58+91*i,picked=b.goods.includes(i);
        rounded(x-40,y-51,80,102,13,picked?'#e0e6cd':'#fffae9','#b99a656a',1.3);
        goods(i,x,y-12,66);text(game.goods[i],x,y+32,15);
        if(picked)check(x+24,y-35,10);else target('stock'+i,x-40,y-51,80,102);
      }
      text('点货物，或拖到柜台上',195,H-25,15,green);
      if(pressed?.drag&&/^stock/.test(pressed.id))goods(Number(pressed.id[5]),pressed.x,pressed.y,88);
    }else{
      ticket(base+14,preview?'点店招确认换牌':'点手表或货箱试挂招牌',0);

      for(const [id,x,label] of [['repair',101,'修理铺'],['grocery',288,'杂货铺']]){
        if(id===preview)glow(x,base+66,73);
        objectChoice(id,x,base+69,label,null,(x,y,d)=>id==='repair'?item(5,x,y,d):tool(4,x,y,d),id==='repair'?'修物 +20':'配货 +20');
        if(preview===id)check(x-25,base+44,10);
      }
      if(preview){
        target('hang',76,h*.254-27,238,54);
        button('hang',55,H-68,280,50,'挂上 · '+jobName(preview),'gold',-1,19);
      }else text('换牌免费',195,H-39,16,green);
    }
  }
  function twoShops(){
    const lip=deskStart(),room=H-lip-121;
    background(lip);bridgeHead();
    request(1,'小满','来问放映的客人真多！',lip,(x,y)=>tool(s.job===1?5:4,x,y,47));
    sign(195,lip,263,33,'拖小满到一家 · 你照看另一家',15);
    for(let i=0;i<2;i++){
      const x=103+i*184,k='shift'+(i+1),trained=s.job===i+1;
      const cy=lip+room*.45;
      shadow(x,cy+room*.21,108);
      if(!i)item(5,x,cy,Math.min(116,room*.5));
      else{tool(4,x,cy,Math.min(102,room*.48));goods(s.bridge.goods[0],x+24,cy-19,51);}
      text(i?'新铺 · 配两件':'老店 · 擦手表',x,lip+room*.806,15,paper);
      target(k,x-79,lip+22,158,room-37);
      text(trained?'★ 小满拿手':'小满能做',x,H-61,17,trained?'#ffe7a4':paper);
      target(k,x-81,H-111,162,90);
    }
    target('helper2',6,lip-164,163,162);
    if(pressed?.id==='helper2'&&pressed.drag){
      const x=pressed.x,y=pressed.y;
      circle(x,y,41,'#ffdf96',paper,2);
      ctx.save();circle(x,y,40);ctx.clip();folk(1,x,y+42,84);ctx.restore();
    }
  }
  function deliverTray(){
    const b=s.bridge,night=s.stage==='teaTray',list=game.packList(s);
    const lip=H*.468,h=H-lip-122;
    background(lip);
    if(night){
      ctx.drawImage(sprites.dusk,0,0,sprites.dusk.width,sprites.dusk.height*.755,0,0,W,lip);
      oldRail(0,0,W,lip/.755,true);
      rounded(0,0,W,lip,0,grad(0,lip,'#03143339','#050c2677'));
      springWater(0,lip/.755,true);
    }
    bridgeHead();
    const who=night?[0,4,2,3][s.day-9]:[0,5,4,2][b.goods[0]];
    const name=['周师傅','小满','阿远','陈叔','玲姐','桂奶奶'][who];
    request(who,name,night?'看电视，也带两样！':'帮我包好这两样。',lip,(x,y)=>{
      list.forEach((g,i)=>{
        const px=x-34+i*68;
        goods(g,px,y-2,51);
        if(b.packed.includes(g))check(px+18,y+10,10);
      });
    });
    sign(195,lip,245,32,night?'看客加单 · 净赚 ¥40':s.day===10?'小满擦表 · 你配货':'杂货铺 · 交货收 ¥'+(80+(s.wharf?.ending?game.ferry(s).bonus:0)),16);
    for(let i=0;i<4;i++){
      const n=(i+2*s.day+1)%4,selected=b.packed.includes(n);
      const x=121+(i%2)*148,y=lip+h*(i>=2 ? .702:.304);
      const wrong=invalid?.id===n&&stamp-invalid.at<420,d=Math.min(h*.36,98);
      cell(x,y,123,h*.37,selected);
      goods(n,x+(wrong?Math.sin(phaseTime())*4:0),y,d*.98);
      if(wrong)text('×',x+41,y-9,25,'#ffae7a');
      if(!selected)target('pack'+n,x-63,y-h*.196,126,h*.392);
    }
    const hint=b.packed.length?'再点一件就交货':'照图点两件';
    sign(195,H-58,266,51,hint+'   '+b.packed.length+' / 2',17);
  }
  function phaseTime(){return quiet?0:stamp/27;}
  function serviceWatch(){
    const b=s.bridge,lip=deskStart(),h=H-lip-124,d=Math.min(h*.65,179),cy=lip+h*.441;
    background(lip);bridgeHead();
    request(3,'钟表铺 · 陈叔','擦亮交给我吧。',lip,(x,y)=>item(5,x,y,54));
    const ready=s.day===10&&b.started;
    sign(195,lip,258,32,s.day===10?(ready?'小满配好货，还帮擦了半边':'小满配货 · 你擦表'):
      s.day===12?'保养小单 · 赚 ¥15':'修理铺 · 擦好收 ¥'+(100+(s.wharf?.ending?game.ferry(s).bonus:0)),15);
    const moving=pressed?.id==='cloth'&&pressed.drag;
    const p=moving?clamp(Math.abs(pressed.x-pressed.from[0])/(d*.62)):0;
    shadow(195,cy+d*.453,d*.74);item(5,195,cy,d);
    dirt(195,cy,d,ready ? .5+p*.5:p);
    if(ready)star(164,cy-28,7);
    cloth(moving?pressed.x:214+26*waver(370),moving?pressed.y:cy+9,-.25,.94);
    matNote(lip+h*.816,'左右擦亮',true);
    target('cloth',60,lip+19,270,h-24);
    button('wipe',41,H-90,308,60,'擦亮交货','gold',-1,22);
  }
  function robots(){
    const lip=H*.47,h=H-lip-128,cy=lip+h*.398;
    background(lip);bridgeHead();
    request(4,'玩具铺 · 玲姐','发条只剩一根了。',lip,(x,y)=>tool(3,x,y,48));
    sign(195,lip,236,34,'点机器人，或拖发条上去',16);
    for(let i=0;i<2;i++){
      const x=96+i*198,id=i?'windWindow':'windSale';
      const d=Math.min(146,h*.53);
      shadow(x,cy+d*.44,d);item(1,x,cy,d);
      if(i){
        line([[x-d*.49,cy+d*.475],[x+d*.49,cy+d*.475]],'#a97137',5);
        star(x+42,cy-d*.31,6+2*waver());
      }
      text(i?'明日有收藏客':'交给玲姐',x,lip+h*.77,16,paper);
      target(id,x-69,cy-d*.51,138,d*1.06);
      const note=i?'明天 +40 和线索':'现在 +60';
      text(note,x,H-65,17,'#fff2be',154);
      target(id,x-85,H-107,170,81);
    }
    const drag=pressed?.id==='gear'&&pressed.drag;
    const x=drag?pressed.x:195,y=drag?pressed.y:lip+h*.646;
    glow(x,y,39);trans(x,y,stamp*(quiet?0:.0006),()=>tool(3,0,0,55));
    target('gear',164,lip+h*.646-31,62,62);
  }
  function choosePot(){
    const b=s.bridge,floor=H-235,cy=125+(floor-125)*.49;
    const d=Math.min(157,(floor-125)*.462);
    ctx.drawImage(sprites.bench,0,0,W,floor+10);
    bridgeHead();
    const hint=game.collectorHint(s);
    floatingText(hint===null?'两把同款 · 翻底看磨痕':'收藏客付了 ¥40，认准'+(hint===0?'左':'右')+'壶',139,314);
    const table=cy+d*.40;
    oval(195,table+8,191,24,'#56301c','#e5b556',2);
    oval(195,table,191,22,'#84252d','#ffcd78',1.4);
    for(const i of [0,1]){
      const x=101+i*188,on=b.kettle===i,seen=b.checked.includes(i);
      const reveal=seen&&fx?.id==='base'+i?ease(clamp(age()/440)):1;
      const held=pressed?.id==='base'+i&&pressed.drag;
      shadow(x,cy+d*.42,d*.8);
      if(on)glow(x,cy,d*.74,'#ffc73896');
      trans(x,cy,0,()=>{
        ctx.scale(1,held?clamp(1-Math.abs(pressed.y-pressed.from[1])/122,.43,1):1);
        unit(game.pots(s).target,0,0,d);
      });
      if(seen){
        const a=game.kettleLot(s,i);
        const worn=a.clue.includes('磨痕');
        const yy=cy+d*.24;
        ctx.save();ctx.translate(x,yy);ctx.scale(.72+.28*reveal,.4+.6*reveal);
        circle(0,0,27,'#e5cd9e','#795334',2);
        circle(0,0,22,'#f7e6b7','#ae865b',2);
        if(worn)for(let n=0;n<5;n++){
          ctx.beginPath();ctx.arc(0,0,20+n%2,n*1.31,n*1.31+.6);paint(null,'#684224bc',1.7);
        }
        for(let j=0;j<(worn?1:2);j++){
          rounded(j*3-11,j*2-11,22,22,1,null,j?'#2057928f':'#285c75',1.5);
          line([[-6+j*3,-4],[6+j*3,-4],[6+j*3,5],[-6+j*3,5],[-6+j*3,1],[2+j*3,1]],'#386684',1.7);
        }
        ctx.restore();
      }
      if(on)check(x+56,cy-d*.32,13);
      const lineY=floor-76;
      sign(x,lineY,163,34,seen?game.kettleLot(s,i).clue:'点壶翻底',15,seen?green:'#8c4027');
      target(seen?'pick'+i:'base'+i,x-83,cy-d*.52,166,lineY+21-(cy-d*.52));
      if(seen)text(on?'✓ 已选':'再点壶选中',x,floor-36,14,paper,151);
    }
    ticket(floor+17,b.kettle<0?'翻底看磨痕 · 再点选壶':'点木槌代拍 · 点金币买断',0);
    if(b.kettle<0){
      const idx=[0,1].find(n=>!b.checked.includes(n));
      if(idx!==undefined){
        tool(0,195,floor+88,72);
        target('base'+idx,145,floor+45,100,91);
        text(idx===0?'查看左壶':'查看右壶',195,floor+143,14,green);
      }else{
        for(const i of [0,1]){
          const x=101+i*188;
          unit(game.pots(s).target,x,floor+96,81);
          target('pick'+i,x-67,floor+45,134,102);
        }
      }
    }else auctionTools(floor+101,35);
    button('skip',66,H-66,258,50,'先不拍 · 擦表赚 ¥15','light',-1,16);
  }
  function invite(){
    const b=s.bridge,cord=s.stage==='cord',y=H*.46,cy=y+(H-y-121)*.51;
    ctx.drawImage(sprites.dusk,0,0,W,H);
    oldRail(0,0,W,H,true);
    rounded(0,0,W,H,0,grad(0,H,'#0823424d','#0a1c29ef'));
    springWater(0,H,true);
    bridgeHead();
    storyQuote(b.tv==='sold'?3:2,42,131,b.tv==='sold'?'陈叔':'阿远',
      b.tv==='sold'?'说好了，电视借你们一晚！':'老渡口的录像带装好了。',
      cord?'灯一亮，就放老渡口的录像。':'七点放老录像，给街坊留座。');
    const size=Math.min(184,y-209);
    shadow(195,y+size*.36,183);
    const tvY=y-size*.12;
    item(3,195,tvY,size);
    if(cord)dockTape(195-size*.366,tvY-size*.108,size*.49,size*.39);
    const folks=[[0,1],[5,3],[4,2]];
    for(let i=0;i<3;i++){
      const x=74+i*121,here=b.seats.includes(i);
      if(here){
        glow(x,cy,57,'#ffbb57a6');
        for(let k=0;k<2;k++){
          const xx=x+(k?21:-21),yy=cy+(k?10:-12);
          circle(xx,yy,30,'#ffe4aa',gold,2);
          ctx.save();circle(xx,yy,29);ctx.clip();folk(folks[i][k],xx,yy+32,64);ctx.restore();
        }
        check(x+32,cy+37);
      }else{
        for(const off of [-24,24])line([[x+off,cy+12],[x+off*1.18,cy+43]],'#a45c2d',7);
        oval(x,cy+15,43,15,'#90522f','#592816',2);oval(x,cy+11,43,15,'#f4b35a','#fff1ca',2);
        pin(x,cy-11,i,'seat'+i,false);
      }
    }
    panelFloor(H-128);
    if(!cord){
      sign(195,H-128,153,34,'已入座  '+b.seats.length+' / 3',16);
      type('点板凳，请街坊入座',195,H-65,21,paper,700,'kai');
    }else{
      const dy=pressed?.id==='pullCord'?clamp(pressed.y-pressed.from[1],0,80):0;
      line([[330,216],[330,282+dy]],'#f6c773',3);
      glow(330,284+dy,39);circle(330,284+dy,17,'#ac301e',gold,3);
      line([[322,282+dy],[330,289+dy],[338,282+dy]],paper,2);
      target('pullCord',301,246,58,105);
      sign(195,H-128,237,34,'向下拉灯绳，或点开场',16);
      button('pull',38,H-90,314,60,'亮灯 · 开场','gold',-1,23);
    }
  }
  function screening(){
    const b=s.bridge,y=Math.round(H*.205),h=260;
    ctx.drawImage(sprites.dusk,0,0,W,H);
    oldRail(0,0,W,H,true);
    rounded(0,0,W,H,0,'#091d2bb8');
    skyBurst(72,98,83,0);skyBurst(306,y-62,80,890);
    type('晚 七 点',195,y-98,15,gold,700,'kai');
    shade(5,2,()=>type('今晚，桥头见',195,y-56,35,paper,700,'kai'));
    shade(7,2,()=>rounded(5,y-4,380,257,7,paper));
    ctx.drawImage(sprites.screening,9,y,372,248);
    dockTape(182,y+100,42,33);
    if(!quiet){
      const f=modal==='memory'?1:ease(clamp(age()/900));
      if(f<1)rounded(9,y,372,248,0,'rgba(11,18,33,'+(.86*(1-f))+')');
      glow(206,y+116,33+3*waver(470),'#ffcf523d');
      if(modal!=='memory')for(const ms of [360,860])bellEcho(203,y+116,25,age()-ms);
    }
    const paperY=y+h+26,cost=b.tv==='sold'?80:b.cups.length*40-60;
    ticket(paperY,'叮、叮！老录像里响了两声铃',0);
    const room=H-99-paperY;
    for(const [x,title,value] of [[73,'新店',jobName(b.openingSign)],[195,'电视净收益',signed(cost)],[317,'开业夜结余',money(b.balance)]]){
      text(title,x,paperY+room*.39,14,'#7b5537',106);
      text(value,x,paperY+room*.57,21,x===195&&cost<0?rust:green,107);
    }
    const clueY=paperY+room*.855;
    portrait(3,54,clueY,35);
    text('陈叔　“是开船铃！船就停在石桥下。”',81,clueY,15,ink,286,'left');
    if(modal==='memory')button('closePhoto',28,H-82,334,55,'返回小店','gold',-1,21);
    else button('next',24,H-82,342,55,'第三章 · 渡船回来了','gold',-1,22);
  }
