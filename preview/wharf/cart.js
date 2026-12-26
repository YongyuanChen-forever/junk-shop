  // HJ-WAGON-84 · Codex, 2026-12-20. Travel along the route drives the gait.
  function riverWagon(from,to,x,y,d,direction,progress,moving,grade){
    const ink='#54271b',mane='#432223',brass='#ffcd66',rust='#ba301e',leather='#873917';
    const go=moving&&!quiet,phase=go?progress*tau*8:0;
    const sway=Math.sin(phase),bob=1.5*sway*sway;
    const bar=(p,w,c)=>{line(p,ink,w+2.7);line(p,c,w);};
    const shape=(x,y,arcs,c,edge=ink)=>{
      ctx.beginPath();ctx.moveTo(x,y);
      for(const a of arcs)ctx.bezierCurveTo(...a);
      ctx.closePath();paint(c,edge,1.8);
    };
    trans(x,y,grade,()=>{
      ctx.scale(direction*d/156,d/156);
      ctx.lineCap=ctx.lineJoin='round';
      oval(-36,-2,40,6,'#46200951');
      oval(36,-2,31,5,'#46200956');
      const coat=grad(-36,24,'#ffb354','#b74a20');
      function legs(front){
        for(const k of [-1,1]){
          const a=phase+(front?0:Math.PI)+(k===1?0:Math.PI);
          const stride=go?Math.cos(a)*7:front?-2:2;
          const rise=go?Math.max(0,-Math.sin(a)):0;
          const u=k>0?49:23,v=u+stride,t=front?-3:-6;
          const ankle=[v-rise*3,t-rise*6];
          const joints=[[u,-22-bob],[u+stride*.5+k*(3+rise*3),-13-rise*3],ankle];
          bar(joints,4.3,front?'#d47032':'#77321d');
          line([ankle,[v-rise*3-1,ankle[1]-3]],paper,4);
          rounded(ankle[0]-2.6,ankle[1]-1,7,4,1.6,mane,ink,1);
        }
      }
      legs(false);
      trans(0,-bob,0,()=>{
        trans(23,-30,.15*sway,()=>{
          shape(2,-2,[[-15,-11,-11,15,-20,18],[-7,22,-10,7,1,4]],mane);
          line([[-2,-1],[-7,0],[-12,10]],'#9c573b',1.4);
        });
        shape(23,-35,[[37,-34,39,-27,46,-43],[49,-54,63,-55,59,-41],
          [57,-26,61,-13,41,-14],[33,-12,16,-13,15,-24],[15,-30,18,-35,23,-35]],coat);
        shape(40,-32,[[46,-43,39,-51,57,-53],[50,-47,56,-37,40,-32]],mane);
      });
      legs(true);
      trans(0,-bob,0,()=>{
        line([[19,-22],[22,-26],[26,-26]],'#ffd18b',1.7);
        rounded(27,-34,15,14,4,'#14645f',ink,1.6);
        line([[28,-29],[28,-23],[40,-23],[41,-28]],brass,1.6);
        bar([[48,-39],[51,-28],[55,-22],[49,-16]],4.7,rust);
        bar([[-16,-21],[37,-23],[52,-26]],3,brass);
        circle(51,-26,4,brass,ink,1.5);circle(51,-26,1.5,paper);
        trans(58,-46,sway*.084,()=>{
          for(const u of [-5,4])poly([[u,-6],[u-4,-18],[u+4,-11],[u+5,-5]],'#ce5c29',ink,1.8);
          shape(-7,-5,[[-1,-16,9,-11,12,-2],[13,4,21,5,17,12],
            [13,18,8,13,2,9],[-5,8,-12,2,-7,-5]],coat);
          shape(-10,-2,[[-11,-12,-2,-16,8,-8],[3,-9,2,-5,-10,-2]],mane);
          poly([[7,-7],[10,-4],[15,5],[13,6]],paper);
          oval(12,10,6.8,5.5,'#ffd19c',ink,1.5);
          circle(14,9,1.6,mane);
          oval(5,-1,2.4,3,mane);circle(5.5,-2,1,paper);
          line([[-6,-8],[-2,3],[7,10],[14,4]],ink,3.7);
          line([[-6,-8],[-2,3],[7,10],[14,4]],brass,1.4);
          ctx.beginPath();ctx.moveTo(7,10);ctx.quadraticCurveTo(-21,21,-56,15);
          paint(null,ink,1.6);circle(7,10,2.5,brass,ink,1.1);
        });
      });
      trans(0,-.5*bob,0,()=>{
        rounded(-73,-52,47,32,4,leather,ink,2);
        for(const a of [-69,-30])bar([[a,-52],[a,-22]],3,brass);
        workArt(from,-50,-39,37);
        ctx.save();ctx.beginPath();ctx.rect(-26,-68,40,30);ctx.clip();
        drawWalker(6,-14,-13,51,phase*105,!go,1,false);ctx.restore();
        rounded(-22,-38,15,13,4,grad(-38,12,'#73b7ac','#126656'),ink,1.3);
        shape(-77,-49,[[-68,-77,-37,-79,-23,-49],[-40,-51,-61,-44,-77,-49]],
          grad(-70,21,'#ff8351',rust));
        for(const a of [-66,-49,-32]){
          oval(a,-49,9,5,rust,ink,1.6);
          line([[a-6,-49],[a,-46],[a+6,-49]],brass,1.5);
        }
        line([[-63,-54],[-59,-63],[-53,-67]],'#ffbd6e',2.4);
        line([[-42,-66],[-37,-61],[-35,-54]],'#ffbd6e',1.5);
        flower(-49,-60,5,brass,rust);
        bar([[-17,-35],[-10,-31],[2,-31]],5,'#356578');
        line([[-3,-33],[-3,-29]],paper,2);
        circle(2,-31,3.3,'#ffbf80',ink,1);
        rounded(-73,-27,71,12,3,grad(-27,11,brass,'#ad541b'),ink,2);
        line([[-70,-24],[-5,-24]],paper,1.5);
        bar([[-18,-26],[-11,-25],[-9,-12]],5,'#3a445d');
        rounded(-12,-13,10,4,2,mane,ink,1.3);
        line([[-11,-10],[-4,-10]],paper,1.1);
        diamond(-29,-21,10,rust);circle(-29,-21,2,brass);
      });
      trans(-48,-16,phase*.375,()=>marketWheel(0,0,16));
    });
  }
