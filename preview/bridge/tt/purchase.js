'use strict';

// Single direct-purchase SKU. All authority over accounts, orders and entitlements stays on the server.
function createShopPurchase(tt, config) {
  const c = config || {};
  const { sku, goodName, orderAmount, createOrder, queryOrder } = c;
  const validId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
  const messages = {
    disabled: '当前未开放购买', busy: '正在处理上一笔订单', login: '请先登录后再试',
    cancelled: '已取消购买', failed: '订单未完成', pending: '订单待核对，请勿重复支付',
    delivered: '服务端已确认发货'
  };
  let busy = false, pending = null;
  const opened = new Set();

  function eligibleApp() {
    try {
      if (c.enabled !== true || c.approved !== true || !validId(sku) ||
          typeof goodName !== 'string' || !goodName.trim() || goodName.length > 10 ||
          /[\u0000-\u001f]/.test(goodName) || !Number.isSafeInteger(orderAmount) || orderAmount < 1 ||
          typeof createOrder !== 'function' || typeof queryOrder !== 'function' ||
          c.sku !== sku || c.goodName !== goodName || c.orderAmount !== orderAmount ||
          c.createOrder !== createOrder || c.queryOrder !== queryOrder) return null;
      const info = tt.getSystemInfoSync(), app = tt.getEnvInfoSync().microapp;
      if (info.appName !== 'Douyin' || info.platform !== 'android' ||
          !/^\d+\.\d+\.\d+$/.test(info.version) || Number(info.version.split('.')[0]) < 32 ||
          app.envType !== 'production' || !validId(app.appId) ||
          typeof tt.showModal !== 'function' || typeof tt.checkSession !== 'function' ||
          typeof tt.requestGamePayment !== 'function' ||
          tt.canIUse('requestGamePayment.object.goodType') !== true) return null;
      return app.appId;
    } catch (_) { return null; }
  }

  // Settle each phase once, even when the host repeats callbacks or never replies.
  function deadline(ms, invoke) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(), ms);
      const finish = fn => result => { clearTimeout(timer); fn(result); };
      try { invoke(finish(resolve), finish(reject)); }
      catch (error) { finish(reject)(error); }
    });
  }
  const backend = (fn, data) => deadline(10000, (ok, fail) => Promise.resolve(fn(data)).then(ok, fail));
  const matches = (record, appId) => record && record.appId === appId && record.sku === sku &&
    record.goodName === goodName && record.orderAmount === orderAmount && record.currencyType === 'CNY' &&
    validId(record.customId);

  async function checkOrder(hint) {
    const { appId, customId } = pending;
    const r = await backend(queryOrder, { appId, customId, sku, hint });
    if (!matches(r, appId) || r.customId !== customId) return 'pending';
    if (r.status === 'delivered' && validId(r.receiptId)) {
      pending = null;
      return 'delivered';
    }
    if (r.status === 'cancelled' || r.status === 'failed') {
      pending = null;
      return r.status;
    }
    return 'pending';
  }

  async function run(appId) {
    if (!pending) {
      const choice = await deadline(60000, (success, fail) => tt.showModal({
        title: '确认购买', content: goodName + ' · 人民币 ¥' + (orderAmount / 100).toFixed(2),
        showCancel: true, confirmText: '确认购买', cancelText: '取消', success, fail, complete: fail
      }));
      if (!choice || choice.confirm !== true || choice.cancel === true) return 'cancelled';
    }
    if (eligibleApp() !== appId) return 'disabled';
    const session = await deadline(10000, (success, fail) =>
      tt.checkSession({ success, fail, complete: fail })).catch(() => null);
    if (!session || session.errMsg !== 'checkSession:ok') return 'login';
    if (eligibleApp() !== appId) return 'disabled';
    if (pending) return pending.appId === appId ? checkOrder('refresh') : 'pending';
    const order = await backend(createOrder, { appId, sku });
    if (!matches(order, appId) || !['ready', 'pending'].includes(order.status)) return 'failed';
    const { customId } = order;
    if (order.status === 'ready' && opened.has(customId)) return 'failed';
    if (eligibleApp() !== appId) return 'disabled';
    pending = { appId, customId };
    opened.add(customId);
    if (order.status === 'pending') return checkOrder('refresh');
    let hint = 'unknown';
    try {
      await deadline(120000, (success, fail) => tt.requestGamePayment({
        mode: 'game', env: 0, platform: 'android', currencyType: 'CNY', zoneId: '1',
        goodType: 2, orderAmount, goodName, customId, extraInfo: JSON.stringify({ sku }),
        success, fail, complete: fail
      }));
      hint = 'callback';
    } catch (error) {
      if (error && error.errCode === -2) hint = 'cancelled';
    }
    return checkOrder(hint);
  }

  async function start(callback) {
    if (typeof callback !== 'function') return;
    const appId = eligibleApp();
    let status;
    if (!appId) status = 'disabled';
    else if (busy) status = 'busy';
    else {
      busy = true;
      try { status = await run(appId); }
      catch (_) { status = pending ? 'pending' : 'failed'; }
      finally { busy = false; }
    }
    callback({ status, message: messages[status] });
  }
  return { available: () => !!eligibleApp(), start };
}
