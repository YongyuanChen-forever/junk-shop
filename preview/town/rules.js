'use strict';

// River Street, a standalone first-day vertical slice. All money is in-game.
const RiverTown=(()=>{
  const catalog={
    tea:{name:'收音机',shop:'茶馆',buyer:'周师傅',who:0,item:0,buy:20,base:50,full:50},
    camera:{name:'老相机',shop:'照相馆',buyer:'阿远',who:2,item:2,buy:20,base:40,full:60,job:'换镜头'},
    robot:{name:'铁皮机器人',shop:'玩具铺',buyer:'玲姐',who:4,item:1,buy:30,base:50,full:80,job:'装发条'},
    staff:{name:'旧手表',shop:'钟表铺',buyer:'陈叔',who:3,item:5,buy:20,base:70,full:70},
    store:{name:'两件杂货',shop:'街坊',buyer:'桂奶奶',who:5,item:0,buy:20,base:70,full:70}
  };
  const street=['tea','camera','robot'];
  const choices=['staff','store'];
  const goods=['茶叶','月饼','折扇','灯笼'];
  const fresh=()=>({stage:'buy',order:'tea',cash:60,parts:1,opened:[],owned:[],count:0,
    packed:[],fixed:false,round:0,night:false,log:[],invested:0});
  const regular=s=>s.order==='store'&&s.log.some(row=>row.id==='store');
  const current=s=>regular(s)?{...catalog.store,base:80,full:80}:catalog[s.order];
  const sale=s=>s.fixed?current(s).full:current(s).base;
  const list=s=>{
    const i=s.log.filter(e=>e.id==='store').length;
    return [[0,1],[2,3],[0,2],[1,3],[2,1],[3,0]][i%6];
  };
  const offer=s=>[[72,96,78],[92,70,86],[74,83,110],[86,104,75]][s.count%4][s.round];
  const available=(s,id)=>s.owned.includes(id)||s.cash>=80+catalog[id].buy;
  function settle(s){
    const c=current(s),total=sale(s);
    const add=street.includes(s.order)&&!s.opened.includes(s.order);
    const receipt={id:s.order,paid:c.buy,got:total,profit:total-c.buy,fixed:s.fixed};
    return {...s,cash:s.cash+total,stage:'map',count:s.count+1,night:false,round:0,
      opened:add?s.opened.concat(s.order):s.opened,log:s.log.concat(receipt)};
  }
  function step(s,a){
    if(typeof a!=='string')return s;
    const c=current(s);
    switch(s.stage){
      case 'buy': {
        if(a!=='buy'||s.cash<c.buy)return s;
        const stage=s.order==='tea'?'clean':s.order==='store'?'sort':
          s.order==='staff'||!s.parts?'sell':'choose';
        return {...s,cash:s.cash-c.buy,stage};
      }
      case 'clean': return a==='wipe'?{...s,stage:'sell',fixed:true}:s;
      case 'choose':
        if(a==='fix'&&s.parts===1)return {...s,stage:'sell',parts:0,fixed:true};
        if(a==='raw')return settle(s);
        return s;
      case 'sort': {
        if(!/^good[0-3]$/.test(a))return s;
        const n=Number(a[4]);
        if(!list(s).includes(n)||s.packed.includes(n))return s;
        const packed=s.packed.concat(n);
        return {...s,packed,stage:packed.length===2?'sell':'sort'};
      }
      case 'sell':return a==='sell'?settle(s):s;
      case 'map': {
        if(a==='night'&&s.count>=4&&!s.night)return {...s,stage:'auction'};
        if(s.opened.length<3){
          if(!street.includes(a)||s.opened.includes(a))return s;
          return {...s,order:a,stage:'buy',fixed:false,packed:[]};
        }
        if(!choices.includes(a)||!available(s,a))return s;
        const first=!s.owned.includes(a),fee=first?80:0;
        return {...s,cash:s.cash-fee,invested:s.invested+fee,owned:first?s.owned.concat(a):s.owned,
          order:a,stage:'buy',packed:[],fixed:false};
      }
      case 'auction': {
        if(a==='leave')return {...s,stage:'map'};
        if(a==='wait'&&s.round<2)return {...s,round:s.round+1};
        if(a!=='hammer')return s;
        const got=Math.round(offer(s)*.2);
        return {...s,stage:'map',night:true,cash:s.cash+got,
          log:s.log.concat({id:'night',got,paid:0,profit:got,hammer:offer(s)})};
      }
      default: return s;
    }
  }
  function replay(data){
    if(data?.v!==7||!Array.isArray(data.events))throw Error('Unknown save');
    let s=fresh();
    for(const a of data.events){
      const next=step(s,a);
      if(s===next)throw Error('Out-of-order action');
      s=next;
    }
    return s;
  }
  return {catalog,street,choices,goods,fresh,current,sale,list,offer,available,step,replay};
})();
if(typeof module!=='undefined')module.exports=RiverTown;
