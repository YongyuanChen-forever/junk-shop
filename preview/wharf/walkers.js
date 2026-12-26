  // HJ-WALK-79 · Codex 2026-12-20 · drawn in 60 units, anchored at the soles.
  const walkerCoats=[
    ['#ffe073','#dc7722'],['#82bbe2','#214a85'],['#9edab2','#23756e'],['#83beb9','#255067'],
    ['#899cc8','#303f70'],['#ff9961','#bf3524'],['#ed7442','#992f18'],['#d4a4ee','#85417e']
  ];
  function drawWalker(index,x,footY,height,time,still,facing,walking){
    const i=index%8,[lit,dye]=walkerCoats[i],pole=i===3,bun=i===1||i===5;
    const rim='#512a21',hair=i===4?'#aca297':'#3a2727',skin='#ffcd91',sun='#ffe49d';
    const phase=(still?0:time)/(walking?126+i*3:425)+index*2.4;
    const sway=still?0:Math.sin(phase),step=walking?sway:0;
    const rise=walking?1.7*step*step:.6*sway;
    trans(x,footY,0,()=>{
      ctx.scale(facing*height/60,height/60);
      ctx.lineJoin=ctx.lineCap='round';
      oval(1,0,pole?28:15,3.8,'#49213959');
      for(const side of [1,-1]){
        const dx=side*(3.3+step*8),up=walking&&!still?Math.max(0,side*Math.cos(phase))*4:0;
        const leg=[[side*3,-14+rise],[dx*.62+up,-8-up*.5],[dx,-3-up]];
        line(leg,rim,7);line(leg,side>0?'#302f41':'#465670',5);
        oval(dx+1,-2.5-up,4.6,2.3,'#30232b',rim,.8);
        line([[dx-2,-1-up],[dx+4,-1-up]],paper,.9);
      }
      ctx.translate(0,rise);
      function basket(a,b,h){
        trans(a,b,sway*.09,()=>{
          line([[-7,h],[0,0],[7,h]],rim,2);
          line([[-7,h],[0,0],[7,h]],sun,.9);
          ctx.translate(0,h);
          rounded(-8,-1,16,9,4,grad(0,8,sun,'#cb6821'),rim,1.3);
          for(const u of [-4,0,4])line([[u,1],[u,6]],'#b46524',1);
          oval(0,-1,8.5,2,'#89351a',sun,1);
          circle(3,-2,3,'#ec5124');circle(-2,-2,3,'#ffb627');
          marketLeaf(0,-4,-.9,.18);
        });
      }
      if(pole){
        const bar=[[-26,-27],[-7,-30],[10,-30],[26,-27]];
        line(bar,rim,4);line(bar,'#efac4f',2);
        for(const a of [-23,23])basket(a,-27,14);
      }
      const arm=(side,u,v)=>{
        const sleeve=[[side*6,-26],[side*8,-20],[u,v]];
        line(sleeve,rim,9);line(sleeve,side===1?dye:grad(-25,8,lit,dye),7);
        if(side<0)line([[-8,-25],[-10,-21]],'#ffebb99e',1.5);
        circle(u,v,3.7,paper);circle(u+1,v+1,3.2,skin,rim,.95);
      };
      const greet=!walking&&(i===2||i===6);
      arm(1,greet?15:10-step*4,greet?-27+sway*3:-17);
      const hem=i===4||i===7?-7:-11;
      poly([[-7,-30],[6,-30],[11,hem-2],[2,hem],[-11,hem-1]],grad(-28,17,lit,dye),rim,1.6);
      line([[-8,hem-3],[1,hem-2],[9,hem-4]],sun,1.2);
      line([[-3,-30],[5,-24],[7,hem-4]],paper,1.3);
      line([[2,-21],[8,-22]],rim,1.6);
      circle(3,-21,1.1,sun);
      if(i===0||pole)arm(-1,pole?7:4,pole?-28:-18);
      else arm(-1,bun||i===7?5:-9+step*5,bun||i===7?-21:-15);
      if(!i)basket(5,-18,8);
      if(i===7)trans(11,-22,.4,()=>{ctx.scale(.19,.19);marketBouquet(true,true)});
      trans(.6,-42,step*.045+sway*.035,()=>{
        const curl=(u,v,r)=>circle(u,v,r,grad(v-r,r*2,i===4?paper:'#815038',hair),rim,1.3);
        if(!i||i===4||i===5)curl(-12,i===4?5:-10,6);
        if(i===5)curl(10,-10,6);
        curl(-1,0,14.7);
        oval(3,2.5,12,11,grad(-3,18,'#fff0be','#f9a568'),rim,1.35);
        oval(-8,4,3.5,4,skin,rim,1);oval(-8,4,1.5,2,'#eb936b');
        const blink=!still&&Math.cos(time*.002+index*4)>.991;
        for(const m of [1,11]){
          oval(m-1,7,2.5,1.4,'#f68865');
          if(i!==2)line([[m-1.6,-.8],[m,-1.4],[m+1,-1.2]],hair,1.1);
          if(blink||i===4||i===6)line([[m-1.8,3],[m,2],[m+1.6,3]],rim,1.4);
          else{
            oval(m,3,1.7,2.4,'#321f22');circle(m-.45,2,.65,paper);
          }
          if(i===2)circle(m,3,4.4,null,'#42242a',1.4);
        }
        if(i===2){
          line([[-8,1],[-4,3]],rim,1.3);line([[5,3],[7,3]],rim,1.3);
        }
        ctx.beginPath();ctx.moveTo(4,8);ctx.quadraticCurveTo(6,11,8,8);
        paint(null,rim,1.2);
        if(i===6){
          oval(6,9,2.5,1.5,'#b64430');
          poly([[1,8],[4,5],[8,5],[11,8],[6,7]],hair,hair,.8);
        }
        ctx.beginPath();ctx.moveTo(-9,4);ctx.quadraticCurveTo(-4,1,-3,-4);
        ctx.quadraticCurveTo(2,-2,7,-9);ctx.quadraticCurveTo(11,-3,15,-3);
        ctx.bezierCurveTo(12,-19,-17,-20,-9,4);
        paint(grad(-15,10,i===4?paper:'#7c4630',hair),rim,.85);
        ctx.beginPath();ctx.arc(-1,0,13,3.45,4.45);paint(null,'#ffca8291',1.6);
        trans(-2,-9,-.4,()=>oval(0,0,4,1.3,'#ffd09065'));
        if(i===1||i===6){
          const cap=i===6?'#314364':'#92603b';
          oval(0,-11,15,6.5,grad(-17,12,i===6?'#7996b8':sun,cap),rim,1.3);
          oval(7,-6,12,2.8,cap,rim,1.2);
          circle(3,-10,1.8,sun);
        }else if(pole){
          oval(1,-6,19,3.6,'#95511d',rim,1.3);
          poly([[-18,-6],[-2,-17],[4,-17],[20,-6],[2,-4]],grad(-17,13,sun,'#d68121'),rim,1.2);
          line([[-8,-7],[-1,-15],[7,-7]],sun,1.3);
        }else if(!i){
          ctx.beginPath();ctx.moveTo(-13,3);ctx.quadraticCurveTo(-14,-12,3,-14);
          paint(null,'#cf351f',5);
          for(const p of [[-12,0],[-10,-7],[-4,-12]])circle(...p,1,paper);
        }else if(i!==2)flower(-11,-5,5,i===4?sun:'#ff6680',paper);
      });
      if(bun){
        trans(10,-24+(walking?0:2*sway),.1,()=>{
          oval(0,0,7,5.8,grad(-5,11,'#fffde7','#f5c37c'),rim,1.1);
          for(const n of [-1,0,1])line([[n,-5],[3*n,-2]],'#c6803b',1);
        });
      }
    });
  }
