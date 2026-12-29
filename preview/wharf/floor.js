  // HJ-FLOOR-80 · Codex 2026-12-20. All anchors follow the 390-square room.
  function shopFloor(id,x,y,w,h,g,rack=false,shelfOrder=false){
    const shop=game.business(s,id),n=shop.level,site=g.sites.find(v=>v.id===id);
    const fit=game.fitout(s,id),jobs=shop.jobs;
    const stock=fit.hand?fit.featured:shop.staff||s.business.last[id]||jobs[0].id;
    const kind=game.businessSites.indexOf(id),chief=site?.manager??-1;
    const cloth=['#bd4022','#15715c','#a94d21','#ab3558','#3a7186',
      '#ce5921','#234d87','#425266','#c13a26','#396340'][kind];
    const t=quiet?0:stamp,k=Math.min(1.04,Math.max(w,h)/390),depth=clamp((h/k+30)/263,.87,1);
    function walker(i,x,foot,d,side,moving,job=''){
      trans(x,foot,0,()=>{
        ctx.scale(depth,1);
        drawWalker(i,0,0,d,t,quiet,side,moving,job);
      });
    }
    const cover=(bottom,fn)=>{
      ctx.save();ctx.beginPath();ctx.rect(0,0,390,bottom);ctx.clip();fn();ctx.restore();
    };
    const shadowAt=(x,y,d)=>oval(x,y,d*.46,d*.1,'#47110563');
    function ware(job,x,y,d){
      shadowAt(x,y+.36*d,d);workArt(job,x,y,d);
    }
    const crop=clamp((390*depth-h/k)/2,0,30),door=(h/k+crop)/depth;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.translate(x+(w-390*k)/2,y-crop*k);ctx.scale(k,k*depth);
    const img=sprites.interior;
    ctx.drawImage(img,0,0,390,390);
    // Only extend the floor below the fixtures on tall screens. Keep the gear in frame.
    if(door>390)ctx.drawImage(img,0,img.height*.7,img.width,img.height*.3,0,273,390,door-272);
    ctx.lineCap=ctx.lineJoin='round';
    roomDecor(id,t,fit,cloth);
    if(s.continuous&&id==='bun'&&s.guild.gift){
      const cx=258;
      line([[cx-19,62],[cx,38],[cx+19,62]],'#704221',2);
      shade(4,3,()=>rounded(cx-24,57,48,44,6,'#6b4026','#ffd587',2));
      giftIcon(s.guild.gift,cx,79,41);
    }
    glow(31,66,43+3*waver());
    for(let j=0;j<=n;j++){
      const shelf=133-16*j;
      trans(68,shelf-7,-.32,()=>{
        rounded(-11,-7,22,14,2,'#e4ad63',marketInk,.8);
        rounded(-12,-7,24,5,1,cloth,marketInk,.75);
        line([[0,-6],[0,6]],'#fff4ba',2);
        marketBow(0,-6,.32);
      });
      ware(jobs[(j+1)%jobs.length].id,326,shelf-8,24);
    }
    if(n===3)for(const x of [119,272])trans(x,37,.035*waver(570),()=>{
      line([[0,0],[0,53]],marketInk,3);line([[0,0],[0,53]],gold,1.4);
      glow(0,34,35);
      rounded(-6,14,12,36,3,gold,marketInk,1);
      oval(0,32,13,15,grad(19,24,'#f49633','#c72213'),marketInk,1.2);
      oval(0,32,8,15,null,'#ffe47a',.8);
      flower(0,32,6,paper,gold);
      for(let i=-1;i<2;i++)line([[i*2,51],[i*3,60]],'#ffbd3b',2);
    });
    cover(115,()=>{
      if(chief>=0)trans(173,118,0,()=>{
        ctx.scale(depth,1);chiefFigure(chief,waver(510),0,68+1.2*waver(340));
      });
      else walker(6,174+7*waver(670),142,89,1,false);
      if(site?.helpers===2)walker(4,250+10*waver(490),138,77,-1,true);
    });
    // The common till shows the real uncollected balance, independent of the queue.
    shadowAt(129,124,42);
    rounded(112,111,34,13,3,green,marketInk,1);
    oval(129,112,17,4,'#5e2818',gold,1.2);
    for(let j=0;g.cap&&j<12*g.amount/g.cap;j++){
      const x=122+14*(j%2),y=112-3*Math.floor(j/2);
      oval(x,y,7.5,3,'#e28e22',marketInk,.8);
      oval(x,y-2,7.5,2.3,'#ffd952','#ffef9a',.9);
    }
    if(g.amount&&g.amount<g.cap)star(135,103-15*g.amount/g.cap,4+3*waver(240));
    diamond(129,118,7,gold);
    const sample=jobs[jobs.length-1].id;
    ware(sample===stock?jobs[0].id:sample,263,110,38);
    if(n>=2){
      poly([[167,128],[223,128],[223,151],[195,164],[167,151]],cloth,marketInk,1);
      line([[168,148],[195,160],[222,148]],gold,1.4);
      for(const u of [-14,14])wave(195+u,145,9,gold);
      flower(195,141,8,gold,paper);
    }
    for(let a of [0,1]){
      const origin=a?336:56,worker=a?site?.helpers:shop.staff;
      if(worker)cover(174,()=>{
        const q=t/835+3*a;
        walker(a?5:2,origin+(a?-1:1)*(22+14*Math.sin(q)),202,90,a?-1:1,Math.abs(Math.cos(q))>.5);
      });
      if(n>=2)trans(origin,a?229:225,0,()=>{
        const d=a?-13:10;
        poly([[-30,0],[d-24,-44],[d+24,-44],[30,0],[30,25],[0,30],[-30,25]],cloth,marketInk,1);
        line([[-29,2],[29,2]],gold,1.5);line([[-28,22],[0,26],[28,22]],gold,1.4);
        for(const u of [-20,20])wave(u,16,8,gold);
        flower(0,14,8,gold,marketRed);
      });
    }
    if(shelfOrder)ware(jobs[0].id,61,184,76);
    else if(fit.hand||rack)installedGear(fit,0,rack);
    else {
      shadowAt(61,207,75);
      workUnit(61,184,78,()=>{
        const spin=t*.0028,u=waver(370);
        if(id==='tea'||id==='flower')ctx.scale(-1,1);
        if(id==='flower')workFlowers('trim','bonsai',1);
        else if(id==='camera')workDarkroom('shoot',1,spin);
        else if(id==='robot')workToy('toyPlane',spin*4);
        else if(id==='shop')workMending('light','lamp',u,spin);
        else workKitchen(['steam','pour','mill','','churn','squeeze','pot'][kind],id,u,.4+.35*u,spin);
      });
    }
    if(shelfOrder)ware(jobs[1].id,334,184,74);
    else if(fit.items[1].level||rack)installedGear(fit,1,rack);
    else {
    if(n>1)ware(jobs[2].id,310,175,45);
    ware(jobs[1].id,337,192,70);
    if(n===3)ware(stock,306,207,44);

    }
    // One beat per guest. The front of the line advances as the previous
    // customer leaves with the displayed product. No rule actions are fired.
    if(site?.active){
      const beat=quiet ? .83:t/3090;
      const p=beat%1,lead=Math.floor(beat)+kind;
      const take=ease(clamp((p-.48)/.29)),start=ease(clamp((p-.84)/.36));
      const places=Math.min(3,n+(shop.staff?1:0)+site.helpers+(chief>=0?1:0));
      const queue=[[200,229],[254,262],[236,331],[267,400]];
      const guests=[0,chief>=0?6:3,7,shop.staff?1:2,4];
      const guest=(i,x,y,moving,carry=0)=>{
        const who=guests[(lead+i+guests.length)%guests.length],d=82+(y-229)*.13;
        if(y-d>door)return;
        walker(who,x,y,d,-1,moving,carry===1?stock:'');
        if(carry){
          const a=1-carry;
          if(a)workArt(stock,215*a+(x-13*d*depth/60)*carry-54*Math.sin(carry*Math.PI),
            108*a+(y-.4*d)*carry,53*a+.4*d*depth*carry);
          if(!i)star(x-30,y-d+8,Math.max(0,8-85*Math.abs(p-.78)));
        }
      };
      const d=ease(clamp(p/.35));
      const refill=ease(clamp((p-.81)/.19));
      shadowAt(215,123,52*(1-take+refill));
      if(!take)workArt(stock,215,108,53);
      if(refill)workArt(stock,215,123-15*refill,53*refill);
      guest(0,254-54*d-54*start,262-33*d+33*start,d<1||start>0,take);
      const out=ease(clamp((p+.16)/.36)),exit=clamp((p-.2)/.8);
      guest(-1,200-54*out+16*exit,229+33*out+245*exit,true,1);
      for(let i=1;i<=places;i++){
        const [a,b]=queue[i];
        if(b>door+100)break;
        const [c,f]=i===places?[254,door+112]:queue[i+1];
        const v=clamp((p-i*.05)/(i===places ? .68:.36)),u=ease(v);
        guest(i,c+(a-c)*u,f+(b-f)*u,v>0&&v<1);
      }
    }else{
      ware(stock,215,108,53);
      if(shop.open)walker(kind%4,207+4*waver(740),243,94,-1,false);
    }
    for(let i=0;i<10&&!quiet;i++){
      const p=(t/5800+i*.731)%1;
      circle(55+i*31+12*Math.sin(t*.001+i),205+i%4*19-p*94,1.8*Math.sin(p*Math.PI),'#fff5bda8');
    }
    ctx.restore();
    // Use the same projection as the drawn counters, including short displays.
    if(rack||modal==='guild'||!modal&&s.stage==='crafts'&&shop.owned)for(const i of [0,1]){
      const u=x+(w-390*k)/2+(i?329:61)*k,v=y-crop*k+183*depth*k;
      const base=rack?y+h:y+h-59;
      const a=Math.max(y,Math.min(base-54,Math.max(rack?y:175,v-54)));
      // Below 229 the switch-shop arrows may straddle the same vertical band.
      const narrow=!rack&&a<175&&g.sites.length>1;
      const left=narrow?(i?268:57):clamp(u-54,0,W-108);
      target(shelfOrder?jobs[i].id:'rack'+i,left,a,narrow?65:108,Math.max(54,Math.min(base,v+(rack?65:56))-a));
    }
  }
