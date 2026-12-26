'use strict';

const RiverWharf = ((bridge) => {
  const { street, choices, goods, current, sale, list, offer, available, demand, pots, lot, canBuyout,
    net, goal, canNight, packList, kettleLot, collectorHint } = bridge;
  const catalog = { ...bridge.catalog, night: { name: '夜拍佣金' },
    teaPack: { name: '外带茶包' }, photoSell: { name: '老照片' },
    routeGoods: { name: '首航运货' }, routeGuests: { name: '首航船票' } };
  const fresh = (seed = 0) => ({ ...bridge.fresh(seed), visited: [], wharf: null, beforeOrder: null });
  const inChapter = s => s.day >= 15 && s.day <= 21;
  const canNext = s => inChapter(s) ? s.done && s.stage === (s.day === 21 ? 'voyage' : 'map') : bridge.canNext(s);
  const canVisit = (s, id) => s.stage === 'map' && street.includes(id) && s.cash >= catalog[id].buy &&
    !(s.day === 1 ? s.opened : s.visited).includes(id);
  const canReturn = s => s.stage === 'buy' && !!s.beforeOrder;
  const closeDay = s => s.history.concat({ day: s.day, net: net(s), cash: s.cash });

  function advance(s) {
    if (!canNext(s)) return s;
    // The finale already closed the ledger, just like the D14 screening.
    let next = bridge.step(s.day === 21 ? { ...s, stage: 'map' } : s, 'next');
    if (next.day <= 14 && next.day !== 8) next = bridge.step(next, 'back');
    if (next.day === 15) {
      next = { ...next, wharf: { parts: [], gear: null, tea: null, photo: null,
        sign: null, route: null, ending: null, balance: null } };
    }
    if (s.day >= 15 && s.day < 21) next = { ...next, history: closeDay(s) };
    return { ...next, visited: [], parts: 0 };
  }

  // The fitted gear and the shop that tested it determine the launch terms.
  // Later sign changes affect the base order only.
  function ferry(s, route = s.wharf?.route) {
    const w = s.wharf;
    if (!w || (route !== 'goods' && route !== 'guests')) return { income: 0, bonus: 0, title: '' };
    const cargo = route === 'goods';
    const matched = Number(w.gear === (cargo ? 'big' : 'small'));
    const partner = Number(w.sign === (cargo ? 'repair' : 'grocery'));
    const tea = Number(!cargo && w.tea === 'seat'), tickets = Number(!cargo && w.photo === 'card');
    return {
      income: (cargo ? 180 : 140) + 40 * matched + 20 * partner + 50 * tea + 70 * tickets,
      bonus: (cargo ? 10 : 15) + 5 * (matched + partner + tea + tickets),
      title: cargo ? '河上的赶集日' : '满船新朋友'
    };
  }
  const option = (id, name, detail) => ({ id, name, detail });
  const task = (site, title, hint, ...choices) => ({ site, title, hint, choices });
  const quote = ({ income, bonus }) => '首航 ' + income + ' · 每单 +' + bonus;
  function wharfTask(s) {
    if (!inChapter(s) || s.done) return null;
    const w = s.wharf;
    switch (s.day) {
      case 15: {
        const inspect = [option('bell', '旧铜铃', '听一听'), option('axle', '空轮轴', '量尺寸')];
        return task('dock', '找出旧船的毛病', '小满拾到一只旧船铃，轮轴却空了',
          ...inspect.filter(item => !w.parts.includes(item.id)));
      }
      case 16:
        return task('robot', '配一枚齿轮', '玲姐拆开旧玩具，找到了两枚合用的齿轮',
          option('gearBig', '大齿轮', '货运 +40 · 每单 +5'), option('gearSmall', '小齿轮', '客运 +40 · 每单 +5'));
      case 17:
        return task('tea', '给船备茶', '周师傅送来新茶，卖茶包还是留给船客？',
          option('teaPack', '卖茶包', '现收 60'), option('teaSeat', '留座奉茶', '客运 +50 · 每单 +5'));
      case 18:
        return task('camera', '老照片的新用处', '阿远洗出老渡口的照片，小满想印成船票',
          option('photoSell', '卖老照片', '现收 80'), option('photoCard', '印船票', '客运 +70 · 每单 +5'));
      case 19: {
        const big = w.gear === 'big', repair = s.bridge.sign === 'repair';
        return task('shop', '装轮试船', repair ? '修理铺帮运货，换挂杂货牌能招徕游客' : '杂货铺招游客，换挂修理牌能帮忙运货',
          w.parts.includes('mount')
            ? option('ring', '拉响铜铃', repair ? '货运 +20 · 每单 +5' : '客运 +20 · 每单 +5')
            : option('mount', big ? '装大齿轮' : '装小齿轮', big ? '货运 +40 · 每单 +5' : '客运 +40 · 每单 +5'));
      }
      case 20:
        return task('dock', '首航载什么', '明晚开船，选定后分店每单都有额外收入',
          option('routeGoods', '装货箱', quote(ferry(s, 'goods'))),
          option('routeGuests', '接游客', quote(ferry(s, 'guests'))));
      case 21:
        return task('dock', '渡船回来了', w.route === 'goods' ? '货箱码齐了，小满在对岸等你' : '乘客都坐稳了，小满在桥头迎客',
          option('sail', '鸣笛开船', quote(ferry(s))));
    }
  }
  function wharfReport(s) {
    if (!inChapter(s) || !s.done) return '';
    switch (s.day) {
      case 15: return '少枚齿轮，明天找玩具铺的玲姐';
      case 16: return '齿轮配好了，明天去茶馆备茶';
      case 17: return '阿远说照相馆里有老渡口的底片';
      case 18: return '小满把船拖到了桥头，明天去装轮';
      case 19: return '铜铃又响了，明天到渡口选航线';
      case 20: return '明晚开船，' + quote(ferry(s));
      case 21: return s.wharf.ending;
    }
  }

  function credit(s, id, got) {
    return { ...s, cash: s.cash + got, log: s.log.concat({ id, paid: 0, got, profit: got }) };
  }
  function voyage(s, id) {
    if (s.done) return s;
    if (id === 'back') return { ...s, stage: 'map' };
    if (!wharfTask(s).choices.some(item => item.id === id)) return s;
    const w = s.wharf;
    const finish = (change, state = s) => ({ ...state, wharf: { ...w, ...change }, stage: 'map', done: true });
    switch (id) {
      case 'bell':
      case 'axle':
      case 'mount': {
        const parts = w.parts.concat(id);
        return parts.length === 2 ? finish({ parts }) : { ...s, wharf: { ...w, parts } };
      }
      case 'gearBig': return finish({ gear: 'big' });
      case 'gearSmall': return finish({ gear: 'small' });
      case 'teaPack': return finish({ tea: 'pack' }, credit(s, id, 60));
      case 'teaSeat': return finish({ tea: 'seat' });
      case 'photoSell': return finish({ photo: 'sell' }, credit(s, id, 80));
      case 'photoCard': return finish({ photo: 'card' });
      case 'ring': return finish({ sign: s.bridge.sign });
      case 'routeGoods': return finish({ route: 'goods' });
      case 'routeGuests': return finish({ route: 'guests' });
      case 'sail': {
        const { income, title } = ferry(s);
        const next = credit(s, w.route === 'goods' ? 'routeGoods' : 'routeGuests', income);
        return { ...next, done: true, wharf: { ...w, ending: title, balance: next.cash }, history: closeDay(next) };
      }
    }
  }

  function step(s, id) {
    if (typeof id !== 'string') return s;
    if (id === 'next') return advance(s);
    if (s.stage === 'voyage') return voyage(s, id);
    if (canReturn(s) && id === 'back') return { ...s, ...s.beforeOrder, stage: 'map', beforeOrder: null };
    if (s.stage === 'map') {
      if (id === 'task' && wharfTask(s)) return { ...s, stage: 'voyage' };
      if (street.includes(id) || choices.includes(id)) {
        if (street.includes(id) && !canVisit(s, id)) return s;
        const opened = s.day > 1 && street.includes(id)
          ? { ...s, order: id, stage: 'buy', parts: id === 'tea' ? 0 : 1, fixed: false, packed: [] }
          : bridge.step(s, id);
        if (opened === s) return s;
        // Only a map order can be cancelled. A story job may use the very same counter.
        const { order, parts, fixed, packed } = s;
        return { ...opened, beforeOrder: { order, parts, fixed, packed } };
      }
    }
    const next = bridge.step(s, id);
    if (canReturn(s) && next !== s) return { ...next, beforeOrder: null };
    if (next === s || next.stage !== 'map') return next;
    // Opening three storefronts unlocks both workbenches at no charge.
    if (s.day === 1 && next.opened.length === street.length) {
      return { ...next, done: true, owned: choices.slice() };
    }
    if (s.day > 1 && street.includes(s.order) && (s.stage === 'sell' || s.stage === 'choose')) {
      return { ...next, visited: s.visited.concat(s.order), parts: 0, done: s.done || s.day > 21 };
    }
    if (inChapter(s)) return { ...next, done: s.done };
    if (s.day > 21 && (s.stage === 'assistWipe' || s.stage === 'assistSort')) {
      const bonus = ferry(s).bonus, row = next.log[next.log.length - 1];
      const receipt = { ...row, got: row.got + bonus, profit: row.profit + bonus, bonus };
      return { ...next, cash: next.cash + bonus, log: next.log.slice(0, -1).concat(receipt) };
    }
    return next;
  }

  function replay(data) {
    if (data?.v !== 74 || !Number.isInteger(data.seed) || !Array.isArray(data.events) ||
        (data.muted !== undefined && typeof data.muted !== 'boolean')) throw Error('Invalid wharf save');
    let s = fresh(data.seed);
    for (let i = 0; i < data.events.length; i++) {
      const next = step(s, data.events[i]);
      if (next === s) throw Error('Out-of-order wharf action at ' + i);
      s = next;
    }
    return s;
  }

  return { catalog, street, choices, goods, current, sale, list, offer, available, demand, pots, lot,
    canBuyout, net, goal, canNight, packList, kettleLot, collectorHint, canNext, canVisit, canReturn, wharfTask,
    wharfReport, ferry, fresh, step, replay };
})(typeof module !== 'undefined' ? require('../bridge/bridge') : RiverBridge);
if (typeof module !== 'undefined') module.exports = RiverWharf;
