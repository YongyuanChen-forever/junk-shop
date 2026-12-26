  // Keep continuous gesture feedback local. Only a committed hit enters the event log.
  let dialX=71;
  function resetBridgeView(){dialX=71;}
  const tunerIds=['dial','signal','dialEnd','knob'];
  function bridgeMove(p,xy,moved){
    if(!moved||modal||s.day<8)return false;
    const active=tunerIds.includes(p.id)||['roll','lift','pull','pullCord','cloth','helper2','gear','base0','base1'].includes(p.id)
      ||/^stock[0-3]$/.test(p.id);
    if(!active)return false;
    p.drag=true;p.x=xy[0];p.y=xy[1];
    if(tunerIds.includes(p.id))dialX=clamp(p.x,55,335);
    nextFrame();return true;
  }
  function bridgeUp(p,xy,to){
    if(modal||s.day<8)return false;
    const dy=xy[1]-p.from[1],dx=xy[0]-p.from[0];
    if(tunerIds.includes(p.id)){
      dialX=p.id==='knob'&&!p.drag?Math.min(255,dialX+46):clamp(xy[0],55,335);
      if(Math.abs(dialX-255)<=28&&(p.id==='knob'||Math.abs(xy[1]-(H-66))<=65))act('signal');
      else{music.cue('tap');nextFrame();}
      return true;
    }
    if(p.id==='roll'||p.id==='lift'){
      if(dy<-38||(p.id==='lift'&&to==='lift'&&!p.drag))act('lift');
      else nextFrame();
    }else if(p.id==='pullCord'||p.id==='pull'){
      if(dy>20||p.id===to)act('pull');else nextFrame();
    }else if(p.id==='cloth'){
      if(Math.abs(dx)>20||to==='cloth')act('wipe');else nextFrame();
    }else if(p.id==='helper2'){
      if(to==='shift1'||to==='shift2')act(to);else nextFrame();
    }else if(p.id==='gear'){
      if(to==='windSale'||to==='windWindow')act(to);else nextFrame();
    }else if(/^stock[0-3]$/.test(p.id)&&p.drag){
      if(to===p.id||to==='display')act(p.id);else nextFrame();
    }else if(/^base[01]$/.test(p.id)&&p.drag&&Math.abs(dy)>15)act(p.id);
    else return false;
    return true;
  }
