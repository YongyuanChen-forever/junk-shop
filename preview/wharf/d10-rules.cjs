'use strict';

// Exercise the same action IDs as the UI. All times are synthetic, in milliseconds.
// No direct edits to game state, player storage or old test fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const game = require('./guild');
const dest = path.resolve(__dirname, '../../artifacts/v10/rules');
const begin = 1797926400000;
const name = k => k[0].toUpperCase() + k.slice(1);
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const data = { source: 'Node game.step, freshD, replayD. Controlled clock, no production slots.',
  simulation: true, moduleHashes: {}, results: [] };
for (const f of ['business.js', 'ranks.js', 'guild.js', 'd10-rules.cjs']) {
  data.moduleHashes[f] = hash(path.join(__dirname, f));
}
const csv = (file, rows) => fs.writeFileSync(path.join(dest, file), '\ufeff' +
  rows.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n') + '\r\n');
const json = (file, obj) => fs.writeFileSync(path.join(dest, file), JSON.stringify(obj, null, 2));
const histories = {};
fs.mkdirSync(dest, { recursive: true });
function check(label, verify) {
  const result = verify();
  data.results.push({ label, ...result });
  console.log('PASS', label);
}

class Session {
  constructor(seed = 0, at = begin, track = false) {
    this.time = at;
    this.state = game.freshD(seed);
    this.file = { v: 100, legacyCount: 0, seed, muted: true, events: [], times: [] };
    this.journal = track ? [['事件序号', '模拟时间毫秒', '动作', '原动作ID', '成交ID', '原钱包', '收入', '支出',
      '钱包', '当前每分', '待收整币', '身份等级', '自营开张', '雇员数', '自营交货', '寄卖剩余单数', '商路数']] : null;
  }
  get wallet() { return this.state.cash; }
  get book() { return game.guild(this.state, this.time); }
  get d() { return this.state.guild.d10; }
  get status() { return game.rank(this.state); }
  get watch() { return game.watchDeal(this.state); }
  get market() { return game.exchange(this.state, this.time); }
  shop(site) { return game.business(this.state, site); }
  wait(ms) { this.time += ms; return this; }
  reject(...actions) {
    for (const id of actions) assert.equal(game.step(this.state, id, this.time), this.state, 'Unexpected action ' + id);
    return this;
  }
  do(...actions) {
    for (const id of actions) {
      const prior = this.state;
      const next = game.step(prior, id, this.time);
      assert.notEqual(next, prior, 'Refused ' + id + ' at ' + prior.stage + ', wallet ' + prior.cash + ', need ' + this.status.need);
      assert.equal(next.continuous, true);
      assert.equal(next.day, 1);
      assert.equal(next.guild.last, Math.max(prior.guild.last, this.time));
      const own = id === 'deliver' && prior.business.owned.includes(prior.business.site);
      assert.equal(next.guild.d10.deliveries, prior.guild.d10.deliveries + Number(own));
      assert.ok(game.rank(next).level >= this.status.level);
      this.file.events.push(id);
      this.file.times.push(this.time);
      this.state = next;
      if (this.journal) {
        const logs = next.log.slice(prior.log.length), added = logs.reduce((n, r) => n + r.got, 0);
        // The first three purchases are paid immediately, while the sale log includes that earlier cost.
        const paid = id === 'buy' ? prior.cash - next.cash :
          id === 'sell' || id === 'raw' ? 0 : logs.reduce((n, r) => n + r.paid, 0);
        assert.equal(next.cash, prior.cash + added - paid);
        const useSite = game.businessSites.find(k => next.business.staff[k] && next.business.staff[k] !== prior.business.staff[k]);
        const label = id==='buy' ? '旧货进价' : logs.length ? game.catalog[logs[0].id]?.name :
          id.startsWith('use') && useSite ? '安排' + game.business(next,useSite).staffName :
          id.startsWith('place') ? '掌柜派驻' : id.startsWith('exchange:order') ? '备料 · '+next.guild.freight.pending.name :
          game.catalog[id]?.name;
        if (logs.length || paid || id.startsWith('use') || id.startsWith('place') || id.startsWith('exchange:order')) {
          this.journal.push([this.file.events.length, this.time - begin, label || id, id,
            logs.map(r => r.id).join('、'), prior.cash, added, paid, this.wallet, this.book.rate, this.book.amount,
            this.status.level, next.milestones.ownSites.length, Object.values(next.business.staff).filter(Boolean).length,
            this.d.deliveries, this.watch.remaining, next.guild.completed]);
        }
      }
    }
    return this;
  }
  resume(label) {
    const copy = JSON.parse(JSON.stringify(this.file));
    const replay = game.replayD(copy);
    assert.deepEqual(replay, this.state);
    assert.deepEqual(copy, this.file);
    assert.equal(replay.log.reduce((n, r) => n + r.profit, 60), replay.cash);
    assert.ok(replay.log.every(r => !r.auto));
    assert.equal(game.canNext(replay), false);
    assert.equal(game.canDelegate(replay), false);
    assert.equal(game.eastIncome(replay), 0);
    this.state = replay;
    if (label) histories[label] = copy;
    return this.reject('next', 'delegate');
  }
  rank(level, missing) {
    assert.equal(this.status.level, level, JSON.stringify(this.status));
    if (missing !== undefined) assert.equal(this.status.missing, missing);
    return this;
  }
  open(repair = 'camera', reverse = false) {
    this.rank(1, 'intro').do('buy', 'wipe', 'sell');
    for (const site of reverse ? ['robot', 'camera'] : ['camera', 'robot']) {
      this.do(site, 'buy');
      if (this.state.stage === 'choose') {
        if (repair === site) this.do('fix', 'sell');
        else this.do('raw');
      } else this.do('sell');
    }
    assert.equal(this.wallet, {camera: 150, robot: 160, none: 130}[repair]);
    assert.equal(game.gift(this.state).source, repair === 'none' ? '' : repair);
    this.rank(2,'buyBun').reject('next', 'buyTea').do('bun', 'buyBun').rank(2,'breakfast').reject('hireBun');
    assert.equal(this.book.rate, 0);
    return this;
  }
  hand(site, id) {
    const shop = this.shop(site), offer = shop.jobs.find(job => job.id === id);
    const cash = this.wallet, count = this.state.log.length;
    if (this.state.stage === 'map') this.do(site);
    this.do(id, ...offer.items.map(step => step.id));
    assert.equal(this.state.stage, 'customer');
    this.do('deliver').reject('deliver');
    assert.equal(this.wallet, cash + offer.earn);
    assert.equal(this.state.log.length, count + 1);
    return this;
  }
  start(repair = 'camera', job = 'makeBun', gift = true, reverse = false) {
    this.open(repair, reverse).hand('bun', job).rank(3,'hireBun');
    if (gift && game.gift(this.state).canHang) this.do('hangGift');
    assert.equal(this.book.rate, gift && repair === 'robot' ? 17 : 12);
    assert.ok(this.shop('tea').eligible);
    return this;
  }
  earn(balance) {
    const site = this.state.milestones.ownSites.at(-1);
    for (let i=0; this.wallet < balance; i++) {
      assert.ok(i < 60);
      this.hand(site, this.shop(site).jobs[0].id);
    }
    return this;
  }
  buy(site) {
    const a = this.shop(site);
    this.earn(a.price + a.reserve);
    const before = this.wallet;
    const key = 'buy' + name(site);
    this.do(site, key).reject(key).do('back');
    assert.equal(this.wallet, before - a.price);
    assert.ok(this.shop(site).open);
    return this;
  }
  hire(site = 'bun') {
    const a = this.shop(site);
    this.earn(a.hireCost + a.reserve);
    assert.ok(this.shop(site).canHire);
    const previous = this.wallet, rate = this.book.rate;
    this.do(site, a.hire).reject(a.hire).do('back');
    assert.equal(this.wallet, previous - a.hireCost);
    assert.ok(this.book.rate > rate);
    assert.equal(this.shop(site).auto, 0);
    return this;
  }
  collect() {
    const {amount} = this.book;
    const before = this.wallet;
    if (amount) this.do('collect');
    this.reject('collect');
    assert.equal(this.wallet, before + amount);
    assert.equal(this.book.amount, 0);
    return this;
  }
  send(site, during = null) {
    const o = this.market.orders.find(item => item.site === site);
    const quote = {price:o.price, cost:o.cost, parts:o.parts};
    const before = this.wallet;
    this.do(o.action).reject(o.action);
    assert.equal(this.wallet, before - o.cost);
    if (during) during(this);
    for (const stage of ['mix','pack','send']) {
      const bill = this.market.pending;
      assert.deepEqual({price:bill.price,cost:bill.cost,parts:bill.parts},quote);
      assert.ok(bill.action.includes(':' + stage + ':'));
      const wallet = this.wallet;
      this.do(bill.action).reject(bill.action);
      assert.equal(this.wallet, wallet + (stage === 'send' ? o.price : 0));
    }
    return this;
  }
}

check('独立存档与日期入口', () => {
  const p = new Session().start().resume();
  const legacy = {...p.file, v:78};
  assert.throws(() => game.replay(p.file));
  assert.throws(() => game.replayD(legacy));
  const base = game.replay(legacy);
  assert.equal(base.continuous, undefined);
  assert.equal(base.guild.d10, undefined);
  assert.ok(game.canNext(base));
  assert.notEqual(game.step(base,'next',p.time),base);
  for (const k of ['next','delegate','notAnEvent']) {
    assert.throws(() => game.replayD({...p.file, events:[...p.file.events,k], times:[...p.file.times,p.time]}));
  }
  for (const bad of [{legacyCount:1},{times:[]},{muted:'1'},{seed:null},
    {times:[...p.file.times.slice(1),-1]}, {times:[...p.file.times.slice(1),null]}]) {
    assert.throws(() => game.replayD({...p.file,...bad}));
  }
  return {version:100, legacyVersion:78};
});

check('三件旧货、修理开店礼、每种早餐、寄卖选择与三种等候时长', () => {
  const combinations = [['旧货次序','修理','挂礼','首份早餐','等候秒数','拟选老表方案','种子','首单后','雇员签约前','雇后','每分','交表净赚','收账金额','茶馆首单','茶馆首单后钱包','升级']];
  const clues = {};
  for (const reverse of [false,true]) for (const repair of ['camera','robot','none']) {
    for (const gift of repair==='none'?[false]:[true,false]) {
      for (const job of ['makeBun','makeYoutiao','makeSoy','makeEgg']) for (const delay of [0,60000,360000]) {
        for (const [action,seed] of [['watchKeep',0],['watchOpen',0],['watchOpen',60]]) {
          const p = new Session(seed).start(repair, job, gift, reverse);
          const first = p.wallet;
          if (!p.shop('bun').canHire) p.reject('hireBun').hand('bun',job);
          const before = p.wallet;
          p.hire();
          const after = p.wallet, rate = p.book.rate;
          assert.equal(rate, gift && repair==='robot'?35:30);
          p.do('watchInspect').reject('watchInspect');
          if (after<32) p.reject('watchOpen');
          p.do(after<32?'watchKeep':action).reject('watchOpen','watchKeep','watchInspect');
          const sold=p.wallet-after;
          p.wait(delay);
          const receipt = p.book.amount;
          p.collect();
          const firstTea = ['makeTea','makeTeapot','makeTeacake'][combinations.length%3];
          p.buy('tea').hand('tea',firstTea).rank(delay?4:3).resume();
          assert.equal(p.book.rate,rate+15);
          combinations.push([reverse?'机器人在先':'相机在先',repair,gift?'是':'否',game.catalog[job].name,delay/1000,
            action,seed,first,before,after,rate,sold,receipt,game.catalog[firstTea].name,p.wallet,p.status.level]);
        }
      }
    }
  }
  assert.equal(combinations.length-1,360);
  csv('开局组合.csv',combinations);
  for(let seed=0;seed<96;seed++){
    const p=new Session(seed).start().hand('bun','makeBun').hire().do('watchInspect');
    const clue=p.watch.hint;
    p.resume().do('watchOpen').reject('watchKeep','watchOpen').resume();
    const key=clue+' '+p.watch.result.profit;
    clues[key]=(clues[key]||0)+1;
  }
  assert.equal(Object.values(clues).reduce((x,y)=>x+y),96);
  return {routes:combinations.length-1,clues};
});

check('雇员和茶馆的周转边界', () => {
  const p=new Session().start();
  assert.equal(p.wallet,110);
  p.reject('hireBun').wait(49999).collect();
  assert.equal(p.wallet,119);
  p.reject('hireBun').wait(1).collect();
  assert.equal(p.wallet,120);
  p.hire().resume();
  assert.equal(p.wallet,20);
  p.do('watchInspect').reject('watchOpen').do('watchKeep').wait(283999).collect();
  assert.equal(p.wallet,179);
  p.reject('buyTea').wait(1).collect();
  assert.equal(p.wallet,180);
  p.buy('tea');
  assert.equal(p.wallet,20);
  p.hand('tea','makeTea').rank(4).resume();
  assert.equal(p.book.rate,45);
  return {hire:[110,119,120,20],tea:[179,180,20],rate:p.book.rate};
});

check('旧钱与新增整币分开领取、混领及顺序互换', () => {
  for (const early of [true,false]) {
    const p=new Session().start().hand('bun','makeBun').wait(60000).hire().resume();
    assert.equal(p.d.priorCoins,12);
    if(early)p.collect().resume();
    p.wait(1999);
    assert.equal(p.book.amount,early?0:12);
    assert.equal(p.d.staffPaid,false);
    p.wait(1);
    assert.equal(p.book.amount,early?1:13);
    p.collect().resume();
    assert.equal(p.d.staffPaid,true);
  }
  const c=new Session().start('robot').hire().wait(60000).collect().hand('tea','makeTea').buy('tea').hire('tea').rank(3,'tea').resume();
  assert.equal(c.book.people[2].unlocked,false);
  assert.deepEqual(c.state.milestones.ownSites,['bun']);
  c.hand('tea','makeTea').rank(4);
  assert.equal(c.book.people[2].unlocked,true);
  const q = new Session().start().buy('tea').hand('tea','makeTea').rank(3,'hireBun').wait(60000).collect();
  assert.equal(q.wallet,128);
  q.hire().rank(3,'staffPaid').wait(1400).collect().rank(4).resume();
  return {prior:12,at1999ms:0,at2000ms:1,combined:13,commissionBeforeOwnership:true,teaFirst:true};
});

check('封顶、切后台、重新载入、回拨、调配及升级', () => {
  const p = new Session().start().hand('bun','makeBun').hire().resume();
  assert.equal(p.book.amount,0);
  p.wait(60000);
  assert.equal(p.book.amount,30);
  p.wait(240000).resume();
  assert.equal(p.book.amount,150);
  p.wait(5*24*60*60000).resume();
  assert.equal(p.book.amount,150);
  p.collect().resume().reject('collect');
  const wallet=p.wallet;
  p.wait(-30000).reject('collect').do('bun','back').wait(30000).resume().reject('collect');
  assert.equal(p.wallet,wallet);
  p.wait(2000).collect();
  assert.equal(p.wallet,wallet+1);
  const f = new Session(13,0).start('camera','makeEgg');
  f.wait(2500).hire();
  assert.equal(f.state.guild.units,30000);
  f.wait(999);
  assert.equal(f.book.amount,0);
  f.wait(1).collect().wait(1000).do('place0:bun');
  assert.equal(f.state.guild.units,30000);
  assert.equal(f.book.rate,45);
  f.wait(300000).do('place0:');
  assert.equal(f.book.rate,30);
  assert.equal(f.book.cap,150);
  assert.equal(f.book.amount,225);
  f.wait(300000).resume().collect();
  assert.equal(f.wallet,246);
  f.wait(30000).do('upBun');
  assert.equal(f.book.rate,36);
  assert.equal(f.book.amount,15);
  f.wait(30000).do('helper:bun');
  assert.equal(f.book.amount,33);
  assert.equal(f.book.rate,48);
  f.wait(30000).collect().resume();
  assert.equal(f.book.amount,0);
  return {minute:30,cap:150,loweredRateRetained:225,oldRateUntilUpgrade:15,afterUpgrade:33,afterHelper:57};
});

check('寄卖刷新、未处理不囤积与旧报价稳定', () => {
  const p = new Session().start().do('watchInspect');
  const clue = p.watch;
  for(let i=0;i<6;i++)p.hand('bun','makeEgg');
  p.resume();
  assert.deepEqual(p.watch,clue);
  p.do('watchKeep').resume();
  assert.equal(p.watch.remaining,3);
  p.hand('tea','makeTea').hand('robot','makeRobot').hand('camera','makeCamera').wait(5*60000).collect();
  const prior=p.d.deliveries;
  p.send('bun',x=>x.resume()).resume();
  assert.equal(p.d.deliveries,prior);
  assert.equal(p.watch.remaining,3);
  p.reject('watchInspect','watchOpen','watchKeep');
  const fresh=[];
  for(let i=1;i<=6;i++){
    p.hand('bun','makeBun').resume();
    assert.equal(p.watch.remaining,Math.max(0,3-i));
    assert.equal(p.watch.available,i>=3);
    fresh.push(p.watch.remaining);
  }
  assert.equal(p.watch.number,2);
  p.reject('watchOpen').do('watchInspect');
  const inspected=p.watch;
  p.do('bun','back').resume();
  assert.deepEqual(p.watch,inspected);
  p.do('watchOpen').resume().reject('watchOpen','watchKeep','watchInspect');
  assert.equal(p.d.watchCount,2);
  assert.equal(p.watch.remaining,3);
  return {remainingAfterJob:fresh,watchCount:p.d.watchCount};
});

check('普通手作与货运原价核对', () => {
  const stats=[];
  for(const prior of [0,10]) for(const shipping of [false,true]){
    const p=new Session().start();
    for(let i=0;i<prior;i++)p.send('bun');
    assert.equal(p.wallet,prior?942:110);
    const start=p.wallet;
    let early=0;
    for(let i=0;i<20;i++){
      if(shipping) {
        if(p.market.orders[0].hotBonus===110)early++;
        p.send('bun');
      } else p.hand('bun','makeBun');
    }
    const income = p.wallet-start;
    assert.equal(income,shipping?(prior?1760:1712):960);
    assert.equal(early,shipping?6:0);
    p.resume();
    stats.push({prior,job:shipping?'奶香包':'蒸包子',orders:20,net:income,early});
  }
  return {stats};
});

check('七级十店、上岗切换、独立供货、原料库存及商队锁价', () => {
  const p=new Session(26,begin,true);
  p.rank(1).open().hand('bun','makeBun').do('hangGift').hand('bun','makeBun').rank(3).resume('before-hire');
  assert.equal(p.wallet,158);
  p.hire().do('watchInspect','watchKeep').wait(60000).collect().resume('after-hire');
  p.buy('tea').hand('tea','makeTea').rank(4,'open').resume('tea');
  p.buy('flower').hand('flower','makeFlower').rank(4,'makeWheat');
  p.buy('wheat').hand('wheat','makeBread').rank(4,'makeWheat').resume('bread');
  p.hand('wheat','makeWheat').rank(5,'open');
  p.buy('milk').hand('milk','makeMilk').rank(5,'staff').resume('milk');
  p.hire('wheat').rank(6,'open');
  p.buy('fruit').hand('fruit','makeFruit').buy('noodle').hand('noodle','makeNoodle');
  p.earn(850).rank(6,'route').reject('buyRobot').do('place0:bun').resume('route');
  assert.ok(p.book.offers[0].ready);
  p.do('route0').rank(7,'').resume('level7');
  for(const id of ['camera','robot','shop'])p.buy(id).hand(id,p.shop(id).jobs[0].id).resume();
  assert.equal(p.state.milestones.ownSites.length,10);
  p.resume('ten');
  const opened={events:p.file.events.length,wallet:p.wallet,rate:p.book.rate,deliveries:p.d.deliveries};
  for (const id of game.businessSites) for (const job of p.shop(id).jobs) p.hand(id,job.id);
  assert.equal(p.state.milestones.ownJobs.length,31);
  for(const id of game.businessSites) {
    if(!p.shop(id).staff)p.hire(id);
    const jobs=p.shop(id).jobs, rate=p.book.rate;
    for(const j of [...jobs,jobs[0]]){
      if(p.shop(id).staff!==j.id)p.do(j.assign);
      assert.equal(p.shop(id).staff,j.id);
      assert.equal(p.book.rate,rate);
      assert.equal(p.shop(id).auto,0);
    }
  }
  p.resume('employees');
  for(const id of ['wheat','milk','fruit'])p.hand(id,p.shop(id).jobs[0].id);
  function dispatch(site,sources,during){
    const offer=p.market.orders.find(o=>o.site===site);
    assert.deepEqual(offer.parts.map(x=>x.source),sources);
    return p.send(site,during).resume();
  }
  const waits=()=>['wheat','milk','fruit'].map(id=>p.market.orders.flatMap(o=>o.parts).find(o=>o.id===id).staffRemaining);
  dispatch('bun',['stock','stock']);
  dispatch('noodle',['staff']);
  assert.deepEqual(waits(),[3,0,0]);
  p.hand('tea','makeTea');
  dispatch('tea',['stock','staff']);
  p.hand('tea','makeTea');
  dispatch('tea',['staff','market']);
  p.hand('tea','makeTea');
  assert.deepEqual(waits(),[0,1,2]);
  dispatch('noodle',['staff'], q=>{
    q.resume('supply-booked');
    for(let i=0;i<3;i++)q.hand('tea','makeTea');
    q.resume();
  });
  assert.deepEqual(waits(),[0,0,0]);
  const plan=p.market.plans[0], before=p.wallet;
  assert.equal(plan.cost,plan.boxes*55);
  const track=JSON.stringify(p.d);
  p.do(plan.action).reject(plan.action).resume('in-transit');
  assert.equal(p.wallet,before-plan.cost);
  const claim=p.market.trip.action;
  p.wait(plan.duration-1).reject(claim);
  p.send('bun');
  assert.equal(p.market.trip.price,plan.price);
  assert.equal(p.market.trip.cost,plan.cost);
  const purse = p.wallet;
  const during = JSON.stringify(p.d);
  assert.deepEqual(JSON.parse(track).deliveries, p.d.deliveries);
  p.wait(1).resume('ready');
  assert.ok(p.market.trip.ready);
  p.do(claim).reject(claim).resume('settled');
  assert.equal(p.wallet,purse+plan.price);
  assert.equal(JSON.stringify(p.d),during);
  const staffed=Object.values(p.state.business.staff).filter(Boolean).length;
  assert.equal(staffed,10);
  csv('七级十店流水.csv',p.journal);
  json('长线记录.json',p.file);
  return {opened,staffed,recipes:p.state.milestones.ownJobs.length,rank:p.status.level,
    deliveries:p.d.deliveries,events:p.file.events.length,tripPrice:plan.price,
    tripCost:plan.cost,wallet:p.wallet,rate:p.book.rate,stores:p.state.milestones.ownSites};
});
for(const [file,original] of Object.entries(data.moduleHashes))assert.equal(hash(path.join(__dirname,file)),original);
json('fixtures.json',histories);
json('summary.json',data);
console.log(data.results.at(-1));
