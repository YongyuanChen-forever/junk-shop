  // The receipt is a view of the completed sale. Only game.step can credit it.
  let saleFrom=null;
  function storyReceipt(r){
    const {id,got,profit}=r,tea=id==='pot'||id==='snack',pot=id==='pot';
    const a=game.catalog[tea?'tea':id],lip=deskStart(),room=H-lip-124;
    const t=age(),p=ease(clamp(t/440)),from=service.from;
    const k=pot?game.pots(s):null;
    const sx=from?.[0]??(pot?75+k.options.indexOf(k.target)*120:195);
    const sy=from?.[1]??(pot?(lip+H-117)*.5:lip+room*(id==='robot'?.428:.439));
    const x=sx+(124-sx)*p,y=sy+(lip-54-sy)*p-(from?5:32)*Math.sin(p*Math.PI);
    const d0=from?106:pot?110:Math.min(211,room*(id==='robot'?.63:.79))*(tea?.85:1);
    const d=d0+(82-d0)*p;
    background(lip);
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
      const u=clamp((t-300-i*64)/690);
      if(u>0&&u<1)token(294-75*u+(i-3)*13*Math.sin(u*Math.PI),lip-62-(lip-93)*ease(u),11);
    }
    if(t<300)return;
    const grow=ease(clamp((t-300)/245));
    ctx.save();ctx.globalAlpha=grow;
    const name=pot?'老茶壶':tea?'茶点':a.name;
    sign(195,lip,235,37,name+' · 净赚 +'+profit,18);
    const left=tea||expanded()?[]:game.street.filter(site=>!s.opened.includes(site));
    const mid=lip+room*.55;
    if(left.length){
      sign(195,lip+49,219,31,left.length>1?'选下一件旧货':'再交一单就能开店',16,rust);
      left.forEach((site,i)=>{
        const u=left.length>1?104+i*182:195;
        firstDoor(site,u,mid+49);
        if(t>=555)target(site,u-86,mid-36,172,98);
      });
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
    ticket(H-92,tea?'河灯会  ·  已点亮 '+lamps()+' / 7':left.length===2?'只有一枚零件 · 也可以都原卖':left.length?s.parts?'还剩一枚零件':'零件已用完，可原样卖':'店价 '+game.business(s,'bun').price+' · 留 '+game.business(s,'bun').reserve+' 周转',0);
    if(s.continuous&&!tea&&!left.length)button('roadBook',13,H-69,215,54,'掌柜手册','beige',-1,16);
    else roadBar(H-74,219);
    button('serveBack',239,H-69,138,54,'回小镇','jade',-1,18);
    ctx.restore();
  }
