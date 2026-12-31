'use strict';
// Prepare JPEGs in memory so the size check runs before any IDE files change.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const run=(exe,args,input)=>execFileSync(exe,args,{input,windowsHide:true,maxBuffer:24*1024*1024});
const probe=b=>JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
  'stream=width,height,codec_name','-of','json','pipe:0'],b)).streams[0];

module.exports=function scenery(root){
  const pack={};
  const specs={
    // Retain the complete 852 × 1846 illustration. Only the two transparent
    // sheets use the palette encoder. These three files ship together.
    stoveRoom:['preview/wharf/a1/room.png',852,3],
    hearthArt:['preview/wharf/a1/breakfast-atlas.png',800,256],
    afu:['preview/wharf/a1/afu.png',352,256],
    front:['preview/bridge/art/front.png',628,11],
    lane:['douyin-v6/art/lane.jpg',616,11],
    bench:['douyin-v6/art/bench.jpg',660,10],
    rostrum:['douyin-v6/art/rostrum.jpg',566,11],
    town:['preview/week/style-study/art/street.png',555,12],
    dusk:['preview/week/art/dusk.png',552,14],
    screening:['preview/bridge-story/art/screening.png',668,11],
    hall:['preview/week/style-study/art/shop.png',690,10],
    east:['preview/wharf/art/east.png',517,12],
    hills:['preview/wharf/art/hills.png',491,13],
    world:['preview/wharf/art/banks.png',1024,8],
    harbor:['preview/wharf/art/harbor.png',526,10],
    market:['preview/wharf/art/market.png',990,180],
    farmsteads:['preview/wharf/art/farmsteads.png',812,160],
    workshops:['preview/wharf/art/workshops.png',802,152],
    objects:['douyin-v6/art/objects.png',734,206],
    tools:['douyin-v6/art/tools.png',696,206],
    finds:['douyin-v6/art/finds.png',906,226],
    neighbors:['douyin-v6/art/neighbors.png',968,240],
    interior:['preview/wharf/art/interior.png',656,8],
    gear:['preview/wharf/art/gear.png',744,208],
    faceA:['preview/pavilion/art/objects.png',900,218],
    faceB:['preview/atelier/art/reverse.png',1464,230],
    goods:['preview/town/art/goods.png',820,218],
    pots:['preview/week/art/pots.png',766,214],
    merchants:['preview/wharf/art/merchants.png',684,256]
  };
  for(const [key,[source,width,quality]] of Object.entries(specs)){
    const raw=fs.readFileSync(path.join(root,source)),src=probe(raw);
    const height=2*Math.round(width*src.height/src.width/2);
    const png=quality>31;
    const breakfast=['stoveRoom','hearthArt','afu'].includes(key);
    const full=breakfast||['world','market','farmsteads','workshops'].includes(key);
    const enc=png?require('./palette.cjs')(raw,width,height,quality,full):null;
    const data=png?enc.data:run('ffmpeg',['-v','error','-threads','1','-filter_threads','1','-i','pipe:0','-vf',
      'scale='+width+':'+height+':flags=lanczos,format=yuvj420p','-q:v',String(quality),
      '-c:v','mjpeg','-trellis','1','-f','image2pipe','pipe:1'],raw);
    const output=probe(data);
    if(output.width!==width||output.height!==height||output.codec_name!==(png?'png':'mjpeg'))throw Error('Image mismatch: '+key);
    pack[key]={file:(breakfast?'breakfast/':'')+'art/'+key+(png?'.png':'.jpg'),alpha:enc?.alpha,bytes:data.length,source,width,height,quality,full,
      sourceHeight:src.height,sourceWidth:src.width,sourceSha256:sha(raw),sha256:sha(data),data};
  }
  return pack;
};
if(require.main===module){
  const cuts=module.exports(path.resolve(__dirname,'../../..'));
  console.table(Object.fromEntries(Object.entries(cuts).map(([k,v])=>[k,v.bytes])));
  console.log('total',Object.values(cuts).reduce((n,v)=>n+v.bytes,0));
}
