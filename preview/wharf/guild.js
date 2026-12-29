'use strict';

const RiverGuild = ((base) => {
  const minute = 60000;
  const reserve = 20;
  const people = [
    { name: '周师傅', skill: 0, match: ['bun', 'tea', 'noodle'], need: '自营交一单' },
    { name: '小满', skill: 2, match: ['wheat', 'flower', 'milk', 'fruit'], need: '自营交两种活' },
    { name: '阿远', skill: 1, match: ['camera', 'robot', 'shop'], need: '第7天结识' },
    { name: '柳掌柜', skill: 2, match: ['tea', 'fruit', 'flower'], after: 1, fee: 90 },
    { name: '鲁师傅', skill: 0, match: ['bun', 'robot', 'camera', 'noodle'], after: 3, fee: 260 },
    { name: '沈船娘', skill: 1, match: ['wheat', 'milk', 'shop'], after: 5, fee: 520 }
  ];
  // Each lot pairs a customer's preference with the rival's bid above par.
  const contests = [
    ['早市开张', '柳叶号', '早点摊', 1, 60, 100, 8, 20, [[0, 10], [1, 9], [2, 12]]],
    ['茶楼送席', '鲁家行', '凉茶摊', 1, 90, 160, 12, 25, [[1, 16], [1, 10], [2, 10]]],
    ['渡口赶集', '青帆号', '麦饼摊', 2, 140, 240, 18, 31, [[0, 14], [2, 11], [0, 9]]],
    ['花朝游园', '春枝社', '花篮摊', 2, 210, 360, 25, 36, [[2, 19], [0, 6], [0, 10]]],
    ['牧场订货', '铜铃行', '鲜奶摊', 3, 300, 510, 33, 43, [[2, 14], [0, 11], [2, 12]]],
    ['鲜果下河', '轻舟号', '果饮摊', 4, 440, 750, 45, 52, [[1, 12], [2, 15], [2, 11]]],
    ['夜市摆宴', '晚照社', '汤面摊', 5, 650, 1080, 60, 64, [[1, 17], [0, 12], [2, 13]]],
    ['百铺联采', '金桥行', '杂货摊', 7, 1000, 1600, 85, 75, [[0, 14], [1, 19], [1, 15]]]
  ].map(([name, firm, permit, stores, reward, price, income, par, lots], i) =>
    ({ name, firm, permit, stores, reward, price, income, par, lots, rival: 3 + i % 3 }));
  const leagueTitles = ['新秀', '街坊好手', '集市红人', '河街名商', '两岸魁首'];
  const emptyLeague = { won: 0, stalls: [], hired: [], bout: null };
  const passive = g => g.league ? g.league.stalls.reduce((sum, i) => sum + contests[i].income, 0) : 0;
  const routes = [
    ['晨雾埠', 35, 22, 10, 0, 1, 25],
    ['荷香集', 135, 48, 10, 1, 1, 50],
    ['风铃渡', 320, 100, 10, 2, 2, 80],
    ['灯笼湾', 660, 180, 10, 0, 2, 120],
    ['橘子洲', 1180, 320, 10, 1, 3, 180],
    ['白帆港', 2100, 540, 10, 2, 4, 250],
    ['云梯镇', 3600, 950, 15, 1, 5, 360],
    ['百舸城', 6400, 1750, 15, 0, 7, 500]
  ].map(([name, fee, need, bonus, match, stores, shipBonus]) =>
    Object.freeze({ name, fee, need, bonus, match, stores, shipBonus }));
  Object.freeze(routes);
  const bonuses = [0];
  for (const r of routes) bonuses.push(bonuses[bonuses.length - 1] + r.bonus);
  const catalog = { ...base.catalog, collect: { name: '收取店款' },
    watchInspect: { name: '手表试走' }, watchKeep: { name: '原样交表' }, watchOpen: { name: '开盖检修' },
    freightBuy: { name: '外销备料' }, freightSell: { name: '外销发船' },
    fleetBuy: { name: '商队出航' }, fleetSell: { name: '商队收款' } };
  people.forEach(({ name }, i) => {
    catalog['train' + i] = { name: '培养' + name };
    catalog['route' + i] = { name: name + '跑商' };
    if (i >= 3) catalog['leagueHire' + i] = { name: '招募' + name };
  });
  contests.forEach(({ firm, permit }, i) => {
    catalog['leagueWin' + i] = { name: '胜' + firm };
    catalog['leagueBuy' + i] = { name: '收购' + permit };
  });
  const initial = base.fresh();
  const equipment = {
    bun: ['叠笼蒸炉', '早餐推车'], tea: ['铜壶茶炉', '评书台'], wheat: ['水轮石磨', '面包柜'],
    flower: ['插花台', '花架'], milk: ['打奶桶', '冰奶柜'], fruit: ['榨汁机', '果品车'],
    noodle: ['压面机', '招牌面摊'], camera: ['放大机', '样片墙'], robot: ['齿轮台', '旋转木马'],
    shop: ['修表台', '老唱机']
  };
  const equipId = (site, side, level) => 'equip:' + site + ':' + side + ':' + level;
  const specs = {};
  for (const [n, site] of base.businessSites.entries()) {
    const { name, jobs } = base.business(initial, site);
    catalog['helper:' + site] = { name: name + '帮工' };
    specs[site] = { costs: [45 + 20 * n, 55 + 25 * n], hand: 8 + 2 * n, extra: 6 + n, rate: 9 + 2 * n };
    for (const [side, label] of equipment[site].entries()) {
      for (let level = 1; level <= 3; level++) {
        catalog[equipId(site, side, level)] = { name: level === 1 ? '安装' + label : label + '升至' + level + '级' };
      }
    }
    for (const work of jobs) catalog['feature:' + site + ':' + work.id] = { name: '主打' + work.name };
  }

  const start = (s, last = 0) => ({ ...s, guild: {
    last, units: 0, helpers: {}, levels: [1, 1, 1], posts: ['', '', ''], completed: 0, orders: []
  } });
  const fresh = (seed = 0) => start(base.fresh(seed));
  const validTime = n => Number.isSafeInteger(n) && n >= 0;
  const cfg = base.d10Config;
  function freshD(seed = 0) {
    const s = fresh(seed);
    const d10 = { deliveries: 0, priorCoins: 0, staffPaid: false, watchCount: 0, watchAt: null, suppliedAt: {} };
    return { ...s, continuous: true, guild: { ...s.guild, d10 } };
  }
  const active = (s, id) => s.business.owned.includes(id) &&
    (!!s.business.staff[id] || s.milestones.ownSites.includes(id));
  const unlocked = (s, i) => i >= 3 ? !!s.guild.league?.hired.includes(i) :
    i === 2 ? (s.continuous ? s.milestones.ownSites.length >= cfg.managerStores : s.day >= 7) : s.milestones.ownJobs.length > i;
  const canPay = (s, cost) => s.stage === 'map' && cost > 0 && s.cash >= cost + reserve;

  const gifts = {
    camera: { name: '招牌照', hand: 8, rate: 0 },
    robot: { name: '迎宾玩偶', hand: 0, rate: 5 }
  };
  const giftTerms = source => Object.prototype.hasOwnProperty.call(gifts, source) ? { ...gifts[source] } : null;
  function gift(s) {
    // Opening receipts have no day field. After the radio, only the next two
    // sales can use the shared spare part. Later repairs never replace them.
    const source = s.log.slice(1, 3).find(row =>
      (row.id === 'camera' || row.id === 'robot') && row.fixed === true)?.id || '';
    const active = !!source && s.guild.gift === source;
    const canHang = !!source && !active && s.stage === 'map' && s.milestones.breakfast;
    return { source, active, canHang, ...(gifts[source] || { name: '', hand: 0, rate: 0 }) };
  }
  const giftHand = (s, site) => site === 'bun' && s.guild.gift === 'camera' ? gifts.camera.hand : 0;

  // A pending consignment keeps one number and the same clue, however many orders are made.
  const remainingJobs = (d, used, cost) => used == null ? 0 : Math.max(0, used + cost - d.deliveries);
  function watchRoll(s, number) {
    const n = Math.floor(s.seed / 12);
    const key = (n >>> 3) + (s.seed % 12) * number + (number - 1) * 7;
    return (n ^ (Math.imul(key, 2654435761) >>> 29)) & 7;
  }
  function watchDeal(s) {
    const w = s.guild.watch, d = s.guild.d10;
    const remaining = s.continuous ? remainingJobs(d, d.watchAt, cfg.watchInterval) : 0;
    const number = s.continuous ? d.watchCount + (remaining ? 0 : 1) : s.day;
    const inspected = !!w && (s.continuous ? w.number : w.day) === number;
    const result = inspected && w.index != null ? s.log[w.index] : null;
    const ready = s.continuous ? remaining === 0 : Number.isInteger(s.day) && s.day >= 1 && s.day <= 7;
    const available = s.stage === 'map' && s.milestones.breakfast && ready && !result;
    return { available, inspected, settled: !!result, result, paid: 12, certain: 18, low: 6, high: 60,
      ...(s.continuous ? { number, remaining } : {}),
      hint: !inspected ? '' : watchRoll(s, number) < 4 ? '走时平稳' : '走时断续' };
  }

  // Apply both percentages before rounding. The displayed shop rates always add up.
  function local(s, id, g, attraction = g.gear?.[id]?.levels[1] || 0) {
    if (!active(s, id)) return 0;
    const n = base.businessSites.indexOf(id), i = g.posts.indexOf(id);
    const raw = 12 + n * 3 + (s.business.levels[id] - 1) * 6 +
      (s.business.staff[id] ? 18 + n * 2 : 0) + (g.helpers[id] || 0) * (12 + n * 2) + attraction * specs[id].rate +
      (id === 'bun' && g.gift === 'robot' ? gifts.robot.rate : 0);
    const boost = i < 0 ? 0 : 25 + (g.levels[i] - 1) * 20 + (people[i].match.includes(id) ? 25 : 0);
    return Math.floor(raw * (100 + boost) * (100 + bonuses[g.completed]) / 10000);
  }
  const total = (s, g = s.guild) => s.business.owned.reduce((sum, id) => sum + local(s, id, g), passive(g));

  // A unit is 1/60000 of a coin. Zero timestamps are untimed history. Settle at
  // the old rate before each accepted action, even when the action changes rank.
  function bank(s, at, rate = total(s)) {
    const g = s.guild, minutes = base.rank(s).level + (s.continuous ? cfg.capacityExtra : 2);
    const last = Math.max(g.last, at);
    const elapsed = s.continuous || g.last ? Math.min(last - g.last, minutes * minute) : 0;
    const limit = minutes * rate;
    // Reassigning a manager may shrink the till. Keep everything already earned.
    const units = Math.max(g.units, Math.min(limit * minute, g.units + elapsed * rate));
    const amount = Math.floor(units / minute), cap = s.continuous ? limit : Math.max(amount, limit);
    const fill = cap && amount >= cap ? 1 : units % minute / minute;
    return { last, units, minutes, amount, cap, fill };
  }
  const place = (g, i, site) => ({ ...g, posts: g.posts.map((id, j) => j === i ? site : id === site ? '' : id) });
  const train = (g, i) => ({ ...g, levels: g.levels.map((n, j) => j === i ? n + 1 : n) });
  const hire = (g, id) => ({ ...g, helpers: { ...g.helpers, [id]: (g.helpers[id] || 0) + 1 } });
  function preview(s, i, site) {
    const valid = Number.isInteger(i) && i >= 0 && i < people.length && unlocked(s, i) &&
      (site === '' || active(s, site));
    const g = valid ? place(s.guild, i, site) : s.guild;
    const rate = total(s, g);
    return { rate, gain: rate - total(s), local: local(s, site, g) };
  }
  function team(s, size) {
    const g = s.guild;
    return people.slice(0, size).map(({ name, match, need, skill, after }, i) => {
      const level = g.levels[i] || 1, site = g.posts[i] || '', open = unlocked(s, i);
      const cost = [0, 100, 300, 0][level];
      if (i === 2 && s.continuous) need = '自营开张 ' + cfg.managerStores + ' 家店';
      if (after) need = g.league?.won >= after ? '去商会招募' : '商会胜' + after + '场';
      return { name, skill, level, site, cost, gain: cost && site ? local(s, site, train(g, i)) - local(s, site, g) : 0,
        canTrain: open && canPay(s, cost), match: match.slice(), unlocked: open, need: open ? '' : need };
    });
  }
  function guild(s, at = 0) {
    const g = s.guild, completed = g.completed, route = routes[completed], rate = total(s);
    const { minutes, amount, cap, fill } = bank(s, validTime(at) ? at : 0, rate);
    const sites = s.business.owned.map(id => {
      const helpers = g.helpers[id] || 0, income = local(s, id, g);
      const cost = helpers < 2 ? (120 + 40 * base.businessSites.indexOf(id)) * (helpers + 1) : 0;
      return { id, active: active(s, id), rate: income, helpers, cost, manager: g.posts.indexOf(id),
        gain: cost ? local(s, id, hire(g, id)) - income : 0,
        canHelp: !!s.business.staff[id] && canPay(s, cost) };
    });
    const roster = team(s, g.levels.length);
    const count = s.continuous ? s.milestones.ownSites.length : sites.filter(x => x.active).length;
    const gain = route ? total(s, { ...g, completed: completed + 1 }) - rate : 0;
    const offers = roster.map(p => {
      const expert = route && p.skill === people[route.match].skill;
      const extra = route && p.site ? Math.ceil(rate * (5 * p.level + (expert ? 20 : 0)) / 100) : 0;
      const power = p.site && route ? rate + extra : 0;
      let reason = '';
      if (!route) reason = '全线开通';
      else if (!p.unlocked) reason = p.need;
      else if (!p.site) reason = '先派驻店铺';
      else if (count < route.stores) reason = '还需' + (route.stores - count) + '店';
      else if (power < route.need) reason = '能力差' + (route.need - power);
      else if (s.cash < route.fee + reserve) reason = '还差' + (route.fee + reserve - s.cash) + '币';
      else if (s.stage !== 'map') reason = '请先回街上';
      return { power, extra, ready: !reason, gain, reason };
    });
    return { rate, amount, cap, fill, minutes, sites, people: roster, routes, completed, offers, bonus: bonuses[completed],
      order: g.orders[0] || null, pending: g.orders.length };
  }

  // Choose once at signing. Prefer fresh recipes and a second shop, rotating
  // equally suitable candidates by the last order placed, even after delivery.
  function request(s, leader, route) {
    let jobs = [];
    for (const site of s.business.owned) {
      if (active(s, site)) jobs.push(...base.business(s, site).jobs);
    }
    function prefer(predicate) {
      const subset = jobs.filter(predicate);
      if (subset.length) jobs = subset;
    }
    prefer(x => !s.guild.orders.some(o => o.job === x.id));
    prefer(x => !x.learned);
    prefer(x => x.site !== leader);
    const previous = s.log.filter(row => row.shipOrder).reverse();
    for (const row of previous) prefer(x => x.site !== row.shipOrder.site);
    for (const row of previous) prefer(x => x.id !== row.shipOrder.job);
    const { site, id, name } = jobs[0];
    return Object.freeze({ site, job: id, name, bonus: route.shipBonus, port: route.name });
  }
  function shipment(s, site, job) {
    const order = s.guild.orders[0];
    return order && order.site === site && order.job === job && s.business.owned.includes(site) ? order : null;
  }
  const canManage = (s, site) => s.stage === 'map' || (s.stage === 'crafts' && s.business.site === site);
  function fitout(s, site) {
    const shop = base.business(s, site);
    if (!shop) return null;
    const spec = specs[site], gear = s.guild.gear?.[site], levels = gear?.levels || [0, 0];
    const open = active(s, site), slots = Math.min(2, shop.level), used = levels.filter(Boolean).length;
    const choices = shop.jobs.map(({ id, name, learned }) => ({ id, name, learned }));
    const featured = gear?.featured || choices.find(job => job.learned)?.id || choices[0].id;
    const rate = local(s, site, s.guild);
    const items = equipment[site].map((name, side) => {
      const level = levels[side], full = level === 3, target = full ? level : level + 1;
      const cost = full ? 0 : spec.costs[side] * target;
      const action = full ? null : equipId(site, side, target);
      let reason = '';
      if (full) reason = '已满级';
      else if (!shop.owned) reason = '先接手店铺';
      else if (!open) reason = '先自营交一单';
      else if (!canManage(s, site)) reason = '请先回店';
      else if (!level && used >= slots) reason = '先扩到2楼';
      else if (target > shop.level) reason = '先扩到' + target + '楼';
      else if (s.cash < cost + reserve) reason = '还差' + (cost + reserve - s.cash) + '币';
      const handLevel = side === 0 ? target : levels[0];
      return { name, level, cost, action, canPay: !reason, reason,
        hand: spec.hand * handLevel, extra: spec.extra * handLevel,
        rate: side === 1 ? local(s, site, s.guild, target) : rate };
    });
    return { site, active: open, slots, used, featured, choices, rate, items,
      hand: spec.hand * levels[0], extra: spec.extra * levels[0] };
  }
  function fit(s, id, at) {
    const [type, site, key] = id.split(':');
    const view = fitout(s, site);
    if (!view?.active || !canManage(s, site)) return s;
    const levels = view.items.map(item => item.level);
    let featured = view.featured, cost = 0;
    if (type === 'feature') {
      if (!levels[0] || key === featured || !view.choices.some(x => x.id === key && x.learned)) return s;
      featured = key;
    } else {
      const item = view.items[key];
      if (!item?.canPay || item.action !== id) return s;
      cost = item.cost;
      levels[key]++;
    }
    // Old saves keep their exact shape until the first installation.
    const { last, units } = bank(s, at);
    const gear = { ...s.guild.gear, [site]: { levels, featured } };
    const guild = { ...s.guild, last, units, gear };
    return cost ? record(s, guild, id, 0, cost, { site, level: levels[key] }) : { ...s, guild };
  }
  function handBonus(s, site, job) {
    const gear = s.guild.gear?.[site], level = gear?.levels[0];
    if (!level || !active(s, site)) return { gearBonus: 0, featureBonus: 0 };
    return { gearBonus: specs[site].hand * level, featureBonus: job === gear.featured ? specs[site].extra * level : 0 };
  }
  function handQuote(s, work) {
    if (!work) return work;
    const { gearBonus, featureBonus } = handBonus(s, work.site, work.id);
    const bonus = gearBonus + featureBonus + giftHand(s, work.site);
    return bonus ? { ...work, earn: work.earn + bonus } : work;
  }
  function quote(s, work) {
    const order = work && shipment(s, work.site, work.id);
    return order ? { ...work, earn: work.earn + order.bonus } : work;
  }
  function handShop(s, shop) {
    if (!shop || (!s.guild.gear?.[shop.id]?.levels[0] && !giftHand(s, shop.id))) return shop;
    const jobs = shop.jobs.map(work => handQuote(s, work));
    const nextJobs = shop.nextJobs.map(work => handQuote(s, work));
    const prices = jobs.map(work => work.earn);
    return { ...shop, jobs, nextJobs, earn: Math.min(...prices), maxEarn: Math.max(...prices),
      nextEarn: Math.min(...nextJobs.map(work => work.earn)) };
  }
  function business(s, id) {
    const shop = handShop(s, base.business(s, id));
    // Ship orders are one-off menu bonuses, not permanent renovation income.
    if (!shop || s.guild.orders[0]?.site !== id) return shop;
    return { ...shop, jobs: shop.jobs.map(work => quote(s, work)) };
  }
  const eastShop = (s, id) => handShop(s, base.eastShop(s, id));
  const craft = s => quote(s, handQuote(s, base.craft(s)));
  function fulfill(s, next, g) {
    const { site, job } = s.business, order = shipment(s, site, job);
    const { gearBonus, featureBonus } = handBonus(s, site, job);
    const giftBonus = giftHand(s, site);
    const bonus = gearBonus + featureBonus + giftBonus + (order?.bonus || 0);
    if (!bonus) return { ...next, guild: g };
    const row = next.log[next.log.length - 1];
    const paid = { ...row, got: row.got + bonus, profit: row.profit + bonus };
    if (gearBonus) Object.assign(paid, { gearBonus, featureBonus });
    if (giftBonus) paid.giftBonus = giftBonus;
    if (order) Object.assign(paid, { shipBonus: order.bonus, shipName: order.port });
    return { ...next, cash: next.cash + bonus, log: next.log.slice(0, -1).concat(paid),
      guild: order ? { ...g, orders: g.orders.slice(1) } : g };
  }

  function record(s, g, id, got, paid, more) {
    const row = { id, day: s.day, got, paid, profit: got - paid, ...more };
    return { ...s, guild: g, cash: s.cash + row.profit, log: s.log.concat(row) };
  }

  // Freight is separate from route orders and ordinary deliveries. Only an
  // accepted booking reserves supplies. Trial staff replenish by completed own orders.
  const supplies = {
    wheat: { name: '面粉', price: 18, job: 'makeWheat' },
    milk: { name: '牛奶', price: 22, job: 'makeMilk' },
    fruit: { name: '鲜果', price: 26, job: 'makeFruit' }
  };
  const cargo = [
    { site: 'bun', job: 'makeBun', name: '奶香包', basePrice: 83, needs: ['wheat', 'milk'] },
    { site: 'tea', job: 'makeTea', name: '鲜果奶茶', basePrice: 113, needs: ['fruit', 'milk'] },
    { site: 'noodle', job: 'makeNoodle', name: '鲜面礼盒', basePrice: 154, needs: ['wheat'] }
  ];
  const emptyFreight = { count: 0, earned: 0, pending: null, supplied: {} };
  function freight(s) {
    const { count, earned, pending, supplied } = s.guild.freight || emptyFreight;
    const port = routes[s.guild.completed - 1]?.name || '邻镇渡口', routeBonus = s.guild.completed * 8;
    function material(id) {
      const { name, price, job } = supplies[id];
      const d = s.guild.d10;
      const staffRemaining = s.continuous ? remainingJobs(d, d.suppliedAt[id], cfg.supplyInterval) : 0;
      const direct = s.business.owned.includes(id) && s.business.staff[id] === job &&
        (s.continuous ? !staffRemaining : supplied[id] !== s.day);
      const source = s.empire.stock[id] ? 'stock' : direct ? 'staff' : 'market';
      return Object.freeze({ id, name, price, source, ...(s.continuous ? { staffRemaining } : {}), cost: source === 'market' ? price : 0 });
    }
    const orders = cargo.map(({ site, job, name, basePrice, needs }, i) => {
      const open = active(s, site), hot = i === count % cargo.length;
      const parts = Object.freeze(needs.map(material));
      const cost = parts.reduce((sum, part) => sum + part.cost, 0);
      const levelBonus = Math.max(0, s.business.levels[site] - 1) * 10;
      const hand = handBonus(s, site, job);
      const gearBonus = hand.gearBonus + hand.featureBonus, hotBonus = hot ? 12 : 0;
      const price = basePrice + levelBonus + gearBonus + routeBonus + hotBonus;
      let reason = '';
      if (pending) reason = '先发在途单';
      else if (!s.business.owned.includes(site)) reason = '先接手店铺';
      else if (!open) reason = '先自营交一单';
      else if (s.stage !== 'map') reason = '先回街上';
      else if (s.cash < cost + reserve) reason = '还差' + (cost + reserve - s.cash) + '币';
      return { site, job, name, port, active: open, hot, parts, price, cost, profit: price - cost,
        action: 'freight:order:' + site + ':' + count, canPay: !reason, reason,
        levelBonus, routeBonus, gearBonus, hotBonus };
    });
    return { count, earned, orders, pending };
  }

  // V8.2 keeps its manual totals and quotes. The exchange adds only paid-out
  // fleet cargo, so neither a booking nor an unclaimed arrival moves the market.
  const emptyFleet = Object.freeze({ count: 0, earned: 0, trip: null });
  const grades = [
    { title: '河街小号', goal: 1 }, { title: '渡口商号', goal: 4 },
    { title: '两岸商行', goal: 10 }, { title: '百舸商盟', goal: 0 }
  ];
  const markets = [
    { name: '河街早市', site: 'bun', bonus: 110 }, { name: '消暑茶会', site: 'tea', bonus: 100 },
    { name: '河畔夜市', site: 'noodle', bonus: 55 }, { name: '开市尝鲜', site: 'bun', bonus: 12 }
  ].map(Object.freeze);
  const marketAt = count => markets[count ? count % 3 : 3];
  function exchange(s, at = 0) {
    const manual = freight(s), fleet = s.guild.fleet || emptyFleet;
    const count = manual.count + fleet.count, earned = manual.earned + fleet.earned;
    const market = marketAt(count), nextMarket = marketAt(count + 1);
    const index = grades.findIndex(g => !g.goal || count < g.goal);
    const { title, goal } = grades[index], nextTitle = grades[index + 1]?.title || '';
    const grade = index + 1, gradeBonus = index * 4, capacity = Math.max(1, index);
    const orders = manual.orders.map(o => {
      const hot = o.site === market.site, hotBonus = hot ? market.bonus : 0;
      const price = o.price - o.hotBonus + hotBonus + gradeBonus;
      return { ...o, hot, hotBonus, gradeBonus, price, profit: price - o.cost,
        serial: count, action: 'exchange:order:' + o.site + ':' + count };
    });
    const plans = orders.map(o => {
      const { site, job, name, port } = o, boxes = capacity, fee = boxes * 15;
      // Contracts use market prices only. A worker's daily supply and workshop
      // bonuses remain available exclusively to the player's own orders.
      const cost = boxes * o.parts.reduce((sum, part) => sum + part.price, 0) + fee;
      const price = boxes * (o.price - o.gearBonus);
      let reason = '';
      if (!manual.count) reason = '先亲手发一船';
      else if (fleet.trip) reason = '商队已出航';
      else if (!s.business.owned.includes(site)) reason = '先接手店铺';
      else if (!o.active) reason = '先自营交一单';
      else if (s.stage !== 'map') reason = '先回街上';
      else if (s.cash < cost + reserve) reason = '还差' + (cost + reserve - s.cash) + '币';
      return { site, job, name, port, boxes, cost, price, profit: price - cost, canPay: !reason, reason,
        action: 'fleet:go:' + site + ':' + count, duration: boxes * minute, fee };
    });
    let trip = null;
    if (fleet.trip) {
      const now = Math.max(s.guild.last, validTime(at) ? at : 0);
      const left = Math.max(0, fleet.trip.duration - (now - fleet.trip.started));
      trip = { ...fleet.trip, left, ready: left === 0 };
    }
    return { orders, pending: manual.pending, count, earned, market, nextMarket,
      title, grade, nextTitle, goal, capacity, plans, trip };
  }
  function voyage(s, id, at) {
    if (s.stage !== 'map') return s;
    const fleet = s.guild.fleet || emptyFleet;
    const { trip, plans, count } = exchange(s, at);
    const plan = trip || plans.find(p => p.canPay && p.action === id);
    if (!plan || plan.action !== id || (trip && !trip.ready)) return s;
    const { last, units } = bank(s, at);
    const update = patch => ({ ...s.guild, last, units, fleet: { ...fleet, ...patch } });
    const { site, job, name, port, boxes, price, cost, fee, profit } = plan;
    const row = { site, job, name, port, boxes, price, cost, fee, orderProfit: profit };
    if (!trip) {
      const signed = Object.freeze({ ...plan, started: last, action: 'fleet:claim:' + count });
      return record(s, update({ trip: signed }), 'fleetBuy', 0, cost, row);
    }
    const g = update({ trip: null, count: fleet.count + boxes, earned: fleet.earned + profit });
    return record(s, g, 'fleetSell', price, 0, row);
  }
  function ship(s, id, at) {
    if (s.stage !== 'map') return s;
    const f = s.guild.freight || emptyFreight;
    const modern = id.startsWith('exchange:');
    // A legacy order already paid for may finish after a fleet dispatch.
    // Once a V8.3 action is accepted, never start a new order at V8.2 prices.
    if (!modern && s.guild.fleet && !f.pending) return s;
    const order = f.pending || (modern ? exchange(s, at) : freight(s)).orders.find(x => x.canPay && x.action === id);
    if (!order || order.action !== id) return s;
    const { last, units } = bank(s, at);
    const g0 = modern && !s.guild.fleet ? { ...s.guild, fleet: emptyFleet } : s.guild;
    const update = patch => ({ ...g0, last, units, freight: { ...f, ...patch } });
    // Store the signed quote, including its sources, across upgrades and nights.
    const prefix = modern ? 'exchange:' : 'freight:', serial = modern ? order.serial : f.count;
    const advance = step => Object.freeze({ ...order, step, action: prefix + ['mix', 'pack', 'send'][step] + ':' + serial });
    const { site, job, name, port, price, cost, profit } = order;
    const receipt = { site, job, name, port, price, cost, orderProfit: profit };
    if (!f.pending) {
      const stock = { ...s.empire.stock };
      const supplied = { ...(s.continuous ? g0.d10.suppliedAt : f.supplied) };
      for (const part of order.parts) {
        if (part.source === 'stock') stock[part.id]--;
        if (part.source === 'staff') supplied[part.id] = s.continuous ? g0.d10.deliveries : s.day;
      }
      const next = { ...s, empire: { ...s.empire, stock } };
      const g = update({ pending: advance(0) });
      if (s.continuous) g.d10 = { ...g0.d10, suppliedAt: supplied };
      else g.freight.supplied = supplied;
      return cost ? record(next, g, 'freightBuy', 0, cost, receipt) : { ...next, guild: g };
    }
    if (order.step < 2) return { ...s, guild: update({ pending: advance(order.step + 1) }) };
    const g = update({ pending: null, count: f.count + 1, earned: f.earned + profit });
    return record(s, g, 'freightSell', price, 0, receipt);
  }
  function league(s) {
    const g = s.guild, { won, stalls, hired, bout } = g.league || emptyLeague;
    const need = s.milestones.breakfast ? '' : '亲交一份自营早餐';
    const count = s.continuous ? s.milestones.ownSites.length : s.business.owned.filter(id => active(s, id)).length;
    const rounds = contests.map(({ name, rival, firm, reward, permit, price, income, stores }, i) => {
      const owned = stalls.includes(i);
      const requirement = need || (i < won ? '已经获胜' : i > won ? '先胜第' + i + '场' :
        stores > count ? '还需' + (stores - count) + '家店营业' : '');
      return { name, rival, firm, reward, permit, price, income, stores, requirement, owned,
        costOK: i < won && !owned && canPay(s, price) };
    });
    const recruits = people.slice(3).map(({ fee, after }, j) => {
      const index = j + 3, joined = hired.includes(index);
      return { index, fee, after, hired: joined, canHire: won >= after && !joined && canPay(s, fee) };
    });
    return { open: !need, need, won, title: leagueTitles[Math.floor(won / 2)], rounds, recruits,
      people: team(s, people.length), passive: passive(g), bout };
  }
  const beats = (line, pick) => line.scores[pick] > line.target;
  function matchup(s, i) {
    const view = league(s), round = contests[view.won];
    const p = Number.isInteger(i) && view.people[i];
    if (!round || !p) return { lines: [], ready: false, possible: false, reason: round ? '请选择掌柜' : '八场全胜' };
    const reason = view.bout ? '先结束本场' : s.stage !== 'map' ? '请先回街上' :
      view.rounds[view.won].requirement || p.need;
    const strength = Math.min(6, Math.floor(Math.sqrt(total(s) / 10))) + p.level - 1;
    const lines = Object.freeze(round.lots.map(([request, bid]) => {
      const scores = [0, 1, 2].map(k => round.par + strength + (request === k ? 10 : 0) +
        (p.skill === k ? (i >= 3 ? 7 : 6) : 0));
      return Object.freeze({ request, target: round.par + bid, scores: Object.freeze(scores) });
    }));
    // Two distinct winning moves on different lots suffice. No move is ever selected for the player.
    const possible = lines.some((a, j) => a.scores.some((_, x) => beats(a, x) &&
      lines.some((b, k) => j !== k && b.scores.some((_, y) => y !== x && beats(b, y)))));
    return { lines, ready: !reason, reason, possible };
  }
  function contest(s, g, id) {
    const l = g.league || emptyLeague, b = l.bout, i = Number(id.slice(-1));
    const update = patch => ({ ...g, league: { ...l, ...patch } });
    if (id.startsWith('leagueStart')) {
      const { ready, lines } = matchup(s, i);
      if (!ready) return s;
      // Keep all pre-league replays at their original three slots.
      const slots = g.league ? {} : { levels: g.levels.concat(1, 1, 1), posts: g.posts.concat('', '', '') };
      const bout = Object.freeze({ index: l.won, leader: i, turn: 0, picks: Object.freeze([]),
        wins: 0, finished: false, victory: false, lines });
      return { ...s, guild: { ...update({ bout }), ...slots } };
    }
    if (id === 'leagueEnd') return b ? { ...s, guild: update({ bout: null }) } : s;
    if (id.startsWith('leaguePick')) {
      if (!b || b.finished || b.picks.includes(i)) return s;
      const wins = b.wins + Number(beats(b.lines[b.turn], i));
      const turn = b.turn + 1, finished = turn === 3, victory = finished && wins >= 2;
      const bout = Object.freeze({ ...b, turn, wins, finished, victory, picks: Object.freeze(b.picks.concat(i)) });
      if (!victory) return { ...s, guild: update({ bout }) };
      return record(s, update({ bout, won: l.won + 1 }), 'leagueWin' + b.index,
        contests[b.index].reward, 0, { manager: b.leader, wins });
    }
    const view = league(s);
    if (id.startsWith('leagueBuy')) {
      const shop = view.rounds[i];
      return shop.costOK ? record(s, update({ stalls: l.stalls.concat(i) }), id, 0, shop.price) : s;
    }
    const recruit = view.recruits[i - 3];
    return recruit.canHire ? record(s, update({ hired: l.hired.concat(i) }), id, 0, recruit.fee, { manager: i }) : s;
  }
  const action = /^(collect|hangGift|watch(Inspect|Keep|Open)|helper:[a-z]+|place[0-5]:[a-z]*|train[0-5]|route[0-5]|league(Start[0-5]|Pick[0-2]|End|Hire[3-5]|Buy[0-7]))$/;
  function step(s, id, at = 0) {
    if (typeof id !== 'string' || !validTime(at)) return s;
    if (id.startsWith('fleet:')) return voyage(s, id, at);
    if (id.startsWith('freight:') || id.startsWith('exchange:')) return ship(s, id, at);
    if (id.startsWith('equip:') || id.startsWith('feature:')) return catalog[id] ? fit(s, id, at) : s;
    if (!action.test(id)) {
      const next = base.step(s, id);
      if (next === s) return s;
      const { last, units, amount } = bank(s, at);
      const g = { ...s.guild, last, units };
      if (s.continuous && id === 'hireBun') g.d10 = { ...g.d10, priorCoins: amount };
      if (id === 'deliver' && s.stage === 'customer') {
        if (s.continuous && s.business.owned.includes(s.business.site)) {
          g.d10 = { ...g.d10, deliveries: g.d10.deliveries + 1 };
        }
        return fulfill(s, next, g);
      }
      return { ...next, guild: g };
    }
    if (s.stage !== 'map') return s;
    const { last, units, amount } = bank(s, at);
    const g = { ...s.guild, last, units };
    if (id.startsWith('watch')) {
      const v = watchDeal(s), ticket = s.continuous ? { number: v.number } : { day: s.day };
      if (!v.available) return s;
      if (id === 'watchInspect') return v.inspected ? s : { ...s, guild: { ...g, watch: ticket } };
      const open = id === 'watchOpen';
      if (!v.inspected || (open && !canPay(s, v.paid))) return s;
      const roll = watchRoll(s, s.continuous ? v.number : s.day);
      const got = !open ? v.certain : roll < 3 || roll === 4 ? v.high : v.low;
      if (s.continuous) g.d10 = { ...g.d10, watchAt: g.d10.deliveries, watchCount: v.number };
      return record(s, { ...g, watch: { ...ticket, index: s.log.length } }, id, got, open ? v.paid : 0);
    }
    if (id === 'hangGift') {
      const { source, canHang } = gift(s);
      return canHang ? { ...s, guild: { ...g, gift: source } } : s;
    }
    if (id.startsWith('league')) return contest(s, g, id);
    if (id === 'collect') {
      if (!amount) return s;
      // A collection empties all whole coins. A pre-hire balance alone is not a new receipt.
      if (s.continuous && s.business.staff.bun && !g.d10.staffPaid) {
        g.d10 = { ...g.d10, staffPaid: amount > g.d10.priorCoins, priorCoins: 0 };
      }
      return record(s, { ...g, units: units % minute }, id, amount, 0);
    }
    const i = Number(id[5]);
    if (id.startsWith('place')) {
      const site = id.slice(7);
      if (!unlocked(s, i) || site === g.posts[i] || (site && !active(s, site))) return s;
      return { ...s, guild: place(g, i, site) };
    }
    const view = guild(s, at);
    if (id.startsWith('helper')) {
      const site = id.slice(7), shop = view.sites.find(x => x.id === site);
      return shop?.canHelp ? record(s, hire(g, site), id, 0, shop.cost, { site }) : s;
    }
    const person = view.people[i];
    if (!person) return s;
    if (id.startsWith('train')) {
      return person.canTrain ? record(s, train(g, i), id, 0, person.cost, { manager: i }) : s;
    }
    if (!view.offers[i].ready) return s;
    const r = routes[g.completed], shipOrder = request(s, person.site, r);
    return record(s, { ...g, completed: g.completed + 1, orders: g.orders.concat(shipOrder) },
      id, 0, r.fee, { manager: i, route: r.name, shipOrder });
  }

  function fromV77(data, at = 0) {
    if (!validTime(at)) throw Error('Invalid import time');
    base.replay(data);
    const events = data.events.slice();
    const times = events.map((_, i) => i === events.length - 1 ? at : 0);
    return { v: 78, seed: data.seed, muted: data.muted === true, legacyCount: data.legacyCount, events, times };
  }
  const fromV76 = (data, at = 0) => fromV77(base.fromV76(data), at);
  function replay(data) {
    if (data?.v !== 78 || !Array.isArray(data.events) || !Array.isArray(data.times) ||
        data.events.length !== data.times.length || !Number.isInteger(data.legacyCount) ||
        data.legacyCount < 0 || data.legacyCount > data.events.length) throw Error('Invalid guild save');
    const { legacyCount, events, times } = data;
    for (let i = 0; i < times.length; i++) {
      if (!validTime(times[i]) || (i < legacyCount - 1 && times[i] !== 0)) throw Error('Invalid time at ' + i);
    }
    // Only the actual V7.6 prefix can bypass rank checks. Old actions cannot
    // collect cash, buy helpers, start routes or earn retroactive idle income.
    const previous = base.replay({ ...data, v: 77, events: events.slice(0, legacyCount) });
    let s = start(previous, legacyCount ? times[legacyCount - 1] : 0);
    for (let i = legacyCount; i < events.length; i++) {
      const next = step(s, events[i], times[i]);
      if (next === s) throw Error('Out-of-order guild action at ' + i);
      s = next;
    }
    return s;
  }
  function replayD(data) {
    if (data?.v !== 100 || data.legacyCount !== 0 || !Number.isSafeInteger(data.seed) ||
        typeof data.muted !== 'boolean' || !Array.isArray(data.events) || !Array.isArray(data.times) ||
        data.events.length !== data.times.length) throw Error('Invalid continuous save');
    let s = freshD(data.seed);
    for (let i = 0; i < data.events.length; i++) {
      if (!validTime(data.times[i])) throw Error('Invalid continuous time at ' + i);
      const next = step(s, data.events[i], data.times[i]);
      if (next === s) throw Error('Out-of-order continuous action at ' + i);
      s = next;
    }
    return s;
  }
  return { ...base, catalog, fresh, freshD, replayD, guild, gift, giftTerms, watchDeal, league, matchup, preview, fitout, freight, exchange, business, eastShop, craft,
    step, replay, fromV76, fromV77 };
})(typeof module !== 'undefined' ? require('./ranks') : RiverRanks);
if (typeof module !== 'undefined') module.exports = RiverGuild;
