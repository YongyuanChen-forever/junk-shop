  // HJ-FIRST-85 · the strip and counter previews use the current ledger, never grant cash.
  const introOrder=()=>s.day===1&&!expanded();
  const reserveService=()=>false;
  let cleaned=0,inspection=false,tryAt=-10000,spareAt=-10000;
  const giftText=id=>id==='camera'?'亲做每单 +8':'自动每分 +5';
  function firstHeader(){
    const map=s.stage==='map',back=!map&&game.canReturn(s);
    const narrow=reserveService(),w=narrow?306:368,x=11,y=61;
    hud(back?'‹ 重新选货':'旧货摊主');
    target(back?'back':'rank',4,3,186,54);
    const handed=s.opened.length;
    if(!map)target('roadBook',x+2,y,235,87);
    shade(4,3,()=>rounded(x,y,w,88,17,grad(y,88,'#fff9e3','#f6deb4'),'#784720',1.4));
    rounded(x+4,y+4,w-8,80,14,null,'#c49a60',.85);
    const ready=s.cash>=100,forecast=!map&&s.stage!=='buy';
    const delta=100-s.cash;
    const funds=forecast?(s.stage==='choose'&&!inspection?'原卖后 ':'交货后 ')+(s.cash+(s.stage==='choose'&&inspection?spec().full:game.sale(s))):ready?'开店钱已够':'还差 '+delta;
    const mid=narrow?219:272;
    type('交 3 单，攒 100 开早餐店 ›',27,y+24,20,green,700,'kai','left',mid-33);
    for(let i=0;i<3;i++){
      const a=game.street[i],cx=45+i*(narrow?38:45),cy=y+58;
      const done=s.opened.includes(a);
      if(i!==2)line([[cx+12,cy],[cx+29,cy]],'#c39048',2.6);
      circle(cx,cy,16.5,done?'#24604e':'#fff8dd',done?green:'#bd8c47',1.5);
      item(game.catalog[a].item,cx,cy,29);
      if(done)check(cx+10,cy+10,7);
    }
    const left=narrow?144:164;
    if(ready&&!forecast)check(left+9,y+58,9);else token(left+9,y+58,9);
    text(funds,left+25,y+58,15,ready&&!forecast?green:rust,mid-left-18,'left');
    const bx=narrow?268:325;
    facade('bun',1,bx,y+57,narrow?70:84,51);
    rounded(bx-31,y+58,62,22,10,green);
    text(handed+' / 3',bx,y+69,15,paper,54);
    if(map&&fx?.row&&age()<880)spill(bx,y+48,age());
  }
  function dustLayout(){
    const lip=deskStart(),room=H-lip-124,d=Math.min(211,room*.79);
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
    text('擦净灰尘',157,y,19,paper,97);
    for(let j=0;j<3;j++){
      const x=232+j*37;
      if(bits&(1<<j))check(x,y,13);
      else circle(x,y,11,'#694424','#f4cf83',1.4);
    }
  }
  function openingAction(id){
    if(modal||!introOrder())return false;
    if(id==='spare'){spareAt=now();music.cue('tap');nextFrame();return true;}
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
  function openingChoice(a,lip){
    const id=s.order,dy=H-61;
    const lastChance=s.opened.length===2;
    const other=id==='camera'?'机器人':'相机';
    const help=lastChance?'最后一单 · 零件不用就留在旧铺':'只剩 1 枚零件 · 也能留给'+other;
    sign(195,lip+6,288,33,inspection?'修好后收 '+a.full+' · 还能拿开店礼':help,16);
    target('item',63,lip+24,264,H-lip-149);
    const dragging=pressed?.id==='fix'&&pressed.drag;
    matNote(lip+(H-lip-124)*.843,dragging?'松手装零件':'上拖交货 · 或拖零件到物品');
    target('buyer',9,lip-172,370,159);
    for(const fix of [false,true]){
      const left=fix?199:12,t=fix?'fix':'raw';
      const y=dy+(pressed?.id===t?2:0);
      shade(4,2,()=>rounded(left,y-48,179,92,15,fix?'#963316':'#124539','#ffdc86',1.65));
      if(fix&&!dragging)tool(3,left+32,y-13,50);else if(!fix)portrait(a.who,left+32,y-12,42);
      text(fix?'拖来修':'拖货原卖',left+111,y-28,18,paper,105);
      text('净赚 '+((fix?a.full:a.base)-a.buy),left+111,y-5,17,gold,106);
      line([[left+12,y+11],[left+167,y+11]],'#ffe3a888',1);
      text(fix?'开店礼 · '+giftText(id):lastChance?'放弃开店礼':'留给'+other, left+90,y+28,14,paper,160);
      target(t,left,dy-49,179,95);
    }
    if(dragging){
      glow(195,lip+(H-lip-124)*.44,69,'#ffd87180');
      trans(pressed.x,pressed.y,pressed.x/52,()=>tool(3,0,0,76));
    }
  }
  function giftIcon(source,x,y,d){
    if(source==='camera'){
      trans(x,y,-.1,()=>{
        rounded(-d*.48,-d*.41,d*.96,d*.82,4,'#84481e','#ffc861',2);
        rounded(-d*.41,-d*.345,d*.82,d*.69,3,'#fff9dc');
        facade('bun',1,0,d*.275,d*.75,d*.57);
      });
    }else if(source==='robot')workArt('makeRobot',x,y,d);
  }
  function firstDoor(id,x,y){
    const a=game.catalog[id],spare=!!s.parts,worth=a.full-a.buy;
    const cy=y-39+(pressed?.id===id?3:0);
    const price=spare?'修好赚 '+worth:'原卖赚 '+(a.base-a.buy);
    const tag=spare?giftText(id):'点这里收货';
    shade(4,2,()=>rounded(x-86,cy-43,172,90,16,'#fff4d9','#8d5029',1.6));
    item(a.item,x-51,cy-11,61);
    text(a.shop,x+27,cy-28,16,green,103);
    text(price,x+27,cy-6,16,rust,106);
    rounded(x-81,cy+11,162,31,13,spare?green:rust);
    if(spare)giftIcon(id,x-60,cy+25,32);
    text(tag,x+(spare?12:0),cy+26,16,paper,120);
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
    const left=x-d*.392,size=clamp(d*.29,22,65),y=foot-d*.174;
    const p=fx?.id==='hangGift'?clamp(age()/700):1;
    trans(left,y-27*(1-ease(p)),.036*waver(380),()=>{
      const k=1+.19*Math.sin(p*Math.PI);
      glow(0,0,size*.76,'#ffeb8ccc');
      giftIcon(s.guild.gift,0,0,size*k);
      if(size>36)star(size*.36,-size*.28,5+2*waver(250));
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
