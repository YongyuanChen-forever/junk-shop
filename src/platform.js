const { REWARDED_AD_UNIT_ID } = require('./config');

function createPlatform() {
  const native = typeof tt !== 'undefined' && typeof tt.createCanvas === 'function';
  const api = native ? tt : null;
  const canvas = native ? api.createCanvas() : document.createElement('canvas');
  if (!native) document.body.appendChild(canvas);
  let ad = null;
  let pendingAd = null;
  if (native && REWARDED_AD_UNIT_ID && typeof api.createRewardedVideoAd === 'function') {
    try {
      ad = api.createRewardedVideoAd({ adUnitId: REWARDED_AD_UNIT_ID });
      ad.onClose((result) => {
        const resolve = pendingAd;
        pendingAd = null;
        if (resolve) resolve(Boolean(result && result.isEnded !== false &&
          (typeof result.count === 'number' ? Number.isFinite(result.count) && result.count > 0 : result.isEnded === true)));
      });
      ad.onError(() => { const resolve = pendingAd; pendingAd = null; if (resolve) resolve(false); });
    } catch (_) { ad = null; }
  }
  function showRewardedAd() {
    if (!ad || pendingAd) return Promise.resolve(false);
    return new Promise((resolve) => {
      pendingAd = resolve;
      const active = () => pendingAd === resolve;
      // Native errors may settle before show/load rejects; stop that request's retry chain.
      Promise.resolve().then(() => active() ? ad.show() : undefined).catch(() => {
        if (!active()) return;
        return Promise.resolve().then(() => active() ? ad.load() : undefined)
          .then(() => active() ? ad.show() : undefined);
      }).catch(() => { if (active()) { pendingAd = null; resolve(false); } });
    });
  }
  const viewport = () => {
    if (!native) {
      const box = canvas.getBoundingClientRect();
      return { width: box.width, height: box.height, dpr: Math.min(devicePixelRatio || 1, 3), safeTop: 0, safeBottom: 0 };
    }
    const info = api.getSystemInfoSync();
    return {
      width: info.screenWidth,
      height: info.screenHeight,
      dpr: Math.min(info.pixelRatio || 1, 3),
      safeTop: info.safeArea ? info.safeArea.top : 0,
      safeBottom: info.safeArea ? info.screenHeight - info.safeArea.bottom : 0
    };
  };
  function onTap(handler) {
    if (native) {
      api.onTouchEnd((event) => {
        const touch = event.changedTouches && event.changedTouches[0];
        if (touch) handler({
          x: Number.isFinite(touch.screenX) ? touch.screenX : Number.isFinite(touch.clientX) ? touch.clientX : touch.pageX,
          y: Number.isFinite(touch.screenY) ? touch.screenY : Number.isFinite(touch.clientY) ? touch.clientY : touch.pageY
        });
      });
    } else {
      canvas.addEventListener('pointerup', (event) => {
        const box = canvas.getBoundingClientRect();
        handler({ x: event.clientX - box.left, y: event.clientY - box.top });
      });
    }
  }
  return {
    canvas,
    viewport,
    onTap,
    onResize(callback) {
      if (native && api.onWindowResize) api.onWindowResize(callback);
      if (!native) addEventListener('resize', callback);
    },
    requestFrame(callback) {
      if (canvas.requestAnimationFrame) return canvas.requestAnimationFrame(callback);
      if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(callback);
      return setTimeout(() => callback(Date.now()), 16);
    },
    load(key) {
      try { return native ? api.getStorageSync(key) : localStorage.getItem(key); }
      catch (_) { return null; }
    },
    save(key, value) {
      try { native ? api.setStorageSync(key, value) : localStorage.setItem(key, value); }
      catch (error) { console.warn('Save failed', error); }
    },
    vibrate() {
      if (native && api.vibrateShort) api.vibrateShort({ type: 'light' });
      else if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(15);
    },
    hasRewardedAd: () => Boolean(ad),
    showRewardedAd,
    rewardedAd: {
      expertAppraisal: showRewardedAd,
      doubleSale: showRewardedAd
    }
  };
}
module.exports = { createPlatform };
