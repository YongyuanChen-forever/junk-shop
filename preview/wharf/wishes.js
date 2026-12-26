  // First-week wishes are a view of the recorded campaign. No new currency or claim event.
  let leaf=1,litAt=-Infinity;
  const lamps=()=>Math.min(7,s.day-1+(s.done?1:0));
  const shortWeek=()=>!s.continuous&&s.day<=7&&s.milestones.breakfast&&!s.guild.completed&&!s.guild.freight&&!s.guild.fleet&&!s.guild.league;
  const wishNames=['','开市曲','茶馆回礼','小满上工','消暑摊','夜船鉴宝','布置灯会','河街合影'];
  const wishFaces=[0,0,0,1,5,4,2,0];
  function wishWords(n){
    const done=lamps()>=n,radio=game.gift(s);
    if(done)return ['',radio.source?'开市曲响了，还收到了'+radio.name:'收音机修好了，街上又有了歌声',
      has('pot')?'周师傅把老茶壶摆上了桌':'茶馆多了一桌喝茶的客人',
      s.job===1?'小满帮忙擦亮了旧表':'小满帮忙配好了货',
      '消暑货上架，杂货摊开张了',
      s.mode==='skip'?'婉拒了夜拍，守住了本钱':'夜市散场，拍卖船靠岸了',
      has('lens')?'新镜头装好，就等合影了':'茶馆门口挂起了红灯笼','街坊们留下了第一张合影'][n];
    return ['','修响收音机，给三家街坊交货','给茶馆添一桌茶点，或寻一把老壶',
      '小满来帮忙了，分一件活给她','照着桂奶奶的单子，挑两样货',
      '看瓶底、辨釉色，自己拿主意','装镜头或挂灯笼，你来布置灯会','一起放河灯，拍下河街全家福'][n];
  }
  function wishLamp(x,y,r,on){
    const c=on?'#ffe69e':'#bb9f79';
    if(on)glow(x,y,r*1.8,'#ffae2366');
    line([[x,y-r*1.19],[x,y+r*1.37]],c,1.5);
    oval(x,y,r*.86,r,on?'#f05b28':'#194038',c,1.2);
    oval(x,y,r*.43,r*.94,on?'#ff9e36':null,c,1);
    for(const k of [-1,1])rounded(x-r*.49,y+k*r-1.35,r*.98,2.8,1,c);
    if(on)circle(x,y,r*.3,paper);
  }
  function keepsake(n,x,y,d){
    if(n===1)item(0,x,y,d);
    if(n===2){
      if(lamps()>=2&&!has('pot'))goods(0,x,y,d);
      else unit(0,x,y,d);
    }
    if(n===3)item(5,x,y,d);
    if(n===4)goods(2,x,y,d);
    if(n===5){
      ctx.save();ctx.translate(x,y-.49*d);
      AntiqueModel.paint(ctx,{objects:sprites.faceA,reverse:sprites.faceB},0,0,d);
      ctx.restore();
    }
    if(n===6&&has('lantern'))wishLamp(x,y,d*.34,true);
    else if(n===6)item(2,x,y,d);
    if(n===7){
      glow(x,y,d*.61,'#ffa93ec2');
      for(let k=0;k<5;k++)trans(x,y,k*1.257,()=>oval(0,-d*.2,d*.145,d*.238,'#fc9168',paper,1));
      circle(x,y,d*.15,'#ffce68',paper,1.5);
    }
  }
  function dayInvite(a,y){
    const cx=clamp(a,108,282),x=cx-73;
    guidePoint={x,y,cx,span:210};
    const msg={2:'添茶点或找老壶',5:'转一转，看瓶底',6:'选一件布置灯会',7:'划亮五盏河灯'}[s.day];
    const title={2:'周师傅请你来',5:'夜船开拍',6:'帮阿远布置',7:'灯会开场'}[s.day];
    const t=y+2*waver(310);
    poly([[cx-9,t+22],[cx,t+35],[cx+9,t+22]],gold);
    shade(5,2,()=>rounded(cx-105,t-27,210,54,18,'#fff7d8','#9a4725',1.8));
    circle(x,t,22,'#f6d290');
    keepsake(s.day,x,t,43);
    text(title,cx+20,t-10,16,rust,124);
    text(msg,cx+20,t+11,14,green,124);
    text('›',cx+91,t,21,rust);
  }
  function wishPin(x,y){
    const cy=y+waver(265)*2;
    guidePoint={x,y};glow(x,cy,42,'#ffb827af');
    poly([[x-11,cy+18],[x,cy+33],[x+11,cy+18]],gold);
    circle(x,cy,26,'#fff3cc','#994428',2);circle(x,cy,23,null,'#eba24e',1.4);
    keepsake(s.day,x,cy,40);
    circle(x+21,cy-18,10,rust,gold,1.6);text('!',x+21,cy-18,16,paper);
  }
  // Let a completed invitation point to a second business. Prices come from live quotes.
  function secondShop(){
    if(s.stage!=='map'||s.day!==2||!s.done||!shortWeek()||!['bun','tea'].includes(focus))return;
    const tea=game.business(s,'tea'),bun=game.business(s,'bun');
    if(!tea.eligible||tea.owned||!bun.open||!bun.owned)return;
    const job=bun.jobs.find(j=>!j.learned)||bun.jobs[0];
    return {buy:tea.canBuy,gap:tea.price+tea.reserve-s.cash,tea,job};
  }
  function teaPlan(base){
    const plan=secondShop();
    if(!plan)return false;
    const {buy,gap,tea,job}=plan;
    const at=pointOf(focus),x=clamp(at[0],121,205);
    const foot=topEdge+camera.y+facades[focus][1]*mapHeight(camera.z);
    const y=Math.min(foot+71,base-35);
    if(foot+48>base)return false;
    const key=buy?'wishTea':'wishOrder';
    shade(5,3,()=>rounded(x-116,y-28,232,56,17,buy?rust:green,'#ffda84',1.7));
    if(buy)facade('tea',1,x-87,y+18,49,43);
    else workArt(job.id,x-87,y,49);
    text(buy?'能开第二家店了':'接手茶馆还差 '+gap,x+10,y-10,17,paper,152);
    text(buy?'看合约 '+tea.price+' · 留 '+tea.reserve+' 周转':job.name+' +'+job.earn+' · 去接单',x+10,y+12,14,gold,158);
    text('›',x+101,y,22,gold,14);
    target(key,x-117,y-29,234,58);
    return true;
  }
  function wishDispatch(id){
    if(s.continuous)return false;
    if(id==='wishHome'||id==='wishBun'){
      modal='';manual=false;frameSite('bun',id==='wishBun');
      if(id==='wishBun'){
        act(s.business.levels.bun?'bun':'offerShop');
        return true;
      }
    }else if(id==='wishOrder'||id==='wishTea'){
      const plan=secondShop();
      if(!plan||plan.buy!==(id==='wishTea'))return true;
      const site=plan.buy?'tea':'bun';
      manual=false;frameSite(site,true);
      act(plan.buy?'offerShop':'bun');
      if(!plan.buy&&s.stage==='crafts'&&s.business.site==='bun')act(plan.job.id);
      return true;
    }else if(id==='wishBook'){
      leaf=Math.min(7,s.day);modal='wishBook';
    }else if(modal==='wishBook'&&/^wish[1-7]$/.test(id))leaf=+id.slice(-1);
    else if(id==='wishGo'&&appointment()){
      modal='';manual=false;frameSite(appointment().site,true);act('task');return true;
    }else if(id==='wishToday'&&modal==='wishBook'&&s.done){
      modal='';
      if(s.stage==='map')act('next');
      else nextFrame();
      return true;
    }else return false;
    music.cue('tap');guard=now()+150;nextFrame();return true;
  }
  function wishSheet(){
    hits=[];
    rounded(0,0,W,H,0,'#0a2422ad');
    const y=Math.round((H-576)*.5),t=lamps(),today=s.day;
    shade(9,3,()=>rounded(13,y,364,576,24,grad(y,576,'#fff6d9','#f5dcaa'),'#995121',2));
    rounded(19,y+6,352,564,19,null,'#c69757',1.2);
    sign(195,y+35,208,44,'河街七盏灯',22,'#8b321c');
    text('关闭',334,y+36,16,green,52);
    target('resume',301,y+7,65,57);
    ctx.save();rounded(32,y+69,326,118,12);ctx.clip();
    wishScene(32,y+69,326,118,t);
    ctx.restore();
    rounded(31,y+68,328,120,12,null,'#ac7540',1.5);
    text('街坊心愿  '+t+' / 7',42,y+212,17,green,148,'left');
    text('集齐七盏 · 留合影',348,y+212,15,rust,153,'right');
    for(let i=1;i<8;i++){
      const x=i<5?75+(i-1)*80:115+(i-5)*80,v=y+(i<5?261:338),select=leaf===i;
      rounded(x-34,v-32,68,67,13,select?'#ffdf87':'#fff3d3',select?rust:'#bd9462',select?2.5:1);
      keepsake(i,x,v-5,43);
      text(wishNames[i],x,v+24,13,ink,64);
      if(i<=t)check(x+26,v-23,10);
      else if(i===today)wishLamp(x+27,v-22,9,true);
      target('wish'+i,x-38,v-35,76,72);
    }
    const solved=leaf<=t;
    rounded(32,y+390,326,79,15,'#fff6db','#dfbb83',1.3);
    portrait(wishFaces[leaf],68,y+430,56);
    text('第'+leaf+'天 · '+(solved?'已点亮':leaf===today?'今日心愿':'即将到来'),108,y+414,16,rust,220,'left');
    text(wishWords(leaf),108,y+443,15,green,238,'left');
    if(s.stage==='summary')button('resume',38,y+491,314,61,'回到合影','gold',-1,19);
    else if(today===1&&!s.milestones.breakfast)button('wishBun',38,y+491,314,61,s.business.levels.bun?'回早餐店选活':'看看早餐店合约','gold',-1,19);
    else if(s.done)button('wishToday',38,y+491,314,61,'去明天 · '+wishNames[today+1],'gold',-1,19);
    else button('wishGo',38,y+491,314,61,'去做今日心愿 · '+wishNames[today],'gold',-1,18);
  }
