  // Shared live UI for browser and mini game. All shapes use game coordinates.
  const rust='#b64025';
  function trans(x,y,angle,fn){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore();
  }
  function shade(blur,y,fn,color='#2b120f55'){
    ctx.save();ctx.shadowColor=color;ctx.shadowBlur=blur*scale;ctx.shadowOffsetY=y*scale;
    fn();ctx.restore();
  }
  function type(t,x,y,n,col=ink,weight=700,family='sans',align='center',limit=350){
    const fonts={kai:'KaiTi,STKaiti,"Songti SC","Microsoft YaHei",sans-serif',sans:'"Microsoft YaHei","PingFang SC",sans-serif',
      num:'Arial,"Microsoft YaHei",sans-serif'};
    ctx.font=weight+' '+n+'px '+fonts[family];
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;
    ctx.fillText(String(t),x,y+.4,limit);
  }
  function flower(x,y,r,fill,center){
    trans(x,y,.2,()=>{
      for(let i=0;i<5;i++){oval(0,-r*.54,r*.33,r*.48,fill);ctx.rotate(2*Math.PI/5)}
      oval(0,0,r*.22,r*.22,center);
    })
  }
  function diamond(x,y,d,f){trans(x,y,.785,()=>rounded(-d/2,-d/2,d,d,.6,f))}
  function sparkle(x,y,r){
    trans(x,y,.2,()=>{ctx.beginPath();ctx.moveTo(0,-r);
      for(let j=0;j<4;j++){ctx.quadraticCurveTo(r*.09,-r*.09,r*.82,0);ctx.rotate(Math.PI/2)}
      paint('#fff6be')});
  }
  function token(x,y,r=11){
    oval(x,y+1.4,r,r,'#96531b','#6a3918',1);
    oval(x,y,r,r,grad(y-r,2*r,'#fff599','#efaa44'),'#ffe295',.8);
    oval(x,y,r*.76,r*.76,null,'#c57d2b',1.1);
    rounded(x-r*.28,y-r*.28,r*.56,r*.56,1.1,'#8a4b20','#ffe99f',1.15);
    ctx.beginPath();ctx.arc(x,y,r*.86,3.35,4.5);paint(null,'#fffade',1.55);
  }
  function icons(x,y,book){
    shade(3,1,()=>oval(x,y,17,17,'#fff7e1f7'));
    if(book){
      rounded(x-7,y-9,14,18,2.7,null,green,1.8);
      line([[x-3.6,y-8],[x-3.6,y+8]],green,1.4);line([[x-1,y-4],[x+4,y-4]],green,1.65);
      line([[x-6,y+5],[x+6,y+5]],green,1.4)
    }else if(muted){
      poly([[x-10,y-3],[x-6,y-3],[x,y-8],[x,y+8],[x-6,y+3],[x-10,y+3]],green);
      line([[x+4,y-3],[x+10,y+3]],green,2);line([[x+4,y+3],[x+10,y-3]],green,2);
    }else{
      oval(x-6,y+6,3.8,2.8,green);oval(x+5,y+4,3.8,2.8,green);
      line([[x-3.5,y+5],[x-3.5,y-6],[x+7.5,y-8],[x+7.5,y+4]],green,2.3);
    }
  }
  function wave(x,y,r,col){
    for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(x,y,r*(.34+i*.21),Math.PI,Math.PI*2);paint(null,col,1.15)}
  }
  function talk(x,y,w,h,name){
    const r=17,a=x+w,b=y+h;
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(a,y,a,b,r);ctx.arcTo(a,b,x,b,r);ctx.arcTo(x,b,x,y,r);
    ctx.lineTo(x,y+h*.71);ctx.quadraticCurveTo(x-9,y+h*.72,x-21,y+h*.65);
    ctx.quadraticCurveTo(x-7,y+h*.63,x,y+h*.51);
    ctx.arcTo(x,y,a,y,r);ctx.closePath();
    shade(8,3,()=>paint(grad(y,h,'#fffcef','#fff1cf'),'#ad73409c',1.25));

    type(name,x+19,y+21,14,green,700,'sans','left');
    flower(a-23,y+20,7,'#dda679','#fff4d0');
    line([[x+18,y+36],[a-18,y+36]],'#98622848');
  }
  function badge(x,y,w,title){
    shade(3,1.5,()=>rounded(x-w/2,y-15,w,30,8,'#173f36f5','#ffedbbcf',1));
    type(title,x-8,y+1,15.5,paper,700,'sans');
    line([[x+w/2-19,y],[x+w/2-15,y+4],[x+w/2-9,y-4]],'#f8dc91',1.9)
  }
  function hud(title){
    const h=s.stage==='map'?110:80;
    rounded(0,0,W,h,0,grad(0,h,'#092d26e8','#092d2600'));
    trans(25,31,-.066,()=>{
      rounded(-12,-12,24,24,5,'#c84e31','#ffe1aa',1);
      rounded(-10,-10,20,20,3.6,null,'#fff2ce99',.7);
      flower(0,0,8,'#fff0c8','#cf4631');
    });
    shade(4,1,()=>type(title.replace(' · ','·'),45,32,title.length>7?18:21,paper,700,'kai','left',149),'#082620');
    rounded(200,15,90,33,17,'#102f28dc','#fff2c858',1);
    token(219,31,11.6);type(s.cash,258,32,20,paper,700,'num','center',51);
    icons(316,31,false);icons(360,31,true);
    target('music',292,7,46,49);target('book',338,7,48,49);
  }
  function enamel(x,y,w,h,hue,r=14){
    const active=hue==='gold'||hue==='red';
    if(active){
      const wood=['buy','clean','sell','sort','shelf','choose','project','teaRoom','job'].includes(s.stage);
      shade(wood?8:4,3,()=>rounded(x,y+3,w,h,r,'#842f19','#652818',1.25),wood?'#401305bf':'#2b120f55');
      rounded(x,y,w,h,r,grad(y,h,'#dc5a37','#b43920'),'#ffebb1',wood?2:1.3);
      ctx.save();ctx.clip();
      for(const k of [1,-1])trans(k===1?x:x+w,y,0,()=>{
        ctx.scale(k,1);
        for(const [px,py,rad] of [[4,35,17],[19,45,18],[36,55,13],[7,62,19]])wave(px,py,rad,'#ffcf873f');
      });
      ctx.restore();
      rounded(x+4,y+4,w-8,h-8,r-3,null,'#ffe09ac9',1);
    }else if(hue==='dark'){
      rounded(x,y,w,h,r,'#685b4b');
    }else if(hue==='jade'){
      rounded(x,y,w,h,r,'#19584b','#fbeabc',1.35);
    }else if(hue==='light'){
      rounded(x,y,w,h,r,'#15524612','#30665677',1.2);
    }else{
      shade(4,1.6,()=>rounded(x,y,w,h,r,paper,'#b986524d',1.4));
    }
  }
  function button(id,x,y,w,h,t,hue='gold',icon=-1,size=20){
    ctx.save();
    if(pressed?.id===id)ctx.translate(0,2);
    const primary=hue==='gold'||hue==='red',mid=x+w/2,cy=y+h/2;
    const color=hue==='beige'||hue==='light'?green:paper;
    enamel(x,y,w,h,hue,primary?17:h<45?21:14);
    const trade=['buy','sell','confirm'].includes(id);
    if(trade){
      const split=t.indexOf(' '),action=t.slice(0,split),amount=t.slice(split).trim();
      const dx=action.length===3?56:46;
      type(action,mid-dx,cy+1,25,paper,700,'kai','center',w*.41);
      line([[mid-4,cy-11],[mid-4,cy+12]],'#ffdaa288',1.2);
      type(amount,mid+46,cy,22,paper,700,'sans','center',w*.40);
    }else{
      const navArrow=id==='back'||id==='leave',next=id==='next'||hue==='light';
      const d=icon<0?0:Math.min(w*.27,h*.86);
      if(icon>=0)tool(icon,x+d*.59+10,cy,d);
      if(navArrow)line([[x+19,cy-5],[x+14,cy],[x+19,cy+5]],color,1.9);
      if(next)line([[x+w-21,cy-5],[x+w-16,cy],[x+w-21,cy+5]],color,1.8);
      type(t,mid+(d+(navArrow?12:0)-(next&&d?13:0))/2,cy+1,size,color,700,
        primary?'kai':'sans','center',w-d-(navArrow||next?33:17));
    }
    ctx.restore();target(id,x,y,w,h+4);
  }
  function sign(x,y,w,h,t,n=17,fill=green){
    const face=fill===green?green:'#813c2d';
    shade(4,1.5,()=>rounded(x-w/2,y-h/2,w,h,Math.min(17,h/2),face,'#ffeabc',1.15));
    type(t,x,y+.5,n,paper,700,n>=20?'kai':'sans','center',w-19);
  }
  function matNote(y,caption,arrows=false){
    const gap=Math.max(53,caption.length*5.5);
    type(caption,195,y,18,caption.startsWith('净赚')?'#ffe4a0':paper,700,
      arrows||caption.startsWith('净赚')?'sans':'kai','center',158);
    for(const k of [1,-1]){
      line([[195+k*gap,y],[195+k*(gap+33),y]],'#efdb9e99',1);
      if(arrows){
        const x=195+k*(gap+32+waver(355)*4);
        line([[x-k*7,y-5],[x,y],[x-k*7,y+5]],paper,1.8);
      }else diamond(195+k*gap,y,4,gold);
    }
  }
  function ticket(y,label,amount){
    shade(7,-2,()=>rounded(-1,y-19,392,H-y+42,22,grad(y,H-y,'#fff9e5','#f7e5c3')));
    for(let i=0;i<4;i++)for(const x of [0,W])wave(x,H+12-i*16,41,'#cd93503a');
    const cy=y+4;
    text(label,amount?156:195,cy,16,ink,amount?190:260);
    if(amount)text(signed(amount),265,cy,18,amount>0?'#17684f':rust,78);
    for(const k of [-1,1]){
      line([[195+k*121,cy],[195+k*162,cy]],'#95623452',1);
      diamond(195+k*121,cy,4,'#c07d47');
    }
  }
