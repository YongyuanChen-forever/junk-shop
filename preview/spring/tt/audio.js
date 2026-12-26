'use strict';

// Native counterpart of ../../week/sound.js. Only packaged audio is used. Start the three
// equal-length loops in one turn, then change their gains without restarting them.
function createRiverMusic(files){
  const backgrounds=['morning','bustle','night'];
  const cues=['buy','fix','sell','wrong','wipe','next','celebrate','tap','hammer','store',
    'light0','light1','light2','light3','light4'];
  const layers=[], effects=[];
  let busy=0, evening=false, muted=false, hidden=false, started=false, running=false;
  let failed=false, timer=null, cursor=0;
  function cancelFade(){
    if(timer!==null)clearTimeout(timer);
    timer=null;
  }
  function safe(node,method){
    if(!node||!node.ctx)return;
    try{
      const pending=node.ctx[method]();
      if(pending&&typeof pending.catch==='function')pending.catch(()=>{});
    }catch(_){}
  }
  function retire(node){
    if(!node.ctx)return;
    const old=node.ctx;
    node.ctx=null;
    try{old.destroy();}catch(_){}
    if(node.loop)failed=true;
  }
  function channel(loop){
    const n={ctx:null,loop,volume:0};
    try{
      n.ctx=tt.createInnerAudioContext();
      n.ctx.autoplay=false;n.ctx.loop=loop;n.ctx.volume=0;
      if(n.ctx.onError)n.ctx.onError(()=>retire(n));
    }catch(_){retire(n);}
    return n;
  }
  function gain(n,v){
    if(!n||!n.ctx||v===n.volume)return;
    try{n.ctx.volume=v;n.volume=v;}catch(_){retire(n);}
  }
  function fade(ms){
    cancelFade();
    if(!running)return;
    const last=layers.map(n=>n.volume);
    const target=evening?[0,0,.60]:[busy>0 ? .60 : .144,Math.min(1,Math.max(0,(busy-1)/3))*.60,0];
    // A missing night track should not cancel the regular music or the game.
    if(!layers[2].ctx&&evening)target[0]=.34;
    if(!layers[0].ctx&&!evening)target[2]=.45;
    if(last.every((v,i)=>v===target[i]||!layers[i].ctx))return;
    const total=Math.ceil(ms/60);
    let step=0;
    function tick(){
      timer=null;
      if(!running)return;
      step++;
      const k=.5-.5*Math.cos(Math.PI*step/total);
      layers.forEach((n,i)=>gain(n,step===total?target[i]:last[i]+k*(target[i]-last[i])));
      if(step<total)timer=setTimeout(tick,60);
    }
    tick();
  }
  function start(){
    if(hidden||muted||running)return;
    if(!started){
      started=true;
      if(typeof tt==='undefined'||typeof tt.createInnerAudioContext!=='function'){
        failed=true;return;
      }
      for(const name of backgrounds){
        const n=channel(true);
        if(n.ctx){
          try{n.ctx.src='sfx/'+name+'.mp3';}catch(_){retire(n);}
        }
        if(!n.ctx)failed=true;
        layers.push(n);
      }
    }
    if(layers.length!==3)return;
    running=true;
    layers.forEach(n=>safe(n,'play'));
    fade(360);
  }
  function mix(level,afterDark=evening){
    const changed=evening!==!!afterDark;
    if(!changed&&busy===level)return;
    busy=level;evening=!!afterDark;
    fade(changed?1800:780);
  }
  function cue(id){
    if(!running||muted||hidden)return;
    const name=id==='staff'?'store':cues.includes(id)?id:'tap';
    const index=cursor++%2;
    if(!effects[index])effects[index]=channel(false);
    const n=effects[index];
    if(!n.ctx)return;
    try{
      if(n.name)safe(n,'stop');
      if(n.name!==name){n.ctx.src='sfx/cue-'+name+'.mp3';n.name=name;}
      gain(n,.52);
      safe(n,'play');
    }catch(_){retire(n);}
  }
  function silence(){
    cancelFade();running=false;
    layers.forEach(n=>{gain(n,0);safe(n,'pause');});
    effects.forEach(n=>{gain(n,0);safe(n,'stop');});
  }
  function mute(off){muted=!!off;if(muted)silence();else start();}
  function pause(){hidden=true;silence();}
  function resume(){hidden=false;if(started&&!muted)start();}
  function status(){return {stems:layers.filter(n=>n.ctx).length,failed,muted,level:busy,evening};}
  return {start,mix,cue,mute,pause,resume,status};
}
