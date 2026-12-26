  function storySound(){
    if(!fx||fx.id!=='pull'||s.stage!=='screening')return;
    const t=stamp-fx.time;
    for(const at of [360,860]){
      if(t>=at&&!fx[at]){
        fx[at]=true;
        if(!muted&&t<at+230)music.cue('light2');
      }
    }
  }
  function showPromotion(){
    if(!promotion)return;
    const t=stamp-promotion.start;
    if(t>2240){promotion=null;return;}
    if(s.stage!=='map'||quiet)return;
    const r=game.rank(s),y=topEdge+34;
    if((s.continuous===true||s.day===1)&&!s.milestones.breakfast){
      rounded(83,53,224,28,12,'#11372f');
      text('晋升 Lv.'+r.level+'  '+r.title,195,67,16,gold,190);
      return;
    }
    ctx.save();ctx.globalAlpha=clamp((2240-t)/380);
    trans(195,y,0,()=>{
      const z=.82+.18*ease(clamp(t/270))+.065*Math.sin(clamp(t/330)*Math.PI);
      ctx.scale(z,z);
      rounded(-95,-19,190,39,19,'#872f18','#ffdc88',2);
      text('晋升 Lv.'+r.level+'  '+r.title,0,0,16,paper,176);
      for(let i=0;i<8;i++){
        const p=clamp((t-i*54)/780),a=i*Math.PI*.25;
        star(Math.cos(a)*(92+p*42),Math.sin(a)*(15+p*48),6*Math.sin(p*Math.PI),'#ffe47e');
      }
    });
    ctx.restore();
  }
  function rankGoal(r){
    const p=r.progress;
    if(!expanded()||s.stage!=='map')return '';
    if(s.continuous===true){
      if(r.missing==='route')return 'route';
      const goal=rankTarget(),site=goal.targetSite||goal.site;
      return site&&game.businessSites.includes(site)?site:'';
    }
    if(r.level===2)return 'bun';
    if(r.level===3&&p.ownJobs.length<2)return 'bun';
    if(r.level===4&&!p.employeeIncome&&!game.eastIncome(s))return p.ownSites[0];
    if(r.level===5&&p.ownSites.length<2)return s.business.owned.find(n=>!p.ownSites.includes(n))||nextPurchase()?.id;
    if(r.level===6&&p.festivalBox&&!p.material)return ['wheat','milk','fruit'].find(n=>game.business(s,n).open);
    return appointment()?.site||'';
  }
  function rankAction(id){
    if(id==='rank'||id==='stall'||id==='earnings')modal=id;
    else if(id==='rankGoal'){
      const site=rankGoal(game.rank(s));
      modal='';
      if(site==='route')dOpen(rankTarget());
      else if(site){manual=false;frameSite(site);}
    }else if(modal==='earnings'&&id==='resume')modal='book';
    else return false;
    guard=now()+230;music.cue('tap');nextFrame();return true;
  }
  function rankPage(){
    const r=game.rank(s),h=455,y=(H-h)/2;
    parchment(y,h);
    sign(195,y+16,232,49,'Lv.'+r.level+'  '+r.title,21);
    line([[61,y+78],[329,y+78]],'#c8a16a',3);
    for(let i=1;i<=7;i++){
      const x=61+(i-1)*44.67,done=i<=r.level;
      circle(x,y+78,i===r.level?19:14,done?i===r.level?rust:green:'#f4deaf','#b78346',1.5);
      text(''+i,x,y+78,16,done?paper:'#795132',25);
    }
    const max=!r.nextTitle,goal=rankGoal(r);
    text(max?'河街七枚印  ·  已集齐':'下一步  ·  '+r.nextTitle,195,y+129,17,rust);
    type(r.need||(s.continuous===true?'持续经营河街产业':s.empire.ending?'早市又开张了':'一起筹备河街早市'),195,y+161,22,green,700,'kai','center',312);
    const sites=max?s.business.owned.slice(-2):r.nextSites;
    sites.forEach((site,i)=>{
      const x=sites.length===1?195:118+i*154,w=sites.length===1?260:145;
      ctx.save();rounded(x-w/2,y+195,w,104,13);ctx.clip();
      storefrontArt(site,x-w/2,y+195,w,104);ctx.restore();
      sign(x,y+292,107,34,landmarks[site],17);
    });
    text(max?s.continuous===true?'开张 '+s.milestones.ownSites.length+' 家 · 全镇每分 +'+game.guild(s).rate:'自营 '+s.business.owned.length+' 家  ·  每晚 +'+game.eastIncome(s):'晋升后可接手  ·  用店里的收入买铺子',195,y+337,15,'#724529',303);
    if(goal){
      button('resume',38,y+370,111,55,'收起','beige',-1,17);
      button('rankGoal',160,y+370,192,55,goal==='route'?(rankTarget().aim==='post'?'去派掌柜  ›':'去看商路  ›'):'去'+landmarks[goal]+'  ›','jade',-1,18);
    }else button('resume',71,y+370,248,55,'继续经营','jade',-1,19);
  }
  function stallPage(){
    const jobs=[['staff','擦表',(...p)=>item(5,...p)],['store','配货',(...p)=>tool(4,...p)]]
      .filter(([id])=>s.continuous!==true||game.step(s,id,s.guild.last)!==s);
    const offer=game.watchDeal(s);
    if(offer.available||offer.settled)jobs.push(['watchView',offer.settled?s.continuous===true?'上笔寄卖':'今日表单':offer.inspected?'继续估价':'老表估价',watchStamp]);
    if(s.continuous!==true&&s.job)jobs.push(['swap','换岗',(...p)=>portrait(1,...p)]);
    if(s.continuous!==true&&s.day>14)jobs.push(['rehang','换牌',(...p)=>tool(8,...p)]);
    if(s.continuous!==true&&s.day<5&&s.count>=4&&!s.night)jobs.push(['night','夜拍',(...p)=>tool(7,...p)]);
    if(s.continuous!==true&&game.canNight(s))jobs.push(['nightOrder','备茶点 +40',(...p)=>goods(1,...p)]);
    const h=Math.max(1,Math.ceil(jobs.length/2))*128+172,y=(H-h)/2;
    parchment(y,h);
    sign(195,y+20,205,48,'我的破烂小店',21);
    if(!jobs.length)text('自营早餐交首单后可接老表',195,y+135,18,green,315);
    jobs.forEach(([id,t,art],i)=>{
      const cx=jobs.length%2&&i===jobs.length-1?195:i%2?271:119,cy=y+109+Math.floor(i/2)*128;
      shadow(cx,cy+26,85);
      art(cx,cy,82);text(t,cx,cy+53,18,green,136);
      target(id,cx-70,cy-46,140,115);
    });
    button('resume',73,y+h-82,244,55,'回街上','jade',-1,18);
  }
  function earningsPage(){
    const rows=s.business.owned.map(n=>game.business(s,n)).filter(shop=>shop.staff);
    const h=174+rows.length*46,y=(H-h)/2;
    parchment(y,h);sign(195,y+18,238,48,s.continuous===true?'当班店铺 · 每分钟':'每晚入账  +'+game.eastIncome(s),21);
    rows.forEach((shop,i)=>{
      const cy=y+85+i*46;
      workArt(shop.staff,65,cy,43);
      text(shop.name,95,cy,16,green,92,'left');
      text(shop.staffName,228,cy,15,ink,89);
      text('+'+(s.continuous===true?storeRate(shop.id):shop.auto),338,cy,17,rust,60,'right');
    });
    button('resume',73,y+h-81,244,55,'回账本','jade',-1,18);
  }
