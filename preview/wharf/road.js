  // The handbook projects the current save. Navigation never buys, collects or advances a day.
  let roadPin=null,roadCache=null,roadStart=-1e5;
  function roadList(){
    if(s.continuous)return dRows();
    if(roadCache?.state===s)return roadCache.rows;
    const row=(title,note,icon,aim='',site='',counter=false)=>({title,note,icon,aim,site,counter});
    const day=s.day,b=game.business(s,'bun'),t=game.business(s,'tea'),gift=game.gift(s);
    const first=s.milestones.breakfast,q=appointment(),jobs=s.milestones.ownJobs;
    const own=s.business.owned.length,r=game.rank(s);
    const opening=!expanded(),staff=!!b.staff;
    const change=(shop,cost)=>Math.max(0,cost+shop.reserve-s.cash);
    const need=change(b,b.hireCost),short=change(t,t.price);
    const buy=b.owned?row('交第一份早餐','选一种早餐亲手做','bun','food','bun',true):
      b.canBuy?row('接手早餐店','花 80 · 留 20 周转','bun','offerShop','bun'):
      row('攒钱开早餐店','去茶馆代工 · 差 '+change(b,b.price),'tea','makeTea','tea',true);
    const lesson=row('学两样手艺','自营交货  '+Math.min(2,jobs.length)+'/2','food',
      jobs.length>=2?'':first?'food':buy.aim,first?'bun':buy.site,first||buy.counter);
    const hire=row(staff?'店员已上岗':staffTitle,
      staff?b.staffName+' · 每晚 +'+b.auto:need?'差 '+need+' · 留 '+b.reserve+' 周转':'雇后剩 '+(s.cash-b.hireCost)+' · 每晚 +'+b.hireAuto,
      'staff',staff?'':need?'food':b.hire,'bun',true);
    const tea=row(t.owned?'茶馆已开':short?'开茶馆还差 '+short:'接手茶馆',
      t.owned?'自营店铺 '+own+' 家':short?'做早餐 · 留 20 周转':'看合约 · 店价 '+t.price,
      'tea',t.owned?'':short?'food':t.action,short?'bun':'tea',true);
    const pay=game.eastIncome(s);
    let main,other,extra;
    if(opening){
      const prompt={buy:'收下'+spec().name,clean:'擦净收音机',choose:'决定是否修理',sell:'把旧货交给客人',map:'选一家店接单'};
      main=row(prompt[s.stage]||'交齐三件旧货','街坊订单 '+s.opened.length+'/3 · 攒 100','radio','intro');
      other=row('开店本钱',s.cash>=100?'已够 100 · 另需交齐三单':'已有 '+s.cash+' / 100','cash',s.cash>=100?'':'intro');
      extra=row('接手早餐店','交完三单就能去','bun','locked');
    }else{
      if(q){
        const missing=day===8?s.cash<60:day===9&&!s.bridge.rented&&s.cash<120;
        main=missing?row('去茶馆赚周转金','代工一单再回来','tea','makeTea' ,'tea',true):
          row(q.action,q.story,'story','task',q.site);
      }else if(day===1&&!first)main=buy;
      else if(day===1&&first&&!staff)main=hire;
      else if(day===1&&gift.canHang&&shortWeek())main=row('挂上'+gift.name,giftText(gift.source),'gift','hangGift','bun');
      else if(day===2&&first&&!t.owned&&shortWeek())main=tea;
      else if(game.canNext(s))main=row(pay?'明天收店员货款':'开始下一天',
        pay?'店员明早 +'+pay:day<7?'明天 · '+wishNames[day+1]:'今日委托已完成','next','next');
      else main=row('继续经营河街',r.need||'回到店里接单','bun',first?'food':buy.aim,'bun',first||buy.counter);
      const g=game.guild(s),i=g.people.findIndex(p=>p.site);
      const income=row('派周师傅看店','早餐店每分 +'+game.preview(s,0,'bun').gain,'chief','post','bun');
      let step=income;
      if(g.order){
        const o=g.order;
        step=row('交船单 · '+o.name,o.port+' 多赚 '+o.bonus,o.site,o.job,o.site,true);
      }else if(i>=0){
        const ready=g.offers.findIndex(o=>o.ready),idx=ready<0?i:ready;
        const port=g.routes[g.completed];
        step=!port?row('全线通航','八个港口已开通','route'):
          row('去'+port.name+'跑商',ready<0?g.offers[idx].reason:'花 '+port.fee+' · 船单 +'+port.shipBonus,'route','port'+idx);
      }
      if(t.owned&&!s.milestones.ownSites.includes('tea'))step=row('卖第一杯茶','自营交货后开始攒钱','tea','makeTea','tea',true);
      if(!first){
        other=main===buy?row('河街三单','已交货  3/3','radio'):buy;
        extra=row('请人看店','先卖出一份自营早餐','staff','locked');
      }else{
        other=main===hire?lesson:!staff?hire:jobs.length<2?lesson:hire;
        extra=main===tea?step:!t.owned?tea:step;
        if(!q&&day===2&&t.owned&&(!g.completed||g.order)){
          main=step;extra=tea;
        }
      }
    }
    const rows=[main,other,extra];
    roadCache={state:s,rows};return rows;
  }
  function roadIcon(key,x,y,d){
    // Goods use numeric sprite indices, including zero. Shops use string IDs.
    if(s.continuous&&Number.isInteger(key))item(key,x,y,d);
    else if(s.continuous&&key==='stall')tool(8,x,y,d);
    else if(s.continuous&&key==='watch')watchStamp(x,y,d);
    else if(game.businessSites.includes(key))facade(key,1,x,y+d*.42,d,d*.87);
    else if(key==='staff')portrait(staffFace('bun'),x,y,d*.87);
    else if(key==='chief')chiefPortrait(0,x,y,d*.85);
    else if(key==='food')workArt('makeYoutiao',x,y,d);
    else if(key==='gift')giftIcon(game.gift(s).source,x,y,d);
    else if(key==='radio')item(0,x,y,d);
    else if(key==='cash')token(x,y,d*.33);
    else if(key==='route')townIcon(3,x,y,'',false,null);
    else if(key==='next'){circle(x,y,23,green,gold,1.4);hourIcon(0,x,y);}
    else if(s.day<=7)keepsake(s.day,x,y,d*.82);
    else portrait(1,x,y,d*.85);
  }
  function roadBar(y,w,receipt){
    const a=roadList()[0],x=9,down=pressed?.id==='roadBook'?2:0;
    const cy=y+36+down;
    shade(3,2,()=>rounded(x,cy-29,w,58,15,grad(cy-30,58,'#22584a','#12392e'),'#ce9142',1.6));
    rounded(x+3,cy-26,w-6,52,12,null,'#ffd99455',1);
    const k=38,dy=cy+1.7*waver(370);
    glow(k,dy,32,'#ffb65185');
    trans(k,dy,-.1,()=>{
      rounded(-18,-17,36,39,5,'#a33721','#e5984b',1.6);
      rounded(-18,-21,35,38,5,'#fff0bd','#fdd77a',1.2);
      rounded(-16,-19,31,34,4,'#b74622');
      line([[-11,-17],[-11,14]],gold,1.6);
      text(s.continuous?'掌':'任',2,-9,14,paper,18);
      text(s.continuous?'柜':'务',2,6,14,paper,18);
      star(16,-18,6+1.5*waver(260),gold);
    });
    const max=w-80;
    const p=savingsPlan();
    text(p?p.label+(p.gap?'还差 '+p.gap:' · 钱够了'):a.title,67,cy-10,17,paper,max,'left');
    if(w===295&&last()?.profit){
      text('净赚 '+last().profit,x+w-29,cy-10,15,gold,83,'right');
    }
    text(receipt||a.note,67,cy+12,14,gold,max,'left');
    if(w>340){
      rounded(x+w-88,cy-17,75,34,16,'#f8d985');
      text('查看 ›',x+w-50,cy,16,ink,62);
    }else text('›',x+w-13,cy,22,gold,13);
    target('roadBook',x,cy-30,w,60);
  }
  function roadPage(){
    const y=(H-559)*.5,rows=roadList(),r=game.rank(s);
    parchment(y,559);
    sign(195,y+22,196,46,'掌柜手册',22,green);
    text('关闭',330,y+28,16,rust,55);target('resume',299,y+2,65,56);
    ctx.save();rounded(35,y+64,320,90,14);ctx.clip();
    wishScene(32,y+49,326,118,lamps());
    rounded(35,y+64,320,90,0,grad(y+64,90,'#112d2600','#082821ed'));
    ctx.restore();
    text(s.continuous?'Lv.'+r.level+' · '+r.title:'第 '+s.day+' 天 · '+r.title,45,y+133,16,paper,152,'left');
    const first=!s.continuous&&expanded()&&s.day<=7;
    const marks=s.continuous?[s.milestones.breakfast,s.business.staff.bun,s.guild.d10.staffPaid,s.milestones.ownSites.includes('tea'),s.guild.completed]:[s.milestones.breakfast,s.business.staff.bun,s.milestones.ownSites.includes('tea'),s.guild.completed||s.guild.posts.some(Boolean),s.guild.completed];
    const steps=marks.filter(Boolean).length;
    const label=s.continuous?'起步目标  '+steps+'/5':s.day>7?'自营店铺  '+s.business.owned.length+'/10':'开张进度  '+steps+'/5';
    const n=s.day>7?s.business.owned.length/10:steps/5;
    text(label,345,y+178,14,green,125,'right');
    rounded(228,y+190,117,5,3,'#d8bb81');
    if(n)rounded(228,y+190,n*117,5,3,green);
    if(s.day<=7){
      (s.continuous?['早餐','店员','收账','茶馆','商路']:['早餐','店员','茶馆','掌柜','商路']).forEach((name,i)=>{
        const x=67+i*64,v=y+531;
        const on=marks[i];
        trans(x,v,on?-.05:0,()=>{
          rounded(-27,-12,54,24,6,on?'#a9381e':'#eddbaf',on?'#882e1c':'#c5a679',1);
          text(name,on?6:0,0,14,on?paper:'#74502d',36);
          if(on)line([[-22,0],[-19,4],[-14,-3]],gold,2);
        });
      });
    }else text('多开店铺，增加全镇收入',195,y+532,15,green,305);
    if(expanded()){
      const id=first?'wishBook':'rank';
      rounded(212,y+105,135,40,18,'#fff3cf','#ce9154',1.2);
      text(first?'河灯会 '+lamps()+'/7  ›':'查看身份  ›',279,y+125,16,green,124);
      target(id,208,y+96,143,56);
    }
    text(s.continuous?'下一笔生意':'当前主线',40,y+181,17,rust,137,'left');
    text(s.continuous?'还可以做':'经营目标',40,y+314,17,rust,142,'left');
    rows.forEach((a,i)=>{
      const top=y+[201,333,425][i];
      const done=!a.aim,lock=a.aim==='locked';
      rounded(34,top,322,89,14,i?'#fff7e1':'#f9d692',i?'#debe8a':'#bc793b',1.3);
      circle(71,top+45,29,'#e9c892','#fff6d4',2);
      roadIcon(a.icon,71,top+44,56);
      text(a.title,106,top+30,17,ink,149,'left');
      text(a.note,106,top+59,14,green,151,'left');
      if(done){check(302,top+44,20);}
      else if(lock)text('未解锁',303,top+45,14,'#85512c',80);
      else{
        const id='roadTo'+i,eq=pressed?.id===id;
        rounded(265,top+20+(eq?2:0),83,50,15,i?green:rust,'#ffdf9f',1.4);
        text('前往 ›',307,top+45,17,paper,74);
        target(id,36,top+1,318,87);
      }
    });
    const elapsed=stamp-roadStart;
    if(!quiet&&elapsed>=600&&elapsed<5400&&rows[0].aim){
      const p=((elapsed-600)%2400)/2400;
      ctx.save();ctx.globalAlpha=Math.min(1,6*p,6*(1-p));
      guideCircle(329,y+259,14,p);
      handHint(329,y+259+4*waver(230),true);
      ctx.restore();
    }
  }
  function roadAction(id){
    if(s.continuous&&id==='dLedger'&&!modal&&s.stage==='map'){
      modal='dLedger';
    }else if(s.continuous&&modal==='dLedger'&&id==='dCollect'){
      if(game.guild(s,Date.now()).amount){modal='';act('collect');}
      return true;
    }else if(s.continuous&&((modal==='dLedger'&&id==='dGo')||(modal==='road'&&/^roadTo[0-2]$/.test(id)))){
      dOpen(id==='dGo'?dGoal():dRows()[Number(id.slice(-1))]);
    }else if(!modal&&id==='roadBook'){
      modal='road';roadPin=null;roadStart=now();
    }else if(modal==='road'&&/^roadTo[0-2]$/.test(id)){
      const a=roadList()[+id.slice(-1)];
      if(!a.aim||a.aim==='locked')return true;
      saving=a.aim==='food'&&(a.icon==='staff'||a.icon==='tea')?{
        day:s.day,site:a.icon==='staff'?'bun':'tea',label:a.icon==='staff'?'请店员':'开茶馆',
        aim:a.icon==='staff'?'hireBun':'buyTea',need:a.icon==='staff'?game.business(s,'bun').hireCost+20:game.business(s,'tea').price+20
      }:null;
      modal='';manual=false;
      if(a.site)frameSite(a.site,a.counter||a.aim==='post');
      if(a.aim==='post'){
        pickStore(game.guild(s),'bun');captain=0;modal='guild';
      }else if(a.aim.startsWith('port')){
        captain=+a.aim.slice(4);guildSite=s.guild.posts[captain];modal='routes';
      }
      if(!a.site&&a.aim==='task')frameAll();
      if(a.counter&&s.stage==='map')act(a.site);
      roadPin={state:s,aim:a.aim==='post'?'place':a.aim.startsWith('port')?'route'+captain:a.aim};
      guideStarted=now();
    }else{
      if(id!=='music')roadPin=null;
      return false;
    }
    guard=now()+240;music.cue('tap');nextFrame();return true;
  }
  function guideTarget(key){
    const h=hits.find(b=>b.id===key);
    if(!h)return;
    if(introOrder()&&s.stage==='map'&&game.street.includes(key))return [h.x+39,h.y+h.h-65];
    return [h.x+(h.w>=120?30:h.w/2),h.y+h.h/2];
  }
  function roadAim(){
    if(roadPin?.state!==s||modal||flight||pinching||pressed)return;
    const key=roadPin.aim;
    if(key==='intro')return taskAim();
    if(key==='food'&&s.stage==='crafts'){
      const a=shopNow(),list=a.jobs.filter(j=>!j.learned);
      const p=savingsPlan(),enough=p?a.jobs.filter(j=>j.earn>=p.gap):[];
      return {choices:(enough.length?enough:list.length?list:a.jobs).map(j=>aim(j.id,0,-18)).filter(Boolean)};
    }
    const to=key==='task'&&guidePoint?[guidePoint.x,guidePoint.y]:guideTarget(key);
    return to?{to}:undefined;
  }
