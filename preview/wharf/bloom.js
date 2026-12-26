  // HJ-BLOOM-89 · Original flower studies, in painted bank pixels.
  const riverSprigs=[
    [404,289,2],[448,216,0],[641,232,0],[795,342,1],
    [157,413,0],[89,477,1],[302,477,0],[23,540,0],[411,551,2],
    [41,659,1],[381,651,2],[546,473,0],[671,653,0],[923,446,1],
    [80,829,0],[137,788,1],[315,811,2],[376,901,0],[60,992,0],
    [673,902,0],[701,857,1],[769,733,0],[927,952,2],
    [120,1134,0],[246,1159,1],[356,1249,2],[628,1306,2],
    [709,1207,1],[863,1148,2],[918,1417,0]
  ];
  const petalHues=['#ffb7c6','#fffbd4','#aecbff'];
  function riverBlossoms(x,top,w,h){
    if(w<=505)return;
    const end=groundEnd();
    ctx.save();
    ctx.globalAlpha*=clamp((w-505)/250);
    for(const [u,v,p] of riverSprigs){
      const a=x+u*w/1024,b=top+v*h/1536;
      if(a<-32||a>W+32||b<topEdge-32||b>end+32)continue;
      const r=w/1024*(.85+u%7*.042),sway=quiet?0:.066*Math.sin(stamp*.0018+v);
      ctx.save();ctx.translate(a,b);ctx.scale(r,r);
      oval(0,2,18,5,'#23361659');
      ctx.rotate(sway+(u%7-3)*.08);
      for(let i=0;i<6;i++){
        ctx.save();ctx.rotate(i*1.05+u+(v+i*3)%7*.075);
        ctx.scale(.58+(u+i*5)%11*.04,.92);
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(7,-11,21,-6);
        ctx.quadraticCurveTo(14,5,0,0);paint(i%2?'#709a24':'#38722a','#305222a0',.8);
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(7,-11,21,-6);
        paint(i%2?'#c0d937':'#90bc38');
        ctx.restore();
      }
      for(let j=0;j<2+u%2;j++){
        const k=j?.5+(v+j*2)%5*.046:1;
        ctx.save();ctx.translate(j?j===1?-11:11:u%5-2,j?(u+j*5)%10-7:-8);
        ctx.scale(k,k*.87);oval(1,3,8,7,'#3d291a66');
        ctx.rotate(u+j+sway);
        ctx.beginPath();
        for(let i=0;i<5;i++){
          ctx.moveTo(0,0);ctx.bezierCurveTo(-10,-9,8,-14,0,0);ctx.rotate(tau/5);
        }
        paint(j===2?'#fff7d9':petalHues[p],'#fffce3',.9);
        circle(0,0,2.4,'#c04b26');circle(-.4,-.7,1.6,'#ffdb48');
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
