'use strict';

const RiverBusiness = ((empire) => {
  const cap = id => id[0].toUpperCase() + id.slice(1);
  const job = (art, name, ...steps) => ({ art, name, id: 'make' + cap(art), assign: 'use' + cap(art),
    items: steps.map(step => { const [id, name] = step.split(' '); return { id, name }; }) });
  const shop = (name, price, base, wage, hireCost, ...jobs) => ({ name, price, base, wage, hireCost, jobs });
  const shops = {
    bun: shop('早餐店', 80, 40, 20, 100,
      job('bun', '蒸包子', 'dough 揉面团', 'steam 上笼蒸'),
      job('youtiao', '炸油条', 'stretch 抻面条', 'fry 下锅炸'),
      job('soy', '磨豆浆', 'beans 泡黄豆', 'grind 磨豆浆'),
      job('egg', '煎鸡蛋', 'crack 打鸡蛋', 'pan 煎至金黄')),
    tea: shop('茶馆', 160, 55, 30, 140,
      job('tea', '沏新茶', 'leaves 放茶叶', 'pour 冲热水'),
      job('teapot', '养茶壶', 'brush 刷壶身', 'polish 擦亮壶'),
      job('teacake', '烤茶饼', 'press 压饼坯', 'bake 烤茶饼')),
    wheat: shop('麦田', 230, 70, 40, 180,
      job('wheat', '磨麦粉', 'sickle 割小麦', 'mill 磨面粉'),
      job('bread', '烤面包', 'dough 揉面团', 'bake 烤面包'),
      job('cake', '做麦饼', 'press 压饼坯', 'bake 烤麦饼')),
    flower: shop('花铺', 310, 85, 50, 220,
      job('flower', '扎花束', 'rose 挑鲜花', 'ribbon 扎丝带'),
      job('basketFlower', '编花篮', 'basket 选竹篮', 'rose 插鲜花', 'ribbon 扎丝带'),
      job('bonsai', '剪盆景', 'soil 培新土', 'trim 修枝叶')),
    milk: shop('牧场', 390, 100, 60, 260,
      job('milk', '接牛奶', 'grass 喂青草', 'pail 接牛奶'),
      job('butter', '做黄油', 'churn 搅奶油', 'mold 装入模'),
      job('cheese', '压奶酪', 'heat 煮牛奶', 'press 压奶酪')),
    fruit: shop('果园', 480, 115, 70, 300,
      job('fruit', '摘鲜果', 'water 浇果树', 'apple 摘橘子'),
      job('juice', '榨果汁', 'apple 选鲜果', 'squeeze 榨果汁'),
      job('jam', '熬果酱', 'cut 切果肉', 'simmer 熬果酱')),
    noodle: shop('面馆', 570, 130, 80, 340,
      job('noodle', '煮汤面', 'pot 下面条', 'sticks 捞面条'),
      job('beef', '牛肉面', 'beef 切牛肉', 'broth 浇浓汤', 'sticks 挑面条'),
      job('wonton', '包馄饨', 'fill 放肉馅', 'wrap 捏面皮', 'pot 下锅煮')),
    camera: shop('照相馆', 670, 145, 90, 380,
      job('camera', '修相机', 'lens 装镜头', 'focus 调焦距'),
      job('photo', '拍照片', 'shoot 按快门', 'print 印照片'),
      job('film', '洗胶卷', 'load 装胶卷', 'develop 冲胶片')),
    robot: shop('玩具铺', 780, 160, 100, 420,
      job('robot', '修机器人', 'gear 装齿轮', 'wind 上发条'),
      job('toyCar', '装赛车', 'wheel 装车轮', 'test 试跑'),
      job('toyPlane', '装飞机', 'wing 装机翼', 'propeller 转螺旋桨')),
    shop: shop('桥头分店', 900, 175, 110, 460,
      job('watch', '修手表', 'wipe 擦表盘', 'wind 上发条'),
      job('grocery', '配杂货', 'tea 放茶叶', 'cake 放月饼', 'pack 打包'),
      job('lamp', '修油灯', 'oil 加灯油', 'light 点灯'))
  };
  const businessSites = Object.keys(shops);
  const resources = { bun: 'milk', flower: 'fruit', noodle: 'wheat' };
  const fields = ['wheat', 'milk', 'fruit'];
  const commissions = { tea: 30, camera: 40, robot: 50, shop: 60, wheat: 35, milk: 40, fruit: 45 };
  const catalog = { ...empire.catalog, lift: { name: '桥头备货' } };
  const actions = new Map();
  for (const site of businessSites) {
    const { name, jobs } = shops[site];
    for (const [type, label] of [['buy', '买下'], ['up', '升级'], ['hire', '雇员·'], ['auto', '代工·']]) {
      const id = type + cap(site);
      catalog[id] = { name: label + name };
      if (type !== 'auto') actions.set(id, { type, site });
    }
    for (const work of jobs) {
      catalog[work.id] = { name: work.name };
      actions.set(work.assign, { type: 'assign', site, job: work.id });
    }
  }

  const empty = value => businessSites.reduce((values, id) => { values[id] = value; return values; }, {});
  const fresh = (seed = 0) => ({ ...empire.fresh(seed), business: {
    site: null, job: null, picked: [], owned: [], levels: empty(0), staff: empty(null), last: empty(null), learned: []
  } });
  const change = (s, stage, patch) => ({ ...s, stage, business: { ...s.business, ...patch } });
  const ready = s => s.opened.length === 3;
  const canBrowse = (s, id) => ready(s) && s.stage === 'map' && businessSites.includes(id);
  function canWork(s, id) {
    if (!ready(s) || !businessSites.includes(id)) return false;
    if (s.business.levels[id] || empire.street.includes(id)) return true;
    if (s.continuous) return false; // Other workshops open through purchase, independent of the calendar.
    if (id === 'shop') return s.day >= 15;
    if (!fields.includes(id)) return false;
    const unlock = 29 + fields.indexOf(id);
    return s.empire.day > unlock || (s.empire.day === unlock && s.empire.done);
  }
  function offers(s, id, level) {
    const e = s.empire, b = s.business, a = shops[id];
    const grade = Math.max(0, level - 1);
    const east = !!resources[id];
    const stocked = east && e.stock[resources[id]];
    const sign = id === 'shop' && s.day >= 15 ? s.bridge.sign : null;
    const earn = (level ? a.base : commissions[id] || a.base) + grade * 10 + (stocked ? 25 : 0) +
      (e.tools.includes(id) ? 15 : 0) + (east && e.route === 'fair' ? 20 : 0) +
      (id === 'shop' && s.wharf?.ending ? empire.ferry(s).bonus : 0);
    const auto = a.wage + grade * 5 + (e.deals.includes(id) ? 20 : 0) + (e.route === 'supply' ? 10 : 0);
    return a.jobs.map((work, index) => {
      const match = sign && (sign === 'grocery') === (work.art === 'grocery');
      const bonus = Math.round(index * 10 / (a.jobs.length - 1));
      return { ...work, site: id, learned: b.learned.includes(work.id),
        earn: earn + bonus + (match ? 20 : 0), auto: s.continuous ? 0 : auto + Math.round(bonus / 2) };
    });
  }
  function business(s, id) {
    if (!businessSites.includes(id)) return null;
    const b = s.business, a = shops[id], level = b.levels[id], owned = level > 0;
    const jobs = offers(s, id, level), staff = b.staff[id];
    const assigned = jobs.find(work => work.id === staff);
    const recent = jobs.find(work => work.id === b.last[id]);
    const manage = ready(s) && (s.stage === 'map' || (s.stage === 'crafts' && b.site === id));
    const cost = !owned ? a.price : level === 3 ? 0 : Math.ceil((a.price * level) / 20) * 10;
    const afford = manage && s.cash >= cost + 20;
    const action = level === 3 ? null : (owned ? 'up' : 'buy') + cap(id);
    const next = offers(s, id, Math.min(3, level + 1));
    const min = rows => Math.min(...rows.map(x => x.earn));
    return {
      id, name: a.name, level, owned, open: canWork(s, id), price: a.price, action, cost, reserve: 20,
      canBuy: !owned && afford, canUpgrade: owned && level < 3 && afford,
      jobs, staff, staffName: assigned?.name || '', auto: assigned?.auto || 0,
      hire: 'hire' + cap(id), hireCost: a.hireCost, hireName: recent?.name || '', hireAuto: recent?.auto || 0,
      canHire: manage && owned && !staff && !!recent && s.cash >= a.hireCost + 20,
      resource: resources[id] || null, earn: min(jobs), maxEarn: Math.max(...jobs.map(x => x.earn)),
      nextJobs: next, nextEarn: min(next), nextAuto: next.find(x => x.id === staff)?.auto || 0
    };
  }
  function craft(s) {
    const b = s.business;
    if (!b.job) return null;
    const work = business(s, b.site).jobs.find(x => x.id === b.job);
    const picked = b.picked;
    return { ...work, picked, choices: work.items.slice(picked.length, picked.length + 1) };
  }
  function record(s, id, site, got, paid, more = {}) {
    const row = { id, site, day: s.day, got, paid, profit: got - paid, ...more };
    return { ...s, cash: s.cash + row.profit, log: s.log.concat(row) };
  }
  function manage(s, id) {
    const { type, site, job } = actions.get(id), b = s.business, shop = business(s, site);
    if (s.stage !== 'map' && !(s.stage === 'crafts' && b.site === site)) return s;
    if (type === 'assign') {
      if (!shop.staff || shop.staff === job || !b.learned.includes(job)) return s;
      return change(s, s.stage, { staff: { ...b.staff, [site]: job } });
    }
    if (type === 'hire') {
      if (!shop.canHire) return s;
      const work = b.last[site];
      return change(record(s, id, site, 0, shop.hireCost, { job: work }), s.stage,
        { staff: { ...b.staff, [site]: work } });
    }
    if (id !== shop.action || !(shop.canBuy || shop.canUpgrade)) return s;
    const level = shop.level + 1;
    const next = change(record(s, id, site, 0, shop.cost, { level }), s.stage,
      { levels: { ...b.levels, [site]: level }, owned: shop.owned ? b.owned : b.owned.concat(site) });
    if (!resources[site]) return next;
    return { ...next, empire: { ...s.empire, levels: { ...s.empire.levels, [site]: level } } };
  }
  const clear = { site: null, job: null, picked: [] };
  function interact(s, id) {
    const b = s.business, site = b.site;
    if (s.stage === 'crafts') {
      if (id === 'back') return change(s, 'map', clear);
      if (!canWork(s, site)) return s;
      const work = shops[site].jobs.find(x => x.id === id);
      return work ? change(s, 'making', { job: id, picked: [] }) : s;
    }
    const work = craft(s);
    if (s.stage === 'making') {
      if (id === 'back') return change(s, 'crafts', { job: null, picked: [] });
      if (work.choices[0].id !== id) return s;
      const picked = b.picked.concat(id);
      return change(s, picked.length === work.items.length ? 'customer' : 'making', { picked });
    }
    if (id !== 'deliver') return s;
    const stock = { ...s.empire.stock }, resource = resources[site];
    const used = resource && stock[resource] ? resource : null;
    if (used) stock[used] = 0;
    if (fields.includes(site)) stock[site] = 1;
    const next = change(record(s, work.id, site, work.earn, 0, { resource: used }), 'map',
      { ...clear, learned: work.learned ? b.learned : b.learned.concat(work.id), last: { ...b.last, [site]: work.id } });
    return { ...next, done: s.done || s.empire.day === 36, empire: { ...s.empire, stock } };
  }
  const staffed = s => businessSites.filter(site => s.business.staff[site]);
  const eastIncome = s => staffed(s).reduce((total, id) => total + business(s, id).auto, 0);
  const canNext = s => !s.continuous && empire.canNext(s);
  const canDelegate = s => !s.continuous && s.empire.day === 36 && !s.done && s.stage === 'map' && eastIncome(s) > 0;
  function advance(s) {
    if (!canNext(s)) return s;
    // Let the previous campaign close its day, with its free shops and automatic hires disabled.
    const levels = { bun: 0, flower: 0, noodle: 0 };
    let next = empire.step({ ...s, empire: { ...s.empire, levels } }, 'next');
    next = { ...next, empire: { ...next.empire, levels: s.empire.levels } };
    for (const site of staffed(s)) {
      const { staff, auto } = business(next, site);
      next = record(next, 'auto' + cap(site), site, auto, 0, { auto: true, job: staff });
    }
    return next;
  }
  function step(s, id) {
    if (typeof id !== 'string') return s;
    if (id === 'next') return advance(s);
    if (id === 'delegate') return canDelegate(s) ? advance({ ...s, done: true }) : s;
    if (actions.has(id)) return manage(s, id);
    if (['crafts', 'making', 'customer'].includes(s.stage)) return interact(s, id);
    if (canBrowse(s, id)) return change(s, 'crafts', { ...clear, site: id });
    const next = empire.step(s, id);
    if (next !== s && s.stage === 'eastStory' && s.empire.day === 35 && next.empire.ending) {
      return { ...next, empire: { ...next.empire, finalIncome: eastIncome(next),
        finalStaff: staffed(next).length, finalOwned: next.business.owned.length } };
    }
    return next;
  }
  function replay(data) {
    if (data?.v !== 76 || !Number.isInteger(data.seed) || !Array.isArray(data.events) ||
        (data.muted !== undefined && typeof data.muted !== 'boolean')) throw Error('Invalid business save');
    let s = fresh(data.seed);
    for (let i = 0; i < data.events.length; i++) {
      const next = step(s, data.events[i]);
      if (s === next) throw Error('Out-of-order business action at ' + i);
      s = next;
    }
    return s;
  }
  const canVisit = (s, id) => ready(s) ? s.stage === 'map' && empire.street.includes(id) && canWork(s, id) : empire.canVisit(s, id);
  const canEast = (s, id) => s.stage === 'map' && canWork(s, id);
  const eastShop = (s, id) => resources[id] ? business(s, id) : null;
  return { ...empire, catalog, fresh, step, replay, canVisit, canEast, eastShop, eastIncome, canNext, canDelegate,
    businessSites, business, craft, canBrowse, canWork };
})(typeof module !== 'undefined' ? require('./empire') : RiverEmpire);
if (typeof module !== 'undefined') module.exports = RiverBusiness;
