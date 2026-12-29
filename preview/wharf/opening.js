  // HJ-FIRST-85 · the strip and counter previews use the current ledger, never grant cash.
  const introOrder=()=>s.day===1&&!expanded();
  const reserveService=()=>false;
  let cleaned=0,inspection=false,tryAt=-10000,spareAt=-10000;
  const giftText=id=>{
    const g=game.giftTerms(id);
    return !g?'':g.hand?'手作每单 +'+g.hand:'自动每分 +'+g.rate;
  };
  function firstHeader(){
    const map=s.stage==='map',back=!map&&game.canReturn(s);
    const w=reserveService()?304:366,x=12,y=65,cy=y+28;
    hud(back?'‹ 重新选货':'河街旧铺');
    target(back?'back':'rank',4,1,186,59);
    target('roadBook',x,y,w,62);
    const count=s.opened.length,orders=game.street;
    shade(4,3,()=>rounded(x,y,w,57,17,'#fff6df','#bb8441',1.4));
    line([[x+30,cy],[x+127,cy]],'#c89757',3);
    for(let i=0;i<orders.length;i++){
      const a=orders[i],cx=40+47*i,done=s.opened.includes(a);
      circle(cx,cy,20,done?green:'#f0deb7',done?green:'#cfac71',1.3);
      item(game.catalog[a].item,cx,cy,34);
      if(done)check(cx+12,cy+11,8);
    }
    const bx=x+w-60;
    text((w<350?'开店 ':'开店进度 ')+count+'/'+orders.length,(bx+131)/2,cy,17,green,bx-179);
    facade('bun',1,bx,cy+22,53,48);
    line([[x+w-22,cy-6],[x+w-16,cy],[x+w-22,cy+6]],green,2.4);
    if(map&&fx?.row&&age()<880)spill(bx,cy,age());
  }
  function dustLayout(){
    const lip=deskStart(),room=H-lip-124,d=Math.min(247,room*.85);
    return {x:195,y:lip+room*.439,d};
  }
  function dustStroke(p,xy){
    const {x,y,d}=dustLayout();
    const last=p.polishPoint||p.from;
    p.travel=Math.max(p.travel||0,Math.abs(xy[0]-p.from[0]));
    // Sample across jumps, so a single sweep works at low input rates too.
    const n=Math.max(1,Math.ceil(Math.hypot(xy[0]-last[0],xy[1]-last[1])/9));
    for(let j=0;j<=n;j++){
      const k=j/n,u=last[0]+(xy[0]-last[0])*k,v=last[1]+(xy[1]-last[1])*k;
      if(Math.abs(u-x)>d*.6||Math.abs(v-y)>d*.34)continue;
      const i=u<x-d*.16?0:u>x+d*.16?2:1;
      p.polish=(p.polish||0)|(1<<i);
    }
    p.polishPoint=xy;
  }
  function finishStroke(p,xy){
    if(!introOrder()||modal||s.stage!=='clean'||p.id!=='item')return false;
    if(Math.abs(xy[0]-p.from[0])<18&&!p.polish)return motionMiss();
    dustStroke(p,xy);
    if((p.travel||0)<18&&Math.abs(xy[0]-p.from[0])<18)return motionMiss();
    const mask=cleaned|(p.polish||0);
    if(mask===7){cleaned=0;act('wipe');}
    else{
      if(cleaned!==mask)music.cue('tap');
      cleaned=mask;guideStarted=now();nextFrame();
    }
    return true;
  }
  function radioDust(x,y,d){
    const moving=pressed?.id==='item'&&pressed.drag;
    const bits=cleaned|(pressed?.polish||0);
    for(let j=0;j<3;j++)if(!(bits&(1<<j))){
      const u=x+(j-1)*d*.32;
      ctx.save();ctx.beginPath();ctx.rect(u-d*.16,y-d*.5,d*.32,d);ctx.clip();
      dirt(x,y,d,0);ctx.restore();
      oval(u,y,24,21,'#70503365');
      for(let i=0;i<7;i++)circle(u+14*Math.sin(i*2.8),y+10*Math.cos(i),5+i*.7,'#d4b58595');
      circle(u,y,21+1.8*waver(360),null,'#ffecaa',2.1);
      star(u-10,y-11,6);
    }
    if(moving)cloth(pressed.x,pressed.y,-.23,.91);
  }
  function polishBand(){
    const bits=cleaned|(pressed?.polish||0),y=H-58;
    rounded(45,y-29,300,58,25,green,'#ffd896',1.6);
    cloth(80,y,-.16,.57);
    text('横擦亮圈',157,y,19,paper,97);
    for(let j=0;j<3;j++){
      const x=232+j*37;
      if(bits&(1<<j))check(x,y,13);
      else circle(x,y,11,'#694424','#f4cf83',1.4);
    }
  }
  function openingAction(id){
    if(modal||!introOrder())return false;
    if(id==='spare'){spareAt=now();music.cue('tap');nextFrame();return true;}
    if(id==='back'&&s.continuous&&game.canReturn(s)&&last())service={story:last(),reselect:true};
    if(id==='item'&&s.stage==='choose'){
      inspection=!inspection;tryAt=now();guideStarted=tryAt;music.cue('tap');nextFrame();return true;
    }
    if(id==='item'&&s.stage==='sell'){
      tryAt=now();guideStarted=tryAt;music.cue('tap');nextFrame();return true;
    }
    if(id==='buy'||id==='item'&&s.stage==='buy'){
      cleaned=0;inspection=false;tryAt=-10000;
    }
    return false;
  }
  // The gesture preview is entirely local. A name, a price or a tap can
  // never approve either of the two decisions involving the last part.
  function openingRelease(p,to,release){
    const st=s.stage,id=p.id;
    if(st==='map'&&service?.story&&id==='spare'){
      // Dropping the spare on unowned goods may open a quote, never a repair.
      if(p.drag&&['camera','robot'].includes(to))act(to);
      else openingAction(id);
      return true;
    }
    if(!['buy','choose','sell'].includes(st)||!['item','buyer','buy','fix','raw'].includes(id))return false;
    const rise=p.from[1]-release[1];
    const tap=id===to&&!p.drag&&Math.hypot(release[0]-p.from[0],rise)<12;
    if(st==='buy'){
      if(tap&&(id==='buy'||id==='item'&&s.order==='tea'))act(id);
      else nextFrame();
    }else if(p.drag&&rise>24&&to==='buyer'&&(id==='item'||id==='raw'&&st==='choose')){
      saleFrom=release;act(st==='choose'?'raw':'sell');
    }else if(st==='choose'&&id==='fix'&&p.drag&&rise>24&&to==='item'&&s.parts){
      inspection=false;tryAt=-10000;act('fix');
    }else{
      if(tap){
        inspection=id==='fix';
        tryAt=guideStarted=now();
        music.cue('tap');
      }
      nextFrame();
    }
    return true;
  }
  function openingChoice(a,lip){
    if(!s.continuous){
      target('buyer',9,lip-172,370,159);
      target('item',63,lip+24,264,H-lip-149);
    }
    const id=s.order,last=s.opened.length===2;
    const part=game.giftTerms(id);
    const drag=pressed?.drag&&pressed.id==='fix';
    const demo=!pressed&&stamp-tryAt<2300;
    const tip=drag?'拖到'+a.name+'上松手':
      demo?(inspection?'试一试：拖零件到旧货':'试一试：拖旧货给客人'):'剩 '+s.parts+' 枚零件 · 用掉可得'+part.name;
    sign(195,lip,280,35,tip,16);
    for(const repair of [false,true]){
      const left=repair?199:12,t=repair?'fix':'raw';
      const selected=repair?drag||demo&&inspection:demo&&!inspection;
      const y=H-63+(pressed?.id===t?2:0);
      shade(4,2,()=>rounded(left,y-49,179,101,15,selected?'#fff0c1':'#fff9e8',selected?'#ffbb46':'#b88847',selected?3:1.3));
      if(repair){
        if(!drag)tool(3,left+31,y-17,55);
      }else portrait(a.who,left+31,y-16,45);
      const textX=left+111;
      text(repair?'修理':'原卖',textX,y-31,18,green,106);
      text('净赚 '+((repair?a.full:a.base)-a.buy),textX,y-6,18,ink,106);
      rounded(left+6,y+12,167,34,10,green);
      if(repair)giftIcon(id,left+26,y+29,34);
      text(repair?giftText(id):last?'不领开店礼':'留给'+(id==='camera'?'机器人':'相机'),left+(repair?105:89),y+29,15,paper,repair?120:157);
      target(t,left,H-112,179,103);
    }
  }
  function openingCounter(){
    const a=spec(),st=s.stage,buy=st==='buy',clean=st==='clean',choose=st==='choose',sell=st==='sell';
    const {x,y,d}=dustLayout(),lip=deskStart(),radio=s.order==='tea';
    const moving=pressed?.drag&&['item','raw'].includes(pressed.id)&&(choose||sell);
    const fixing=pressed?.drag&&pressed.id==='fix';
    const preview=choose&&!moving&&(fixing||inspection&&stamp-tryAt<2300);
    const price=sell?game.sale(s):preview?a.full:a.base;
    background(lip);
    // A cool, translucent distance layer leaves the sun on the actual goods.
    rounded(0,0,W,lip,0,grad(0,lip,'#092a314e','#7d753213'));
    const top=lip-163,tall=Math.min(205,lip*.49);
    if(moving){
      rounded(9,top-13,370,163,18,'#f9c54242','#ffdd7a',3);
    }
    visitor(a.who,lip,96,tall);
    const tag=radio?clean?'把喇叭上的灰擦掉。':sell?'响了！交给我吧。':'茶馆缺台收音机。':
      sell?(s.fixed?'修好了，给我吧！':'原样我也收。'):
      preview?'修好就值这个价。':'不修也可以收。';
    talk(177,top,201,126,a.shop+' · '+a.buyer);
    text(moving?'松开交货':tag,277,top+58,17,ink,181);
    rounded(203,top+77,148,37,15,'#f2dfb3');
    token(295,top+95,10);
    text(sell?'我付':radio?'擦净给':preview?'修好给':'原卖给',247,top+95,17,ink,68);
    type(price,325,top+95,22,green,700,'num','center',40);
    if(buy&&!modal)springCat(lip);
    if(sell||choose)target('buyer',9,top-13,370,163);
    const w=H-lip-124,dy=lip+w*.46;
    const size=radio?d:Math.min(s.order==='robot'?194:223,w*(s.order==='robot'?.65:.74));
    const targetY=lip+(choose?20:6);
    if(!buy||radio)target('item',58,targetY,274,H-123-targetY);
    if(choose&&!moving)openingChoice(a,lip);
    if(fixing){
      rounded(58,targetY,274,H-123-targetY,26,'#ffd35831','#ffdc74',3);
      glow(x,dy,size*.7,'#ffd785c9');
    }
    if(buy){
      const inHand=pressed?.id==='item'||pressed?.id==='buy';
      glow(x,dy,size*.78,inHand?'#ffe49894':'#ffd8754d');
      const corner=Math.min(size*.49,130),z=dy+size*.18+(quiet?0:3*waver(234));
      for(const k of [-1,1])star(x+k*corner,z,7);
    }
    const pulse=pressed?.id==='item'&&!moving&&!clean?.96:1;
    if(moving){
      shadow(x,dy+size*.31,size*.79);
      item(a.item,pressed.x,pressed.y,size*.77);
    }else{
      orderItem(x,clean?y:dy,size*pulse);
    }
    if(!moving&&!fixing){
      if(sell||choose){
        risingArrows(331,lip+52);
        if(choose){
          trans(307,H-139,0,()=>{
            const t=quiet?0:4*waver(254);
            line([[0,13],[-14,t],[-26,-12+t]],'#ffe396',3);
            line([[-25,t],[-26,-12+t],[-13,-13+t]],paper,3);
          });
        }
      }
      if(choose)matNote(lip+w*.86,'上拖交货  ·  拖零件修');
    }
    if(fixing)trans(pressed.x,pressed.y,pressed.x/62,()=>tool(3,0,0,72));
    if(buy){
      const trade=a.full>a.base,canFix=trade&&s.parts;
      const title=radio?'擦净交货':canFix?'原卖 / 修理':'原样交货';
      shade(4,2,()=>rounded(10,H-99,370,85,19,'#163e33','#cfac70',1.6));
      text(title,98,H-74,16,paper,146);
      text('净赚 '+(a.base-a.buy)+(canFix?' / '+(a.full-a.buy):''),98,H-42,22,gold,144);
      const press=pressed?.id==='buy'||pressed?.id==='item';
      const v=H-57+(press?2:0);
      enamel(192,v-39,183,78,'gold',14);
      token(217,v,12);text('付 '+a.buy+' 收下',300,v,23,paper,135);
      target('buy',192,H-96,183,78);
    }else if(clean){
      polishBand();
    }else if(sell||choose&&moving){
      const reward=sell&&s.fixed?game.giftTerms(s.order):null;
      rounded(17,H-94,356,76,18,green,'#f1d59b',1.5);
      if(reward){
        giftIcon(s.order,65,H-56,59);
        text('交货得'+reward.name,218,H-40,16,gold,248);
      }
      text('上拖交货 · 净赚 '+(price-a.buy),reward?218:195,H-(reward?72:56),20,paper,262);
    }
    firstHeader();
  }
  function giftIcon(source,x,y,d){
    if(source==='camera'){
      trans(x,y,-.1,()=>{
        rounded(-d*.48,-d*.41,d*.96,d*.82,4,'#84481e','#ffc861',2);
        rounded(-d*.41,-d*.345,d*.82,d*.69,3,'#fff9dc');
        facade('bun',1,0,d*.275,Math.min(69,d*.75),d*.57);
        star(d*.3,-d*.22,d*.085,'#ffda64');
      });
    }else if(source==='robot')item(game.catalog.robot.item,x,y,d);
  }
  function firstDoor(id,x,y){
    const a=game.catalog[id],spare=!!s.parts;
    const cy=y-39+(pressed?.id===id?3:0);
    const tag=spare?giftText(id):'原卖赚 '+(a.base-a.buy);
    shade(4,2,()=>rounded(x-86,cy-43,172,90,16,'#fff4d9','#8d5029',1.6));
    item(a.item,x-56,cy-16,49);
    text(a.name,x+26,cy-27,17,green,104);
    text(spare?'修好得'+game.giftTerms(id).name:a.shop,x+26,cy-5,15,ink,109);
    rounded(x-81,cy+11,162,31,13,green);
    if(spare)giftIcon(id,x-60,cy+25,33);
    text(tag+' ›',x+(spare?13:0),cy+26,16,paper,122);
  }
  function firstReceipt(y,r){
    const gift=game.gift(s),two=s.opened.length===1;
    const prompt=two?'只够修一件，想要哪份开店礼？':gift.source?'已得'+gift.name+' · 再交最后一单':'还剩一枚零件，修好能拿开店礼';
    const label=two&&stamp-spareAt<2100?'点一家店选货，再决定要不要修':prompt;
    shade(5,-2,()=>rounded(-1,y,392,100,18,grad(y,85,'#fffae6','#f3dbac'),'#a46632',1.6));
    roadBar(y+2,295,label);
    if(gift.source)giftIcon(gift.source,347,y+38,55);
    else{
      const drag=pressed?.id==='spare'&&pressed.drag;
      tool(3,drag?pressed.x:343,drag?pressed.y:y+38,54);
      target('spare',313,y+5,67,67);
    }
  }
  function firstShopAction(id){
    if(s.stage!=='map'||(modal&&modal!=='guild'))return false;
    if(id==='hangGift'){
      if(!game.gift(s).canHang||!chamberStep(id))return true;
      const gift=game.gift(s);
      if(s.continuous)receipt={time:now(),gift:true,label:gift.name+'已挂 · '+giftText(gift.source)};
      music.cue('celebrate');guard=now()+380;nextFrame();return true;
    }
    if(modal||id!=='firstHire'&&id!=='earnWage')return false;
    const a=game.business(s,'bun');
    if(!a?.owned||a.staff||focus!=='bun')return true;
    if(id==='earnWage'&&streetOffer){act('guestOrder');return true;}
    act('bun');
    if(id==='firstHire'&&s.stage==='crafts'&&a.canHire)act(a.hire);
    return true;
  }
  function giftPlate(x,y,gift){
    shade(4,2,()=>rounded(x-112,y-23,224,46,17,'#932e16','#ffdf80',2));
    giftIcon(gift.source,x-89,y,44);
    text('挂上'+gift.name,x+15,y-9,16,paper,148);
    text('免费 · '+giftText(gift.source),x+15,y+11,14,gold,158);
    text('›',x+97,y,20,paper,12);
    target('hangGift',x-114,y-28,228,56);
  }
  function openingPlan(g,a,b){
    if(focus!=='bun'||!s.milestones.breakfast)return false;
    const shop=game.business(s,'bun'),gift=game.gift(s);
    const x=clamp(a,120,205),y=Math.min(b+73,groundEnd()-34);
    if(gift.canHang){giftPlate(x,y,gift);return true;}
    return !!staffPlan(shop,g);
  }
  function shopKeepsake(id,x,foot,d){
    if(id!=='bun'||!s.guild.gift)return;
    const left=x-d*.364,size=clamp(d*.32,25,67),y=foot-d*.182;
    const p=quiet?1:fx?.id==='hangGift'?clamp(age()/700):1;
    const rope=foot-d*.385;
    line([[left,rope],[left-size*.22,y],[left+size*.22,y],[left,rope]],'#5f3418',2.7);
    circle(left,rope,3.2,'#ffdd8c','#643516',1);
    trans(left,y-17*(1-ease(p)),quiet?0:.036*waver(380),()=>{
      const k=1+.19*Math.sin(p*Math.PI);
      circle(0,2,size*.49,'#1b453a','#ffda8a',1.6);
      giftIcon(s.guild.gift,0,0,size*k);
      if(size>36)star(size*.36,-size*.28,5+(quiet?0:2*waver(250)));
    });
    if(p<1)spill(left,y,age());
  }
  function startupCaption(a,done,prior){
    if(!a?.owned||a.id!=='bun')return prior;
    const gift=game.gift(s);
    if(gift.canHang)return '开店礼 · 点一下或拖到店上';
    if(fx?.id==='hangGift'&&gift.active)return gift.name+' · '+giftText(gift.source);
    if(s.continuous)return a.staff?'店员持续当班，回小镇收账':a.canHire?'请人看店，持续赚取店款':'点气泡接活，攒钱请店员';
    if(a.staff&&s.day===1)return '点「明天」领店员货款 '+a.auto;
    if(done&&last()?.giftBonus)return '含招牌照加价 +'+last().giftBonus;
    if(s.day===1&&!a.staff)return a.canHire?'请人看店，明天有收入':'点气泡接活，攒钱请店员';
    return prior;
  }
