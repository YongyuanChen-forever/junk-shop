const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlatform } = require('../src/platform');

test('Douyin viewport respects safe areas and forwards screen touches', () => {
  let touchEnd;
  const storage = new Map();
  global.tt = {
    createCanvas: () => ({}),
    getSystemInfoSync: () => ({ screenWidth: 390, screenHeight: 844, pixelRatio: 2, safeArea: { top: 42, bottom: 809 } }),
    onTouchEnd: (callback) => { touchEnd = callback; },
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value)
  };
  try {
    const platform = createPlatform();
    assert.deepEqual(platform.viewport(), { width: 390, height: 844, dpr: 2, safeTop: 42, safeBottom: 35 });
    let tapped;
    platform.onTap((point) => { tapped = point; });
    touchEnd({ changedTouches: [{ screenX: 125, screenY: 384 }] });
    assert.deepEqual(tapped, { x: 125, y: 384 });
    platform.save('slot', 'value');
    assert.equal(platform.load('slot'), 'value');
  } finally {
    delete global.tt;
  }
});

test('unconfigured ad slots never return a pretend completion', async () => {
  let created = 0;
  global.tt = { createCanvas: () => ({}), createRewardedVideoAd: () => { created += 1; } };
  try {
    const platform = createPlatform();
    assert.equal(platform.hasRewardedAd(), false);
    assert.equal(await platform.showRewardedAd(), false);
    assert.equal(await platform.rewardedAd.expertAppraisal(), false);
    assert.equal(created, 0);
  } finally { delete global.tt; }
});

test('configured native ads retry load, reject early exits and recover after errors', async () => {
  const config = require('../src/config');
  const originalId = config.REWARDED_AD_UNIT_ID;
  let close;
  let error;
  let showCount = 0;
  let loadCount = 0;
  config.REWARDED_AD_UNIT_ID = 'unit-test-only';
  delete require.cache[require.resolve('../src/platform')];
  global.tt = {
    createCanvas: () => ({}),
    createRewardedVideoAd: ({ adUnitId }) => {
      assert.equal(adUnitId, 'unit-test-only');
      return {
        onClose: (handler) => { close = handler; },
        onError: (handler) => { error = handler; },
        show: () => {
          showCount += 1;
          if (showCount === 1) return Promise.reject(new Error('not loaded'));
          setTimeout(() => close({ isEnded: showCount > 2, count: 1 }), 0);
          return Promise.resolve();
        },
        load: () => { loadCount += 1; return Promise.resolve(); }
      };
    }
  };
  try {
    const platform = require('../src/platform').createPlatform();
    assert.equal(platform.hasRewardedAd(), true);
    assert.equal(await platform.showRewardedAd(), false);
    assert.equal(loadCount, 1);
    assert.equal(await platform.showRewardedAd(), true);
    const pending = platform.showRewardedAd();
    assert.equal(await platform.showRewardedAd(), false);
    error();
    assert.equal(await pending, false);
  } finally {
    config.REWARDED_AD_UNIT_ID = originalId;
    delete require.cache[require.resolve('../src/platform')];
    delete global.tt;
  }
});

test('settled ad requests cannot retry over a later request or reuse delayed loads', async () => {
  const config = require('../src/config');
  const originalId = config.REWARDED_AD_UNIT_ID;
  let close;
  let error;
  let rejectFirstShow;
  let finishLoad;
  let shows = 0;
  let loads = 0;
  let deferredShow = true;
  config.REWARDED_AD_UNIT_ID = 'unit-test-only';
  delete require.cache[require.resolve('../src/platform')];
  global.tt = {
    createCanvas: () => ({}),
    createRewardedVideoAd: () => ({
      onClose: (handler) => { close = handler; },
      onError: (handler) => { error = handler; },
      show: () => {
        shows += 1;
        if (deferredShow) return new Promise((resolve, reject) => { rejectFirstShow = reject; });
        return Promise.resolve();
      },
      load: () => { loads += 1; return new Promise((resolve) => { finishLoad = resolve; }); }
    })
  };
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  try {
    const platform = require('../src/platform').createPlatform();
    const first = platform.showRewardedAd();
    await flush();
    error();
    assert.equal(await first, false);
    deferredShow = false;
    const next = platform.showRewardedAd();
    rejectFirstShow(new Error('show rejected after native error'));
    await flush();
    assert.equal(shows, 2);
    assert.equal(loads, 0);
    close({ isEnded: true, count: 1 });
    assert.equal(await next, true);

    deferredShow = true;
    const loading = platform.showRewardedAd();
    await flush();
    rejectFirstShow(new Error('need loading'));
    await flush();
    assert.equal(loads, 1);
    error();
    assert.equal(await loading, false);
    deferredShow = false;
    const latest = platform.showRewardedAd();
    await flush();
    const before = shows;
    finishLoad();
    await flush();
    assert.equal(shows, before);
    close({ isEnded: true, count: 0 });
    assert.equal(await latest, false);
    const earlyExit = platform.showRewardedAd();
    await flush();
    close({ isEnded: false, count: 1 });
    assert.equal(await earlyExit, false);
  } finally {
    config.REWARDED_AD_UNIT_ID = originalId;
    delete require.cache[require.resolve('../src/platform')];
    delete global.tt;
  }
});
