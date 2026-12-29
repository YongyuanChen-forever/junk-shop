  // Camera state is local to the view. The game ledger contains only trades and story actions.
  const camera={z:1,x:0,y:0},fingers=new Map();
  const empireDayNames=['新蒸笼','推车','迎客花','花柜','开灶','面招牌','便当节','收麦','牧场','果园','奶单','果单','麦单','小镇节'];
  const sitesXY={
    wheat:[.146,.129],milk:[.521,.148],fruit:[.856,.153],
    bun:[.17,.324],flower:[.51,.369],noodle:[.843,.326],
    tea:[.214,.547],camera:[.79,.55],robot:[.23,.796],shop:[.781,.795],
    dock:[.516,.701],staff:[.46,.78],store:[.48,.79]
  };
  let topEdge=87;
  const groundEnd=()=>promenade?H:H-148,landHeight=()=>groundEnd()-topEdge;
  // Reserve space above the distant rooftops for the player controls.
  const mapInset=z=>promenade?0:51*clamp((1.4-z)/.4);
  const mapHeight=z=>landHeight()+(z-1)*585-mapInset(z);
  const worldTop=()=>topEdge+camera.y+mapInset(camera.z);
  const pointOf=id=>{
    const [u,v]=sitesXY[id];
    return [u*W*camera.z+camera.x,worldTop()+v*mapHeight(camera.z)];
  };
  let pinching=false,anchor=null,morning=null,guidePoint=null,guideStarted=now();
  let selected='',focus='',remember='',flight=null,manual=false,mapReady=false,mapH=0,arrival=null,promotion=null;
  function pickedShop(){return selected===focus?selected:'';}
  const expanded=()=>s.opened.length===3;
  const panAllowed=([x,y])=>!service&&!modal&&s.stage==='map'&&expanded()&&y>=topEdge&&y<groundEnd();
  function releaseTouches(){fingers.clear();pinching=false;anchor=null;}
  function resetMap(){
    topEdge=87;releaseTouches();camera.z=1;camera.x=0;camera.y=0;
    selected=focus='';remember='';flight=null;manual=false;mapReady=false;mapH=0;
    morning=guidePoint=promotion=arrival=null;
  }
  function constrainCamera(){
    camera.x=clamp(camera.x,W*(1-camera.z),0);
    camera.y=clamp(camera.y,landHeight()-mapInset(camera.z)-mapHeight(camera.z),0);
  }
  function cameraCenter(id){
    const [u,v]=sitesXY[id];
    const z=id==='bun'?2.55:id==='dock'?2.16:id==='staff'||id==='store'?1.74:2.18;
    const h=mapHeight(z);
    return {z,x:clamp(W*(.5-u*z),W*(1-z),0),y:clamp(landHeight()*.45-v*h,landHeight()-h,0)};
  }
  function frameSite(id,snap=false){
    if(!sitesXY[id])return;
    if(id!==selected)selected='';
    remember=focus=id;
    const to=cameraCenter(id);
    if(snap||quiet){Object.assign(camera,to);flight=null;}
    else flight={at:now(),from:{...camera},to};
    guideStarted=now();
  }
  function frameAll(){
    manual=true;flight=null;selected=focus='';
    Object.assign(camera,{z:1,x:0,y:0});
  }
  function cameraTick(q){
    if(!mapReady){
      mapReady=true;mapH=H;
      const id=q?.site||(!s.business.levels.bun?'bun':s.business.owned[0])||'tea';
      frameSite(id,!fx||fx.id==='deliver');
    }
    if(mapH!==H){mapH=H;if(focus)frameSite(focus,!flight);else constrainCamera();}
    if(flight){
      const t=clamp((stamp-flight.at)/485),a=ease(t);
      for(const key of ['z','x','y'])camera[key]=flight.from[key]+(flight.to[key]-flight.from[key])*a;
      constrainCamera();
      if(t>=1)flight=null;
    }
  }
  function takeControl(){
    roadPin=null;flight=null;selected=focus='';manual=true;
  }
  function zoomTo(z,at=[195,topEdge+landHeight()*.5]){
    const v=clamp(z,1,2.6),x=at[0],y=at[1]-topEdge;
    takeControl();
    camera.x=x-(x-camera.x)*v/camera.z;
    camera.y=y-mapInset(v)-(y-mapInset(camera.z)-camera.y)*mapHeight(v)/mapHeight(camera.z);
    camera.z=v;constrainCamera();
  }
  function pairGeometry(){
    const [[x,y],[a,b]]=Array.from(fingers.values());
    return {mid:[(x+a)/2,(y+b)/2],dist:Math.max(12,Math.hypot(x-a,y-b))};
  }
  function trackFinger(e,kind){
    const id=e.pointerId,p=local(e);
    if(kind==='start'){
      if(!panAllowed(p))return false;
      fingers.set(id,p);canvas.setPointerCapture(e.pointerId);
      if(fingers.size===2){
        takeControl();anchor={...pairGeometry(),...camera};pinching=true;pressed=null;
      }
      return pinching;
    }
    if(!fingers.has(id))return false;
    if(kind==='end'){
      fingers.delete(id);
      if(!pinching)return false;
      if(!fingers.size){releaseTouches();guard=now()+230;}
      nextFrame();return true;
    }
    fingers.set(id,p);
    if(!pinching)return false;
    if(fingers.size===2){
      const {dist,mid}=pairGeometry(),v=clamp(anchor.z*dist/anchor.dist,1,2.6);
      camera.x=mid[0]-(anchor.mid[0]-anchor.x)*v/anchor.z;
      camera.y=mid[1]-topEdge-mapInset(v)-(anchor.mid[1]-topEdge-mapInset(anchor.z)-anchor.y)*mapHeight(v)/mapHeight(anchor.z);
      camera.z=v;constrainCamera();nextFrame();
    }
    return true;
  }
  function panMove(p,xy,moved){
    if(!moved||!panAllowed(p.from))return false;
    p.pan=p.drag=true;takeControl();
    camera.x+=xy[0]-p.x;camera.y+=xy[1]-p.y;constrainCamera();
    p.x=xy[0];p.y=xy[1];nextFrame();return true;
  }
  function panUp(p,xy){
    if(!panAllowed(p.from))return false;
    if(p.pan||p.id==='ground'||Math.hypot(xy[0]-p.from[0],xy[1]-p.from[1])>12){
      nextFrame();return true;
    }
    return false;
  }
  function worldAction(id){
    if(modal||s.stage!=='map'||!expanded())return false;
    if(id==='cashbox'){
      if(game.guild(s,Date.now()).amount)guildAction('collect');
      return true;
    }
    if(id==='atlas'){
      if(camera.z<=1.001&&!focus){
        manual=false;frameSite(appointment()?.site||remember||'bun');
      }else frameAll();
    }else if(id==='zoomIn'||id==='zoomOut')zoomTo(camera.z+(id==='zoomIn'?.55:-.55));
    else if(id==='follow'){
      manual=false;frameSite(appointment()?.site||remember||'bun');
    }else if(s.continuous&&(id==='saleBun'||id==='bun'&&focus==='bun'&&!occupiedLevel('bun'))){
      manual=false;frameSite('bun',true);act('offerShop');return true;
    }else if(game.businessSites.includes(id)){
      selected=id;
      if(id===focus)return false;
      manual=false;
      if(s.business.levels[id]){frameSite(id,true);return false;}
      frameSite(id);
    }
    else return false;
    music.cue('tap');guard=now()+155;nextFrame();return true;
  }
  function followTrade(before,id){
    if(id==='deliver'||/^buy[A-Z]|^up[A-Z]|^hire/.test(id))selected='';
    if(before.stage==='map'||s.stage!=='map')releaseTouches();
    if(id==='deliver'&&s.milestones.ownSites.length>before.milestones.ownSites.length){
      const was=game.guild(before).rate,rate=game.guild(s).rate;
      if(rate>was)fx.openRate={was,rate};
    }
    if(id==='next'||id==='delegate'){
      const rows=s.log.slice(before.log.length).filter(r=>r.auto);
      morning=rows.length?{rows,start:now(),total:rows.reduce((n,r)=>n+r.profit,0)}:null;
      if(s.stage==='map'&&appointment()){manual=false;frameSite(appointment().site);}
    }else if(s.stage==='map'&&expanded()){
      if(before.opened.length<3){
        mapReady=true;mapH=H;manual=false;frameSite('bun');
      }else if(before.business.site){
        if(focus!==before.business.site)frameSite(before.business.site);
        if(id==='deliver'&&fx.row)fx.delivered=fx.row.site;
      }else if(before.stage!=='map'&&before.stage!=='crafts'&&!manual&&appointment())frameSite(appointment().site);
    }
    if(before.stage!==s.stage&&s.stage==='crafts')contractId='';
    if(game.rank(s).level>game.rank(before).level)promotion={start:now(),level:game.rank(s).level};
    if(id.startsWith('hire')&&s.business.site)arrival={site:s.business.site,at:now()};
    if(id==='back'&&arrival?.site===focus&&now()-arrival.at<5000)arrival.at=now();
  }

  function tradeCue(before,id){
    if((id==='next'||id==='delegate')&&morning||id==='deliver')return 'sell';
    if(/^hire|^up[A-Z]|^buy[A-Z]/.test(id))return 'celebrate';
    if(id==='back')return 'tap';
    if(before.stage==='making')return s.stage==='customer'?'fix':'tap';
    if(before.stage==='eastStory'){
      if(s.empire.ending&&s.stage==='eastStory')return 'celebrate';
      return s.cash>before.cash?'sell':s.stage==='map'?'store':'fix';
    }
    return null;
  }
  function morningFlight(){
    if(!morning)return;
    const t=stamp-morning.start;
    if(t>2760)return;
    const x=s.stage==='map'?195:240,cy=s.stage==='map'?topEdge+37:85;
    if(t<2560){
      ctx.save();ctx.globalAlpha=quiet?1:clamp((2560-t)/400);
      shade(5,2,()=>rounded(x-91,cy-20,182,39,19,'#722d12f5','#ffe898',1.7));
      token(x-65,cy,12);text('店员入账  +'+morning.total,x+11,cy,16,'#fff5c1',129);
      ctx.restore();
    }
    if(quiet||s.stage!=='map')return;
    morning.rows.forEach((r,j)=>{
      const [px,py]=pointOf(r.site),a=clamp(px,24,W-24),b=clamp(py,144,H-176);
      for(let k=0;k<4;k++){
        const f=clamp((t-180-66*j-82*k)/804);
        if(f>0&&f<1)token(a+(219-a)*f+(a>195?-1:1)*(34+9*k)*Math.sin(f*Math.PI),b+(31-b)*ease(f),10);
      }
    });
  }

  function nextPurchase(){
    return game.businessSites.map(n=>game.business(s,n)).filter(a=>a.eligible&&!a.owned).sort((a,b)=>a.price-b.price)[0];
  }
  function mapTools(q,g){
    riverHeader(g);
    const wide=camera.z<=1.05&&!focus;
    const edge=wide?topEdge-5:topEdge;
    if(!s.continuous&&s.day<=7&&focus&&!flight){
      const caption=shortWeek()&&game.businessSites.includes(focus)?landmarks[focus]:'河灯会';
      sign(195,topEdge+31,156,39,'',16,'#872f19');
      text(caption,156,topEdge+31,16,paper,64);
      wishLamp(201,topEdge+31,8,true);
      text(lamps()+'/7 ›',238,topEdge+31,16,paper,52);
      target('wishBook',113,topEdge+3,164,54);
    }else if(focus&&game.businessSites.includes(focus)&&!flight){
      const lv=occupiedLevel(focus);
      const state=focus==='bun'&&lv?(s.business.staff.bun?'店员当班':s.milestones.breakfast?'营业中':'待开张'):lv?lv+'级':'';
      sign(195,topEdge+31,164,36,landmarks[focus]+(state?' · '+state:''),16,lv?green:'#7e3c1b');
    }
    if(wide){
      shade(4,2,()=>rounded(129,edge+12,132,39,18,'#133f35ee','#ffe7b6',1.5));
      sceneEye(152,edge+32);
      text('逛河街',209,edge+32,17,paper,81);
      target('stroll',124,edge+2,142,54);
    }
    for(const [id,x,label] of [['stall',9,'旧铺'],['atlas',289,camera.z<=1.001&&!focus?'近景':'全镇']]){
      shade(4,2,()=>rounded(x,edge+12,92,39,19,'#fff4d7','#884320',1.4));
      if(id==='stall'&&game.watchDeal(s).available){
        watchStamp(x+21,edge+31,38);
        star(x+32,edge+19,6,gold);
      }else if(id==='stall')facade('shop',1,x+21,edge+46,35,33);
      else mapMark(x+23,edge+31,wide);
      text(label,x+61,edge+32,17,green,49);target(id,x-3,edge+2,98,59);
    }
    for(const [id,cy] of [['zoomIn',groundEnd()-101],['zoomOut',groundEnd()-40]]){
      if(wide&&id==='zoomOut')continue;
      const x=wide?195:355,y=wide?groundEnd()-33:cy;
      shade(4,2,()=>circle(x,y,20,'#143f39e8','#ffe9ab',1.7));
      const col=(id==='zoomIn'?camera.z<2.595:camera.z>1.005)?paper:'#a6af92';
      line([[x-8,y],[x+8,y]],col,3);
      if(id==='zoomIn')line([[x,y-8],[x,y+8]],col,3);
      target(id,x-30,y-30,60,60);
    }
  }
  function storeLight(shop,x,y){
    const large=focus===shop.id;
    const kit=large&&s.guild.gear?.[shop.id];
    if(kit&&camera.z>1.73&&(!shop.owned||appointment()?.site===shop.id)){
      const px=x+90,py=y+40+1.8*waver(410);
      const featured=kit.levels[0]>0;
      shade(4,2,()=>circle(px,py,26,'#ffe6ac','#83371b',1.6));
      if(featured)workArt(kit.featured,px,py-3,45);
      else gearArt(shop.id,1,px,py-3,43);
      rounded(px-24,py+14,48,22,10,rust,'#ffdb7f',1.3);
      text(featured?'主打':'揽客',px,py+25,13,paper,42);
    }
    if(shop.staff&&large&&(!shop.owned||appointment()?.site===shop.id)){
      const slide=quiet||arrival?.site!==shop.id?1:ease(clamp((stamp-arrival.at)/650));
      const px=x-90-(1-slide)*165;
      circle(px,y+44,25,'#144939','#ffdf9a',1.5);
      workArt(shop.staff,px,y+44,46);
      check(px+19,y+60,9);
    }
  }
  // Hit the actual rendered roof, sign and sill. Only the visible
  // foreground can win a shared pixel. UI targets have already been added.
  function doorTargets(buildings,ceiling,floor){
    for(let i=buildings.length-1;i>=0;i--){
      const door=buildings[i],{cx,foot,w,h,id}=door;
      const half=Math.max(27,w*.5),pad=Math.max(2,(54-h)/2);
      const x=Math.max(0,cx-half),right=Math.min(W,cx+half);
      const y=Math.max(ceiling,foot-h-pad),bottom=Math.min(floor,foot+pad);
      // A thin slice behind the HUD or at the edge is scenery, not a tiny button.
      if(right-x>=53.999&&bottom-y>=53.999)hits.push({id,x,y,w:right-x,h:bottom-y,door});
    }
  }
  function doorHit({door:b},x,y){
    const v=(b.foot-y)/b.h;
    const span=v>.76?.31:v>.6?.43:v<.32?.44:.5;
    return Math.abs(x-b.cx)<=Math.max(27,b.w*span);
  }
  function mapLandmarks(q,g){
    const base=groundEnd();
    ctx.save();ctx.beginPath();ctx.rect(0,topEdge,W,base-topEdge+3);ctx.clip();
    const buildings=streetView(g);

    rounded(0,base-68,W,68,0,grad(base-68,68,'#17261a00','#15352b73'));
    for(const id of s.business.owned){
      const [a,b]=pointOf(id);
      if(a>-48&&a<438&&b>topEdge-55&&b<base+40)storeLight(game.business(s,id),a,b);
    }

    if(focus){
      const [a,b]=pointOf(focus),place=game.business(s,focus);
      if(!flight||stamp-flight.at>300){
        const label=landmarks[focus];
        if(focus==='store'||focus==='staff'){
          shade(5,2,()=>rounded(a-73,b-35,146,76,36,'#fff4cf','#895527',2));
          portrait(focus==='store'?5:1,a-34,b,77);
          if(q?.site!==focus||s.day>7){
            if(focus==='store')tool(4,a+35,b,65);
            else item(5,a+35,b,65);
          }
        }
        if(!place)sign(clamp(a,82,308),clamp(b+62,topEdge+84,base-30),110,37,label,18,'#753819');
        if(!s.continuous&&!q&&place?.owned&&g.sites.length===1&&g.amount&&!flight){
          const y=Math.max(topEdge+87,b-111);
          const x=clamp(a,74,316);
          shade(4,2,()=>rounded(x-63,y-20,126,40,19,'#783512','#ffeb9e',2));
          token(x-41,y+2*waver(315),13);text('收账 '+g.amount,x+13,y,17,paper,84);
          target('cashbox',x-64,y-27,128,54);
        }
        if(q?.site===focus||!s.continuous&&!q&&focus==='bun'&&!place?.owned&&s.day===1){
          const py=Math.max(topEdge+86,b-(place?.owned?111:83));
          if(q&&(s.day===3||s.day===4))wishPin(a+35,b);
          else if(q&&s.day<=7)dayInvite(a,py);else questPin(a,py);
        }
      }
    }
    ctx.restore();
    mapTools(q,g);
    if(g.rate&&focus&&!flight&&!teaPlan(base))guildDoor(g,q,base);
    if(focus&&!flight&&q?.site!==focus&&(!s.continuous||s.milestones.breakfast))counterGuest(g,base);
    if(!focus&&camera.z<=1.05){
      const [a,b]=pointOf('dock');
      if(a>145&&a<245){
        if(s.guild.fleet?.trip)target('visitBoat',a-53,b-32,106,61);
        else target('fleetView',a-44,b-27,88,54);
      }
    }
    if(guidePoint&&q&&s.day!==3&&s.day!==4){
      const {x,y,cx,span}=guidePoint;
      target('task',span?cx-span/2:x-27,y-27,span||54,54);
    }
    doorTargets(buildings,topEdge+(focus?55:mapInset(camera.z)),base-2);
    if(q&&focus===q.site&&!game.businessSites.includes(focus)){
      const [a,b]=pointOf(focus);target('task',a-78,b-50,156,132);
    }
    if(q&&focus===q.site&&s.day<=7&&!flight&&s.milestones.breakfast)walkInOrder(base);
    if(fx?.row&&!fx.row.auto){
      const id=fx.delivered||tradeSource(fx.row);
      const [a,b]=sitesXY[id]?pointOf(id):[152,H-174];
      tradeFlight(fx.row,[clamp(a,30,360),clamp(b,topEdge+44,base-16)]);
    }
  }
  function streetNote(){
    firstReceipt(H-81,last());
  }
  function shopHint(a){
    if(!a.owned&&!a.eligible)return (a.open?'可代工  ·  ':'')+'Lv.'+a.requiredRank+' '+a.requiredTitle+' 可接手';
    if(!a.owned)return a.canBuy?'接手后，每单赚 '+a.nextEarn+' 起':'留 20 周转，再攒 '+(a.price+a.reserve-s.cash)+' 就够了';
    if(a.staff&&s.continuous)return '店员当班 · '+a.staffName;
    if(a.staff)return '店员在'+a.staffName+'，每晚入账 '+a.auto;
    if(!a.hireName)return '任选一份，做好后自动交给顾客';
    const hire=a.hireCost+a.reserve-s.cash;
    const goal=nextPurchase();
    // The next shop may be affordable while standing at a different counter.
    const gap=goal?goal.price+goal.reserve-s.cash:0;
    return (hire>0?'雇人差 '+hire:'可以雇人了')+(goal?'  ·  '+(gap<=0?'可接手'+goal.name:goal.name+'差 '+gap):'');
  }
  function storyCard(q){
    const y=groundEnd()-2,r=last(),a=game.business(s,focus),rank=game.rank(s);
    const can=game.canNext(s),auto=game.canDelegate(s);
    const first=a?.id==='bun'&&!a.owned&&s.day===1;
    const done=a&&fx?.delivered===focus&&r?.site===focus;
    const occupied=q&&!done&&(!focus||q.site===focus||!a);
    let who=1,title='河街早市',sub='点一间铺子，看看有什么活',id='follow',label='回到近景';
    if(occupied){
      who=({tea:0,robot:4,camera:2,store:5}[q.site]??1);
      title=landmarks[q.site]+'  ·  '+q.action;sub=q.story;
      id='task';label='去'+landmarks[q.site]+'  ›';
      if(s.day===8&&s.cash<60||s.day===9&&!s.bridge.rented&&s.cash<120)sub='钱不够了，先去茶馆接一单';
      if(s.day<=7)label=['','','去帮忙','去分工','去选货','看瓷瓶','去布置','放河灯'][s.day]+'  ›';
      if(s.day===9)label='去联营备货';
    }else if(a){
      who=first?0:staffFace(a.id);
      title=first?'周师傅':done?(a.owned?'自营':'代工')+' · '+a.name+'  '+signed(r.profit):a.name+(a.owned?' · '+a.level+' 级':a.open?' · 街坊委托':'');
      if(first)title='三单交齐 · 可开店了';
      sub=first?'买店花 80，另留 20 周转':shopHint(a);
      if(done&&r.gearBonus){
        sub='含手艺 +'+r.gearBonus+(r.featureBonus?' · 主打 +'+r.featureBonus:'');
      }else if(done&&a.owned&&!s.guild.gear&&game.fitout(s,a.id).active){
        sub='点「管店」试摆设备，赚得更多';
      }
      if(done&&r.shipBonus){
        title=r.shipName+' · 交船单  '+signed(r.profit);
        sub='含船单加价 '+r.shipBonus+'  ·  '+(r.gearBonus?'设备 +'+(r.gearBonus+(r.featureBonus||0)):a.staff?s.continuous?'店员持续当班':'每晚 +'+a.auto:a.canHire?'可以雇人了':'回店继续接活');
      }
      id=done?'again':focus;
      label=done?'再接一单':a.owned?'进店开工':a.open?'进店看看':'看看手艺';
      if(!a.owned&&a.canBuy&&!a.open){id='offerShop';label='接手'+a.name+'  '+money(a.price);}
      else if(!a.owned&&!a.eligible&&!a.open){id='rank';label='看晋升条件';}
    }else if(focus){
      title=landmarks[focus]+(s.continuous?' · 经营中':'  ·  今日完工');sub=rank.need||'十里河街，等你来逛';
      id='atlas';label='逛逛全镇';
      if(focus==='staff'||focus==='store'){id='stall';label='回旧铺接活';}
    }else if(!q){
      const goal=nextPurchase();
      if(goal){title='下一家 · '+goal.name;sub=shopHint(goal);id='goalShop';label='去'+goal.name;}
      else if(rank.need){title='下一步 · '+rank.nextTitle;sub=rank.need;id='rank';label='看看身份';}
    }
    if(game.canNight(s)&&!q&&!done){title='桥头来客';sub='看客想吃茶点，回旧铺接单 +40';id='stall';label='回旧铺';}
    const rose=s.done&&s.day>1&&s.day<=6&&!done&&focus===appointments[s.day][0]&&fx?.time===litAt;
    if(rose){
      who=wishFaces[s.day];title=wishNames[s.day]+' · 已点亮';
      sub=wishWords(s.day);
      if(r?.profit&&fx?.row===r){
        const prev=s.log[s.log.length-2];
        const total=r.profit+(s.day===3&&prev?.id==='staff'?prev.profit:0);
        title=wishNames[s.day]+'  '+signed(total);
      }
    }
    if(s.milestones.breakfast){
      if(streetOffer&&!occupied&&!rose&&!game.canNight(s)){
        label='进店选活';
        if(done){
          title=(a.jobs.find(j=>j.id===r.id)?.name||a.name)+' · 入账 '+signed(r.profit);
          if(!r.shipBonus&&!r.gearBonus)sub='点顾客气泡接下一单';
        }else sub='顾客要'+streetOffer.name+' · 点气泡';
      }
      if(done&&s.empire.stock[focus]&&exportIngredient(focus)&&!s.guild.freight?.pending){
        sub=exportIngredient(focus)+'已入库 · 点下方发货';
      }
      if(!occupied&&!rose&&!r?.shipBonus)sub=startupCaption(a,done,sub);
      if(done&&fx.openRate&&s.day<=7&&!(a.id==='bun'&&game.gift(s).canHang)){
        const {was,rate}=fx.openRate;
        sub=a.name+'开张 · 每分 '+was+' → '+rate;
      }
      townDesk({q,can,auto,occupied:occupied||rose,who,title,sub,id,label,sold:done&&a.jobs.find(j=>j.id===r.id)});
      return;
    }
    shade(6,-2,()=>rounded(-1,y,W+2,176,21,grad(y,150,'#fffae8','#f6e4bf'),'#b6834b',1.3));
    if(s.continuous&&(!focus||focus==='bun')){
      const shop=game.business(s,'bun');
      token(42,y+36,14);
      const note=shop.owned?'做好第一单，开始持续进账':'店价 '+shop.price+'   ·   留 '+shop.reserve+' 周转';
      text(note,208,y+36,19,green,306);
      button('roadBook',13,y+71,104,65,'手册','beige',-1,17);
      button(shop.owned?'bun':'saleBun',128,y+71,249,65,shop.owned?'进店选早餐':'看早餐店合约','gold',-1,19);
      return;
    }
    roadBar(y+3,368,rose?title:null);
    const alt=can?'next':auto?'delegate':q&&!occupied?'task':'';
    const other=can?(first?'先不买':'明天'):auto?'托管一天':q?s.day===9?'联营 120':'去'+landmarks[q.site]:'';
    if(alt)button(alt,15,y+82,117,54,other,'beige',-1,17);
    button(id,alt?143:15,y+82,alt?232:360,54,label,'gold',-1,19);
  }
  function map(){
    guidePoint=null;
    if(service){receiptScene();return;}
    if(!expanded()){
      drawTown(null,true);firstHeader();streetNote();return;
    }
    const q=appointment(),g=game.guild(s,Date.now()),edge=promenade?0:g.rate?124:87;
    livingTick();
    if(edge!==topEdge){topEdge=edge;mapH=0;}
    cameraTick(q);
    if(promenade){scenicTools(streetView(g));return;}
    mapLandmarks(q,g);storyCard(q);morningFlight();guildFlight(g);
  }
