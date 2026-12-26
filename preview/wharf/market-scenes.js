  // One set of hand-drawn wares for the map, shop counters and the closing souvenir.
  // All object paths use a 120-unit square with the origin at the centre.
  const marketInk='#673719',marketRed='#cc4124',marketJade='#187565';
  function marketLeaf(x,y,a,k=1,tint='#67a854'){
    trans(x,y,a,()=>{
      ctx.scale(k,k);
      ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-17,-14,-9,-27,3,-35);
      ctx.bezierCurveTo(6,-25,17,-14,0,1);
      paint(tint,'#31582c',1.7);line([[0,0],[1,-24]],'#dbe789',1.3);
    });
  }
  function marketBow(x,y,k=1){
    trans(x,y,0,()=>{
      ctx.scale(k,k);
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        poly([[1,0],[9,2],[16,23],[9,20],[4,25]],marketRed,marketInk,1.3);
        ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(33,-31,34,21,0,1);
        paint('#f05032',marketInk,1.7);
        line([[3,1],[17,-2]],'#ffb368',2);ctx.restore();
      }
      circle(0,0,6,'#fbac40',marketInk,1.5);star(-1,-2,4);
    });
  }
  function marketSteam(){
    if(quiet)return;
    for(let i=0;i<3;i++){
      const p=(stamp/1750+i*.36)%1,x=(i-1)*19,y=-23-22*p;
      ctx.save();ctx.globalAlpha*=Math.sin(p*Math.PI)*.78;
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+13,y-8,x-12,y-12,x+1,y-23);
      paint(null,'#fffae1',3);ctx.restore();
    }
  }
  function marketBasket(kind){
    const fruit=kind==='fruit',lid=kind==='lid';
    const y=lid?9:34,top=lid?-7:2;
    ctx.beginPath();ctx.moveTo(-53,top);ctx.lineTo(-49,y);
    ctx.bezierCurveTo(-40,y+21,40,y+21,49,y);ctx.lineTo(53,top);
    paint(grad(top,45,'#ffe693','#b55522'),marketInk,2.5);
    for(const x of [-38,-15,15,38]){
      const b=y+11-x*x*.004;
      line([[x,9],[x,b]],'#a95726',3.6);line([[x+2,8],[x+2,b]],'#ffe9a0',1.3);
    }
    oval(0,top,53,20,lid?'#edb560':'#ffdb82',marketInk,2.4);
    oval(0,top,47,15,lid?'#edb560':'#9e4f22','#ad5725',1.6);
    if(lid){
      for(let i=-3;i<=3;i++)line([[i*12-9,-3],[i*12+6,-14]],'#b7732e',2);
      rounded(-16,-22,32,14,6,'#da8235',marketInk,2);
      rounded(-9,-16,18,7,3,'#884120');
    }else if(fruit){
      ctx.beginPath();ctx.arc(0,-3,41,Math.PI,tau);paint(null,marketInk,9);paint(null,'#e9ae4e',5);
      for(const [x,b,c] of [[-27,-10,'#fc7b20'],[1,-19,'#ffc225'],[27,-7,'#ff8a18'],[-8,-3,'#ffae32']]){
        marketLeaf(x,b-7,x>0 ? .86:-.94,.67);marketApple(x,b,17,c);
      }
      marketBow(0,30,.73);
    }else if(kind==='bun'){
      for(const [x,b] of [[-21,-10],[20,-12],[0,2]]){
        trans(x,b,0,()=>{
          ctx.beginPath();ctx.moveTo(-20,2);ctx.quadraticCurveTo(-21,-10,-7,-17);
          ctx.quadraticCurveTo(-4,-24,0,-20);ctx.quadraticCurveTo(5,-24,8,-17);
          ctx.quadraticCurveTo(22,-9,20,3);ctx.bezierCurveTo(18,17,-18,17,-20,2);
          paint(grad(-17,32,'#fffce2','#f5bf75'),'#8d4a1e',1.8);
          for(let j=-2;j<3;j++){
            ctx.beginPath();ctx.moveTo(j*2,-17);ctx.quadraticCurveTo(7*j,-11,6*j,-5);
            paint(null,'#d7914a',1.4);
          }
          oval(-10,-4,3,2,'#fffde7');
        });
      }
      flower(0,33,8,marketRed,'#fff3bc');marketSteam();
    }else for(let n=-3;n<=3;n++)line([[n*12,-5],[n*12,11]],'#db9a48',3);
  }
  function marketDough(){
    oval(0,27,52,16,'#b45520',marketInk,2);
    oval(0,22,52,16,'#ebb768',marketInk,2);
    for(let i=0;i<14;i++)circle(44*Math.cos(i*2),23+10*Math.sin(i*2),i%2?1.3:2,paper);
    ctx.beginPath();ctx.moveTo(-32,22);ctx.bezierCurveTo(-41,-28,32,-28,34,19);
    ctx.bezierCurveTo(35,34,-27,36,-32,22);
    paint(grad(-8,42,'#fffde0','#edba70'),'#995521',2);
    oval(-15,11,6,3,'#fff9d2');
    trans(0,-20+(pressed?.id==='dough'?9:0),-.33,()=>{
      rounded(-56,-5,112,10,4,'#c67026',marketInk,2);
      rounded(-36,-12,72,24,5,grad(-12,24,'#ffda8f','#b75b17'),marketInk,2);
      line([[-28,-6],[26,-6]],paper,1.6);
      for(const sx of [-30,30])line([[sx,-10],[sx,10]],'#a1451c',2);
    });
  }
  function marketApple(x,y,r,c){
    const g=ctx.createRadialGradient(x-r*.35,y-r*.42,0,x,y,r);
    g.addColorStop(0,'#ffd471');g.addColorStop(.47,c);g.addColorStop(1,'#b3301d');
    circle(x,y,r,g,marketInk,1.6);
    oval(x-r*.36,y-r*.4,r*.19,r*.12,'#fff2c6');
  }
  function marketBouquet(simple,tied){
    poly([[-48,-11],[0,-30],[47,-14],[7,51],[-9,51]],'#ffc477',marketInk,2.3);
    for(let n=0;n<7;n++)marketLeaf(0,11,(n-3)*.42,1.56,n%2?'#338655':'#83a63c');
    for(const [x,y,r,c] of [[0,-29,21,'#e74931'],[-27,-16,16,'#ffba39'],[28,-12,19,'#ef7092'],[0,-4,18,'#ee5a43']]){
      trans(x,y,r*.1,()=>{
        flower(0,0,r+2,'#912e29','#74281b');flower(0,0,r,c,'#ffc340');
        if(!simple){
          ctx.rotate(.58);flower(0,0,r*.75,'#ffaf79','#b83324');
          ctx.rotate(.69);flower(0,0,r*.52,c,'#ffe879');
        }
      });
    }
    poly([[-43,0],[10,21],[2,48],[-9,48]],'#f6ce8a','#aa622a',1.8);
    poly([[42,-4],[-15,22],[3,49]],paper,'#ae6d32',1.8);
    for(const x of [-24,22])flower(x,1,9,paper,'#ffae33');
    if(tied)marketBow(0,25,.94);
  }
  function marketBowl(){
    line([[14,9],[47,-49]],marketInk,6);line([[14,9],[47,-49]],'#ffb950',2.8);
    line([[4,9],[33,-51]],marketInk,6);line([[4,9],[33,-51]],'#ffb950',2.8);
    rounded(-23,30,46,14,6,'#fff3c0',marketInk,2);
    ctx.beginPath();ctx.moveTo(-54,-5);ctx.bezierCurveTo(-45,55,46,55,54,-5);
    paint(grad(-5,42,'#fffde1','#a1bfdd'),'#193f76',2.5);
    for(let i=-2;i<=2;i++)wave(i*17,24-i*i*2,11,'#28578a');
    oval(0,-6,54,22,'#fff5c3',marketInk,2.4);oval(0,-6,48,17,'#b45724','#e2ab52',1.8);
    for(let i=0;i<6;i++){
      const x=-37+i*7;
      ctx.beginPath();ctx.moveTo(x,-1);
      ctx.bezierCurveTo(x-9,-10,x+20,-24,x+29,-12);paint(null,'#ffd065',4);
      paint(null,'#fff1a8',1.2);
    }
    for(const n of [-1,0,1])marketLeaf(-14,2,-.73+n*.42,.86);
    oval(18,-5,17,12,'#fff6d5','#c88833',1.5);oval(20,-5,9,7,'#ffae1c','#de6621',1);
    for(const [x,y] of [[-26,1],[-6,3],[34,-13],[3,-9]])circle(x,y,2.5,'#95ba38','#4c722c',1.2);
    flower(0,26,9,'#195b95','#f7cd68');marketSteam();
  }
  function marketSheaf(grass,simple){
    const n=simple?1:2;
    for(let i=-n;i<=n;i++){
      trans(0,23,i*.49/n,()=>{
        const col=grass?'#88b548':'#f9b63d';
        line([[0,26],[0,-65]],'#814614',6);line([[0,26],[0,-65]],col,3);
        if(grass){marketLeaf(0,-5,-.21,1.8);marketLeaf(0,-4,.27,1.8,'#8bb947');}
        else for(let j=0;j<6;j++){
          const side=j%2?1:-1;
          trans(side*4,-62+j*7,-side*.55,()=>{
            line([[0,-8],[0,-15]],'#ffe09b',1.1);
            oval(0,0,5.1,10,grad(-9,14,'#ffe99f','#f3a42c'),'#915118',1.4);
          });
        }
      });
    }
    for(const n of [-1,1])marketLeaf(n*9,22,n*1.1,1.18);
    rounded(-16,14,32,12,5,'#be5121',marketInk,2);marketBow(0,22,.84);
  }
  function marketMilk(){
    for(const [x,y,k] of [[20,5,.79],[-11,-3,.98]])trans(x,y,0,()=>{
      ctx.scale(k,k);
      ctx.beginPath();ctx.moveTo(-15,-38);ctx.lineTo(-15,-24);
      ctx.bezierCurveTo(-15,-9,-29,-13,-29,6);ctx.lineTo(-29,39);
      ctx.bezierCurveTo(-29,54,29,54,29,39);ctx.lineTo(29,6);
      ctx.bezierCurveTo(29,-13,15,-9,15,-24);ctx.lineTo(15,-38);ctx.closePath();
      paint(grad(-29,80,'#f0ffeb','#a3c5bf'),'#364b45',2.5);
      rounded(-25,0,50,44,8,paper);
      rounded(-19,-47,38,14,5,marketRed,marketInk,2);
      line([[-15,-43],[13,-43]],'#ffab68',2);
      rounded(-27,5,54,28,4,marketJade,'#185549',1.5);
      ctx.beginPath();ctx.moveTo(0,9);ctx.bezierCurveTo(-25,35,24,35,0,9);paint(paper);
      line([[-20,-2],[-20,34]],'#ffffff96',3.3);
    });
  }
  function marketItem(type,x,y,d){
    trans(x,y,0,()=>{
      ctx.scale(d/120,d/120);
      if(type==='flower'||type==='rose')marketBouquet(d<70,type==='flower');
      else if(type==='dough')marketDough();
      else if(type==='noodle')marketBowl();
      else if(type==='wheat'||type==='grass')marketSheaf(type==='grass',d<70);
      else if(type==='milk')marketMilk();
      else marketBasket(type);
      if(!quiet&&d>65)star(-34,-28,Math.max(0,waver(330))*5.5);
    });
  }
  function marketWheel(x,y,r){
    trans(x,y,0,()=>{
      ctx.scale(r/45,r/45);
      circle(0,0,41,'#75380f57',marketInk,11);circle(0,0,41,null,'#d98630',6);
      circle(0,0,38,null,'#ffdc7d',1.6);
      for(let n=0;n<8;n++){
        ctx.rotate(tau/8);
        rounded(-4,0,8,38,2,'#d68029',marketInk,1.5);
        line([[-1,5],[-1,34]],'#ffe299',2);circle(0,41,2,marketInk);
      }
      circle(0,0,11,'#dc8229',marketInk,2);circle(0,0,5,'#a25017','#ffcf5f',2);
    });
  }
  function marketEquipment(id){
    const brown=marketInk,red=marketRed,blue=marketJade;
    if(id==='pot'||id==='pail'||id==='water'){
      const pot=id==='pot',water=id==='water';
      const metal=water?blue:'#a4bfb7';
      if(water)poly([[18,8],[48,-22],[56,-16],[31,30]],blue,brown,2);
      else if(!pot){
        ctx.beginPath();ctx.arc(0,-12,33,Math.PI,tau);paint(null,brown,7);paint(null,gold,3);
      }
      for(const dir of water?[-1]:[-1,1])oval(dir*35,0,16,12,null,brown,5);
      ctx.beginPath();ctx.moveTo(-39,-12);ctx.lineTo(-31,35);
      ctx.bezierCurveTo(-29,46,29,46,31,35);ctx.lineTo(39,-12);ctx.closePath();
      paint(grad(-5,51,metal,water?'#084740':'#526778'),brown,2.2);
      line([[-26,-4],[-20,31]],'#fffadaaa',4);
      oval(0,-12,40,13,metal,brown,2);
      oval(0,-12,35,9,pot?'#b9662b':water?'#86d9e2':'#fffdec',brown,1.4);
      flower(0,17,13,water?gold:blue,paper);
      if(pot){
        for(let j=-1;j<=1;j++){
          const y=-11+j*3;
          ctx.beginPath();ctx.moveTo(-22,y);ctx.bezierCurveTo(-4,y+5,7,y-7,23,y);
          paint(null,'#ffdb83',2.5);
          circle(14*j,y-4+waver(215+j*75)*2,2.6,'#ffd670',paper,1);
        }
        marketSteam();
      }
    }else if(id==='sticks'){
      for(const a of [.38,.57])trans(0,0,a,()=>{
        poly([[-5,-54],[5,-54],[2,53],[-2,53]],'#cf6822',brown,1.7);
        line([[-1,-51],[-1,-19]],paper,2);
        rounded(-5,-47,10,12,1,red,brown,1);line([[-4,-43],[4,-43]],gold,2);
      });
      marketBow(0,0,.9);
    }else if(id==='ribbon'){
      trans(0,-9,0,()=>marketBow(0,0,2.12));
    }else if(id==='mill'){
      trans(0,0,quiet?0:stamp*.00029,()=>marketWheel(0,0,48));
    }else if(id==='sickle'){
      ctx.beginPath();ctx.moveTo(-43,-20);ctx.bezierCurveTo(-21,-66,47,-55,35,-2);
      ctx.lineTo(24,4);ctx.quadraticCurveTo(14,-36,-43,-20);
      paint(grad(-40,42,'#fffde4','#71989f'),brown,2);
      trans(9,22,.75,()=>{
        rounded(-7,-32,14,67,5,'#b66722',brown,2);
        rounded(-7,-31,14,13,2,gold,brown,1.5);
        for(let i=0;i<4;i++)line([[-6,i*5+7],[6,i*5+9]],'#f4c172',3);
      });
    }else if(id==='apple'){
      marketApple(-5,7,37,'#ffad15');marketLeaf(-5,-25,1.1,1.24);
      marketLeaf(-5,-25,-.96,.89);flower(20,14,7,paper,'#ed9f22');
    }else if(id==='bunCart'){
      marketItem('bun',0,-14,90);
      rounded(-48,1,92,25,5,'#d68132',brown,2);
      line([[-46,9],[53,9]],brown,4);line([[-45,17],[41,17]],gold,2.5);
      for(const x of [-30,29])marketWheel(x,32,17);
    }else if(id==='flowerCase'){
      rounded(-42,-47,84,94,9,blue,brown,2);
      rounded(-34,-39,68,68,6,'#b8eddc',brown,1.4);
      marketItem('flower',0,-6,70);
      line([[-25,1],[-4,-33]],'#ffffffb0',5);
      circle(24,38,4,red,paper,1);
    }else if(id==='noodleSign'){
      line([[-41,-16],[0,-49],[41,-16]],brown,4);
      rounded(-51,-22,102,58,4,'#234479',brown,3);
      rounded(-47,-18,94,50,2,null,gold,1.5);
      type('面 馆',0,6,25,paper,700,'kai');
      circle(0,-48,5,gold,brown,2);
    }else if(id.endsWith('Deal')){
      trans(0,0,-.13,()=>{
        rounded(-35,-49,70,98,4,paper,brown,2);
        rounded(-30,-44,60,88,3,null,gold,1.3);
        type('供 货 契',0,-30,14,brown,700,'kai');
        marketItem(id.slice(0,-4),0,0,49);
        for(const yy of [26,34])line([[-23,yy],[4,yy]],'#ae8152',1.5);
        circle(17,28,13,red,brown,1.3);flower(17,28,9,paper,gold);
      });
    }else if(id==='fair'||id==='supply'){
      const fair=id==='fair';
      poly([[-42,-46],[42,-46],[42,48],[0,32],[-42,48]],fair?red:blue,brown,2);
      line([[-52,-46],[52,-46]],brown,7);line([[-51,-47],[51,-47]],gold,3);
      if(fair)tool(8,0,-5,68);
      else{tool(4,0,-10,57);marketWheel(-21,18,12);marketWheel(21,18,12);}
    }
  }
  function marketObject(id,x,y,d){
    if(['milkSell','wheatSell','fruitSell'].includes(id)){
      marketItem(({milkSell:'bun',wheatSell:'noodle',fruitSell:'flower'})[id],x-d*.08,y,d*.9);
      marketItem(id.slice(0,-4),x+d*.29,y+d*.17,d*.46);
      return;
    }
    const type=id.replace(/Sell$|Box$/,'');
    if(['bun','noodle','flower','milk','fruit','wheat','lid','rose','grass','dough','basket','steam'].includes(type)){
      marketItem(type==='steam'?'bun':type,x,y,d);
    }else trans(x,y,0,()=>{ctx.scale(d/120,d/120);marketEquipment(type);});
  }
  // Each stall is a close-up of the same building that is tapped on the map.
  const marketSites={
    bun:[0,0,620,'早餐店',0,'来一笼刚出锅的包子！'],
    flower:[539,180,547,'花铺',5,'想送老朋友一束花。'],
    noodle:[0,548,570,'面馆',3,'船要开了，来碗热面！'],
    wheat:[0,0,606,'麦田',0,'听说东市缺面粉？新麦正好熟了。'],
    milk:[446,183,640,'牧场',1,'再带些鲜奶，试做一笼奶包。'],
    fruit:[0,540,549,'果园',5,'带些橘子回去，编个果香花篮。']
  };
  const marketVoices={
    23:[3,'我用车换你一笼包子。','有车就能送到码头。'],
    24:[5,'下趟船有位老朋友。','扎束迎客花吧。'],
    25:[4,'花放久了就不鲜了。','不如换个保鲜柜？'],
    26:[1,'船到一趟，面就卖光。','我来帮你试新灶！'],
    27:[2,'一碗热面，换块招牌？','我给你写个大字！'],
    28:[1,'三家凑份早市便当吧！','面粉快用完，得上后山了。'],
    32:[0,'后山的奶蒸出这笼包子。','要和牧场长期签约吗？'],
    33:[5,'瞧，花铺编好了果篮。','果园还想给咱们送货呢。'],
    34:[3,'新麦做的面可真香。','往后还跟麦农订吗？'],
    35:[1,'开市曲，船铃，都齐了！','摆早市，还是送上船？']
  };
  function firstBoatOrder(lip){
    const cargo=s.wharf.route==='goods',y=lip-138;
    const learned=s.business.learned.includes('makeBun');
    // Keep the queue behind the speaker and clear of the two steamer pieces.
    ctx.save();ctx.beginPath();ctx.rect(171,y-82,208,82);ctx.clip();
    for(let i=0;i<3;i++){
      const x=219+55*i+(quiet?0:2*waver(560+i*54));
      if(cargo)tool(4,x,y-(i===1?34:20),64);
      else folk([0,4,2][i],x,y+5,i===1?80:69);
    }
    ctx.restore();
    return cargo
      ?[3,'码头托我来订早饭。',learned?'上回的小蒸笼可不够！':'快换个大蒸笼吧！']
      :[5,'一船人都来吃包子啦！',learned?'还是你蒸的包子香！':'小笼不够，换大笼吧。'];
  }
  function marketDesk(t,shop,lip,bottom){
    const [sx,sy,span,name,who,voice]=marketSites[t.site],story=s.stage==='eastStory';
    const farm=!shop,day=s.empire.day;
    const a=farm?sprites.hills:sprites.east;
    ctx.drawImage(a,sx,sy,span,span*lip/W,0,0,W,lip+1);
    if(!quiet&&t.site==='wheat')springGlimmer(321,lip*.71,9,stamp*.0016,false);
    if(story&&day===35)strings(85);
    if(farm){
      storyQuote(who,43,122,['周师傅','小满','','','','桂奶奶'][who],voice,t.hint);
    }else{
      const stocked=!!s.empire.stock[shop.resource];
      const [actor,one,two]=story?(day===22?firstBoatOrder(lip):marketVoices[day]):[who,voice,'这单净赚 '+money(shop.earn)];
      rounded(0,lip-157,W,158,0,grad(lip-157,157,'#51270800','#381609a9'));
      visitor(actor,lip,91,Math.min(lip*.5,188));
      talk(177,lip-140,200,112,['周师傅','小满','阿远','陈叔','玲姐','桂奶奶'][actor]);
      text(one,277,lip-83,16,ink,177);
      text(two,277,lip-55,story?15:19,story?green:rust,177);
      if(stocked&&!story){
        sign(267,89,212,35,'已含'+marketSites[shop.resource][3]+'加成 +25',15);
      }
    }
    const wood=farm||t.choose||t.site==='bun';
    if(wood){
      ctx.drawImage(sprites.lane,0,433,702,442,0,lip,W,bottom-lip+12);
      rounded(0,lip,W,bottom-lip+12,0,grad(lip,bottom-lip,'#a8643100','#441e0abe'));
    }else ctx.drawImage(sprites.hall,0,953,sprites.hall.width,487,0,lip,W,bottom-lip+13);
    if(story&&day===28){
      rounded(14,lip+28,362,bottom-lip-40,17,'#652a18','#f2ba5b',3);
      for(let i=0;i<3;i++)rounded(23+i*117,lip+38,110,bottom-lip-60,11,'#9e3323','#da905d',1.4);
    }
    hud('第'+s.day+'天 · '+name);
    button('back',12,69,92,42,farm?'回后山':'回东市','beige',-1,15);
    sign(195,lip,Math.min(301,t.title.length*18+42),36,t.title,17);
  }
  function marketLayout(t){
    const shop=game.eastShop(s,t.site);
    const trade=shop?.open&&s.stage==='eastOrder';
    const lip=Math.round((trade ? .462:.507)*H),bottom=H-(trade?134:97);
    const cells=t.items.length;
    const height=bottom-lip,step=cells===3?117:184;
    const d=Math.min(step*.87,height*.61),y=lip+height*.426+Math.max(0,height-240)*.13;
    const boxes=t.items.map((a,i)=>({...a,x:195+(i-(cells-1)*.5)*step,y,w:step-8}));
    return {shop,trade,lip,bottom,boxes,d};
  }
  function marketPlace(t,{lip,bottom,boxes,d}){
    const active=t.picked.length,touch=pressed?.marketTo;
    boxes.forEach(({id,name,x,y,w},i)=>{
      const done=i<active,on=t.choose||i===active,reached=touch!=null&&i>=active&&i<=touch;
      const fly=done&&fx?.id===id?1-ease(clamp(age()/360)):0;
      const down=pressed?.id===id||reached;
      shadow(x,y+d*(id==='lid'?.2:.38),d*.8);
      if(on&&!t.choose||down)glow(x,y,d*.68,down?'#ffb934cf':'#ffcb4a76');
      ctx.save();
      if(!on&&!reached)ctx.globalAlpha=done ? .87:.55;
      const steaming=done&&id==='basket'&&s.empire.day===22;
      marketObject(steaming?'bun':id,x,y-(down?5:0)-6*fly,d*(done ? .88+.14*fly:1));
      ctx.restore();
      if(on||reached){
        const tw=Math.min(w-4,name.length*19+55);
        shade(4,1,()=>rounded(x-tw/2,bottom-56,tw,36,17,down?marketRed:paper,'#e6ad5a',1.5));
        type(name,x,bottom-38,19,down?paper:green,700,'kai');
      }else text(name,x,bottom-38,17,done?'#fff6bb':'#f4d8b9',w-8);
      if(done||reached){
        check(x+d*.31,y-d*.28,15);
        if(fly)spill(x,y,age());
      }
      if(on)target(id,x-w/2,lip+22,w,bottom-lip-29);
    });
  }
  function marketPay(t,{shop,bottom}){
    if(t.choose){
      panelFloor(bottom);
      const labels=t.items;
      for(const [i,a] of labels.entries()){
        const x=103+i*184;
        const detail=a.id==='supply'?'每名店员每晚+10':a.id==='fair'?'东市三店每单+20':a.detail.replace('手单','接单');
        type(detail,x,bottom+32,18,gold,700,'sans','center',169);
        target(a.id,x-88,bottom,176,59);
      }
      const contract=s.empire.day>=32;
      text(contract?'雇员在打烊时结算':'换好装备，以后接单都能多赚',195,H-29,14,paper,325);
    }else{
      const reward=t.items[t.items.length-1].detail;
      const label=shop?(reward?'这单'+reward:'早餐店试做 · 赚 '+money(shop.earn)):'带回一份食材';
      ticket(bottom+18,label,0);
      const n=t.picked.length;
      text(n?'接着'+t.choices[0].name+'   '+n+' / '+t.items.length:'按顺序点物品，或向右划过',195,H-36,17,green);
    }
  }
  function marketScene(){
    const t=s.stage==='eastStory'?game.empireTask(s):game.eastOrder(s);
    if(!t){marketEnding();return;}
    const layout=marketLayout(t);
    marketDesk(t,layout.shop,layout.lip,layout.bottom);
    marketPlace(t,layout);marketPay(t,layout);
  }
  function openingTune(y){
    shade(4,2,()=>rounded(55,y-21,277,42,18,'#13483eea','#ffe5a0',1.7));
    type('开市曲又响了！',203,y,20,paper,700,'kai');
    glow(79,y,42,'#ffde8f9b');
    item(0,79,y,73);
    if(quiet)text('♪',119,y-20,18,gold);
    else notes(79,y,56);
    wharfBell(310,y-5,20);
  }
  function marketEnding(){
    const e=s.empire,b=H-238,again=modal==='marketPhoto',fair=e.route==='fair';
    ctx.drawImage(sprites.east,0,0,W,b+4);
    rounded(0,0,W,b,0,grad(0,b,'#15382cf7','#10342317'));
    shade(5,3,()=>type(e.ending,195,69,35,paper,700,'kai'));
    type('第 '+e.finalDay+' 天  ·  东市留影',195,28,16,gold);
    strings(83);
    if(!quiet)for(let i=0;i<6;i++){
      const t=stamp*.00022+i*.68;
      springPetal(32+i*60+15*Math.sin(t*9),124+(b-140)*(t%1),1.2,t*12);
    }
    if(fair){
      rounded(16,b-131,358,121,8,paper,'#875527',2);
      ctx.save();ctx.beginPath();ctx.rect(22,b-125,346,109);ctx.clip();
      ctx.drawImage(sprites.hills,25,0,1000,349,22,b-125,346,109);
      [0,5,1,4,3].forEach((who,i)=>folk(who,64+i*66,b-9,i===2?112:93));
      ctx.restore();
    }else{
      wharfWaterPanel(b);
      voyageWake(204,b-101,260);
      wharfBoat(204,b-101,260);
      tool(4,155,b-87,42);tool(4,188,b-84,45);marketItem('fruit',168,b-104,43);
    }
    openingTune(b-(fair?181:239));
    ticket(b+17,fair?'东市三店接单，各多赚 20':'每位店员每晚多赚 10',0);
    const stats=[['我的店铺',e.finalOwned+' 家'],['当班店员',e.finalStaff+' 人'],['每晚入账','+'+money(e.finalIncome)]];
    stats.forEach(([label,value],i)=>{
      const x=74+i*121;
      text(label,x,b+61,15,'#75472c',107);
      type(value,x,b+91,23,green,700,'num','center',106);
    });
    // A souvenir records the role earned by that morning, even after promotion.
    text('Lv.'+e.finalLevel+'  '+e.finalTitle+'    ·    结余 '+money(e.balance),195,b+133,17,green,332);
    button(again?'closePhoto':'next',31,H-83,328,55,again?'回到小镇':'继续经营小镇','gold',-1,21);
  }
  function wharfWaterPanel(b){
    const top=b-202;
    ctx.drawImage(sprites.town,645,1219,441,228,0,top,W,203);
    rounded(0,top,W,203,0,grad(top,203,'#095c532d','#07564c7c'));
    line([[0,top],[390,top]],paper,2);
  }
  // A rightward stroke may collect the rest of a recipe. Only commit on release
  // inside an ingredient. Sales, contracts and upgrades always use separate taps.
  function marketSwipe(p,xy){
    if(modal||(s.stage!=='eastStory'&&s.stage!=='eastOrder')||xy[0]-p.from[0]<30)return null;
    const t=s.stage==='eastStory'?game.empireTask(s):game.eastOrder(s);
    if(!t||t.choose||t.choices[0].id!==p.id)return null;
    const {boxes,lip,bottom}=marketLayout(t);
    if(xy[1]<lip+22||xy[1]>bottom-7)return null;
    const to=boxes.findIndex(box=>Math.abs(box.x-xy[0])<=box.w/2);
    return to>t.picked.length?{t,to}:null;
  }
  function marketMove(p,xy,moved){
    if(!moved)return false;
    const result=marketSwipe(p,xy);
    if(!result&&p.marketTo==null)return false;
    p.marketTo=result?.to;p.x=xy[0];p.y=xy[1];p.drag=true;nextFrame();
    return true;
  }
  function marketUp(p,xy,to){
    const result=marketSwipe(p,xy);
    if(!result)return false;
    const t=result.t;
    for(let i=t.picked.length;i<=result.to;i++)act(t.items[i].id);
    return true;
  }
