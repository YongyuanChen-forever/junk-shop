  // Finished wares use the same drawings in the menu, at the bench and in the
  // customer's hands. Keep all of the recipes on a 120-unit square.
  function workUnit(x,y,d,paintObject){
    ctx.save();ctx.translate(x,y);ctx.scale(d/120,d/120);paintObject();ctx.restore();
  }
  function workPlate(){
    oval(0,9,56,36,'#b5cfd0','#49301c',2.4);
    oval(0,5,56,36,'#fff7dd','#224d70',1.8);
    oval(0,5,48,29,'#e2ede3','#478491',1.4);
    for(const x of [-1,1])flower(49*x,9,5.5,'#247383','#f99849');
  }
  function workBeans(x,y){
    for(let i=0;i<8;i++){
      const u=x+(i%4-1.5)*9+3*Math.sin(i),v=y+Math.floor(i/4)*9+2*Math.cos(i);
      circle(u,v,5.7,'#f9c662','#8a4820',1.2);
      oval(u-2,v-2,1.8,1.3,paper);
    }
  }
  function workFritter(x,y,r,p){
    trans(x,y,r,()=>{
      const k=.39+.61*p;
      ctx.scale(1,k);
      for(const j of [-1,1]){
        const yy=j*7;
        ctx.beginPath();ctx.moveTo(-43,yy-6);
        ctx.bezierCurveTo(-35,yy-15,-8,yy-5,30,yy-9);
        ctx.bezierCurveTo(55,yy-14,51,yy+15,31,yy+9);
        ctx.bezierCurveTo(12,yy+3,-33,yy+13,-43,yy+7);
        ctx.quadraticCurveTo(-50,yy+1,-43,yy-6);
        paint(grad(yy-9,19,p<.3?'#fff2b8':'#ffd665',p<.3?'#edbb6b':'#c45c15'),'#8e4115',1.7);
        for(let i=0;i<6;i++){
          const px=i*13-39;
          line([[px,yy-4],[px+8,yy-3]],'#ffe89f',2);
          oval(px+4,yy+3*Math.sin(i*4),1.6,1,'#cd701a');
        }
      }
    });
  }
  function workEgg(y,k=1,heat=1){
    trans(0,y,0,()=>{
      ctx.scale(k,k*.83);
      ctx.beginPath();ctx.moveTo(-36,-14);
      ctx.bezierCurveTo(-34,-35,-11,-25,1,-33);ctx.bezierCurveTo(23,-46,31,-27,33,-14);
      ctx.bezierCurveTo(61,18,32,35,15,31);ctx.bezierCurveTo(4,31,-4,45,-23,32);
      ctx.bezierCurveTo(-56,32,-43,-7,-36,-14);
      ctx.save();ctx.globalAlpha*=.48+.52*heat;
      paint(grad(-24,51,'#fffef3','#ffeab9'),heat>.68?'#b95e18':'#fbefcb',2.3);
      ctx.restore();
      circle(3,-2,19,grad(-19,35,'#ffdd4a','#f48116'),'#dd760f',1.8);
      oval(-4,-9,6,3,'#fff3a7');
      if(heat>.8)for(const [x,v] of [[-25,-13],[-18,16],[26,14],[26,-19]])rounded(x,v,6,4,1,'#4b9b49','#33723a',.8);
    });
  }
  function workCup(kind,fill=1){
    const tea=kind==='tea',soy=kind==='soy',juice=kind==='juice';
    const rim=juice?'#386b4d':'#285a79';
    const liquid=tea?'#a8ab37':soy?'#ffe6a3':'#ffa417';
    if(!juice)oval(0,32,49,15,'#fcf2cd',rim,2);
    if(tea)oval(31,4,18,14,null,rim,4);
    ctx.beginPath();ctx.moveTo(-37,-14);ctx.quadraticCurveTo(-33,31,-18,35);
    ctx.quadraticCurveTo(0,42,18,35);ctx.quadraticCurveTo(33,31,37,-14);
    paint(grad(-10,46,juice?'#ffca46':'#fffbe2',juice?'#ed741d':'#a5d3d2'),rim,2);
    oval(0,-14,37,14,'#fcf5ce',rim,1.8);
    oval(0,-13,32,10,fill===1?liquid:'#d7c098','#b17528',1.3);
    if(fill>0&&fill<1)oval(0,-8-5*fill,21+11*fill,5+5*fill,liquid);
    flower(0,17,11,juice?paper:rim,'#f39129');
    line([[-28,-3],[-24,17]],'#fffffbc9',3.6);
    if(juice){
      line([[1,-11],[13,-47],[26,-49]],'#f7f0c2',6);
      line([[1,-11],[13,-47],[26,-49]],marketRed,3);
      circle(-27,-20,17,'#ffae25',paper,3);
      trans(-27,-20,0,()=>{for(let i=0;i<8;i++){line([[0,0],[14,0]],'#ffed9f',1.3);ctx.rotate(tau/8);}});
    }else{
      if(tea){
        if(fill<0)return;
        marketLeaf(-17,-8-2*fill,1.1-.3*fill,.36+.24*fill);
        marketLeaf(-15,-8-2*fill,-.9+.47*fill,.36+.24*fill);
        if(fill<1)return;
      }
      else workBeans(26,31);
      marketSteam();
    }
  }
  function workPane(id){
    if(id==='photo')wharfPicture(false);
    else{
      rounded(-51,-34,102,68,4,'#4b291e','#bc8c44',2);
      for(const x of [-44,2])ctx.drawImage(sprites.town,x<0?65:637,x<0?194:378,420,420,x,-21,42,42);
      for(let i=0;i<10;i++)for(const y of [-30,25])rounded(-48+i*10,y,6,5,1,paper);
      rounded(-46,-21,92,42,0,'#9e372e36');
    }
  }
  function workToy(id,spin=0,bare=false){
    if(id==='robot'){item(1,0,0,110);return;}
    const left=marketInk;
    if(id==='toyCar'){
      rounded(-28,-29,52,38,12,grad(-29,38,'#fdf3a1','#f09327'),left,2.5);
      for(let i=0;i<2;i++)rounded(-21+i*21,-22,17,21,5,'#86cbd2',left,1.9);
      rounded(-49,-6,98,35,12,grad(-5,34,'#f9793f','#b72d1f'),left,2.5);
      line([[-38,5],[39,5]],'#ffd36d',4);
      for(const x of [-29,29]){
        circle(x,24,17,'#294745',left,2);circle(x,24,11,bare&&x>0?'#8b5943':gold,left,2);
        if(!bare||x<0)trans(x,24,spin,()=>flower(0,0,9,'#ae5033',paper));
      }
      circle(42,6,6,paper,left,1.7);star(41,3,5);
    }else{
      poly([[-40,6],[-54,-24],[-43,-24],[-21,0]],marketRed,left,2);
      oval(8,-12,13,12,'#8ed2cd',left,2);
      oval(0,3,47,15,grad(-12,30,'#ffe375','#fd972a'),left,2.2);
      if(!bare)poly([[18,0],[-3,34],[-25,33],[-6,0]],'#148f83',left,2.4);
      flower(-6,9,7,paper,marketRed);
      trans(45,2,.24+spin,()=>oval(0,0,6,24,'#dc492e',left,2));
      circle(45,2,7,gold,left,2);
    }
  }
  function workDairy(id){
    workPlate();const edge='#884620';
    if(id==='bread'){
      oval(0,3,44,27,grad(-22,50,'#ffda83','#b75518'),edge,2.2);
      for(let i=0;i<3;i++)trans(-20+i*18,-6,.54,()=>oval(0,0,4,14,'#ffe09a',edge,1.3));
      marketSteam();return;
    }
    if(id==='cake'){goods(1,0,-2,93);return;}
    const wedge=id==='cheese';
    const shape=wedge?[[-41,5],[32,-11],[38,13],[-39,27]]:[[-42,-6],[27,0],[26,26],[-42,17]];
    poly(shape,grad(-10,34,'#ffcf4f','#dc8025'),edge,2);
    poly(wedge?[[-41,5],[8,-28],[32,-11]]:[[-42,-6],[-23,-21],[43,-14],[27,0]],'#ffe393',edge,2);
    if(wedge)for(const [x,y] of [[-17,9],[1,15],[24,-1],[5,-13]])circle(x,y,4.5,'#dd7927','#ffe8a4',1.3);
    else poly([[27,0],[43,-14],[43,16],[26,26]],'#ffd766',edge,2);
  }
  function workArt(jobId,x,y,d){
    const id=jobId.replace(/^make([A-Z])/,(_,letter)=>letter.toLowerCase());
    workUnit(x,y,d,()=>{
      if(['bun','flower','noodle','milk','fruit'].includes(id))marketItem(id,0,0,120);
      else if(id==='wheat'){
        rounded(-32,-19,64,62,15,grad(-19,62,'#ffe695','#de8d42'),marketInk,2);
        oval(0,-18,32,12,gold,marketInk,2);
        oval(0,-21,27,11,paper,'#c9995d',1.6);
        marketItem('wheat',-1,10,61);
      }
      else if(id==='youtiao'){workPlate();workFritter(2,-8,-.21,1);workFritter(1,14,-.16,1);}
      else if(id==='egg'){workPlate();workEgg(4);}
      else if(['tea','soy','juice'].includes(id))workCup(id);
      else if(id==='teapot')unit(0,0,0,114);
      else if(id==='teacake'){goods(1,-14,-2,86);goods(1,18,12,69);marketLeaf(16,19,.7,.75);}
      else if(id==='camera')item(2,0,0,118);
      else if(id==='photo'||id==='film')workUnit(0,0,99,()=>workPane(id));
      else if(['toyCar','toyPlane','robot'].includes(id))workToy(id);
      else if(id==='basketFlower'){
        workUnit(0,10,95,()=>marketBasket('basket'));
        workUnit(0,-12,100,()=>{
          ctx.save();ctx.beginPath();ctx.rect(-56,-58,112,90);ctx.clip();
          marketBouquet(false,false);ctx.restore();
        });
        marketBow(0,24,.84);
      }
      else if(id==='bonsai')object(4,0,0,116);
      else if(id==='beef'||id==='wonton'){
        marketBowl();
        for(let i=0;i<3;i++)trans(-25+i*21,i===1?-10:-4,i*.3,()=>{
          if(id==='beef'){oval(0,0,13,9,'#a74722',marketInk,1.5);line([[-8,2],[0,-4],[7,2]],gold,1.9);}
          else{poly([[-14,-6],[0,4],[14,-6],[6,6],[-6,6]],paper,marketInk,1);oval(0,-1,8,6,paper,marketInk,1);}
        });
      }else if(id==='watch')item(5,0,0,115);
      else if(id==='lamp')object(5,0,0,115);
      else if(id==='grocery'){tool(4,0,2,111);goods(0,23,12,59);}
      else if(id==='jam'){
        rounded(-31,-28,62,68,13,grad(-28,68,'#ffb72c','#d34b1f'),marketInk,2);
        rounded(-34,-35,68,15,5,marketJade,marketInk,2);
        rounded(-26,-5,52,33,5,paper,marketInk,1);
        marketApple(0,9,12,'#ffb220');marketLeaf(0,-2,1,.38);
      }else workDairy(id);
    });
  }
  // The current stroke changes the illustrated object only. The rule action is
  // committed on release, so cancelling a touch never finishes a step.
  function workPan(id,p,empty=false){
    const oil=id==='fry',milk=id==='heat',jam=id==='simmer';
    line([[27,5],[53,-37]],'#48261a',14);line([[31,-1],[53,-37]],'#b35b27',8);
    circle(53,-37,2.3,gold);
    oval(-4,14,54,40,'#20262a',marketInk,2);
    oval(-4,7,54,40,grad(-25,72,'#171b1b','#4a5346'),'#a89166',2.7);
    const liquid=milk?'#fff7d4':jam?'#e85611':oil?'#af5512':'#734326';
    oval(-4,8,48,34,grad(-18,55,liquid,milk?'#ffdfa3':jam?'#af3616':'#eda629'),'#342b1c',1.2);
    if(oil&&!empty)trans(-4,7,0,()=>workFritter(0,0,-.16,.13+.87*p));
    else if(id==='pan'&&!empty)trans(-4,6,0,()=>workEgg(0,.7+.25*p,p));
    else if(jam)for(let i=0;i<5;i++){
      const q=i*1.26+2*p+waver(560);
      marketApple(30*Math.cos(q)-4,8+17*Math.sin(q),12-4*p,'#ffac1b');
    }
    for(let i=0;i<25;i++){
      const q=quiet ? .5:(stamp/690+i*.316)%1,r=i*.62;
      const x=-4+Math.cos(r)*(37+i%8),y=7+Math.sin(r)*28-q*7;
      ctx.save();ctx.globalAlpha*=Math.sin(q*Math.PI)*.8;
      circle(x,y,.5+q*(2+i%3),'#fff3d16d',milk?'#c49050':paper,.85);ctx.restore();
    }
    marketSteam();
  }
  function workMill(id,angle){
    const soy=id==='grind';
    const stone=grad(-11,33,'#bcab85','#6b6d5c');
    oval(0,24,54,24,'#8c582c',marketInk,2);
    oval(0,20,54,22,'#d29548',marketInk,2);
    oval(0,19,48,16,soy?'#fff8d3':'#ecce93','#945124',1.6);
    for(const y of [20,2]){
      rounded(-39,y-24,78,26,6,stone,marketInk,1.5);
      oval(0,y,39,13,stone,marketInk,1.6);
      oval(0,y-17,39,14,'#ded0a6',marketInk,1.4);
    }
    trans(0,-15,0,()=>{
      ctx.scale(1,.39);ctx.rotate(angle);
      for(let i=0;i<8;i++){line([[16,0],[35,0]],'#9b8968',2);ctx.rotate(tau/8);}
      circle(0,0,10,'#583b1b');
      line([[0,0],[43,0]],marketInk,9);line([[0,0],[43,0]],'#c4742e',5);
    });
    const hx=43*Math.cos(angle),hy=-15+17*Math.sin(angle);
    rounded(hx-4,hy-20,8,23,4,'#de8831',marketInk,1.5);
    circle(hx,hy-19,4,gold,marketInk,1.4);
    if(soy)workBeans(-31,22);
    else marketItem('wheat',-28,27,54);
    if(!quiet){
      const f=(stamp%490)/490;
      oval(25,21+f*7,2.4,4,paper);
      oval(26,30,7+5*f,2+f,null,paper,.9);
    }
  }
  function workDarkroom(id,t,angle,f=0){
    if(id==='shoot'||id==='focus'||id==='lens'){
      item(2,0,5,117);
      const k=id==='lens'?(1-.34*t)*(1-f):0;
      trans(4+23*k,10-31*k,angle,()=>{
        circle(0,0,23,'#205466a6',gold,2);
        circle(0,0,19,null,'#fff5cb',.9);
        for(let i=0;i<4;i++){
          line([[-11,-5],[-11,-11],[-5,-11]],paper,1.9);ctx.rotate(Math.PI/2);
        }
        circle(0,0,3+(1-f)*(6+4*waver(340)),null,paper,1.3);
        if(id==='focus')for(let i=0;i<8;i++){
          line([[0,-19],[0,-16]],gold,1.8);ctx.rotate(tau/8);
        }
      });
      if(id==='shoot'){circle(31,-27,7,marketRed,paper,1.4);star(-37,-18,8+waver()*3);}
    }else if(id==='load'){
      workArt('film',-10+41*f,2,92);
      rounded(12,-36,37,76,8,grad(-20,38,'#373024','#915f22'),marketInk,2);
      rounded(13,-24,35,43,2,'#f5bd4e');flower(31,-4,12,marketRed,paper);
      oval(31,-34,17,5,'#4c4a3b',marketInk,2);
    }else{
      const film=id==='develop';
      rounded(-55,-38,110,83,10,'#b57c41',marketInk,2);
      rounded(-51,-32,102,71,8,film?'#691917':'#4b908e',paper,1.3);
      ctx.save();ctx.globalAlpha*=.25+.75*t;
      ctx.beginPath();ctx.rect(-50,-31,100,70);ctx.clip();
      trans(0,3-58*(1-t)+9*f,.05*waver(),()=>workArt(film?'film':'photo',0,0,82));ctx.restore();
      if(!film&&t<1)glow(0,0,82*(1-t),'#fffce7ed');
      for(let i=0;i<3;i++)line([[-38,21+i*5],[12+14*waver(260+i*50),21+i*5]],'#ffe9ba75',1.4);
    }
  }
  function workMending(id,art,u,spin,f=0){
    const car=art==='toyCar',plane=art==='toyPlane';
    if(car||plane){
      const run=id==='test';
      const x=run?17*u+48*f:0;
      if(run)for(let i=0;i<3;i++)line([[-53,i*7],[-28+x,i*7]],'#ffffbd',2.1);
      workUnit(x,plane?-8*f:0,run?99:113,()=>workToy(art,spin,id==='wing'||id==='wheel'));
      if(id==='wing')trans(24*(1-f),-26*(1-f),-.3*(1-f),()=>poly([[18,0],[-3,34],[-25,33],[-6,0]],marketJade,marketInk,2));
      if(id==='wheel')trans(35-8*f,-18+41*f,spin,()=>marketWheel(0,0,16));
      return;
    }
    const wind=id==='wind'||id==='gear';
    workArt(art,-6,0,105);
    if(wind){
      trans(id==='gear'?22-19*f:35-9*f,id==='gear'?9:-9,spin,()=>tool(3,0,0,id==='gear'?50:40));
      star(0,-34,7+2*waver());
    }else if(art==='lamp'){
      if(id==='oil')workOilBottle();
      else{
        glow(-5,-16,34+17*f+3*waver(190),'#ffef83eb');
        trans(-5,-15,.12*waver(130),()=>oval(0,0,5,9+2*waver(185),'#fff9c8',gold,1));
      }
    }else{
      dirt(-2,0,91,Math.max(.5+u*.39,f));
      if(id==='brush')trans(21*u,2,-1,()=>tool(6,0,0,51));
      else cloth(24*u,4,-.22,.61);
      star(-26,1,5);
    }
  }
  function workOilBottle(){
    trans(24,-25,.82,()=>{
      rounded(-11,-15,22,30,5,'#995323',marketInk,1.6);
      rounded(-11,-7,22,13,2,gold);rounded(-5,14,10,10,2,marketJade,marketInk,1.4);
      oval(0,30+3*waver(),2,4,gold);
    });
  }
  function workFlowers(id,art,p,f=0){
    if(id==='basket')marketBasket('basket');
    else if(id==='rose'){
      marketItem('rose',0,-3-9*(1-p),88+23*p+7*f);
      if(art==='basketFlower')workUnit(0,17,90,()=>marketBasket('basket'));
    }else if(id==='ribbon'){
      marketItem('rose',0,-7,108);
      if(art==='basketFlower')workUnit(0,17,90,()=>marketBasket('basket'));
      marketBow(0,19,1.5-.38*p-.3*f);
    }else if(id==='soil'){
      marketBasket('basket');oval(0,1,43,14,'#6b371f');
      for(let i=0;i<9;i++)circle(i*8-33,3*Math.sin(i*5),3,'#a35c29');
      marketLeaf(0,3,-.62,.55+.45*p);marketLeaf(0,2,.57,.6+.6*p);
    }else{
      object(4,-5,4,104);
      for(const k of [-1,1])trans(24,-12,.8+k*(.26+.16*waver(250))*(1-f),()=>{
        line([[0,-21],[0,15]],marketInk,6);line([[0,-21],[0,15]],'#c0cebf',3);
        circle(0,21,6,marketRed,marketInk,1.3);
      });
      circle(24,-12,3,gold);
    }
  }
  function workKitchen(id,art,u,p,spin,f=0){
    if(id==='dough'){
      ctx.translate(9*u,3*f);ctx.scale(1+.14*Math.abs(u),1-.18*f);marketDough();
    }else if(id==='steam'){
      marketBasket('bun');
      trans(0,-15-19*(1-p),.18*(1-p),()=>marketBasket('lid'));
      trans(0,-3,0,marketSteam);
    }else if(id==='stretch'){
      rounded(-55,-30,110,64,8,'#c88543',marketInk,2);
      for(let i=0;i<5;i++)line([[-49,i*12-20],[49,i*12-20]],'#8f572235',2);
      ctx.scale(.73+.4*Math.max(f,Math.abs(u)),1.5);
      workFritter(0,0,-.04,.16);
    }else if(['fry','pan','heat','simmer'].includes(id))workPan(id,p);
    else if(id==='crack'){
      workPlate();
      if(f)workEgg(0,.59*f,0);
      for(const k of [-1,1])trans(k*(2+27*f),-12*f,(.05+.43*f)*k,()=>{
        ctx.scale(k,1);
        ctx.beginPath();ctx.moveTo(0,-39);ctx.bezierCurveTo(34,-38,47,41,0,39);
        for(const [x,y] of [[5,17],[-4,8],[5,-8],[-3,-20]])ctx.lineTo(x,y);
        ctx.closePath();paint(grad(-23,58,'#fff6d8','#dd8f42'),marketInk,1.9);
      });
    }else if(id==='beans'){
      workPlate();oval(0,5,45,26,'#8ec6b7');
      workBeans(-16+5*u,-3+5*f);workBeans(15-3*u,4-7*f);
      for(let i=0;i<4;i++)circle(i*18-30,16+4*Math.sin(i),2+waver(390),null,paper,1);
    }else if(id==='grind'||id==='mill')workMill(id,spin);
    else if(id==='sickle'){
      marketItem('wheat',-16,4+8*f,96);
      trans(19-27*f,4+5*u,-.8*f,()=>marketObject(id,0,0,89));
    }else if(id==='grass'){
      trans(14*f,5*f,.14*u+.4*f,()=>marketItem('grass',0,0,113));
    }else if(id==='pail'){
      marketObject(id,0,13,94);
      line([[7,-34],[2,3]],'#ffefd2',5+4*f);
      trans(20,-35,-.64,()=>rounded(-16,-5,33,10,4,'#a5c7c0',marketInk,2));
      oval(2,3,12+5*u,4,null,'#e3b97d',1.5);
    }else if(id==='water'){
      trans(-28,-16,.47+.24*f,()=>marketObject('water',0,0,72));
      const h=.3+.34*p+.22*f;
      marketLeaf(26,32,.81,h);marketLeaf(26,32,-.67,h);
      for(let i=0;i<4;i++){
        const q=quiet?.45:(stamp/600+i*.25)%1;
        oval(5+18*q,-12+33*q*q,2.4,4,'#91e4ed',paper,1);
      }
    }else if(id==='apple'){
      trans(0,18*f,.15*u,()=>marketObject(id,0,-6,95));
    }else if(id==='pour')workUnit(-19,0,89,()=>teaSet(1,.8));
    else if(id==='broth'||id==='squeeze'){
      const juice=id==='squeeze',x=juice?-12:1;
      if(juice){
        workUnit(-13,24,73,()=>workCup('juice',p));
        trans(x,-25,0,()=>{ctx.scale(1+.15*f,1-.25*f);marketApple(0,0,21,'#fc9616');});
      }else{
        workArt('beef',-13,22,82);
        trans(x,-13,-.54-.12*f,()=>unit(1,26,10,58));
      }
      ctx.beginPath();ctx.moveTo(x,juice?-10:-13);ctx.quadraticCurveTo(-11,-8,-13,15);
      paint(null,juice?'#ed8116':'#83481c',4);paint(null,'#fff6c5',1.4);
    }else if(id==='press'||id==='mold'){
      workPlate();
      oval(0,12,31,19,'#feb54c','#a76620',1.7);
      const y=p*6-8+15*f;
      rounded(-32,y-24,64,29,6,'#c17a34',marketInk,2);
      oval(0,y-24,32,9,gold,marketInk,2);
      rounded(-13,y-40,26,20,6,'#a45521',marketInk,2);
      flower(0,y-11,9,'#ffea9b',marketRed);
    }else if(id==='bake'){
      rounded(-52,-40,104,83,18,'#98391e',marketInk,2);
      rounded(-45,-34,90,62,15,'#42241a',gold,2);
      for(let i=0;i<5;i++)glow(i*16-32,6,25+2*waver(121+i*4),'#ff852cda');
      workArt(art,0,6-5*p,58+23*p+7*f);line([[-33,33],[33,33]],gold,4);
      for(let i=-1;i<=1;i++)oval(21*i,20,4,4+2*waver(170+i*26),'#ffc448');
    }else if(id==='cut'||id==='beef'){
      rounded(-49,-27,98,66,11,'#d99952',marketInk,2);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*(17+5*f);
        if(id==='cut')marketApple(x,6,15,'#ff8121');
        else trans(x,7,.45,()=>{
          rounded(-9,-20,18,38,5,'#b44326',marketInk,1.4);
          line([[-4,-13],[3,2],[-3,10]],'#ffd88b',2.4);
        });
      }
      trans(17*u,-17+6*u+18*f,-.2+.19*f,()=>{
        rounded(12,-7,39,12,5,'#9e5123',marketInk,2);
        rounded(-35,-11,53,24,3,grad(-12,20,'#a5bfbd','#ffffeb'),marketInk,2);
        circle(-29,-6,2.3,marketInk);
      });
    }else if(id==='fill'||id==='wrap'){
      workPlate();
      const fold=id==='wrap'?.65*p+.35*f:0;
      poly([[-40,-10],[0,-25],[40,-10],[0,34]],'#fff9c9','#ba7c42',1.6);
      for(let i=0;i<6;i++)circle(10*Math.cos(i*1.5),6*Math.sin(i*1.5),8,'#df7444','#923b22',1.2);
      poly([[-40,-10],[0,33-54*fold],[40,-10],[0,34]],'#ffedb4','#ce8c46',1.4);
    }else if(id==='pot'||id==='sticks'){
      if(id==='sticks')workArt(art,0,14,98);
      else trans(0,12,0,()=>marketEquipment('pot'));
      if(art==='wonton'){
        for(let i=0;i<3;i++){
          const x=i*19-19,y=-25+6*Math.sin(i*3.7+u)+7*p+18*f;
          poly([[x-10,y-6],[x,y],[x+10,y-6],[x,y+10]],paper,marketInk,1.3);
        }
      }else{
        const top=id==='sticks'?-20+8*u-16*f:-27+7*u+21*f;
        for(let i=0;i<5;i++){
          const x=-15+i*6;ctx.beginPath();ctx.moveTo(x,top);
          ctx.bezierCurveTo(x+9,top+15,x-13,-11,x,3);
          paint(null,'#ab5a1f',5);paint(null,'#ffe692',3);
        }
        for(let i=0;i<2;i++)line([[-23,top+i*5],[44,top-15+i*5]],'#89421d',3.6);
      }
    }else if(id==='churn'){
      marketEquipment('pail');
      oval(0,-12,23,7,null,gold,2);
      const x=18*Math.cos(spin);
      line([[x,-12+6*Math.sin(spin)],[x+10,-52]],marketInk,8);
      line([[x,-12+6*Math.sin(spin)],[x+10,-52]],gold,4);
    }else if(['tea','cake','pack'].includes(id)){
      if(id==='pack'){
        workArt('grocery',0,0,119);
        marketBow(0,13,1.32-.43*f);
      }
      else{
        rounded(-45,-9,90,45,5,gold,marketInk,2);
        rounded(-43,-12,86,22,5,'#7b3b18',marketInk,2);
        goods(0,id==='tea'?0:-18,id==='tea'?-19+9*f:-8,id==='tea'?78:64);
        if(id==='cake')goods(1,19,-31+13*p+10*f,67);
        marketBow(0,20,.77);
      }
    }else marketObject(id,0,0,117);
  }
  const workMotion={
    stretch:'across',dough:'across',brush:'across',polish:'across',wipe:'across',test:'across',
    cut:'down',beef:'down',press:'down',mold:'down',steam:'down',crack:'down',pot:'down',
    sticks:'up',rose:'up',grass:'up',pail:'up',print:'up',light:'up',bake:'up',basket:'up',
    sickle:'across',trim:'across',wrap:'across',ribbon:'across',water:'across',develop:'across',wing:'across',
    wind:'spin',churn:'spin',propeller:'spin',mill:'spin',focus:'spin',simmer:'spin'
  };
  function workAction(w,id,d,stroke){
    const held=pressed?.id===id;
    const dy=held?pressed.y-pressed.from[1]:0,dx=held?pressed.x-pressed.from[0]:0;
    const swipe=held&&pressed.drag;
    const f=stroke??(swipe?clamp(.18+Math.hypot(dx,dy)*2/d):held?.44:0);
    const u=swipe?clamp((id==='sticks'?dy:dx)*2/d,-1,1):waver(370);
    const spin=swipe?pressed.turn||(dx+dy)*.046:quiet?0:stamp*.0028+f*3;
    const p=stroke==null?ease(clamp(age()/550)):1;
    if(w.site==='camera')workDarkroom(id,p,spin,f);
    else if(['robot','toyCar','toyPlane','teapot','watch','lamp'].includes(w.art))workMending(id,w.art,u,spin,f);
    else if(w.site==='flower')workFlowers(id,w.art,p,f);
    else workKitchen(id,w.art,u,p,spin,f);
  }
  // Replay the completed motion while the existing input guard is active.
  function lastStroke(w,y,d,pose){
    const t=age(),f=ease(clamp(t/175));
    if(quiet||!w.picked.length||pressed||t>=250)return false;
    const id=w.items[w.picked.length-1].id;
    ctx.save();ctx.globalAlpha*=1-clamp((t-170)/125);
    // Once the finger is up, carry the closing stroke onto the mat.
    // The pot and lamp use a 105-unit inset, six units left of centre.
    let x=195;
    if(pose&&matBounds[w.art]){
      const u=ease(clamp(t/245)),inset=['teapot','lamp','robot','watch'].includes(w.art);
      const size=pose.d*.71*(inset?120/105:1);
      x+=(pose.x+(inset?size/20:0)-x)*u;
      y+=(pose.y-y)*u;
      d+=(size-d)*u;
    }
    workUnit(x,y,d,()=>workAction(w,id,d,f));
    if(id==='shoot'&&t>82)glow(195,y,d*.89,'#fffceb');
    ctx.restore();
    return true;
  }
  function serveWork(w,x,y,d,p){
    const a=w.art,q=1-p,jump=Math.sin(Math.PI*p);
    const toy=a==='toyCar'||a==='toyPlane',fly=a==='toyPlane';
    if(toy)x+=(fly?-67:68)*q;
    if(w.site==='bun')x+=(panX-195)*q;
    const tilt=w.site==='flower'?.2*jump:toy&&!fly?0:-.09*jump;
    trans(x,y-jump*(fly?24:13),tilt,()=>{
      glow(0,0,d*.66,'#ffdb736b');
      workUnit(0,0,d*(1-.29*q+.07*jump),()=>{
        if(toy)workToy(a,quiet?0:stamp*(fly?.011:.004));
        else workArt(a,0,0,120);
        if(a==='lamp')glow(-3,-12,36+3*waver(150),'#fff38bea');
        if(jump>.001&&['teapot','watch','camera','photo','film','robot'].includes(a)){
          ctx.beginPath();ctx.ellipse(0,0,37,30,0,0,tau);ctx.clip();
          const u=116*p-58;
          for(const i of [0,9])line([[u+16+i,-38],[u-16+i,38]],'#ffffed99',i?3:9);
        }
      });
    });
  }
  const workRequests={
    bun:[0,'来一笼热包子。'],youtiao:[3,'油条要炸得脆脆的！'],soy:[5,'磨一杯浓豆浆吧。'],egg:[2,'鸡蛋煎到两面金黄。'],
    tea:[2,'尝尝今年的新茶。'],teapot:[0,'这把壶，帮我养养。'],teacake:[5,'带几块饼去喝茶。'],
    camera:[2,'镜头磕坏了，能修吗？'],photo:[1,'给老街留个影吧！'],film:[3,'洗出这卷老底片。'],
    robot:[4,'它的发条不动了。'],toyCar:[2,'拼一辆小赛车吧！'],toyPlane:[4,'想要一架小飞机。'],
    flower:[5,'挑些花送老朋友。'],basketFlower:[1,'编个开业花篮吧！'],bonsai:[0,'帮我修修这盆松。'],
    noodle:[3,'赶船，来碗热汤面。'],beef:[4,'牛肉面，多浇点汤！'],wonton:[0,'包一碗鲜肉馄饨。'],
    watch:[3,'这块老表又停了。'],grocery:[1,'带份茶叶和月饼。'],lamp:[5,'让这盏灯再亮起来。'],
    wheat:[1,'磨袋面粉回店里。'],bread:[3,'来条刚烤好的面包。'],cake:[0,'烤块新麦饼尝尝。'],
    milk:[4,'装一瓶鲜牛奶。'],butter:[2,'搅点黄油做点心。'],cheese:[1,'想试试自制奶酪。'],
    fruit:[5,'摘些熟透的橘子。'],juice:[2,'来杯鲜榨橘子汁。'],jam:[4,'把鲜果熬成果酱。']
  };
  function workLayout(){
    const lip=Math.round(H*.621),top=H-78,room=top-lip;
    return {lip,top,y:lip+room*.51,d:Math.min(169,room*.765)};
  }
  // The hall bitmap is cropped from 66% to 99% in workStall. Its inside seam
  // is at 48% of that crop. Bounds below are visible extents in workArt's
  // 120-unit coordinates (tea includes steam). The wooden lane has no mat.
  const matBounds={
    tea:[-50,-65,51,48],teapot:[-51,-43,57,46],teacake:[-52,-28,44,35],
    flower:[-52,-52,55,52],basketFlower:[-43,-55,45,50],bonsai:[-58,-53,58,57],
    camera:[-56,-35,54,45],photo:[-57,-49,57,51],film:[-43,-29,43,29],
    robot:[-44,-54,42,50],toyCar:[-50,-30,50,42],toyPlane:[-55,-25,54,35],
    watch:[-43,-57,42,54],grocery:[-54,-48,53,54],lamp:[-31,-57,36,50]
  };
  function displayFit(w,{lip,y,d}){
    const bounds=matBounds[w.art];
    if(!bounds)return {x:195,y,d,foot:y+d*.373};
    const [l,t,r,b]=bounds,top=lip+25,bottom=lip+(H-lip)*.48-6;
    const k=Math.min(d/120,(W-72)/Math.max(118,r-l+16),(bottom-top)/Math.max(86,b-t+9));
    const cy=(top+bottom-(t+b)*k)/2;
    return {x:(W-(l+r)*k)/2,y:cy,d:k*120,foot:cy+b*k};
  }
  function passWork(w,pose,lip,p){
    const {x,y,d}=pose;
    const arc=Math.sin(p*Math.PI);
    trans(x+(125-x)*p,y+(lip-51-y)*p-arc*27,-.12*arc,()=>{
      if(p>.6){
        oval(0,21,36,7,'#803c15',gold,2);
        for(const k of [-1,1]){
          oval(k*28,24,10,7,'#e9a771','#9c532e',1.5);
          oval(k*27,20,8,4,'#ffcb92','#bc774b',1.1);
        }
      }
      const size=d+(62-d)*p;
      if(p<1)serveWork(w,0,0,size,1);
      else workArt(w.art,0,0,size);
    });
  }
  const guestName=w=>['周师傅','小满','阿远','陈叔','玲姐','桂奶奶'][workRequests[w.art][0]];
  function workStall(w,layout,ready,paid=false){
    const {lip,top}=layout,key=w.site,[who,request]=workRequests[w.art];
    const shop=game.business(s,key),k=paid?ease(clamp((age()-130)/460)):0;
    rounded(0,0,W,60,0,green);
    workRoom(key,lip);
    rounded(0,lip-190,W,190,0,grad(lip-190,190,'#29190800','#321400a3'));
    visitor(who,lip,72+4*Math.sin(k*Math.PI),Math.min(155,lip*.38));
    const by=lip-136;
    talk(162,by,214,105,guestName(w));
    const thanks={bun:'好香！带回茶馆吃。',youtiao:'酥脆，正合我意！',soy:'这豆浆磨得真细！',egg:'两面金黄，刚刚好！',tea:'好茶！我去喊街坊。',teapot:'老壶又亮了！'};
    const bill=paid&&fx.row;
    const extras=bill&&[bill.shipBonus&&(s.continuous?'已含船单加价 +':'船单 +')+bill.shipBonus,
      bill.gearBonus&&'设备 +'+(bill.gearBonus+(bill.featureBonus||0)),
      bill.giftBonus&&'招牌照 +'+bill.giftBonus].filter(Boolean).join(' · ');
    text(paid?(extras||thanks[w.art]||'收到了，下回还来！'):ready?'我来接啦！':request,269,by+52,16,ink,192);
    token(214,by+80,11);
    text((paid?'已付 ':ready?'付给你 ':'我出 ')+(paid?fx.row.got:w.earn),282,by+80,20,rust,113);
    const a=matBounds[w.art]?sprites.hall:sprites.lane;
    ctx.drawImage(a,0,a.height*.66,a.width,a.height*.33,0,lip,W,H-lip);
    rounded(0,lip,W,9,0,grad(lip,9,'#ffd488','#8a491f'));
    hud(s.continuous?shop.name+(shop.owned?' · 自营':' · 代工'):'第'+s.day+'天 · '+shop.name);
    if(!ready||paid)button(paid?'serveBack':'back',10,62,99,54,paid?'回小镇':'换个活','beige',-1,16);
  }
  const breakfastPrep={
    steam:['笼盖','盖上蒸笼'],fry:['面坯','下锅炸油条'],
    grind:['黄豆','入磨打豆浆'],pan:['鸡蛋','下锅煎蛋']
  };
  const prepX=94,panX=289;
  let breakfastDrop=null;
  function breakfastBench(id,y,done){
    const [item,action]=breakfastPrep[id],lid=id==='steam',mill=id==='grind';
    const held=pressed?.id===id&&pressed.drag;
    const p=done?ease(clamp(age()/250)):0,dy=lid?18:0;
    const size=Math.min(142,(workLayout().top-workLayout().lip)*.64);
    const egg=id==='pan',t=age(),k=size/120;
    const intro=!held&&!done?ease(clamp((t-(egg?155:0))/195)):1;
    const [sx,sy]=held?[pressed.x,pressed.y]:done&&breakfastDrop?breakfastDrop:[195-101*intro,y-24*intro];
    const x=sx+((egg?panX-4*k:panX)-sx)*p,b=sy+(y+(egg?3+6*k:8)-sy)*p-25*Math.sin(p*Math.PI);
    const cook=done?ease(clamp((t-240)/250)):0,lift=done?ease(clamp((t-490)/240)):0;
    shadow(panX,y+size*.43,size*.94);
    if(held||done)glow(panX,y+8,108);
    workUnit(panX,y+3+dy,size,()=>{
      if(lid)marketBasket('bun');
      else if(mill)workMill(id,quiet?0:stamp*.0028);
      else workPan(id,cook,egg||!done||p<1);
    });
    if(!held&&!done&&intro>.72){
      glow(prepX,y-24,105+5*waver(270));
      shadow(prepX,y+31,131);
      for(const j of [177,193,209]){
        const u=j+4*waver(260),v=y-9;
        const arrow=[[u-5,v-7],[u+2,v],[u-5,v+7]];
        line(arrow,marketInk,6);line(arrow,gold,3);
      }
      sign(prepX,y+50,102,32,item,16);
    }
    if(egg){
      const d=workLayout().d;
      if(!done&&!held&&t<155)workUnit(195,y,d,()=>workKitchen('crack','egg',0,1,0,ease(t/155)));
      else{
        if(!done&&!held)workUnit(x,b,size,workPlate);
        if(lift)workUnit(195,y,d*lift,workPlate);
        const ex=x+(195-x)*lift,ey=b+(y+4*d/120-b)*lift-23*Math.sin(lift*Math.PI);
        workUnit(ex,ey,size+(d-size)*lift,()=>workEgg(0,.7+.3*cook,cook));
      }
    }else if(mill){
      if(p<1)workUnit(x-60*p,b-46*p,size*(1-p*.47),()=>{
        ctx.rotate(.68*p);workPlate();workBeans(0,3);
      });
      if(p>.46&&cook<.72)for(let i=0;i<6;i++){
        const u=clamp((t-113-i*19)/174);
        if(u>0&&u<1)circle(panX-51*(1-u),y-33-22*Math.sin(u*Math.PI)+17*u,5,gold,marketInk,1);
      }
    }else if(p<1||lid)workUnit(x,b,size,()=>{
      if(lid)marketBasket('lid');
      else if(id==='fry')workFritter(0,0,-.22,.2);
    });
    if(done){if(lid&&p===1)workUnit(x,b,130,marketSteam);return;}
    target(id,42,y-68,104,132);
    workFoot(action,'把'+item+'拖到右边');
  }
  function workFoot(action,hint){
    rounded(0,H-78,W,83,21,grad(H-78,78,paper,'#f5dfb5'),'#b8753d',1.3);
    const g=workHint(),spin=g.kind==='spin';
    const angle=Math.atan2(g.to[1]-g.from[1],g.to[0]-g.from[0]);
    const u=quiet?.7:(stamp%1400)/1400;
    const flash=invalid?.id==='finished'&&stamp-invalid.at<780;
    const tone=flash?rust:green;
    trans(46,H-39,spin?0:angle,()=>{
      circle(0,0,23,tone,gold,1.5);
      if(spin){
        ctx.beginPath();ctx.arc(0,3,13,Math.PI,2*Math.PI);paint(null,paper,2.5);
        line([[8,-1],[13,6],[17,-2]],paper,2);
        circle(-13*Math.cos(u*Math.PI),3-13*Math.sin(u*Math.PI),4,gold);
      }else{
        line([[-13,0],[14,0],[7,-7]],paper,2.6);
        line([[14,0],[7,7]],paper,2.6);
        circle(-12+23*ease(u),0,4,gold);
      }
    });
    text(hint,195,H-54,15,flash?rust:ink,239);
    type(action,195,H-23,21,green,700,'kai');
  }
  let teaStart=0;
  function teaSet(k,fill,end=0){
    workUnit(0,26*(1-end),80+40*end,()=>workCup('tea',fill));
    // The opening in the 625px pot sprite is 248px left and 108px above centre.
    const x=38-20*k,y=-22+6*k;
    ctx.save();ctx.globalAlpha*=1-end;
    trans(x,y,-.64*k,()=>unit(0,32,14,81));
    if(k>.67&&!end){
      const b=21-4*fill;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(4,y+2,3,b);
      paint(null,'#8bd5dd',4);paint(null,'#fffee6',1.8);
      oval(3,b,8+3*waver(85),2,null,paper,1.4);
    }
    ctx.restore();
  }
  function teaBench(id,{d,y},done=false,pose){
    const jar=id==='leaves',x=jar?-72:70,t=age(),end=done?ease(clamp((t-465)/200)):0;
    const u=pressed?.id===id?teaSlide(pressed,d):0;
    const p=teaStart+(1-teaStart)*ease(clamp(t/240));
    const leaf=jar?u:done?1:p,k=jar?0:done?p:u;
    const cy=end?y+(pose.y-y)*end:y,size=end?d+(pose.d-d)*end:d;
    workUnit(195,cy,size,()=>{
      if(!done)glow(x,-6,59+4*waver(320));
      if(!done||p<1)goods(0,-72,-6,done?96*(1-p):96);
      teaSet(k,leaf<1?-1:Math.max(k-.67,done?clamp((t-135)/330):0),end);
      if(leaf<1){
        const a=-57+47*leaf,b=18-38*Math.sin(leaf*Math.PI);
        marketLeaf(a,b,.85,.51);marketLeaf(a,b,-.32,.5);
      }
    });
    if(done)return;
    target(id,195+x*d/120-61,y-65,122,122);
    workFoot(jar?'放茶叶':'冲热水','把'+(jar?'茶罐':'水壶')+'拖向杯口');
  }
  const teaSlide=(p,d)=>clamp((p.from[0]-p.x)*(p.id==='pour'?1:-1)*2/d);
  function workScene(){
    const w=game.craft(s),ready=s.stage==='customer',layout=workLayout();
    const {y,d,lip,top}=layout;
    const inBakery=s.continuous&&w.site==='bun';
    if(inBakery)bunWork(w,layout,ready);
    else workStall(w,layout,ready);
    const prep=w.site==='bun'&&w.picked.length;
    if(ready){
      const t=age(),fly=parcel?.fly??finishTime(w)+350;
      const pose=displayFit(w,layout),{x,y:b,d:size,foot}=pose;
      const p=quiet?0:ease(clamp((t-fly)/465));
      const end=finishTime(w),egg=w.art==='egg',tea=w.art==='tea';
      if(p<.12)sign(195,lip,183,35,w.name+(t<end-350?' · 收尾中':' · 已做好'),16);
      if(tea&&t<end)teaBench('pour',layout,true,pose);
      else if(prep&&t<(egg?730:445))breakfastBench(w.items[1].id,y,true);
      else if(prep||tea||!lastStroke(w,y,d,pose)){
        ctx.save();ctx.globalAlpha*=1-p;
        shadow(x,foot,size*.78);
        for(let i=0;i<4;i++)star(x+size*.49*(i%2?1:-1),b+size*(i*.16-.24),6+waver(310+i*80)*3);
        ctx.restore();
        if(p&&inBakery)bunDelivery(w,pose,p);
        else if(p)passWork(w,pose,lip,p);
        else serveWork(w,x,b,size,egg||tea?1:ease(clamp(1+(t-end)/360)));
      }
      rounded(0,top,W,83,21,grad(top,78,paper,'#f5dfb5'),'#b8753d',1.3);
      text('正在交给'+(inBakery?(s.milestones.breakfast?'客人':'周师傅'):guestName(w)),195,H-38,19,green);
      return;
    }
    if(!prep)shadow(195,y+d*.373,d*.88);
    const {id,name}=w.choices[0],motion=workMotion[id]||'down';
    const count=w.picked.length;
    sign(195,lip,177,35,w.name+'    '+(count+1)+' / '+w.items.length,16);
    if(prep)return breakfastBench(id,y,false);
    if(w.art==='tea')return teaBench(id,layout);
    const held=pressed?.id===id;
    glow(195,y,d*.62,held?'#fff6abbd':'#fff6a52a');
    if(!lastStroke(w,y,d))workUnit(195,y+(held?3:0),d*(held&&!pressed.drag ? .97:1),()=>workAction(w,id,d));
    target(id,47,lip+20,296,top-lip-23);
    workFoot(name,{across:'左右划动',up:'向上挑起',down:'向下划动',spin:'绕着中心转半圈'}[motion]);
  }
  function workHint(){
    const {lip,y,d}=workLayout();
    const w=game.craft(s),id=w.choices[0].id;
    if(w.art==='tea')return {id,kind:'drop',from:[195+(id==='pour'?70:-72)*d/120,y-6],to:[195,y+21]};
    if(w.site==='bun'&&w.picked.length)return {id,kind:'drop',from:[prepX,y-24],to:[panX,y+8]};
    const kind=workMotion[id]||'down',r=kind==='spin'?42:52;
    const dx=kind==='across'||kind==='spin'?r:0,dy=dx?0:kind==='up'?-31:31;
    return {id,kind,from:[195-dx,y-dy],to:[195+dx,y+dy]};
  }
  function workMove(p,xy,moved){
    if(modal||s.stage!=='making'||p.id==='back'||p.id==='book'||p.id==='music')return false;
    if(workMotion[p.id]==='spin'){
      const {y}=workLayout(),a=p.x-195,b=p.y-y,c=xy[0]-195,d=xy[1]-y;
      if(Math.min(Math.hypot(a,b),Math.hypot(c,d))>10){
        const angle=Math.atan2(a*d-b*c,a*c+b*d);
        if(Math.abs(angle)<2.45)p.turn=(p.turn||0)+angle;
      }
    }
    p.x=xy[0];p.y=xy[1];p.drag=moved;paintMove();
    return true;
  }
  function motionMiss(){
    invalid={id:'finished',at:now()};guideStarted=now()-(s.day===1?3000:1650);
    nextFrame();return true;
  }
  function workUp(p,xy){
    if(modal||s.stage!=='making'||p.id!==workHint().id)return false;
    if(!p.drag)return motionMiss();
    const dx=xy[0]-p.from[0],dy=xy[1]-p.from[1],{kind}=workHint(),{d,y}=workLayout();
    if(kind==='drop'){
      if(p.id==='leaves'||p.id==='pour'){
        const slide=teaSlide(p,d);
        if(slide<.52||Math.abs(xy[0]-195)>70||Math.abs(xy[1]-y)>82)return motionMiss();
        teaStart=slide;
      }else{
        if(Math.abs(xy[0]-panX)>85||Math.abs(xy[1]-y-8)>90)return motionMiss();
        breakfastDrop=xy;
      }
    }else if(!(kind==='across'?Math.abs(dx)>27:kind==='up'?dy<-24:
      kind==='down'?dy>24:Math.abs(p.turn||0)>1.45))return motionMiss();
    invalid=null;act(p.id);return true;
  }
