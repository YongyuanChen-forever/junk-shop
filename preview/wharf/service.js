  // A receipt lives only in the current view. The delivery itself is a single saved event.
  let service=null,saving=null;
  // A replay only builds state. Arm the final pending order once the view is live.
  // The immutable state identifies this particular order, even for repeat recipes.
  let parcel;
  function finishTime(w){
    return w.art==='egg'?730:w.art==='tea'?665:w.site==='bun'?805:610;
  }
  function parcelAge(){
    return parcel.spent+(parcel.timer==null?0:Math.max(0,now()-parcel.start));
  }
  function syncParcel(){
    if(parcel&&parcel.order!==s){
      clearTimeout(parcel.timer);parcel=null;
    }
    if(!ready||s.stage!=='customer')return;
    if(!parcel){
      const w=game.craft(s);
      if(!w||w.picked.length!==w.items.length||!w.items.every((v,i)=>v.id===w.picked[i]))return;
      const end=finishTime(w);
      parcel={order:s,fly:end+350,spent:fx?0:end};
    }
    const q=parcel;
    if(modal||document.hidden){
      q.spent=parcelAge();
      clearTimeout(q.timer);q.timer=null;
    }else if(q.timer==null){
      q.start=now();
      const timer=q.timer=setTimeout(()=>{
        if(parcel!==q||q.timer!==timer||q.order!==s||s.stage!=='customer')return;
        if(document.hidden||modal){syncParcel();return;}
        parcel=null;pressed=null;releaseTouches();
        act('deliver');
      },quiet?280:Math.max(0,q.fly+465-q.spent));
    }
  }
  function nextGuest(a){
    const id=a.id,j=a.jobs,lastJob=s.business.last[id];
    const o=s.guild.orders[0],order=o?.site===id&&j.find(k=>k.id===o.job);
    const kit=s.guild.gear?.[id],hot=kit?.levels[0]&&kit.featured!==lastJob&&j.find(k=>k.id===kit.featured);
    const job=order||hot||j.find(k=>!k.learned)||j[(j.findIndex(k=>k.id===lastJob)+1)%j.length];
    return {job,priority:order||hot};
  }
  function savingsPlan(){
    if(s.continuous||!saving||saving.day!==s.day)return null;
    const staff=saving.site==='bun';
    if(staff?s.business.staff.bun:s.business.levels.tea)return null;
    return {...saving,gap:Math.max(0,saving.need-s.cash)};
  }
  function counterPlan(){
    const p=savingsPlan(),a=game.business(s,'bun');
    if(s.continuous&&service&&!service.story){
      const t=game.business(s,'tea');
      if(!a.owned&&a.canBuy)return {site:'bun',aim:a.action,label:'开早餐店',gap:0};
      if(a.canHire)return {site:'bun',aim:a.hire,label:'请店员',gap:0};
      if(t.canBuy)return {site:'tea',aim:t.action,label:'开茶馆',gap:0};
      return null;
    }
    if(p||!service||appointment()||game.gift(s).canHang)return p;
    if(a.canHire)return {site:'bun',aim:a.hire,label:'请店员',gap:0};
    const t=game.business(s,'tea');
    return s.day>=2&&t.canBuy?{site:'tea',aim:t.action,label:'开茶馆',gap:0}:null;
  }
  function walkInOrder(base){
    let x,y;
    const low=['staff','store','dock'].includes(focus);
    for(const lift of low?[40,65,96,126]:[102,76,128,43]){
      y=base-lift;
      x=[162,211,112].find(a=>!hits.some(b=>
        b.id==='task'&&a+98>b.x-3&&a-98<b.x+b.w+3&&y+29>b.y-4&&y-29<b.y+b.h+4||
        a>b.x&&a<b.x+b.w&&y>b.y&&y<b.y+b.h||
        Math.abs(b.x+b.w/2-a)<98&&Math.abs(b.y+b.h/2-y)<29));
      if(x)break;
    }
    if(!x)return;
    const j=nextGuest(game.business(s,'bun')).job;
    shade(4,2,()=>rounded(x-97,y-24,194,48,20,green,'#ffebae',1.6));
    workArt(j.id,x-70,y,49);
    text('早餐店 · 接单',x+14,y-10,15,paper,137);
    text(j.name+'  +'+j.earn,x+14,y+11,16,gold,138);
    text('›',x+82,y,22,paper);
    // The visible order sits above the world, including the edges of shop roofs.
    hits.unshift({id:'sideOrder',x:x-98,y:y-29,w:196,h:58});
  }
  function serviceAction(id){
    if(id==='sideOrder'&&s.stage==='map'){
      const j=nextGuest(game.business(s,'bun')).job;
      manual=false;frameSite('bun',true);act('bun');
      if(s.stage==='crafts')act(j.id);
      return true;
    }
    if(id==='serveBill'){
      const p=counterPlan();
      if(!p||p.gap)return true;
      service=null;manual=false;frameSite(p.site,true);
      act(p.site);
      if(s.stage==='crafts')act(p.aim);
      return true;
    }
    if(!service||['music','book','resume','roadBook','earnings','reset'].includes(id))return false;
    const w=service.w;
    service=null;
    if(id==='serveBack'){
      guideStarted=now();nextFrame();return true;
    }
    if(id==='saleBun'){
      manual=false;frameSite('bun',true);act('offerShop');return true;
    }
    if(id==='serveOrder'){
      const j=nextGuest(game.business(s,w.site)).job;
      act(w.site);
      if(s.stage==='crafts')act(j.id);
      return true;
    }
    if(id==='serveGift'){
      act('hangGift');return true;
    }
    return false;
  }
  function receiptScene(){
    if(bunAtDesk())return bunRoom();
    if(service.story)return storyReceipt(service.story);
    const {w}=service,layout=workLayout(),{lip}=layout,t=age();
    const a=game.business(s,w.site),next=nextGuest(a).job,plan=counterPlan();
    const q=appointment(),can=game.canNext(s);
    workStall(w,layout,true,true);
    passWork(w,displayFit(w,layout),lip,1);
    if(t<1380){
      for(let i=0;i<6;i++){
        const k=clamp((t-i*70)/700);
        if(k>0&&k<1)token(287-68*k+Math.sin(k*Math.PI)*(i*9-20),lip-58-(lip-87)*ease(k),11);
      }
    }
    if(t<430)return;
    const lead=staffPlan(a,game.guild(s,Date.now()));
    if(lead){
      if(t<650)return;
      townDesk({q,can,auto:game.canDelegate(s),staff:true});
      staffReceipt(a,lead,lip,game.gift(s));
      return;
    }
    const r=fx.row,base=groundEnd(),v=lip+(base-lip)*.52;
    const msg=s.continuous&&r.shipBonus?'船单已交付':plan?plan.gap?plan.label+'还差 '+plan.gap:'钱够了 · '+plan.label:
      fx.openRate?'每分 '+fx.openRate.was+' → '+fx.openRate.rate:'已入账';
    if(s.continuous&&r.shipBonus){
      sign(195,lip,266,38,'船单结清 · 钱包 '+(s.cash-r.got)+' → '+s.cash,17);
    }else sign(195,lip,295,34,w.name+'  +'+r.got+'  ·  '+msg,16);
    const reveal=ease(clamp((t-430)/350));
    ctx.save();ctx.globalAlpha=reveal;
    const h=Math.min(98,base-lip-29);
    const gift=game.gift(s);
    for(let i=0;i<2;i++){
      const xx=104+i*182,yy=v+11*(1-reveal),offer=i===0;
      const bill=plan&&!plan.gap;
      const key=offer?'serveOrder':bill?'serveBill':gift.canHang?'serveGift':q?'task':can?'next':'serveBack';
      if(pressed?.id===key)glow(xx,yy,86);
      shade(4,2,()=>rounded(xx-86,yy-h/2,172,h,16,offer?'#fff2d4':'#15493f','#ffd28b',1.5));
      if(offer)workArt(next.id,xx-53,yy,60);
      else if(bill)roadIcon(plan.site==='bun'?'staff':'tea',xx-53,yy,54);
      else if(gift.canHang)giftIcon(gift.source,xx-53,yy,52);
      else if(q)roadIcon('story',xx-53,yy,54);
      else hourIcon(0,xx-53,yy);
      const title=offer?'下一单':bill?'看合约':gift.canHang?'挂'+gift.name:q?'帮街坊':can?'去明天':'回小镇';
      const hint=offer?next.name+' +'+next.earn:bill?plan.label:gift.canHang?giftText(gift.source):q?q.action:s.continuous?'看店铺':can?wishNames[s.day+1]||'第 '+(s.day+1)+' 天':'逛一逛';
      text(title,xx+25,yy-12,17,offer?green:paper,105);
      text(hint,xx+25,yy+13,15,offer?rust:gold,107);
      if(t>=650)target(key,xx-86,v-h*.5,172,h);
    }
    ctx.restore();
    const args={q,can,auto:game.canDelegate(s),occupied:!!q,id:'again',label:'换个活'};
    if(s.milestones.breakfast)townDesk(args);
    else{
      panelFloor(base+12);
      roadBar(base+13,222);
      button('again',239,base+21,139,54,'换个活','gold',-1,17);
      button('atlas',30,H-65,330,54,'逛全镇','jade');
    }
  }
