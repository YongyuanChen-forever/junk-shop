  // Native-only actions live outside the replayable trade ledger.
  function perksAvailable(v){
    return v.sidebar||v.desktop||v.subscribe||v.saving||
      (!trial&&(v.reward||v.pay||(v.interstitial&&s.done&&s.stage==='map')));
  }
  function perksHome(){
    if(modal||locked)return;
    const v=services.status(),buy=s.stage==='buy',map=s.stage==='map',tv=s.stage==='tvBuy';
    if(buy){
      if(v.lantern){
        const x=351,y=163;
        line([[x,116],[x,145]],'#815325',2);
        glow(x,y,32,'#ffb32b81');
        trans(x,141,waver(680)*.065,()=>goods(3,0,24,56));
      }
      if(v.lotus){
        const x=47,y=deskStart()+94;
        glow(x,y,37);unit(3,x,y,54);
      }
    }
    if(!perksAvailable(v))return;
    if(buy&&(importable||s.day===3&&!s.done&&s.job))return;
    if(!(buy||map||tv)||map&&trial)return;
    const x=map?11:tv?103:239,y=map?58:70;
    const title=v.lantern||!v.sidebar?'小店服务':v.arrived?'回店领奖':'侧边栏礼包';
    enamel(x,y,138,44,'jade',19);
    tool(v.lantern||!v.sidebar?8:9,x+21,y+21,36);
    text(title,x+85,y+22,15,paper,98);
    if(v.arrived&&v.sidebar&&!v.lantern)circle(x+130,y+5,6,rust,paper,1.3);
    target('perks',x,y,138,44);
  }
  function perksBook(y){
    if(perksAvailable(services.status()))button('perks',91,y+461,208,46,'小店服务','jade',8,17);
  }
  function perksPanel(){
    hits=[];
    const v=services.status(),rows=[];
    const add=(id,label,icon,caption='')=>rows.push([id,label,icon,caption]);
    if(v.saving)add('resaveGift','重试保存',4);
    if(v.desktop){
      const added=v.desktop==='present';
      add(added?'':'desktop',added?'已添加到桌面':v.desktop==='update'?'更新桌面图标':'添加到桌面',8);
    }
    if(v.subscribe)add(v.accepted?'':'subscribe',v.accepted?'已同意订阅':'订阅 · '+SHOP_CONFIG.subscription.title,4);
    if(!trial){
      if(v.reward&&!v.unusable)add(v.lotus||v.saving?'':'videoGift',v.lotus?'已领取荷花灯':'看完广告领荷花灯',9,v.lotus?'':'可跳过 · 分享不计为完播');
      if(v.interstitial&&s.done&&s.stage==='map')add('seeAd','查看插屏广告',0,'自愿查看 · 无奖励');
      if(v.pay)add('payItem',SHOP_CONFIG.purchase.goodName,11,'人民币 ¥'+(SHOP_CONFIG.purchase.orderAmount/100).toFixed(2));
    }
    const h=163+(v.sidebar?185:0)+rows.length*57,top=Math.round((H-h)/2);
    rounded(0,0,W,H,0,'#0d211fc5');
    shade(10,2,()=>rounded(15,top,360,h,21,paper,'#a86a35',2));
    type('小店服务',195,top+31,23,ink,700,'kai');
    let y=top+60;
    if(v.sidebar){
      rounded(30,y,330,173,16,green,'#bb8b43',1);
      goods(3,74,y+44,68);
      text('首页侧边栏 · 回店礼',232,y+26,18,paper,228);
      text('柜台红灯笼 · 本机限领一次',232,y+54,14,gold,216);
      const hint=v.unusable?'暂时读不到礼物记录，请稍后重试':
        v.lantern?'已领取，回到买货柜台就能看到':v.arrived?'已从首页侧边栏回店':'到首页侧边栏，点「我的破烂小店」返回';
      text(hint,195,y+91,15,paper,310);
      if(v.lantern)sign(195,y+135,180,39,'已领取',16);
      else if(!v.saving&&!v.unusable)button(v.arrived?'sideClaim':'sideGo',70,y+111,250,46,
        v.arrived?'领取红灯笼':'去首页侧边栏','gold',-1,18);
      else text(v.saving?'请在下方重试保存':'请关闭后重试',195,y+134,15,paper);
      y+=185;
    }
    for(const [id,title,icon,caption] of rows){
      rounded(30,y,330,50,12,id?'#fffdf2':'#eae6d4','#c5b896',1);
      tool(icon,57,y+25,38);
      text(title,85,y+(caption?15:25),16,ink,222,'left');
      if(caption)text(caption,85,y+36,13,'#745538',234,'left');
      if(id){
        line([[334,y+19],[340,y+25],[334,y+31]],green,2);
        target(id,30,y,330,50);
      }else check(333,y+25,10);
      y+=57;
    }
    const msg=v.pending?'正在处理…':v.message||'这些功能均可跳过';
    text(msg,195,top+h-85,14,v.message?rust:green,321);
    button('perksClose',46,top+h-62,298,46,'继续免费经营','jade',-1,17);
  }
  function perksAction(id){
    if(id!=='perks'&&modal!=='perks')return false;
    guard=now()+300;
    if(id==='perks'){modal='perks';services.clear();}
    else if(id==='perksClose'){modal='';}
    else if(!services.status().pending){
      services.clear();
      if(id==='sideGo'){modal='';nextFrame();services.go();}
      if(id==='sideClaim')services.claim();
      if(id==='desktop')services.add();
      if(id==='subscribe')services.request();
      if(id==='resaveGift')services.retry();
      if(!trial&&id==='videoGift')services.video();
      if(!trial&&id==='seeAd'&&s.stage==='map'&&s.done)services.screen();
      if(!trial&&id==='payItem')services.pay();
    }
    nextFrame();return true;
  }
  services.observe(()=>{if(ready&&!host.hidden)nextFrame();});
