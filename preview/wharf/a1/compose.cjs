'use strict';
// Use one kitchen implementation for the browser and the mini-game.
// Only the explicit --a1 QA builds use historical fixtures and an entry shortcut.
module.exports = function integrate(play,script,{isolated=false,quick=false,native=false}={}) {
  if(quick&&!isolated||native&&isolated)throw Error('Invalid breakfast build target');
  const inject=(anchor,next)=>{
    if(play.split(anchor).length!==2)throw Error('A1 integration mismatch: '+anchor);
    play=play.replace(anchor,()=>next);
  };
  function block(start,end,replacement){
    const i=play.indexOf(start),j=play.indexOf(end,i+start.length);
    if(i<0||j<0)throw Error('Missing slot guard '+start);
    inject(play.slice(i,j),replacement);
  }
  inject('  function save(){',[
    script('a1/kitchen').replace(/^if\(typeof module.*$/gm,''),
    script('a1/bridge'),
    script('a1/scene'),
    native?script('tt/breakfast-load'):'',
    '  function save(){'
  ].join('\n'));
  if(isolated){
    inject("const continuousSlot='hejie-continuous-v100';",`const continuousSlot='hejie-continuous-v100';
  const scope='${quick?'a1-quick/':'a1-full/'}';
  const localStorage={getItem:id=>window.localStorage.getItem(scope+id),
    setItem:(id,v)=>window.localStorage.setItem(scope+id,v)};`);
  }else{
    // This release starts a new event log, even with corrupt old data present.
    // Never load, back up, write to or remove a previous slot in a production build.
    block('  // Development switch.', '  const W=390', "  const key='hejie-continuous-a1';\n");
    inject('let s=game.fresh(makeSeed())','let s=game.freshD(makeSeed())');
    inject('key===continuousSlot?game.freshD(makeSeed()):game.fresh(makeSeed())','game.freshD(makeSeed())');
    block('    if(D_MODE){try{backupCampaign();}', '  }catch(_){modal=\'broken\';',`    const active=localStorage.getItem(key);
    if(active!==null){
      const data=JSON.parse(active);
      s=game.replayD(data);events=data.events;times=data.times;muted=data.muted;
    }
`);
  }
  if(quick)inject('  function bootKitchen(){','  function bootKitchen(){\n    const directKitchen=true;');
  else block('    if(directKitchen&&','if(kitchenInside&&','    ');
  if(native){
    inject('  function kitchenDraw(){','  function kitchenDraw(){\n    if(!breakfastReady())return;');
    inject('  function chefPortrait(x,y,d){','  function chefPortrait(x,y,d){\n    if(!sprites.afu)return;');
    inject('  function kitchenAct(id){',"  function kitchenAct(id){\n    if(id==='retryBreakfast'){requestBreakfast();nextFrame();return true;}");
  }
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
  inject('if(diskError||locked&&!modal)sign(',`if(locked&&!modal&&s.stage==='map'&&!service)
      sign(195,201,188,31,'只读试玩 · 保留原记录',14,'#973719');
    else if((diskError&&!(failedWrite&&bunAtDesk()&&!modal))||locked&&!modal&&!(bunAtDesk()&&Hearth.active(s)))sign(`);
  return play;
};
