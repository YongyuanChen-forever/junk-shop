'use strict';

const RiverWeek = ((town) => {
  const tasks = [null, null, 'teaRoom', 'job', 'shelf', 'relic', 'project', 'festival'];
  const demand = [0, 2];
  const catalog = {
    ...town.catalog,
    snack: { name: '茶点', shop: '茶馆', buyer: '周师傅', who: 0, item: 0, buy: 20, base: 80, full: 80 },
    pot: { name: '老茶壶' }, shelf: { name: '热天上架' }, clearance: { name: '余货回款' },
    consign: { name: '古董代拍' }, buyout: { name: '古董买断' }, skip: { name: '婉拒夜拍' },
    lens: { name: '装镜头' }, lantern: { name: '挂灯笼' }, festival: { name: '河灯会' }
  };
  const validSeed = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
  function fresh(seed = 0) {
    if (!validSeed(seed)) throw Error('Invalid week seed');
    const s = town.fresh();
    return { ...s, seed, day: 1, done: false, dayStart: s.cash, history: [], unlocks: [],
      job: 0, shelf: [], unsold: [], returned: 0, clues: [], mode: null, project: null, spots: [], lit: [] };
  }
  const net = s => s.cash - s.dayStart;
  const canNext = s => s.done && (s.stage === 'map' || s.stage === 'summary');
  const current = s => s.order === 'snack' ? catalog.snack : town.current(s);
  const list = s => s.order === 'snack' ? [0, 1] : town.list(s);
  const sale = s => s.order === 'snack' ? catalog.snack.full : town.sale(s);
  function pots(s) {
    const options = [[2, 1, 0], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [0, 1, 2]];
    // Reserve the 12 low seed values for the auction. Each layout spans a complete auction cycle.
    const layout = Math.floor(s.seed / 12);
    return { target: Math.floor(layout / options.length) % 3, options: options[layout % options.length] };
  }
  function lot(s) {
    // Each clue is informative, and all four combinations occur with either verdict.
    const signals = [[0,0], [1,1], [0,0], [1,1], [1,0], [0,1],
      [0,0], [1,1], [0,1], [0,0], [1,1], [1,0]];
    const [front, back] = signals[s.seed % signals.length];
    const clues = [front ? '釉色有浓淡' : '花纹色泽均匀', back ? '圈足有磨痕' : '底款略显生硬'];
    const bids = [[76, 56, 40], [100, 135, 108], [89, 45, 60], [95, 110, 150], [64, 86, 49], [108, 90, 128]];
    const buy = 80;
    // Same downside estimate for every specimen, independent of its hidden bids.
    const maxLoss = buy - Math.min(...bids.flat());
    return { buy, maxLoss, clues, real: s.seed % 2 === 1, bids: bids[s.seed % bids.length] };
  }
  const offer = s => s.stage === 'rostrum' ? lot(s).bids[s.round] : town.offer(s);
  const canBuyout = s => s.cash >= lot(s).buy + 20;

  // Purchases debit at acceptance. Log the complete receipt only when revenue posts.
  function credit(s, id, paid, got, extra = {}) {
    const row = { id, paid, got, profit: got - paid, ...extra };
    return { ...s, cash: s.cash + got, log: s.log.concat(row) };
  }
  function finish(s, id) {
    return { ...s, stage: 'map', done: true, unlocks: s.unlocks.concat(id) };
  }
  function nextDay(s) {
    const day = s.day + 1, returned = s.unsold.length * 10;
    const history = s.day > 7 ? s.history : s.history.concat({ day: s.day, net: net(s), cash: s.cash });
    const next = { ...s, day, dayStart: s.cash, history, stage: tasks[day] || 'map', done: false,
      night: day >= 5, round: 0, unsold: [], returned };
    return returned ? credit(next, 'clearance', 0, returned, { goods: s.unsold }) : next;
  }
  function snack(s, id) {
    if (s.stage === 'buy' && id === 'buy' && s.cash >= 20) return { ...s, cash: s.cash - 20, stage: 'sort' };
    if (s.stage === 'sort' && /^good[01]$/.test(id)) {
      const n = Number(id[4]);
      if (s.packed.includes(n)) return s;
      const packed = s.packed.concat(n);
      return { ...s, packed, stage: packed.length === 2 ? 'sell' : 'sort' };
    }
    if (s.stage === 'sell' && id === 'sell') {
      return finish(credit({ ...s, count: s.count + 1, night: false, round: 0 }, 'snack', 20, 80), 'seat');
    }
    return s;
  }
  function regular(s, id) {
    if (id === 'night' && s.day >= 5) return s;
    const next = town.step(s, id);
    if (next === s) return s;
    if (s.stage === 'buy' && s.job) {
      if (s.order === 'staff') return s.job === 1 ? { ...next, fixed: true } : { ...next, stage: 'clean' };
      if (s.order === 'store' && s.job === 2) return { ...next, packed: [town.list(next)[0]] };
    }
    if (s.stage !== 'sell' || next.stage !== 'map') return next;
    if (s.day === 1) {
      const done = town.choices.every(key => next.log.some(row => row.id === key));
      return { ...next, done };
    }
    if (s.day === 3 && !s.done && s.job) {
      return s.order === 'staff' ? town.step(next, 'store') : finish(next, 'helper');
    }
    return { ...next, done: s.done || s.day > 7, night: s.day >= 5 };
  }
  function step(s, id) {
    if (typeof id !== 'string') return s;
    if (id === 'next' && canNext(s)) return nextDay(s);
    if (s.stage === 'map') {
      if (id === 'task' && tasks[s.day] && !s.done) return { ...s, stage: tasks[s.day] };
      if (id === 'swap' && s.job) return { ...s, job: 3 - s.job };
    }
    if (id === 'back' && s.stage === tasks[s.day]) return { ...s, stage: 'map' };
    if (s.order === 'snack' && ['buy', 'sort', 'sell'].includes(s.stage)) return snack(s, id);
    switch (s.stage) {
      case 'teaRoom':
        if (id === 'snack') return { ...s, stage: 'buy', order: 'snack', packed: [], fixed: false };
        if (id === 'pot') return { ...s, stage: 'pot' };
        return s;
      case 'pot': {
        if (id === 'back') return { ...s, stage: 'teaRoom' };
        const { target, options } = pots(s);
        if (/^pot[0-2]$/.test(id) && options[Number(id[3])] === target) {
          return finish(credit(s, 'pot', 0, 60), 'pot');
        }
        return s;
      }
      case 'job':
        if (id === 'job1' || id === 'job2') {
          return { ...s, job: Number(id[3]), stage: 'buy', order: 'staff', packed: [], fixed: false };
        }
        return s;
      case 'shelf': {
        if (/^good[0-3]$/.test(id)) {
          const i = Number(id[4]);
          if (s.shelf.includes(i)) return { ...s, shelf: s.shelf.filter(n => n !== i) };
          return s.shelf.length < 2 ? { ...s, shelf: s.shelf.concat(i) } : s;
        }
        if (id !== 'confirm' || s.shelf.length !== 2 || s.cash < 20) return s;
        const unsold = s.shelf.filter(i => !demand.includes(i));
        const next = credit({ ...s, cash: s.cash - 20, unsold }, 'shelf', 20, 35 * (2 - unsold.length), { goods: s.shelf });
        return finish(next, 'stall');
      }
      case 'relic': {
        if (/^clue[01]$/.test(id)) {
          const i = Number(id[4]);
          return s.clues.includes(i) ? s : { ...s, clues: s.clues.concat(i) };
        }
        if (id === 'skip') return finish(credit({ ...s, mode: id }, id, 0, 0), 'auction');
        if (id === 'consign' || (id === 'buyout' && canBuyout(s))) {
          return { ...s, stage: 'rostrum', mode: id, round: 0, cash: s.cash - (id === 'buyout' ? lot(s).buy : 0) };
        }
        return s;
      }
      case 'rostrum': {
        if (id === 'wait' && s.round < 2) return { ...s, round: s.round + 1 };
        if (id !== 'hammer') return s;
        const hammer = offer(s), bought = s.mode === 'buyout';
        const receipt = bought ? { hammer, real: lot(s).real } : { hammer };
        return finish(credit(s, s.mode, bought ? lot(s).buy : 0, bought ? hammer : Math.round(hammer * .2), receipt), 'auction');
      }
      case 'project':
        if (id === 'lens' || id === 'lantern') return { ...s, stage: 'install', project: id };
        return s;
      case 'install': {
        if (!/^spot[0-2]$/.test(id) || s.spots.includes(Number(id[4]))) return s;
        const next = { ...s, spots: s.spots.concat(Number(id[4])) };
        return next.spots.length < 3 ? next : finish(credit(next, s.project, 0, 90), s.project);
      }
      case 'festival':
        if (/^light[0-4]$/.test(id) && !s.lit.includes(Number(id[5]))) return { ...s, lit: s.lit.concat(Number(id[5])) };
        if (id === 'celebrate' && s.lit.length === 5) {
          return { ...finish(credit(s, 'festival', 0, 0), 'festival'), stage: 'summary' };
        }
        return s;
      case 'summary': return s;
      default: return regular(s, id);
    }
  }
  function replay(data) {
    if (data?.v !== 71 || !validSeed(data.seed) || !Array.isArray(data.events)) throw Error('Invalid week save');
    let s = fresh(data.seed);
    for (const id of data.events) {
      const next = step(s, id);
      if (next === s) throw Error('Out-of-order week action');
      s = next;
    }
    return s;
  }
  function fromV7(data, seed = 0) {
    town.replay(data);
    if (!validSeed(seed)) throw Error('Invalid week seed');
    return { v: 71, seed, events: data.events.slice() };
  }
  return { ...town, catalog, demand, fresh, current, list, sale, offer, pots, lot, canBuyout, canNext, net, step, replay, fromV7 };
})(typeof module !== 'undefined' ? require('../town/rules') : RiverTown);
if (typeof module !== 'undefined') module.exports = RiverWeek;
