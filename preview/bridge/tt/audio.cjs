'use strict';
// Local-only conversion. The Web prototype retains its full stereo source tracks.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');

const project = path.resolve(__dirname,'../../..');
const pack = path.join(project,'douyin-v73');
const dir = path.join(pack,'sfx');
const report = path.join(project,'artifacts/bridge-v73/tt-audio.json');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const relative = p => path.relative(project,p).replaceAll('\\','/');
const inputs = [], output = [];
fs.mkdirSync(dir,{recursive:true});
fs.mkdirSync(path.dirname(report),{recursive:true});
function source(name){
  const p=path.resolve(__dirname,name);
  inputs.push({file:relative(p),sha256:hash(fs.readFileSync(p))});
  return p;
}
source('audio.cjs');
source('../../spring/tt/audio.js');
source('../../week/sound.js');
function ff(args,input){
  return execFileSync('ffmpeg',['-v','error','-nostdin',...args],
    {input,maxBuffer:8*1024*1024,windowsHide:true});
}
function encode(name,inputOptions,samples,rate,bitrate,frames){
  const file='sfx/'+name+'.mp3',target=path.join(pack,file);
  ff([...inputOptions,'-map_metadata','-1','-ac','1','-ar',String(rate),
      '-codec:a','libmp3lame','-b:a',bitrate+'k','-write_xing','1','-y',target],samples);
  const mp3=fs.readFileSync(target);
  const pcm=ff(['-i',target,'-f','s16le','pipe:1']);
  let peak=0;
  for(let i=0;i<pcm.length;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
  if(pcm.length!==frames*2||peak===0||peak>=32767)throw Error('Decoded PCM mismatch: '+name);
  output.push({file,bytes:mp3.length,sha256:hash(mp3),rate,channels:1,frames,peak});
}
for(const [name,src,kbps] of [
  ['morning','../../town/music/morning.mp3',40],
  ['bustle','../../town/music/bustle.mp3',32],
  ['night','../../week/music/night.mp3',40]
]){
  encode(name,['-i',source(src)],undefined,24000,kbps,48*24000);
}
// Same frequencies, 65 ms onset spacing and amplitude contour as ../../week/sound.js.
const cues={buy:[392,293],fix:[587,880,1175],sell:[784,988,1175,1568],
  wrong:[247,196],wipe:[587,784,988,1175],next:[523,659,784],
  celebrate:[523,659,784,988,1175,1568],tap:[659],hammer:[196,784,1175],
  store:[523,659,784,1047]};
[523,659,784,988,1175].forEach((n,i)=>{cues['light'+i]=[n,1568];});
for(const [id,notes] of Object.entries(cues)){
  const rate=16000,length=Math.round((.33+.065*(notes.length-1))*rate);
  const data=Buffer.alloc(length*2);
  for(let j=0;j<length;j++){
    let y=0;
    notes.forEach((hz,i)=>{
      const t=j/rate-.065*i;
      if(t<=0||t>=.33)return;
      const angle=t*hz;
      const sample=i%2?4*Math.abs(angle-Math.floor(angle+.5))-1:Math.sin(2*Math.PI*angle);
      const a=t<.009?t/.009:Math.exp(-23.55*(t-.009));
      y+=sample*a*.147;
    });
    data.writeInt16LE(Math.round(y*32767),2*j);
  }
  encode('cue-'+id,['-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0'],data,rate,32,length);
}
const totalBytes=output.reduce((n,r)=>n+r.bytes,0);
fs.writeFileSync(report,JSON.stringify({type:'douyin-v73-native-audio',inputs,output,totalBytes},null,2)+'\n');
console.log('Douyin audio',output.length,'files',totalBytes,'bytes');
