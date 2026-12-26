  // HJ-ROOM-81 · Codex, 2026-12-20. Original vector dressings for the ten stores.
  // Beam at 38, till at 131, then a clear aisle between the two worktables.
  function roomDecor(id,t,fit,cloth){
    const edge='#60351c',sun='#ffde8b',shade='#53201650',p=t/900;
    const [left,right]=fit.items.map(v=>v.level),tier=left+right;
    const pin=(x,y)=>circle(x,y,2.2,sun,edge,.85);
    const knot=(x,y)=>{
      line([[x,y],[x,y+16]],sun,1.6);
      for(let j=-1;j<=1;j++)line([[x+j,y+12],[x+2*j,y+21]],marketRed,1.6);
      diamond(x,y+7,9,edge);diamond(x,y+7,7,sun);circle(x,y+7,2,cloth);
    };

    // The runner grows as equipment fills the room. Inlay both cabinet doors
    // individually so each investment has a visible home, even on short screens.
    if(tier){
      const y=216+tier*14,w=51+tier*4;
      poly([[151,174],[239,174],[195+w,y],[195-w,y]],shade);
      ctx.save();
      poly([[151,171],[239,171],[195+w,y-3],[195-w,y-3]],cloth,edge,1);
      ctx.clip();
      rounded(113,171,166,y-171,0,grad(171,y-171,'#4a160772','#ffd58126'));
      for(const a of [108,133,175,207]){
        poly([[a,y],[a+9,y],[a+88,173],[a+74,173]],'#ffe3841f');
      }
      line([[156,174],[234,174],[188+w,y-8],[202-w,y-8],[156,174]],sun,1.2);
      line([[158,177],[232,177],[184+w,y-11],[206-w,y-11],[158,177]],gold,.6);
      for(const side of [-1,1])for(let j=1;j<=tier;j++){
        const u=j/(tier+1),x=195+side*(30+(w-47)*u);
        diamond(x,178+u*(y-198),4,'#fff2adba');
      }
      ctx.restore();
      for(let u=199-w;u<193+w;u+=5)line([[u,y-3],[u,y+1]],sun,1.7);
      if(tier>=3)for(let i=-3;i<=3;i++)diamond(195+i*15,y-16,6,sun);
      if(tier===6)for(const x of [172,218])wave(x,y-28,14,gold);
    }
    for(const side of [-1,1]){
      const lv=side<0?left:right;
      trans(195+side*57,146,0,()=>{
        rounded(-24,-11,48,22,3,lv?cloth:shade,lv?sun:'#ffc781',1);
        rounded(-23,-10,46,20,3,grad(-10,20,'#4511024d','#ffcb7226'));
        if(lv>1)rounded(-22,-9,44,18,2,null,gold,.8);
        if(lv===3)for(const x of [-18,18])flower(x,0,3,sun,cloth);
        for(let i=0;i<lv;i++)diamond((2*i+1-lv)*5,0,6,sun);
        if(!lv)trans(0,0,.785,()=>rounded(-3,-3,6,6,.5,null,gold,.8));
      });
    }

    if(id==='bun'||id==='noodle'){
      const bowl=id==='noodle';
      rounded(70,36,250,5,2,'#bc7835',edge,1);
      for(let i=-4;i<=4;i++)trans(195+i*27,40,.027*Math.sin(p+i),()=>{
        const d=(Math.abs(i)>2?32:14)+(bowl?3:0);
        rounded(-13,1,26,d+2,bowl?2:11,shade);
        rounded(-13,-1,26,d,bowl?2:11,grad(1,d,cloth,bowl?'#39709e':'#ee622f'),edge,1);
        for(const x of [-10,10])line([[x,1],[x,d-9]],'#ffdb9b66',1.2);
        if(bowl)wave(0,d-6,9,paper);
        else{
          circle(0,d-8,4,sun);circle(0,d-8,2.4,paper);
          for(const u of [-7,7])diamond(u,d-8,3,gold);
        }
        if(d>24)line([[-11,5],[11,5]],gold,1);
      });
      for(const x of [88,302])knot(x,bowl?73:69);
    }else if(id==='wheat'||id==='milk'){
      const dairy=id==='milk',accent=dairy?'#8bcbc9':'#f4b843';
      for(let i=0;i<15;i++){
        const x=67+i*17,a=i%2;
        rounded(x,35,17,23,7,a?paper:accent,edge,.85);
        rounded(x,43,17,6,0,a?accent:cloth);
        line([[x+2,38],[x+2,51]],'#fffbd875',1.6);
      }
      rounded(63,33,263,6,2,cloth,edge,1);
      for(const x of [93,297])trans(x,39,.09*Math.sin(p+x),()=>{
        line([[0,0],[0,25]],edge,2);
        if(dairy){
          circle(0,41,4,edge);
          ctx.beginPath();ctx.moveTo(-13,39);ctx.bezierCurveTo(-5,33,-15,19,0,19);
          ctx.bezierCurveTo(15,19,5,33,13,39);ctx.closePath();
          paint(grad(21,18,sun,'#b45c1e'),edge,1.2);
          rounded(-14,37,28,4,2,sun,edge,1);star(-4,26,4);
          marketBow(0,15,.47);
        }else marketItem('wheat',0,31,49);
      });
    }else if(id==='tea'||id==='flower'||id==='fruit'){
      const tea=id==='tea',fruit=id==='fruit';
      for(const side of [-1,1])trans(195,37,0,()=>{
        ctx.scale(side,1);
        ctx.beginPath();ctx.moveTo(-5,0);ctx.quadraticCurveTo(49,5,119,-3);
        ctx.quadraticCurveTo(88,44,0,4);paint(cloth,edge,1.3);
        ctx.beginPath();ctx.moveTo(6,4);ctx.quadraticCurveTo(87,34,116,1);
        paint(null,sun,1.4);
        if(tea){
          for(let j=0;j<3;j++){
            const x=87+j*14,h=35+14*(j%2);
            line([[x,0],[x,h]],'#345632',3.7);line([[x-1,0],[x-1,h]],'#a7bd5b',1);
            for(const k of [-1,1])marketLeaf(x,h-2,k*2.3+.16*Math.sin(p+j),.66,'#478451');
            line([[x-2,h-13],[x+2,h-13]],sun,1);
          }
        }else for(let j=0;j<8;j++){
          const x=11+j*15,y=8+7*Math.sin(j*.49)+(j>4?(j-4)*9:0);
          trans(x,y,.09*Math.sin(p+j),()=>{
            marketLeaf(-1,0,-1.16,.51);marketLeaf(0,2,2,.47,'#358251');
            if(fruit)marketApple(0,6,j%2?7.5:5,'#ff8a17');
            else{
              flower(0,5,10,'#882837',sun);flower(0,5,9,j%2?'#ef7197':paper,sun);
              flower(0,5,6,j%2?'#d7355f':'#ffb38b',sun);
            }
          });
        }
      });
      if(tea)marketBow(195,42,.61);
    }else if(id==='camera'||id==='robot'){
      const toys=id==='robot';
      ctx.beginPath();ctx.moveTo(66,33);ctx.quadraticCurveTo(195,57,324,33);paint(null,edge,2);
      for(let i=-4;i<=4;i++)trans(195+i*27,45-.52*i*i,.09*Math.sin(p+i)-.04*i,()=>{
        if(toys){
          poly([[-12,0],[12,0],[0,19]],['#ec5231','#2a9c91','#ffbf36'][(i+4)%3],edge,.85);
          star(0,6,5,paper);
        }else{
          rounded(-11,0,22,23,.5,paper,edge,.9);
          ctx.drawImage(sprites.town,110+(i+4)*79,230+(i*i%5)*146,239,214,-9,2,18,16);
          rounded(-9,2,18,16,0,'#894b2550');
          rounded(-2,-4,4,9,1,gold,edge,.8);
        }
      });
      if(toys)for(const x of [99,291])trans(x,70,Math.sin(p)*.14,()=>{
        line([[0,-27],[0,0]],edge,1);
        workUnit(0,0,42,()=>workToy('toyPlane',t*.006));
      });
    }else{
      // Twin weight-driven clocks for the watchmaker.
      for(const x of [95,295]){
        rounded(x-10,45,20,55,9,cloth,edge,1.4);
        rounded(x-7,55,14,42,7,edge,gold,.8);
        trans(x,57,.15*Math.sin(t*.003),()=>{
          line([[0,0],[0,31]],sun,2);circle(0,31,5,sun,edge,1);star(-1,29,3,paper);
        });
        circle(x,54,18,cloth,edge,1.2);circle(x,54,15,sun,edge,.8);
        circle(x,54,13,paper,edge,.9);
        for(let i=0;i<12;i++)trans(x,54,i*tau/12,()=>line([[0,-12],[0,i%3?-11:-9]],edge,1.2));
        trans(x,54,t*.00004+x,()=>line([[0,0],[0,-7]],edge,2.3));
        trans(x,54,t*.00048,()=>line([[0,0],[0,-10]],marketRed,1.6));
        pin(x,54);
      }
    }
    if(tier>=2)for(const x of [66,324]){
      marketBow(x,43,.51);
      if(tier>=4)knot(x,51);
    }
  }
