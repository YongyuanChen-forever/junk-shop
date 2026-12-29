  // River Street's fair. Menu navigation has no effect on the economic ledger.
  let leader=0,viewChief=0,lot=0,returnSheet='',proposal=null,roundAt=-Infinity;
  const skillNames=['手艺','快送','实惠'];
  const stallProducts=['makeBun','makeTea','makeCake','makeBasketFlower','makeMilk','makeJuice','makeNoodle','makeGrocery'];
  function resetChamber(){leader=viewChief=lot=0;returnSheet='';proposal=null;roundAt=-Infinity;}
  function chamberOpen(){
    return ['league','crew','stalls','income','signFair','leaveFair'].includes(modal);
  }
  function chiefFigure(i,x,y,d){
    if(i<3){folk(i,x,y,d);return;}
    const j=i-3;
    ctx.drawImage(sprites.merchants,j%3*512+5,j<3?2:512,501,498,x-d/2,y-d,d,d);
  }
  function chiefPortrait(i,x,y,d){
    circle(x,y,d/2,'#ffedc2',paper,1.6);
    ctx.save();circle(x,y,d*.49);ctx.clip();
    chiefFigure(i,x,y+.56*d,1.08*d);ctx.restore();
  }
  function skillArt(i,x,y,d){
    if(i===0)workArt('makeBun',x,y,d);
    else if(i===1){
      trans(x,y,-.12,()=>{
        for(let k=0;k<3;k++)line([[-d*.5,d*(k-1)*.13],[-.18*d,d*(k-1)*.13]],'#cc692c',3);
        tool(4,d*.07,0,d*.89);
      });
    }else{
      for(const [u,v] of [[-.18,.18],[.16,.14],[0,-.13]])token(x+d*u,y+d*v,d*.235);
    }
  }
  function townIcon(i,x,cy,key,b,vessel){
      if(i===0){
        tool(8,x,cy,45);
        if(!modal&&!s.guild.gear&&fx?.delivered===focus&&focus&&s.business.owned.includes(focus)){
          const dy=cy-9+4*waver(210);
          circle(x+21,dy,10,rust,'#ffedaf',1.4);
          text('+',x+21,dy,18,paper,16);
        }
      }
      if(i===1)chiefPortrait(0,x,cy,39);
      if(i===2){
        trans(x,cy+2,0,()=>{
          const edge='#672a13';
          for(const k of [-1,1])oval(k*15,-8,7.5,9,null,gold,3);
          rounded(-4,1,8,12,2,gold,edge,1);
          rounded(-15,11,30,7,2,'#c26d2b',gold,1.8);
          poly([[-16,-17],[16,-17],[13,-1],[6,6],[-6,6],[-13,-1]],grad(-16,22,'#ffe784','#d67616'),edge,1);
          rounded(-18,-21,36,6,2,'#ffec94',edge,1);
          diamond(0,-7,8,rust);star(0,-7,5,paper);
          if(b)check(14,8,8);
        });
        if(!s.guild.league||b?.finished)star(x+19,cy-18,8+1.7*waver(250),'#ffe475');
      }
      if(i===3){
        poly([[x-24,cy+6],[x+23,cy+4],[x+13,cy+15],[x-14,cy+15]],'#c36631','#ffe3a0',1.3);
        line([[x,cy+6],[x,cy-20]],paper,2);
        poly([[x+2,cy-19],[x+19,cy],[x+2,cy+1]],'#ffdb70');
        poly([[x-3,cy-15],[x-17,cy+2],[x-3,cy+2]],'#eb7440');
      }
      if(i===4){
        const wait=s.guild.freight?.pending||vessel?.ready;
        if(vessel&&!vessel.ready){
          circle(x,cy,23,'#042c28','#e2b6697d',2);
          ctx.beginPath();ctx.arc(x,cy,23,-tau/4,tau*(.75-vessel.left/vessel.duration));paint(null,gold,3);
        }
        if(wait)glow(x,cy,36,'#fb8c39a0');
        exportBox(null,x,cy-2+(wait?2*waver(240):0),45);
        if(vessel?.ready)token(x+17,cy-12,10);
        else if(wait||!s.guild.freight)star(x+20,cy-14,7+waver(210),gold);
      }
  }
  // The selected shop has priority until the player chooses the recommendation.
  function nextLabel(a){
    if(a.aim==='post')return '比较两店';
    if(a.aim.startsWith('port'))return '看看商路';
    if(a.aim==='cargo')return '去做船单';
    if(a.aim==='food'||a.aim==='makeWheat')return a.site?ownerName(a.site)+'接单':'进店选活';
    if(a.aim==='dLedger')return '去看店款';
    if(a.aim==='watchView')return '去旧铺';
    if(a.aim==='guild')return '管店';
    return a.site?'查看合约':'前往';
  }
  function riverDock(staff){
    const y=H-149,a=dGoal(),sel=!service&&pickedShop();
    if(!staff){
      rounded(-1,y,392,165,19,grad(y,76,'#fff9e5','#f6e6c9'),'#b58443',1.6);
      const action=sel?'shopVisit':'dMain',hand=sel?'dMain':'roadBook';
      const badge=pressed?.id===hand;
      if(badge)rounded(7,y+6,215,61,15,'#ffcb755e');
      circle(39,y+37,25,'#f1d7a0','#b88c4f',1);
      if(sel)roadIcon(a.icon,39,y+37,42);
      else{
        rounded(24,y+18,30,38,4,green,'#996027',1.7);
        rounded(28,y+16,28,37,4,paper,'#804624',1);
        rounded(28,y+18,28,37,4,green,'#d2ac5f',1.3);
        for(let k=0;k<3;k++)line([[23,y+25+10*k],[31,y+25+10*k]],gold,2);
        text('册',43,y+37,17,paper,20);
      }
      text(a.title,70,y+25,17,green,155,'left');
      text(sel?'回到建议 ›':a.note,70,y+50,15,'#784626',154,'left');
      target(hand,6,y+3,218,67);
      button(action,229,y+8,150,55,sel?'进'+ownerName(sel):nextLabel(a),'gold',-1,18);
    }
    const boat=s.guild.fleet?.trip&&game.exchange(s,Date.now()).trip;
    const transit=s.guild.freight?.pending?'待发货':boat?boat.ready?'收船':'航行中':'';
    const items=[['guild','管店',0],['tradeMap','商路',3],['dLedger','生意簿',5],['businessHub',transit||'商号',4]];
    rounded(0,y+74,W,79,0,grad(y+74,75,'#1d5247','#0f382f'));
    line([[0,y+74],[W,y+74]],'#e4b269',2);
    items.forEach(([key,name,i],k)=>{
      const span=W/4,x=(k+.5)*span,cy=y+98+(pressed?.id===key?3:0);
      if(k)line([[k*span,y+91],[k*span,y+132]],'#fff2b62e',1);
      if(i===5)roadIcon('cash',x,cy,36);
      else if(i===4&&!transit)chiefPortrait(firstMentor(game.guild(s)),x,cy,38);
      else townIcon(i,x,cy,key,null,boat);
      text(name,x,y+131,16,i===4&&transit?gold:paper,85);
      target(key,k*span,y+75,span,73);
    });
  }
  function businessHub(){
    const y=(H-407)/2;
    parchment(y,407);
    sign(195,y+13,183,46,'河街商号',22);
    const b=s.guild.league?.bout,boat=s.guild.fleet?.trip&&game.exchange(s,Date.now()).trip;
    const options=[['crew','掌柜','查看人才与派驻',1],['league','商会',b?b.finished?'看战报':'继续比赛':'参加集市比拼',2],
      ['freight','发货',s.guild.freight?.pending?'继续备货':boat?boat.ready?'回港收船':'航行中':'备货与商队',4],['roadBook','掌柜手册','查看其他目标',5]];
    options.forEach(([id,t,hint,k],i)=>{
      const cy=y+102+i*64;
      rounded(36,cy-29,318,58,14,pressed?.id===id?'#ffe2a3':'#fffae8','#dbba80',1);
      if(k===5)tool(8,69,cy,42);else townIcon(k,69,cy,id,b,boat);
      text(t,103,cy,18,green,90,'left');
      text(hint,312,cy,15,ink,128,'right');text('›',333,cy,20,green);
      target(id,36,cy-30,318,60);
    });
    button('resume',81,y+330,228,54,'收起','beige',-1,18);
  }
  function deskAction(id){
    if(!s.continuous||s.stage!=='map')return false;
    if(modal==='businessHub'&&['crew','league','freight','roadBook'].includes(id)){
      modal='';act(id);return true;
    }
    if(modal)return false;
    if(id==='businessHub')modal=id;
    else if(id==='dMain')dOpen(dGoal());
    else if(id==='shopVisit'){
      const site=pickedShop();
      if(site)act(site);
    }else return false;
    guard=now()+260;music.cue('tap');nextFrame();return true;
  }
  function townDesk({q,can,auto,occupied,who,title,sub,id,label,sold,staff}){
    if(s.continuous)return riverDock(staff);
    const y=H-149,b=s.guild.league?.bout;
    if(!staff){
    const prompt=!service&&focus==='bun'&&staffPlan(game.business(s,'bun'),game.guild(s,Date.now()));
    rounded(-1,y,392,173,18,grad(y,73,'#fffbe9','#f7deb7'),'#b2763e',1.6);
    const recent=fx?.row&&stamp-fx.time<2900&&(sold||fx.time===litAt||fx.openRate);
    roadBar(y,222,prompt?prompt.text:recent?title:null);
    const plan=savingsPlan(),funded=plan&&!plan.gap&&!service;
    if(prompt)button(prompt.key==='staffOffer'?'firstHire':prompt.key,239,y+9,139,54,prompt.label,'gold',-1,17);
    else button(funded?'serveBill':id,239,y+9,139,54,funded?'看合约':label,'gold',-1,17);
    }
    rounded(0,y+73,W,79,0,grad(y+73,79,'#235848','#082f29'));

    for(let j=1;j<6;j++)line([[j*65,y+92],[j*65,y+131]],'#ffeabc30',1);
    line([[0,y+74],[390,y+74]],'#d1a057',2);
    const main=s.continuous===true?'dLedger':can?'next':auto?'delegate':q&&!occupied?'task':q?'follow':'stalls';
    const vessel=s.guild.fleet?.trip?game.exchange(s,Date.now()).trip:null;
    const dockLabel=s.guild.freight?.pending?'续单':vessel?.ready?'收船':vessel?'航行中':'发货';
    const entries=[['guild','管店'],['crew','掌柜'],['league',b?(b.finished?'看战报':'续赛'):'商会'],['tradeMap','商路'],
        ['freight',dockLabel],
        [main,s.continuous===true?'生意簿':can?'明天':auto?'托管':q?'主线':'摊位']];
    entries.forEach(([key,name],i)=>{
      const x=32.5+i*65,cy=y+97+(pressed?.id===key?3:0);
      if(pressed?.id===key)rounded(x-29,y+79,58,63,14,'#fff6cb28',gold,1);
      townIcon(i,x,cy,key,b,vessel);
      if(i===5){
        if(s.continuous===true){
          rounded(x-16,cy-17,32,36,5,'#f7ebbc','#d9a555',2);
          for(const v of [-10,0,10])line([[x-19,cy+v],[x-12,cy+v]],gold,3);
          token(x+2,cy,11);
        }else if(can||auto){
          glow(x,cy,30,'#ffcf6b77');
          circle(x,cy,13,'#ffd76f','#fff3c5',2);
          for(let j=0;j<8;j++)trans(x,cy,j*tau/8,()=>line([[0,16],[0,20]],'#ffd876',2.7));
        }else if(q){circle(x,cy,18,rust,gold,2);text('!',x,cy,25,paper);}
        else tool(4,x,cy,42);
      }
      text(name,x,y+132,16,i===4?gold:paper,62);
      target(key,x-32,y+75,64,71);
    });
  }
  function chamberHeader(label,back='streetExit'){
    rounded(0,0,W,69,0,'#103e34');
    line([[0,68],[390,68]],gold,1.6);
    button(back,10,8,88,50,back==='streetExit'?'回街上':'返回','beige',-1,16);
    type(label,185,33,22,paper,700,'kai','center',155);
    rounded(270,15,113,36,17,'#072f29','#d09d58',1);
    token(289,33,11);
    type(s.cash,340,34,18,paper,700,'num','center',70);
  }
  function chamberStep(id){
    const ms=Date.now(),before=s,next=game.step(s,id,ms);
    if(next===s)return false;
    const row=next.log.length>before.log.length?next.log[next.log.length-1]:null;
    s=next;events.push(id);times.push(ms);fx={id,row,time:now()};guideStarted=fx.time;save();
    return true;
  }
  function chamberAction(id){
    if(s.stage!=='map'||!expanded())return false;
    if(id==='swapTeam'&&(modal==='routes'||modal==='guild')){
      const g=game.guild(s);
      const to=captain<3?3:0;
      const same=g.people.findIndex((p,i)=>i>=to&&i<to+3&&p.unlocked&&p.site);
      captain=same<0?to:same;
    }else if(id==='toExpansion'&&modal==='guild'){
      modal='';manual=false;frameSite(guildSite,true);
      act(guildSite);
      if(s.stage==='crafts'&&shopNow().action){contractId=shopNow().action;modal='contract';nextFrame();}
      return true;
    }else if(id==='tradeMap'&&!modal){
      const g=game.guild(s),m=g.people.find(p=>p.site);
      pickStore(g,m?.site||g.sites.find(v=>v.active)?.id||focus);
      if(s.continuous)enterRoutes(g);else modal='routes';
    }else if(id==='income'&&!modal)modal='income';
    else if(id==='collect'&&modal==='income'){
      modal='';return guildAction('collect');
    }else if(id==='crew'||id==='meetNew'){
      returnSheet=modal;viewChief=id==='meetNew'?captain:leader;modal='crew';
    }else if(id==='league'){
      const v=game.league(s);
      leader=v.bout?.leader??leader;
      if(!v.people[leader].unlocked)leader=0;
      modal='league';
    }else if(id==='stalls'){
      const n=game.league(s).won;lot=Math.max(0,n-1);returnSheet=modal;modal='stalls';
    }else if(!chamberOpen())return false;
    else{
      const v=game.league(s),b=v.bout;
      if(id==='streetExit'){
        if(modal==='league'&&b?.finished)chamberStep('leagueEnd');
        modal='';
      }else if(id==='sheetBack')modal=returnSheet;
      else if(id==='bestLead'){
        const pick=v.people.findIndex((p,i)=>p.unlocked&&game.matchup(s,i).possible);
        if(pick>=0)leader=pick;
      }else if(id==='leagueBegin'){
        const match=game.matchup(s,leader);
        if(match.ready&&chamberStep('leagueStart'+leader))roundAt=-Infinity;
      }else if(id==='leagueAbandon')modal='leaveFair';
      else if(id==='keepPlaying')modal='league';
      else if(id==='leagueNext'||id==='dropBout'){
        if(chamberStep('leagueEnd'))modal='league';
      }else if(/^useSkill[0-2]$/.test(id)){
        const i=+id.slice(-1);
        if(!chamberStep('leaguePick'+i))return true;
        const next=game.league(s).bout;
        roundAt=now();music.cue(next.victory?'celebrate':next.wins>b.wins?'sell':'wrong');
        guard=now()+420;nextFrame();return true;
      }else if(/^candidate[0-5]$/.test(id))viewChief=+id.slice(-1);
      else if(id==='chooseLead'){leader=viewChief;modal='league';}
      else if(id==='assignNew'){
        const g=game.guild(s),p=g.people[viewChief];
        if(!p?.unlocked)return true;
        const post=p.site||g.sites.find(v=>v.active&&p.match.includes(v.id))?.id||g.sites.find(v=>v.active)?.id;
        pickStore(g,post,true);captain=viewChief;modal='guild';
      }else if(/^permit[0-7]$/.test(id))lot=+id.slice(-1);
      else if(/^accounts[0-9]$/.test(id)){
        const g=game.guild(s),a=g.sites[+id.slice(-1)];
        if(a){pickStore(g,a.id);modal='guild';}
      }else if(id==='fairOffer'){
        const hiring=modal==='crew',p=hiring?v.recruits[viewChief-3]:v.rounds[lot];
        if(!p)return true;
        proposal={back:modal,fee:hiring?p.fee:p.price,event:hiring?'leagueHire'+viewChief:'leagueBuy'+lot};
        modal='signFair';
      }else if(id==='fairCancel'){modal=proposal.back;proposal=null;}
      else if(id==='fairConfirm'&&proposal){
        const back=proposal.back;
        if(chamberStep(proposal.event)){modal=back;proposal=null;music.cue('celebrate');}
      }else if(id==='takePrize'||id==='meetPrize'){
        if(b?.finished)chamberStep('leagueEnd');
        returnSheet='league';
        if(id==='takePrize'){lot=b.index;modal='stalls';}
        else{viewChief=v.recruits.find(p=>p.after===v.won)?.index||3;modal='crew';}
      }else if(id==='seekFair'){
        modal='league';
      }else if(id==='seekShop'){
        modal='';manual=false;
        const q=appointment(),p=nextPurchase(),a=game.guild(s).sites.find(v=>!v.active);
        frameSite(a?.id||p?.id||q?.site||'bun');
      }else return true;
    }
    guard=now()+240;music.cue('tap');nextFrame();return true;
  }
  function chamberPage(){
    const v=game.league(s),g=game.guild(s,Date.now());
    const sheet=modal==='signFair'?proposal.back:modal;
    if(sheet==='income')moneyBook(g,v);
    else if(sheet==='crew')peopleBook(v);
    else if(sheet==='stalls')marketLots(v);
    else matchPage(v);
    if(modal==='signFair'||modal==='leaveFair')fairSeal(v,g);
  }
  function moneyBook(g,v){
    chamberHeader('收益明细');
    rounded(0,68,W,H-68,0,grad(68,H-68,'#fff9e7','#efd3a6'));
    const y=H-136;
    text('全镇每分钟 +'+g.rate,195,103,22,green);
    text('店铺 '+(g.rate-v.passive)+'   ＋   摊位 '+v.passive,195,130,15,rust);
    const columns=g.sites.length>6?2:1,span=360/columns;
    const rowH=Math.min(80,(y-152)/Math.min(6,Math.ceil(g.sites.length/columns)));
    g.sites.forEach((a,i)=>{
      const cx=15+span*(i%columns),cy=154+(Math.floor(i/columns)+.5)*rowH;
      rounded(cx+3,cy-rowH*.45,span-6,rowH*.9,11,'#fffbed','#d4a86a',1);
      facade(a.id,occupiedLevel(a.id),cx+33,cy+23,49,47);
      text(landmarks[a.id],cx+63,cy-10,16,green,span-75,'left');
      text(a.active?empireRate(a.rate):'待开张',cx+63,cy+12,15,rust,87,'left');
      text('›',cx+span-17,cy,20,green);
      if(columns===1&&a.manager>=0){
        chiefPortrait(a.manager,cx+226,cy,41);
        text(g.people[a.manager].name,cx+292,cy,16,green,73);
      }
      target('accounts'+i,cx+2,cy-rowH/2,span-4,rowH);
    });
    const start=154+rowH*Math.ceil(g.sites.length/columns)+14;
    if(y-start>=88){
      const mid=start+(y-start)*.5;
      ctx.save();rounded(17,start,356,y-start-3,15);ctx.clip();
      ctx.drawImage(sprites.world,249,699,530,659,17,start,356,y-start);
      stoneRail(17+(532-249)*356/530,start+(904-699)*(y-start)/659,137*356/530,62*(y-start)/659);
      rounded(17,start,356,y-start,0,grad(start,y-start,'#10362716','#072a24c9'));
      ctx.restore();
      const count=v.rounds.filter(it=>it.owned).length;
      const wide=y-start>190;
      if(wide){
        const h=Math.min((y-start)*.47,140);
        const seen=v.rounds.filter(it=>it.owned).length? v.rounds.filter(it=>it.owned):[v.rounds[0]];
        for(let k=0;k<Math.min(3,seen.length);k++){
          const x=195+(k-(Math.min(3,seen.length)-1)*.5)*106;
          shopAwning(x,mid-14,Math.min(h,seen.length<2?164:105),v.rounds.indexOf(seen[k]));
        }
      }
      sign(195,wide?mid+30:mid,282,40,(count?'名下 '+count+' 摊  ·  每分 +'+v.passive:'赢下商会订单，收购第一个摊位')+' ›',15);
      target('stalls',17,start,356,y-start);
    }
    text(s.continuous===true&&g.amount>g.cap?'待收 '+g.amount+' · 超过当前上限 '+g.cap+'，已保留':
      '已攒 '+g.amount+' / '+g.cap+'  ·  最多 '+g.minutes+' 分钟',195,y+22,16,green);
    button('collect',28,y+54,334,56,g.amount?'全部收账  +'+g.amount:'回店经营',g.amount?'gold':'jade',-1,20);
  }
  function fairGround(h){
    ctx.drawImage(sprites.harbor,0,72,1024,850,0,67,W,h-56);
    rounded(0,66,W,h-45,0,grad(66,h-45,'#3b241639','#5d3013a6'));
    for(let j=0;j<5;j++)star(27+j*81,134+7*waver(260+j*37),3+j%2,'#ffefaf');
    rounded(-1,h,392,H-h+20,21,grad(h,H-h,'#fff8e3','#f5dfb5'),'#b1793a',1.7);
  }
  function peopleBook(v){
    const selected=v.people[viewChief],info=v.recruits[viewChief-3];
    chamberHeader('掌柜名册',returnSheet?'sheetBack':'streetExit');
    const y=H-185,hh=Math.min(203,(y-94)/2);
    rounded(0,69,W,H-69,0,grad(69,H-69,'#255442','#10362e'));
    v.people.forEach((p,i)=>{
      const x=15+(i%3)*121,t=82+Math.floor(i/3)*hh,on=i===viewChief;
      const h=hh-10;
      rounded(x,t,117,h,13,on?'#fce4a2':'#fff2d6',on?'#f68136':'#a9814d',on?3:1);
      ctx.save();rounded(x+3,t+3,111,h-56,11);ctx.clip();
      rounded(x,t,117,h,0,grad(t,h,p.unlocked?'#b9ded0':'#c0b59c','#ffedc7'));
      if(!p.unlocked)ctx.globalAlpha=.68;
      const d=Math.min(141,hh-45);
      chiefFigure(i,x+59,t+h-50,d);
      ctx.restore();
      if(on)check(x+101,t+18,10);
      text(p.name,x+59,t+h-36,17,green,106);
      text(p.unlocked?(p.site?ownerName(p.site):'待派驻')+' · '+p.level+'级':p.need,x+59,t+h-14,13,rust,107);
      target('candidate'+i,x,t,117,h);
    });
    rounded(0,y,W,210,18,paper,'#bd8e55',1);
    skillArt(selected.skill,47,y+44,52);
    text(selected.name+' · '+skillNames[selected.skill]+'拿手',88,y+28,18,green,278,'left');
    text('擅长'+selected.match.map(ownerName).join('、'),88,y+57,15,rust,284,'left');
    const free=!v.bout&&v.won<8;
    if(selected.unlocked){
      const just=fx?.id==='leagueHire'+viewChief&&age()<1650;
      text(just?'已加入商号，给掌柜选家店吧':selected.site?'正在'+ownerName(selected.site)+'看店':'可派到店里，也能带队争单',195,y+87,15,green,340);
      if(free)button('chooseLead',15,y+109,166,53,'带队争单','beige',-1,17);
      button('assignNew',free?190:24,y+109,free?185:342,53,'去派驻','gold',-1,18);
    }else if(info&&v.won>=info.after){
      text(info.canHire?'买下聘书，获得新掌柜':'留 20 周转，还差 '+(info.fee+20-s.cash),195,y+86,15,rust);
      button('fairOffer',27,y+109,336,53,'招募'+selected.name+'  '+money(info.fee),'gold',-1,18);
    }else{
      text(selected.need,195,y+85,15,rust);
      button(info?'seekFair':'streetExit',26,y+109,338,53,info?'去商会争单':'回街上经营','jade',-1,18);
    }
  }
  function shopAwning(x,y,w,i){
    trans(x,y,0,()=>{
      ctx.scale(w/100,w/100);
      const accent=['#ae3d26','#207359','#b5701c','#9d4b43'][i%4];
      for(const d of [-39,39])rounded(d-2,-52,5,53,2,'#713311','#472d1b',1);
      rounded(-46,-12,92,18,3,'#c58045','#623c1c',2);
      rounded(-48,-19,96,8,3,'#ffc981','#82471e',1.6);
      workArt(stallProducts[i],0,-35,50);
      for(let k=0;k<7;k++){
        const l=-49+k*14;
        const c=k%2?paper:accent;
        poly([[l,-52],[l+14,-52],[(l+14)*.82,-68],[l*.82,-68]],c,'#783f23',.8);
        oval(l+7,-52,7,5,c,'#703b22',.8);
      }
    });
  }
  function marketLots(v){
    const a=v.rounds[lot],y=H-212;
    chamberHeader('河街摊市',returnSheet?'sheetBack':'streetExit');
    rounded(0,68,W,H-68,0,grad(68,H-68,'#fff4da','#ebce98'));
    text('已收购 '+v.rounds.filter(r=>r.owned).length+'/8    每分 +'+v.passive,195,98,19,green);
    const h=(y-124)/4;
    v.rounds.forEach((r,i)=>{
      const x=i%2?201:12,cy=124+(Math.floor(i/2)+.5)*h;
      rounded(x,cy-h*.45,177,h*.9,13,lot===i?'#ffdb96':'#fff9df',lot===i?rust:'#be935a',lot===i?2.8:1.3);
      ctx.save();if(i>=v.won)ctx.globalAlpha=.52;
      shopAwning(x+46,cy+24,74,i);ctx.restore();
      text(r.permit,x+128,cy-11,17,green,80);
      text(r.owned?empireRate(r.income):i<v.won?'可收购':'第'+(i+1)+'场',x+128,cy+15,15,rust,80);
      target('permit'+i,x,cy-h*.5,177,h);
    });
    rounded(0,y,W,225,19,green,'#d5a25f',1.6);
    shopAwning(69,y+95,105,lot);
    text(a.permit+'  ·  '+empireRate(a.income),143,y+41,20,paper,234,'left');
    text(a.owned?'营业中 · 随全镇一起收账':lot>=v.won?'赢下「'+a.name+'」后可接手':a.costOK?'永久营业 · 不用另请店员':'留 20 周转，还差 '+(a.price+20-s.cash),143,y+77,15,gold,229,'left');
    button(a.owned?'streetExit':lot<v.won?'fairOffer':'seekFair',24,y+126,342,57,a.owned?'回街上收账':lot<v.won?'收购  '+money(a.price):'去争订单','gold',-1,19);
    if(fx?.id==='leagueBuy'+lot&&age()<960)spill(61,y+67,age());
  }
  function fairSeal(v,g){
    const stop=modal==='leaveFair',a=v.rounds[lot],p=v.people[viewChief],hire=!stop&&proposal.back==='crew';
    const fee=proposal?.fee||0,yes=stop||(hire?v.recruits[viewChief-3].canHire:a.costOK);
    const h=395,y=(H-h)*.5;
    parchment(y,h);
    sign(195,y+19,221,44,stop?'放弃本场？':hire?'聘请'+p.name:'收购'+a.permit,19);
    if(stop)tool(8,195,y+103,92);
    else if(hire)chiefPortrait(viewChief,195,y+106,106);
    else shopAwning(195,y+146,132,lot);
    text(stop?'会清除本场出招，已得奖金不变':hire?'擅长'+p.match.map(ownerName).join('、'):'全镇每分钟 '+g.rate+' → '+(g.rate+a.income),195,y+193,18,green,297);
    text(stop?'也可回街上，稍后继续':yes?'付款后剩 '+money(s.cash-fee):'还差 '+money(20+fee-s.cash)+'，留 20 周转',195,y+236,17,rust,302);
    if(yes){
      button(stop?'keepPlaying':'fairCancel',38,y+295,122,54,'再想想','beige',-1,17);
      button(stop?'dropBout':'fairConfirm',169,y+295,180,54,stop?'放弃本场':'确认  −'+money(fee),'gold',-1,18);
    }else button('fairCancel',54,y+295,282,54,'回去攒钱','jade',-1,18);
  }
  function matchPage(v){
    const b=v.bout,n=b?b.index:v.won,all=n===8,r=v.rounds[Math.min(n,7)],lead=b?b.leader:leader;
    const person=v.people[lead],intro=!b,done=b?.finished;
    const h=H-350-Math.min(44,(H-675)*.22);
    chamberHeader(all?'两岸魁首':'商会 · '+v.title);
    fairGround(h);
    const d=Math.min(190,h-131);
    if(!all){
      sign(195,100,269,40,'第 '+(n+1)+' 场  ·  '+r.name,19);
      const motion=!quiet&&b&&stamp-roundAt<540?Math.sin(Math.PI*(stamp-roundAt)/540):0;
      const k=b?.turn-1,got=k>=0&&b.lines[k].scores[b.picks[k]]>b.lines[k].target;
      const a=got?motion*16:0,c=got?0:motion*16;
      chiefFigure(lead,92+a,h+1,d);
      ctx.save();ctx.translate(298-c,0);ctx.scale(-1,1);chiefFigure(r.rival+3,0,h+1,d);ctx.restore();
      const cx=195,cy=h-d*.57;
      circle(cx,cy,29,'#173b34ed','#ffe6a6',2);
      type(intro?'争单':b.wins+' : '+(b.turn-b.wins),cx,cy,19,gold,700,'kai','center',52);
      sign(88,h-23,137,35,person.name,18);
      sign(303,h-23,137,35,r.firm,18,rust);
    }else{
      sign(195,108,242,44,'八场全胜 · 两岸魁首',19);
      for(let i=0;i<3;i++)chiefFigure(i,75+i*120,h,140);
    }
    rounded(-1,h,392,H-h+24,18,grad(h,H-h,'#fff9e5','#f4dfb9'),'#ab7137',1.4);
    if(all){
      text('商会八席齐了',195,h+41,24,green);
      text('摊位收入 '+empireRate(v.passive),195,h+77,18,rust);
      for(let i=0;i<4;i++)shopAwning(49+97*i,h+171,88,i);
      button('crew',20,H-136,165,62,'招募掌柜','jade',-1,18);
      button('stalls',204,H-136,165,62,'收购摊位','gold',-1,18);
      return;
    }
    if(done){
      const award=b.victory;
      type(award?'拿下 '+b.wins+' 单  ·  奖励 +'+r.reward:'拿下 '+b.wins+' 单  ·  还差 '+(2-b.wins)+' 单',195,h+37,23,award?rust:green,700,'kai','center',342);
      for(let i=0;i<3;i++){
        const x=73+i*122,line=b.lines[i],score=line.scores[b.picks[i]],ok=score>line.target;
        skillArt(b.picks[i],x,h+98,63);
        text(score+' 比 '+line.target,x,h+146,17,ok?green:rust,101);
        text(ok?'拿单':score===line.target?'平手失单':'失单',x,h+170,14,ok?green:rust);
      }
      if(award){
        const recruit=v.recruits.find(p=>p.after===v.won);
        text(recruit?'新掌柜和摊位已开放':'新摊位已开放',195,h+205,16,green);
        button('takePrize',15,H-122,recruit?175:360,50,'看'+r.permit,'jade',-1,17);
        if(recruit)button('meetPrize',199,H-122,176,50,'请'+v.people[recruit.index].name,'gold',-1,17);
        if(!quiet&&age()<1060)spill(195,h+60,age());
      }else{
        text('每招只能用一次，先看后两单的要求',195,h+214,16,ink,343);
        text('本场不扣金币',195,h+248,16,rust);
      }
      button('leagueNext',56,H-63,278,51,award?v.won===8?'商会结业':'下一场  ›':'换个出招顺序','beige',-1,17);
      return;
    }
    if(intro){
      const match=game.matchup(s,lead);
      const fallback=match.ready&&!match.possible?v.people.findIndex((p,i)=>p.unlocked&&game.matchup(s,i).possible):-1;
      text('三局赢两局  ·  首胜 +'+r.reward,195,h+32,21,rust);
      for(let i=0;i<8;i++){
        const x=43+i*43.5;
        if(i<7)line([[x,h+76],[x+43.5,h+76]],'#ceaa70',3);
        if(i<n)check(x,h+76,13);
        else{
          circle(x,h+76,i===n?17:12,i===n?rust:'#ecd5ab','#bb9050',1.5);
          text(i+1,x,h+76,15,i===n?paper:'#805832',27);
        }
      }
      chiefPortrait(lead,56,h+148,69);
      text(person.name+'  ·  擅长'+skillNames[person.skill],105,h+129,17,green,162,'left');
      text(match.reason||(match.possible?'有机会拿下两单':fallback>=0?'本场最多拿一单':'先进修或提高赚速'),105,h+159,15,rust,162,'left');
      button('crew',272,h+117,103,53,'换掌柜','beige',-1,16);
      text('获胜可收购'+r.permit+'  ·  每分 +'+r.income,195,h+203,16,green,350);
      if(fallback>=0){
        button('leagueBegin',17,H-128,130,54,'仍要试试','beige',-1,17);
        button('bestLead',158,H-128,215,54,'换'+v.people[fallback].name+'  ·  有胜算','gold',-1,17);
      }else button(match.ready?'leagueBegin':'seekShop',19,H-128,352,54,match.ready?'开始争单  ·  免费':match.reason+'  ›','gold',-1,19);
      target('crew',22,H-64,168,55);
      target('stalls',199,H-64,168,55);
      text('招募掌柜  ›',107,H-38,17,green);
      text('我的摊位  ›',282,H-38,17,green);
      return;
    }
    const turn=b.turn,lineNow=b.lines[turn];
    for(let j=0;j<3;j++){
      const x=74+121*j,row=b.lines[j],active=turn===j,past=j<turn;
      rounded(x-56,h+12,112,59,13,active?green:'#eedebc',active?gold:'#dbbc80',1.5);
      text((j+1)+' · '+skillNames[row.request],x,h+30,15,active?gold:ink,97);
      text(past?row.scores[b.picks[j]]>row.target?'✓ 已拿单':'失单':'对方 '+row.target,x,h+54,15,active?paper:rust,98);
    }
    text('第 '+(turn+1)+' 单看'+skillNames[lineNow.request]+'，要超过 '+lineNow.target+' 分',195,h+102,19,green,342);
    const yy=h+184+(H-h-350)*.34;
    for(let i=0;i<3;i++){
      const x=73+122*i,used=b.picks.includes(i),score=lineNow.scores[i];
      const win=score>lineNow.target;
      ctx.save();
      if(used)ctx.globalAlpha=.48;
      rounded(x-54,yy-56,108,139,16,used?'#e5d9be':win?'#ffe2a1':'#ffefce',used?'#c09c6b':win?rust:'#b89155',win?2.3:1);
      skillArt(i,x,yy-13,68);
      text(skillNames[i],x,yy+31,18,green,103);
      text(used?'已用':score+' 分',x,yy+60,20,win?rust:green,101);
      if(!used)target('useSkill'+i,x-55,yy-59,110,143);
      ctx.restore();
    }
    text('点物品出招 · 每招限一次',137,H-47,16,green,248);
    text('放弃本场',319,H-47,15,'#91401e',100);
    target('leagueAbandon',263,H-74,115,54);
  }
