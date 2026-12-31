  // Match the supplied kitchen's 390×844 camera. Work in normalized canvas
  // coordinates, including the two touch bands and the painting's fireboxes.
  const hotX=i=>[45,153,255,346][i];
  const bounds=[0,98,205,301,390];
  function kitchenLayout(){
    const lip=H*391/844,small=H<731,staff=!!s.business.staff.bun;
    const d=Math.min(staff?116:133,H*(staff?.148:.158));
    const seatX=staff?[155,279]:[119,265];
    return {lip,small,d,seatX,orderY:lip-d-(small?43:34),board:H*715/844,
      hook:[343,95],mid:94};
  }
  const stoveY=i=>H*[510,524,532,516][i]/844;
  const foodNames=['包子','油条','煎蛋','豆浆'];
  function plateArt(n,x,y,d,h=d,rot=0){
    const a=sprites.hearthArt,w=a.width/4;
    trans(x,y,rot,()=>ctx.drawImage(a,(n%4)*w+1,Math.floor(n/4)*w+1,w-2,w-2,-d/2,-h/2,d,h));
  }
  function chefPortrait(x,y,d){
    circle(x,y,d*.5,'#ffedc2','#ae6534',2);
    ctx.save();ctx.beginPath();ctx.arc(x,y,d*.49,0,tau);ctx.clip();
    ctx.drawImage(sprites.afu,x-d*.54,y-d*.46,d*1.27,d*1.23);
    ctx.restore();
  }
  function stoveLabel(x,y,w,label,active=false,n=15){
    const fill=active?'#9a391e':'#224f42';
    shade(3,2,()=>rounded(x-w/2,y-15,w,30,13,fill,'#ffdc8d',1.35));
    text(label,x,y,n,'#fff5d3',w-10);
  }
  function kitchenBar(l){
    rounded(0,0,W,55,0,grad(0,55,'#351908c9','#46230b00'));
    for(const [x,w,id,t] of [[7,72,service?'serveBack':'back','‹ 回街'],[85,68,'bunTools','店务 ›']]){
      shade(4,2,()=>rounded(x,10,w,36,15,'#fff1cd','#905836',1.5));
      text(t,x+w*.5,28,16,'#59331d',w-10);
      target(id,x-2,0,w+4,59);
    }
    rounded(162,9,104,38,19,'#342516df','#ffd795',1.6);
    token(181,28,12);text(s.cash,224,28,18,paper,64);
    icons(302,28,false);icons(361,28,true);
    target('music',272,0,59,59);target('book',331,0,59,59);
    if(failedWrite){
      hits=[];
      rounded(116,68,112,52,12,'#96351d','#ffdc8d',1.4);
      text('保存失败',172,84,14,paper,98);
      text('点此重试',172,105,15,paper,98);
      target('retryStove',116,64,112,60);
    }
  }
  function counterGuestA1(l,index){
    const a=kitchen.seats[index],x=l.seatX[index],bottom=l.lip+1,d=l.d;
    const i=Hearth.jobs.indexOf(a.job),p=kitchen.pots[i],ready=p?.phase==='ready';
    const dir=index?1:-1;
    let receipt;
    for(let n=payments.length-1;n>=0;n--){
      if(payments[n].seat===index){receipt=payments[n];break;}
    }
    const t=receipt&&!quiet?stamp-receipt.at:2000;
    const arriving=ease(clamp((t-425)/315)),old=t<425;
    const travel=old?ease(clamp((t-120)/305)):1-arriving;
    const lead=x+dir*travel*d*.56,breath=quiet?0:Math.sin(stamp*.002+index*2)*1.4;
    const divider=(l.seatX[0]+l.seatX[1])/2;
    const left=index?divider:(s.business.staff.bun?97:38),right=index?347:divider;
    ctx.save();
    ctx.beginPath();ctx.rect(left,60,right-left,bottom-60);ctx.clip();
    ctx.globalAlpha*=1-travel;
    ctx.translate(lead,0);if(index)ctx.scale(-1,1);
    folk(old?receipt.who:a.who,0,bottom+2+breath,d);
    ctx.restore();
    if(old){
      ctx.save();ctx.globalAlpha*=1-travel;
      plateArt(8+receipt.i,lead,bottom+6,58,47);ctx.restore();
      return;
    }
    const cy=l.orderY,ship=Hearth.priority(s)===a.job;
    ctx.save();ctx.globalAlpha*=arriving;
    const y=cy+5*(1-arriving)+(ready&&!quiet?1.75*waver(165):0);
    const bg=ready?'#14463c':'#fff8df',rim=ready?'#ffdf97':'#884823';
    const desc=p?.phase==='passing'?'多谢啦':ready?foodNames[i]+'好了':['来笼包子','一份油条','煎个鸡蛋','来碗豆浆'][i];
    shade(4,2,()=>rounded(x-59,y-22,118,44,16,bg,rim,1.55));
    poly([[x-8,y+20],[x+2,y+31],[x+10,y+20]],bg);
    line([[x-8,y+21],[x+2,y+31],[x+10,y+21]],rim,1.55);
    plateArt(8+i,x-36,y,37,34);
    text(desc,x+17,y,15,ready?'#fff3ce':'#4c2d1b',71);
    if(ship)stoveLabel(l.small&&index?267:x,y-39,l.small?82:100,'含船单 '+s.guild.orders[0].bonus,true,14);
    if(t>765&&p?.phase!=='passing'&&!bunPreview().gift.canHang){
      rounded(x-35,H*414/844-12,70,25,10,'#69391fed','#fad58e',1);
      text(Hearth.names[a.who],x,H*414/844,13,paper,65);
    }
    ctx.restore();
    if(!changingSeat(index)){
      const top=Math.max(130,cy-29);
      target('seat'+index,left,top,right-left,(bunPreview().gift.canHang?H*.49-32:H*433/844)-top);
    }
  }
  function kitchenShelf(l,shop,g){
    const {lip,mid,hook:[hx,hy]}=l;
    const site=g.sites.find(v=>v.id==='bun'),rate=site?.rate||0;
    const gift=bunPreview().gift,drag=pressed?.id==='bunGift'&&pressed.drag;
    const hire=staffPlan(shop,g);
    if(site?.manager>=0){
      chiefPortrait(site.manager,259,85,45);
      stoveLabel(259,113,58,'掌柜',false,13);
    }
    if(shop.staff){
      const ms=fx?.id==='hireBun'&&!quiet?age():5000;
      const at=quiet?0:(stamp%5200)/5200;
      const lean=quiet?0:Math.sin(at*tau);
      const d=l.small?96:110,x=-9-(1-ease(clamp(ms/680)))*114+lean*3,y=lip-d*.91;
      ctx.save();ctx.beginPath();ctx.rect(0,y-3,98,lip-y+3);ctx.clip();
      ctx.drawImage(sprites.afu,x,y,d,d*.968);
      if(quiet||at<.76){
        const idx=Hearth.jobs.indexOf(shop.staff);
        ctx.globalAlpha=quiet?1:clamp(Math.min(at,.76-at)*10);
        plateArt(8+idx,x+d*.692,y+d*.69,d*.39,d*.34);
      }
      ctx.restore();
      // The counter radio is physically closer than the employee.
      ctx.save();ctx.beginPath();
      ctx.moveTo(0,H*.439);ctx.lineTo(9,H*.427);ctx.lineTo(57,H*.427);
      ctx.lineTo(64,H*.436);ctx.lineTo(64,H*.51);ctx.lineTo(0,H*.51);ctx.clip();
      ctx.drawImage(sprites.stoveRoom,0,0,W,H);ctx.restore();
      if(!(fx?.shift&&s.stage==='crafts'&&age()>2350)&&!(service&&counterPlan()?.site==='tea'))stoveLabel(53,mid,94,'阿福当班');
      if(ms<2450&&fx.shift)stoveLabel(190,mid,151,'每分 '+fx.shift.before+' → '+fx.shift.after,true);
    }else if(hire?.key==='staffOffer'){
      chefPortrait(60,mid-11,44);
      stoveLabel(60,mid+12,110,'雇阿福 '+shop.hireCost,true);
      target('staffOffer',3,61,112,67);
    }
    if(gift.active){
      const p=fx?.id==='hangGift'&&!quiet?ease(clamp(age()/475)):1;
      const u=195+(hx-195)*p,v=H*.49+(hy-H*.49)*p-55*Math.sin(p*Math.PI);
      line([[hx-16,hy-14],[hx,60],[hx+17,hy-14]],'#6e3312',1.6);
      shade(4,3,()=>giftIcon(gift.source,u,v,69));
    }
    if(gift.canHang){
      const y=H*.49;
      if(!drag){
        glow(174,y,42);giftIcon(gift.source,174,y,59);
        stoveLabel(224,y,65,'挂上 ›',true);
      }else glow(hx,hy,44);
      target('bunGift',130,y-31,130,62);
      target('bunHook',309,62,70,66);
    }else if(fx?.shift&&s.stage==='crafts'&&age()>2350){
      stoveLabel(54,mid,97,fx.shift.to==='roadBook'?'看下一步':'回旧铺 ›');
      target('hireVisit',4,mid-30,100,60);
    }else if(shop.staff&&service&&counterPlan()?.site==='tea'){
      stoveLabel(54,mid,97,'茶馆合约');
      target('serveBill',4,mid-30,100,60);
    }
    if(rate&&!failedWrite&&!(fx?.id==='hireBun'&&age()<2450)){
      shade(4,3,()=>rounded(116,mid-26,112,50,12,grad(mid-25,46,'#86532d','#482511'),'#edbd68',1.4));
      token(132,mid-4,10);
      text((g.amount?'收账 ':'待收 ')+g.amount,180,mid-10,15,paper,80);
      text(hire?.key==='staffCollect'?'收账可雇人':'本店 +'+rate+'/分',172,mid+11,13,'#fdd98d',103);
      if(g.amount)target('bunCollect',116,mid-30,112,60);
    }
    if(fx?.id==='collect'&&age()<1250)stoveLabel(172,mid,115,'收账 +'+fx.row.got);
  }
  function heatBubbles(x,y,w,h,p,light){
    ctx.save();
    for(let z=0;z<23;z++){
      const f=(z*.27+(quiet?0:stamp/680))%1;
      const a=z*2.4,r=Math.sqrt((z+2)/25);
      ctx.globalAlpha=.18+.71*Math.sin(Math.PI*f);
      circle(x+w*r*Math.cos(a),y+h*r*Math.sin(a)-4*f,(1+3*f)*p,light?'#ffffd1bd':'#ffd481b0',light?'#ecd9ac':'#fff9ce',.95);
    }
    ctx.restore();
  }
  function stoveDraw(l,i,ms,offers){
    const x=hotX(i),y=stoveY(i),raw=l.board,d=87;
    const p=kitchen.pots[i],phase=p?.phase,order=kitchen.seats.findIndex(a=>a.job===Hearth.jobs[i]);
    const nowServing=changingSeat(order);
    const needed=order>=0&&!nowServing,ready=phase==='ready',firing=phase==='cooking';
    const t=p?clamp((ms-p.start)/Math.max(1,p.end-p.start)):0;
    const f=firing?clamp((t-.16)/.84):ready?1:0;
    const carry=firing&&t<.16&&!quiet;
    const glowAt=ready&&needed;
    const offset=quiet?0:waver(226+i*5);
    // Firebox and metal rings are part of the painting, with local reflected light.
    if(firing){
      glow(x,H*.741,33+offset*2,'#ff9d1478');
      if(!quiet)for(let j=0;j<4;j++){
        const z=(stamp/540+j*.21)%1;
        circle(x+Math.cos(j*3+z)*14,H*.75-z*21,1.6-z,'#fff9a8');
      }
    }
    if(glowAt){
      glow(x,y,54,'#fff092c1');
      oval(x,y+2,i===3?29:38,17,null,'#ffef87',2.3);
    }
    if((firing||ready)&&!carry){
      if(i===0){
        plateArt(8,x,y-6,49+14*f,37+10*f);
        const lift=quiet?0:ease(clamp((f-.82)/.18));
        const close=quiet?1:ease(clamp(f/.2));
        if(firing&&lift<1){
          ctx.save();ctx.globalAlpha=1-lift;
          plateArt(12,x+1,y-6-31*(1-close+lift),d*.96,52,-.19*(1-close+lift));
          ctx.restore();
        }
        bunSteam(x,y-20,.74);
      }else if(i===1){
        const fry=ease(clamp((f-.15)/.7));
        ctx.save();ctx.globalAlpha=1-fry;
        plateArt(13,x,y+6-7*f,54,37,.48);
        ctx.globalAlpha=fry;
        plateArt(9,x,y+2-7*f,54+18*f,36+10*f,.4);ctx.restore();
        if(firing)heatBubbles(x,y+2,34,17,.92,false);
        else bunSteam(x,y-19,.49);
      }else if(i===2){
        oval(x-5,y,22+10*f,14+8*f,'rgba(255,248,201,'+(.42+.55*f)+')');
        circle(x-4,y-3,10,'#f3a023','#eb8225',1);
        ctx.save();ctx.globalAlpha=ease(clamp(f*1.33));
        plateArt(10,x-5,y-2,49+17*f,31+19*f);
        ctx.restore();
        if(!quiet&&f<.22)for(const m of [-1,1]){
          ctx.save();ctx.globalAlpha=1-f/.22;
          plateArt(14,x+m*(16+62*f),y-22-76*f,35,33,m*.42);ctx.restore();
        }
        if(firing)heatBubbles(x-4,y,30,18,.5,true);
        else bunSteam(x-6,y-23,.48);
      }else{
        oval(x,y-1,26,7,'#fff0c8','#ecd5aa',1);
        if(f<.55){
          const pour=quiet?0:ease(clamp((f-.32)/.23));
          ctx.save();ctx.globalAlpha=1-pour;
          plateArt(15,x-12*pour,y-13-24*pour,65,60,quiet?0:.1*Math.sin(f*42));
          circle(x+12*Math.cos(f*40)-12*pour,y-26+6*Math.sin(f*40)-24*pour,4,'#905532');
          ctx.restore();
          if(pour>0){
            line([[x-12*pour,y-19*pour],[x-5,y-15*pour],[x,y-2]],'#fff6d8',5*(1-pour)+1);
            oval(x,y-1,5+13*pour,2+4*pour,null,'#fffbea',1.4);
          }
        }else{
          heatBubbles(x,y-1,24,7,.91,true);bunSteam(x,y-19,.85);
        }
      }
    }
    if(carry){
      const a=ease(t/.16),sy=raw+(y-raw)*a;
      if(i===2){
        const shell=grad(sy-16,32,'#ffe6b0','#af5729');
        oval(x+7,sy,12,16,shell,'#8f4625',1);
        oval(x+4,sy-8,4,3,'#fff7d5a0');
      }else plateArt([8,13,14,7][i],x+10*Math.sin(a*Math.PI),sy,62-a*14,55-a*12,a*.38);
    }
    const cy=H*601/844;
    if(p&&phase!=='passing'){
      const out=needed?['出笼','捞起','起锅','盛一碗'][i]:'已备好';
      const label=firing?['蒸着呢','炸着呢','煎着呢','煮着呢'][i]:out;
      stoveLabel(x,cy,71,label,firing,14);
      if(glowAt){
        for(const m of [-1,1])star(x+m*32,y-22+offset*2,5+offset);
        line([[x-6,cy-20],[x,cy-26-2*offset],[x+6,cy-20]],'#fff3a6',2.5);
      }
    }
    const pick=needed&&!p,pressedHere=pressed?.id==='prep'+i;
    const z=raw+(pressedHere?4:pick?-2*offset:0);
    if(pick){
      glow(x,z,60,'#fffbd161');
      oval(x,z,42+offset,H*.055,null,'#fff0a9de',2);
      star(x+29,z-H*.046+offset,5+offset);star(x-24,z-H*.033-offset,6+offset);
    }
    if(pressedHere)glow(x,z,53,'#fff9d5ce');
    const ty=H*784/844+(pressedHere?2:0),c=pick?'#fff5cd':'#502a13';
    shade(3,2,()=>rounded(x-41,ty-17,82,34,9,pick?'#9d321c':'#ffefc6','#713814',1.35));
    rounded(x-38,ty-14,76,28,6,null,pick?'#ffcf7a':'#c78947',1);
    text(foodNames[i],x-21,ty,14,c,30);token(x,ty,6.4);
    text(offers[i].earn,x+21,ty,15,pick?c:'#14463c',29);
    // Do not let a finger held through a seat transition serve a hidden guest.
    target('pot'+i,bounds[i],H*471/844,bounds[i+1]-bounds[i],H*176/844);
    target('prep'+i,bounds[i],H*648/844,bounds[i+1]-bounds[i],H*164/844);
  }
  let totalsCache;
  function kitchenNote(){
    if(totalsCache?.state!==s){
      const rows=s.log.filter(r=>r.site==='bun'&&Hearth.jobs.includes(r.id));
      totalsCache={state:s,count:rows.length,amount:rows.reduce((n,r)=>n+r.got,0)};
    }
    rounded(0,H*813/844,W,H*31/844,0,'#361804b0');
    text(locked?'只读试玩 · 进度不保存':'本店已售 '+totalsCache.count+' 份',91,H*827/844,13,paper,172);
    circle(195,H*827/844,2,paper);
    text('手作入账 '+totalsCache.amount+' 币',287,H*827/844,13,paper,172);
    if(kitchen.pots.some(p=>p?.phase==='passing'))return;
    const seats=kitchen.seats.filter((a,n)=>!changingSeat(n))
      .sort((a,b)=>Number(b.job===Hearth.priority(s))-Number(a.job===Hearth.priority(s)));
    const phase=a=>kitchen.pots[Hearth.jobs.indexOf(a.job)]?.phase;
    const ready=seats.find(a=>phase(a)==='ready'),waiting=seats.find(a=>!phase(a));
    const index=Hearth.jobs.indexOf((ready||waiting)?.job);
    const raw=['生包子','面坯','鸡蛋','黄豆'];
    let label;
    if(stoveHint&&stamp-stoveHint.at<900)label=stoveHint.label;
    else if(ready)label='点'+['笼里的包子','锅里的油条','锅里的煎蛋','锅里的豆浆'][index]+'，递给'+Hearth.names[ready.who];
    else if(bunPreview().gift.canHang){
      const {name,hand,rate}=bunPreview().gift;
      label='挂上'+name+(hand?'，每份多赚 '+hand:'，每分多收 '+rate);
    }
    else if(seats.some(a=>phase(a)==='cooking'))label=waiting?'还能点'+raw[index]+'，两份一起做':'看火候，做好就能出餐';
    else if(seats.length===2&&index===0&&seats[1].job===Hearth.jobs[1])label='点生包子上笼，点面坯下锅';
    else if(waiting)label='点'+raw[index]+['上笼','下锅','下锅','煮浆'][index];
    else return;
    const w=Math.min(356,label.length*15+38),y=H*453/844;
    rounded(195-w/2,y-14,w,28,13,ready?'#154f40f2':'#432615e8',ready?'#ffe39a':'#dba363',1);
    text(label,195,y,14,paper,w-15);
  }
  function movingPlates(l,ms){
    for(const [i,p] of kitchen.pots.entries()){
      if(p?.phase!=='passing')continue;
      const slot=kitchen.seats.findIndex(a=>a.id===p.customer);
      const f=quiet?1:ease(clamp((ms-p.start)/(p.end-p.start)));
      const x=hotX(i)*(1-f)+l.seatX[slot]*f,y=stoveY(i)*(1-f)+(l.lip+6)*f-16*Math.sin(f*Math.PI);
      oval(x,y+19,32,9,'#54310f69');
      plateArt(i+8,x,y,70-16*f,54-10*f);
    }
    for(const r of payments){
      const age=stamp-r.at;
      if(age>1250)continue;
      const x=l.seatX[r.seat];
      if(!quiet)for(let z=0;z<5;z++){
        const f=ease(clamp((age-z*86-92)/620));
        if(f>0&&f<1)token(x+(181-x)*f+((r.seat?1:-1)*84+(z-2)*8)*Math.sin(Math.PI*f),l.lip+(28-l.lip)*f,10);
      }
      if(age<775)stoveLabel(x,l.lip+(age<425&&!quiet?-36:22),r.bonus?113:76,r.bonus?'+'+r.got+' 含船单 '+r.bonus:'+'+r.got,false,17);
    }
  }
  function kitchenDraw(){
    const l=kitchenLayout(),shop=game.business(s,'bun'),g=game.guild(s,Date.now()),ms=Date.now();
    const offers=kitchenOffers();
    ctx.drawImage(sprites.stoveRoom,0,0,W,H);
    if(!quiet)for(let n=0;n<22;n++){
      const x=36+n*13,y=H*(.385+.033*Math.cos(1.55*n));
      ctx.save();ctx.globalAlpha=.6*Math.max(0,Math.sin(stamp*.0014+n*2.4));
      line([[x,y],[x+3+n%6,y]],'#fff8c3',1.2);ctx.restore();
    }
    for(let i=0;i<2;i++)counterGuestA1(l,i);
    kitchenShelf(l,shop,g);
    for(let i=0;i<4;i++)stoveDraw(l,i,ms,offers);
    kitchenNote();
    movingPlates(l,ms);
    kitchenBar(l);
    if(pressed?.id==='bunGift'&&pressed.drag){
      line([[pressed.x,pressed.y],l.hook],'#fff498bf',2);
      giftIcon(bunPreview().gift.source,pressed.x,pressed.y,75);
    }
  }
