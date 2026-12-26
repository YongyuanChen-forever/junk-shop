'use strict';

const RiverRanks = ((base) => {
  const titles = ['', '旧货摊主', '街坊帮手', '小店掌柜', '河街掌柜', '桥头合伙人', '渡口东家', '商会理事'];
  const unlocks = [[], [], ['bun'], ['tea'], ['wheat', 'flower'], ['milk', 'fruit'],
    ['noodle', 'camera'], ['robot', 'shop']];
  // Continuous trial parameters. Shop lists and identities are shared with the campaign above.
  const d10Config = Object.freeze({
    capacityExtra: 2, watchInterval: 3, supplyInterval: 3, managerStores: 2,
    level5Stores: 3, level6Stores: 5, level6Staff: 2, level7Stores: 7, level7Routes: 1
  });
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

  // Every requirement is permanent. Previously completed steps also count in a different order.
  function continuousStatus(s, p) {
    const cfg = d10Config, shops = p.ownSites.length;
    if (!s.business.staff.bun) return [3, '给早餐店雇一名店员', 'hireBun'];
    if (!s.guild.d10.staffPaid) return [3, '雇人后收一次新增店款', 'staffPaid'];
    if (!p.ownSites.includes('tea')) return [3, s.business.owned.includes('tea') ? '亲手完成茶馆首单' : '接手茶馆并亲手交货', s.business.owned.includes('tea') ? 'tea' : 'buyTea'];
    const progress = target => '自营开张 ' + shops + '/' + target + ' 家';
    if (shops < cfg.level5Stores) return [4, progress(cfg.level5Stores), 'open'];
    if (!p.ownJobs.includes('makeWheat')) return [4, '亲手交一袋自家麦粉', 'makeWheat'];
    if (shops < cfg.level6Stores) return [5, progress(cfg.level6Stores), 'open'];
    const staff = Object.values(s.business.staff).filter(Boolean).length;
    if (staff < cfg.level6Staff) return [5, '已雇店员 ' + staff + '/' + cfg.level6Staff, 'staff'];
    if (shops < cfg.level7Stores) return [6, progress(cfg.level7Stores), 'open'];
    if (s.guild.completed < cfg.level7Routes) return [6, '开通商路 ' + s.guild.completed + '/' + cfg.level7Routes, 'route'];
    return [7, ''];
  }

  // Report just the first unmet condition, even if later milestones were earned early.
  function status(s) {
    const p = s.milestones;
    if (s.opened.length < 3) return [1, s.opened.length ? '完成河街三单 ' + s.opened.length + '/3' : '修响收音机交给周师傅', 'intro'];
    if (!s.business.owned.includes('bun')) return [2, '买下早餐店', 'buyBun'];
    if (!p.breakfast) return [2, '亲手交一份早餐', 'breakfast'];
    if (s.continuous) return continuousStatus(s, p);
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
    const [level, need, missing = ''] = status(s);
    return { level, title: titles[level], nextTitle: titles[level + 1] || '', need, ...(s.continuous ? { missing } : {}),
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
  return { ...base, fresh, step, replay, fromV76, business, eastShop, rank, d10Config };
})(typeof module !== 'undefined' ? require('./business') : RiverBusiness);
if (typeof module !== 'undefined') module.exports = RiverRanks;
