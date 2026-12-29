// Continuous play. Recommendations only open an existing screen or contract.
  let dCache;
  // The first signed order stays at the head until a matching hand-made sale.
  // Its settlement is already in the immutable transaction log, even after reload.
  let checkedLog,firstPaid;
  function firstSaleDone(){
    if(checkedLog!==s.log){
      checkedLog=s.log;
      firstPaid=s.log.some(r=>r.shipBonus>0);
    }
    return firstPaid;
  }
  function firstTradeReady(){
    return s.continuous&&s.milestones.breakfast&&s.business.staff.bun&&
      s.guild.d10.staffPaid&&s.milestones.ownSites.includes('tea');
  }
  function firstLeader(g,preferred=-1){
    if(g.offers[preferred]?.ready)return preferred;
    const ready=g.offers.findIndex(o=>o.ready);
    if(ready>=0)return ready;
    // A leader may still be qualified apart from the fee.
    const eligible=g.people.findIndex((p,i)=>p.unlocked&&p.site&&g.offers[i].power>=g.routes[g.completed]?.need);
    return eligible>=0?eligible:g.people.findIndex(p=>p.unlocked&&p.site);
  }
  function firstMentor(g){
    const pair=g.people.findIndex(p=>p.unlocked&&p.match.includes('bun')&&p.match.includes('tea'));
    return pair>=0?pair:g.people.findIndex(p=>p.unlocked);
  }
  function firstGoal(g,row,order){
    if(!firstTradeReady()||firstSaleDone())return;
    if(order)return order;
    const line=g.routes[g.completed];
    if(!line||g.completed)return;
    const i=firstLeader(g);
    if(i<0)return row('派掌柜看店','比较两店每分增收','chief','post','bun');
    const p=g.people[i],o=g.offers[i];
    const gap=line.fee+game.business(s,p.site).reserve-s.cash;
    const cost=gap>0&&o.power>=line.need;
    const note=o.ready?'花 '+line.fee+' · 船单 +'+line.shipBonus:
      cost?'差 '+gap+(g.amount>=gap?' · 可收账':' · 可接单'):o.reason;
    return {...row('看'+line.name+'商路',note,'route','port'+i),intent:cost?(g.amount>=gap?'collect':'earn'):'route'};
  }
  function dRows(){
    const g=game.guild(s,Date.now()),d=s.guild.d10;
    if(dCache?.state===s&&dCache.amount===g.amount)return dCache.rows;
    const row=(title,note,icon,aim,site='',need=0)=>({title,note,sub:note,icon,aim,site,need});
    const shop=id=>game.business(s,id),b=shop('bun'),t=shop('tea'),m=s.milestones;
    const goal=game.rank(s).missing,watch=game.watchDeal(s);
    const collect=row('收营业款 '+g.amount,'全镇每分 +'+g.rate,'cash','dLedger');
    const consign=row(watch.inspected?'继续估老表':'回旧铺看表','卖表单独进钱包','watch','watchView');
    const stall=row('回旧铺接单','擦表或配货','watch','stall');
    const hand=(id,job='food')=>row('交'+shop(id).name+'首单',job==='makeWheat'?'选磨麦粉':'任选一份亲手做',id,job,id);
    const free=row('回早餐店接单','手作货款直接入账','food','food','bun');
    function offer(a,hire=false){
      const fee=hire?a.hireCost:a.price,need=fee+a.reserve,gap=need-s.cash;
      const title=hire?'雇'+a.name+'店员':'接手'+a.name;
      if(hire&&!a.hireName)return hand(a.id);
      if(gap>0){
        if(g.amount>=gap)return {...collect,note:'收账后可'+title,need,targetSite:a.id};
        return {...row((hire?'雇人':a.name)+'还差 '+gap,b.owned?'做早餐或收店款':'到茶馆代工攒钱',hire?'staff':a.id,'food',b.owned?'bun':'tea',need),targetSite:a.id};
      }
      return row(title,'花 '+fee+'，留 '+a.reserve+' 周转',hire?'staff':a.id,hire?a.hire:a.action,a.id,need);
    }
    const open=s.business.owned.find(k=>!m.ownSites.includes(k));
    const target=nextPurchase();
    const tea=t.owned?hand('tea'):offer(t);
    let primary;
    if(!expanded()){
      // The map still remembers the last sale. No item is selected there.
      const goods=s.stage==='map'?null:spec();
      const title=s.stage==='buy'?'收下'+(s.order==='tea'?'旧':'')+goods.name:
        ({clean:'擦净收音机',choose:'选择是否修理',sell:'把旧货交给客人'})[s.stage]||'交齐三件旧货';
      primary=row(title,'已交 '+s.opened.length+' / 3',goods?.item??'stall','intro');
    }else if(goal==='buyBun')primary=offer(b);
    else if(goal==='breakfast')primary=hand('bun');
    else if(goal==='hireBun')primary=offer(b,true);
    else if(goal==='staffPaid'){
      if(watch.available&&!d.watchCount)primary=consign;
      else if(g.amount>d.priorCoins)primary={...collect,note:'含雇人后新增店款'};
      else if(!m.ownSites.includes('tea')&&(t.owned||t.canBuy))primary=tea;
      else primary=row('收一次新店款',g.amount?'已有旧款，等新增 1 币':'可先做一单，店款会累积','cash','dLedger');
    }else if(goal==='tea'||goal==='buyTea')primary=tea;
    else if(goal==='makeWheat')primary=shop('wheat').owned?row('磨一袋自家麦粉','麦田 · 选磨麦粉','wheat','makeWheat','wheat'):offer(shop('wheat'));
    else if(goal==='staff'){
      const id=s.business.owned.find(k=>!s.business.staff[k]&&s.business.last[k]);
      primary=id?offer(shop(id),true):hand(open||'bun');
    }else if(goal==='route'){
      const index=firstLeader(g);
      primary=index<0?row('派掌柜看店','先给掌柜安排店铺','chief','post','bun'):
        row('开通第一条商路',g.offers[index].reason||g.routes[g.completed].name,'route','port'+index);
    }else if(open)primary=hand(open);
    else if(target)primary=offer(target);
    else primary=watch.available?consign:row('十店持续营业','查看各店的收入','chief','guild');
    // Keep the real expansion target independent of the optional first trade.
    const growth=primary,o=g.order;
    const order=o&&row('船单 · '+o.name,shop(o.site).name+' · 加价 +'+o.bonus,o.site,'cargo');
    const first=firstGoal(g,row,order);
    if(first)primary=first;
    const options=[primary];
    const add=a=>{
      if(!a||options.length===3||options.some(v=>v.aim===a.aim&&v.site===a.site))return;
      options.push(a);
    };
    if(!expanded()){
      add(row('开早餐店','交齐三件旧货后接手','bun','locked'));
      add(row('开茶馆','自营早餐首单后开放','tea','locked'));
    }else{
      if(first)add(growth);
      if(order)add(order);
      if(m.breakfast&&!m.ownSites.includes('tea')&&(t.owned||t.canBuy))add(tea);
      if(g.amount)add(collect);
      if(watch.available)add(consign);
      if(m.breakfast&&!m.ownSites.includes('tea'))add(tea);
      if(b.owned)add(free);
      else add(row('茶馆代工','亲手做茶赚开店钱','tea','food','tea'));
      add(stall);
      add(row('查看身份','了解晋升条件','chief','rank'));
    }
    dCache={state:s,amount:g.amount,rows:options,growth,first};
    return options;
  }
  function dGoal(){return dRows()[0];}
  function rankTarget(){
    dRows();
    return dCache.growth;
  }
  function dTouchKey(id){
    if(bunAtDesk()&&['staffOffer','bunCollect','serveGift','bunGift','bunHook'].includes(id))return bunIntent(id);
    if(id==='signContract'||id==='dContractCollect')return contractTouchKey(id);
    if(id==='guildSeal')return pactKey();
    if(id==='place')return [guildSite,captain,s.guild.posts.join(','),s.cash].join('/');
    if(!s.continuous)return;
    if(id==='shopVisit')return pickedShop();
    if(modal==='routes'&&(id==='routeEarn'||id==='routeCollect')){
      return firstQuote(game.guild(s,Date.now())).id;
    }
    const idx=/^roadTo[0-2]$/.test(id)?Number(id.slice(-1)):(id==='dMain'||id==='dGo'||id==='rankGoal')?0:-1;
    if(idx<0)return;
    const v=id==='rankGoal'?rankTarget():dRows()[idx];
    return v&&[v.site,v.aim,v.need,v.intent].join('/');
  }
  function dOpen(a){
    if(!a||a.aim==='locked')return;
    const {aim,site}=a;
    modal='';service=null;saving=null;
    if(aim==='post'){
      const g=game.guild(s);
      pickStore(g,site);captain=firstMentor(g);modal='guild';
    }else if(aim.startsWith('port')){
      enterRoutes(game.guild(s,Date.now()),Number(aim.slice(4)));
    }else if(site){
      manual=false;frameSite(site,true);
      const sh=game.business(s,site);
      act(site);
      if(s.stage==='crafts'&&(aim===sh.action||aim===sh.hire))act(aim);
    }else if(aim!=='intro')act(aim);
    roadPin=aim==='post'||aim.startsWith('port')?null:{state:s,aim};
    guideStarted=now();
  }
  function dLedger(){
    const y=(H-482)/2,g=game.guild(s,Date.now()),d=s.guild.d10,a=dGoal(),v=game.watchDeal(s);
    const staff=Object.values(s.business.staff).filter(Boolean).length;
    const status=!(g.cap>0)?'自营首单后开始攒钱':g.amount>=g.cap?'已存满，收账后继续':
      staff?'店员持续当班':'店铺正常营业';
    const msg=!s.milestones.breakfast?'早餐首单后可接':v.available?v.inspected?'已试走，待估价':'老表待估价':'再交 '+v.remaining+' 单自营刷新';
    parchment(y,482);
    sign(195,y+19,203,47,'河街生意簿',22);
    text('开张 '+s.milestones.ownSites.length+' 家   ·   店员 '+staff+' 人   ·   自营交货 '+d.deliveries+' 单',195,y+85,16,ink,316);
    rounded(37,y+111,316,99,14,green,'#c08842',2);
    line([[195,y+128],[195,y+193]],'#e5cd8963',1);
    for(const [x,title,val] of [[116,'全镇每分钟','+'+g.rate],[274,'待收营业款',g.amount]]){
      text(title,x,y+138,16,paper,140);
      type(val,x,y+177,29,gold,800,'num','center',137);
    }
    text('上限 '+g.cap+' 金币 · '+status,195,y+237,16,green,312);
    line([[39,y+266],[351,y+266]],'#dbbc87',1.3);
    text('旧铺寄卖',45,y+294,16,ink,88,'left');
    text(msg,345,y+294,16,rust,207,'right');
    text('下一步',45,y+344,16,ink,88,'left');
    text(a.title+(a.aim==='dLedger'?'':' ›'),345,y+344,17,green,210,'right');
    if(a.aim!=='dLedger')target('dGo',35,y+314,319,59);
    text('手作进钱包，店款收到钱包后才能花',195,y+384,15,ink,310);
    button('resume',39,y+406,113,54,'回街上','beige',-1,17);
    if(g.amount)button('dCollect',163,y+406,188,54,'收账 +'+g.amount,'gold',-1,19);
    else text('店款积累中',258,y+432,17,green,172);
  }
