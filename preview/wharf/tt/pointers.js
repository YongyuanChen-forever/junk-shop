  // Forward every changed finger on the map. Only the primary can act on a trade.
  function dispatch(name,event){
    if(hidden)return;
    const send=listeners[name];
    if(!send)return;
    if(name==='pointercancel'){
      active=null;touch=null;send({});return;
    }
    const list=event.changedTouches&&event.changedTouches.length?event.changedTouches:event.touches||[];
    if(name==='pointerup'&&!list.length){
      active=null;touch=null;
      if(listeners.pointercancel)listeners.pointercancel({});
      return;
    }
    for(let index=0;index<list.length;index++){
      const finger=list[index],id=finger.identifier??index;
      const x=finger.clientX??finger.pageX??finger.screenX,y=finger.clientY??finger.pageY??finger.screenY;
      if(!Number.isFinite(x)||!Number.isFinite(y))continue;
      if(name==='pointerdown'&&active===null)active=id;
      touch={pointerId:id,isPrimary:id===active,clientX:x,clientY:y,button:0};
      send(touch);
      if(name==='pointerup'&&id===active)active=null;
    }
  }
