  // The receipt is a view of the completed sale. Only game.step can credit it.
  let saleFrom=null;
  function counterLots(left,lip,room,elapsed){
    const pair=left.length>1,tag=lip+room*.84,part=!!s.parts;
    const drop=1-ease(clamp(elapsed/240)),dy=drop*18;
    firstHeader();
    left.forEach((id,i)=>{
      const a=game.catalog[id],x=pair?93+204*i:part?151:195;
      const robot=id==='robot',d=Math.min(robot?178:154,room*(robot?.61:.75));
      const foot=tag-(robot?35:45),down=pressed?.id===id?4:0;
      const y=foot-d*(robot?.397:.285)-dy+down;
      visitor(a.who,lip,x+(x<195?-1:1)*drop*105,Math.min(186,lip*.48));
      shadow(x,foot,d*(robot?.68:.96));
      glow(x,y,d*.62,down?'#ffcf7399':'#ffdf7f33');
      item(a.item,x,y,d);
      const v=tag+down-dy;
      line([[x-24,foot-dy+down],[x,v-10],[x+24,foot-dy+down]],'#d6a760',2.3);
      shade(3,2,()=>rounded(x-68,v-18,136,36,7,'#fff2cf','#ad692f',1.8));
      circle(x,v-13,2.5,'#81431d',gold,1);
      text(part?giftText(id):'原卖赚 '+(a.base-a.buy),x,v+2,17,green,123);
      target(id,x-72,lip+20,144,tag-lip+5);
    });
    if(part){
      const x=pair?195:285,y=lip+room*.45,drag=pressed?.id==='spare'&&pressed.drag;
      shadow(x,y+22,63);
      tool(3,drag?pressed.x:x,drag?pressed.y:y,pressed?.id==='spare'?63:56);
      text('×'+s.parts,x,y+42,17,paper,44);
      target('spare',x-30,y-29,60,83);
    }
    sign(195,lip,236,37,stamp-spareAt<2100?'先收下旧货，再拖齿轮修':'点旧货看报价',18);
    ticket(H-92,part?'修好才有加成 · 也可原样卖':'齿轮已用完 · 可原样卖',0);
    roadBar(H-74,219);
    button('serveBack',239,H-70,138,56,'回小镇','jade',-1,18);
  }
  function storyReceipt(r){
    const {id,got,profit}=r,tea=id==='pot'||id==='snack',pot=id==='pot';
    const a=game.catalog[tea?'tea':id],lip=deskStart(),room=H-lip-124;
    const t=service.reselect?10000:age(),p=ease(clamp(t/440)),from=service.from;
    const k=pot?game.pots(s):null;
    const sx=from?.[0]??(pot?75+k.options.indexOf(k.target)*120:195);
    const sy=from?.[1]??(pot?(lip+H-117)*.5:lip+room*(id==='robot'?.428:.439));
    const x=sx+(124-sx)*p,y=sy+(lip-54-sy)*p-(from?5:32)*Math.sin(p*Math.PI);
    const d0=from?106:pot?110:Math.min(211,room*(id==='robot'?.63:.79))*(tea?.85:1);
    const d=d0+(82-d0)*p;
    background(lip);
    const left=tea||expanded()?[]:game.street.filter(site=>!s.opened.includes(site));
    if(left.length&&t>=800)return counterLots(left,lip,room,t-800);
    visitor(a.who,lip,97+5*Math.sin(p*Math.PI),Math.min(191,lip*.48));
    const l=lip-154;
    talk(175,l,203,123,a.buyer);
    const thanks=pot?'就是这把老壶！':id==='snack'?'这桌茶点正合适！':id==='tea'?'茶馆又有歌听啦！':
      id==='camera'?r.fixed?'镜头亮了，送你张招牌照！':'这台正好能用。':r.fixed?'发条转了！送你个摆件。':'我带回去收拾一下。';
    text(thanks,276,l+55,16,ink,183);
    token(231,l+89,12);text((p<1?'我付 ':'已付 ')+got,289,l+89,21,rust,134);
    if(tea)hud('茶馆 · 周师傅');
    else firstHeader();
    if(p>.65){
      oval(x,y+31,48,8,'#903e18',gold,2);
      for(const side of [-1,1])oval(x+side*38,y+32,10,7,'#f6b57a','#9d4e2d',1.2);
    }
    if(pot)unit(k.target,x,y,d);
    else if(tea)packet(x,y,d);
    else{
      item(a.item,x,y,d);
      if(id==='tea')notes(x,y,d);
    }
    if(t<1390)for(let i=0;i<7;i++){
      const u=left.length?clamp((t-210-i*39)/350):clamp((t-300-i*64)/690);
      if(u>0&&u<1)token(294-75*u+(i-3)*13*Math.sin(u*Math.PI),lip-62-(lip-93)*ease(u),11);
    }
    if(t<300)return;
    const grow=ease(clamp((t-300)/245));
    ctx.save();ctx.globalAlpha=grow;
    const name=pot?'老茶壶':tea?'茶点':a.name;
    sign(195,lip,235,37,name+' · 净赚 +'+profit,18);
    const mid=lip+room*.55;
    if(left.length){
      ctx.restore();return;
    }else{
      const plan=tea&&secondShop();
      const canOpen=game.business(s,'bun').canBuy;
      const action=tea?plan?plan.buy?'wishTea':'wishOrder':game.canNext(s)?'next':'serveBack':canOpen?'saleBun':'serveBack';
      const msg=tea?pot?'老壶已摆上茶桌':'茶馆添了一桌茶座':'三单交齐 · 攒了 '+s.cash;
      const label=tea?plan?plan.buy?'看茶馆合约':plan.job.name+' +'+plan.job.earn:action==='next'?'去明天':'逛逛河街':canOpen?'看早餐店合约':'回街攒钱';
      const h=Math.min(132,room-56);
      shade(4,2,()=>rounded(29,mid-h/2,332,h,17,'#fff2d7','#b56828',2));
      if(!tea)facade('bun',1,100,mid+39,118,84);
      else if(plan&&!plan.buy)workArt(plan.job.id,99,mid,94);
      else facade('tea',1,99,mid+38,114,80);
      text(msg,251,mid-31,16,green,185);
      rounded(166,mid-8,173,47,17,rust,'#ffd898',1.5);
      text(label+' ›',252,mid+15,18,paper,160);
      if(t>=555)target(action,29,mid-h/2,332,h);
    }
    ticket(H-92,tea?'河灯会  ·  已点亮 '+lamps()+' / 7':'店价 '+game.business(s,'bun').price+' · 留 '+game.business(s,'bun').reserve+' 周转',0);
    if(s.continuous&&!tea)button('roadBook',13,H-70,215,56,'掌柜手册','beige',-1,16);
    else roadBar(H-74,219);
    button('serveBack',239,H-70,138,56,'回小镇','jade',-1,18);
    ctx.restore();
  }
