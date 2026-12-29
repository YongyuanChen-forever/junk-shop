  // The illuminated path is presentation only. It never triggers a trade or a decision.
  function aim(id,dx=0,dy=0,idx=0){
    const box=hits.filter(b=>b.id===id)[idx];
    if(box)return [box.x+box.w*.5+dx,box.y+box.h*.5+dy];
  }
  function qGuide(){return s.continuous?game.rank(s).level<4:!!appointment()||s.day<=7&&game.canNext(s);}
  function taskAim(){
    const a=id=>aim(id),many=ids=>({choices:ids.map(a).filter(Boolean)});
    const move=(from,to)=>({from,to}),tap=to=>({to});
    const st=s.stage;
    if(st==='customer')return null;
    if(st==='making')return showWorkGuide()||invalid?.id==='finished'?workHint():null;
    if(st==='crafts'){
      const shop=game.business(s,s.business.site);
      const cargo=game.guild(s).order;
      const dish=job=>aim(job,0,-22,Math.max(0,hits.filter(h=>h.id===job).length-1));
      if(cargo?.site===shop.id)return tap(dish(cargo.job));
      if(!shop.owned&&shop.canBuy&&!shop.open)return tap(aim(shop.action,-131,0));
      if(shop.open&&!shop.jobs.some(j=>j.learned))return {choices:shop.jobs.map(j=>dish(j.id)).filter(Boolean)};
      return null;
    }
    if(st==='map'){
      if(flight||pinching)return null;
      if(s.continuous&&expanded()){
        if(!qGuide())return null;
        // Use the visible action (including a deliberately selected shop),
        // never the manual or the background building behind its button.
        const keys=s.milestones.breakfast?['shopVisit','hangGift','dMain']:['saleBun','bun'];
        for(const key of keys){
          const boxes=hits.filter(h=>h.id===key);
          if(boxes.length)return tap(aim(key,0,0,boxes.length-1));
        }
        return null;
      }
      if(!expanded()){
        const choices=['camera','robot'].map(guideTarget).filter(Boolean);
        return choices.length===1?tap(choices[0]):{choices};
      }
      if(manual&&!focus)return tap(a('roadBook'));
      if(focus==='bun'){
        for(const k of ['staffCollect','firstHire','staffOrder','hangGift','wishOrder','wishTea'])if(a(k))return tap(guideTarget(k));
      }
      if(a('wishOrder')||a('wishTea'))return tap(guideTarget('wishOrder')||guideTarget('wishTea'));
      if(guidePoint)return move(aim('roadBook',-43)||[112,H-116],[guidePoint.x,guidePoint.y]);
      if(appointment()&&focus===appointment().site)return tap(a('task'));
      if(s.day===1&&focus==='bun'&&a('offerShop'))return tap(aim('offerShop',-80));
      if(qGuide()&&a('roadBook'))return tap(aim('roadBook',-65));
      return null;
    }
    if(st==='eastStory'||st==='eastOrder'){
      const job=st==='eastStory'?game.empireTask(s):game.eastOrder(s);
      if(!job)return tap(aim('next',-126,5));
      const layout=marketLayout(job);
      const options=layout.boxes.filter(o=>job.choices.some(c=>c.id===o.id)).map(o=>[o.x,o.y]);
      if(job.choose)return {choices:options};
      const k=job.picked.length,prev=layout.boxes[k-1];
      return move(prev?[prev.x,prev.y]:[262,layout.lip-65],options[0]);
    }
    if(st==='voyage'){
      const q=game.wharfTask(s);
      if(!q)return tap(aim('next',-126,5));
      if(q.choices.length>1&&s.day!==15)return many(q.choices.map(t=>t.id));
      const id=q.choices[0]?.id;
      if(id==='mount')return move(a('mount'),a('spindle'));
      if(id==='sail'||id==='ring')return move(a(id),aim(id,0,65));
      return tap(a(id));
    }
    if(st==='buy')return tap(aim('item',0,-11)||a('buy'));
    if(st==='clean'||st==='assistWipe'){
      const id=st==='clean'?'item':'cloth';
      return move(aim(id,-72,-10),aim(id,72,-10));
    }
    if(st==='sell')return move(a('item'),[100,deskStart()-77]);
    if(st==='choose'){
      if(s.continuous&&introOrder()&&stamp-tryAt<2300){
        return inspection?move(a('fix'),a('item')):move(a('item'),[100,deskStart()-77]);
      }
      return many(['raw','fix']);
    }
    if(st==='sort'||st==='assistSort'||st==='teaTray'){
      const store=st==='sort',list=store?game.list(s):game.packList(s);
      const found=list.find(n=>a((store?'good':'pack')+n));
      return store?move(a('good'+found),a('basket')):move([230,H*.468-67],a('pack'+found));
    }
    if(st==='pot'){
      const q=game.pots(s);
      return move(a('pot'+q.options.indexOf(q.target)),a('zhou'));
    }
    if(st==='teaRoom')return many(['snack','pot']);
    if(st==='job')return many(['job1','job2']);
    if(st==='dispatch')return many(['shift1','shift2']);
    if(st==='project')return many(['lens','lantern']);
    if(st==='wind')return many(['windSale','windWindow']);
    if(st==='board')return a('hang')?tap(a('hang')):many(['repair','grocery']);
    if(st==='relic'){
      if(!s.clues.includes(showing))return tap(a('turn'));
      if(s.clues.length<2)return move(aim('turn',-32),aim('turn',57));
      return many(['consign','buyout']);
    }
    if(st==='kettle'&&s.bridge.kettle<0){
      const left=a('base0'),right=a('base1');
      if(left||right)return tap(left||right);
      return many(['pick0','pick1']);
    }
    if(st==='kettle')return many(['consign','buyout']);
    if(st==='auction'||st==='bidding'||st==='rostrum')return many(['wait','hammer']);
    if(st==='tvBuy')return tap(s.cash>=60?a('tvBuy'):a('back'));
    if(st==='tune')return move([dialX,H-66],a('signal'));
    if(st==='tvChoice')return {choices:[aim('tvSell',0,0,1),a('tvKeep')].filter(Boolean)};
    if(st==='shutter')return s.cash>=120?move(aim('roll',0,26),aim('roll',0,-60)):tap(a('back'));
    if(st==='cord')return move(a('pullCord'),aim('pullCord',0,62));
    if(st==='shelf'&&!a('confirm'))return many(['good0','good1','good2','good3']);
    if(st==='furnish')return many(['stock0','stock1','stock2','stock3']);
    const action=hits.find(b=>/^(next|celebrate|confirm|spot[0-2]|light[0-4]|seat[0-2])$/.test(b.id));
    return action?tap(aim(action.id,action.w>220?-action.w*.38:0,0)):null;
  }
  function guideCircle(x,y,r,life){
    ctx.save();
    ctx.globalAlpha=.83*(1-life);
    circle(x,y,r+life*21,null,'#854510',4);
    circle(x,y,r+life*21,null,'#ffec88',2.8);
    ctx.restore();
  }
  function animateGuide(){
    if(pressed||pinching||diskError)return;
    const jump=roadAim(),hint=jump||taskAim();
    if(!hint)return;
    const ell=Math.max(0,stamp-guideStarted);
    // Show the task first. A hint appears only if the player pauses.
    const demo=introOrder()&&(s.stage==='choose'||s.stage==='sell')&&stamp-tryAt<2300;
    const wait=jump||demo?0:s.day===1?3000:1650;
    if(ell<wait||(!jump&&quiet))return;
    if(jump){
      for(const pt of hint.choices||[hint.to]){
        if(!pt)continue;
        const [x,y]=pt;
        const r=quiet?23:21+3*waver(225);
        circle(x,y,r,null,'#643a16',5);circle(x,y,r,null,'#ffdb69',3);
      }
      if(quiet)return;
    }else if((ell-wait)%(s.stage==='map'?12700:1e9)>5700)return;
    const t=((ell-wait)%(jump?3100:s.stage==='map'?12700:1e9))%3100;
    if(hint.choices){
      // Never imply that one auction bid, item or commercial deal is correct.
      if(t>=1860)return;
      for(const [x,y] of hint.choices){
        const q=quiet?.4:t/1860;
        ctx.save();ctx.globalAlpha=.9*Math.sin(q*Math.PI);
        for(let k=-1;k<2;k+=2){
          const dx=Math.min(44,Math.max(10,Math.min(x,W-x)-5));
          const u=x+k*dx,v=y-16+5*Math.cos(q*6+k);
          glow(u,v,21,'#ffdd7499');star(u,v,5+2*waver(180),'#fff2a2');
        }
        ctx.restore();
      }
      return;
    }
    if(!hint.to||t>2220)return;
    const [tx,ty]=hint.to;
    const [sx,sy]=hint.from||[tx,ty-16],onMap=s.stage==='map';
    const duration=hint.from?(onMap?820:740):250;
    const progress=quiet?1:ease(clamp(t/duration));
    const arcing=onMap||s.stage==='sell';
    const at=p=>hint.kind==='spin'?[195-42*Math.cos(p*Math.PI),sy-42*Math.sin(p*Math.PI)]:[sx+(tx-sx)*p+(arcing?(tx>195?-1:1)*56:0)*Math.sin(Math.PI*p),
      sy+(ty-sy)*p-(arcing?30:6)*Math.sin(Math.PI*p)];
    ctx.save();ctx.globalAlpha=quiet?1:clamp((2220-t)/350);
    if(!quiet&&hint.from&&t<duration+310){
      for(let k=0;k<9;k++){
        const p=clamp((t-k*38)/duration);
        if(p<=0||p>=1)continue;
        const [x,y]=at(ease(p));
        glow(x,y,17,'#ffb326ba');
        if(k===0)star(x,y,11,'#fffbd4');
        else circle(x,y,5-k*.42,k%2?'#ffed7b':'#fff5b8','#ac6c24',.7);
      }
    }
    if(progress>.78){
      const p=quiet?.35:(t+850-duration)%850/850;
      guideCircle(tx,ty,onMap?19:26,p);
      if(!quiet&&p>.36)guideCircle(tx,ty,onMap?18:24,p-.36);
    }
    const [x,y]=at(progress),edge=tx>352||onMap&&tx>=266&&ty>H-85;
    if(!quiet||s.stage==='map'||!s.log.length){
      ctx.save();ctx.translate(clamp(x,29,361),clamp(y,25,H-47));
      if(edge)ctx.scale(-1,1);
      ctx.scale(1.1,1.1);
      handHint(6,-7);ctx.restore();
    }
    ctx.restore();
  }
