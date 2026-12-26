  // A consignor accepts the watch unopened, or pays the inspected price after repair.
  function watchAction(id){
    if(s.continuous===true&&id==='dWatchPay'&&modal==='watchView'&&game.watchDeal(s).settled){
      if(game.guild(s,Date.now()).amount){modal='';act('collect');}
      return true;
    }
    if(id==='watchView'&&(!modal||modal==='stall')&&s.milestones.breakfast&&(s.continuous===true||s.day<=7)&&s.stage==='map'){
      modal='watchView';music.cue('tap');
    }else if(modal==='watchView'&&['watchInspect','watchOpen','watchKeep'].includes(id)){
      if(!chamberStep(id))return true;
      music.cue(id==='watchInspect'?'fix':last().profit>0?'sell':'wrong');
    }else return false;
    guard=now()+320;nextFrame();return true;
  }
  function watchFace(cx,cy,v){
    const open=v.result?.id==='watchOpen',bad=v.result?.profit<0;
    const winding=v.available&&pressed?.id==='watchInspect';
    const jolt=v.hint==='走时断续',turn=quiet?0:stamp/1000;
    trans(cx,cy,0,()=>{
      const brass=grad(-93,186,'#ffe59b','#995627');
      shadow(0,84,195);
      rounded(78,-8,27,16,4,brass,ink,2);
      if(v.available&&!v.inspected)glow(110,0,winding?56:35,'#ffda66');
      rounded(96,-20,23,40,7,brass,'#6a3213',2);
      const spin=winding&&!quiet?(pressed.y-pressed.from[1])%5:0;
      for(let i=-11;i<=11;i+=5)line([[99,i+spin],[116,i+spin]],'#82451f',1.8);
      circle(0,0,92,brass,'#6b3116',3);
      circle(0,0,87,null,'#fff1ac',2);
      circle(0,0,81,open?'#351e1a':grad(-81,162,'#fff5d4','#dcaf68'),'#84411c',4);
      if(open){
        for(const [x,y,r,a] of [[-28,-19,35,-1],[32,-30,21,1],[23,26,33,1],[-30,43,15,-1]]){
          trans(x,y,bad?0:a*turn*.26,()=>{
            const rim=bad?'#b49172':'#ffc664';
            for(let i=0;i<12;i++){
              if(bad&&i<3)continue;
              trans(0,0,i*tau/12,()=>rounded(-r*.13,-r,r*.26,r*.32,1,rim));
            }
            circle(0,0,r*.74,null,rim,r*.2);
            for(let i=0;i<3;i++)trans(0,0,i*tau/6,()=>line([[-r*.7,0],[r*.7,0]],rim,r*.14));
            circle(0,0,r*.2,green,gold,2);
          });
        }
        if(bad)line([[-53,-66],[-22,-34],[-30,-12],[-3,18],[-7,40],[18,68]],'#251717',6);
      }
      const opening=open&&fx?.id==='watchOpen'&&fx.row===v.result?ease(clamp(age()/710)):open?1:0;
      if(opening<1){
        ctx.save();
        if(open){
          ctx.globalAlpha=1-opening;
          ctx.translate(-83*opening,-32*opening);
          ctx.rotate(-opening*.65);
          ctx.scale(1-opening*.72,1);
          circle(0,0,81,'#ffe1a3','#7b441e',4);
        }
        circle(0,0,71,null,'#75350f',1.3);
        for(let i=0;i<60;i+=v.hint==null?5:1)trans(0,0,i*tau/60,()=>line([[0,-70],[0,i%5?-65:-58]],ink,i%5?1.4:4));
        if(v.hint!=null)for(let i=1;i<=12;i++)text(String(i),Math.sin(i*tau/12)*49,-Math.cos(i*tau/12)*49,15,ink);
        trans(0,0,1,()=>line([[0,6],[0,-39]],green,7));
        trans(0,0,-.84,()=>line([[0,6],[0,-56]],ink,4));
        const tick=jolt?Math.floor(turn)+Math.min(1,turn%1*5):turn;
        trans(0,0,v.inspected?tick*.86:2.71,()=>line([[0,14],[0,-65]],rust,2));
        circle(0,0,6,brass,ink,2);
        ctx.restore();
      }
    });
  }
  function watchView(){
    const v=game.watchDeal(s),r=v.result,ready=s.cash>=v.paid+20;
    const y=(H-573)/2,cy=y+234;
    parchment(y,573);
    sign(195,y+22,204,44,'旧铺 · 老表寄卖',20,'#80351e');
    text('返回',330,y+30,16,green,56);
    target('resume',298,y+3,64,54);
    rounded(35,y+62,320,325,18,grad(y+62,325,'#22584a','#0a2c29'),'#ac692e',2);
    rounded(40,y+67,310,315,15,null,'#f0cd866e',1.3);
    token(63,y+91,11);text(s.cash,80,y+91,17,paper,76,'left');
    text(s.continuous===true?v.remaining?'再交 '+v.remaining+' 单自营换新表':'第 '+v.number+' 笔寄卖':'第'+s.day+'天 · 一天一只',325,y+91,15,gold,162,'right');
    watchFace(185,cy,v);
    const initial=!v.inspected,spot=initial?'拧表冠 · 试试走时':!r?v.hint:r.id==='watchKeep'?'原样交表':r.profit<0?'机芯缺齿':'原装好机芯';
    if(initial){
      risingArrows(316,cy+12);
      target('watchInspect',82,cy-96,255,192);
    }
    text(spot,195,y+354,21,gold,265);
    const h=y+439;
    if(initial){
      text('先试走，再决定要不要花钱检修',195,y+424,17,green,304);
      button('watchInspect',53,y+469,284,65,'免费试走','gold',-1,20);
    }else if(r){
      const keep=r.id==='watchKeep',label=keep?'稳稳成交':r.profit>0?'修好了':'没修成';
      text(label+(r.profit<0?'  ·  亏了 ':'  ·  净赚 ')+money(Math.abs(r.profit)),195,y+421,21,r.profit<0?rust:green,285);
      text(keep?'没花检修费':('卖出 '+r.got+' − 检修 '+r.paid+'   ·   原样能赚 '+v.certain),195,y+456,16,ink,293);
      const amount=s.continuous===true?game.guild(s,Date.now()).amount:0;
      if(amount){
        button('resume',43,y+483,130,57,'回小镇','beige',-1,17);
        button('dWatchPay',180,y+483,166,57,'收账 +'+amount,'gold',-1,18);
      }else button('resume',55,y+483,280,57,'回街上','gold',-1,19);
      if(fx?.row===r&&age()<940&&r.profit>0)spill(195,y+433,age());
    }else{
      const good=v.hint==='走时平稳';
      text(good?'有希望是好机芯，也可能缺齿':'机芯可能缺齿，原样卖更稳',195,y+415,16,ink,310);
      for(const k of [0,1]){
        const key=k?'watchOpen':'watchKeep',x=k?273:117,busy=k&&!ready;
        rounded(x-73,h,146,104,15,busy?'#755e49':k?rust:green,'#c59555',2);
        if(k)tool(3,x-47,h+28,36);else token(x-47,h+28,12);
        text(k?'开盖 −'+v.paid:'原样卖',x+14,h+27,18,paper,104);
        text(k?'净赚 '+(v.high-v.paid)+' 或亏 '+(v.paid-v.low):'稳赚 '+v.certain,x,h+59,17,gold,134);
        text(k?busy?'要留 20 周转':'检修后成交':'直接成交',x,h+84,14,paper,124);
        if(!busy)target(key,x-73,h,146,104);
      }
    }
  }
  function watchStamp(x,y,d){
    trans(x,y,-.23,()=>{
      ctx.scale(d/220,d/220);
      watchFace(-8,0,{});
    });
  }
  function watchNote(a,foot,base){
    const v=game.watchDeal(s);
    if(!v.available||foot+52>=base)return;
    const x=clamp(a,121,207),y=Math.min(foot+76,base-34);
    shade(4,2,()=>rounded(x-108,y-24,216,48,18,green,'#ffe9b0',1.7));
    watchStamp(x-80,y,46);
    text(v.inspected?'老表 · 继续估价':'旧铺来单 · 试老表',x+11,y,17,paper,147);
    text('›',x+93,y,19,gold);
    target('watchView',x-110,y-28,220,56);
  }
