  // The opening and the street do not wait for breakfast art. Only publish
  // the three sprites together. A late callback cannot finish a newer attempt.
  const breakfastFiles=Object.keys(ART).filter(id=>ART[id].file.startsWith('breakfast/'));
  let breakfastPhase='idle',breakfastAttempt=0;
  function requestBreakfast(){
    if(breakfastPhase==='loading'||breakfastPhase==='ready')return;
    breakfastPhase='loading';
    const attempt=++breakfastAttempt;
    const current=()=>attempt===breakfastAttempt&&breakfastPhase==='loading';
    function finish(ok){
      if(!current())return;
      clearTimeout(timer);
      breakfastPhase=ok?'ready':'failed';
      if(!host.hidden&&ready&&bunAtDesk())host.frame(nextFrame);
    }
    const timer=setTimeout(()=>finish(false),18000);
    const decoded={};
    function loadArt(){
      if(!current())return;
      for(const id of breakfastFiles){
        host.image(id,asset=>{
          if(!current())return;
          if(!asset){finish(false);return;}
          decoded[id]=asset;
          if(Object.keys(decoded).length===breakfastFiles.length){
            Object.assign(sprites,decoded);
            finish(true);
          }
        });
      }
    }
    try{
      if(typeof tt.loadSubpackage==='function'){
        tt.loadSubpackage({name:'breakfast',success:loadArt,fail:()=>finish(false)});
      }else loadArt(); // Hosts with a complete single-package build.
    }catch(_){finish(false);}
  }
  function breakfastReady(){
    if(breakfastPhase==='ready')return true;
    if(breakfastPhase==='idle')requestBreakfast();
    ctx.drawImage(sprites.lane,0,0,W,H);
    rounded(0,0,W,H,0,'#2b1a0f77');
    const retry=breakfastPhase==='failed';
    sign(W/2,H*.46,243,48,retry?'早餐铺暂未载入':'正在准备早餐铺…',18);
    if(retry)button('retryBreakfast',109,H*.53,172,60,'重新载入','gold');
    button(service?'serveBack':'back',10,7,95,59,'回街','beige',-1,16);
    return false;
  }
