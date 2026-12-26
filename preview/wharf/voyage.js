  // Chapter III. The street, repair bench and departure share a single boat.
  // The cutout follows the actual bamboo canopy on the daylight street painting.
  function wharfBell(x,y,r,pull=0){
    trans(x,y-r*.94,.06*waver(380)+pull*.24,()=>{
      ctx.scale(r/30,r/30);
      const edge='#683612';
      line([[0,-4],[0,10]],edge,5);
      line([[0,-4],[0,10]],gold,2);
      circle(0,10,6,edge,'#ffdc71',3);
      const brass=ctx.createLinearGradient(-22,0,24,5);
      for(const [k,c] of [[0,'#9b541a'],[.3,'#fff3a8'],[.51,'#ffc554'],[.87,'#a55714'],[1,gold]])brass.addColorStop(k,c);
      ctx.beginPath();ctx.moveTo(-23,44);ctx.quadraticCurveTo(-18,40,-16,26);
      ctx.bezierCurveTo(-14,7,14,7,16,26);ctx.quadraticCurveTo(18,40,23,44);
      ctx.closePath();paint(brass,edge,2);
      for(const [h,w] of [[23,15],[38,19],[44,23]])rounded(-w,h-2,w*2,4,2,brass,edge,1);
      flower(0,30,6,'#944019','#f6d277');
      oval(0,46,23,4,edge,'#f3bf5e',1.5);
      line([[0,46],[0,65]],'#932611',3);
      circle(0,53,4,brass,edge,1);
      poly([[-2,58],[2,58],[6,70],[-5,70]],'#ed5031','#8e2e15',1.4);
      star(-10,19,4);
    });
  }
  function wharfAxle(x,y,d){
    trans(x,y,0,()=>{
      ctx.scale(d/56,d/56);
      circle(0,0,27,'#393028','#572609',2);
      circle(0,0,24,grad(-24,48,'#b7cdb9','#40575c'),'#ffe299',2);
      circle(0,0,15,'#222c30','#30241a',1.7);
      circle(-3,-2,10,'#8e9989','#efcd8b',1.6);
      rounded(-8,-7,10,10,1.4,'#1b292a','#566466',1);
      for(let i=0;i<6;i++){circle(0,20,2,'#5b4225',gold,1);ctx.rotate(tau/6);}
    });
  }
  function wharfBoat(x,y,d,heightRatio=1){
    const w=s.wharf,night=w.route&&d>150,detail=d>150;
    const mounted=w.parts.includes('mount');
    trans(x,y,0,()=>{
      ctx.scale(d/342,d*heightRatio/342);
      trans(-868,-1126,0,()=>{
        // Paint the hull and roof separately so that passengers sit behind the gunwale.
        function slice(){
          ctx.save();ctx.closePath();ctx.clip();
          ctx.drawImage(sprites.town,696,1050,345,161,696,1050,345,161);
          if(night)rounded(696,1050,345,161,0,'#7c331436');
          ctx.restore();
        }
        const cabin=[[782,1100],[935,1081],[984,1098],[984,1149],[856,1173],[782,1176]];
        poly(cabin,grad(1093,80,'#4a2115',night?'#ffc05e':'#bf7529'));
        if(w.route==='guests'){
          folk(1,818,1176,55);folk(0,892,1171,48);folk(5,954,1157,45);
        }else if(w.route==='goods'){
          for(let i=0;i<4;i++)tool(4,810+i*46,1148-i*5,53);
          goods(0,784,1150,45);goods(2,950,1133,52);
        }else{
          // Preserve the woven side screens of the original, empty boat.
          poly(cabin);slice();
        }
        ctx.beginPath();ctx.moveTo(698,1163);ctx.lineTo(782,1143);ctx.lineTo(783,1174);
        ctx.quadraticCurveTo(910,1174,1007,1144);ctx.lineTo(1008,1120);
        for(const [px,py] of [[1017,1122],[1023,1108],[1027,1108],[1021,1123],[1037,1128],[1032,1136],[1028,1137]])ctx.lineTo(px,py);
        ctx.quadraticCurveTo(1007,1196,773,1206);ctx.quadraticCurveTo(722,1210,711,1174);
        ctx.lineTo(698,1171);slice();
        ctx.beginPath();ctx.moveTo(774,1108);ctx.quadraticCurveTo(792,1072,821,1070);
        ctx.lineTo(937,1054);ctx.quadraticCurveTo(979,1049,995,1103);
        ctx.lineTo(858,1128);ctx.lineTo(850,1116);ctx.lineTo(774,1109);slice();
        for(const [n,a,b] of [[782,1108,1175],[857,1126,1171],[928,1115,1161],[984,1106,1150]]){
          const post=[[n,a],[n,b]];
          line(post,'#733a16',5);line(post,'#f7bf69',2);
        }
        ctx.beginPath();ctx.moveTo(782,1174);ctx.quadraticCurveTo(910,1174,1008,1144);
        paint(null,'#733a16',7);paint(null,'#ffcf77',3);
      });
      const post=[[-99,34],[-99,-79],[-137,-79]];
      line(post,'#482914',8);line(post,'#b97739',4);
      line([[-99,-50],[-124,-79]],'#73441b',4);
      wharfBell(-128,-41,29);
      if(mounted){
        trans(83,37,quiet?0:stamp*.00051,()=>tool(3,0,0,w.gear==='big'?73:55));
        if(detail){
          glow(-10,-5,36,'#ffec6699');object(3,-10,-4,50);
          if(w.route){
            glow(126,-21,39,'#ffcf7482');object(3,126,-21,47);
          }
        }
      }else wharfAxle(83,37,53);
    });
  }

  // Keep the bridge and moving water visible as the camera closes in on the quay.
  let wharfRiver=null;
  function wharfWater(bottom,night,y){
    const art=night?sprites.dusk:sprites.town;
    const sy=877-y*1.42;
    ctx.drawImage(art,349,sy,554,884-sy,0,0,W,y+5);
    // Feather a foreground strip of the same river once, leaving the hull over
    // open water even on tall phones. Reuse the strip between animation frames.
    if(wharfRiver?.night!==night){
      const strip=document.createElement('canvas');
      strip.width=412;strip.height=228;
      const c=strip.getContext('2d');
      c.drawImage(art,645,1219,441,228,0,0,412,228);
      c.globalCompositeOperation='destination-in';
      const fade=c.createLinearGradient(0,0,0,72);
      fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'#000000');
      c.fillStyle=fade;c.fillRect(0,0,412,228);
      wharfRiver={strip,night};
    }
    ctx.drawImage(wharfRiver.strip,0,y-101,W,bottom-y+102);
    rounded(0,y,W,bottom-y+1,0,grad(y,bottom-y,night?'#06234100':'#095c5300',night?'#092039bd':'#07564c96'));
    if(quiet)return;
    for(let i=0;i<6;i++)springGlimmer(55+i*54,bottom-24-(i%3)*38,8,stamp*.002+i*1.4,night);
  }
  function voyageWake(x,y,d){
    trans(x,y,-.09,()=>{
      const r=d/342;
      ctx.scale(r,r);
      oval(0,66,150,17,'#32231e67');
      for(let i=0;i<4;i++){
        const dx=6*waver(460)*(i%2?-1:1);
        const left=-169+dx+i*24,b=65+i*8;
        ctx.beginPath();ctx.moveTo(left,b-10);
        ctx.quadraticCurveTo(left-2,b,left+60,b);
        ctx.moveTo(105+dx,b-6);ctx.lineTo(176+dx-i*18,b-9);
        paint(null,i%2?'#c2fce4aa':'#fff8b9cd',1.6);
      }
    });
  }
  function wharfFocus(x,y,r){
    const t=waver(380);
    circle(x,y,r+3+2*t,'#ffce5d1c','#5932189e',4);
    circle(x,y,r+3+2*t,null,'#ffe196',2.6);
    star(x+r*.7,y-r*.7,7+2*t,paper);
  }
  function wharfHead(name){
    hud('第'+s.day+'天 · '+name);
    button('back',12,69,84,42,'回街上','beige',-1,15);
  }
  function inspectBoat(){
    const y=Math.round(H*.59),w=s.wharf,partial=w.parts.length;
    wharfWater(H-130,false,y);
    wharfHead('老渡口');
    const bell=w.parts[0]==='bell';
    storyQuote(1,43,131,'小满',!partial?'陈叔没记错！就在石桥下。':bell?'叮！和录像里一模一样。':'轮轴上少了个齿轮。',
      !partial?'跟旧照比比，看看哪儿坏了。':bell?'再看看，轮子怎么不转？':'船铃还响吗？');
    trans(324,Math.min(y-141,259),.1,()=>oldDockPrint(0,0,90));
    voyageWake(195,y,342);wharfBoat(195,y,342);
    for(const [id,x,cy,label] of [['bell',67,y-41,'旧铜铃'],['axle',278,y+37,'空轮轴']]){
      const found=w.parts.includes(id),by=cy-73;
      if(found){
        check(x+22,cy+17,15);badge(x,by,101,id==='bell'?'还能响':'缺齿轮');
        if(fx?.id===id){
          spill(x,cy,age());
          if(id==='bell')bellEcho(x,cy,27,age());
        }
      }else{
        wharfFocus(x,cy,38);
        const top=by+3*waver();
        sign(x,top,95,32,label,16,'#8f3421');
        poly([[x-6,top+16],[x+6,top+16],[x,top+23]],paper);
        target(id,x-54,by-20,108,147);
      }
    }
    ticket(H-111,'验船  '+partial+' / 2',0);
    type(partial?'再点一处发亮的零件':'点船上的铜铃和轮轴',195,H-62,23,green,700,'kai');
  }
  function wharfPicture(ticket){
    if(!ticket){
      for(const a of [.09,-.11])trans(0,0,a,()=>{
        rounded(-63,-52,126,107,3,paper,'#996435',1.4);
        ctx.drawImage(sprites.town,638,1003,448,290,-57,-46,114,84);
        rounded(-57,-46,114,84,0,'#b274383d');
        type('河 街 旧 影',0,46,10,'#7a492e',700,'kai');
      });
      return;
    }
    for(const [i,a] of [.17,-.12].entries())trans(0,i*32-16,a,()=>{
      rounded(-66,-32,132,64,6,i?'#f9e6b5':'#b1d7c6','#865b35',1.7);
      rounded(-62,-28,124,56,4,null,i?rust:green,1);
      ctx.drawImage(sprites.town,682,1016,386,235,-58,-22,66,44);
      for(let j=0;j<6;j++)line([[17,-26+9*j],[17,-21+9*j]],'#9f563c',1);
      type('船票',39,-9,18,rust,700,'kai');
      text('0'+(2-i),39,12,14,rust);
    });
  }
  function wharfDisplay(id,x,y,d){
    trans(x,y,0,()=>{
      ctx.scale(d/140,d/140);
      if(id==='gearBig'||id==='gearSmall'){
        const large=id==='gearBig',z=large?134:91;
        trans(0,0,quiet?0:stamp*(large ? .00021:-.00036),()=>tool(3,0,0,z));
        star(-.25*z,-.3*z,6+waver());
      }else if(id==='teaPack'){
        tool(4,-13,9,109);goods(0,31,-11,101);
      }else if(id==='teaSeat'){
        unit(0,0,5,139);goods(1,42,37,68);
        if(!quiet)for(let j=0;j<2;j++){
          const p=(stamp/1840+j*.43)%1;
          ctx.save();ctx.globalAlpha=.73*Math.sin(p*Math.PI);
          ctx.beginPath();ctx.moveTo(-25+j*12,-26-p*29);
          ctx.quadraticCurveTo(-37+j*12,-36-p*29,-21+j*12,-46-p*29);
          paint(null,paper,2.3);ctx.restore();
        }
      }else if(id==='routeGoods'){
        tool(4,-25,-20,87);tool(4,25,11,93);goods(0,-34,20,80);
      }else if(id==='routeGuests'){
        ctx.save();rounded(-72,-69,144,119,11);ctx.clip();
        folk(0,-30,48,102);folk(5,25,49,96);
        ctx.restore();goods(2,34,29,59);
      }else wharfPicture(id==='photoCard');
    });
  }
  function voyageChoices(lip,caption){
    const available=H-lip,cy=lip+available*.352,deck=s.day===20;
    const d=Math.min(140,(available-156)*.79);
    sign(195,lip,Math.min(356,caption.length*16+42),35,caption,16);
    const options=game.wharfTask(s).choices;
    options.forEach(({id,name,detail},i)=>{
      const x=103+184*i,held=pressed?.id===id,drag=held&&pressed.drag;
      shadow(x,cy+d*.39,d*.93);
      if(held||deck&&invalid?.id==='deck'&&stamp-invalid.at<480)glow(x,cy,d*.76);
      if(!drag)wharfDisplay(id,x,cy-(held?6:0),d);
      const baseline=deck?H-130:Math.max(cy+d*.46+14,H-163);
      shade(4,1,()=>type(name,x,baseline,20,held?gold:paper,700,'kai','center',143),'#341904');
      for(const side of [-1,1])diamond(x+side*55,baseline,4,gold);
      shade(3,2,()=>text(detail.replace('每单','分店每单'),x,H-51,15,paper,172),'#32170e');
      target(id,x-87,lip+22,174,available-47);
    });
    if(deck&&pressed?.drag&&options.some(o=>o.id===pressed.id)){
      glow(pressed.x,pressed.y,72);wharfDisplay(pressed.id,pressed.x,pressed.y,100);
    }
  }
  function wharfMerchant(){
    const {site}=game.wharfTask(s),a=game.catalog[site],lip=Math.round(H*.515);
    const [sx,sy,span,first,second,action]={
      robot:[0,705,549,'修船？我有现成的轮。','大轮载货，小轮载客。','点一枚齿轮带回去'],
      tea:[0,0,610,'开船那天，喝新茶吧。','卖掉，还是给船客尝鲜？','点茶包卖出，或点壶留茶'],
      camera:[571,239,515,'旧照又洗了两张。','印在船票上，准能招来客。','点老照片卖出，或点船票印制']
    }[site];
    ctx.drawImage(sprites.town,sx,sy,span,span*lip/W,0,0,W,lip+1);
    rounded(0,lip-214,W,214,0,grad(lip-214,214,'#35200d00','#251307bd'));
    const hall=sprites.hall;
    ctx.drawImage(hall,0,953,hall.width,487,0,lip,W,H-lip-88);
    ctx.drawImage(hall,0,1440,hall.width,hall.height-1440,0,H-89,W,90);
    wharfHead(a.shop);
    visitor(a.who,lip,92,Math.min(197,lip*.51));
    const y=lip-143;
    talk(178,y,200,115,a.buyer);
    text(first,278,y+58,16,ink,177);text(second,278,y+85,15,green,177);
    voyageChoices(lip,action);
  }
  function wharfWorkshop(){
    const w=s.wharf,b=s.bridge,ready=w.parts.includes('mount');
    const h=H-102,lip=h*.642,cy=lip-h*.104,gear=ready?'ring':'mount';
    const drag=pressed?.id===gear&&pressed.drag,delta=drag?clamp((pressed.y-pressed.from[1])/72):0;
    ctx.drawImage(sprites.front,0,0,W,h);
    wharfHead('桥头分店');
    type('河街'+jobName(b.sign),195,h*.254,25,paper,700,'kai','center',181);
    for(const k of [-1,1])diamond(195+95*k,h*.254,5,gold);
    shadow(248,lip,152);
    object(8,314,lip-25,56);wharfAxle(237,cy,92);
    const t=ready&&fx?.id==='mount'?ease(clamp(age()/430)):1;
    if(ready){
      trans(237,cy,quiet?0:stamp*.00075+(1-t)*2.2,()=>tool(3,0,0,(w.gear==='big'?115:98)*(1.2-.2*t)));
      spill(237,cy,age());check(279,cy+33,14);
    }else{
      wharfFocus(237,cy,46);target('spindle',170,cy-60,134,120);
    }
    line([[111,h*.402],[111,cy-47+delta*28]],gold,2.5);
    wharfBell(111,cy-8+delta*28,42,delta);
    if(ready){wharfFocus(111,cy,48);target('ring',48,cy-65,125,150);}
    const choice=game.wharfTask(s).choices[0];
    sign(195,lip+18,ready?232:248,35,ready?'点铜铃，或往下拉响它':'点齿轮安装，或拖到轮轴上',16);
    if(!ready){
      const y=lip+46+(H-136-lip-46)*.5,d=Math.min(113,H-136-lip-46);
      shadow(195,y+d*.41,d);
      const x=drag?pressed.x:195,ty=drag?pressed.y:y;
      glow(x,ty,d*.67);tool(3,x,ty,w.gear==='big'?d:d*.84);
      target('mount',112,lip+40,166,H-lip-173);
    }else{
      storyQuote(3,43,(lip+H-145)*.5-21,'陈叔','齿轮转了！再试试那只铃。','一声靠岸，两声开船。');
    }
    ticket(H-107,ready?jobName(b.sign)+' · 试航':choice.name,0);
    text(choice.detail,195,H-63,18,green);
  }
  function loadBoat(){
    const lip=Math.round(H*.56),y=lip-103+2*waver(600),drag=pressed?.drag;
    wharfWater(lip,false,lip-103);
    wharfHead('老渡口');
    storyQuote(1,43,120,'小满','今晚装船，明晚出发！','选好航线，分店每单都有分成。');
    voyageWake(195,y,292);wharfBoat(195,y,292);
    if(drag||pressed?.id==='deck'){
      glow(195,y,111);
      rounded(40,y-78,310,155,39,null,paper,2.7);
    }
    target('deck',40,y-78,310,155);
    ctx.drawImage(sprites.lane,0,430,702,445,0,lip,W,H-lip);
    rounded(0,lip,W,H-lip,0,grad(lip,H-lip,'#5b2d1200','#3f180cdd'));
    voyageChoices(lip,'点货箱或街坊，也能拖上船');
  }
  function wharfWhistle(x,y,pull){
    const ink='#623215';
    trans(x,y,0,()=>{
      rounded(-5,-3,10,64,4,grad(0,64,gold,'#bf762e'),ink,2);
      rounded(-13,45,26,10,3,gold,ink,2);
      line([[1,3],[17,15],[17,41+pull]],paper,3);
      rounded(8,34+pull,18,29,9,rust,gold,2);
      poly([[12,45+pull],[22,45+pull],[17,52+pull]],paper);
      const brass=grad(-16,33,'#fff9b5','#d9771d');
      poly([[-26,-15],[2,-7],[18,-7],[18,7],[2,7],[-26,15]],brass,ink,2);
      oval(-26,0,6,15,'#874513','#ffd87d',3);
      rounded(4,-10,9,20,3,brass,ink,1.6);
      star(-9,-7,5);
    });
  }
  function depart(){
    const y=H*.592,cargo=s.wharf.route==='goods',{income,bonus}=game.ferry(s);
    wharfWater(H-156,true,y);
    wharfHead('首航');
    storyQuote(1,43,127,'小满',cargo?'货箱都码齐了！':'大家都坐稳了！','桥头的灯亮了，开船吧。');
    voyageWake(195,y,342);wharfBoat(195,y,342);
    const dx=326,dy=y-79,pull=pressed?.id==='sail'?clamp(pressed.y-pressed.from[1],0,52):0;
    wharfFocus(dx-7,dy+7,40);
    wharfWhistle(dx,dy,pull);
    sign(303,dy-59,126,32,'鸣笛开船',16,'#983918');
    target('sail',238,dy-77,141,184);
    ticket(H-137,(cargo?'货运':'客运')+' · 点汽笛或下拉红绳',0);
    type('首航收 '+money(income),195,H-89,25,green,700,'kai');
    text('以后分店每单  +'+money(bonus),195,H-49,17,rust);
  }
  function voyageEnding(){
    const w=s.wharf,again=modal==='voyagePhoto',total=game.ferry(s),cargo=w.route==='goods';
    const b=H-225,p=again?1:ease(clamp(age()/1150)),x=195+62*(1-p),y=b-132+2*waver(460);
    wharfWater(b,true,b-132);
    rounded(0,0,W,b,0,grad(0,b,'#091632d9','#111b3100'));
    skyBurst(74,114,80,0);skyBurst(326,91,83,860);
    type('渡 船 回 来 了',195,57,17,gold,700,'kai');
    shade(5,2,()=>type(w.ending,195,105,37,paper,700,'kai'));
    const quote=cargo?'陈叔捎回了码头的早饭订单。':'桂奶奶领着船客，来东市吃早饭了。';
    sign(195,164,315,37,quote,15);
    voyageWake(x,y,322);wharfBoat(x,y,322);
    if(!again)spill(195,y,age());
    ticket(b+19,cargo?'首航 · 运货到埠':'首航 · 满船到埠',0);
    for(const [cx,title,value] of [[76,'首航入账',signed(total.income)],[195,'分店每单',signed(total.bonus)],[314,'首航后结余',money(w.balance)]]){
      text(title,cx,b+71,15,'#75472c');
      type(value,cx,b+104,24,cx===195?rust:green,700,'num','center',109);
    }
    button(again?'closePhoto':'next',32,H-85,326,58,again?'返回河街':cargo?'去东市 · 接码头的订单':'去东市 · 招待船客','gold',-1,21);
  }
  function voyage(){
    if(s.done)voyageEnding();
    else if(s.day===15)inspectBoat();
    else if(s.day<=18)wharfMerchant();
    else if(s.day===19)wharfWorkshop();
    else if(s.day===20)loadBoat();
    else depart();
  }
  // Only completed actions go to the rule layer. No dragging is required.
  function voyageMove(p,xy,moved){
    if(!moved||modal||s.stage!=='voyage'||s.done)return false;
    if(!['mount','ring','routeGoods','routeGuests','sail'].includes(p.id))return false;
    p.drag=true;p.x=xy[0];p.y=xy[1];nextFrame();return true;
  }
  function voyageUp(p,xy,to){
    if(modal||s.stage!=='voyage'||s.done)return false;
    if(p.id==='deck'){invalid={id:'deck',at:now()};music.cue('tap');nextFrame();}
    else if(p.id==='spindle'&&to==='spindle')act('mount');
    else if(p.id==='mount'&&to==='spindle')act('mount');
    else if((p.id==='routeGoods'||p.id==='routeGuests')&&to==='deck')act(p.id);
    else if((p.id==='ring'||p.id==='sail')&&xy[1]-p.from[1]>22)act(p.id);
    else return false;
    return true;
  }
