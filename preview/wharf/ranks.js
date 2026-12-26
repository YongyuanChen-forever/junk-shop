'use strict';

const RiverRanks = ((base) => {
  const titles = ['', '旧货摊主', '街坊帮手', '小店掌柜', '河街掌柜', '桥头合伙人', '渡口东家', '商会理事'];
  const unlocks = [[], [], ['bun'], ['tea'], ['wheat', 'flower'], ['milk', 'fruit'],
    ['noodle', 'camera'], ['robot', 'shop']];
  const purchases = new Map();
  const ranks = {};
  unlocks.forEach((sites, level) => {
    for (const site of sites) {
      ranks[site] = level;
      purchases.set('buy' + site[0].toUpperCase() + site.slice(1), site);
    }
  });
  const materials = { wheat: 'makeWheat', milk: 'makeMilk', fruit: 'makeFruit' };
  const fresh = (seed = 0) => ({ ...base.fresh(seed), milestones: {
    ownJobs: [], ownSites: [], breakfast: false, festival: false, screening: false,
    employeeIncome: false, voyage: false, festivalBox: false, material: false
  } });

  // Work is attributed at handover. A later purchase cannot reclassify old commissions.
  function milestones(s, next, id) {
    const p = s.milestones;
    if (s.stage === 'customer' && id === 'deliver') {
      const { site, job, owned } = s.business;
      const material = p.material || materials[site] === job;
      if (!owned.includes(site)) return material === p.material ? p : { ...p, material };
      if (p.ownJobs.includes(job)) return p;
      return { ...p, material, breakfast: p.breakfast || site === 'bun', ownJobs: p.ownJobs.concat(job),
        ownSites: p.ownSites.includes(site) ? p.ownSites : p.ownSites.concat(site) };
    }
    if (!p.employeeIncome && (id === 'next' || id === 'delegate') &&
        next.log.slice(s.log.length).some(row => row.auto && row.got > 0)) {
      return { ...p, employeeIncome: true };
    }
    if (id === 'celebrate' && next.stage === 'summary') return { ...p, festival: true };
    if (id === 'pull' && next.stage === 'screening') return { ...p, screening: true };
    if (id === 'sail' && next.wharf?.ending) return { ...p, voyage: true };
    if (id === 'noodleBox' && s.empire.day === 28 && next.empire.done) return { ...p, festivalBox: true };
    return p;
  }

  // Report just the first unmet condition, even if later milestones were earned early.
  function status(s) {
    const p = s.milestones;
    if (s.opened.length < 3) return [1, s.opened.length ? '完成河街三单 ' + s.opened.length + '/3' : '修响收音机交给周师傅'];
    if (!s.business.owned.includes('bun')) return [2, '买下早餐店'];
    if (!p.breakfast) return [2, '亲手交一份早餐'];
    if (p.ownJobs.length < 2) return [3, '在自家店再交一种新活'];
    if (!p.festival) return [3, '办完第7天河灯会'];
    if (!p.employeeIncome) return [4, base.eastIncome(s) ? '过夜收到店员货款' : '雇店员并收一次货款'];
    if (!p.screening) return [4, '完成第14天桥头放映'];
    if (p.ownSites.length < 2) return [5, '在第二家自营店亲手交货'];
    if (!p.voyage) return [5, '完成第21天渡船首航'];
    if (!p.festivalBox) return [6, '完成第28天便当节'];
    if (!p.material) return [6, '亲手交一次麦粉、牛奶或鲜果'];
    return [7, ''];
  }
  function rank(s) {
    const [level, need] = status(s);
    return { level, title: titles[level], nextTitle: titles[level + 1] || '', need,
      nextSites: (unlocks[level + 1] || []).slice(), progress: s.milestones };
  }
  function business(s, site) {
    const shop = base.business(s, site);
    if (!shop) return null;
    const requiredRank = ranks[site];
    const eligible = shop.owned || status(s)[0] >= requiredRank;
    return { ...shop, requiredRank, requiredTitle: titles[requiredRank], eligible, canBuy: eligible && shop.canBuy };
  }
  const eastShop = (s, site) => ['bun', 'flower', 'noodle'].includes(site) ? business(s, site) : null;

  function apply(s, id, legacy) {
    const site = purchases.get(id);
    if (!legacy && site && !business(s, site).canBuy) return s;
    const next = base.step(s, id);
    if (next === s) return s;
    const progress = milestones(s, next, id);
    const result = progress === s.milestones ? next : { ...next, milestones: progress };
    if (!s.empire.ending && result.empire.ending) {
      const { level, title } = rank(result);
      return { ...result, empire: { ...result.empire, finalLevel: level, finalTitle: title } };
    }
    return result;
  }
  const step = (s, id) => apply(s, id, false);

  function fromV76(data) {
    base.replay(data);
    return { v: 77, seed: data.seed, muted: data.muted === true, events: data.events.slice(), legacyCount: data.events.length };
  }
  function replay(data) {
    if (data?.v !== 77 || !Number.isInteger(data.seed) || !Array.isArray(data.events) ||
        !Number.isInteger(data.legacyCount) || data.legacyCount < 0 || data.legacyCount > data.events.length ||
        (data.muted !== undefined && typeof data.muted !== 'boolean')) throw Error('Invalid rank save');
    let s = fresh(data.seed);
    // Only the old prefix follows V7.6 prices and access rules. Every action still has to succeed.
    for (let i = 0; i < data.events.length; i++) {
      const next = apply(s, data.events[i], i < data.legacyCount);
      if (next === s) throw Error('Out-of-order rank action at ' + i);
      s = next;
    }
    return s;
  }
  return { ...base, fresh, step, replay, fromV76, business, eastShop, rank };
})(typeof module !== 'undefined' ? require('./business') : RiverBusiness);
if (typeof module !== 'undefined') module.exports = RiverRanks;
