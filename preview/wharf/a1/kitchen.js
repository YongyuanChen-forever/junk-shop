// A1 breakfast rules for both the offline page and the Douyin game.
// Orders reserve a plate, never coins. Only a successful RiverGuild replay
// transaction can consume stock, release a shipment or change the wallet.
const Hearth = (() => {
  const jobs = ['makeBun','makeYoutiao','makeEgg','makeSoy'];
  const duration = [1730,1410,1250,1510];
  const names = ['周师傅','小满','阿远','陈叔','玲姐','桂奶奶'];
  const people = [0,4,2,5,1,3];
  const blank = () => ({version:1,serial:0,nextDish:0,nextFace:0,
    seats:[null,null],pots:[null,null,null,null],queue:[]});
  const clone = k => ({...k,seats:k.seats.map(x=>x&&{...x}),
    pots:k.pots.map(x=>x&&{...x}),queue:k.queue.map(x=>({...x}))});
  const active = s => !!(s.continuous && s.business.levels.bun);
  const priority = s => s.guild.orders[0]?.site==='bun'?s.guild.orders[0].job:null;
  function load(data, state) {
    if(data===undefined)return blank();
    // Loaded snapshots contain no wallet amounts or synthetic rewards.
    if(!active(state)||data?.version!==1||!Array.isArray(data.seats)||data.seats.length!==2||
       !Array.isArray(data.pots)||data.pots.length!==4||!Array.isArray(data.queue)||data.queue.length>2||
       ![data.serial,data.nextDish,data.nextFace].every(n=>Number.isSafeInteger(n)&&n>=0))
      throw Error('灶台存档格式异常');
    const ids=new Set(),occupied=new Set();
    function identity(x) {
      if(!x||!Number.isSafeInteger(x.id)||x.id<=0||x.id>data.serial||ids.has(x.id))
        throw Error('灶台订单编号异常');
      ids.add(x.id);
    }
    for(const x of [...data.seats,...data.queue]){
      if(x===null)throw Error('空订单');
      identity(x);
      if(!jobs.includes(x.job)||!people.includes(x.who)||occupied.has(x.job))throw Error('灶台订单重复');
      occupied.add(x.job);
    }
    data.pots.forEach((p,i)=>{
      if(p===null)return;
      identity(p);
      if(p.phase==='passing')identity({id:p.dispatch});
      if(p.job!==jobs[i]||!['cooking','ready','passing'].includes(p.phase)||
        !Number.isSafeInteger(p.start)||p.start<0||!Number.isSafeInteger(p.end)||p.end<p.start||
        p.end-p.start>(p.phase==='passing'?450:duration[i])||
        (p.phase==='passing'&&!data.seats.some(a=>a.id===p.customer&&a.job===p.job)))
        throw Error('灶台进度异常');
    });
    return clone(data);
  }
  function face(k,s){
    const used=new Set(k.seats.filter(Boolean).map(a=>a.who));
    for(let n=0;n<people.length;n++){
      const who=people[k.nextFace++%people.length];
      if(!used.has(who)&&!posted(s,who))return who;
    }
    throw Error('没有空闲街坊');
  }
  // Only indices 0–2 overlap the roster of shop managers. The remaining
  // neighbours on the portrait sheet have different names from managers.
  const posted = (s,i) => i<3&&!!s.guild.posts[i];
  function align(k,s,preferred){
    if(!active(s))return;
    const reserved=priority(s);
    const present=job=>k.seats.some(a=>a?.job===job);
    if(reserved&&!present(reserved)){
      const i=k.seats.findIndex(a=>!a);
      const waiting=[1,0],dish=n=>k.pots[jobs.indexOf(k.seats[n].job)];
      const spare=i>=0?i:waiting.find(n=>!dish(n))??waiting.find(n=>dish(n)?.phase!=='passing');
      // Never replace a guest reaching for a paid dish. When both guests
      // are taking food, the reserved ticket takes the next open seat.
      if(spare!=null){
        if(k.seats[spare])k.queue.unshift(k.seats[spare]);
        k.seats[spare]=k.queue.find(a=>a.job===reserved)||
          {id:++k.serial,job:reserved,who:face(k,s)};
        k.queue=k.queue.filter(a=>a.job!==reserved);
      }
    }
    for(let i=0;i<2;i++){
      let a=k.seats[i];
      if(!a){
        const prepped=k.pots.filter(p=>p&&!present(p.job))
          .sort((a,b)=>(a.phase!=='ready')-(b.phase!=='ready')||a.id-b.id)[0];
        let job=prepped?.job||k.queue[0]?.job;
        if(!job&&preferred&&!present(preferred))job=preferred;
        while(!job||present(job))job=jobs[k.nextDish++%4];
        const saved=k.queue.find(v=>v.job===job);
        k.queue=k.queue.filter(v=>v.job!==job);
        a=k.seats[i]=saved||{id:++k.serial,job,who:face(k,s)};
      }
      if(posted(s,a.who)||k.seats[1-i]?.who===a.who)a.who=face(k,s);
    }
    for(const p of k.pots)if(p)p.customer=k.seats.find(a=>a.job===p.job)?.id||null;
  }
  function tick(k,ms){
    for(const p of k.pots)if(p?.phase==='cooking'&&ms>=p.end)p.phase='ready';
  }
  function start(k,i,ms){
    if(k.pots[i])return false;
    const job=jobs[i],customer=k.seats.find(a=>a.job===job)?.id||null;
    k.pots[i]={job,id:++k.serial,phase:'cooking',start:ms,end:ms+duration[i],customer};
    return true;
  }
  function pass(k,i,ms,quiet){
    const p=k.pots[i];
    if(p?.phase!=='ready'||!k.seats.some(a=>a.id===p.customer&&a.job===p.job))return false;
    p.phase='passing';p.dispatch=++k.serial;p.start=ms;p.end=ms+(quiet?90:450);
    return true;
  }
  function transaction(game,s,old,i,ms){
    const p=old.pots[i],seat=old.seats.findIndex(a=>a.id===p?.customer&&a.job===p?.job);
    if(!active(s)||p?.phase!=='passing'||p.end>ms||seat<0)return;
    const work=game.business(s,'bun').jobs.find(a=>a.id===p.job);
    const chain=[...(s.stage==='map'?['bun']:[]),work.id,...work.items.map(item=>item.id),'deliver'];
    let customer,next=s;
    for(const id of chain){
      customer=next;
      next=game.step(customer,id,ms);
      if(next===customer)return;
    }
    const row=next.log[next.log.length-1];
    if(next.stage!=='map'||next.log.length!==s.log.length+1||row.site!=='bun'||row.id!==p.job||
       row.got!==work.earn||next.cash!==s.cash+row.profit)throw Error('交付核对失败');
    const k=clone(old);
    k.pots[i]=null;k.seats[seat]=null;
    align(k,next);
    return {next,k,chain,row,seat,customer};
  }
  return {jobs,names,duration,blank,clone,load,active,align,tick,start,pass,transaction,priority};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Hearth;
