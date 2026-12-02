'use strict';
exports.layout=function(width,wide,inset){
 inset=Math.max(20,inset||0);var specs=wide?[['messages',60],['recharge',145],['quick-start',230]]:[['wallet',68],['my',68],['friend',68],['kf',68],['messages',124],['recharge',174]];
 var gap=wide?30:12,total=specs.reduce(function(n,s){return n+s[1];},0)+gap*(specs.length-1),scale=Math.min(1,(width-inset*2)/(total+(wide?576.32:0))),x=wide?width/2-inset-total*scale:-total*scale/2;
 return {items:specs.map(function(s){var w=s[1]*scale;x+=w/2;var item={name:s[0],x:x,width:w,scale:scale};x+=w/2+gap*scale;return item;}),scale:scale};
};
// Player info and actions share one safe-area coordinate system.
exports.dockLayout=function(width,height,inset,bottom){
 inset=Math.max(24,inset||0);var plan=exports.layout(width,true,inset);
 plan.y=-height/2+28+Math.max(0,bottom||0);var room=plan.items[0].x-plan.items[0].width/2+width/2-inset-20,infoScale=Math.min(.75,Math.max(.1,room/716*.75));plan.info={y:plan.y,x:-width/2+inset+378*infoScale,width:756*infoScale,height:76,right:-width/2+inset+716*infoScale/.75,scale:infoScale};return plan;
};
exports.syncPlayerInfo=function(hall){if(!hall._dockPlayerInfo)return;var layer=hall.node&&hall.node.getChildByName('layer'),blocked=layer&&layer.children.some(function(n){return n.active!==false&&n.activeInHierarchy!==false;});var title=hall._dockPlayerInfo.getChildByName('name'),label=title&&title.getComponent(cc.Label);if(label){if(label.string!==title._kgDockShownName)title._kgDockFullName=label.string;title._kgDockShownName=exports.nameText(title._kgDockFullName);label.string=title._kgDockShownName;}hall._dockPlayerInfo.active=!blocked;var dock=hall.node.getChildByName('hall-footer');if(dock)dock.active=!blocked;};
exports.safeInsets=function(safe,visible,viewport,origin){origin=origin||{x:0,y:0};var sx=viewport.width/visible.width,sy=viewport.height/visible.height;return {inset:Math.max(24,(safe.x-origin.x)*sx,(origin.x+visible.width-safe.x-safe.width)*sx),bottom:Math.max(0,(safe.y-origin.y)*sy)};};
function fixedBounds(n,w,h){n.getComponents(cc.Widget).forEach(function(c){c.enabled=false;});if(cc.Layout)n.getComponents(cc.Layout).forEach(function(c){c.enabled=false;});n.setContentSize(w,h);}
exports.attachPlayerInfo=function(hall,footer,plan){
 var info=hall.node.getChildByName('playerInfo');if(!info)return;
 // Preserve every original avatar/frame, name/UID, gold/bank pill and binding.
 // Keep the serialized root binding intact; only reposition and scale the original group.
 // Its own root sibling renders above the dock background on native and web renderers.
 info.getComponents(cc.Widget).forEach(function(w){
  w.enabled=false;
  // Child avatar Widgets explicitly updateAlignment after asynchronous image loads.
  // Cocos recursively aligns disabled ancestor Widgets too: remove the obsolete anchors.
  ['isAlignTop','isAlignBottom','isAlignLeft','isAlignRight','isAlignHorizontalCenter','isAlignVerticalCenter'].forEach(function(key){w[key]=false;});
 });info.zIndex=51;info.setPosition(plan.info.x,plan.info.y);info.scale=plan.info.scale;
 exports.liftAvatar(info);
 var background=info.getComponent(cc.Sprite);if(background)background.enabled=false;exports.arrangeInfo(info);
 ['btnWithdrawal','btnRecharge'].forEach(function(name){var n=info.getChildByName(name);if(n)n.active=false;});
 hall._dockPlayerInfo=info;exports.syncPlayerInfo(hall);return info;
};
exports.liftAvatar=function(info){['head','avatarframe_v_6','kuang'].forEach(function(name){var n=info.getChildByName(name);if(!n||n._kgDockLifted)return;n._kgDockLifted=true;n.y+=21;});};
exports.nameText=function(value){var chars=Array.from(String(value||'')),used=0,out='';for(var i=0;i<chars.length;i++){var weight=chars[i].charCodeAt(0)<128?.56:1;if(used+weight>8.5)return out+'…';out+=chars[i];used+=weight;}return out;};
exports.arrangeInfo=function(info){
 var name=info.getChildByName('name'),id=info.getChildByName('id');
 function label(n,x,y,w,h,size){if(!n)return;n.setPosition(x,y);var l=n.getComponent(cc.Label);if(l){l.fontSize=size;l.lineHeight=size+4;l.enableWrapText=false;l.overflow=cc.Label.Overflow.CLAMP;}n.setContentSize(w,h);}
 label(name,-250,0,240,32,26);label(id,-250,28,240,18,14);
 [['goldbg',154],['bankbg',444.6666666667]].forEach(function(v){var n=info.getChildByName(v[0]);if(n){var image=n.getComponent(cc.Sprite);if(image)image.sizeMode=cc.Sprite.SizeMode.CUSTOM;n.setPosition(v[1],0);n.setContentSize(264,40);}});
 [['icongold',46],['iconbank',336.6666666667]].forEach(function(v){var n=info.getChildByName(v[0]);if(n)n.setPosition(v[1],0);});
 label(info.getChildByName('goldNum'),178,0,208,36,28);label(info.getChildByName('bankNum'),468.6666666667,0,208,36,28);
};
exports.caption=function(count){return count>99?'99+':String(Math.max(0,count||0));};
function user(hall){var uid=typeof gPlayer!=='undefined'?String(gPlayer.getInfo('uid')||''):'';var accounts=hall._messageAccounts||(hall._messageAccounts={});if(hall._messageUid!==uid){if(hall._messageUid!==undefined){accounts[hall._messageUid]={list:hall._messages||[],unread:hall._messagesUnread||0};var overlay=hall.node&&hall.node.getChildByName('hall-message-center');if(overlay)overlay.destroy();}var state=accounts[uid]||{list:[],unread:0};hall._messageUid=uid;hall._messages=state.list;hall._messagesUnread=state.unread;}return uid;}
exports.record=function(hall,value,orderNumber,details){
 var uid=user(hall);if(typeof value!=='string')return;
 var clean=value.replace(/<[^>]*>/g,'').trim();if(!clean)return;
 var key=orderNumber===undefined||orderNumber===null||orderNumber===''?null:String(orderNumber);
 var list=hall._messages||(hall._messages=[]);
 var credit=/^(?:官方充值已到账|闪充已到账|金币回收已完成)：/.test(clean);
 if(list.concat(credit?loadStoredMessages(uid):[]).some(function(m){return key?key===m.orderNumber&&m.text===clean:m.text===clean;}))return;
 list.unshift({text:clean,time:Date.now(),orderNumber:key,details:details||null});list.length=Math.min(20,list.length);
 if(credit&&uid)saveStoredMessages(uid,list.concat(loadStoredMessages(uid)));
 hall._messagesUnread=(hall._messagesUnread||0)+1;if(hall._footer)hall._footer.render();
};
exports.recordFlashRecharges=function(hall,orders,redemption){
 if(!Array.isArray(orders)||!orders.length)return;
 var uid=user(hall);if(!uid)return;
 var accounts=hall._flashNoticeSeen||(hall._flashNoticeSeen=Object.create(null));
 var seen=accounts[uid];
 var key=creditStorageKey(uid)+'_flash_seen';
 if(!seen){
  try{seen=JSON.parse(cc.sys.localStorage.getItem(key)||'[]');}catch(ignore){seen=[];}
  if(!Array.isArray(seen))seen=[];
  accounts[uid]=seen;
 }
 orders.slice().reverse().forEach(function(order){
  if(!order||!/^[a-f0-9]{32}$/.test(order.order_id)||typeof order.cny_amount!=='string'||typeof order.gold_amount!=='string')return;
  if(seen.indexOf(order.order_id)>=0)return;
  seen.push(order.order_id);
  var code=String(order.order_no||order.display_order_no||'订单号待同步');
  exports.record(hall,(redemption?'金币回收已完成：':'闪充已到账：')+order.gold_amount+' 金币 · ¥'+order.cny_amount+' · '+code,order.order_id,{order_no:code,gold_amount:order.gold_amount,cny_amount:order.cny_amount,completed_at:order.completed_at||order.updated_at,source_asset:order.source_asset,player_receiving:order.player_receiving});
 });
 if(seen.length>80)seen.splice(0,seen.length-80);
 try{cc.sys.localStorage.setItem(key,JSON.stringify(seen));}catch(ignore){}
};
exports.read=function(hall){user(hall);hall._messagesUnread=0;if(hall._footer)hall._footer.render();};
function box(parent,name,x,y,w,h,fill,border){var n=new cc.Node(name);parent.addChild(n);n.setPosition(x,y);n.setContentSize(w,h);var g=n.addComponent(cc.Graphics);g.fillColor=cc.color.apply(null,fill);g.strokeColor=cc.color.apply(null,border||[181,135,67]);g.lineWidth=1.5;g.roundRect(-w/2,-h/2,w,h,Math.min(12,w/2,h/2));g.fill();g.stroke();return n;}
function label(parent,name,value,x,y,size,color){var n=new cc.Node(name);parent.addChild(n);n.setPosition(x,y);var l=n.addComponent(cc.Label);l.string=value;l.fontSize=size;l.lineHeight=size+5;l.isBold=true;n.color=cc.color.apply(null,color||[245,217,167]);return n;}
function bubble(parent){
 var n=new cc.Node('message-bubble');parent.addChild(n);n.y=11;var g=n.addComponent(cc.Graphics);
 g.fillColor=cc.color(234,207,145);g.roundRect(-18,-11,36,27,10);g.fill();g.moveTo(-10,-8);g.lineTo(-14,-17);g.lineTo(0,-9);g.close();g.fill();
 g.fillColor=cc.color(32,44,64);[-9,0,9].forEach(function(x){g.circle(x,3,2);g.fill();});
}
var rechargeTexture=null,rechargePending=null;
function loadRecharge(){
 if(rechargeTexture)return Promise.resolve(rechargeTexture);
 if(!rechargePending)rechargePending=new Promise(function(resolve){cc.resources.load('texture/home/footer-recharge',cc.Texture2D,function(error,texture){rechargeTexture=error?null:texture;resolve(rechargeTexture);});});
 return rechargePending;
}
function chest(parent){
 var n=new cc.Node('recharge-chest');parent.addChild(n);n.x=-45;n.y=1;n.setContentSize(66,58);
 var g=n.addComponent(cc.Graphics);g.fillColor=cc.color(180,124,49);g.strokeColor=cc.color(255,222,149);g.lineWidth=1.5;g.roundRect(-27,-19,54,34,5);g.fill();g.stroke();g.fillColor=cc.color(255,213,117);g.roundRect(-29,7,58,12,4);g.fill();g.roundRect(-3,-8,6,15,2);g.fill();
 loadRecharge().then(function(texture){
  if(!texture||!cc.isValid(n,true))return;
  function part(name,rect,x,y,w,h){var c=new cc.Node(name);n.addChild(c);c.setPosition(x,y);c.setContentSize(w,h);var image=c.addComponent(cc.Sprite);image.sizeMode=cc.Sprite.SizeMode.CUSTOM;image.type=cc.Sprite.Type.SIMPLE;image.spriteFrame=new cc.SpriteFrame(texture,cc.rect.apply(null,rect));}
  // Non-rotated regions from the original728 recharge atlas; preserve each aspect ratio.
  part('lid',[2,367,124,65],0,13,62,32.5);
  part('coin-left',[154,26,48,48],-14,15,20,20);part('coin-mid',[154,26,48,48],4,19,22,22);part('coin-right',[154,26,48,48],20,12,18,18);
  part('body',[2,434,129,76],0,-5,64.5,38);g.enabled=false;
 });
}
function playIcon(parent){
 var icon=new cc.Node('quick-start-play');parent.addChild(icon);icon.x=-66;var g=icon.addComponent(cc.Graphics);
 g.fillColor=cc.color(29,40,56);g.circle(0,0,19);g.fill();g.strokeColor=cc.color(208,180,119);g.lineWidth=1.5;g.circle(0,0,19);g.stroke();
 g.fillColor=cc.color(240,218,164);g.moveTo(-4,-8);g.lineTo(9,0);g.lineTo(-4,8);g.close();g.fill();
}
var artworkLoads={};
function artwork(path){if(!artworkLoads[path])artworkLoads[path]=new Promise(function(resolve){cc.resources.load(path,cc.Texture2D,function(error,texture){resolve(error?null:texture);});});return artworkLoads[path];}
function part(parent,name,texture,rect,w,h,x,y){var n=new cc.Node(name);n.parent=parent;n.setPosition(x||0,y||0);var image=n.addComponent(cc.Sprite);image.spriteFrame=rect?new cc.SpriteFrame(texture,cc.rect.apply(null,rect)):new cc.SpriteFrame(texture);image.sizeMode=cc.Sprite.SizeMode.CUSTOM;n.setContentSize(w,h);return n;}
function makeButton(parent,item,click,wide){
 var message=item.name==='messages',recharge=item.name==='recharge',n=new cc.Node(item.name);parent.addChild(n);n.setPosition(item.x,0);n.setContentSize(item.width,wide?50*item.scale:68);n.zIndex=2;
 if(wide){
  var art=new cc.Node('728-artwork');art.parent=n;art.scale=item.scale;var fallback=label(art,'caption',message?'消息':recharge?'充值':'快速开始',0,message?0:0,message?24:26,[248,216,146]);var l=fallback.getComponent(cc.Label);l.enableWrapText=false;l.overflow=cc.Label.Overflow.CLAMP;l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;l.verticalAlign=cc.Label.VerticalAlign.CENTER;fallback.setContentSize(message?108:200,34);
  if(message){
   bubble(n);
   var icon=n.getChildByName('message-bubble');
   icon.setPosition(0,7*item.scale);
   icon.scale=item.scale*1.18;
   fallback.x=0;
   fallback.y=-18;
   fallback.color=cc.color(244,221,168);
   l.fontSize=16;
  }
  else if(recharge)loadRecharge().then(function(t){if(!t||!cc.isValid(n))return;var cart=new cc.Node('original-charge');cart.parent=art;cart.scale=.76*.65;part(cart,'cart-body',t,[2,434,129,76],172,101,-32.21,-2.26);part(cart,'cart-lid',t,[2,367,124,65],165,86,-28.45,2.25);part(cart,'coin-left',t,[154,26,48,48],36,36,-55,28);part(cart,'coin-right',t,[154,26,48,48],36,36,-28,34);part(cart,'charge-title',t,[133,452,104,58],138,77,60.89,-9.14);fallback.active=false;});
  else Promise.all([artwork('texture/home/footer-quick-arrow-728'),artwork('texture/home/footer-quick-title-728')]).then(function(t){if(!t[0]||!t[1]||!cc.isValid(n))return;var body=part(art,'original-gold-arrow',t[0],null,48,230,0,0);body.angle=90;part(art,'original-quick-title',t[1],[2,48,181,46],172,172*46/181,-10,0);fallback.active=false;});
 }else{
  var bg=n.addComponent(cc.Graphics);bg.fillColor=cc.color(14,28,48,245);bg.strokeColor=cc.color(173,145,91);bg.lineWidth=1.2;bg.roundRect(-item.width/2,-34,item.width,68,12);bg.fill();bg.stroke();if(message){bubble(n);n.getChildByName('message-bubble').x=-item.width/2+32;}else if(recharge){chest(n);n.getChildByName('recharge-chest').x=-item.width/2+38;}else playIcon(n);
  var caption=label(n,'caption',message?'消息':recharge?'充值':'快速开始',22,0,24,[248,216,146]);caption.setContentSize(item.width-76,42);
 }
 var button=n.addComponent(cc.Button);button.transition=cc.Button.Transition.SCALE;button.zoomScale=.96;button.duration=.08;n.on('click',click);fixedBounds(n,item.width,wide?50*item.scale:68);return n;
}
exports.messageLines=function(value,columns){var lines=1,used=0;Array.from(String(value||'')).forEach(function(ch){if(ch==='\n'){lines++;used=0;return;}var unit=ch.charCodeAt(0)<128?.56:1;if(used+unit>columns){lines++;used=0;}used+=unit;});return lines;};
exports.messageHeight=function(contentHeight,count,maxHeight){return Math.min(maxHeight,Math.max(count?300:250,116+contentHeight));};
function creditStorageKey(uid){return 'kg_hall_credit_msgs_'+(uid||'guest');}
function loadStoredMessages(uid){
 try{if(!cc.sys||!cc.sys.localStorage)return [];var raw=cc.sys.localStorage.getItem(creditStorageKey(uid));var arr=raw?JSON.parse(raw):[];return Array.isArray(arr)?arr:[];}catch(e){return [];}
}
function saveStoredMessages(uid,list){
 try{if(!cc.sys||!cc.sys.localStorage)return;var credits=(list||[]).filter(function(m){return m&&/入账|到账|已完成|转入银行|充值成功/.test(m.text||'');}).slice(0,20);cc.sys.localStorage.setItem(creditStorageKey(uid),JSON.stringify(credits));}catch(e){}
}
function messageText(parent,name,value,x,y,w,h,size,wrap){var n=new cc.Node(name);n.parent=parent;n.active=false;n.setPosition(x,y);var l=n.addComponent(cc.Label);l.string=value;l.font=null;l.useSystemFont=true;l.fontFamily='Arial';l.fontSize=size;l.lineHeight=size+8;l.enableWrapText=!!wrap;l.overflow=wrap?cc.Label.Overflow.RESIZE_HEIGHT:cc.Label.Overflow.CLAMP;l.horizontalAlign=cc.Label.HorizontalAlign.LEFT;l.verticalAlign=cc.Label.VerticalAlign.CENTER;n.color=cc.color(240,234,218);n.setContentSize(w,h);n.active=true;return n;}
exports.openMessageCenter=function(hall){gUI.showLayer(gConfig.layer.recharge,function(){var layers=cc.Canvas.instance.node.getChildByName('layer'),page=layers&&layers.getChildByName(gConfig.layer.recharge.replace(/\//g,'-')),component=page&&page.getComponent('Recharge');if(component)component.openAgentMessages(hall);});};
exports.openMessages=function(hall,accountOnly,parent){
 user(hall);if((parent||hall.node).getChildByName('hall-message-center'))return;exports.read(hall);
 var uid=hall._messageUid;
 var stored=loadStoredMessages(uid);
 if(accountOnly)return require('./AccountChangesView').open(hall,parent,stored);
 if(stored.length){
  hall._messages=hall._messages||[];
  stored.forEach(function(sm){if(sm&&sm.text&&!hall._messages.some(function(x){return x.text===sm.text;}))hall._messages.unshift(sm);});
 }
 var wide=hall._landscapeApplied,visible=cc.view.getVisibleSize(),w=Math.min(wide?880:690,visible.width-40),maxHeight=Math.min(wide?610:1070,visible.height-96),list=(hall._messages||[]).filter(function(m){return !accountOnly||/^(?:官方充值已到账|闪充已到账|金币回收已完成)：/.test(m.text);}),h=exports.messageHeight(0,list.length+1,maxHeight);
 if(accountOnly){w=visible.width;maxHeight=visible.height;h=maxHeight;}
 var overlay=box(parent||hall.node,'hall-message-center',0,0,Math.max(visible.width,1800),Math.max(visible.height,900),[4,9,20,185],[0,0,0,0]);overlay.zIndex=9500;overlay.addComponent(cc.BlockInputEvents);
 var inbox=box(overlay,'inbox',0,0,w,h,[14,25,48,255],[230,186,96]);
 var headerBar=box(inbox,'header-bar',0,h/2-40,w-12,70,[25,44,82,255],[214,170,84,180]);
 var heading=messageText(inbox,'heading',accountOnly?'账户变动提醒':'消息中心',-w/2+36+140,h/2-40,280,40,30,false);heading.color=cc.color(255,226,148);
 var close=box(inbox,'close',w/2-44,h/2-40,46,46,[46,72,118,255],[230,186,96]);var glyph=messageText(close,'caption','×',0,2,36,36,28,false);glyph.color=cc.color(255,228,154);glyph.getComponent(cc.Label).horizontalAlign=cc.Label.HorizontalAlign.CENTER;close.addComponent(cc.Button);
 var view=new cc.Node('view');inbox.addChild(view);view.setPosition(0,h/2-86);view.setAnchorPoint(.5,1);view.setContentSize(w-32,h-104);view.addComponent(cc.Mask);
 var content=new cc.Node('content');view.addChild(content);content.setAnchorPoint(.5,1);content.setContentSize(view.width,view.height);var scroll=view.addComponent(cc.ScrollView);scroll.content=content;scroll.horizontal=false;scroll.vertical=true;var rows=[],layingOut=false;
 var onRechargeRecord=null;
 function cleanup(){
  if(onRechargeRecord&&typeof gEvent!=='undefined'&&gEvent.off){try{gEvent.off('Msg_Hall_RechargeRecord',onRechargeRecord,overlay);}catch(e){}}
  if(cc.isValid(overlay))overlay.destroy();
 }
 close.on('click',cleanup);
 try{require('./NativeBackNavigation').register(overlay,function(){var detail=overlay.getChildByName('account-notice-detail');if(detail&&cc.isValid(detail))detail.destroy();else cleanup();return true;});}catch(ignore){}
 if(accountOnly){var bg=inbox.getComponent(cc.Graphics);bg.clear();bg.fillColor=cc.color(237,237,237);bg.rect(-w/2,-h/2,w,h);bg.fill();var hg=headerBar.getComponent(cc.Graphics);hg.clear();hg.fillColor=cc.color(255,255,255);hg.rect(-(w-12)/2,-35,w-12,70);hg.fill();heading.color=cc.color(25,45,40);heading.x=20;close.x=-w/2+38;glyph.getComponent(cc.Label).string='‹';glyph.color=cc.color(25,45,40);var cg=close.getComponent(cc.Graphics);cg.clear();}
 function showAccountDetail(title,text){
  var detail=box(overlay,'account-notice-detail',0,0,w,h,[237,237,237,255],[237,237,237]);detail.zIndex=10;detail.addComponent(cc.BlockInputEvents);
  var back=box(detail,'back',-w/2+36,h/2-40,52,52,[255,255,255,255],[255,255,255]);label(back,'back-text','‹',0,0,32,[30,50,46]);back.addComponent(cc.Button);back.on('click',function(){detail.destroy();});
  var heading=messageText(detail,'detail-title',title,34,h/2-40,w-150,44,26,false);heading.color=cc.color(28,45,41);
  var dv=new cc.Node('detail-view');detail.addChild(dv);dv.setAnchorPoint(.5,1);dv.setPosition(0,h/2-100);dv.setContentSize(w-64,h-140);dv.addComponent(cc.Mask);var dc=new cc.Node('detail-content');dv.addChild(dc);dc.setAnchorPoint(.5,1);dc.setContentSize(w-80,h-140);var ds=dv.addComponent(cc.ScrollView);ds.content=dc;ds.horizontal=false;ds.vertical=true;var body=messageText(dc,'detail-body',text,0,-40,w-90,70,24,true);body.color=cc.color(45,60,55);function resizeDetail(){dc.height=Math.max(dv.height,body.height+80);body.y=-40-body.height/2;}body.on(cc.Node.EventType.SIZE_CHANGED,resizeDetail);resizeDetail();
 }
 function paintRoyalRow(node,cw,ch,kind){
  var g=node.getComponent(cc.Graphics)||node.addComponent(cc.Graphics);g.clear();
  var isCredit=kind==='credit',isAgent=kind==='agent';
  if(accountOnly){g.fillColor=cc.color(255,255,255);g.roundRect(-cw/2,-ch/2,cw,ch,12);g.fill();return;}
  g.fillColor=isAgent?cc.color(24,52,92,255):isCredit?cc.color(18,64,62,255):cc.color(20,38,70,255);
  g.roundRect(-cw/2,-ch/2,cw,ch,12);g.fill();
  g.strokeColor=isAgent?cc.color(230,186,96,210):isCredit?cc.color(72,216,158,210):cc.color(92,126,174,140);
  g.lineWidth=1.5;g.roundRect(-cw/2,-ch/2,cw,ch,12);g.stroke();
 }
 function arrange(){
  if(layingOut||!cc.isValid(inbox))return;layingOut=true;var y=6;
  rows.forEach(function(r){
   var bodyH=Math.max(28,r.sub.height||28);
   var height=Math.max(88,48+bodyH);
   r.node.setContentSize(view.width,height);r.node.setPosition(0,-y-height/2);
   paintRoyalRow(r.node,view.width,height,r.kind);
   r.title.setPosition(r.textX,height/2-26);
   r.sub.setPosition(r.textX,height/2-48-bodyH/2);
   if(r.icon)r.icon.setPosition(-view.width/2+44,0);
   if(r.arrow)r.arrow.setPosition(view.width/2-24,0);
   y+=height+10;
  });
  var contentHeight=Math.max(0,y+4),height=accountOnly?maxHeight:exports.messageHeight(contentHeight,rows.length,maxHeight);
  if(height!==h){
   h=height;inbox.setContentSize(w,h);
   var ig=inbox.getComponent(cc.Graphics);if(ig){ig.clear();ig.fillColor=cc.color(14,25,48,255);ig.strokeColor=cc.color(230,186,96);ig.lineWidth=2.5;ig.roundRect(-w/2,-h/2,w,h,16);ig.fill();ig.stroke();}
   headerBar.y=h/2-40;heading.y=h/2-40;close.y=h/2-40;view.setPosition(0,h/2-86);view.setContentSize(w-32,h-104);
  }
  content.height=Math.max(view.height,contentHeight);layingOut=false;
 }
 function addRow(name,iconText,iconBg,titleStr,subStr,kind,onClick,prependAfterAgent){
  var row=new cc.Node(name);row.parent=content;
  var icon=box(row,'icon',-view.width/2+44,0,54,54,iconBg,[255,232,168,140]);
  label(icon,'glyph',iconText,0,0,24,[255,252,240]);
  var textW=view.width-124,textX=22;
  var title=messageText(row,'title',titleStr,textX,18,textW,30,24,false);
  title.color=kind==='agent'?cc.color(255,226,148):kind==='credit'?cc.color(116,245,190):cc.color(236,242,252);
  var lines=exports.messageLines(subStr,textW/20);
  var sub=messageText(row,'body',subStr,textX,-14,textW,lines*28,20,true);
  sub.color=kind==='credit'?cc.color(214,252,236):cc.color(184,202,226);
  if(accountOnly){title.color=cc.color(28,80,65);sub.color=cc.color(55,65,61);if(!onClick&&kind!=='notice')onClick=function(){showAccountDetail(titleStr,subStr);};}
  var arrow=onClick?messageText(row,'arrow','›',view.width/2-24,0,24,32,28,false):null;
  if(arrow)arrow.color=cc.color(238,198,112);
  var entry={node:row,icon:icon,title:title,sub:sub,arrow:arrow,textX:textX,kind:kind};
  if(prependAfterAgent&&rows.length>0)rows.splice(1,0,entry);else rows.push(entry);
  sub.on(cc.Node.EventType.SIZE_CHANGED,arrange);
  if(onClick){row.addComponent(cc.Button);row.on('click',onClick);}
  return entry;
 }
 var unread=hall._supportUnread&&hall._supportUnread.state.agentCount||0;
 if(!accountOnly)addRow('agent-messages','聊',[224,168,54,255],'代理消息'+(unread?'（'+exports.caption(unread)+'条未读）':''),'点击查看代理聊天与充值/回收订单','agent',function(){
  cleanup();gUI.showLayer(gConfig.layer.recharge,function(){var layers=cc.Canvas.instance.node.getChildByName('layer'),page=layers&&layers.getChildByName(gConfig.layer.recharge.replace(/\//g,'-')),component=page&&page.getComponent('Recharge');if(component)component.openAgentMessages();});
 },false);
 if(accountOnly&&!list.length)addRow('empty','¥',[83,132,177,255],'暂无账户变动','充值到账或金币回收完成后会在这里显示。','notice',null,false);
 list.forEach(function(m,i){
  var credit=/入账|到账|已完成|转入银行|充值成功/.test(m.text);
  addRow('message-'+i,credit?'¥':'讯',credit?[28,168,116,255]:[54,116,196,255],credit?(m.text.indexOf('金币回收已完成：')===0?'金币回收提醒':'充值到账提醒'):'系统公告',(m.time?new Date(m.time).toLocaleString()+'\n':'')+m.text,credit?'credit':'notice',null,false);
 });
 arrange();
 // 1. Live flash-recharge completed notices
 try{
  var convApi=require('AgentConversationApi');
  if(convApi&&convApi.listConversations){
   convApi.listConversations({limit:10}).then(function(res){
    if(!cc.isValid(overlay)||!res||!Array.isArray(res.items))return;
    var added=false;
    res.items.forEach(function(item,idx){
     var sum=String(item.summary||'');
     if(!/已完成|已入账|已转入/.test(sum))return;
     var agentName=item.nickname||('代理 '+item.agent_uid);
     var msg='【专享闪充到账】您与 '+agentName+' 的充值订单已完成，金币已转入银行余额，请查收。';
     if(list.some(function(x){return x.text===msg;}))return;
     list.unshift({text:msg,at:Date.now()});
     addRow('credit-flash-'+idx,'¥',[28,168,116,255],'闪充到账提醒',msg,'credit',null,true);
     added=true;
    });
    if(added){saveStoredMessages(uid,list);arrange();}
   }).catch(function(){});
  }
 }catch(e){}
 // 2. Live ordinary recharge completed notices
 try{
  if(typeof gEvent!=='undefined'&&typeof gNetWork!=='undefined'&&gEvent.on&&gNetWork.send){
   onRechargeRecord=function(pkt){
    if(!cc.isValid(overlay)||!pkt||!pkt.data||!Array.isArray(pkt.data.list))return;
    var added=false;
    pkt.data.list.slice(0,5).forEach(function(rec,idx){
     if(Number(rec.status)!==3)return;
     var msg='【充值到账提醒】订单 '+rec.deal_id+' 充值成功，'+rec.money+' 金币已到账（'+rec.created+'）。';
     if(list.some(function(x){return x.text===msg;}))return;
     list.unshift({text:msg,at:Date.now()});
     addRow('credit-normal-'+idx,'¥',[28,168,116,255],'充值到账提醒',msg,'credit',null,true);
     added=true;
    });
    if(added){saveStoredMessages(uid,list);arrange();}
   };
   gEvent.on('Msg_Hall_RechargeRecord',onRechargeRecord,overlay);
   gNetWork.send('Msg_Hall_RechargeRecord',{page:1,pagenum:8},false);
  }
 }catch(e){}
};
exports.attach=function(hall,wide){if(hall._footer)return hall._footer;user(hall);var root=hall.node,old=hall.bottomBtn;if(!wide)old.active=false;
 var footer=new cc.Node('hall-footer');root.addChild(footer);footer.zIndex=50;
 var viewport=wide?require('./LandscapeViewport').current():cc.view.getVisibleSize(),width=viewport.width||root.width;
 var inset=24,bottom=0;if(cc.sys.getSafeAreaRect){var visible=cc.view.getVisibleSize(),safe=cc.sys.getSafeAreaRect();if(visible.width&&visible.height){var edges=exports.safeInsets(safe,visible,{width:width,height:viewport.height||root.height},cc.view.getVisibleOrigin?cc.view.getVisibleOrigin():null);inset=edges.inset;bottom=edges.bottom;}}
 var plan=wide?exports.dockLayout(width,viewport.height||756,inset,bottom):exports.layout(width,false,inset);footer.setPosition(0,wide?plan.y:-(viewport.height||1346)/2+68+bottom);footer.setContentSize(width,wide?56:120);
 if(wide){box(footer,'footer-bg',0,0,width,56,[10,21,38,245],[128,101,56]);exports.attachPlayerInfo(hall,footer,plan);}
 if(!wide){box(footer,'footer-bg',0,-4,width,94,[39,16,57,245],[141,99,148]);footer.addComponent(cc.BlockInputEvents);}
 plan.items.forEach(function(item){var fn=function(){if(item.name==='recharge')hall.btnClick(null,'recharge');else if(item.name==='messages')exports.openMessageCenter(hall);else if(item.name==='quick-start')require('./LobbyEnhancements').quickStart(hall);else if(item.name==='kf')hall.btnClick(null,'kf');else {var page={wallet:1,my:2,friend:3}[item.name];hall.pageClick(null,hall.curPage===page?0:page);}};var button=makeButton(footer,item,fn,wide);if(item.name==='friend')button.active=Number(gPlayer.getInfo('self_percent'))>0;});
 var message=footer.getChildByName('messages'),badge=new cc.Node('notice-unread');badge.parent=message;badge.setPosition(wide?20:-message.width/2+50,wide?16:18);badge.setContentSize(10,10);var dot=badge.addComponent(cc.Graphics);dot.fillColor=cc.color(239,83,89);dot.circle(0,0,5);dot.fill();
 function render(){user(hall);exports.syncPlayerInfo(hall);badge.active=hall._messagesUnread>0;var friend=footer.getChildByName('friend');if(friend)friend.active=Number(gPlayer.getInfo('self_percent'))>0;}
 hall._footer={render:render,dispose:function(){hall.unschedule(render);}};hall.schedule(render,1);render();return hall._footer;
};
