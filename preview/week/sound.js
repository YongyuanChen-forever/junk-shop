'use strict';

// All three stems run on the same clock. Leave the game playable on devices without audio.
function createRiverMusic(files){
  let ac, master, backing, stems=[], prepared=null, muted=false, busy=0, evening=false, night, main, failed=false;
  function level(g,n,seconds){
    if(!g)return;
    const a=g.gain, t=ac.currentTime;
    a.cancelScheduledValues(t);a.setValueAtTime(a.value,t);a.linearRampToValueAtTime(n,t+seconds);
  }
  async function start(){
    if(muted||failed||document.hidden)return;
    try{
      if(!ac){
        ac=new AudioContext();
        master=ac.createGain();master.gain.value=.60;master.connect(ac.destination);
        night=ac.createGain();night.gain.value=0;night.connect(master);
        main=ac.createGain();backing=ac.createGain();
        main.gain.value=.24;backing.gain.value=0;
        main.connect(master);backing.connect(master);
      }
      if(ac.state==='suspended')await ac.resume();
      if(!prepared)prepared=Promise.all(['morning','bustle','evening'].map(k=>{
        const encoded=files[k].split(',')[1], raw=atob(encoded);
        const samples=new Uint8Array(raw.length);
        for(let i=0;i<samples.length;i++)samples[i]=raw.charCodeAt(i);
        return ac.decodeAudioData(samples.buffer);
      }));
      const data=await prepared;
      if(stems.length)return;
      const when=ac.currentTime+.06,end=Math.min(48,...data.map(v=>v.duration));
      stems=data.map((buf,i)=>{
        const src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.loopEnd=end;
        src.connect([main,backing,night][i]);src.start(when);return src;
      });
      mix(busy);
    }catch(_){failed=true;}
  }
  function mix(n,afterDark=evening){
    const duration=afterDark===evening ? .75:1.8;evening=afterDark;
    busy=n;
    if(!ac)return;
    level(main,evening?0:n>0?1:.24,duration);
    level(night,evening?1:0,duration);
    level(backing,evening||n<=1?0:Math.min(1,(n-1)/3),1.65);
  }
  function cue(id){
    if(!ac||muted||document.hidden)return;
    const notes={buy:[392,293],fix:[587,880,1175],sell:[784,988,1175,1568],
      wrong:[247,196],wipe:[587,784,988,1175],next:[523,659,784],celebrate:[523,659,784,988,1175,1568],tap:[659],hammer:[196,784,1175],
      store:[523,659,784,1047],staff:[523,659,784,1047]};
    const chord=id.startsWith('light')?[[523,659,784,988,1175][Number(id[5])],1568]:notes[id]||notes.tap;
    chord.forEach((hz,i)=>{
      const o=ac.createOscillator(), v=ac.createGain(),t=ac.currentTime+i*.065;
      o.type=i%2?'triangle':'sine';o.frequency.value=hz;
      v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(.12,t+.009);
      v.gain.exponentialRampToValueAtTime(.0001,t+.31);
      o.connect(v);v.connect(master);o.start(t);o.stop(t+.33);
    });
  }
  function mute(off){ muted=off;if(ac)level(master,off?0:.60,.06);if(!off)start(); }
  function pause(){if(ac)ac.suspend().catch(()=>{});}
  function resume(){if(ac&&!muted)start();}
  return {start,mix,cue,mute,pause,resume,status:()=>({stems:stems.length,failed,muted,level:busy,evening})};
}
