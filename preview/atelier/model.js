'use strict';

// Orthographic turntable. All projections use geometry in original texture units.
// One canvas path works with both local file images and the offline data-URL build.
const AntiqueModel=(()=>{
  const PI=Math.PI;
  // y, radius of porcelain body on front, corresponding y and radius in reverse atlas.
  const profile=[
    [24,54,71,101],[32,51,84,94],[42,41,101,75],[62,34,135,62],
    [81,32,170,59],[101,33,202,61],[122,38,235,70],[142,47,270,86],
    [162,59,303,110],[182,75,332,132],[202,91,365,162],[222,103,396,179],
    [242,111,425,191],[262,116,457,199],[275,116,480,201],[292,115,510,199],
    [310,110,539,193],[327,102,568,180],[343,90,595,162],[357,73,617,139],
    [367,57,638,113],[374,55,652,111],[382,59,668,121],[387,54,682,109]
  ];
  function ellipse(c,x,y,w,h,fill,line,sw=1){
    c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(line){c.strokeStyle=line;c.lineWidth=sw;c.stroke();}
  }
  function band(c,x0,y0,w,h,stops){
    const g=c.createLinearGradient(x0,y0,x0+w,y0);
    for(const [n,col] of stops)g.addColorStop(n,col);
    c.fillStyle=g;c.fillRect(x0,y0,w,h);
  }
  // Unroll the two painted faces once. Normalizing each ring first keeps very narrow
  // portions of the source (the photographed silhouette) from streaking around the pot.
  const rings=[];
  for(let i=1;i<profile.length;i++){
    const lo=profile[i-1],hi=profile[i];
    for(let y=lo[0];y<hi[0];y+=.5){
      const t=(y+.25-lo[0])/(hi[0]-lo[0]);
      rings.push([y,...lo.slice(1).map((v,j)=>v+(hi[j+1]-v)*t)]);
    }
  }
  function plane(){
    const buf=document.createElement('canvas');
    buf.width=480;buf.height=rings.length;
    return buf.getContext('2d');
  }
  let skins,projected;
  function unwrap(img,front){
    const p=plane();
    p.fillStyle='#f3d9a3';p.fillRect(0,0,480,rings.length);
    rings.forEach(([y,r,ry,rr],i)=>{
      const radius=front?r:rr;
      p.drawImage(img,(front?220:381)-radius,front?y:ry-.42,2*radius,front ? .5 : .84,0,i,480,1);
    });
    // Fade the foreshortened edge into an ivory reserve under a pair of cobalt borders.
    band(p,0,0,480,rings.length,[[0,'#f5d9a4'],[.025,'#f5d9a4'],[.094,'#f5d9a400'],
      [.906,'#f5d9a400'],[.975,'#f5d9a4'],[1,'#f5d9a4']]);
    for(const x of [6,474]){
      p.fillStyle='#284369';p.fillRect(x-1,0,2,rings.length);
      p.fillStyle='#ac6e25';p.fillRect(x<240?x+3:x-4,0,1,rings.length);
    }
    return p.canvas;
  }
  function paintRings(c,img,a){
    if(!skins){
      skins=[unwrap(img.objects,true),unwrap(img.reverse,false)];
      projected=plane();
    }
    // First project longitudes onto a unit cylinder. Then scale each latitude to
    // the radius of the vase at that height. Both passes are linear in resolution.
    for(let column=0;column<480;column++){
      const u=Math.asin((column+.5)/240-1)-a;
      const front=Math.cos(u)>0;
      const src=240+(front?239:-239)*Math.sin(u);
      projected.drawImage(skins[front?0:1],src-.5,0,1,rings.length,column,0,1,rings.length);
    }
    for(let i=0;i<rings.length;i++){
      const [y,r]=rings[i];
      c.drawImage(projected.canvas,0,i,480,1,-r-.4,y-.18,2*r+.8,.86);
    }
    // A vertical gilded lozenge pattern follows the visible junction around the body.
    const edge=a+(Math.sin(a)>0?-PI/2:PI/2);
    const v=Math.sin(edge),width=Math.cos(edge);
    if(width<.09)return;
    c.save();
    for(const [y,s] of [[65,5],[100,5],[138,7],[184,10],[239,15],[291,15],[338,10],[365,6]]){
      c.save();c.translate(v*rings[2*(y-24)][1],y);
      const dr=(rings[2*(y-23)][1]-rings[2*(y-25)][1])*.5;
      c.transform(width,0,v*dr,1,0,0);
      c.beginPath();c.moveTo(0,-s);c.lineTo(.6*s,0);c.lineTo(0,s);c.lineTo(-.6*s,0);c.closePath();
      c.fillStyle='#284369';c.fill();c.strokeStyle='#a36320';c.lineWidth=1;c.stroke();
      ellipse(c,0,0,s*.21,s*.26,'#f9d384');
      c.restore();
    }
    c.restore();
  }
  function vase(c,img,a){
    const body=new Path2D();
    profile.forEach(([y,r],i)=>i===0?body.moveTo(-r,y):body.lineTo(-r,y));
    for(let i=profile.length-1;i>=0;i--)body.lineTo(profile[i][1],profile[i][0]);
    body.closePath();
    c.fillStyle='#eee0be';c.fill(body);
    const facing=Math.cos(a)>0;
    const direct=Math.abs(Math.sin(a))<.001;
    c.save();c.clip(body);
    if(direct) {
      if(facing)c.drawImage(img.objects,99,24,242,363,-121,24,242,363);
      else c.drawImage(img.reverse,177,70,408,612,-117,24,234,363);
    }else{
      paintRings(c,img,a);
    }
    band(c,-119,23,238,368,[[0,'#36180299'],[.17,'#7c421600'],[.29,'#fffce928'],
      [.48,'#fffde600'],[.77,'#6c351300'],[1,'#301000b0']]);
    c.restore();
    c.lineWidth=1.9;c.strokeStyle='#512c16';c.stroke(body);
    ellipse(c,0,385,56,4,'#ad6b22','#562b11',1.4);
    ellipse(c,0,24,54,12,'#e4a640','#472214',2);
    ellipse(c,0,23,47,8,'#4d2d18','#fff5c4',2.4);
    ellipse(c,0,25,44,5,'#ab6a34');
    ellipse(c,-28,32,14,1.4,'#fffcc6');
  }
  // Project circular front and back caps separated by material thickness, then shade
  // the exposed rim and the wall inside the jade's central perforation.
  function disk(c,img,a,jade){
    const cs=Math.cos(a),sn=Math.sin(a),front=cs>=0;
    const xScale=Math.abs(cs),r=jade?154:150,dy=jade?163:242;
    const offset=sn*(front?1:-1)*(jade?24:32),thick=Math.abs(offset);
    const rx=r*xScale, boreY=jade&&front?18:0;
    const side=c.createLinearGradient(0,dy-r,0,dy+r);
    const shades=jade?['#315041','#a5b276','#f2efc6','#799766','#416449','#2c3828']:
      ['#4e2716','#be7624','#ffe18d','#a95510','#8b4c1e','#412010'];
    shades.forEach((v,i)=>side.addColorStop(i/5,v));
    const outer=new Path2D();
    outer.moveTo(-thick,dy-r);outer.lineTo(thick,dy-r);
    outer.ellipse(thick,dy,Math.max(.05,rx),r,0,-PI/2,PI/2);
    outer.lineTo(-thick,dy+r);
    outer.ellipse(-thick,dy,Math.max(.05,rx),r,0,PI/2,1.5*PI);outer.closePath();
    // For the bore only the intersection of the two cap openings is see-through.
    if(jade&&xScale*32>thick){
      const b=Math.acos(thick/(xScale*32));
      outer.moveTo(0,dy+boreY-32*Math.sin(b));
      outer.ellipse(-thick,dy+boreY,xScale*32,32,0,-b,b);
      outer.ellipse(thick,dy+boreY,xScale*32,32,0,PI-b,PI+b);
      outer.closePath();
    }
    c.fillStyle=side;c.fill(outer,'evenodd');c.lineWidth=2;c.strokeStyle='#4b2e1c';c.stroke(outer);
    if(!jade&&thick>1) {
      for(let i=1;i<65;i++){
        const v=i*PI/65;
        const x=-Math.sign(offset)*rx*Math.sin(v),y=dy-r*Math.cos(v);
        c.beginPath();c.moveTo(x-thick*.82,y);c.lineTo(x+thick*.82,y);
        c.lineWidth=1.3;c.strokeStyle=i%2?'#673609b5':'#fff6ab98';c.stroke();
      }
    }
    if(rx<.6)return;
    c.save();c.translate(offset,dy);c.scale(xScale,1);
    const cap=new Path2D();cap.arc(0,0,r,0,2*PI);
    if(jade){cap.moveTo(32,boreY);cap.arc(0,boreY,32,0,2*PI);}
    c.clip(cap,'evenodd');
    const rect=jade?(front?[875,10,310,309]:[1531,82,506,480]):
      (front?[475,92,299,299]:[833,180,497,498]);
    c.drawImage(front?img.objects:img.reverse,...rect,-r,-r,2*r,2*r);
    const p=.45+sn*.23;
    band(c,-r,-r,r*2,r*2,[[0,'#10080744'],[p-.15,'#ffefc000'],[p,'#fff9d529'],[p+.1,'#ffefc000'],[1,'#51210050']]);
    c.restore();
  }
  function watch(c,img,a){
    const f=Math.abs(Math.cos(a));
    // The bow is a tilted wire loop. The ridged stem stays round when seen edge-on.
    c.save();c.scale(Math.max(.1,f),1);
    ellipse(c,0,58,69,28,null,'#572806',18);
    ellipse(c,0,58,69,28,null,'#cf8026',13);
    ellipse(c,0,55,69,28,null,'#ffe397',3);
    c.restore();
    c.drawImage(img.objects,594,2,62,94,-31,2,62,94);
    disk(c,img,a,false);
  }
  function dragon(c,img,a) {
    // The carved stand stays on the turntable while the disk turns in its cradle.
    c.drawImage(img.objects,875,316,304,69,-152,316,304,69);
    disk(c,img,a,true);
    for(const dir of [-1,1]){
      const x=dir*129;
      ellipse(c,x,292,17,15,'#762c17','#461608',3);
      ellipse(c,x,292,10,9,'#8f3b23','#e58f54',1.6);
      ellipse(c,x,292,5,5,'#57210c');
    }
  }
  function paint(c,images,index,a,size) {
    if(!images.objects||!images.reverse)return;
    c.save();
    const h=[389,393,385][index];
    c.scale(size/h,size/h);
    [vase,watch,dragon][index](c,images,Math.atan2(Math.sin(a),Math.cos(a)));
    c.restore();
  }
  return {paint};
})();
