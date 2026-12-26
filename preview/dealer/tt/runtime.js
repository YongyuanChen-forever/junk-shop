// Native Douyin mini game host. The first canvas is reserved for the display.
// A separate drawing surface keeps the lens, stamps and touch geometry in game units.
const host = (() => {
  const screen = tt.createCanvas(), out = screen.getContext('2d');
  const buffer = () => tt.createCanvas();
  const view = {x:0,y:0,w:390,h:844};
  const warning = {textContent:''};
  let dpr=1, hidden=false, active=null, music=null, touch=null;
  const listeners = Object.create(null);
  function fit(canvas){
    const info=tt.getSystemInfoSync(), safe=info.safeArea||{};
    const w=info.windowWidth||info.screenWidth, h=info.windowHeight||info.screenHeight;
    let menu;
    try { menu=tt.getMenuButtonBoundingClientRect && tt.getMenuButtonBoundingClientRect(); } catch (_) {}
    const top=Math.ceil(Math.max(safe.top||0,(menu&&menu.bottom)||((info.statusBarHeight||0)+40))+3);
    const bottom=Math.min(safe.bottom||h,h);
    const usable=Math.max(240,bottom-top);
    const width=Math.min(w,usable*390/675);
    const height=Math.min(886,usable*390/width);
    const contentHeight=height*width/390;
    Object.assign(view,{x:(w-width)/2,y:top+(usable-contentHeight)/2,w:width,h:contentHeight});
    dpr=Math.min(2.5,info.pixelRatio||1);
    screen.width=Math.round(w*dpr); screen.height=Math.round(h*dpr);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(contentHeight*dpr);
    return height;
  }
  function present(canvas){
    if(hidden)return;
    out.fillStyle='#153e36';out.fillRect(0,0,screen.width,screen.height);
    out.drawImage(canvas,Math.round(view.x*dpr),Math.round(view.y*dpr),canvas.width,canvas.height);
    if(warning.textContent){
      out.save();out.scale(dpr,dpr);
      out.fillStyle='#ffebc6';out.fillRect(view.x,view.y+56,view.w,34);
      out.fillStyle='#72251a';out.font='bold 14px sans-serif';out.textAlign='center';
      out.fillText(warning.textContent,view.x+view.w/2,view.y+78,view.w-10);
      out.restore();
    }
  }
  function frame(fn){
    if(typeof requestAnimationFrame==='function')return requestAnimationFrame(fn);
    return setTimeout(fn,16);
  }
  function stop(id){
    if(id==null)return;
    if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(id);else clearTimeout(id);
  }
  function image(id,cb,attempt=0){
    const m=ART[id], source=tt.createImage();
    source.onload=()=>cb({source,width:m.sourceWidth,height:m.sourceHeight,
      scaleX:m.width/m.sourceWidth,scaleY:m.height/m.sourceHeight});
    source.onerror=()=>{
      if(attempt<1){setTimeout(()=>image(id,cb,attempt+1),250);return;}
      console.error('图片未载入',id,m.file);warning.textContent='图片未载入，请重新进入';cb(null);
    };
    source.src=m.file;
  }
  function on(name,fn){listeners[name]=fn;}
  function dispatch(name,event){
    if(hidden)return;
    const list=event.changedTouches&&event.changedTouches.length?event.changedTouches:event.touches||[];
    if(name==='pointerdown'){
      if(active!==null||!list.length)return;
      active=list[0].identifier==null?0:list[0].identifier;
    }
    if(active===null)return;
    const t=Array.from(list).find(q=>(q.identifier==null?0:q.identifier)===active);
    if(!t&&name!=='pointercancel'&&list.length)return;
    if(t)touch={clientX:t.clientX??t.pageX??t.screenX,clientY:t.clientY??t.pageY??t.screenY,
      isPrimary:true,button:0,pointerId:active};
    if(name==='pointerup'||name==='pointercancel')active=null;
    if(touch&&listeners[name])listeners[name](touch);
  }
  function bind(hide,show){
    tt.onTouchStart(e=>dispatch('pointerdown',e));
    tt.onTouchMove(e=>dispatch('pointermove',e));
    tt.onTouchEnd(e=>dispatch('pointerup',e));
    if(tt.onTouchCancel)tt.onTouchCancel(e=>dispatch('pointercancel',e||{}));
    if(tt.onHide)tt.onHide(()=>{
      active=null;hidden=true;hide();
      if(music){try{music.stop();}catch(_){}}
    });
    if(tt.onShow)tt.onShow(()=>{active=null;hidden=false;show();});
    if(tt.onWindowResize)tt.onWindowResize(()=>{active=null;show();});
  }
  function play(notes,enabled){
    if(!tt.createInnerAudioContext||hidden)return;
    try{
      if(music)music.stop();
      if(!enabled)return;
      if(!music){music=tt.createInnerAudioContext();music.volume=.42;}
      const name=MELODIES[notes.join('-')]||MELODIES['440-659'];
      music.src='sfx/'+name+'.wav';music.play();
    }catch(_){}
  }
  function load(key){
    const data=tt.getStorageSync(key);
    if(data==null||data==='')return null;
    if(typeof data!=='string')throw Error('Unexpected progress format');
    return data;
  }
  function save(key,value){tt.setStorageSync(key,value);}
  return {screen,view,buffer,fit,warning,present,frame,stop,image,on,bind,play,load,save,
    get hidden(){return hidden;}};
})();

// Coordinates in the art manifest refer to the original illustrations.
function paintAsset(c,asset,...a){
  if(!asset)return;
  if(asset.source){
    if(a.length===8){
      a[0]*=asset.scaleX;a[1]*=asset.scaleY;a[2]*=asset.scaleX;a[3]*=asset.scaleY;
    }else if(a.length===2)a.push(asset.width,asset.height);
    c.drawImage(asset.source,...a);
  }else c.drawImage(asset,...a);
}
function ovalPath(c,x,y,rx,ry,rot,start,end,reverse=false){
  c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(Math.max(.00001,rx),Math.max(.00001,ry));
  c.arc(0,0,1,start,end,reverse);c.restore();
}
// Store paths as drawing commands. Mini game environments need no SVG or Path2D support.
class ShopPath {
  constructor(){this.ops=[];}
  moveTo(...a){this.ops.push(['moveTo',...a]);}
  lineTo(...a){this.ops.push(['lineTo',...a]);}
  arc(...a){this.ops.push(['arc',...a]);}
  ellipse(...a){this.ops.push(['ellipse',...a]);}
  closePath(){this.ops.push(['closePath']);}
  draw(c,method){
    c.beginPath();
    for(const [name,...args] of this.ops){
      if(name==='ellipse')ovalPath(c,...args);else c[name](...args);
    }
    c[method]();
  }
}
