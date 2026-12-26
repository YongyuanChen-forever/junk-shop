  // HJ-DISPATCH-82 · Codex 2026-12-20. Same ferry as the fleet view.
  function dispatchScene(x,y,w,h,order,phase,elapsed){
    trans(x,y,0,()=>{
      ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();ctx.lineJoin=ctx.lineCap='round';
      const t=quiet?0:stamp,sin=Math.sin,load=phase==='load',away=phase==='sailing';
      const ms=away?(quiet?1700:elapsed):0,hoist=ease(clamp((ms-190)/470));
      const launch=ease(clamp((ms-330)/1370)),lift=ease(clamp(ms/380));
      const edge='#58301c',sun='#ffdc85',dye=order.site==='tea'?'#13715b':order.site==='noodle'?'#295795':'#bb3320';
      const skyline=Math.max(0,224-h)*.31;
      ctx.drawImage(sprites.harbor,0,-skyline,w,h*1.62+skyline*3.27);
      for(let i=0;i<22;i++){
        const a=w*((i*47+13)%100)/100,b=h*(.52+(i*37%45)*.01),p=sin(t*.002+i*3.3);
        oval(a+7*p,b,7+3*p,1,i%2?'#fcffc366':'#ceffef91');
        if(i%3===0)star(a,b,2+2*p);
      }
      for(let i=0;i<3;i++){
        const a=w+50-(t*.032+190)%(w+120)+i*17,b=h*.13+6*sin(i+t*.002),r=4*sin(t*.011-i);
        line([[a-6,b+r],[a-3,b+r*.45-1.7],[a,b],[a+3,b+r*.45-1.7],[a+6,b+r]],'#66392c',1.45);
      }

      const bx=w*(.5-.36*launch),by=h*(.74-.285*launch),k=Math.min(w/390,h/170)*(1-.64*launch);
      oval(bx,by+6*k,79*k,9*k,'#633a1944');
      for(let i=0;i<4;i++){
        oval(bx+k*(30*sin(i*4)+5*sin(t*.003+i)),by+k*(11+4*i),k*(15+5*sin(t*.004+i)),1.4*k,'#ffd07799');
      }
      if(launch){
        for(let j=0;j<18;j++){
          const q=(j/18+ms*.0016)%1;
          const a=bx+(40+90*q)*k,b=by+h*q*.15;
          if(a>w*.53)continue;
          oval(a,b+(j%2?1:-1)*q*11,(6+5*q)*k,2*k,'#c5ffed96');
        }
      }
      trans(bx,by,0,()=>{
        ctx.scale(k,k);
        // The pennant lifts while the last crate is tied down.
        const v=sin(t*.005)*2;
        line([[-9,-40],[-9,-111]],edge,4);line([[-10,-44],[-10,-111]],sun,1);
        line([[-73,-26],[-9,-107],[52,-30]],edge,1.4);
        poly([[-8,-111],[27,-109+v],[17,-102],[26,-95+v],[-8,-96]],dye,sun,1.6);
        flower(2,-103,6,sun,paper);
        trans(0,0,0,()=>{ctx.scale(-1,1);fleetPainting(-133,-117,266,160,1,t,quiet);});
        const base=-79+32*hoist,peak=-85-15*hoist;
        ctx.beginPath();ctx.moveTo(9,peak);ctx.lineTo(-39,peak+8);
        ctx.quadraticCurveTo(-47+v,(peak+base)/2,-45,base+9);
        ctx.lineTo(16,base+1);ctx.closePath();
        paint(grad(peak,15+35*hoist,paper,sun),edge,1.9);
        for(let j=0;j<=3;j++){
          const b=peak+(base-peak+1)*j/3;
          line([[-39-j*2,b+8],[9+j*2.5,b]],j%3?'#b27936':edge,j%3?1:2);
        }
        if(hoist>.2){
          const c=(peak+base)/2+4;
          circle(-14,c,16*hoist,dye,edge,1);
          flower(-14,c,13*hoist,paper,sun);
        }
        drawWalker(6,56,-25,49,t,quiet,-1,false);
        if(load){
          const g=sin(t*.006);
          glow(-47,-36,50+5*g);
          star(-63,-56,8+2*g);
          star(-30,-34,6-2*g);
        }
      });

      const deck=h-24;
      for(let j=0;j<6;j++){
        const a=.69*w+j*22;
        rounded(a,deck,22,32,2,j%2?'#c68248':'#d59955',edge,1.3);
        line([[a+5,deck+9],[a+6,deck+17]],'#99502d',1.4);
        circle(a+11,deck+4,1.4,edge);
      }
      const post=w*.71;
      if(!away){
        const rope=[[bx+67*k,by-20],[post-10,deck-16],[post,deck-13]];
        line(rope,edge,3.4);line(rope,sun,1.45);
      }
      rounded(post-6,deck-16,12,26,3,'#8d4926',edge,1);
      oval(post,deck-16,6,3,sun,edge,1);
      for(let j=0;j<3;j++)line([[post-6,deck-10+j*3],[post+6,deck-11+j*3]],sun,2);
      drawWalker(2,w*.947,h-8,59,t,quiet,-1,false);
      const u=w*.84,b=h-37;
      if(!lift)shadow(u,b+23,63);
      trans(u+(bx-48*k-u)*lift,b+(by-39*k-b)*lift-15*sin(lift*Math.PI),-.12*sin(lift*Math.PI),()=>{
        const d=k*lift+1-lift;ctx.scale(d,d);
        rounded(-24,-15,48,36,4,grad(-15,36,'#f3ba57','#aa5525'),edge,2);
        for(const i of [-16,16])rounded(i-2,-15,4,36,1,dye,edge,1);
        rounded(-26,-18,52,8,2,sun,edge,1.5);
        if(load||away){
          circle(0,2,18,paper,dye,1.6);
          exportDish(order,0,2,34);
        }else{
          oval(0,-13,22,4,edge);
          order.parts.forEach((p,i)=>workArt(p.id,11*(2*i+1-order.parts.length),-18,35));
        }
      });
    });
  }
