  function fleetCount(count){
    return 1+Math.floor(count/2);
  }

  // Odd stops outfit the flagship. Even stops add another boat.
  function fleetPainting(x,y,w,h,count,time,still){
    const n=fleetCount(count),t=still?0:time*.001,sin=Math.sin;
    const edge='#582d1b',sun='#ffdf8d',red='#cf4025',jade='#19786a';
    const span=Math.min(w,h*1.8),tiny=w<116;
    trans(x,y,0,()=>{
      ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
      ctx.lineCap=ctx.lineJoin='round';
      for(let i=0;i<(tiny?5:13);i++){
        const a=t*1.8+i*4.6,k=span*.01;
        const px=w*(.08+i*37%85*.01)+k*sin(a),py=h*(.25+i*23%70*.01);
        oval(px,py,k*(2+sin(a)),k*.28,'#c2fce499');
        if(i%2===0)star(px-k,py,k*(1.7+sin(a)),'#fff8bc');
      }

      if(n>2)boat(.837,.425,.245,-1,count>5?2:1,jade);
      if(n>1)boat(.165,.44,.247,1,count>4?2:1,red);
      const length=[.53,.628,.57,.49,.47,.47,.456,.456,.456][count];
      boat(n===2?.626:.5,count<2?.73:count===2?.82:.855,length,1,Math.ceil(count/2),red);
      if(n>3)boat(.127,.90,.185,1,1,jade);
      if(n>4)boat(.868,.89,.20,-1,2,red);
    });

    function boat(cx,cy,size,dir,stage,dye){
      const width=span*size,p=t*1.67+cx*16,detail=width>40;
      const sailing=stage>1,full=stage>2;
      trans(w*(cx+.01*sin(p*.46)),h*cy+width*.012*sin(p),0,()=>{
        ctx.scale(dir*width/100,width/100);
        oval(-2,1,47,6,'#0d454fa8');
        // Keep the silhouette and pennant legible on the town map.
        if(width<34&&size<.4){
          line([[-55,7],[-28,4],[36,4],[51,-5]],'#c7ffec',4);
          ctx.rotate(-.04+.025*sin(p));
          const h=sailing?-78:-53;
          line([[-15,-12],[-15,h]],edge,5);
          poly([[-15,h],[-43,h+2],[-15,h+13]],dye,sun,2);
          if(sailing){
            poly([[-26,-54],[6,-65],[19,-26],[-30,-18]],paper,edge,3);
            circle(-6,-41,10,dye);
          }else rounded(-30,-37,50,26,10,sun,edge,3);
          rounded(17,-31,18,17,2,'#d56b24',sun,2);
          poly([[-48,-17],[2,-13],[50,-23],[35,0],[-34,2]],'#9d4623',edge,4);
          line([[-46,-15],[2,-11],[47,-21]],sun,4);
          return;
        }
        if(detail){
          oval(-1,7,31+4*sin(p),1.5,'#f5c56370');
          oval(-9+5*sin(p),11,13,1,'#fff4b98f');
        }
        for(let j=0;j<3;j++){
          const u=(t*.65+j/3+cx)%1;
          ctx.save();ctx.globalAlpha*=1-u;
          const a=-38-u*33,b=3+u*9;
          ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(a+19,b-3,a+32,b-2);
          ctx.moveTo(a,-b);ctx.lineTo(a+18,-b+3);paint(null,'#c7ffec',2.3);ctx.restore();
        }
        ctx.rotate(-.035+.019*sin(p+.7));
        oval(-1,-14,46,5,'#90522c',sun,1.3);

        function mast(mx,my,k,cloth){
          trans(mx,my,0,()=>{
            ctx.scale(k,k);
            line([[0,0],[0,-68]],edge,3.8);
            const v=2*sin(2.7*p+mx);
            poly([[0,-67],[-23,-68+v],[-16,-62+v],[-23,-57+v],[0,-56]],dye,sun,1.15);
            if(detail)flower(-7,-62,3.7,paper,gold);
            circle(0,-68,2.4,sun,edge,1);
            if(!cloth)return;
            ctx.beginPath();ctx.moveTo(-21,-46);ctx.lineTo(8,-54);
            ctx.quadraticCurveTo(23+v,-37,19,-14);ctx.lineTo(-25,-9);
            ctx.quadraticCurveTo(-17,-30,-21,-46);ctx.closePath();
            paint(grad(-54,46,paper,cloth),edge,2);
            for(let i=0;i<5;i++){
              const l=-21-i*i*.25,r=[8,15,19,20,19][i];
              line([[l,-46+i*9.25],[r,-54+i*10]],i%4? '#a34c297e':edge,i%4?1:2);
            }
            circle(0,-31,10,dye,sun,1.3);
            if(detail)flower(0,-31,8,sun,paper);
          });
        }
        if(sailing){
          line([[-43,-15],[-5,-77],[41,-19]],'#623520',1);
          if(full)mast(27,-15,.65,sun);
          mast(-5,-15,1,full?'#ec6031':dye===jade?'#5cc5a1':sun);
          if(stage===4){
            for(let j=0;j<4;j++){
              const a=-36+j*5,b=-26-j*8;
              poly([[a,b],[a+5,b-8],[a-12+sin(p)*2,b-8]],j%2?jade:red,sun,1);
            }
          }
        }else{
          if(stage)mast(-29,-13,.66);
          rounded(-23,-28,39,18,2,edge);
          for(let i=-20;i<16;i+=12){
            rounded(i,-27,9,14,1,sun,'#a25a2e',1);
            if(detail)line([[i+1,-21],[i+8,-21]],'#bf6928',1);
          }
          ctx.beginPath();ctx.moveTo(-30,-25);ctx.quadraticCurveTo(-27,-43,-15,-43);
          ctx.lineTo(6,-43);ctx.quadraticCurveTo(20,-43,22,-25);ctx.closePath();
          paint(grad(-42,18,'#fff3a4','#cd7223'),edge,2);
          for(let j=-17;j<=9;j+=8){
            ctx.beginPath();ctx.moveTo(j,-42);ctx.quadraticCurveTo(j+6,-39,j+7,-26);
            paint(null,'#9a551a',1.5);
          }
        }
        if(stage){
          const crates=[[16,-27,jade],[28,-28,'#bc602f'],[-37,-26,'#ca5529']];
          if(!full)crates.push([24,-39,'#d58d36']);
          else crates.push([-17,-23,'#d58d36'],[-5,-23,jade]);
          for(const [a,b,c] of crates){
            rounded(a,b,12,12,1,c,edge,1.4);
            line([[a,b+2],[a+11,b+2]],sun,2);
            line([[a+6,b],[a+6,b+11]],sun,2);
          }
        }
        line([[-38,-15],[-38,-35],[-46,-35],[-46,-30]],edge,2.6);
        trans(-46,-34,.13*sin(p*1.5),()=>{
          oval(0,8,5,6,red,sun,1.5);
          if(detail)oval(-1,7,2,4,'#ff9842');
          line([[0,14],[0,19]],red,2);
        });
        ctx.beginPath();ctx.moveTo(-48,-18);ctx.quadraticCurveTo(0,-8,51,-23);
        ctx.quadraticCurveTo(44,-5,33,-2);ctx.quadraticCurveTo(4,4,-33,0);
        ctx.quadraticCurveTo(-45,-5,-48,-18);ctx.closePath();
        paint(grad(-20,20,full?red:'#bf6928',edge),edge,2.5);
        ctx.beginPath();ctx.moveTo(-47,-17);ctx.quadraticCurveTo(0,-7,50,-22);paint(null,sun,3);
        if(full){
          ctx.beginPath();ctx.moveTo(-36,-4);ctx.quadraticCurveTo(1,2,36,-7);paint(null,gold,1.3);
        }
        if(detail)for(let a=-26;a<=30;a+=14)circle(a,-6-a*a*.003,2.1,edge,gold,1.4);
        line([[29,1],[44,-3],[50,-8]],'#fff5cfee',2);
        if(full)star(41,-18,5+sin(p*2)*2);
      });
    }
  }
