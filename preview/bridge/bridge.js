'use strict';

const RiverBridge = ((week) => {
  const tasks = ['tvBuy', 'shutter', 'dispatch', 'wind', 'kettle', 'board', 'seats'];
  const catalog = { ...week.catalog,
    tvSell: { name: '卖出电视' }, tvKeep: { name: '留下电视' }, lift: { name: '分店租金' },
    nightOrder: { name: '夜间茶点' }, dispatch: { name: '两单齐交' }, windSale: { name: '卖出机器人' },
    windWindow: { name: '橱窗展示' }, collector: { name: '收藏客收货' }, watch: { name: '简单保养' },
    repair: { name: '修理铺接单' }, grocery: { name: '杂货铺接单' }, hang: { name: '挂上招牌' },
    screening: { name: '河桥放映' } };
  const validSeed = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
  const story = s => s.day >= 8 && s.day <= 14;
  const goal = s => story(s) && !s.done ? s.bridge.phase : null;
  const canNext = s => !story(s) ? week.canNext(s) :
    s.done && (s.day === 14 ? s.stage === 'screening' : s.stage === 'map');
  const canNight = s => s.stage === 'map' && s.done && s.day >= 9 && s.day <= 12 &&
    s.bridge.tv === 'kept' && !s.bridge.cups.includes(s.day);

  // A V7.1 sandbox may already have paid for the current order. Never charge it twice.
  function enter(s) {
    const pending = ['clean', 'sort', 'sell'].includes(s.stage) ? week.current(s).buy : 0;
    const dayStart = s.cash + pending;
    const bridge = { phase: 'tvBuy', carry: dayStart - s.history[6].cash,
      tv: null, rented: false, goods: [], cups: [], packed: [], shift: 0, started: false,
      toy: null, checked: [], kettle: -1, kind: null, sign: null, seats: [], balance: null };
    return { ...s, day: 8, dayStart, stage: s.stage === 'map' ? 'tvBuy' : s.stage,
      mode: null, round: 0, done: false, bridge };
  }
  function record(s, id, paid, got, extra = {}) {
    const row = { id, paid, got, profit: got - paid, ...extra };
    return { ...s, cash: s.cash + got, log: s.log.concat(row) };
  }
  const move = (s, stage, change = {}) => ({ ...s, stage, bridge: { ...s.bridge, ...change } });
  const phase = (s, stage, change) => move(s, stage, { ...change, phase: stage });
  const complete = (s, change) => ({ ...move(s, 'map', { ...change, phase: null }), done: true });
  const close = s => s.history.concat({ day: s.day, net: week.net(s), cash: s.cash });
  function advance(s) {
    const day = s.day + 1;
    const state = { ...s, day, dayStart: s.cash, history: s.day < 14 ? close(s) : s.history,
      done: false, mode: null, round: 0 };
    const next = phase(state, tasks[day - 8] || 'map', { packed: [] });
    return day === 12 && s.bridge.toy === 'window' ? record(next, 'collector', 0, 40) : next;
  }

  function packList(s) {
    const [first = 0, second = 1] = s.bridge?.goods || [];
    if (s.stage === 'teaTray' || canNight(s)) return [first, (first + 1 + (s.day - 9) % 3) % 4];
    if (s.day > 14) return [(first + s.day) % 4, (second + s.day) % 4];
    return [first, second];
  }
  // The first week's complete combination of board, clues and prices repeats every 216 seeds.
  const authentic = s => (Math.floor(s.seed / 216) ^ s.seed) & 1;
  const collectorHint = s => s.day >= 12 && s.bridge?.toy === 'window' ? authentic(s) : null;
  function kettleLot(s, i = s.bridge?.kettle) {
    if (i !== 0 && i !== 1) return null;
    const real = i === authentic(s);
    const similar = Math.floor(s.seed / 432) % 4 === 1;
    const clue = real || similar ? '圈足有自然磨痕' : '底款边缘有重影';
    return { clue, real, bids: real ? [110, 150, 130] : [65, 45, 55] };
  }
  const offer = s => s.stage === 'bidding' ? kettleLot(s).bids[s.round] : week.offer(s);
  const canBuyout = s => s.day === 12 ? s.bridge.kettle >= 0 && s.cash >= 100 : week.canBuyout(s);
  function deliver(s) {
    if (s.stage === 'teaTray') {
      return move(record(s, 'nightOrder', 0, 40), 'map', { cups: s.bridge.cups.concat(s.day), packed: [] });
    }
    if (s.day === 10) return complete(record(s, 'dispatch', 0, 110));
    if (s.day === 12) return complete(record(s, 'watch', 0, 15));
    return complete(record(s, s.bridge.sign, 20, s.bridge.sign === 'repair' ? 100 : 80));
  }
  function step(s, id) {
    if (typeof id !== 'string') return s;
    if (s.day < 8) {
      const next = week.step(s, id);
      return next.day === 8 ? enter(next) : next;
    }
    const b = s.bridge;
    if (id === 'next') return canNext(s) ? advance(s) : s;
    if (s.stage === 'map') {
      if (id === 'task' && goal(s)) return move(s, goal(s));
      if (id === 'nightOrder' && canNight(s)) return move(s, 'teaTray', { packed: [] });
      if (s.day > 14) {
        if (id === 'rehang') return move(s, 'board');
        if (id === 'shop' && b.sign && s.cash >= 20) {
          const repair = b.sign === 'repair';
          return move({ ...s, cash: s.cash - 20 }, repair ? 'assistWipe' : 'assistSort',
            { packed: repair ? [] : [packList(s)[0]] });
        }
      }
    }
    if (id === 'back') {
      if (s.stage === 'teaTray') return move(s, 'map', { packed: [] });
      if (s.day > 14 && s.stage === 'board') return move(s, 'map', { kind: b.sign });
      if (s.stage === goal(s) && s.stage !== 'bidding') return move(s, 'map');
    }
    switch (s.stage) {
      case 'tvBuy':
        return id === 'tvBuy' && s.cash >= 60 ? phase({ ...s, cash: s.cash - 60 }, 'tune') : s;
      case 'tune':
        return id === 'signal' ? phase(s, 'tvChoice') : s;
      case 'tvChoice':
        if (id === 'tvSell') return complete(record(s, id, 60, 140), { tv: 'sold' });
        if (id === 'tvKeep') return complete(record(s, id, 60, 0), { tv: 'kept' });
        return s;
      case 'shutter':
        if (id !== 'lift' || s.cash < 120) return s;
        return phase(record({ ...s, cash: s.cash - 120 }, id, 120, 0), 'furnish', { rented: true });
      case 'furnish': {
        if (!/^stock[0-3]$/.test(id)) return s;
        const i = Number(id[5]);
        if (b.goods.includes(i)) return s;
        const goods = b.goods.concat(i);
        return goods.length === 2 ? complete(s, { goods }) : move(s, 'furnish', { goods });
      }
      case 'dispatch': {
        if (id !== 'shift1' && id !== 'shift2') return s;
        const shift = Number(id[5]), started = shift === s.job;
        const packed = shift === 1 && started ? [packList(s)[0]] : [];
        return phase(s, shift === 1 ? 'assistSort' : 'assistWipe', { shift, started, packed });
      }
      case 'assistWipe':
        return id === 'wipe' ? deliver(s) : s;
      case 'teaTray':
      case 'assistSort': {
        if (!/^pack[0-3]$/.test(id)) return s;
        const i = Number(id[4]);
        if (b.packed.includes(i) || !packList(s).includes(i)) return s;
        const next = move(s, s.stage, { packed: b.packed.concat(i) });
        return next.bridge.packed.length === 2 ? deliver(next) : next;
      }
      case 'wind':
        if (id === 'windSale') return complete(record(s, id, 0, 60), { toy: 'sale' });
        if (id === 'windWindow') return complete(record(s, id, 0, 0), { toy: 'window' });
        return s;
      case 'kettle': {
        if (/^base[01]$/.test(id)) {
          const i = Number(id[4]);
          return b.checked.includes(i) ? s : move(s, 'kettle', { checked: b.checked.concat(i) });
        }
        if (/^pick[01]$/.test(id)) {
          const kettle = Number(id[4]);
          return kettle === b.kettle ? s : move(s, 'kettle', { kettle });
        }
        if (id === 'skip') return phase({ ...s, mode: id }, 'assistWipe');
        if (b.kettle < 0 || !(id === 'consign' || (id === 'buyout' && canBuyout(s)))) return s;
        return phase({ ...s, mode: id, cash: s.cash - (id === 'buyout' ? 80 : 0) }, 'bidding');
      }
      case 'bidding': {
        if (id === 'wait' && s.round < 2) return { ...s, round: s.round + 1 };
        if (id !== 'hammer') return s;
        const hammer = offer(s), bought = s.mode === 'buyout';
        return complete(record(s, s.mode, bought ? 80 : 0, bought ? hammer : Math.round(hammer * .2),
          bought ? { hammer, real: kettleLot(s).real } : { hammer }));
      }
      case 'board':
        if ((id === 'repair' || id === 'grocery') && id !== b.kind) return move(s, 'board', { kind: id });
        if (id !== 'hang' || !b.kind) return s;
        return s.day === 13 ? complete(record(s, id, 0, 0), { sign: b.kind }) : move(s, 'map', { sign: b.kind });
      case 'seats': {
        if (!/^seat[0-2]$/.test(id)) return s;
        const i = Number(id[4]);
        if (b.seats.includes(i)) return s;
        const seats = b.seats.concat(i);
        return phase(s, seats.length === 3 ? 'cord' : 'seats', { seats });
      }
      case 'cord':
        if (id !== 'pull') return s;
        return { ...phase(record(s, 'screening', 0, 0), 'screening', { balance: s.cash, openingSign: b.sign }),
          done: true, history: close(s) };
      case 'screening': return s;
      default: {
        const next = week.step(s, id);
        // Ordinary sandbox sales can advance free play only after chapter two.
        return next === s || s.day > 14 ? next : { ...next, done: s.done };
      }
    }
  }

  function fromV71(data) {
    week.replay(data);
    return { v: 73, seed: data.seed, events: data.events.slice(), legacyCount: data.events.length, muted: data.muted === true };
  }
  function replay(data) {
    if (data?.v !== 73 || !validSeed(data.seed) || !Array.isArray(data.events) ||
        !Number.isInteger(data.legacyCount) || data.legacyCount < 0 || data.legacyCount > data.events.length) {
      throw Error('Invalid bridge save');
    }
    const { seed, events, legacyCount } = data;
    let s = week.replay({ v: 71, seed, events: events.slice(0, legacyCount) });
    if (s.day >= 8) s = enter(s);
    for (let i = legacyCount; i < events.length; i++) {
      const next = step(s, events[i]);
      if (next === s) throw Error('Out-of-order bridge action at ' + i);
      s = next;
    }
    return s;
  }
  function startChapter(seed = 0) {
    if (!validSeed(seed)) throw Error('Invalid chapter seed');
    const events = [
      'buy wipe sell camera buy fix sell robot buy sell staff buy sell store buy good1 good0 sell night wait hammer',
      'next snack buy good0 good1 sell next job1 buy sell buy good2 good3 sell swap',
      'next good1 good3 confirm next clue0 clue1 buyout wait wait hammer next lens spot2 spot0 spot1',
      'next light2 light0 light4 light1 light3 celebrate next'
    ].join(' ').split(' ');
    return { v: 73, seed, events, legacyCount: 0 };
  }
  return { ...week, catalog, goal, canNext, canNight, packList, kettleLot, collectorHint, offer, canBuyout, step, replay, fromV71, startChapter };
})(typeof module !== 'undefined' ? require('../week/week') : RiverWeek);
if (typeof module !== 'undefined') module.exports = RiverBridge;
