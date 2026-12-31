  let kitchen=Hearth.blank(),kitchenInside=false,stoveHint=null;
  let payments=[],failedWrite=false,kitchenState;
  const kitchenControl=id=>Hearth.active(s)&&bunAtDesk()&&!modal&&/^(prep[0-3]|pot[0-3]|seat[01]|retryStove)$/.test(id);
  const kitchenData=()=>Hearth.active(s)&&kitchen.seats.every(Boolean)?{kitchen,kitchenInside}:{};
  function restoreKitchen(data,restored){
    kitchen=Hearth.load(data.kitchen,restored);
    kitchenInside=data.kitchenInside===true;
  }
  function clearKitchen(){
    kitchen=Hearth.blank();kitchenInside=false;kitchenState=stoveHint=null;
    failedWrite=false;payments=[];
  }
  function bootKitchen(){
    if(locked)return;
    if(directKitchen&&s.continuous&&!events.length){
      // A demo enters through the same priced receipts as a new player.
      const sequence=['buy','wipe','sell','camera','buy','fix','sell','robot','buy','sell',
        'bun','buyBun','makeBun','dough','steam','deliver','hangGift','bun'];
      const at=Date.now();
      const demo={v:100,legacyCount:0,seed:s.seed,muted:true,events:sequence,times:sequence.map(()=>at)};
      s=game.replayD(demo);events=demo.events;times=demo.times;
      muted=true;music.mute(true);kitchenInside=true;
      Hearth.align(kitchen,s);save();
    }else if(kitchenInside&&s.stage==='map'&&Hearth.active(s))service={bakery:true};
    if(Hearth.active(s))Hearth.align(kitchen,s);
  }
  function kitchenLocation(){
    if(!Hearth.active(s)||locked)return;
    const inside=!!bunAtDesk();
    if(inside!==kitchenInside){
      kitchenInside=inside;
      if(!inside)payments=[];
      Hearth.align(kitchen,s);save();
    }
  }
  function keepKitchen(){
    if(!locked&&Hearth.active(s)&&!failedWrite)save();
  }
  let quoteSnapshot;
  function kitchenOffers(){
    // The first plate in flight reserves any single-use ingredient/bonus.
    // Preview with pure rule transitions so the second customer sees the
    // amount that can actually be paid, even before the first coins arrive.
    if(quoteSnapshot?.state===s&&quoteSnapshot.serial===kitchen.serial)return quoteSnapshot.offers;
    let state=s,work=kitchen;
    const quotes=new Map();
    const ordered=kitchen.pots.filter(p=>p?.phase==='passing').sort((a,b)=>a.dispatch-b.dispatch);
    for(const p of ordered){
      const dish=game.business(state,'bun').jobs.find(j=>j.id===p.job);
      const trial=Hearth.transaction(game,state,work,Hearth.jobs.indexOf(p.job),p.end);
      if(!trial)break;
      quotes.set(p.job,dish);
      state=trial.next;work=trial.k;
    }
    const jobs=game.business(state,'bun').jobs;
    const offers=Hearth.jobs.map(id=>quotes.get(id)||jobs.find(j=>j.id===id));
    quoteSnapshot={state:s,serial:kitchen.serial,offers};
    return offers;
  }
  // A new request can be allocated before the departing neighbour clears
  // the window. Only unlock this seat once its new order is visible.
  const changingSeat=slot=>!quiet&&payments.some(q=>q.seat===slot&&stamp-q.at<595);
  function kitchenIntent(id){
    if(id==='retryStove')return 'retry';
    const index=+id.slice(-1);
    const seat=id.startsWith('seat')?kitchen.seats[index]:null;
    const i=seat?Hearth.jobs.indexOf(seat.job):index,p=kitchen.pots[i];
    const job=Hearth.jobs[i],order=kitchen.seats.find(a=>a.job===job);
    const price=kitchenOffers()[i].earn;
    return [job,p?.id,p?.phase,order?.id,changingSeat(kitchen.seats.indexOf(order)),price,Hearth.priority(s)].join('/');
  }
  function kitchenGuest(){
    Hearth.align(kitchen,s);
    const offers=kitchenOffers(),priority=Hearth.priority(s);
    const rank=job=>{
      const p=kitchen.pots[Hearth.jobs.indexOf(job)];
      return job===priority?0:p?.phase==='ready'?1:!p?2:p.phase==='cooking'?3:4;
    };
    const first=kitchen.seats.slice().sort((a,b)=>rank(a.job)-rank(b.job))[0];
    return {job:offers[Hearth.jobs.indexOf(first.job)],priority:first.job===priority};
  }
  function kitchenTick(){
    // Read-only play still runs a complete kitchen in memory. The damaged
    // slot must remain untouched, including the transaction write below.
    if(!Hearth.active(s))return;
    const ms=Date.now();
    Hearth.tick(kitchen,ms);
    if(!bunAtDesk())return;
    if(kitchenState!==s){
      Hearth.align(kitchen,s);kitchenState=s;
    }
    if(modal||failedWrite)return;
    // Both dishes can arrive in one frame. Re-price the second against the
    // result of the first so a one-off ship bonus or stock is consumed once.
    const due=kitchen.pots.filter(p=>p?.phase==='passing').sort((a,b)=>a.dispatch-b.dispatch);
    for(const p of due){
      if(ms<p.end)break;
      const i=Hearth.jobs.indexOf(p.job);
      const tx=Hearth.transaction(game,s,kitchen,i,ms);
      if(!tx)continue;
      const nextEvents=events.concat(tx.chain),nextTimes=times.concat(tx.chain.map(()=>ms));
      const snapshot={v:100,legacyCount,muted,seed:s.seed,events:nextEvents,times:nextTimes,
        kitchen:tx.k,kitchenInside:true};
      // Publish the wallet, ticket, customer and stove release together.
      // On storage failure leave the durable passing plate intact for retry.
      try{if(!locked)localStorage.setItem(key,JSON.stringify(snapshot));}
      catch(_){failedWrite=diskError=true;return;}
      const old=kitchen.seats[tx.seat],at=now();
      diskError=false;
      kitchen=tx.k;s=tx.next;kitchenState=s;events=nextEvents;times=nextTimes;
      fx={id:'deliver',time:at,row:tx.row};service={bakery:true};
      followTrade(tx.customer,'deliver');
      payments=payments.filter(v=>at-v.at<1450);
      payments.push({at,i,seat:tx.seat,who:old.who,got:tx.row.got,bonus:tx.row.shipBonus||0});
      guideStarted=at;mixScene();music.cue('sell');
    }
  }
  function kitchenAct(id){
    if(!bunAtDesk()||!Hearth.active(s)||modal)return false;
    if(Hearth.jobs.includes(id)){
      // Street/guide shortcuts point at the correct ingredient. They never
      // create the old exclusive crafting task in an owned breakfast shop.
      Hearth.align(kitchen,s,id);
      const index=Hearth.jobs.indexOf(id),p=kitchen.pots[index];
      stoveHint={i:index,at:now(),label:p?.phase==='ready'?'点锅里出餐':p?'正在做':'从这里备料'};
      nextFrame();return true;
    }
    if(!kitchenControl(id))return false;
    if(id==='retryStove'||failedWrite){
      failedWrite=false;save();
      failedWrite=diskError;nextFrame();return true;
    }
    const n=+id.slice(-1),guest=id.startsWith('seat')?kitchen.seats[n]:null;
    const i=guest?Hearth.jobs.indexOf(guest.job):n,p=kitchen.pots[i],ms=Date.now();
    let changed=false;
    if(id.startsWith('prep'))changed=Hearth.start(kitchen,i,ms);
    else if(changingSeat(kitchen.seats.findIndex(a=>a.job===Hearth.jobs[i])))return true;
    else changed=Hearth.pass(kitchen,i,ms,quiet);
    if(changed){
      stoveHint=null;kitchenInside=true;save();failedWrite=diskError;
      music.cue('tap');
    }else if(!p||p.phase!=='passing'){
      const label=!p?'点下方食材':p.phase==='cooking'?'还在做':p.customer?'点锅里出餐':'保温等客';
      stoveHint={i,at:now(),label};
    }
    nextFrame();return true;
  }
