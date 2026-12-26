'use strict';

const RiverEmpire = ((wharf) => {
  const stores = ['bun', 'flower', 'noodle'];
  const farms = ['wheat', 'milk', 'fruit'];
  const info = {
    bun: { name: '早餐店', base: 40, day: 2, resource: 'milk', upgrade: 'upBun', pay: 'autoBun' },
    flower: { name: '花铺', base: 50, day: 8, resource: 'fruit', upgrade: 'upFlower', pay: 'autoFlower' },
    noodle: { name: '面馆', base: 60, day: 15, resource: 'wheat', upgrade: 'upNoodle', pay: 'autoNoodle' }
  };
  const catalog = { ...wharf.catalog, bunBox: { name: '东市便当节' },
    basket: { name: '新蒸笼' }, rose: { name: '花铺新装' },
    noodlePot: { name: '面馆新灶' }, bunSell: { name: '卖鲜包' }, flowerSell: { name: '卖花束' },
    noodleSell: { name: '卖汤面' }, milkSell: { name: '卖奶包' }, fruitSell: { name: '卖果花篮' },
    wheatSell: { name: '卖麦面' } };
  for (const id of stores) {
    const a = info[id];
    catalog[id] = { name: a.name + '接单' };
    catalog[a.upgrade] = { name: a.name + '升级' };
    catalog[a.pay] = { name: a.name + '雇员' };
  }
  const inStory = s => s.empire.day >= 22 && s.empire.day <= 35;
  const closeDay = s => s.history.concat({ day: s.day, net: wharf.net(s), cash: s.cash });
  const change = (s, patch) => ({ ...s, empire: { ...s.empire, ...patch } });
  const shopsAt = day => ({ bun: Number(day >= info.bun.day), flower: Number(day >= info.flower.day),
    noodle: Number(day >= info.noodle.day) });

  function enter(s) {
    return { ...s, done: s.day < 22 && s.done, empire: {
      day: s.day < 22 ? 0 : 22, done: false, sample: false, levels: shopsAt(s.day),
      stock: { wheat: 0, milk: 0, fruit: 0 }, tools: [], deals: [], picked: [], order: null, selected: [],
      route: null, ending: null, balance: null
    } };
  }
  const fresh = (seed = 0) => enter(wharf.fresh(seed));
  function record(s, id, got, paid = 0, extra = {}) {
    const row = { id, got, paid, profit: got - paid, day: s.day, ...extra };
    return { ...s, cash: s.cash + row.profit, log: s.log.concat(row) };
  }

  function eastShop(s, id) {
    if (!stores.includes(id)) return null;
    const e = s.empire, a = info[id], level = e.levels[id];
    const open = level > 0, reserve = s.day <= 9 ? 250 : 20;
    const cost = level === 1 ? 120 : level === 2 ? 240 : 0;
    const canUpgrade = cost > 0 && s.cash >= cost + reserve &&
      (s.stage === 'map' || (s.stage === 'eastOrder' && e.order === id));
    const earn = a.base + Math.max(0, level - 1) * 10 + (e.tools.includes(id) ? 15 : 0) +
      (e.stock[a.resource] ? 25 : 0) + (e.route === 'fair' ? 20 : 0);
    const staffed = a.base + (e.deals.includes(id) ? 20 : 0) + (e.route === 'supply' ? 10 : 0);
    return { ...a, level, open, cost, canUpgrade, reserve, earn, auto: level === 3 ? staffed : 0,
      nextEarn: earn + (cost ? 10 : 0), nextAuto: level >= 2 ? staffed : 0 };
  }
  const eastIncome = s => stores.reduce((n, id) => n + eastShop(s, id).auto, 0);
  const canDelegate = s => s.empire.day === 36 && !s.done && s.stage === 'map' && eastIncome(s) > 0;
  function canEast(s, id) {
    if (s.stage !== 'map') return false;
    if (id === 'bun' && s.day === 1) return s.opened.length === 3 && !s.empire.sample;
    if (stores.includes(id)) return eastShop(s, id).open;
    if (!farms.includes(id)) return false;
    const unlock = 29 + farms.indexOf(id);
    return (s.empire.day > unlock || (s.empire.day === unlock && s.empire.done)) && !s.empire.stock[id];
  }

  const item = (id, name, detail = '') => ({ id, name, detail });
  const work = (site, title, hint, ...items) => ({ site, title, hint, items, choose: false });
  const choose = (site, title, hint, ...items) => ({ site, title, hint, items, choose: true });
  const manual = {
    bun: work('bun', '热包子出笼', '揉好面团，再上笼蒸熟', item('dough', '揉面团'), item('steam', '蒸包子')),
    flower: work('flower', '扎一束鲜花', '挑一枝花，用丝带扎好', item('rose', '挑鲜花'), item('ribbon', '扎丝带')),
    noodle: work('noodle', '一碗热汤面', '下面，等水开后捞起', item('pot', '下面条'), item('sticks', '捞面条')),
    wheat: work('wheat', '磨一袋新麦', '麦粉送去面馆，下一单多赚25', item('sickle', '割小麦'), item('mill', '磨面粉')),
    milk: work('milk', '带回鲜牛奶', '牛奶送去早餐店，下一单多赚25', item('grass', '喂青草'), item('pail', '接牛奶')),
    fruit: work('fruit', '摘一篮鲜果', '鲜果送去花铺，下一单多赚25', item('water', '浇果树'), item('apple', '摘果子'))
  };
  const days = {
    22: work('bun', '换个大蒸笼', '渡船捎来的客人排到了街口', item('basket', '换笼屉'), item('lid', '盖竹盖', '赚60')),
    23: choose('bun', '热包子去哪卖', '码头有人要整笼包子，也能换辆推车',
      item('bunSell', '卖包子', '现收90'), item('bunCart', '换推车', '每单+15')),
    24: work('flower', '花束挂满窗', '给新到的客船扎一束迎客花', item('rose', '挑鲜花'), item('ribbon', '扎丝带', '赚70')),
    25: choose('flower', '鲜花能多放一天', '卖掉余花，或拿花换个保鲜柜',
      item('flowerSell', '卖鲜花', '现收110'), item('flowerCase', '换花柜', '每单+15')),
    26: work('noodle', '点起第二口灶', '客人多了，小满来帮忙试新灶', item('pot', '架新锅'), item('sticks', '试面条', '赚80')),
    27: choose('noodle', '老面馆的新招牌', '一锅汤面能换来一块手写招牌',
      item('noodleSell', '卖汤面', '现收130'), item('noodleSign', '换招牌', '每单+15')),
    28: work('bun', '东市便当节', '三家店凑一份伴手礼，送到渡船上',
      item('bunBox', '装包子'), item('flowerBox', '放鲜花'), item('noodleBox', '封面盒', '赚150')),
    29: manual.wheat, 30: manual.milk, 31: manual.fruit,
    32: choose('bun', '牧场送来奶包', '这批试做的奶包，换钱还是签长期供货单？',
      item('milkSell', '卖奶包', '现收120'), item('milkDeal', '签奶单', '雇员每晚+20')),
    33: choose('flower', '果园的花篮', '果树下的花铺想和我们长期合作',
      item('fruitSell', '卖花篮', '现收140'), item('fruitDeal', '签果单', '雇员每晚+20')),
    34: choose('noodle', '麦田里的面香', '麦农送来第一批手擀面，想一起开工',
      item('wheatSell', '卖麦面', '现收160'), item('wheatDeal', '签麦单', '雇员每晚+20')),
    35: choose('bun', '小镇的新早晨', '小满拿来两面旗，三家店都跟着你走',
      item('fair', '办早市', '各店手单+20'), item('supply', '送上船', '各店雇员+10'))
  };
  function view(task, picked) {
    return { ...task, picked, choices: task.choose ? task.items : task.items.slice(picked.length, picked.length + 1) };
  }
  function empireTask(s) {
    return inStory(s) && !s.empire.done ? view(days[s.empire.day], s.empire.picked) : null;
  }
  function eastOrder(s) {
    return s.stage === 'eastOrder' ? view(manual[s.empire.order], s.empire.selected) : null;
  }
  const fares = { 22: ['basket', 60], 24: ['rose', 70], 26: ['noodlePot', 80], 28: ['bunBox', 150] };
  const sales = { bunSell: 90, flowerSell: 110, noodleSell: 130, milkSell: 120, fruitSell: 140, wheatSell: 160 };
  function complete(s, site, id) {
    const e = s.empire;
    let next = { ...change(s, { done: true, picked: [] }), done: true, stage: 'map' };
    if (fares[e.day]) return record(next, ...fares[e.day]);
    if (farms.includes(site)) return change(next, { stock: { ...e.stock, [site]: 1 } });
    if (sales[id]) return record(next, id, sales[id]);
    if (e.day === 35) {
      next = change(next, { route: id, ending: id === 'fair' ? '河街大早市' : '满船都是小镇味',
        balance: s.cash, finalDay: s.day, finalLevels: { ...e.levels } });
      return { ...change(next, { finalIncome: eastIncome(next) }), stage: 'eastStory', history: closeDay(next) };
    }
    return e.day < 28 ? change(next, { tools: e.tools.concat(site) }) : change(next, { deals: e.deals.concat(site) });
  }
  function deliver(s, site) {
    const e = s.empire;
    const next = { ...change(s, { order: null, selected: [] }), stage: 'map' };
    if (farms.includes(site)) return change(next, { stock: { ...e.stock, [site]: 1 } });
    const { earn, resource } = eastShop(s, site);
    const sold = record(next, site, earn, 0, { site, resource: e.stock[resource] ? resource : null });
    return { ...change(sold, { stock: { ...e.stock, [resource]: 0 }, sample: e.sample || s.day === 1 }),
      done: s.done || e.day === 36 };
  }
  function interact(s, id) {
    const story = s.stage === 'eastStory';
    const task = story ? empireTask(s) : eastOrder(s);
    if (!task) return s;
    if (id === 'back') return { ...(story ? s : change(s, { order: null, selected: [] })), stage: 'map' };
    if (!task.choices.some(a => a.id === id)) return s;
    const picked = task.picked.concat(id);
    if (!task.choose && picked.length < task.items.length) {
      return change(s, story ? { picked } : { selected: picked });
    }
    return story ? complete(s, task.site, id) : deliver(s, task.site);
  }
  function canNext(s) {
    return inStory(s) ? s.empire.done && s.stage === (s.empire.day === 35 ? 'eastStory' : 'map') : wharf.canNext(s);
  }
  function advance(s) {
    if (!canNext(s)) return s;
    const e = s.empire;
    let next = wharf.step(e.day === 35 ? { ...s, stage: 'map' } : s, 'next');
    if (inStory(s) && e.day < 35) next = { ...next, history: closeDay(s) };
    const day = next.day < 22 ? 0 : e.day ? Math.min(36, e.day + 1) : 22;
    const levels = { ...e.levels };
    for (const site of stores) {
      if (next.day === info[site].day) levels[site] = 1;
    }
    next = change(next, { day, levels, done: false, picked: [] });
    // Apply wages once, after the prior day has closed and the next opening balance is fixed.
    for (const site of stores) {
      const { auto, pay } = eastShop(next, site);
      if (auto) next = record(next, pay, auto, 0, { site, auto: true });
    }
    return next;
  }
  function step(s, id) {
    if (typeof id !== 'string') return s;
    if (id === 'next') return advance(s);
    if (id === 'delegate') return canDelegate(s) ? advance({ ...s, done: true }) : s;
    const site = stores.find(key => info[key].upgrade === id);
    if (site) {
      const shop = eastShop(s, site);
      if (!shop.canUpgrade) return s;
      const levels = { ...s.empire.levels, [site]: shop.level + 1 };
      return change(record(s, id, 0, shop.cost, { site, level: levels[site] }), { levels });
    }
    if (s.stage === 'eastStory' || s.stage === 'eastOrder') return interact(s, id);
    if (s.stage === 'map') {
      if (id === 'task' && empireTask(s)) return { ...s, stage: 'eastStory' };
      if (canEast(s, id)) return { ...change(s, { order: id, selected: [] }), stage: 'eastOrder' };
    }
    const next = wharf.step(s, id);
    return next === s || !inStory(s) ? next : { ...next, done: s.done };
  }

  function replay(data) {
    if (data?.v !== 74 || !Number.isInteger(data.seed) || !Array.isArray(data.events) ||
        (data.muted !== undefined && typeof data.muted !== 'boolean')) throw Error('Invalid empire save');
    // V7.4 shares this slot. Replay its exact legal prefix, including sandbox nights.
    // Once an east-market action appears, all later nights follow the new story rules.
    let prior = wharf.fresh(data.seed), i = 0;
    for (; i < data.events.length; i++) {
      const next = wharf.step(prior, data.events[i]);
      if (next === prior) break;
      prior = prior.day >= 22 && next.day !== prior.day ? { ...next, history: closeDay(prior) } : next;
    }
    let s = enter(prior);
    for (; i < data.events.length; i++) {
      const next = step(s, data.events[i]);
      if (next === s) throw Error('Out-of-order empire action at ' + i);
      s = next;
    }
    return s;
  }

  return { ...wharf, catalog, fresh, step, replay, canNext, canDelegate, empireTask, eastOrder, canEast, eastShop, eastIncome };
})(typeof module !== 'undefined' ? require('./wharf') : RiverWharf);
if (typeof module !== 'undefined') module.exports = RiverEmpire;
