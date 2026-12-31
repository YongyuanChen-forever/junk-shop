'use strict';
// Local production build. Share the breakfast scene with the ordinary offline build.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const project=path.resolve(__dirname,'../../..');
const out=path.join(project,'douyin-v73'); // Keep the existing IDE project path.
const reports=path.join(project,'artifacts/v101');
fs.mkdirSync(reports,{recursive:true});

const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const relative=file=>path.relative(project,file).replaceAll('\\','/');
const inputs=[],output=[];
function read(filename){
  const file=path.resolve(__dirname,filename),buffer=fs.readFileSync(file);
  inputs.push({file:relative(file),sha256:hash(buffer)});
  return buffer.toString('utf8').replace(/\r\n?/g,'\n').trimEnd();
}
function file(name,data){
  const p=path.join(out,name);
  if(data!=null){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);}
  const raw=fs.readFileSync(p);
  output.push({file:name,bytes:raw.length,sha256:hash(raw)});
  return output.at(-1);
}

read('build.cjs');
// Reuse verified older assets. Repack only files included in the current manifest.
function copyAsset(name,digest){
  const asset=file(name);
  if(asset.sha256!==digest)throw Error('Unexpected existing asset: '+name);
  return asset;
}
const {assets}=JSON.parse(read('../../../artifacts/bridge-v73/tt-art.json'));
const sound=JSON.parse(read('../../../artifacts/bridge-v73/tt-audio.json'));
const art={}, staged={};
const repacked=require('./fleet-pack.cjs')(project);
read('fleet-pack.cjs');read('palette.cjs');
for(const [id,m] of Object.entries(repacked)){
  checkSource(m.source,m.sourceSha256);
  staged[m.file]=m.data;
  art[id]={file:m.file,width:m.width,height:m.height,sourceWidth:m.sourceWidth,sourceHeight:m.sourceHeight};
}
function checkSource(file,sha256){
  if(hash(fs.readFileSync(path.join(project,file)))!==sha256)throw Error('Source changed: '+file);
  inputs.push({file,sha256});
}
for(const id of 'finds neighbors hall rostrum tools objects bench town goods dusk pots faceA faceB lane front screening'.split(' ')){
  if(repacked[id])continue;
  const m=assets[id];
  if(!m||!/^art\/\w+\.(jpg|png)$/.test(m.file)||copyAsset(m.file,m.sha256).sha256!==m.sha256)throw Error('Invalid art: '+id);
  checkSource(m.source,m.sourceSha256);
  art[id]={file:m.file,width:m.width,height:m.height,sourceWidth:m.sourceWidth,sourceHeight:m.sourceHeight};
}
for(const input of sound.inputs)checkSource(input.file,input.sha256);
for(const m of sound.output){
  if(!/^sfx\/[\w-]+\.mp3$/.test(m.file)||copyAsset(m.file,m.sha256).sha256!==m.sha256)throw Error('Invalid audio: '+m.file);
}
function between(s,start,end,newText){
  const i=s.indexOf(start),j=s.indexOf(end,i+start.length);
  if(i<0||j<0)throw Error('Bridge host hook missing: '+start);
  return s.slice(0,i)+newText+s.slice(j);
}
function rules(file){
  return read(file).replace(/typeof module\s*!==\s*'undefined'\s*\?\s*require\('[^']+'\)\s*:\s*/g,'')
    .replace(/^if\s*\(typeof module.*module\.exports.*$/gm,'')
    .replace(/\b(a|s\.rows)\.at\(-1\)/g,'$1[$1.length-1]');
}
function render(s){
  return s.replaceAll("document.createElement('canvas')","host.buffer()")
    .replace(/\b(ctx|p|a|c|dirt)\.drawImage\(/g,'paintAsset($1,')
    .replace(/\b(ctx|c)\.ellipse\(/g,'ovalPath($1,')
    .replaceAll('new Path2D()','new ShopPath()')
    .replace(/\bc\.(clip|stroke|fill)\((outer|body|cap)(?:,'evenodd')?\)/g,"$2.draw(c,'$1')")
    .replaceAll('ctx.setLineDash(', 'ctx.setLineDash && ctx.setLineDash(')
    .replace(/#([a-f\d]{6})([a-f\d]{2})\b/gi,(_,rgb,a)=>{
      const n=parseInt(rgb,16);
      return 'rgba('+[n>>16,(n>>8)&255,n&255,+(parseInt(a,16)/255).toFixed(4)].join(',')+')';
    });
}
let model=read('../../atelier/model.js')
  // Cut the bore in the opposite winding so hosts without an even-odd overload preserve the hole.
  .replace('cap.arc(0,boreY,32,0,2*PI);','cap.arc(0,boreY,32,0,-2*PI,true);')
  .replace('outer.ellipse(-thick,dy+boreY,xScale*32,32,0,-b,b);','outer.ellipse(thick,dy+boreY,xScale*32,32,0,PI+b,PI-b,true);')
  .replace('outer.ellipse(thick,dy+boreY,xScale*32,32,0,PI-b,PI+b);','outer.ellipse(-thick,dy+boreY,xScale*32,32,0,b,-b,true);')
  .replace("    return buf.getContext('2d');","    const g=buf.getContext('2d');planes.set(g,buf);return g;")
  .replace('  function plane(){','  const planes=new Map();\n  function plane(){')
  .replaceAll('p.canvas','planes.get(p)').replaceAll('projected.canvas','planes.get(projected)');

const singleHost=between(read('../../dealer/tt/runtime.js'),'  function play(notes,enabled)','  function load(key)','')
  .replace('bind,play,load','bind,load')
  .replace('active=null, music=null, touch=null','active=null, touch=null')
  .replace('      if(music){try{music.stop();}catch(_){}}','')
  .replace('if(tt.onShow)tt.onShow(()=>','services.bind(()=>')
  .replace("warning.textContent='图片未载入，请重新进入'","if(!m.file.startsWith('breakfast/'))warning.textContent='图片未载入，请重新进入'")
  .replace('Math.min(886','Math.min(880');
const runtime=between(singleHost,'  function dispatch(name,event){','  function bind(hide,show){',read('pointers.js')+'\n');
const shopFiles=['service-config.js','ads.js','purchase.js','services.js'].map(f=>read('../../bridge/tt/'+f));
const initServices='const services=createShopServices(tt,SHOP_CONFIG);';
const modules=['../../town/rules.js','../../week/week.js','../../bridge/bridge.js','../wharf.js','../empire.js','../business.js','../ranks.js','../guild.js'].map(rules).join('\n').replace('...bids.flat()','...[].concat(...bids)');
const audio=read('../../spring/tt/audio.js');
let ui=read('../play.js')
  .replace('  // SPRING_PAINTER',()=>read('../../spring/painter.js'))
  .replace('  // SPRING_AMBIENCE',()=>read('../../spring/ambience.js'))
  .replace('  // BRIDGE_SCENES',()=>read('../scenes.js'))
  .replace('  // RIVER_MAP',()=>read('../street.js'))
  .replace('  // WHARF_SCENES',()=>read('../voyage.js'))
  .replace('  // MARKET_SCENES',()=>read('../market-scenes.js'))
  .replace('  // DISTRICTS',()=>read('../world.js'))
  .replace('  // GROWTH_UI',()=>['walkers','fleet','cart','daylight','opening','wish-art','wishes','road','bloom','handover','staffing','d10','service','watch','living','growth','themes','floor','shop-ui','dispatch','freight-ui','convoy-ui','league-ui'].map(f=>read('../'+f+'.js')).join('\n'))
  .replace('  // GUILD_UI',()=>read('../guild-ui.js')+'\n'+read('../route-ui.js'))
  .replace('  // RANKS_UI',()=>read('../rank-ui.js'))
  .replace('  // COUNTERS',()=>read('../counters.js')+'\n'+read('../breakfast.js'))
  .replace('  // WORKBENCH',()=>read('../workbench.js'))
  .replace('  // WAYFINDER',()=>read('../guide.js'))
  .replace('  // BRIDGE_INPUT',()=>read('../../bridge/input.js'));
read('../a1/compose.cjs');
ui=require('../a1/compose.cjs')(ui,name=>read('../'+name+'.js'),{native:true})
  // Native-only UI: keep all Douyin calls and configuration out of the offline HTML.
  .replace('  function settings(){',()=>read('../../bridge/tt/services-ui.js')
    .replace('map&&trial','map').replace('importable||','').replaceAll('!trial','true')
    .replace('91,y+461,208,46','91,y+449,208,46')+'\n  function settings(){')
  .replace("      button('resume',184,y+362", "      perksBook(y);\n      button('resume',184,y+362")
  .replace("    if(modal==='photo'){hits=[];", "    perksHome();\n    if(modal==='perks')perksPanel();\n    else if(modal==='photo'){hits=[];")
  .replace("  function act(id){","  function act(id){\n    if(perksAction(id))return;")
  .replace("const reserveService=()=>false;", "const reserveService=()=>s.stage==='buy'&&perksAvailable(services.status());")
  .replace("    const x=map?11:tv?103:239,y=map?58:70;", "    if(introOrder()&&buy){rounded(327,69,54,58,14,green,gold,1.4);tool(9,354,86,35);text('服务',354,114,14,paper,48);target('perks',324,68,60,60);return;}\n    const x=map?11:tv?103:239,y=map?58:70;")
  .replace("document.querySelector('canvas')",'host.buffer()')
  .replace('const files=TownFiles','const files=ART')
  .replace("matchMedia('(prefers-reduced-motion: reduce)').matches",'false')
  .replaceAll('localStorage.setItem','host.save').replaceAll('localStorage.getItem','host.load')
  .replaceAll('performance.now()','Date.now()')
  .replaceAll('document.hidden','host.hidden')
  .replaceAll('cancelAnimationFrame(','host.stop(').replaceAll('requestAnimationFrame(','host.frame(')
  .replaceAll('canvas.addEventListener(','host.on(')
  .replaceAll('canvas.setPointerCapture(e.pointerId);','')
  .replace("    canvas.style.cursor=hit(xy)?'pointer':'default';",'')
  .replace("ctx.filter='grayscale(.95)';",'')
  .replace("ctx.filter='grayscale(.8) brightness(.53)';",'ctx.globalAlpha=.4;')
  .replace("ctx.filter='grayscale(.64) brightness(.72)';","ctx.fillStyle='#182219';ctx.fillRect(0,y,390,mh+2);ctx.globalAlpha=fade*.51;")
  .replace('host.stop(raf);render();','host.stop(raf);render();if(ready&&!host.hidden)host.present(canvas);');
ui=between(ui,'    const cs=getComputedStyle','    releaseTouches();constrainCamera();pressed=null;syncParcel();nextFrame();',
  '    H=host.fit(canvas);scale=canvas.width/W;\n');
ui=between(ui,'    const r=canvas.getBoundingClientRect();','\n  }',
  '    const v=host.view;\n    return [(ev.clientX-v.x)*W/v.w,(ev.clientY-v.y)*H/v.h];');
if(!ui.includes('function sheetTop(')||!ui.includes('let sheetOrigin='))throw Error('Missing confirmation guard');
ui=between(ui,"  document.addEventListener('visibilitychange'",'    const {seed,...visible}=s;',
  '  host.bind(()=>{keepKitchen();syncParcel();releaseTouches();pressed=null;music.pause();host.stop(raf);},()=>{music.resume();fit();});\n'+
  '  function inspectWeek(){\n    const {x,y,w}=host.view,frame={x,y,scale:w/W};\n')
  .replace('...visible,ready,muted,hits','...visible,frame,ready,muted,hits');
ui=between(ui,'  const entries=Object.entries(files)', '\n})();',[
  '  const ids=Object.keys(ART).filter(id=>!breakfastFiles.includes(id));',
  '  let left=ids.length;',
  '  fit();',
  "  host.warning.textContent='正在整理柜台…';host.present(canvas);",
  '  for(const id of ids)host.image(id,asset=>{',
  '    if(!asset){host.present(canvas);return;}',
  '    sprites[id]=asset;',
  "    if(--left===0){host.warning.textContent='';ready=true;fit();requestBreakfast();}",
  '  });'
].join('\n'));
for(const f of ['wharf/bloom.js','wharf/service.js','wharf/road.js','wharf/watch.js','wharf/wishes.js','wharf/wish-art.js','wharf/opening.js','wharf/cart.js','wharf/daylight.js','wharf/living.js','wharf/convoy-ui.js','wharf/dispatch.js','wharf/freight-ui.js','wharf/shop-ui.js','wharf/themes.js','wharf/floor.js','wharf/league-ui.js','wharf/walkers.js','wharf/fleet.js','wharf/growth.js','spring/painter.js','spring/ambience.js','wharf/scenes.js','bridge/input.js','wharf/street.js','wharf/voyage.js','wharf/market-scenes.js','wharf/world.js','wharf/counters.js','wharf/breakfast.js','wharf/rank-ui.js','wharf/guild-ui.js','wharf/route-ui.js','wharf/workbench.js','wharf/guide.js']){
  if(!inputs.some(i=>i.file==='preview/'+f))throw Error('Missing inline module: '+f);
}
if(!ui.includes('host.present(canvas)')||!ui.includes('frame,ready,muted,hits'))throw Error('Missing host hooks');
for(const hook of ['perksHome();','perksBook(y);','if(perksAction(id))','services.observe(']){
  if(!ui.includes(hook))throw Error('Missing platform hook: '+hook);
}
if(!runtime.includes('services.bind(')||runtime.includes('tt.onShow('))throw Error('Unexpected listener');
// Scope-aware identifier shortening keeps both rule engines in one local package.
const binary=process.env.ESBUILD_BINARY_PATH||'esbuild';
const compress=(text,keepNames=false)=>require('node:child_process').execFileSync(binary,[
  ...(keepNames?[]:['--minify-syntax','--minify-identifiers']),'--minify-whitespace','--charset=utf8','--target=esnext','--legal-comments=inline'
],{input:text,encoding:'utf8',windowsHide:true,maxBuffer:2e6});
// Minify inside the private closure, including shared drawing helpers.
// Retain the local inspector name without publishing any global test interface.
const body=render(ui).trim().match(/^'use strict';\s*\(\(\) => \{([\s\S]*)\}\)\(\);$/);
if(!body)throw Error('Unexpected UI closure');
const scene=compress('(()=>{'+body[1].replace('function inspectWeek(){','function inspectWeek(){/*!local-observer*/')+'})();')
  .replace(/function [\w$]+\(\)\{\s*\/\*!local-observer\*\//,'function inspectWeek(){');
const code=["(function(tt){","'use strict';",compress(shopFiles.join('\n'),true),initServices,'const ART='+JSON.stringify(art)+';',compress(runtime),
  compress(modules),compress(render(model)),compress(audio),scene,'})(tt);',''].join('\n');
if((code.match(/function inspectWeek\(\)\{/g)||[]).length!==1)
  throw Error('Missing private Week inspection hook');
if(!ui.includes("key='hejie-continuous-a1'")||!ui.includes('host.save(key,')||
   !ui.includes('host.load(key)')||!ui.includes('restoreKitchen(data,restored)')||
   !ui.includes('keepKitchen();syncParcel();')||!ui.includes('game=RiverGuild')||
   /hejie-(continuous-v100|guild-v78|business-v76|ranks-v77)|directKitchen|a1-quick|a1-full|localStorage|document\.|window\./.test(code))
  throw Error('Expected only the production A1 slot and native storage');
new (require('node:vm').Script)(code);
const config=JSON.parse(read('project.config.json'));
if(config.appid!=='tt8d33fb8e134b849102'||config.compileType!=='game')throw Error('Wrong project');

const json=o=>JSON.stringify(o,null,2)+'\n';
for(const api of ['loadSubpackage','checkScene','navigateToScene','onShow','checkShortcut','addShortcut','requestSubscribeMessage',
  'createRewardedVideoAd','createInterstitialAd','requestGamePayment']){
  if(!code.includes('tt.'+api+'('))throw Error('Missing native call: '+api);
}
const entries={'game.js':code,'game.json':json({deviceOrientation:'portrait',showStatusBar:false,
    subPackages:[{name:'breakfast',root:'breakfast/'}]}),
  'breakfast/game.js':"'use strict';\n", 'project.config.json':json(config)};
const all={...staged,...entries};
const parts=Object.entries(all).filter(([file])=>file.startsWith('breakfast/'));
if(parts.length!==4)throw Error('Expected three kitchen sprites and a package entry');
const subBytes=parts.reduce((n,[,text])=>n+Buffer.byteLength(text),0);
const size=output.reduce((n,a)=>n+a.bytes,0)+Object.values(all).reduce((n,text)=>n+Buffer.byteLength(text),0);
const mainBytes=size-subBytes;
if(mainBytes>3.9*1024*1024)throw Error('Main package exceeds 3.9 MiB: '+mainBytes);
if(subBytes>1024*1024||size>5*1024*1024)throw Error('Breakfast package exceeds local budget: '+subBytes);
for(const [name,contents] of Object.entries({...staged,...entries}))file(name,contents);
fs.writeFileSync(path.join(reports,'tt-landscapes.json'),json(Object.fromEntries(Object.entries(repacked).map(([id,{data,...m}])=>[id,m]))));
const manifest={type:'douyin-local-v101-a1',mainBytes,subBytes,inputs,output,bytes:output.reduce((n,v)=>n+v.bytes,0)};
fs.writeFileSync(path.join(reports,'tt-build.json'),json(manifest));
console.log(path.join(out,'game.js'),output.length,'files',manifest.bytes,'bytes', {mainBytes,subBytes});
