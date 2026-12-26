  // Every doorway is also its touch target. Prices are net of the purchase.
  function portrait(id,x,y,d){
    circle(x,y,d*.5,'#ffdfa3',paper,2);
    ctx.save();circle(x,y,d*.49);ctx.clip();
    folk(id,x,y+d*.54,d*1.06);
    ctx.restore();
  }
  function frontView(x,y,w,h){
    const a=sprites.front;
    ctx.save();rounded(x-w/2,y-h/2,w,h,6);ctx.clip();
    ctx.drawImage(a,0,a.height*.273,a.width,a.height*.47,x-w/2,y-h/2,w,h);
    ctx.restore();
  }
  function handHint(x,y,inBook=false){
    // A small drawn pointing hand is readable even with reduced motion enabled.
    if(pressed||modal&&!inBook)return;
    const q=waver(335);
    circle(x,y,12+2*q,null,'#fffadcac',2);
    trans(x+1,y+2+q*3,-.41,()=>{
      shade(3,1,()=>{
        const edge='#88441c',face='#fff8d6';
        rounded(-5,-1,10,28,5,face,edge,1.8);
        rounded(-5,13,29,23,8,face,edge,1.8);
        for(let i=0;i<3;i++)rounded(3+i*7,10+i*3,8,15,4,face,edge,1.5);
        trans(-8,25,-.7,()=>rounded(-4,-8,9,20,4,face,edge,1.8));
        rounded(-4,13,9,16,2,face);rounded(-7,21,29,12,5,face);
        rounded(-3,32,23,7,3,'#ed6d38',paper,1.4);
      });
    });
  }
  function risingArrows(x,y){
    for(let i=0;i<2;i++){
      const v=y-14*i+5*waver(250);
      const arrow=[[x-9,v],[x,v-7],[x+9,v]];
      line(arrow,'#603515',6);line(arrow,'#ffe588',3);
    }
  }
  function actionBar(id,title,amount,note){
    const y=H-58,down=pressed?.id===id?2:0;
    // A single price tag is also a tap alternative to handling the object.
    trans(195,y+down,0,()=>{
      shade(6,3,()=>rounded(-148,-27,296,54,26,'#174940','#ffd690',1.6));
      if(amount)token(-118,0,14);
      else cloth(-118,1,-.15,.64);
      type(title+(amount?'  '+signed(amount):''),-39,0,20,paper,700,'kai','center',135);
      line([[40,-13],[40,13]],'#d8bc7b',1.2);
      text(note,90,0,16,gold,85);
    });
    target(id,40,y-31,310,62);
  }
  function objectChoice(id,x,y,label,amount,paint,caption){
    const card=['tvChoice','board'].includes(s.stage);
    if(pressed?.id===id)glow(x-39,y,55);
    if(card)shadow(x-43,y+23,66);
    shade(4,2,()=>paint(x-44,y,60));
    text(label,x+30,y-12,17,card?ink:paper,89);
    text(caption||('净赚 '+amount),x+30,y+13,15,card?rust:gold,90);
    target(id,x-86,y-39,172,78);
  }

  // The same four landmarks remain in place from the opening sale to the first sailing.
  const landmarks={bun:'早餐店',flower:'花铺',noodle:'面馆',wheat:'麦田',milk:'牧场',fruit:'果园',tea:'茶馆',camera:'照相馆',robot:'玩具铺',shop:'桥头分店',dock:'渡口',store:'杂货摊',staff:'旧货柜'};
  const appointments=[null,null,
    ['tea','灯会要添茶座，帮个忙？','茶馆回礼'],
    ['staff','小满来了，分件活给她','安排上工'],
    ['store','帮桂奶奶挑两样消暑货','上架两样'],
    ['dock','看瓷瓶，帮街坊筹灯钱','上船鉴宝'],
    ['camera','装个镜头，还是挂灯笼？','帮忙布置'],
    ['dock','放河灯，大家一起合影','点河灯'],
    ['shop','阿远找到老录像了，缺台电视','调电视'],
    ['shop','联营备货只付一次，不用买店','备货 120'],
    ['shop','两边的客人都在等','找小满'],
    ['robot','玲姐带来一根旧发条','装发条'],
    ['dock','两把老壶，哪把真？','夜船鉴宝'],
    ['shop','小满刷好了新招牌','挂招牌'],
    ['shop','街坊搬着板凳来了','放映夜']];
  function appointment(){
    if(s.continuous||s.done)return null;
    const w=game.empireTask(s)||game.wharfTask(s);
    if(w)return {site:w.site,story:w.hint,action:w.title};
    const a=appointments[s.day];
    return a?{site:a[0],story:a[1],action:a[2]}:null;
  }
  function auctionTools(y,loss){
    const pair=s.stage==='kettle',color=pair?green:paper;
    for(const buy of [false,true]){
      const x=buy?287:101,can=!buy||game.canBuyout(s);
      if(buy){
        token(x-44,y-12,16);token(x-27,y-22,15);token(x-25,y,15);
      }else tool(7,x-33,y-12,64);
      text(buy?'买断 −80':'代拍',x+32,y-13,18,color,93);
      const info=buy?can?'最多亏 '+loss:'资金不足':'不垫钱 · 抽 20%';
      text(info,x,y+32,15,pair?buy?rust:ink:gold,154);
      if(can)target(buy?'buyout':'consign',x-85,y-47,170,99);
    }
  }
  function questPin(x,y){
    guidePoint={x,y};
    const dy=y+3*waver(255);
    glow(x,dy,40,'#ffb80da8');
    shade(4,2,()=>{
      poly([[x-8,dy+14],[x,dy+26],[x+8,dy+14]],'#ffe8a2');
      circle(x,dy,19,'#b63319','#fff0b3',2.6);
      circle(x,dy,15,null,'#ef9563',1);
      text('!',x,dy,24,'#fff5c7');
    });
  }
  function netPlate(x,y,title,amount,active,complete=false){
    const w=complete?title.length*16+45:amount?title.length*16+amount.length*8+53:title.length*16+27;
    const left=-w/2;
    trans(x,y,0,()=>{
      shade(4,2,()=>{
        rounded(left,-16,w,32,15,active?'#9b351c':complete?'#235a49':'#123e39','#ffe6ac',1.4);
        if(active)rounded(left+3,-13,w-6,26,12,null,'#edaf61',.8);
      });
      const start=left+13;
      text(title,start,0,15,paper,title.length*16,'left');
      if(complete)check(-left-17,0,9);
      else if(amount){
        const cx=start+title.length*16+13;
        token(cx,0,8.5);
        type(amount,cx+11,1,15,'#ffdd86',800,'num','left',w-13-(cx+11-left));
      }
    });
  }
  function door(id,x,y,mh,top,q){
    const a=game.catalog[id],visit=game.canVisit(s,id),main=q?.site===id;
    const status=main?'task':visit?id:'';
    const repair=id!=='tea'&&(s.day>1||s.parts);
    const amount=repair?'+'+(a.base-a.buy)+'~'+(a.full-a.buy):'+'+(a.base-a.buy);
    const pos=y+(pressed?.id===status?3:0);
    if(visit&&introOrder()){
      firstDoor(id,x,pos);
      target(status,x-89,Math.max(154,top+mh*(id==='camera'?.19:.525)),178,
        pos+15-Math.max(154,top+mh*(id==='camera'?.19:.525)));
      return;
    }
    if(main)questPin(x,pos-61);
    else if(visit){
      const k=pos-44+2*waver(365),r=s.day===1?27:21;
      glow(x,k,r*1.7);
      shade(4,2,()=>circle(x,k,r,'#fff1cb','#c38135',1.8));
      circle(x,k,r-3,null,'#fffdf2',1.3);
      item(a.item,x,k,r*1.72);
    }
    netPlate(x,pos,a.shop,main?'':amount,main,!status);
    if(status){
      const cap=top+mh*({tea:.07,camera:.19,robot:.525}[id]);
      target(status,x-89,cap,178,pos+23-cap);
    }
  }
  function tradeSource(row){
    return ({snack:'tea',pot:'tea',lens:'camera',lantern:'tea',tvKeep:'shop',tvSell:'shop',
      windSale:'robot',windWindow:'robot',nightOrder:'dock',dispatch:'shop',night:'dock',
      lift:'shop',hang:'shop',shelf:'store',consign:'dock',buyout:'dock',watch:'staff',
      repair:'shop',grocery:'shop',teaPack:'tea',photoSell:'camera',routeGuests:'dock',routeGoods:'dock'})[row.id]||row.id;
  }
  function tradeFlight(row,where){
    if(!where||!fx||age()>1130||row.profit<=0||fx.row!==row)return;
    const [x,y]=where,t=age();
    for(let j=0;j<6;j++){
      const p=clamp((t-j*53)/750);
      if(p>0&&p<1)token(x+(219-x)*p+Math.sin(p*Math.PI)*(53-j*14),y+(31-y)*ease(p),10);
    }
  }
  // HJ-RAIL · fore parapet in painted bridge coordinates. The far rail is already in the scene.
  function stoneRail(x,y,w,h,night=false){
    if(x+w<0||x-w>W||y+h<0||y-h>H)return;
    ctx.save();ctx.translate(x,y);ctx.scale(w/137,h/62);
    const lit=night?'#ffd595':'#fff7dd',stone=night?'#d59067':'#f7d2a5';
    const edge=night?'#502c38':'#966441',side=night?'#76443d':'#bd8d65';
    function arch(b,d,c){
      ctx.beginPath();ctx.moveTo(-137,62+b);
      ctx.quadraticCurveTo(0,-62+b,137,62+b);
      paint(null,c,d);
    }
    arch(-2,5,side);arch(-4,3,lit);
    arch(-18,9,edge);arch(-19,7,stone);arch(-22,2.5,lit);
    for(const a of [-137,-82,-28,28,82,137]){
      const b=62*a*a/(137*137);
      rounded(a-7,b-22,14,23,1.5,stone,edge,1.2);
      rounded(a-7,b-21,5,21,1,side);
      rounded(a-9,b-4,18,7,1.4,stone,edge,1);
      line([[a-8,b-4],[a+8,b-4]],lit,2);
      line([[a-6,b-22],[a+6,b-22],[a+6,b-6]],lit,1.7);
      circle(a,b-28,6.5,grad(b-33,11,lit,side),edge,.9);
      oval(a+2,b-31,3.9,2.8,lit);
      circle(a+1,b-15,1.6,side);
    }
    ctx.restore();
  }
  function bankRail(x,y,w,h){
    stoneRail(x+532*w/1024,y+904*h/1536,137*w/1024,62*h/1536);
  }
  function oldRail(x,y,w,h,night){
    stoneRail(x+444*w/1086,y+671*h/1448,184*w/1086,84*h/1448,night);
  }
  function drawTown(q,opening){
    const counterY=H-172,top=opening?36:88,h=counterY-top+(opening?91:0);
    const night=isDusk(),r=last();
    ctx.drawImage(night?sprites.dusk:sprites.town,0,top,W,h+3);
    springWater(top,h,night);
    oldRail(0,top,W,h+3,night);
    if(has('pot'))unit(game.pots(s).target,128,top+h*.352,31);
    else if(has('seat'))goods(0,128,top+h*.352,24);
    if(has('lantern'))for(let i=0;i<3;i++){glow(41+i*52,top+h*.236,36);object(3,41+i*52,top+h*.236,40);}
    if(has('lens'))star(307,top+h*.33,8+2*waver());
    if(s.day===1){item(0,125,top+h*.35,31);notes(125,top+h*.35,32);}
    const points={tea:[99,top+h*.423],camera:[295,top+h*.548],robot:[99,top+h*.79],
      dock:[304,top+h*.8],shop:[310,counterY+12],staff:[78,counterY+18],store:[193,counterY+18]};
    for(const id of game.street)door(id,...points[id],h,top,q);
    if(opening&&(!pressed||pressed.id!=='spare')){
      const open=game.street.filter(id=>game.canVisit(s,id));
      if(open.length===1&&stamp-guideStarted>4200&&!quiet){
        const [x,dy]=points[open[0]];handHint(x+54,dy+4);
      }
    }

    rounded(0,top,W,68,0,grad(top,68,'#103e35','#103e3500'));
    tradeFlight(r,points[tradeSource(r)]);
  }
