  // Decorative passes only. The scene owns the clock, hit areas and redraw policy.
  function springPetal(x,y,size,phase){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(.32+.74*Math.sin(phase));
    ctx.scale(size,size*(.46+.48*Math.abs(Math.cos(phase*1.33))));
    ctx.beginPath();
    ctx.moveTo(-5,.6);
    ctx.bezierCurveTo(-1,-2.8,4.9,-4.8,5.5,-1.2);
    ctx.lineTo(4.4,-.25);ctx.lineTo(5.4,.45);
    ctx.bezierCurveTo(3.2,3.8,-2.3,2.65,-5,.6);
    ctx.fillStyle='#ffc0b6';ctx.fill();
    ctx.strokeStyle='#fff2dd';ctx.lineWidth=.75;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-4,.5);ctx.quadraticCurveTo(-.2,.6,3.4,-1.1);
    ctx.strokeStyle='#ea9189';ctx.lineWidth=.77;ctx.stroke();
    ctx.restore();
  }

  function springGlimmer(x,y,span,phase,night){
    const pulse=Math.sin(phase);
    if(pulse<=0)return;
    ctx.save();
    ctx.globalAlpha*=pulse*pulse*(night ? .75 : .85);
    ctx.translate(x+3*Math.cos(phase),y+1.1*Math.sin(phase*2));
    ctx.strokeStyle=night?'#ffe49a':'#fffde0';
    ctx.lineCap='round';ctx.lineWidth=1.3;
    ctx.beginPath();
    ctx.moveTo(-span*pulse,0);ctx.lineTo(span*pulse*.64,0);
    ctx.moveTo(.36*span,2.7);ctx.lineTo(.94*span,2.7);
    ctx.stroke();
    if(pulse>.74)star(-1.5,0,(pulse-.74)*span*2.2,night?'#fff0bd':'#ffffff');
    ctx.restore();
  }

  function springWindow(lip){
    if(quiet)return;
    const t=stamp*.001;
    // Short extensions of two painted willow tips, pivoting at the original leaf.
    ctx.save();
    ctx.scale(W/941,lip/953);
    for(let i=0;i<2;i++){
      ctx.save();
      ctx.translate(i?448:301,i?364:451);
      ctx.rotate(.25+.11*Math.sin(t*1.4+i*.57)+.037*Math.sin(t*2.13));
      ctx.strokeStyle='#92a744';ctx.lineWidth=1.9;
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(9,39,-11,88);ctx.stroke();
      for(let j=0;j<4;j++){
        ctx.save();ctx.translate([0,3,0,-8][j],j*22+8);
        ctx.rotate((j%2 ? .42 : -.45)+.13*Math.sin(t*1.4-j*.26+i*.57));
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.bezierCurveTo(14,24,0,34,-2,50);
        ctx.bezierCurveTo(-6,31,2,24,0,0);
        ctx.fillStyle=j%2?'#c4d65b':'#88ae46';ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    springGlimmer(144,.733*lip,7,1.82*t,false);
    springGlimmer(205,.789*lip,9,1.56*t+3.55,false);
    springGlimmer(244,.76*lip,5,1.34*t+1.91,false);
    // Wind carries petals from the blossom branch across the opening.
    for(let i=0;i<3;i++){
      const u=(t/(7.8+.85*i)+i/3+.08)%1;
      if(u>.82)continue;
      const p=u/.82,wave=t*1.85+i*2.52;
      ctx.save();ctx.globalAlpha*=.93*Math.min(1,7*p,6*(1-p));
      springPetal(300-141*p+16*Math.sin(wave)-i*9,
        lip*(.392+p*.416)+4*Math.cos(wave*1.15),.7+i*.14,wave);
      ctx.restore();
    }
  }

  // A folded paper boat emerges under the bridge. The auction boat stays at its mooring.
  function springBoat(y,h,t){
    const u=((t+3.5)%16)/11.5;
    if(u>=1)return;
    const x=142+88*u+19*Math.sin(Math.PI*u);
    const cy=y+h*(.504+.271*u)+1.4*Math.sin(t*2.3);
    ctx.save();
    ctx.translate(x,cy);ctx.scale(.6+u*.48,.6+u*.48);
    ctx.globalAlpha=Math.min(1,u*12,(1-u)*10)*.94;
    ctx.rotate(.05*Math.sin(t*2)-.08);
    oval(0,6,20,3.6,'#103e3944');
    for(const k of [1,-1]){
      ctx.beginPath();ctx.moveTo(k*13,4);ctx.quadraticCurveTo(k*23,3,k*28,-2);
      ctx.strokeStyle='#fff7cbaf';ctx.lineWidth=1.2;ctx.stroke();
    }
    poly([[-12,1],[0,-13],[13,1]],'#fff7d3','#9d5a33',.9);
    poly([[0,-13],[0,1],[13,1]],'#e2b579');
    poly([[-17,-4],[0,1],[18,-4],[10,6],[-9,6]],'#fff2d3','#935631',.9);
    poly([[-16,-3],[9,5],[-9,5]],'#d86749');
    line([[1,1],[10,5]],'#b17145',1);
    ctx.restore();
  }

  function springWater(y,h,night){
    if(quiet)return;
    const t=stamp*.001;
    // Keep wavelets on the river at both aspect ratios, including the lantern scene.
    springGlimmer(263,y+h*.162,5,1.73*t+.1,night);
    springGlimmer(203,y+h*.402,6,1.49*t+2.4,night);
    springGlimmer(157,y+h*.529,7,1.95*t+3.7,night);
    springGlimmer(204,y+h*.617,6,1.67*t+1.6,night);
    springGlimmer(246,y+h*.658,9,1.38*t+4.7,night);
    springGlimmer(260,y+h*.893,10,1.56*t+2.2,night);
    springGlimmer(292,y+h*.86,7,1.91*t+.9,night);
    for(let i=0;i<2;i++){
      const p=(t*.30+i*.5)%1;
      ctx.save();ctx.translate(279-7*p,y+h*.834+3*p);
      ctx.globalAlpha*=.75*Math.sin(Math.PI*p);
      ctx.lineWidth=1.2;ctx.lineCap='round';ctx.strokeStyle=night?'#ffcf77':'#fffbe6';
      ctx.beginPath();ctx.moveTo(-9-18*p,-1-p);
      ctx.quadraticCurveTo(-9,6+8*p,26+17*p,1+2*p);ctx.stroke();
      ctx.restore();
    }
    if(!night){
      springBoat(y,h,t);
      const p=(t/8+.22)%1;
      ctx.save();ctx.globalAlpha*=.9*Math.sin(Math.PI*p);
      springPetal(257-52*p+10*Math.cos(t*1.45),y+h*(.647+.121*p),.94,t);
      ctx.restore();
    }
  }

  function springCat(lip){
    if(quiet)return;
    const t=(stamp*.001+.55)%12;
    if(t>6.9)return;
    const rise=ease(Math.min(1,t/.66,(6.9-t)/.63));
    const blink=Math.max(0,1-Math.abs(t-1.88)/.115,1-Math.abs(t-4.72)/.125);
    const brown='#693821',cream='#fff0ce';
    ctx.save();
    ctx.beginPath();ctx.rect(324,lip-31,65,31);ctx.clip();
    ctx.translate(356,lip+31-42*rise+.65*Math.sin(t*2.3));
    ctx.rotate(-.06+.055*Math.sin(t*1.64));
    ctx.beginPath();ctx.moveTo(-17,-1);
    ctx.quadraticCurveTo(-18,-24,-12,-16);ctx.lineTo(-6,-10);
    ctx.quadraticCurveTo(0,-12,7,-10);ctx.lineTo(13,-16);
    ctx.quadraticCurveTo(18,-22,17,-1);
    ctx.bezierCurveTo(27,17,-26,18,-17,-1);
    paint('#f5a044',brown,1.2);
    for(let i=-1;i<=1;i+=2){
      poly([[i*10,-9],[i*14.8,-14],[i*15,-6]],'#e87961');
      line([[i*16,1],[i*12,2]],'#b86324',1.5);
      line([[i*16,4],[i*13,4.6]],'#b86324',1.4);
    }
    for(let i=-1;i<=1;i++)line([[i*4,-9],[i*3,-6+(i===0?1:0)]],'#b96627',1.75);
    oval(-1,8,13,6,cream);
    oval(-1.5,3.7,5.5,3.4,cream);
    for(let i=-1;i<=1;i+=2){
      const x=-1+i*7.4;
      oval(x+1*i,4.2,3.3,1.45,'#ec8065');
      if(blink<.7){
        oval(x-.7,.2,2.42,3.16*(1-blink),'#3a281b');
        circle(x-1.5,-.93,.8,'#fff8d8');
      }else{
        ctx.beginPath();ctx.moveTo(x-2.8,.7);ctx.quadraticCurveTo(x,-1.4,x+2.8,.7);
        paint(null,brown,1.35);
      }
      line([[i*12,5],[i*21,3.6]],cream,.9);
      line([[i*12,6],[i*19,7.2]],cream,.85);
    }
    ctx.beginPath();ctx.moveTo(-4.6,5.2);ctx.quadraticCurveTo(-3.2,7.1,-1.65,4.6);
    ctx.quadraticCurveTo(.1,6.8,1.6,5);paint(null,brown,1);
    poly([[-3.6,2.8],[.25,2.8],[-1.65,4.9]],'#a94737');
    ctx.restore();
    if(rise>.78){
      ctx.save();ctx.globalAlpha*=Math.min(1,(rise-.78)*5);
      for(let i=-1;i<=1;i+=2){
        const x=356+12*i;
        oval(x,lip,5.3,3.5,cream,brown,1);
        line([[x-1,lip+1.2],[x-1,lip+2.9]],'#ce9a6d',.75);
        line([[x+1.6,lip+1],[x+1.6,lip+2.6]],'#ce9a6d',.75);
      }
      ctx.restore();
    }
  }
