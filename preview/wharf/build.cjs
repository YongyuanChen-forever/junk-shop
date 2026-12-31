'use strict';
// Offline browser preview only. Retain the immutable V7 engine, music and painter credits.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const a1=process.argv.includes('--a1'),quick=a1&&process.argv.includes('--quick');
const root=path.resolve(__dirname,'../..'),out=path.join(root,a1?'artifacts/a1':'artifacts/v101');
const name=a1?(quick?'quick.html':'full.html'):'我的破烂小店-V10.1.html',manifest=[];
const hash=(data,enc='hex')=>crypto.createHash('sha256').update(data).digest(enc);
const record=(p,data)=>manifest.push({file:path.relative(root,p).replaceAll('\\','/'),bytes:data.length,sha256:hash(data)});
function load(name){
  const p=path.resolve(__dirname,name),buf=fs.readFileSync(p);
  record(p,buf);return buf;
}
const assets={};
function art(id,file){
  const type=file.endsWith('jpg')?'image/jpeg':file.endsWith('mp3')?'audio/mpeg':'image/png';
  assets[id]='data:'+type+';base64,'+load(file).toString('base64');
}
for(const n of ['finds.png','neighbors.png','rostrum.jpg','tools.png',
    'objects.png','bench.jpg'])
  art(n.split('.')[0],'../../douyin-v6/art/'+n);
art('hall','../week/style-study/art/shop.png');art('town','../week/style-study/art/street.png');
art('goods','../town/art/goods.png');
for(const n of ['morning','bustle'])art(n,'../town/music/'+n+'.mp3');
art('evening','../week/music/night.mp3');
art('dusk','../week/art/dusk.png');art('pots','../week/art/pots.png');
art('faceA','../pavilion/art/objects.png');art('faceB','../atelier/art/reverse.png');
art('lane','../../douyin-v6/art/lane.jpg');
art('front','../bridge/art/front.png');
art('screening','../bridge-story/art/screening.png');
for(const id of ['east','hills','market','farmsteads','workshops','harbor','merchants','interior','gear'])art(id,'art/'+id+'.png');
art('world','art/banks.png');
load('build.cjs');
const script=f=>load(f+'.js').toString('utf8');
if(a1){
  for(const [id,file] of [['afu','afu'],['hearthArt','breakfast-atlas'],['stoveRoom','room']])
    art(id,'a1/'+file+'.png');
  load('a1/compose.cjs');
}
let play=script('play').replace('  // SPRING_PAINTER',()=>script('../spring/painter'))
  .replace('  // SPRING_AMBIENCE',()=>script('../spring/ambience'))
  .replace('  // BRIDGE_SCENES',()=>script('scenes'))
  .replace('  // RIVER_MAP',()=>script('street'))
  .replace('  // WHARF_SCENES',()=>script('voyage'))
  .replace('  // MARKET_SCENES',()=>script('market-scenes'))
  .replace('  // DISTRICTS',()=>script('world'))
  .replace('  // GROWTH_UI',()=>['walkers','fleet','cart','daylight','opening','wish-art','wishes','road','bloom','handover','staffing','d10','service','watch','living','growth','themes','floor','shop-ui','dispatch','freight-ui','convoy-ui','league-ui'].map(script).join('\n'))
  .replace('  // GUILD_UI',()=>script('guild-ui')+'\n'+script('route-ui'))
  .replace('  // RANKS_UI',()=>script('rank-ui'))
  .replace('  // COUNTERS',()=>script('counters')+'\n'+script('breakfast'))
  .replace('  // WORKBENCH',()=>script('workbench'))
  .replace('  // WAYFINDER',()=>script('guide'))
  .replace('  // BRIDGE_INPUT',()=>script('../bridge/input'));
if(a1)play=require('./a1/compose.cjs')(play,script,quick);
const scripts=['const TownFiles='+JSON.stringify(assets)+';',...['../town/rules','../week/week','../bridge/bridge','wharf','empire','business','ranks','guild','../atelier/model','../week/sound'].map(script),play];
const pins=[],tags=scripts.map(source=>{
  const code=source.replace(/\r\n?/g,'\n').replace(/<(?=\/script)/gi,'\\x3c');
  new (require('node:vm').Script)(code);
  pins.push("'sha256-"+hash(code,'base64')+"'");
  return '<script>'+code+'</script>';
});
const html=load('index.html').toString('utf8').replace('HASHES',()=>pins.join(' ')).replace('<!--BUNDLE-->',()=>tags.join('\n'));
fs.mkdirSync(out,{recursive:true});
const file=path.join(out,name);fs.writeFileSync(file,html);record(file,Buffer.from(html));
fs.writeFileSync(path.join(out,a1?name+'.json':'manifest.json'),JSON.stringify({type:a1?'offline-kitchen-a1':'offline-v101',manifest},null,2));
console.log(manifest.at(-1));
