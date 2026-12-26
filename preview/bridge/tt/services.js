'use strict';

// One host listener, installed synchronously before canvas and asset loading.
function createShopServices(tt, config) {
  const giftKey = 'hejie-shop-gifts-v1';
  let redraw = () => {}, resume = () => {};
  let sidebar = false, arrived = false, revision = 0, probe = 0, shortcutProbe = 0;
  let desktop = '', accepted = false, pending = null, saving = '', unusable = false;
  let message = '', gifts = {v:1, lantern:false, lotus:false};
  function readGifts() {
    const raw = tt.getStorageSync(giftKey);
    if (raw === null || raw === undefined || raw === '') return {v:1, lantern:false, lotus:false};
    const data = JSON.parse(raw);
    if (data?.v !== 1 || typeof data.lantern !== 'boolean' || typeof data.lotus !== 'boolean')
      throw Error('Unrecognized shop gifts');
    return data;
  }
  function publish(msg) {
    message=msg;
    redraw();
  }
  function fromSidebar(info) {
    if (!info || typeof info !== 'object') return false;
    // Use structured entry data where available. Query parameters are never entry evidence.
    if (info.launch_from || info.location)
      return info.launch_from === 'homepage' && info.location === 'sidebar_card';
    return ['021036','101036','181036','261036'].includes(String(info.scene||''));
  }
  function onFront(options) {
    revision++;
    arrived = fromSidebar(options);
    message = '';
    if (!sidebar) probeSidebar();
    if (hasShortcut) checkDesktop();
    resume();
    redraw();
  }
  function probeSidebar() {
    if (!tt.onShow || typeof tt.checkScene !== 'function' || typeof tt.navigateToScene !== 'function') return;
    const id = ++probe;
    const settle = ok => {
      if (id !== probe) return;
      probe++;
      sidebar = ok;
      redraw();
    };
    try {
      tt.checkScene({scene:'sidebar', success:r=>settle(r?.isExist === true), fail:()=>settle(false)});
    } catch (_) {settle(false);}
  }
  function checkDesktop() {
    if (!hasShortcut || !android || typeof tt.checkShortcut !== 'function') return;
    const id = ++shortcutProbe;
    try {
      tt.checkShortcut({success:r=>{
        if (id !== shortcutProbe || typeof r?.status?.exist !== 'boolean') return;
        shortcutProbe++;
        desktop = !r.status.exist ? 'add' : r.status.needUpdate === true ? 'update' : 'present';
        redraw();
      }});
    } catch (_) { /* Keep a manual action available if the status probe is inconclusive. */ }
  }
  let info = {};
  try {info=tt.getSystemInfoSync()||{};} catch (_) {}
  const name=String(info.appName||'').toLowerCase();
  const os=String(info.platform||'').toLowerCase(), android=os==='android';
  const mobile=android||os==='ios';
  const hasShortcut=mobile && ['douyin','douyin_lite','aweme_hotsoon'].includes(name)
    && typeof tt.addShortcut==='function';
  if (hasShortcut) desktop='add';
  try {arrived=fromSidebar(tt.getLaunchOptionsSync?.());} catch (_) {}
  if (typeof tt.onShow==='function') tt.onShow(onFront);
  probeSidebar();
  checkDesktop();
  try {gifts=readGifts();} catch (_) {unusable=true;}
  const ads=createShopAds(tt,config.ads);
  const purchase=createShopPurchase(tt,config.purchase);
  const sub=config.subscription;
  const subscribe=mobile && name==='douyin' && sub.enabled===true &&
    /^MSG[A-Za-z0-9_-]+$/.test(sub.templateId) && !!sub.title.trim() &&
    typeof tt.requestSubscribeMessage==='function';
  function record(gift) {
    // Cosmetic ownership is device-wide and separate from money, orders and trial slots.
    if (gifts[gift]) return;
    try {
      const before=readGifts();
      const after={...before, [gift]:true};
      if (!before[gift]) tt.setStorageSync(giftKey,JSON.stringify(after));
      gifts=readGifts();
      if (!gifts[gift]) throw Error('Write was not confirmed');
      saving='';
      publish(gift==='lantern'?'已挂上柜台红灯笼':'柜台荷花灯已点亮');
    } catch (_) {
      saving=gift;
      publish('保存失败，点重试，无需重新完成');
    }
  }
  function invoke(action, start, ms=30000) {
    if (pending || ads.busy()) return;
    const token={action};
    pending=token;
    const finish=fn=>{
      if(pending!==token)return;
      pending=null;
      clearTimeout(token.timer);
      fn();
    };
    if (ms>0) token.timer=setTimeout(()=>finish(()=>publish('本次未确认，请稍后重试')),ms);
    try {start(finish);} catch (_) {finish(()=>publish('暂时不可用，请稍后重试'));}
  }
  function go() {
    if (!sidebar || arrived || gifts.lantern || pending) return;
    const rev=revision;
    // Navigation success only confirms that the sidebar was opened.
    const failed=()=>{
      if(revision!==rev)return;
      try { tt.showToast({title:'暂时无法打开侧边栏', icon:'none'}); } catch (_) {}
      publish('侧边栏暂时不可用，请重试');
    };
    try {tt.navigateToScene({scene:'sidebar',fail:failed});} catch (_) {failed();}
  }
  function claim() {
    if (!pending && !unusable && sidebar && arrived && !gifts.lantern && !saving) record('lantern');
  }
  function add() {
    if (!desktop || desktop==='present')return;
    invoke('desktop',finish=>{
      shortcutProbe++;
      tt.addShortcut({
        success:()=>finish(()=>{
          shortcutProbe++;
          desktop='present';
          publish('已添加到桌面');
          checkDesktop();
        }),
        fail:e=>finish(()=>{
          const code=Number(e?.errNo||e?.errCode);
          if(code===10301)desktop='';
          publish(code===21305?'已取消添加':code===21301?'桌面权限未开启':
            code===10301?'此设备暂不支持':'未完成添加，可继续经营');
        })
      });
    });
  }
  function request() {
    if (!subscribe || accepted) return;
    const id=sub.templateId;
    invoke('subscribe',finish=>tt.requestSubscribeMessage({
      tmplIds:[id],
      success:r=>finish(()=>{
        const answer=r?.[id];
        accepted=answer==='accept';
        publish(accepted?'已同意订阅':answer==='reject'?'未订阅，可继续经营':
          answer==='ban'?'此提醒暂不可用':'本次订阅未确认');
      }),
      fail:()=>finish(()=>publish('订阅未完成，可继续经营'))
    }));
  }
  function video() {
    if (!ads.canReward() || unusable || saving || gifts.lotus) return;
    invoke('reward',finish=>ads.reward(r=>finish(()=>{
      if(r.status==='completed')record('lotus');else publish(r.message);
    })),0);
  }
  function screen() {
    if(ads.canInterstitial()) invoke('interstitial',finish=>
      ads.interstitial(r=>finish(()=>publish(r.message))),0);
  }
  function pay() {
    if(purchase.available())invoke('purchase',finish=>purchase.start(r=>
      finish(()=>publish(r.message))),0);
  }
  return {
    bind(fn){resume=fn;}, observe(fn){redraw=fn;},
    go,claim,add,request,video,screen,pay,
    retry(){if(saving)record(saving);},
    clear(){message='';},
    status(){
      return {sidebar,arrived,desktop,subscribe,accepted,saving,unusable,message,
        lantern:gifts.lantern,lotus:gifts.lotus,pending:pending?.action||'',
        reward:ads.canReward(),interstitial:ads.canInterstitial(),pay:purchase.available()};
    }
  };
}
