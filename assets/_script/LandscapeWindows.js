/* Landscape layouts retain the original control nodes, handlers and data sources. */
exports.plan=function(name){
 var sizes={recharge:[1120,620],sign:[1100,550],setting:[880,480],confirm:[660,340],menu:[380,520],magnata:[1120,620],egg:[1120,620],notice:[960,500],profile:[1120,620],wallet:[1120,620],records:[1120,620],login:[1346,756]};
 var s=sizes[name]||[960,540];return {width:s[0],height:s[1],x:name==='menu'?440:0,y:0};
};
exports.rewardCells=function(){var out=[];for(var i=0;i<7;i++)out.push({x:(i-3)*140,y:5,width:128,height:222});return out;};
exports.eggCells=function(){var out=[];for(var i=0;i<8;i++)out.push({x:-390+(i%4)*180,y:i<4?86:-112});return out;};
exports.chromeRegion=function(role){return {panel:{x:22,y:40,w:750,h:446,cap:90},secondary:{x:785,y:162,w:734,h:218,cap:85},selected:{x:785,y:162,w:734,h:218,cap:85},primary:{x:17,y:637,w:759,h:236,cap:90},well:{x:796,y:537,w:718,h:406,cap:60}}[role]||{x:796,y:537,w:718,h:406,cap:60};};
exports.buttonRole=function(name){return /^(sure|login|recharge|confirm|get|bind|save)$/.test(name)?'primary':'secondary';};
var ink=[67,43,17],gold=[241,210,143],white=[242,235,218],muted=[153,168,187];
var chromeTexture=null,skinTexture=null,wheelTexture=null,stageTexture=null,skinFrames={};
exports.configure=function(texture,skin,wheel,stage){stageTexture=stage||stageTexture;chromeTexture=texture;wheelTexture=wheel||wheelTexture;if(skin&&skin!==skinTexture){skinTexture=skin;skinFrames={};}};
function skinFrame(role){
 if(skinFrames[role])return skinFrames[role];var r=exports.chromeRegion(role),f=new cc.SpriteFrame(skinTexture,cc.rect(r.x,r.y,r.w,r.h));f.setOriginalSize(cc.size(r.w,r.h));
 f.insetLeft=r.cap;f.insetRight=r.cap;f.insetTop=role==='panel'?78:role==='well'?44:45;f.insetBottom=f.insetTop;skinFrames[role]=f;return f;
}
function textured(n,role){
 var graphics=n.getComponent(cc.Graphics);if(graphics){graphics.enabled=false;graphics.destroy();}
 var s=n.getComponent(cc.Sprite)||n.addComponent(cc.Sprite);s.enabled=true;s.sizeMode=cc.Sprite.SizeMode.CUSTOM;s.type=role==='panel'||role==='well'&&n.height>120?cc.Sprite.Type.SLICED:cc.Sprite.Type.SIMPLE;s.spriteFrame=skinFrame(role==='selected'?'primary':role);s._kgUiChrome=true;
 n.color=cc.Color.WHITE;n.opacity=255;n._kgChromeRole=role;n._kgPaintActive=n.activeInHierarchy;n._kgPaintId=n.uuid;return s;
}
function color(c){return cc.color.apply(null,c);}
function clean(n){n.getComponents(cc.Widget).forEach(function(c){c.enabled=false;});var l=n.getComponent(cc.Layout);if(l)l.enabled=false;}
function place(n,x,y,w,h){if(!n)return;clean(n);n.setPosition(x,y);n.scale=1;if(w!==undefined)n.setContentSize(w,h);}
function node(parent,name){var n=parent.getChildByName(name);if(!n){n=new cc.Node(name);parent.addChild(n);}return n;}
function text(parent,name,value,x,y,size,tint,w,h){
 var n=node(parent,name);n.active=false;n.setAnchorPoint(.5,.5);place(n,x,y,w||300,h||size+14);var old=n.getComponent(cc.Sprite);if(old)old.enabled=false;
 var l=n.getComponent(cc.Label)||n.addComponent(cc.Label);l.string=value;l.font=null;l.fontFamily='Arial';l.fontSize=size;l.lineHeight=size+8;l.isBold=true;l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;l.verticalAlign=cc.Label.VerticalAlign.CENTER;l.overflow=cc.Label.Overflow.SHRINK;n.color=color(tint||white);n.setContentSize(w||300,h||size+14);n.active=true;return n;
}
function hideSprite(n){var s=n.getComponent(cc.Sprite);if(s){s.sizeMode=cc.Sprite.SizeMode.CUSTOM;s.enabled=false;}}
function round(g,x,y,w,h,r,c){g.fillColor=color(c);g.roundRect(x,y,w,h,r);g.fill();}
function dialogGradient(g,w,h,r,top,bottom){for(var y=-h/2;y<h/2;y+=2){var height=Math.min(2,h/2-y),t=(y+h/2)/h,d=Math.max(0,Math.abs(y+height/2)-(h/2-r)),inset=d?r-Math.sqrt(Math.max(0,r*r-d*d)):0;g.fillColor=cc.color(Math.round(bottom[0]+(top[0]-bottom[0])*t),Math.round(bottom[1]+(top[1]-bottom[1])*t),Math.round(bottom[2]+(top[2]-bottom[2])*t),255);g.rect(-w/2+inset,y,w-inset*2,height);g.fill();}}
exports.paintDialog=function(n,role){
 n._kgChromeRole=null;hideSprite(n);var image=n.getComponent(cc.Sprite);if(image)image.enabled=false;var previous=n.getComponent(cc.Graphics);if(previous)previous.enabled=false;var surface=node(n,'dialog-chrome');surface.setSiblingIndex(0);surface.setPosition(0,0);surface.setContentSize(n.width,n.height);var g=surface.getComponent(cc.Graphics)||surface.addComponent(cc.Graphics);g.enabled=true;g.clear();n.color=cc.Color.WHITE;var w=n.width,h=n.height,r=role==='panel'?14:9;
 if(role==='primary')dialogGradient(g,w,h,r,[249,222,156],[184,131,50]);else if(role==='secondary')dialogGradient(g,w,h,r,[29,56,86],[12,26,45]);else{g.fillColor=cc.color.apply(null,role==='card'?[18,35,56,255]:[12,27,46,255]);g.roundRect(-w/2,-h/2,w,h,r);g.fill();}
 if(role==='panel'&&skinTexture){var weave=node(surface,'dialog-weave');weave.setSiblingIndex(0);weave.setPosition(0,0);var texture=weave.getComponent(cc.Sprite)||weave.addComponent(cc.Sprite);texture.spriteFrame=new cc.SpriteFrame(skinTexture,cc.rect(110,115,550,290));texture.sizeMode=cc.Sprite.SizeMode.CUSTOM;weave.setContentSize(w-28,h-28);weave.opacity=165;}
 if(role!=='card'){g.strokeColor=cc.color.apply(null,role==='primary'?[251,226,168,255]:[177,141,77,210]);g.lineWidth=1.3;g.roundRect(-w/2+1,-h/2+1,w-2,h-2,r);g.stroke();}if(n.activeInHierarchy){g.enabled=false;g.enabled=true;}return g;
};
exports.paint=function(n,role){
 if(role==='quiet')return quietRow(n);if(role==='knob')return knob(n);
 if(skinTexture&&role!=='focus')return textured(n,role);
 hideSprite(n);var old=n.getComponent(cc.Sprite);if(old&&cc.isValid(old,true))old.destroy();var g=n.getComponent(cc.Graphics)||n.addComponent(cc.Graphics);if(n.activeInHierarchy){g.enabled=false;g.enabled=true;}g.clear();n.color=cc.Color.WHITE;n.opacity=255;
 var w=n.width,h=n.height,x=-n.anchorX*w,y=-n.anchorY*h,r=Math.min(16,h/4);
 if(role==='focus'){
  g.strokeColor=color(gold);g.lineWidth=2;g.roundRect(x+2,y+2,w-4,h-4,r-2);g.stroke();
 }else if(role==='primary'){
  round(g,x,y-2,w,h,r,[61,37,12]);round(g,x,y,w,h,r,[177,127,46]);round(g,x+2,y+2,w-4,h-4,r-2,[250,223,156]);round(g,x+5,y+5,w-10,h-10,r-4,[213,164,75]);
  round(g,x+5,y+h*.46,w-10,h*.46,r-4,[242,211,142]);g.strokeColor=cc.color(255,241,193);g.lineWidth=1;g.moveTo(x+16,y+h-6);g.lineTo(x+w-16,y+h-6);g.stroke();
 }else if(role==='panel'){
  round(g,x,y-4,w,h,r+4,[0,0,0,110]);round(g,x,y,w,h,r,[160,117,52]);round(g,x+2,y+2,w-4,h-4,r-2,[249,218,152]);round(g,x+4,y+4,w-8,h-8,r-3,[16,29,49]);
  g.strokeColor=cc.color(92,109,132);g.lineWidth=1;g.roundRect(x+9,y+9,w-18,h-18,r-7);g.stroke();
 }else{
  round(g,x,y,w,h,r,[role==='selected'?174:105,role==='selected'?137:93,role==='selected'?71:64,255]);round(g,x+1,y+1,w-2,h-2,r-1,role==='selected'?[43,53,66]:[13,25,43]);
  g.strokeColor=cc.color(255,224,157,role==='selected'?120:35);g.lineWidth=1;g.moveTo(x+12,y+h-3);g.lineTo(x+w-12,y+h-3);g.stroke();
 }
 n._kgChromeRole=role;n._kgPaintActive=n.activeInHierarchy;n._kgPaintId=n.uuid;return g;
};
function knob(n){hideSprite(n);n.color=cc.Color.WHITE;n._kgChromeRole='knob';n._kgPaintActive=n.activeInHierarchy;n._kgPaintId=n.uuid;var g=n.getComponent(cc.Graphics)||n.addComponent(cc.Graphics);if(n.activeInHierarchy){g.enabled=false;g.enabled=true;}g.clear();g.fillColor=cc.color(120,78,23);g.circle(0,-1,16);g.fill();g.fillColor=cc.color(246,202,102);g.circle(0,0,14);g.fill();g.fillColor=cc.color(255,238,181);g.circle(-3,4,7);g.fill();return g;}
function quietRow(n){hideSprite(n);var sp=n.getComponent(cc.Sprite);if(sp)sp.enabled=false;n._kgChromeRole='quiet';n._kgPaintActive=n.activeInHierarchy;n._kgPaintId=n.uuid;n.color=cc.Color.WHITE;var g=n.getComponent(cc.Graphics)||n.addComponent(cc.Graphics);if(n.activeInHierarchy){g.enabled=false;g.enabled=true;}g.clear();round(g,-n.width/2,-n.height/2,n.width,n.height,10,[8,23,49,220]);g.strokeColor=cc.color(187,147,71,150);g.lineWidth=1;g.roundRect(-n.width/2,-n.height/2,n.width,n.height,10);g.stroke();}
function box(parent,name,x,y,w,h,role){var n=node(parent,name);place(n,x,y,w,h);exports.paint(n,role||'secondary');return n;}
function labels(n,fn){var l=n.getComponent(cc.Label);if(l)fn(l);n.children.forEach(function(c){labels(c,fn);});}
function button(n,title,role,w,h){
 if(w!==undefined)n.setContentSize(w,h);var b=n.getComponent(cc.Button);if(b){b.transition=cc.Button.Transition.COLOR;b.normalColor=cc.Color.WHITE;b.hoverColor=cc.color(255,247,222);b.pressedColor=cc.color(207,196,173);b.disabledColor=cc.color(128,128,128);}
 n.children.forEach(function(c){if(c.getComponent(cc.Sprite))c.getComponent(cc.Sprite).enabled=false;});exports.paint(n,role||'secondary');
 labels(n,function(l){l.node.color=color(role==='primary'?ink:gold);});
 if(title){n.children.forEach(function(c){var l=c.getComponent(cc.Label);if(l)c.active=false;});text(n,'kg-theme-action-title',title,(.5-n.anchorX)*n.width,(.5-n.anchorY)*n.height,25,role==='primary'?ink:gold,n.width-20,n.height-6);}
}
// All shared close controls use the same visible blue/gold surface and neutral tint.
exports.styleClose=function(n,back){
 clean(n);n.setContentSize(Math.max(64,n.width),Math.max(64,n.height));
 n.children.forEach(function(c){if(c.name!=='kg-theme-close-glyph')c.active=false;});
 var old=n.getComponent(cc.Label);if(old)old.enabled=false;
 exports.paint(n,'secondary');n.color=cc.Color.WHITE;n.opacity=255;
 var x=(.5-n.anchorX)*n.width,y=(.5-n.anchorY)*n.height;
 var glyph=text(n,'kg-theme-close-glyph',back?'‹':'×',x,y+1,40,[255,231,161],n.width-8,n.height-8);glyph.opacity=255;
 var outline=glyph.getComponent(cc.LabelOutline)||glyph.addComponent(cc.LabelOutline);outline.color=cc.color(42,24,5);outline.width=2;
 var b=n.getComponent(cc.Button);if(b){b.target=n;b.enableAutoGrayEffect=false;b.normalColor=cc.Color.WHITE;b.hoverColor=cc.Color.WHITE;b.pressedColor=cc.Color.WHITE;b.disabledColor=cc.Color.WHITE;b.transition=cc.Button.Transition.SCALE;b.zoomScale=1.04;b.duration=.12;}
 n._kgCloseStyled=true;n._kgCloseBack=!!back;return n;
};
function close(n){n.active=true;place(n,0,0,64,64);exports.styleClose(n,false);}
function newClose(parent,root,x,y){var n=node(parent,'kg-theme-close');place(n,x,y,42,42);close(n);n.setPosition(x,y);var b=n.getComponent(cc.Button)||n.addComponent(cc.Button);b.transition=cc.Button.Transition.SCALE;b.zoomScale=1.04;b.duration=.12;if(!n._kgCloseBound){n._kgCloseBound=true;n.on('click',function(){var c=owner(root);if(c)c.close();});}return n;}
function owner(root){return root.getComponents(cc.Component).filter(function(c){return typeof c.close==='function';})[0];}
function title(body,value){var top=body.height/2,compact=body.width<500,titleX=compact?-24:0;
 if(chromeTexture){var plaque=node(body,'kg-theme-header-plaque');place(plaque,titleX,top-35,compact?290:450,76);var s=plaque.getComponent(cc.Sprite)||plaque.addComponent(cc.Sprite);s.sizeMode=cc.Sprite.SizeMode.CUSTOM;s.spriteFrame=new cc.SpriteFrame(chromeTexture,cc.rect(.465*chromeTexture.width,.17*chromeTexture.height,.52*chromeTexture.width,.19*chromeTexture.height));}
 else box(body,'kg-theme-header-band',0,top-41,body.width-20,62,'secondary');
 text(body,'kg-theme-heading',value,titleX,top-35,compact?27:30,gold,compact?240:380,44);
}
function rootSize(root){clean(root);root.setPosition(0,0);root.scale=1;root.setAnchorPoint(.5,.5);root.setContentSize(1346,756);require('./LandscapeViewport').cover(root);if(!root.getComponent(cc.BlockInputEvents))root.addComponent(cc.BlockInputEvents);}
function dim(n){place(n,0,0,1346,756);n.setAnchorPoint(.5,.5);hideSprite(n);var old=n.getComponent(cc.Sprite);if(old&&cc.isValid(old,true))old.destroy();var g=n.getComponent(cc.Graphics)||n.addComponent(cc.Graphics);if(n.activeInHierarchy){g.enabled=false;g.enabled=true;}g.clear();g.fillColor=cc.color(0,0,0,165);require('./LandscapeViewport').cover(n);g.rect(-n.width/2,-n.height/2,n.width,n.height);g.fill();n.opacity=255;}
function shell(root,body,titleValue,size){
 rootSize(root);clean(body);body.setAnchorPoint(.5,.5);place(body,0,0,size.width,size.height);exports.paint(body,'panel');title(body,titleValue);
 var mask=root.getChildByName('mask');if(mask)dim(mask);
}
function amountItem(n,i){
 place(n,(i%5)*132-264,-Math.floor(i/5)*68,120,54);hideSprite(n);var b=n.getComponent(cc.Button);if(b)b.transition=cc.Button.Transition.NONE;
 ['bg','sel'].forEach(function(name){var s=n.getChildByName(name);if(!s)return;place(s,0,0,120,54);exports.paint(s,name==='sel'?'selected':'secondary');var l=s.getChildByName('des');if(l){place(l,0,0,112,44);l.color=color(name==='sel'?ink:white);l.getComponent(cc.Label).fontSize=24;}});
}
exports.rechargeChannels=function(){return {frameWidth:224,buttonWidth:152,buttonHeight:48,gap:14,step:62,padding:36,fontSize:20};};
exports.rechargeFrame=function(w,h){return {width:w,height:h,left:-w/2+128,contentWidth:w-304,contentHeight:h-144};};
exports.rechargeForm=function(height,count){
 var rows=Math.max(1,Math.ceil(count/4)),itemHeight=48,gridStep=62,gridTop=-208,submitHeight=58;
 var submitY=gridTop-(rows-1)*gridStep-itemHeight/2-24-submitHeight/2;
 return {gridTop:gridTop,gridStep:gridStep,itemHeight:itemHeight,submitY:submitY,submitHeight:submitHeight,inputFontSize:24,inset:16};
};
function layoutOfficialForm(content,height){
 var per=content.getChildByName('per'),active=per.children.filter(function(n){return n.active;}),p=exports.rechargeForm(height,active.length);
 place(per,0,p.gridTop,700,Math.max(1,Math.ceil(active.length/4))*p.gridStep);
 var layout=per.getComponent(cc.Layout);if(layout)layout.enabled=false;
 active.forEach(function(n,i){amountItem(n,i);n.setPosition((i%4-1.5)*134,-Math.floor(i/4)*p.gridStep);});
 var submit=content.getChildByName('recharge');place(submit,0,p.submitY,260,p.submitHeight);button(submit,'确认充值','primary');
 var edit=content.getChildByName('gold').getChildByName('edit'),eb=edit.getComponent(cc.EditBox);
 eb.fontSize=p.inputFontSize;eb.placeholderFontSize=p.inputFontSize;
 eb._kgTextInset=22;require('AgentTradePanel').configureSearchAlignment(eb);
}
function recharge(root){
 var c=owner(root);rootSize(root);var viewport=require('./LandscapeViewport').current(),frame=exports.rechargeFrame(viewport.width,viewport.height),w=frame.width,h=frame.height,left=frame.left,contentWidth=frame.contentWidth;
 root.children.forEach(function(n){clean(n);});var originalBg=root.getChildByName('bg');if(originalBg)dim(originalBg);
 // The recharge page owns an opaque full-screen surface, leaving the hall covered.
 var body=box(root,'kg-theme-recharge-shell',0,0,w,h,'panel');body.setSiblingIndex(1);title(body,'充值中心');
 root.children.forEach(function(n){if(n!==body&&n!==originalBg&&n!==c.typeList.parent&&n!==c.infoView&&n.name!=='back'&&n.name!=='record')n.active=false;});
 [c.goldCount,c.bankCount].forEach(function(l){l.node.active=false;});
 box(body,'kg-theme-channel-panel',left,-30,224,h-142,'well');box(body,'kg-theme-recharge-content-well',128,-34,contentWidth+20,h-128,'well');
 text(body,'kg-theme-channel-title','选择充值方式',left,h/2-108,18,gold,180,30);
 var typeView=c.typeList.parent.parent;typeView.active=true;typeView.parent=body;place(typeView,left,h/2-153,176,h-202);typeView.setAnchorPoint(.5,1);hideSprite(typeView);var tv=typeView.getComponent(cc.ScrollView);if(tv){tv.horizontal=false;tv.vertical=true;tv.verticalScrollBar=null;}
 var typeMask=c.typeList.parent;place(typeMask,0,0,176,h-202);typeMask.setAnchorPoint(.5,1);place(c.typeList,0,0,176,h-202);c.typeList.setAnchorPoint(.5,1);
 c.infoView.parent=body;place(c.infoView,128,h/2-104,contentWidth,h-144);c.infoView.setAnchorPoint(.5,1);
 var back=root.getChildByName('back');if(back){back.parent=body;close(back);back.setPosition(w/2-52,h/2-45);}
 var record=root.getChildByName('record');if(record){record.parent=body;place(record,-w/2+118,h/2-44,180,44);button(record,'充值记录','secondary');}
 text(body,'kg-theme-preview-note','请选择渠道与金额后确认',128,-h/2+80,18,muted,contentWidth-24,26);
 root._kgLandscapeWindow={kind:'recharge',body:body,component:c};refreshRecharge(root);
}
exports.rechargeAgentRect=function(infoView,well){
 var inset=28,topLeft=infoView.convertToNodeSpaceAR(well.convertToWorldSpaceAR(cc.v2(-well.width/2+inset,well.height/2-inset))),bottomRight=infoView.convertToNodeSpaceAR(well.convertToWorldSpaceAR(cc.v2(well.width/2-inset,-well.height/2+inset)));
 return {x:(topLeft.x+bottomRight.x)/2,y:topLeft.y,width:bottomRight.x-topLeft.x,height:topLeft.y-bottomRight.y};
};
function refreshRecharge(root){
 var s=root._kgLandscapeWindow,c=s.component;
 var note=s.body&&s.body.getChildByName('kg-theme-preview-note');if(note){note.active=c.showType!==c.agentTradeTabIndex;note.getComponent(cc.Label).string='请选择渠道与金额后确认';}
 c.typeList.children.filter(function(n){return n.active;}).forEach(function(n,i){var legacyCaption=n.getChildByName('Label');if(legacyCaption)legacyCaption.active=false;var titleNode=n.getChildByName('kg-theme-channel-label'),selected=n.getChildByName('sel');if(titleNode){if(n._kgChannelLabel)titleNode.getComponent(cc.Label).string=n._kgChannelLabel;titleNode.color=color(selected&&selected.active&&selected.opacity>128?ink:gold);}place(n,0,-i*62,152,48);n.setAnchorPoint(.5,1);exports.paint(n,'secondary');
  ['bg','sel'].forEach(function(name){var a=n.getChildByName(name);if(!a)return;place(a,0,-24,152,48);exports.paint(a,name==='sel'?'selected':'secondary');});
  var isSelected=c.typeList.children.indexOf(n)===c.showType,sel=n.getChildByName('sel');
  if(sel){sel.stopAllActions&&sel.stopAllActions();sel.active=isSelected;sel.scaleX=1;sel.scaleY=1;sel.opacity=isSelected?255:0;}
  text(n,'kg-theme-channel-label',n._kgChannelLabel||(n.name==='AgentTradeTab'?'专享闪充':'充值通道'),0,-24,20,isSelected?ink:gold,136,38);
  // Portrait replacement surfaces are redundant under the landscape skin.
  ['bg','sel'].forEach(function(name){var face=n.getChildByName(name),surface=face&&face.getChildByName('kg-entry-surface');if(surface)surface.active=false;});
 });
 c.typeList.height=Math.max(232,c.typeList.children.filter(function(n){return n.active;}).length*62);
 c.infoView.children.forEach(function(item){
  if(item.name==='AgentTrade'){var bounds=exports.rechargeAgentRect(c.infoView,s.body.getChildByName('kg-theme-recharge-content-well'));place(item,bounds.x,bounds.y,bounds.width,bounds.height);item.setAnchorPoint(.5,1);if(c.agentTradePanel&&c.agentTradePanel.view.reflow)c.agentTradePanel.view.reflow(bounds.width,bounds.height);return;}
  var liveScroll=item.getComponent(cc.ScrollView),liveContent=liveScroll.content;
  layoutChannels(liveContent,item,c);
  if(item._kgReflowId===item.uuid){layoutOfficialForm(liveContent,c.infoView.height);return;}item._kgReflowId=item.uuid;place(item,0,0,c.infoView.width,c.infoView.height);item.setAnchorPoint(.5,1);var scroll=item.getComponent(cc.ScrollView);scroll.horizontal=false;scroll.vertical=false;scroll.verticalScrollBar=null;
  var view=scroll.content.parent,content=scroll.content;place(view,0,0,c.infoView.width,c.infoView.height);view.setAnchorPoint(.5,1);place(content,0,0,c.infoView.width,c.infoView.height);content.setAnchorPoint(.5,1);
  content.children.filter(function(n){return n.name==='label';}).forEach(function(n){n.active=false;});
  var channels=content.getChildByName('channel');place(channels,0,0,700,64);channels.setAnchorPoint(.5,1);
  var tips=content.getChildByName('tips');place(tips,0,-58,690,44);tips.setAnchorPoint(.5,1);hideSprite(tips);var tl=tips.getChildByName('label');place(tl,0,-22,684,40);tl.setAnchorPoint(.5,.5);tl.getComponent(cc.Label).fontSize=18;tl.color=color(muted);
  var input=content.getChildByName('gold');place(input,0,-103,700,58);input.setAnchorPoint(.5,.5);input.children.filter(function(n){return n.name==='label';}).forEach(function(n){n.active=false;});
  text(input,'kg-theme-amount-caption','充值金额',-285,-13,22,gold,120,42);var edit=input.getChildByName('edit');place(edit,60,-13,470,54);edit.setAnchorPoint(.5,.5);var eb=edit.getComponent(cc.EditBox);eb.backgroundImage=null;eb.fontSize=25;eb.fontColor=color(white);eb.placeholderFontColor=color(muted);exports.paint(edit,'well');var bg=edit.getChildByName('BACKGROUND_SPRITE');if(bg)bg.active=false;
  text(input,'kg-theme-unit','元',310,-13,22,gold,35,40);
  var per=content.getChildByName('per');place(per,0,-180,700,122);per.children.forEach(amountItem);
  layoutOfficialForm(content,c.infoView.height);
 });
}
function layoutChannels(content,item,c){
 var channels=content.getChildByName('channel'),version=c._kgChannelsVersion||0;
 if(item._kgChannelVersion!==version||!item._kgChannelNodes){item._kgChannelVersion=version;item._kgChannelNodes=channels.children.filter(function(n){return n.active;});item._kgChannelPage=0;}
 var list=item._kgChannelNodes,page=item._kgChannelPage||0,max=Math.max(0,Math.ceil(list.length/3)-1);page=Math.min(page,max);item._kgChannelPage=page;
 list.forEach(function(n,i){n.active=Math.floor(i/3)===page;place(n,(i%3-1)*180,-28,160,52);
  var current=n.getChildByName('sel'),caption=n.getChildByName('name');caption.color=color(current.active?ink:gold);if(n._kgChannelPaintId===n.uuid)return;n._kgChannelPaintId=n.uuid;
  var btn=n.getChildByName('btn');place(btn,0,0,160,52);exports.paint(btn,'secondary');btn.getComponent(cc.Button).transition=cc.Button.Transition.NONE;
  var sel=n.getChildByName('sel');place(sel,0,0,160,52);exports.paint(sel,'selected');var name=n.getChildByName('name'),num=n.getChildByName('num');place(name,0,0,146,46);name.getComponent(cc.Label).fontSize=21;name.color=color(gold);num.active=false;
 });
 [-1,1].forEach(function(dir){var n=node(content,dir<0?'kg-theme-channel-prev':'kg-theme-channel-next');n.active=max>0;place(n,dir*330,-28,42,44);if(!n._kgPagerBound){n._kgPagerBound=true;n.addComponent(cc.Button);button(n,dir<0?'‹':'›','secondary');n.on('click',function(){var last=Math.max(0,Math.ceil(item._kgChannelNodes.length/3)-1);item._kgChannelPage=Math.max(0,Math.min(last,(item._kgChannelPage||0)+dir));layoutChannels(content,item,c);});}n.getComponent(cc.Button).interactable=dir<0?page>0:page<max;});
}
function sign(root){
 var c=owner(root),body=root.getChildByName('box'),p=exports.plan('sign');shell(root,body,'每日签到',p);
 var old=body.getChildByName('title');if(old)old.active=false;var closeNode=body.getChildByName('close2');if(closeNode){close(closeNode);closeNode.setPosition(513,235);}
 var scroll=c.signList.parent.parent;place(scroll,0,3,1010,270);scroll.setAnchorPoint(.5,.5);var sv=scroll.getComponent(cc.ScrollView);sv.horizontal=false;sv.vertical=false;sv.verticalScrollBar=null;
 place(c.signList.parent,0,0,1010,270);c.signList.parent.setAnchorPoint(.5,.5);place(c.signList,0,0,1010,270);c.signList.setAnchorPoint(.5,.5);
 var btn=c.signBtn.node;place(btn,0,-203,280,58);button(btn,null,'primary');labels(btn,function(l){place(l.node,0,0,260,50);l.fontSize=26;});
 text(body,'kg-theme-sign-hint','每日登录，领取签到奖励',0,172,21,muted,760,40);
 text(body,'kg-theme-sign-loading','正在获取签到奖励…',0,0,24,muted,700,50);
 root._kgLandscapeWindow={kind:'sign',body:body,component:c};refreshSign(root);
}
function refreshSign(root){
 var s=root._kgLandscapeWindow,c=s.component,cells=exports.rewardCells(),loading=s.body.getChildByName('kg-theme-sign-loading');loading.active=!c.signList.children.some(function(n){return n.active;});
 c.signList.children.forEach(function(n,i){if(n._kgReflowId===n.uuid)return;n._kgReflowId=n.uuid;var p=cells[i];if(!p)return;place(n,p.x,p.y,p.width,p.height);
  var bg=n.getChildByName('bg');place(bg,0,0,p.width,p.height);exports.paint(bg,'well');var day=n.getChildByName('day');day.active=false;text(n,'kg-theme-day','第'+(i+1)+'天',0,77,23,gold,118,36);
  var reward=n.getChildByName('reward');place(reward,0,0);var icon=reward.getChildByName('icon');place(icon,0,13,58,60);var money=reward.getChildByName('money');place(money,0,-42,116,42);money.setAnchorPoint(.5,.5);money.color=color(gold);money.getComponent(cc.Label).fontSize=25;money.getComponent(cc.Label).horizontalAlign=cc.Label.HorizontalAlign.CENTER;
  var signed=n.getChildByName('sign');place(signed,0,-83,110,32);hideSprite(signed);signed.children.forEach(function(c){c.active=false;});text(signed,'kg-theme-claimed','已领取',0,0,18,muted,106,30);
  var cur=n.getChildByName('cur');place(cur,0,0,p.width,p.height);exports.paint(cur,'focus');
 });
}
function menu(root){
 var c=owner(root),body=c.list,p=exports.plan('menu');rootSize(root);var bg=root.getChildByName('bg');dim(bg);
 place(body,p.x,0,p.width,p.height);body.setAnchorPoint(.5,.5);exports.paint(body,'panel');title(body,'快捷菜单');newClose(body,root,151,220);
 body.getChildByName('music').active=false;var names=['name','id','gold','bank'],captions=['昵称','用户编号','可用金币','银行金币'];
 names.forEach(function(name,i){var n=body.getChildByName(name);place(n,0,137-i*76,286,62);n.setAnchorPoint(.5,.5);quietRow(n);var b=n.getComponent(cc.Button);if(b)b.transition=cc.Button.Transition.NONE;n.children.filter(function(x){return x.getComponent(cc.Sprite);}).forEach(function(x){x.active=false;});
  var l=n.getChildByName('des');place(l,0,-10,252,30);l.setAnchorPoint(.5,.5);systemLabel(l.getComponent(cc.Label),22);l.getComponent(cc.Label).horizontalAlign=cc.Label.HorizontalAlign.LEFT;l.color=color(white);
  text(n,'kg-theme-row-caption',captions[i],0,17,16,muted,252,24).getComponent(cc.Label).horizontalAlign=cc.Label.HorizontalAlign.LEFT;
  if(name==='music'){l.active=false;var state=n.getChildByName('state');state.active=true;place(state,104,0,32,32);state.setAnchorPoint(.5,.5);}
 });
 root._kgLandscapeWindow={kind:'menu',body:body,component:c};
}
function simple(root,kind){
 var c=owner(root),body=root.getChildByName('box')||root.getChildByName('bg'),p=exports.plan(kind);shell(root,body,kind==='setting'?'设置':'提示',p);
 ['title','txt-gg'].forEach(function(name){var old=body.getChildByName(name);if(old)old.active=false;});
 if(kind==='setting'){
  var rows=[body.getChildByName('kuang'),body.getChildByName('kuang2')];rows.forEach(function(n,i){place(n,0,83-i*108,660,76);n.setAnchorPoint(.5,.5);quietRow(n);var ls=n.children.filter(function(x){return x.getComponent(cc.Label);});ls.forEach(function(x,j){place(x,j?172:-190,0,j?100:180,44);x.setAnchorPoint(.5,.5);systemLabel(x.getComponent(cc.Label),26);});var arrow=n.getChildByName('arrow');if(arrow)art(arrow,270,0,28,18);var sw=n.getChildByName('switch');if(sw){place(sw,195,0);sw.scale=.7;}n.children.filter(function(x){return x.name==='yuyan';}).forEach(function(x){x.active=false;});});
  var quit=body.getChildByName('quit');place(quit,-180,-156,270,58);button(quit,'退出登录','secondary');var btns=body.getChildByName('btns');place(btns,180,-156,270,58);var sure=btns.getChildByName('sure');place(sure,0,0,270,58);button(sure,'确定','primary');var closeBtn=body.getChildByName('sure');close(closeBtn);closeBtn.setPosition(403,200);
 }else{
  exports.paintDialog(body,'panel');var plaque=body.getChildByName('kg-theme-header-plaque')||body.getChildByName('kg-theme-header-band');if(plaque)plaque.active=false;var heading=body.getChildByName('kg-theme-heading');place(heading,0,112,540,42);
  var content=body.getChildByName('contant');place(content,0,20,556,100);content.getComponent(cc.Label).fontSize=25;content.getComponent(cc.Label).lineHeight=36;content.getComponent(cc.Label).overflow=cc.Label.Overflow.SHRINK;content.getComponent(cc.Label).horizontalAlign=cc.Label.HorizontalAlign.CENTER;content.getComponent(cc.Label).verticalAlign=cc.Label.VerticalAlign.CENTER;content.setContentSize(556,100);
  var btns=body.getChildByName('btns');place(btns,0,-102,556,54);btns.children.forEach(function(n,i){place(n,n.name==='sure'?145:-145,0,252,52);button(n,n.name==='sure'?'确定':'取消',n.name==='sure'?'primary':'secondary');exports.paintDialog(n,n.name==='sure'?'primary':'secondary');});
  var src=body.getChildByName('title');if(src&&src.getComponent(cc.Label))root._kgTitleSource=src.getComponent(cc.Label);
 }
 root._kgLandscapeWindow={kind:kind,body:body,component:c};
}
function art(n,x,y,w,h){place(n,x,y,w,h);var s=n.getComponent(cc.Sprite);if(s)s.sizeMode=cc.Sprite.SizeMode.CUSTOM;}
function systemLabel(l,size){l.node.active=true;l.font=null;l.font=null;l.fontFamily='Arial';l.fontSize=size;l.lineHeight=size+8;l.overflow=cc.Label.Overflow.SHRINK;l.node.color=color(gold);}
function newBody(root,kind,caption){
 rootSize(root);var p=exports.plan(kind),body=box(root,'kg-theme-'+kind+'-shell',0,0,p.width,p.height,'panel');title(body,caption);return body;
}
function popup(pop){
 clean(pop);pop.setPosition(0,0);pop.setContentSize(1346,756);var mask=pop.getChildByName('mask');if(mask)dim(mask);
 var b=pop.getChildByName('New Node');if(!b)return;place(b,0,0,560,300);exports.paint(b,'panel');var nested=b.getChildByName('box2');if(nested)nested.active=false;
 var x=b.getChildByName('close2');if(x){close(x);x.setPosition(237,108);}
 var ds=b.children.filter(function(n){return n.name==='des';});ds.forEach(function(n,i){place(n,0,i?-20:85,420,42);n.getComponent(cc.Label).fontSize=i?22:29;n.color=color(gold);});
 var icon=b.getChildByName('icon');if(icon)art(icon,-105,-65,46,48);var money=b.getChildByName('money');if(money){place(money,35,-65,220,52);money.setAnchorPoint(.5,.5);money.getComponent(cc.Label).fontSize=40;money.color=color(gold);}
 pop.setSiblingIndex(pop.parent.childrenCount-1);
}
function feed(scroll,body,x,y,w,h){
 var host=scroll.node;host.parent=body;place(host,x,y,w,h);host.setAnchorPoint(.5,.5);scroll.vertical=false;scroll.horizontal=false;scroll.verticalScrollBar=null;
 var bar=host.getChildByName('scrollBar');if(bar)bar.active=false;var view=scroll.content.parent;place(view,0,0,w,h);view.setAnchorPoint(.5,.5);clean(scroll.content);scroll.content.setAnchorPoint(.5,1);scroll.content.setPosition(0,h/2);scroll.content.width=w;
 scroll.content._kgFeedWidth=w;
}
function refreshFeed(scroll){
 var w=scroll.content._kgFeedWidth||350;scroll.content.children.forEach(function(n){
  var a=n.getChildByName('id'),b=n.getChildByName('label');if(a){a.setAnchorPoint(.5,.5);place(a,-w*.25,0,w*.52,36);var l=a.getComponent(cc.Label);l.font=null;l.fontFamily='Arial';l.fontSize=18;l.lineHeight=30;l.overflow=cc.Label.Overflow.SHRINK;a.color=color(muted);}
  if(b){b.setAnchorPoint(.5,.5);place(b,w*.22,0,w*.32,36);var l=b.getComponent(cc.Label);l.font=null;l.fontFamily='Arial';l.fontSize=19;l.lineHeight=30;l.overflow=cc.Label.Overflow.SHRINK;b.color=color(gold);}
  n.children.filter(function(x){return x.getComponent(cc.Sprite);}).forEach(function(x){x.active=false;});
 });
}
function magnata(root){
 var c=owner(root),body=newBody(root,'magnata','首充转盘'),original=c.zhuanpan.parent,back=c.list.getChildByName('menu').getChildByName('btnBack');
 var sourceTop=c.money1.node.parent,rich=sourceTop.getComponentsInChildren(cc.RichText)[0];
 root.children.slice().forEach(function(n){if(n!==body&&n!==c.popTip)n.active=false;});var backdrop=node(root,'kg-theme-backdrop');backdrop.setSiblingIndex(0);dim(backdrop);
 var stage=node(body,'kg-theme-wheel-stage');place(stage,-270,-5,450,450);
 [c.bglight,c.light1,c.light2,c.zhuanpan].forEach(function(n,i){n.parent=stage;art(n,0,0,i===0?460:i===3?420:455,i===0?460:i===3?420:455);});
 if(wheelTexture){hideSprite(c.zhuanpan);c.zhuanpan.children.forEach(function(n){var l=n.getComponent(cc.Label);if(l){n.setPosition(n.x*.89,n.y*.89);l.fontSize=34;l.lineHeight=42;n.setContentSize(92,48);l.overflow=cc.Label.Overflow.SHRINK;}});var face=node(c.zhuanpan,'kg-theme-wheel-face');face.setSiblingIndex(0);place(face,0,0,420,420);face.angle=-22.5;var fs=face.addComponent(cc.Sprite);fs.sizeMode=cc.Sprite.SizeMode.CUSTOM;fs.spriteFrame=new cc.SpriteFrame(wheelTexture);c.bglight.opacity=70;c.light1.opacity=90;c.light2.opacity=90;}
 var pointer=original.getChildByName('pointer');if(pointer){pointer.parent=stage;pointer.active=true;art(pointer,0,220,88,52);}var needle=node(stage,'kg-theme-wheel-pointer');place(needle,0,205,28,40);var pg=needle.getComponent(cc.Graphics)||needle.addComponent(cc.Graphics);pg.clear();pg.fillColor=cc.color(102,56,12);pg.moveTo(-14,10);pg.lineTo(14,10);pg.lineTo(0,-25);pg.close();pg.fill();pg.fillColor=cc.color(248,193,59);pg.moveTo(-10,8);pg.lineTo(10,8);pg.lineTo(0,-20);pg.close();pg.fill();pg.fillColor=cc.color(255,242,174);pg.moveTo(-7,6);pg.lineTo(0,6);pg.lineTo(0,-14);pg.close();pg.fill();
 needle.setSiblingIndex(stage.childrenCount-1);c.spinBtn.node.parent=stage;place(c.spinBtn.node,0,0,154,78);c.count.node.parent=body;button(c.spinBtn.node,'开始转动','primary');
 box(body,'kg-theme-turn-info',260,-5,450,462,'well');text(body,'kg-theme-turn-caption','首充金额',140,171,22,muted,140,40);c.money1.node.parent=body;place(c.money1.node,310,171,150,42);c.money1.node.setAnchorPoint(.5,.5);systemLabel(c.money1,28);
 c.btn.parent=body;place(c.btn,405,171,132,44);button(c.btn,'去充值','primary');
 text(body,'kg-theme-turn-count-title','剩余次数',140,116,22,muted,140,36);c.count.node.parent=body;place(c.count.node,310,116,150,36);c.count.node.setSiblingIndex(body.childrenCount-1);systemLabel(c.count,27);
 if(rich){rich.node.parent=body;rich.node.setAnchorPoint(.5,.5);place(rich.node,260,33,360,100);rich.maxWidth=360;rich.fontSize=17;rich.lineHeight=24;}
 text(body,'kg-theme-turn-record','获奖记录',260,-25,22,gold,380,36);quietRow(box(body,'kg-theme-turn-record-well',260,-143,350,142,'well'));feed(c.rollNode,body,260,-143,310,92);
 c.tip.parent=body;place(c.tip,-270,-260,470,38);c.tip.getComponent(cc.Label).fontSize=19;c.tip.color=color(gold);
 back.parent=body;close(back);back.setPosition(520,270);c.list.active=false;popup(c.popTip);root._kgLandscapeWindow={kind:'magnata',body:body,component:c};
}
function egg(root){
 var c=owner(root),body=newBody(root,'egg','累计充值 · 金蛋好礼'),oldTop=root.getChildByName('top');
 root.children.slice().forEach(function(n){if(n!==body&&n!==c.popTip)n.active=false;});var mask=root.getChildByName('mask');mask.active=true;dim(mask);mask.setSiblingIndex(0);
 box(body,'kg-theme-egg-stage',-155,-20,732,458,'well');c.eggNode.parent=body;c.eggNode.active=true;place(c.eggNode,-40,-25,720,400);
 c.eggNode.children.forEach(function(n,i){var cell=exports.eggCells()[i];place(n,cell.x,cell.y,172,184);var e=n.getChildByName('egg');art(e,0,0,170,164);var glow=n.getChildByName('light');art(glow,0,18,170,170);var win=n.getChildByName('win');place(win,0,0);var broken=win.getChildByName('egg2');art(broken,0,0,170,164);var money=win.getChildByName('money');place(money,0,40,148,42);money.getComponent(cc.Label).fontSize=26;});
 box(body,'kg-theme-egg-info',355,-20,300,458,'well');text(body,'kg-theme-egg-progress-title','充值进度',355,162,22,gold,220,32);
 c.rechargeBar.node.parent=body;art(c.rechargeBar.node,355,120,216,20);c.rechargeBar.totalLength=216;var bar=c.rechargeBar.barSprite.node;art(bar,-108,0,216,18);bar.setAnchorPoint(0,.5);
 c.rechargeCount.node.parent=body;place(c.rechargeCount.node,355,85,220,32);c.rechargeCount.node.setAnchorPoint(.5,.5);c.rechargeCount.fontSize=23;c.rechargeCount.node.color=color(gold);
 c.goldDes.node.parent=body;place(c.goldDes.node,355,32,216,70);c.goldDes.node.setAnchorPoint(.5,.5);c.goldDes.maxWidth=216;c.goldDes.fontSize=17;c.goldDes.lineHeight=23;
 text(body,'kg-theme-egg-times-title','剩余敲蛋次数',355,-28,21,gold,220,32);c.count.node.parent=body;place(c.count.node,355,-65,160,38);c.count.node.setAnchorPoint(.5,.5);systemLabel(c.count,30);
 c.resetTime.node.parent=body;place(c.resetTime.node,355,-101,220,28);c.resetTime.node.setAnchorPoint(.5,.5);c.resetTime.fontSize=18;
 text(body,'kg-theme-egg-record-title','获奖记录',355,-133,20,gold,220,30);feed(c.rollNode,body,355,-184,210,68);
 c.closebtn.node.parent=body;close(c.closebtn.node);c.closebtn.node.setPosition(520,270);oldTop.active=false;popup(c.popTip);root._kgLandscapeWindow={kind:'egg',body:body,component:c};
}
function exitProfile(root,c){
 var host=root.parent&&root.parent.parent,hall=host&&host.getComponents(cc.Component).filter(function(x){return typeof x.pageClick==='function';})[0];
 if(hall){if(c.stopMonitoring)c.stopMonitoring();hall.pageClick(null,0,false);}else if(c.closeClick)c.closeClick();else c.close();
}
function profile(root){
 var c=owner(root),body=newBody(root,'profile','个人中心'),top=root.getChildByName('topinfo'),mid=root.getChildByName('mid'),setting=root.getChildByName('btn'),language=root.getChildByName('language'),languageVisible=language.active;
 root.children.slice().forEach(function(n){if(n!==body&&n!==c.popTip)n.active=false;});var bg=root.getChildByName('bg');bg.active=true;bg.children.forEach(function(n){n.active=false;});dim(bg);bg.setSiblingIndex(0);
 box(body,'kg-theme-profile-card',-345,-12,310,460,'well');top.parent=body;top.active=true;place(top,-345,0,300,430);top.children.filter(function(n){return n.name==='bg'||n.name==='kuang2';}).forEach(function(n){n.active=false;});
 var head=c.head.parent;place(head,0,126,120,120);art(c.head,0,0,120,120);var avatar=top.getChildByName('avatarframe_v_6');if(avatar){place(avatar,0,126);avatar.scale=.78;}
 var name=c.nickname.node.parent,id=c.id.node.parent;place(name,0,-12,286,48);place(id,0,-64,286,42);place(c.nickname.node,-42,0,148,38);c.nickname.node.setAnchorPoint(.5,.5);c.nickname.fontSize=21;c.nickname.lineHeight=27;c.nickname.enableWrapText=false;c.nickname.overflow=cc.Label.Overflow.CLAMP;c.nickname.node.setContentSize(148,38);c.nickname.node.color=color(white);place(c.id.node,-42,0,148,36);c.id.node.setAnchorPoint(.5,.5);c.id.fontSize=18;c.id.lineHeight=24;c.id.enableWrapText=false;c.id.overflow=cc.Label.Overflow.CLAMP;c.id.node.setContentSize(148,36);c.id.node.color=color(muted);
 var edit=name.getChildByName('edit'),copy=id.getChildByName('copy');place(edit,88,0,76,42);edit.setAnchorPoint(.5,.5);button(edit,'编辑','secondary');edit.getChildByName('kg-theme-action-title').getComponent(cc.Label).fontSize=18;place(copy,88,0,76,42);copy.setAnchorPoint(.5,.5);button(copy,'复制','secondary');copy.getChildByName('kg-theme-action-title').getComponent(cc.Label).fontSize=18;
 mid.parent=body;mid.active=true;place(mid,-345,-172,280,120);mid.children.forEach(function(n,i){place(n,0,30-i*60,274,52);var face=n.getChildByName('bg');art(face,0,0,274,52);exports.paint(face,'secondary');var icon=face.children.filter(function(x){return x.getComponent(cc.Sprite)&&x!==c.gold.node&&x!==c.bank.node;})[0];if(icon)art(icon,-102,0,30,32);});
 [c.gold,c.bank].forEach(function(l){place(l.node,17,0,180,36);l.node.setAnchorPoint(.5,.5);l.fontSize=23;l.lineHeight=29;l.enableWrapText=false;l.overflow=cc.Label.Overflow.CLAMP;l.node.setContentSize(180,36);l.node.color=color(gold);});
 c.list.parent=body;c.list.active=true;place(c.list,185,-5,670,470);c.list.setAnchorPoint(.5,.5);
 c.muisc.active=false;c.list.children.filter(function(n){return n.getComponent(cc.Button);}).forEach(function(n){place(n,0,0,310,92);exports.paint(n,'secondary');n.getComponent(cc.Button).transition=cc.Button.Transition.COLOR;var icon=n.getChildByName('Profile');if(icon)icon.active=false;var label=n.getChildByName('des');if(label){place(label,-10,10,226,40);label.setAnchorPoint(.5,.5);label.getComponent(cc.Label).fontSize=22;label.getComponent(cc.Label).string=label.getComponent(cc.Label).string.replace('充值兑换记录','充值记录');label.color=color(white);}var arrow=n.getChildByName('jiantou');if(arrow&&arrow.getComponent(cc.Sprite))art(arrow,133,0,10,17);var sw=n.getChildByName('switch');if(sw){place(sw,91,-14);sw.scale=.55;}var time=n.getChildByName('time');if(time){place(time,45,-24,110,28);time.getComponent(cc.Label).fontSize=17;}});
 c.version.node.parent=body;place(c.version.node,185,-245,670,28);c.version.fontSize=16;c.version.node.color=color(muted);
 setting.parent=body;setting.active=true;place(setting,443,270,84,40);button(setting,'设置','secondary');language.parent=body;language.active=languageVisible;place(language,345,270,84,40);button(language,'语言','secondary');
 var closeBtn=newClose(body,root,520,270);closeBtn.off('click');closeBtn.on('click',function(){exitProfile(root,c);});exports.paint(c.popTip,'well');root._kgLandscapeWindow={kind:'profile',body:body,component:c};refreshProfile(root);
}
exports.profileName=function(value){var text=String(value||''),chars=Array.from(text),units=function(c){return c.codePointAt(0)>255?1:.56;},total=chars.reduce(function(n,c){return n+units(c);},0);if(total<=7.8)return text;var used=0,out=[];chars.some(function(c){if(used+units(c)>6.8)return true;used+=units(c);out.push(c);return false;});return out.join('')+'…';};
function refreshProfile(root){
 var c=root._kgLandscapeWindow.component;if(c.nickname.string!==c.nickname._kgDisplayName)c.nickname._kgFullName=c.nickname.string;var display=exports.profileName(c.nickname._kgFullName||c.nickname.string);c.nickname._kgDisplayName=display;c.nickname.string=display;var nodes=c.list.children.filter(function(n){return n.active&&n.getComponent(cc.Button);});nodes.forEach(function(n,i){place(n,nodes.length%2&&i===nodes.length-1?0:(i%2)*330-165,156-Math.floor(i/2)*110,310,92);});
}

function field(edit,x,y,w,h){place(edit.node,x,y,w,h);edit.node.setAnchorPoint(.5,.5);edit.backgroundImage=null;edit.fontSize=24;edit.fontColor=color(white);edit.placeholderFontColor=color(muted);var bg=edit.node.getChildByName('BACKGROUND_SPRITE');if(bg)bg.active=false;quietRow(edit.node);}
function wallet(root){
 var c=owner(root),body=newBody(root,'wallet','钱包');root.children.slice().forEach(function(n){if(n!==body)n.active=false;});var bg=node(root,'kg-theme-backdrop');dim(bg);bg.setSiblingIndex(0);
 box(body,'kg-theme-wallet-balances',-350,-12,300,444,'well');text(body,'kg-theme-wallet-caption','可用金币',-350,121,22,muted,220,36);text(body,'kg-theme-bank-caption','银行金币',-350,-44,22,muted,220,36);
 [c.goldCount,c.bankCount].forEach(function(l,i){l.node.parent=body;place(l.node,-350,i?-96:67,218,54);l.node.setAnchorPoint(.5,.5);systemLabel(l,34);l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;});
 c.typeList.parent=body;c.typeList.active=true;place(c.typeList,140,164,650,60);c.typeList.children.forEach(function(n,i){if(i>1){n.active=false;return;}n.active=true;place(n,i?165:-165,0,270,56);n.setAnchorPoint(.5,.5);button(n,i?'取出金币':'存入银行','secondary');var sel=n.getChildByName('sel');place(sel,0,0,270,56);exports.paint(sel,'selected');sel.setSiblingIndex(0);});
 c.infoView.parent=body;c.infoView.active=true;place(c.infoView,140,-40,650,340);hideSprite(c.infoView);
 c.infoView.children.slice(0,2).forEach(function(n,i){place(n,0,0,650,340);['midk','playerbg'].forEach(function(k){n.getChildByName(k).active=false;});var save=n.getChildByName('save');place(save,0,92,600,64);hideSprite(save);save.getComponent(cc.Label).enabled=false;text(save,'kg-theme-amount-caption',i?'取出金额':'存入金额',-232,0,22,gold,130,44);var edit=save.getChildByName('edit').getComponent(cc.EditBox);field(edit,72,0,400,58);edit.placeholder='请输入金币数量';
  var slider=n.getChildByName('huadong');place(slider,0,2,560,24);var back=slider.getChildByName('Background');place(back,0,0,560,10);exports.paint(back,'secondary');var handle=slider.getChildByName('Handle');art(handle,0,0,32,32);exports.paint(handle,'primary');
  var per=n.getChildByName('per');place(per,0,-66,600,54);per.children.forEach(function(btn,j){place(btn,(j-2)*119,0,108,46);button(btn,j===4?'全部':null,'secondary');if(j<4){var l=btn.children[0].getComponent(cc.Label);place(l.node,0,0,90,38);l.node.setAnchorPoint(.5,.5);systemLabel(l,22);}});
  var sure=n.getChildByName('sure');place(sure,0,-150,250,58);button(sure,i?'确认取出':'确认存入','primary');
 });
 text(body,'kg-theme-wallet-note','银行存取仅在账户内转移金币',140,-250,18,muted,650,32);newClose(body,root,520,270).off('click');body.getChildByName('kg-theme-close').on('click',function(){exitProfile(root,c);});root._kgLandscapeWindow={kind:'wallet',body:body,component:c};
}
function records(root){
 var c=owner(root),body=newBody(root,'records','充值记录');root.children.slice().forEach(function(n){if(n!==body)n.active=false;});var bg=node(root,'kg-theme-backdrop');dim(bg);bg.setSiblingIndex(0);c.typeList.active=false;c.infoView.parent=body;c.infoView.active=true;place(c.infoView,0,-20,960,420);hideSprite(c.infoView);
 var pane=c.infoView.children[0];place(pane,0,0,960,420);var sv=pane.getChildByName('list').getComponent(cc.ScrollView);hideSprite(sv.node);place(sv.node,0,0,960,330);sv.node.setAnchorPoint(.5,.5);sv.vertical=true;sv.horizontal=false;sv.verticalScrollBar=null;var bar=sv.node.getChildByName('scrollBar');if(bar)bar.active=false;var oldtitle=sv.node.getChildByName('title');if(oldtitle)oldtitle.active=false;
 var view=sv.content.parent;place(view,0,0,960,300);view.setAnchorPoint(.5,.5);place(sv.content,0,150,960,300);sv.content.setAnchorPoint(.5,1);
 ['时间','订单号','金额','状态'].forEach(function(v,i){text(body,'kg-theme-record-column-'+i,v,[-335,-40,245,390][i],177,22,gold,[240,310,120,130][i],40);});
 var no=pane.getChildByName('nodata');place(no,0,0,600,100);no.setAnchorPoint(.5,.5);systemLabel(no.getComponent(cc.Label),26);no.getComponent(cc.Label).string='暂无充值记录';no.children.forEach(function(n){n.active=false;});
 ['pre','next'].forEach(function(k,i){var n=pane.getChildByName(k);place(n,i?180:-180,-218,144,46);button(n,i?'下一页':'上一页','secondary');});var count=pane.getChildByName('page_count');place(count,0,-218,150,40);count.setAnchorPoint(.5,.5);systemLabel(count.getComponent(cc.Label),22);newClose(body,root,520,270);root._kgLandscapeWindow={kind:'records',body:body,component:c};refreshRecords(root);
}
function refreshRecords(root){var pane=root._kgLandscapeWindow.component.infoView.children[0],sv=pane.getChildByName('list').getComponent(cc.ScrollView);sv.content.height=Math.max(300,sv.content.children.filter(function(n){return n.active;}).length*60);sv.content.children.forEach(function(n,i){place(n,0,-30-i*60,960,56);n.setAnchorPoint(.5,.5);hideSprite(n);var bg=n.getChildByName('bg');if(bg){place(bg,0,0,960,56);quietRow(bg);}['time','order','gold','state'].forEach(function(k,j){var t=n.getChildByName(k);place(t,[-335,-40,245,390][j],0,[240,310,120,130][j],44);t.setAnchorPoint(.5,.5);systemLabel(t.getComponent(cc.Label),20);});});}
function login(root){
 var c=owner(root);rootSize(root);root.children.forEach(function(n){n.active=false;});var body=node(root,'kg-theme-login-stage');place(body,0,0,1346,756);require('./LandscapeViewport').cover(body);if(stageTexture){var scene=node(body,'kg-theme-scene-art'),view=require('./LandscapeViewport').current();place(scene,0,0,view.width,view.width*stageTexture.height/stageTexture.width);var backgroundSprite=scene.addComponent(cc.Sprite);backgroundSprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;backgroundSprite.spriteFrame=new cc.SpriteFrame(stageTexture);}
 var hero=node(body,'kg-theme-login-hero');place(hero,0,65,900,380);text(hero,'kg-theme-login-suits','♠    ♦    ♣',0,123,42,gold,600,65);var brand=text(hero,'kg-theme-login-brand','KG',0,22,144,gold,600,170);var shadow=brand.addComponent(cc.LabelShadow);shadow.color=cc.color(55,26,5,230);shadow.offset=cc.v2(3,-5);shadow.blur=5;text(hero,'kg-theme-login-subtitle','游 戏 大 厅',0,-90,42,gold,600,70);
 var form=box(body,'kg-theme-login-form',0,0,960,560,'panel');title(form,'账号登录');form.active=false;
 c.loginTypeNode.parent=form;place(c.loginTypeNode,0,145,600,56);hideSprite(c.loginTypeNode);c.loginTypeNode.children.forEach(function(n,i){place(n,i?160:-160,0,270,50);button(n,i?'验证码登录':'密码登录','secondary');var sel=n.getChildByName('sel');sel.children.forEach(function(x){x.active=false;});place(sel,0,0,270,50);exports.paint(sel,'selected');sel.setSiblingIndex(0);});
 c.allEdit.parent=form;place(c.allEdit,0,0,700,210);[c.phone,c.password,c.code].forEach(function(e,i){var row=e.node.parent;place(row,0,i?-60:35,600,64);row.children.forEach(function(n){if(n!==e.node&&n.name!=='reset'&&n.name!=='eye'&&n.name!=='getcode')n.active=false;});field(e,0,0,i===2?420:580,62);if(i===2)e.node.x=-80;});c.phone.placeholder='请输入手机号';c.password.placeholder='请输入密码';c.code.placeholder='请输入验证码';
 var reset=c.password.node.parent.getChildByName('reset');place(reset,190,-61,180,52);button(reset,'忘记密码','secondary');reset.getChildByName('kg-theme-action-title').getComponent(cc.Label).fontSize=18;var eye=c.password.node.parent.getChildByName('eye');place(eye,252,0,42,34);eye.children.forEach(function(n){hideSprite(n);});text(eye,'kg-theme-eye-label','显示',0,0,16,gold,42,28);place(c.getCode.node,222,0,128,48);button(c.getCode.node,null,'secondary');var gl=c.getCode.node.children[0].getComponent(cc.Label);if(gl){place(gl.node,0,0,110,40);gl.node.setAnchorPoint(.5,.5);systemLabel(gl,20);}
 c.loginBtn.parent=form;place(c.loginBtn,0,-195,360,66);button(c.loginBtn,'登录游戏','primary');c.loginBtn.children.filter(function(n){return n.getComponent(sp.Skeleton);}).forEach(function(n){n.active=false;});
 var back=node(form,'kg-theme-login-back');place(back,-386,220,112,58);back.addComponent(cc.Button);button(back,'返回','secondary');back.getChildByName('kg-theme-action-title').getComponent(cc.Label).fontSize=19;back.on('click',function(){form.active=false;hero.active=true;place(hero,0,65,900,380);c.guestLoginBtn.active=true;account.active=true;});
 c.guestLoginBtn.parent=body;place(c.guestLoginBtn,-210,-249,320,76);button(c.guestLoginBtn,'游客登录','secondary');var account=node(body,'kg-theme-account-entry');place(account,210,-249,320,76);account.addComponent(cc.Button);button(account,'账号登录','primary');account.on('click',function(){if(!c.loginBtn.active)return;hero.active=false;form.active=true;c.guestLoginBtn.active=false;account.active=false;});
 c.loading.node.parent=body;place(c.loading.node,0,-288,660,16);exports.paint(c.loading.node,'secondary');c.loading.totalLength=660;var lb=c.loading.barSprite.node;place(lb,-330,0,660,12);lb.setAnchorPoint(0,.5);exports.paint(lb,'primary');lb.children.forEach(function(n){n.active=false;});c.loadingTip.node.parent=body;place(c.loadingTip.node,0,-330,900,34);systemLabel(c.loadingTip,22);c.version.node.parent=body;place(c.version.node,540,-350,210,28);systemLabel(c.version,15);c.version.string=c.version.string.replace(/^ver:/,'版本：');text(body,'kg-theme-login-health','适度游戏益脑 · 合理安排时间 · 享受健康生活',0,-350,17,muted,900,30);
 c.loadingAni.node.parent=body;c.loadingAni.node.active=false;c.pics.active=false;root._kgLandscapeWindow={kind:'login',body:body,component:c};
}

function notice(root){var c=owner(root),body=root.getChildByName('box');shell(root,body,'系统公告',exports.plan('notice'));body.children.forEach(function(n){if(n.name==='New Sprite'||n.name==='txt-gg')n.active=false;});var content=c.content.node;place(content,0,30,792,190);content.setAnchorPoint(.5,.5);systemLabel(c.content,30);c.content.lineHeight=46;content.color=color(white);var outline=content.getComponent(cc.LabelOutline);if(outline)outline.enabled=false;var btn=c.sureBtn.node;btn.parent=body;place(btn,0,-160,300,72);button(btn,'确定','primary');var groups=body.getChildByName('btns');if(groups)groups.active=false;var x=body.getChildByName('sure');if(x&&x!==btn){close(x);x.setPosition(426,192);}root._kgLandscapeWindow={kind:'notice',body:body,component:c};}
exports.apply=function(root,path){
 if(require('./LandscapeViewport').isSuspended())return false;
 var map={'prefab/recharge/Recharge':'recharge','prefab/hall/Sign':'sign','prefab/hall/MenuList':'menu','prefab/SysNotice':'notice','prefab/Setting':'setting','prefab/ConfirmBox':'confirm','prefab/hall/Magnata':'magnata','prefab/hall/Egg':'egg','prefab/hall/My':'profile','prefab/hall/Wallet':'wallet','prefab/login/Login':'login','prefab/recharge/RechargeRecord':'records'},kind=map[path];if(!kind)return false;
 if(kind==='notice')notice(root);else if(kind==='recharge')recharge(root);else if(kind==='sign')sign(root);else if(kind==='menu')menu(root);else if(kind==='magnata')magnata(root);else if(kind==='egg')egg(root);else if(kind==='profile')profile(root);else if(kind==='wallet')wallet(root);else if(kind==='login')login(root);else if(kind==='records')records(root);else simple(root,kind);
 root._kgThemeApplied=true;root._kgLandscapeWindow.component.schedule(function(){exports.refresh(root);},.15);return true;
};
function alignConfirm(s){if(s.kind!=='confirm')return;var buttons=s.body.getChildByName('btns').children.filter(function(n){return n.active;});buttons.forEach(function(n,i){n.x=buttons.length===1?0:(buttons[i].name==='sure'?145:-145);});}
exports.refresh=function(root){if(require('./LandscapeViewport').isSuspended())return;var s=root._kgLandscapeWindow;if(!s)return;alignConfirm(s);if(s.kind==='confirm'){var exit=/退出/.test(s.component.content.string||'');s.body.getChildByName('btns').children.forEach(function(n){var t=n.getChildByName('kg-theme-action-title');if(t)t.getComponent(cc.Label).string=exit?(n.name==='sure'?'退出游戏':'继续游戏'):(n.name==='sure'?'确定':'取消');});}if(s.kind==='recharge')refreshRecharge(root);if(s.kind==='sign')refreshSign(root);if(s.kind==='profile')refreshProfile(root);if(s.kind==='login'){var el=s.component.password.node.parent.getChildByName('eye').getChildByName('kg-theme-eye-label');if(el)el.getComponent(cc.Label).string=s.component.password.inputFlag===cc.EditBox.InputFlag.PASSWORD?'显示':'隐藏';s.component.loginTypeNode.children.forEach(function(n){var t=n.getChildByName('kg-theme-action-title');if(t)t.color=color(n.name===s.component.loginType?ink:gold);});}if(s.kind==='records')refreshRecords(root);if(s.kind==='wallet'){s.component.typeList.children.slice(0,2).forEach(function(n,i){var t=n.getChildByName('kg-theme-action-title');if(t)t.color=color(i===s.component.showType?ink:gold);});}if(s.kind==='magnata'||s.kind==='egg')refreshFeed(s.component.rollNode);if(root._kgTitleSource){s.body.getChildByName('kg-theme-heading').getComponent(cc.Label).string=root._kgTitleSource.string;}exports.activate(root);};
exports.activate=function(root){function visit(n){if(n._kgChromeRole&&n.activeInHierarchy&&(!n._kgPaintActive||n._kgPaintId!==n.uuid||n._kgPaintPasses<2)){exports.paint(n,n._kgChromeRole);n._kgPaintPasses=(n._kgPaintPasses||0)+1;}n.children.forEach(visit);}visit(root);};
exports.fit=function(root){
 if(require('./LandscapeViewport').isSuspended())return false;
 var s=root&&root._kgLandscapeWindow;if(!s)return false;alignConfirm(s);rootSize(root);require('./LandscapeViewport').apply();if(s.kind==='login')require('./LandscapeViewport').cover(s.body);s.body.stopAllActions();s.body.scale=1;s.body.opacity=255;s.body.setPosition(s.kind==='menu'?440:0,0);function redraw(n){if(n._kgChromeRole)exports.paint(n,n._kgChromeRole);n.children.forEach(redraw);}redraw(root);var backdrop=root.getChildByName('bg');if(backdrop&&backdrop!==s.body)dim(backdrop);var mask=root.getChildByName('mask');if(mask){mask.stopAllActions();dim(mask);}return true;
};
