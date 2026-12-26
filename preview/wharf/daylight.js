  // HJ-LIGHT-84 · Codex 2026-12-20. Coordinates refer to the painted banks, not the viewport.
  function riverLight(x,y,w,h,phase,buildings){
    const dusk=clamp(1-Math.abs(phase-1)),night=clamp(1-Math.abs(phase-2));
    const lit=night+.6*dusk,t=quiet?0:stamp*.001,r=w/390;
    const inView=(a,b,m)=>a>-m&&a<W+m&&b>topEdge-m&&b<groundEnd()+m;
    ctx.save();
    // Keep the tile texture. No blur, pixel readback, temporary surfaces or UI filters.
    if(dusk||night){
      const wash=(a,b,k)=>{
        if(!k)return;
        ctx.globalAlpha=k;
        const g=ctx.createLinearGradient(0,topEdge,W*.46,groundEnd());
        g.addColorStop(0,a);g.addColorStop(1,b);
        ctx.fillStyle=g;ctx.fillRect(0,topEdge,W,groundEnd()-topEdge+3);
      };
      ctx.save();
      ctx.globalCompositeOperation='multiply';
      const blend=ctx.globalCompositeOperation==='multiply';
      wash('#ffb855','#ab5374',dusk*(blend?.68:.3));
      wash('#506da6','#1a438d',night*(blend?.72:.5));
      ctx.globalCompositeOperation='source-over';
      wash('#ff994030','#bc184610',dusk);
      wash('#1d326428','#11134d36',night);
      ctx.restore();
      if(dusk){
        ctx.globalAlpha=.32*dusk;
        glow(x+w*.25,y+h*.035,w*.54,'#fff192ee');
      }
    }
    function lamp(a,b,d,i,post=false){
      if(!inView(a,b,d*5))return;
      if(post){
        oval(a,b+d*4,d*1.35,d*.46,'#48223894');
        line([[a,b],[a,b+d*4]],'#773215',d*.62);
        rounded(a-d,b+d*3.4,d*2,d*.66,d*.25,'#633224','#e6b369',.55);
      }
      const pulse=quiet?1:.96+.04*Math.sin(t*3+i);
      glow(a,b,d*4.9*pulse,'#ffaf169e');
      trans(a,b,quiet?0:.07*Math.sin(t*1.7+i),()=>{
        ctx.scale(d,d);
        line([[0,-1.73],[0,1.65]],'#ffd057',.16);
        rounded(-.56,-1.27,1.12,2.51,.2,'#943015','#ffcd54',.11);
        oval(0,0,1.08,1.06,grad(-1,2,'#f7461e','#c82716'),'#ffca4c',.16);
        oval(0,0,.81,1,'#ff781e');
        oval(0,0,.45,.97,'#ffd34e');
        circle(0,-.06,.38,'#fff4ac');
        if(d>3.8){
          line([[-.55,1.22],[.55,1.22]],gold,.18);
          for(let j=-1;j<2;j++)line([[0,1.56],[j*.23,2.26]],'#f94619',.15);
        }
      });
    }
    // Ripples at the moat, below the terrace, beneath the arch and by the landing.
    for(const [u,v] of [[.28,.16],[.086,.445],[.513,.633],[.273,.724],[.792,.719],[.5,.765],[.57,.895]]){
      const a=x+u*w,b=y+v*h;
      if(!inView(a,b,22*r)||buildings.some(q=>Math.abs(a-q.cx)<q.w*.49&&b>q.foot-q.h&&b<q.foot))continue;
      const c=Math.sin(t*1.42+19*v);
      if(lit){
        ctx.globalAlpha=lit*.56;glow(a,b,24*r,'#ffc64c9c');
      }
      ctx.globalAlpha=.36+lit*.49;
      for(let i=-3;i<=3;i++){
        const f=Math.sin(7*i+u*31+2*t);
        oval(a+(i+c+f*3)*r,b+i*2.8*r,(3+f*2.3)*r,.56*r,i%2||!lit?paper:'#ffbc45');
      }
      star(a+c*5*r,b-3*r,(2+1.6*c)*r);
    }
    if(lit){
      ctx.globalAlpha=lit;
      for(const [u,v] of [[.41,.55],[.608,.55],[.268,.643],[.805,.646],[.322,.425]]){
        lamp(x+w*u,y+h*v,3.9*r,29*u,true);
      }
      for(const {cx,foot,w:d,h:m,level,id} of buildings){
        const left=cx-d*.405,b=foot-m*(level===1?.37:.31);
        const a=cx-d*.065;
        ctx.save();
        ctx.globalAlpha=lit*(level?1:.55);
        ctx.globalCompositeOperation='lighter';
        glow(a,foot-m*.18,d*.37,'#ff9b2160');
        oval(a,foot,d*.32,m*.034,'#ff9c3738');
        if(level>1){
          ctx.fillStyle='#ffb4348a';
          for(let row=1;row<level;row++){
            const e=foot-m*(.25+row*(level===2?.26:.22));
            for(let i=-1;i<=1;i++){
              const u=a+i*d*.19;
              glow(u,e,d*.15,'#ff942678');
              for(let j=-1;j<=1;j++)ctx.fillRect(u+d*(.032*j-.012),e-m*.032,d*.024,m*.064);
            }
          }
        }
        ctx.restore();
        if(!level)continue;
        lamp(left,b,d*.051,cx*.01);
        if(level>1)lamp(cx+d*(id==='wheat'?.2:.31),b,d*.051,cx*.01+1);
      }
      for(let i=0;i<27;i++){
        const a=x+w*(.06+(i*.327)%.88)+r*7*Math.sin(t+i);
        const b=y+h*(.12+(i*.571)%.83)+r*4*Math.cos(t*.94+i*7);
        if(!inView(a,b,9*r))continue;
        ctx.globalAlpha=lit*(.55+.42*Math.cos(2*t+i*3));
        glow(a,b,7*r,'#fff955c7');circle(a,b,1.32*r,'#fffdb6');
      }
    }
    ctx.restore();
  }
