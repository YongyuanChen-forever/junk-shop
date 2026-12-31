'use strict';
// Opt-in composition only. The regular web and tt builders retain the A scene,
// its touch contracts and save protocol. Fail closed when the integration moves.
module.exports = function integrate(play,script,quick) {
  const inject=(anchor,next)=>{
    if(play.split(anchor).length!==2)throw Error('A1 integration mismatch: '+anchor);
    play=play.replace(anchor,()=>next);
  };
  inject('  function save(){',`  const directKitchen=${quick};
${script('a1/kitchen')}
${script('a1/bridge')}
${script('a1/scene')}
  function save(){`);
  inject("const continuousSlot='hejie-continuous-v100';",`const continuousSlot='hejie-continuous-v100';
  const scope='${quick?'a1-quick/':'a1-full/'}';
  const localStorage={getItem:id=>window.localStorage.getItem(scope+id),
    setItem:(id,v)=>window.localStorage.setItem(scope+id,v)};`);
  inject('seed:s.seed,events,times,legacyCount,muted}', 'seed:s.seed,events,times,legacyCount,muted,...kitchenData()}');
  inject('s=game.replayD(data);events=data.events;', 'const restored=game.replayD(data);restoreKitchen(data,restored);s=restored;events=data.events;');
  inject('  resetMap();\n  mixScene();','  resetMap();\n  bootKitchen();\n  mixScene();');
  inject('  function bunRoom(){','  function bunRoom(){\n    if(Hearth.active(s))return kitchenDraw();');
  inject("if(d&&shop.id==='bun')bunClerkPortrait(270,y+116,81);","if(d&&shop.id==='bun')chefPortrait(270,y+116,81);");
  inject('  function dTouchKey(id){','  function dTouchKey(id){\n    if(kitchenControl(id))return kitchenIntent(id);');
  inject('  function applyAction(id){','  function applyAction(id){\n    if(kitchenAct(id))return;');
  inject('  function render(){','  function render(){\n    if(ready&&!document.hidden)kitchenTick();');
  inject('  const {seed,...visible}=s;', '  const {seed,...visible}=s;\n    if(Hearth.active(s))visible.kitchen={...kitchen,quotes:kitchenOffers().map(x=>x.earn)};');
  inject("    else if(id==='restart'){","    else if(id==='restart'){\n      clearKitchen();");
  inject('    finally{syncParcel();}', '    finally{syncParcel();kitchenLocation();}');
  inject("    if(document.hidden){syncParcel();","    if(document.hidden){keepKitchen();syncParcel();");
  inject('  function nextGuest(a){','  function nextGuest(a){\n    if(a.id==="bun"&&Hearth.active(s))return kitchenGuest();');
  inject('if(diskError||locked&&!modal)sign(', 'if((diskError&&!(failedWrite&&bunAtDesk()&&!modal))||locked&&!modal)sign(');
  return play;
};
