  // Sprite coordinates in original pixels. Baselines stay fixed across the three renovations.
  const facades={
    bun:['market',.405,[54,101,280,248],[403,26,277,321],[755,10,283,333]],
    tea:['market',.631,[47,450,287,255],[395,386,278,316],[748,374,306,328]],
    noodle:['market',.407,[49,802,286,266],[394,740,286,326],[745,724,300,339]],
    flower:['market',.443,[50,1187,287,238],[387,1116,292,315],[737,1092,311,335]],
    wheat:['farmsteads',.172,[26,129,354,271],[435,58,367,340],[868,12,362,386]],
    milk:['farmsteads',.205,[26,528,351,287],[433,471,365,343],[860,430,369,383]],
    fruit:['farmsteads',.217,[25,948,356,284],[434,879,342,353],[858,841,362,395]],
    camera:['workshops',.621,[33,125,334,281],[438,50,344,352],[858,12,364,389]],
    robot:['workshops',.902,[37,504,333,307],[436,436,345,372],[855,410,361,398]],
    shop:['workshops',.891,[38,926,330,312],[433,854,348,385],[852,828,370,410]]
  };
  const occupiedLevel=id=>s.business.levels[id]||0;
  const levelCaption=(id,n)=>n===1?'一层小铺':n===2?'二层商楼':
    ['bun','noodle','tea'].includes(id)?'三层酒楼':'三层商阁';
  // 220 units from left eave to right eave, anchored to the shop sill.
  function bunCounter(n,x,foot,w){
    if(w<58)return;
    const busy=s.milestones.breakfast,staff=!!s.business.staff.bun;
    const timber='#67341e';
    trans(x-w*.06,foot,0,()=>{
      ctx.scale(w/220,w/220);
      if(!n){
        rounded(-63,-73,126,63,3,'#603621',timber,2);
        for(let j=0;j<8;j++){
          const a=-61+j*15.4;
          rounded(a,-71,14,59,1,grad(-71,60,'#72361b','#bc6933'),timber,1);
          line([[a+3,-50],[a+3,-16]],'#f7ba664f',1.7);
        }
        for(const d of [-1,1]){
          rounded(49*d-10,-30,21,6,2,timber);
          circle(44*d,-27,1.7,gold);
          circle(d*8,-23,4,null,'#eeb264',2);
        }
        // Rolled canvas exposes the shuttered entrance.
        for(let j=0;j<13;j++)rounded(-80+j*12,-73,12.4,14,3,j%2?'#eed9ac':'#9a4026','#7e3f21',.9);
        if(w>106)sign(0,-42,84,28,'待接手',16,green);
      }else if(n===1){
        glow(-18,-38,busy?47:30,busy?'#ffac3373':'#ffce6a40');
        if(staff){
          ctx.save();
          ctx.beginPath();ctx.rect(-53,-81,106,52);ctx.clip();
          drawWalker(6,10,-11,51,stamp,quiet,1,false);
          ctx.restore();
          rounded(-21,-30,55,7,2,'#b26732',timber,1.3);
          line([[-20,-29],[32,-29]],'#ffd47d',2);
        }
      }
    });
  }
  function facade(id,n,x,foot,maxW,maxH,opening=1){
    const sheet=facades[id],art=sprites[sheet[0]];
    const [l,t,sw,sh]=sheet[Math.max(n,1)+1];
    const k=Math.min(maxW/sw,maxH/sh),w=k*sw,h=k*sh;
    oval(x+w*.078,foot+h*.012,w*.49,h*.076,'#68371d3d');
    oval(x,foot-h*.024,w*.49,h*.073,'#75431749');
    oval(x,foot-h*.024,w*.387,h*.05,'#48270f55');
    ctx.save();
    if(opening<1){
      ctx.beginPath();ctx.rect(x-w*.55,foot-h*opening,w*1.1,h*opening+3);ctx.clip();
    }
    const d=2;
    // The original sheet includes a puff of steam in its first roof sign.
    // Reveal it only once this counter has actually served breakfast.
    if(id==='bun'&&n<=1&&!s.milestones.breakfast){
      const a=x-w/2,b=foot-h;
      ctx.beginPath();ctx.moveTo(a-2,b-2);
      for(const [u,v] of [[159,-3],[159,37],[172,52],[194,57],[283,57],[283,251],[-3,251]])
        ctx.lineTo(a+u*k,b+v*k);
      ctx.clip();
    }
    if(!n&&id==='tea')ctx.globalAlpha*=.82;
    ctx.drawImage(art,l-d,t-d,sw+d*2,sh+d*2,x-w/2-d*k,foot-h-d*k,w+d*k*2,h+d*k*2);
    ctx.restore();
    if(id==='bun'&&opening===1)bunCounter(n,x,foot,w);
    if(!n&&id==='tea'&&w>106&&x>40&&x<W-40&&foot-h*.21>topEdge+67&&foot-h*.21<groundEnd()-16){
      const yy=foot-h*.21;
      for(const k of [-1,1])trans(x,yy,k*.23,()=>{
        rounded(-w*.3,-6,w*.6,13,3,'#ac7545','#633821',1.5);
        for(const m of [-1,1])circle(m*w*.25,0,2,ink);
      });
      sign(x,yy,70,27,'待接手',14,'#6c4025');
    }
    if(n&&id==='bun'&&s.milestones.breakfast&&w>65&&opening===1){
      for(let i=0;i<3;i++){
        const p=((quiet?.17:stamp/2100)+i/3)%1;
        ctx.save();ctx.globalAlpha=.72*(1-p);
        const a=x+(8+11*i)*w/220,b=foot-h*.86-p*h*.19;
        ctx.translate(a,b);ctx.scale(w/220,w/220);ctx.translate(-a,-b);
        ctx.beginPath();ctx.moveTo(a,b);
        ctx.bezierCurveTo(a-13,b-8,a+10,b-13,a-1,b-26);
        ctx.strokeStyle=paper;ctx.lineWidth=3.7;ctx.stroke();ctx.restore();
      }
    }
    if(id==='bun'&&n>0&&w>=70)shopKeepsake(id,x,foot,w);
    return {w,h};
  }
  function streetTraffic(id,n){
    if(!n)return 0;
    const c=s.guild,active=s.milestones.ownSites.includes(id)||!!s.business.staff[id];
    if(!active&&n===1)return 0;
    return Math.min(7,n+(s.business.staff[id]?1:0)+(c.helpers[id]||0)+(c.posts.includes(id)?1:0)+(c.completed>=3?1:0));
  }
  function shopQueue(id,n,cx,feet,h,limit){
    const cnt=Math.min(streetTraffic(id,n),limit);
    if(!cnt)return;
    const start=game.businessSites.indexOf(id)*3;
    const index=game.businessSites.indexOf(id);
    if(h>16||focus===id||promenade)townSale(id,cx,feet,h,start,index);
    for(let i=h>16||focus===id||promenade?1:0;i<cnt;i++){
      const pos=i===0?-.32:Math.ceil(i/2)*(i%2?1:-1);
      const x=cx+pos*h*.68;
      let who=(start+i)%8;
      if(who===3)who=7;
      const p=quiet?1:clamp((stamp-(fx?.time||0)-i*60)/780);
      const walkIn=fx?.delivered===id&&p<1;
      drawWalker(who,x+(walkIn?(1-ease(p))*h*.53:0),feet+Math.cos(i*4)*h*.055,h*(.95+.045*(i%3)),stamp,quiet,pos<=0?1:-1,walkIn);
    }
  }
  function streetView(g){
    const {x,z}=camera,w=W*z,h=mapHeight(z),top=worldTop(),base=groundEnd();
    // Keep the atlas grid stable at rest without interfering with smooth scrolling.
    if('imageSmoothingEnabled' in ctx)ctx.imageSmoothingEnabled=true;
    if('imageSmoothingQuality' in ctx)ctx.imageSmoothingQuality='high';
    const snap=v=>Math.round(v*scale)/scale;
    const atRest=!flight&&!pinching&&!pressed?.pan;
    ctx.drawImage(sprites.world,atRest?snap(x):x,atRest?snap(top):top,w,h);
    // Ease contrast on distant orchards and grade the bank in warm morning light.
    const far=grad(topEdge,landHeight()*.6,'#ffefc570','#ffefc500');
    rounded(0,topEdge,W,landHeight(),0,far);
    if(focus){
      rounded(0,topEdge,W,landHeight(),0,'#244f3926');
      const [dx,dy]=pointOf(focus);
      glow(dx,dy,174,'#fff3b76b');
    }
    // The channel between the bridge and the lower piers is open water.
    ctx.save();ctx.globalAlpha*=.68;
    riverBlossoms(atRest?snap(x):x,atRest?snap(top):top,w,h);
    ctx.restore();
    if(mapInset(z)>0)rounded(0,topEdge,W,mapInset(z)+1,0,'#205446');
    const [dx,dy]=pointOf('dock');
    if(dx+w*.23>0&&dx-w*.23<W&&dy+h*.083>topEdge&&dy-h*.10<base){
      liveHarbor(dx,dy,w,h,g);
    }
    if(promenade||g.rate)riverSkiff(x,top,w,h);
    const buildings=[];
    for(const id of ['wheat','milk','fruit','bun','noodle','flower','tea','camera','robot','shop']){
      const [u]=pointOf(id),vFoot=top+facades[id][1]*h,level=occupiedLevel(id);
      const cx=atRest?snap(u):u,foot=atRest?snap(vFoot):vFoot;
      if(cx+w*.167<0||cx-w*.167>W||foot+h*.052<topEdge||foot-h*.212>base)continue;
      const active=focus===id;
      const width=w*[.215,.236,.265,.289][level];
      const height=Math.min(h*[.142,.153,.175,.192][level],foot-top-5);
      const v=facade(id,level,cx,foot,width,height);
      buildings.push({id,cx,foot,w:v.w,h:v.h,level});
      if(level){
        const manager=g.sites.find(a=>a.id===id)?.manager;
        if(manager>=0&&v.w>110&&(id==='bun'||id==='tea')){
          const pair=id==='bun'&&s.business.staff.bun;
          const left=cx-v.w*(pair?.166:.095);
          const size=v.w*.166,ledge=foot-v.w*.139;
          chiefFigure(manager,left,ledge,size);
          rounded(left-size*.55,ledge-1,size*1.1,6,2,'#aa5b21','#66321c',1.3);
          line([[left-size*.52,ledge],[left+size*.52,ledge]],'#ffce75',1.5);
        }
        const ht=clamp(v.w*.18,13,48);
        shopQueue(id,level,cx,foot+ht*.42,ht,active?5:z>1.48?3:2);
      }
    }
    // The carrier crosses behind the wagon and the front railing.
    if(promenade||g.rate){
      const p=quiet?.56:(streetTime/14200)%2;
      const u=.345+.346*(p<1?p:2-p),a=u*1024-532;
      const dx=x+w*u,dy=top+h*(bridgeRoad(a)-6)/1536;
      if(dx>-44&&dx<W+44&&dy>topEdge&&dy<base+58)
        drawWalker(3,dx,dy,Math.min(w*.057,h*.044),stamp,quiet,p<1?1:-1,true);
    }
    deliveryLane(x,top,w,h,g,false);
    if(promenade||g.sites.length>=2)deliveryLane(x,top,w,h,g,true);
    const flow=Math.min(6,(promenade?3:0)+g.sites.filter(p=>p.active).length+Math.floor(g.completed/3));
    const lanes=[[.36,.631,.634,0],[.145,.345,.423,0],[.65,.90,.645,0],[.42,.58,.462,0],[.08,.365,.922,0],[.64,.883,.915,0]];
    for(let i=0;i<flow;i++){
      if((i===0||i===1)&&(promenade||g.rate))continue;
      const [a,b,c]=lanes[i];
      const u=quiet?.32+i*.05:(stamp/(13300+i*1500)+.5+i*.34)%2;
      const f=u<1?u:2-u,px=x+w*(a+(b-a)*f);
      const py=top+h*(c-(i===0?.041:.007)*Math.sin(Math.PI*f));
      if(px>-40&&px<430&&py>=topEdge&&py<base+62)
        drawWalker([3,5,0,2,6,4][i],px,py,Math.min(w*.052,h*.042),stamp,quiet,u<1?1:-1,true);
    }
    bankRail(atRest?snap(x):x,atRest?snap(top):top,w,h);
    riverLight(x,top,w,h,streetPhase,buildings);
    harborLabel();
    if(!promenade)for(const b of buildings){
      if(!b.level||focus===b.id)continue;
      const mark=g.sites.find(a=>a.id===b.id);
      if(!focus&&mark?.active){
        const ax=b.cx,ay=b.foot+5;
        rounded(ax-31,ay-11,62,22,11,'#10382cf5','#ffeda4',1);
        if(mark.manager>=0)chiefPortrait(mark.manager,ax-21,ay,24);
        else token(ax-20,ay,7.5);
        text('+'+mark.rate,ax+8,ay,14,paper,39);
      }else circle(b.cx-b.w*.32,b.foot-b.h*.52,6.5,green,gold,1.5);
    }
    return buildings;
  }
  function shopLandscape(id,x,y,w,h,anchor=.91,minWidth=425){
    const [u]=sitesXY[id],foot=facades[id][1],a=sprites.world;
    const sw=Math.min(665,Math.max(minWidth,w/h*310)),sh=sw*h/w;
    const left=clamp(u*1024-sw*.5,0,1024-sw),top=clamp(foot*1536-sh*anchor,0,1536-sh);
    ctx.drawImage(a,left,top,sw,sh,x,y,w,h);
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    bankRail(x-left*w/sw,y-top*h/sh,1024*w/sw,1536*h/sh);
    ctx.restore();
    if(h>345)riverBlossoms(x-left*w/sw,y-top*h/sh,1024*w/sw,1536*h/sh);
  }
  function ribbonBurst(x,y,w,h,p){
    if(quiet||p>=1)return;
    ctx.save();ctx.globalAlpha=clamp(4*(1-p));
    for(let j=0;j<27;j++){
      const f=(p+j%3*.04),a=x+(j%2?-1:1)*w*(.2+(.12+j%6*.057)*f);
      const b=y-h*(.06+(.72+(j%7)*.087)*Math.sin(Math.PI*f*.88))+.12*h*f*f;
      trans(a,b,f*(5+j%6)+j,()=>rounded(-2,-5,5,10,1,[gold,rust,'#fff1aa','#1b9d82'][j%4]));
    }
    ctx.restore();
  }
  function storefrontArt(id,x,y,w,h,kind='card',level=occupiedLevel(id)){
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    const hero=kind==='hero',counter=kind==='counter',board=kind==='guild',pair=kind==='pair';
    const size=level===3?1:level===2?.89:.77;
    const mw=pair?w*.93:w*(hero?.86:board?.68:.72)*size;
    const mh=pair?Math.max(48,h-74):h*(hero?.785:counter?.665:board?.68:.837)*size;
    const cx=x+w*(board?.46:.5);
    let feet=y+h*(hero?.85:board?.81:counter?.87:.93);
    if(pair){
      const [,,sw,sh]=facades[id][Math.max(level,1)+1];
      feet=y+(h+Math.min(mh,mw*sh/sw)+10)/2;
      shopLandscape(id,x,y,w,h,(feet-y)/h,300);
      rounded(x,y,w,h,0,grad(y,h*.62,'#ffedc588','#ffedc500'));
    }else shopLandscape(id,x,y,w,h);
    const construction=counter&&/^up[A-Z]/.test(fx?.id)&&age()<1640;
    if(construction){
      const t=age()/1640;
      if(t<.56){
        ctx.save();ctx.globalAlpha=clamp(1-(t-.20)/.36);
        facade(id,level-1,cx,feet,mw*.9,mh*.85);
        ctx.restore();
      }
      const k=ease(clamp((t-.18)/.5));
      if(k>0)facade(id,level,cx,feet,mw,mh,k);
      if(t<.69){
        const by=feet-mh*k;
        for(let j=0;j<10;j++){
          const px=cx+mw*(j/9-.5),py=by+Math.sin(j*1.7)*7;
          glow(px,py,23,'#fff9c379');star(px,py,5+3*Math.cos(j+t*31));
        }
      }
      if(t>.38)ribbonBurst(cx,feet,mw,mh,(t-.38)/.62);
    }else facade(id,level,cx,feet,mw,mh);
    if(counter||hero||board){
      const ht=Math.min(w*.141,h*.18);
      shopQueue(id,level,cx,feet+ht*.52,ht,board?3:7);
    }
    ctx.restore();
  }
  let inspectLevel=1,portReturn='';
  function growthAction(id){
    if(id==='growView'&&!modal&&s.stage==='crafts'){
      inspectLevel=Math.max(shopNow().level,1);modal='facade';
    }else if(modal==='facade'&&/^tier[123]$/.test(id)){
      inspectLevel=Number(id.slice(-1));
    }else if(modal==='facade'&&id==='growthPlan'){
      const shop=shopNow();
      if(!shop.action||!shop.eligible)return true;
      contractId=shop.action;modal='contract';
    }else if(id==='fleetView'&&s.stage==='map'&&(!modal||modal==='routes')){
      portReturn=modal;modal='fleet';
    }else if(id==='returnPort'&&modal==='fleet')modal=portReturn;
    else if(id==='sailPlan'&&modal==='fleet'){
      const g=game.guild(s);
      if(!g.rate){modal='';manual=false;frameSite('bun');}
      else{
        if(!portReturn){
          const m=g.people.find(p=>p.site);
          pickStore(g,m?.site||g.sites.find(a=>a.active).id);
        }
        modal='routes';
      }
    }else if(id==='closeFront'&&modal==='facade')modal='';
    else return false;
    music.cue('tap');guard=now()+215;nextFrame();return true;
  }
  function compareBuild(shop,cy){
    const l=shop.level,id=shop.id;
    for(let i=0;i<2;i++){
      const x=110+i*170;
      ctx.save();
      rounded(x-72,cy-61,145,119,12);ctx.clip();
      storefrontArt(id,x-72,cy-61,145,119,'card',l+i);
      ctx.restore();
    }
    circle(195,cy,19,green,'#ffd77d',2);
    line([[186,cy],[204,cy],[198,cy-6]],paper,3);
    line([[204,cy],[198,cy+6]],paper,3);
  }
  function facadePage(){
    const a=shopNow(),id=a.id,lv=inspectLevel,y=H-268;
    const state={...s,business:{...s.business,levels:{...s.business.levels,[id]:lv}}};
    const stage=game.business(state,id);
    const rate=game.guild(state).sites.find(v=>v.id===id)?.rate||0;
    const actual=lv===a.level;
    storefrontArt(id,0,5,W,y+7,'hero',lv);
    rounded(0,0,W,80,0,grad(0,80,'#0c382f','#16372200'));
    sign(199,34,156,40,a.name+' · '+lv+'级',18);
    button('closeFront',10,10,94,50,'回店','beige',-1,17);
    rounded(293,12,86,40,19,actual?green:rust,'#ffdf91',1.6);
    text(actual?'当前':'预览',336,32,16,paper,76);
    shade(8,-3,()=>rounded(-1,y,392,305,20,grad(y,270,'#fff9e6','#f6e2bb'),'#a8733b',1.8));
    text('每单 '+stage.earn+' 起',88,y+29,18,green,147);
    diamond(178,y+29,6,'#ab783b');
    text(rate?'本店每分 +'+rate:stage.owned&&a.staff&&!s.continuous?'每晚 +'+stage.auto:'自营交货后攒钱',276,y+29,17,rust,176);
    for(let i=1;i<=3;i++){
      const x=75+(i-1)*120,selected=i===lv;
      rounded(x-54,y+53,108,117,14,selected?'#ffe5a5':'#f4e2b9',selected?rust:'#d0ae70',selected?2.6:1);
      facade(id,i,x,y+134,92,49+8*i);
      if(a.level===i)check(x+38,y+68,10);
      text(levelCaption(id,i),x,y+152,16,selected?rust:green,103);
      target('tier'+i,x-57,y+46,114,132);
    }
    const upgrade=a.owned&&a.action;
    if(upgrade||(!a.owned&&a.eligible)){
      const txt=upgrade?(lv>a.level+1?'先扩到':'扩到')+(a.level+1)+'级  '+money(a.cost):'接手'+a.name+'  '+money(a.price);
      button('growthPlan',29,H-79,332,56,txt,'gold',-1,19);
    }else button('closeFront',29,H-79,332,56,a.owned?'已到顶级 · 回店开工':a.requiredTitle+'可接手 · 回店','jade',-1,18);
  }
  function portPage(){
    const g=game.guild(s,Date.now()),n=g.completed,count=fleetCount(n),low=H-201;
    const deck=low-50,water=deck-238-Math.floor((H-675)*.52);
    ctx.drawImage(sprites.harbor,0,0,W,deck+31);
    for(let k=0;k<36;k++){
      const x=(k*77%392)+6*waver(990+k*35),y=water+40+(k*43%208);
      const w=4+(k%6)*2;
      line([[x-w,y],[x+w,y]],k%3?'#b5ffe339':'#ffefaf87',1.9);
    }
    fleetPainting(1,water+5,388,deck-water-16,n,stamp,quiet);
    for(let i=0;i<14;i++){
      const x=i*30-13;
      rounded(x,deck+3,30,66,3,i%2?'#b46b39':'#c37c46','#6b351c',1.4);
      line([[x+6,deck+14],[x+8,deck+29]],'#72381783',1.6);
      circle(x+15,deck+8,2,'#67391e');
    }
    for(let x=8;x<390;x+=124){
      rounded(x,deck-15,12,38,3,'#874622','#542d1a',1);
      oval(x+6,deck-14,6,3.2,'#efbc75','#683218',1);
    }
    for(let i=0;i<Math.min(6,1+count);i++){
      const u=quiet?(i+.5)/(count+1):((stamp/19500+(i+.23)/(count+1))%1);
      const d=i%2?1:-1;
      drawWalker(i+3,-18+(quiet?u:d>0?u:1-u)*426,deck+24+i%2*13,50,stamp,quiet,d,true);
    }
    rounded(0,0,W,82,0,grad(0,82,'#0d312bf5','#12332100'));
    button('returnPort',10,10,96,50,'返回','beige',-1,17);
    sign(199,35,140,42,'河街码头',21);
    rounded(-1,low,W+2,226,19,grad(low,200,'#fffae8','#f5deba'),'#be964e',1.5);
    const label=count===1?'篷船':count<4?'商船':'船队';
    type(label+'  '+count+' 艘',93,low+33,23,green,700,'kai','center',160);
    text('通航 '+n+' 站  ·  加成 '+g.bonus+'%',266,low+34,17,rust,179);
    line([[39,low+72],[350,low+72]],'#b5925b',2);
    for(let i=0;i<=8;i++){
      const x=39+38.9*i;
      circle(x,low+72,i===n?11:7,i<=n?green:'#edcf96','#bd9150',1.3);
      if(i<=n)star(x,low+72,5,gold);
    }
    const goal=n<8?g.routes[n].name+'  ·  '+(n%2?'增添一艘船':'整备主船'):'八站全通，船队满载而归';
    text(g.rate?goal:'先交一份自营早餐，邀请掌柜看店',195,low+103,16,green,339);
    if(s.milestones.breakfast){
      button('sailPlan',15,H-76,163,55,'开通商路','jade',-1,18);
      button('freight',187,H-76,188,55,s.guild.freight?.pending?'继续出货  ›':'接单发货  ›','gold',-1,19);
    }else button('sailPlan',29,H-76,332,55,g.rate?'沿河跑商  ›':'去早餐店  ›','gold',-1,19);
  }
