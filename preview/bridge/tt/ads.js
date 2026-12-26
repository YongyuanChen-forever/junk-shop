'use strict';

// The rewarded object is a singleton per host. All callers share its lock and
// the interstitial cooldown, including while replacing the game controller.
const shopAdHosts = new WeakMap();

function createShopAds(tt, config = {}) {
  const unit = s => typeof s === 'string' ? s.trim() : '';
  const rewardId = unit(config && config.rewardedId);
  const screenId = unit(config && config.interstitialId);
  const api = tt && (typeof tt === 'object' || typeof tt === 'function') ? tt : {};
  if (!shopAdHosts.has(api)) {
    shopAdHosts.set(api, { current: null, retiring: false, next: Date.now() + 30000, used: new WeakSet() });
  }
  const gate = shopAdHosts.get(api);
  let dead = false, own = null;
  const canReward = () => !dead && !!rewardId && typeof api.createRewardedVideoAd === 'function';
  const canInterstitial = () => !dead && !!screenId && typeof api.createInterstitialAd === 'function';
  const busy = () => !!gate.current;
  const messages = {
    disabled: '广告位未配置', unsupported: '当前环境不支持广告', busy: '广告处理中',
    destroyed: '已退出本次操作', cooldown: '请稍后再试', timeout: '广告超时，可继续游戏',
    cancelled: '未完整观看，不发奖励', failed: '广告不可用，可继续游戏',
    unknown: '未确认完整观看', closed: '已关闭插屏', completed: '已完整观看'
  };

  function run(video, callback) {
    if (typeof callback !== 'function') return;
    const reply = status => callback({status, message: messages[status]});
    const adUnitId = video ? rewardId : screenId;
    if (dead) return reply('destroyed');
    if (!adUnitId) return reply('disabled');
    if (!(video ? canReward() : canInterstitial())) return reply('unsupported');
    if (busy() || (video && gate.retiring)) return reply('busy');
    if (!video && Date.now() < gate.next) return reply('cooldown');

    const request = {finish};
    gate.current = own = request;
    let ad, timer, deadline, done = false, showing = false, shown = false, closed = '';
    const live = () => !done && gate.current === request;
    const removals = [];
    function listen(obj, event, fn) {
      const off = 'off' + event;
      if (typeof obj[off] === 'function') removals.push(() => obj[off](fn));
      obj['on' + event](fn);
    }
    function finish(status) {
      if (!live()) return;
      done = true;
      clearTimeout(timer);
      // Mark terminal before platform cleanup. Some implementations emit events there.
      for (const remove of removals) {
        try { remove(); } catch (_) {}
      }
      if (ad && typeof ad.destroy === 'function') {
        try {
          const retiring = ad.destroy();
          if (retiring && typeof retiring.then === 'function') {
            if (video) gate.retiring = true;
            const release = () => { if (video) gate.retiring = false; };
            Promise.resolve(retiring).then(release, release);
          }
        } catch (_) {}
      }
      gate.current = own = null;
      reply(status);
    }
    function expireAfter(ms) {
      clearTimeout(timer);
      deadline = Date.now() + ms;
      timer = setTimeout(() => finish('timeout'), ms);
    }
    function valid() {
      if (live() && Date.now() >= deadline) finish('timeout');
      return live();
    }
    function fail(err) {
      if (!live()) return;
      if (!video && err && (Number(err.errCode) === 2002 || Number(err.errNo) === 2002)) {
        gate.next = Math.max(gate.next, Date.now() + 30000);
        finish('cooldown');
      } else finish('failed');
    }
    function onClose(result) {
      if (!valid() || !showing || closed) return;
      if (!video) closed = 'closed';
      else if (result && result.isEnded === false) closed = 'cancelled';
      else if (result && result.isEnded === true &&
               (!('count' in result) || (Number.isInteger(result.count) && result.count > 0))) {
        closed = 'completed';
      } else closed = 'unknown';
      if (shown) finish(closed);
    }
    function show() {
      if (!valid() || showing) return;
      showing = true;
      expireAfter(300000);
      try {
        const display = ad.show();
        if (!display || typeof display.then !== 'function') return finish('failed');
        // A close can be dispatched before JS resumes and processes the show promise.
        Promise.resolve(display).then(() => {
          if (!valid()) return;
          shown = true;
          gate.next = Math.max(gate.next, Date.now() + 60000);
          if (closed) finish(closed);
        }, fail);
      } catch (err) { fail(err); }
    }
    expireAfter(12000);
    try {
      const instance = video ? tt.createRewardedVideoAd({adUnitId}) : tt.createInterstitialAd({adUnitId});
      if (!instance || gate.used.has(instance)) return finish('unsupported');
      ad = instance;
      gate.used.add(ad);
      if (![ad.onError, ad.onClose, ad.show].every(f => typeof f === 'function')) return finish('unsupported');
      listen(ad, 'Error', fail);
      if (!live()) return;
      listen(ad, 'Close', onClose);
      if (!live()) return;
      if (video) return show();
      // Cancel a pending interstitial on backgrounding. A video itself can
      // cause Hide/Show on iOS, so those events never resolve a playing ad.
      if (typeof api.onHide === 'function' && typeof api.offHide === 'function') {
        listen(api, 'Hide', () => { if (!showing) finish('cancelled'); });
      }
      if (!live()) return;
      if (typeof ad.load !== 'function') return finish('unsupported');
      const loading = ad.load();
      if (!loading || typeof loading.then !== 'function') return finish('failed');
      Promise.resolve(loading).then(show, fail);
    } catch (err) { fail(err); }
  }

  return {
    canReward, canInterstitial, busy,
    reward: callback => run(true, callback),
    interstitial: callback => run(false, callback),
    destroy() {
      dead = true;
      if (own) own.finish('destroyed');
    }
  };
}
