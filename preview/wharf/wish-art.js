  // HJ-WISH-86 · Codex 2026-12-20
  function wishScene(x,y,w,h,count){
    ctx.save();ctx.translate(x,y);ctx.scale(w/326,h/118);
    ctx.beginPath();ctx.rect(0,0,326,118);ctx.clip();
    const t=quiet?0:stamp/800,n=count,k=n>>1,S=Math.sin,g='#ffcc75',a='#fff7c3',b='#222436';
    const fill=(y,h,f)=>{ctx.fillStyle=f;ctx.fillRect(0,y,326,h);};
    fill(0,77,grad(0,71,['#623868','#452e73','#252a61','#101f45'][k],['#ffc56b','#ff9971','#cd6581','#596692'][k]));
    const m=40-n*1.2;
    glow(142,m,36);circle(142,m,10,a,g,1);
    for(let i=0;i<2;i++){
      const p=[[0,77]];
      for(let u=0;u<341;u+=10)p.push([u,55+9*i+7*S(u*.05+i)+5*S(u*.11)]);
      poly([...p,[340,77]],i?'#463c58':'#684b79a6');
    }
    fill(76,42,grad(76,42,'#53737e','#10334b'));
    for(let i=0;i<18;i++){
      const u=i*19,q=53+7*S(i*3.7)-5*S(i);
      if(i>5&&i<13)continue;
      rounded(u-10,q-5,21,82-q,0,grad(q,23,i%3?'#a4513b':'#6c3945',b));
      for(let j=-6;j<9;j+=6){
        const c=(i*5)%7<n?g:'#ae6741';
        rounded(u+j-2,q+4,4,8,0,c);
        line([[u+j-2,q+7],[u+j+2,q+7]],b,.7);
        if(c===g)for(let l=0;l<6;l++)oval(u+j+4*S(t+l+i),79+l*3+j*.25+2*S(l+j*i),2+S(l+i+j),.55,'#ffc76977');
      }
      poly([[u-16,q-4],[u-9,q-5],[u,q-12],[u+9,q-5],[u+16,q-4],[u+11,q],[u-11,q]],b);
      for(const d of [-1,1])line([[u,q-11],[u+d*7,q-5],[u+d*13,q-6]],'#502f3e',1);
      line([[u-13,q-3],[u,q-1],[u+13,q-3]],g,.7);
    }
    for(let i=0;i<86;i++)oval(i*37%326,77+i*23%40,4+3*S(i+t),.6,i%3?'#ffe49c33':'#13203659');
    for(let i=0;i<21;i++)oval(142+4*S(i*4+t),77+i*2,5+4*S(i+t),.7,'#ffe7a580');
    const arch=(r,c,d)=>{
      ctx.beginPath();ctx.moveTo(98,77-r);ctx.quadraticCurveTo(173,39-r,248,77-r);paint(null,c,d);
    };
    arch(0,b,11);arch(2,'#91605c',7);arch(6,g,2);arch(12,b,1);
    for(let i=-5;i<=5;i++){
      const u=173+14*i,v=51+i*i*.66;
      rounded(u-1.5,v-9,3,11,1,b);circle(u,v-8,2,g);
    }
    for(const u of [100,246]){
      rounded(u-9,70,18,9,1,b);
      for(let j=0;j<7;j++)oval(u+S(j+t)*3,79+j*2,7-j*.74,.8,'#15173377');
    }
    trans(64+6*S(t*.3),85+S(t),0,()=>{
      oval(0,7,28,2,b);oval(-4,-4,16,12,'#d09550',b,2);
      line([[-10,-15],[-13,-9],[-13,0]],b);
      oval(4,-3,9,11,b);
      glow(5,-5,14);circle(6,-6,2,a);
      poly([[-32,-7],[0,-3],[33,-9],[20,5],[-19,6]],'#613429',b);
      line([[-31,-6],[-3,-2],[32,-8]],g,2);
      line([[17,-6],[17,-25],[24,-25]],b);
      glow(23,-19,13);oval(23,-19,3,5,a,'#fa571a',1.5);
    });
    line([[0,0],[22,7]],b);
    line([[304,7],[326,0]],b);
    for(let i=0;i<7;i++){
      const u=22+i*47,v=16+15*S(i*.524),on=i<n;
      if(i<6)line([[u,v-9],[u+47,7+15*S((i+1)*.524)]],b,1.6);
      trans(u,v,.04*S(i+t),()=>{
        if(on)glow(0,1,26);
        rounded(-4,-10,8,21,2,on?g:b);
        oval(0,0,10,8,on?'#fa3f18':'#67334a',on?g:b,1.1);
        oval(0,0,6,8,on?'#ff9321':null,on?a:'#a65c54',.8);
        if(on){
          oval(0,0,3,7,a);
          for(const j of [-1,1])line([[0,10],[j*2,15]],g,.8);
        }
        line([[0,10],[0,16]],on?'#ff5922':b,2);
      });
      if(on)trans(u+6*S(t+i),95+i*7%15+S(t+i),0,()=>{
        glow(0,1,16);oval(0,5,9,1,'#ffce77aa');
        poly([[-9,-4],[0,0],[9,-4],[5,3],[-5,3]],'#fa6950',g,.8);
        oval(0,-3,2,4,a);
      });
    }
    if(n===7){
      for(let i=0;i<19;i++)star(6+i*71%317,3+i*29%49,2+2*S(i+t));
      for(const u of [46,234]){
        const p=quiet?.8:(t*.5+u*.034)%1;
        ctx.save();ctx.globalAlpha=S(3.14*p);
        for(let i=0;i<10;i++)trans(u,21,i*.628,()=>{
          const r=4+p*15;
          line([[0,r*.6],[0,r]],i%2?a:'#ff8492',1);
          circle(0,r,1.1,a);
        });
        ctx.restore();
      }
    }
    ctx.restore();
  }
