/* Subject sprite animation, centered service menu, quick start and notice inbox. */
exports.menuPositions=function(count){var p=[];for(var i=0;i<count;i++)p.push(-8+((count-1)/2-i)*82);return p;};
exports.chooseGame=function(catalog,type,last){
 function available(name){var c=catalog[name];return !!(c&&c.main&&!c.dev);}
 if(last&&available(last))return last;
 var names=Object.keys(catalog).filter(available);
 var preferred=names.filter(function(n){return catalog[n].type===type;});if(preferred.length)names=preferred;
 names.sort(function(a,b){var x=catalog[a].sort,y=catalog[b].sort;return (typeof x==='number'?x:999)-(typeof y==='number'?y:999);});return names[0]||null;
};
exports.recordMessage=require('./HallFooter').record;
exports.animateCard=require('./GentleCardMotion').attach;
exports.layoutMenu=function(hall){
 var nodes=hall._skin.rail.children.filter(function(n){return n.name.indexOf('utility-')===0&&n.active;});
 if(hall._centeredMenuCount===nodes.length)return;hall._centeredMenuCount=nodes.length;
 var positions=exports.menuPositions(nodes.length);nodes.forEach(function(n,i){n.setPosition(0,positions[i]);});
};
exports.footerButton=function(parent,options,ui){
 var primary=!options.gold,w=options.width;
 var n=ui.panel(parent,options.name,options.x,-338,w,54,primary?[169,113,39,255]:[20,30,45,255],primary?[255,222,151,255]:[183,147,83,210],primary?12:22);
 if(primary){
  ui.panel(n,'gold-inset',0,1,w-6,47,[228,182,96,255],[250,222,161,255],10);
  var face=ui.panel(n,'gold-face',0,3,w-10,39,[237,199,124,255],[0,0,0,0],9);
  ui.panel(face,'upper-light',0,12,w-24,9,[255,233,181,95],[0,0,0,0],4);
 }else{
  var coin=new cc.Node('coin-icon');n.addChild(coin);coin.setPosition(-39,0);
  var g=coin.addComponent(cc.Graphics);g.fillColor=cc.color(218,169,75);g.strokeColor=cc.color(255,229,162);g.lineWidth=1.5;g.circle(0,0,13);g.fill();g.stroke();g.circle(0,0,9);g.stroke();
  var mark=ui.text(coin,'coin-mark','¥',0,1,17,[91,58,17]);mark.getComponent(cc.LabelOutline).enabled=false;
 }
 var clip=new cc.Node('button-shine-mask');n.addChild(clip);clip.setContentSize(w-20,38);clip.addComponent(cc.Mask);
 var shine=new cc.Node('moving-shine');clip.addChild(shine);var brush=shine.addComponent(cc.Graphics);brush.fillColor=cc.color(255,246,209,primary?35:24);
 brush.moveTo(-22,-24);brush.lineTo(-7,-24);brush.lineTo(22,24);brush.lineTo(7,24);brush.close();brush.fill();shine.x=-w;
 shine.runAction(cc.repeatForever(cc.sequence(cc.delayTime(primary?4.5:5.5),cc.moveTo(1.8,w,0),cc.callFunc(function(){shine.x=-w;}))));
 var label=ui.text(n,'label',options.title,primary?-12:16,1,primary?27:24,primary?[77,47,18]:[247,219,157]);label.getComponent(cc.LabelOutline).enabled=false;
 if(primary){var arrow=new cc.Node('start-arrow');n.addChild(arrow);arrow.setPosition(w/2-28,0);var ag=arrow.addComponent(cc.Graphics);ag.lineWidth=3;ag.strokeColor=cc.color(111,71,25);ag.moveTo(-4,-7);ag.lineTo(3,0);ag.lineTo(-4,7);ag.stroke();}
 var button=n.addComponent(cc.Button);button.transition=cc.Button.Transition.SCALE;button.duration=.14;button.zoomScale=1.015;n.on('click',options.click);return n;
};
exports.quickStart=function(hall){
 var catalog=gConfig.getGameAllConfig('name'),name=exports.chooseGame(catalog,hall.gameListType,gPlayer.lastPlayedGame);
 if(!name){gUI.showTip('暂无可快速开始的游戏');return;}
 hall.typeSelClick(catalog[name].type,false);
 var node=hall.gameList.content.getChildByName(name),component=node&&node.getComponent(require('GameItem').GameItem);
 if(component)component.gameClick();
};
exports.openMessages=function(hall,ui){
 var existing=hall.node.getChildByName('message-center');if(existing)return;
 exports.recordMessage(hall,gNotice.getSysNotice());hall._messagesUnread=0;
 var overlay=ui.panel(hall.node,'message-center',0,0,1346,756,[0,0,0,175],[0,0,0,0],1);overlay.zIndex=9000;overlay.addComponent(cc.BlockInputEvents);
 ui.panel(overlay,'inbox-body',0,-10,924,494,[13,25,44,250],[221,180,100],22);
 ui.sprite(overlay,'inbox-heading','ui',0,237,390,82,1);ui.text(overlay,'inbox-title','消息中心',0,237,30);
 ui.back(overlay,'inbox-back',-592,322,1,function(){overlay.destroy();});
 var view=new cc.Node('message-view');overlay.addChild(view);view.setAnchorPoint(.5,1);view.setPosition(0,194);view.setContentSize(852,388);view.addComponent(cc.Mask);
 var content=new cc.Node('message-content');view.addChild(content);content.setAnchorPoint(.5,1);content.setContentSize(852,Math.max(388,(hall._messages||[]).length*90));
 var scroll=view.addComponent(cc.ScrollView);scroll.content=content;scroll.horizontal=false;scroll.vertical=true;
 if(!(hall._messages||[]).length){ui.text(content,'empty-inbox','暂无消息，新的系统公告会显示在这里',0,-160,24,[205,202,190]);return;}
 hall._messages.forEach(function(message,i){
  var row=ui.panel(content,'notice-'+i,0,-46-i*90,830,80,[19,35,57,255],[97,81,54],9);
  var date=new Date(message.time),stamp=('0'+date.getHours()).slice(-2)+':'+('0'+date.getMinutes()).slice(-2);
  ui.text(row,'time',stamp,-358,23,14,[200,171,116]);
  var label=ui.text(row,'notice-text',message.text,0,-4,19,[239,231,213]);label.setContentSize(775,46);
  var component=label.getComponent(cc.Label);component.overflow=cc.Label.Overflow.SHRINK;component.enableWrapText=true;component.lineHeight=24;
 });
};
