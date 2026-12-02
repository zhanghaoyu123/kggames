/* Generated artwork and hierarchical navigation; the original catalog is retained. */
var enhancements=require('./LobbyEnhancements');
var categories=[
 {label:'电子游艺',x:-356,y:15,w:350,h:530,titleY:-204},
 {label:'多人游戏',x:-3,y:15,w:337,h:530,titleY:-204},
 {label:'棋牌游戏',x:341,y:141,w:334,h:276,titleY:33},
 {label:'捕鱼游戏',x:341,y:-126,w:334,h:246,titleY:-220}
];
exports.homeLayout=function(width){var art=width/1346;return {entryScale:art*.86,railX:width/2-84,railScale:1.12,activityX:-width/2+92};};
exports.initialState=function(){return {page:'home',category:null};};
exports.transition=function(state,action,index){
 if(action==='back'||action==='home')return exports.initialState();
 if(action==='category'&&typeof index==='number'&&index>=0&&index<4&&index%1===0)return {page:'category',category:index};
 return {page:state.page,category:state.category};
};
exports.activityLayout=function(count){var gap=count>1?Math.min(104,400/(count-1)):0,scale=count>=6?.60:count===5?.68:.74,ys=[];for(var i=0;i<count;i++)ys.push(20+(count-1)*gap/2-i*gap);return {scale:scale,ys:ys};};
function arrangeActivities(hall){var a=hall._wideActivities;if(!a)return;var visible=a.children.filter(function(n){return n.active;}),layout=exports.activityLayout(visible.length);a.scale=layout.scale;visible.forEach(function(n,i){widgets(n);n.setPosition(0,layout.ys[i]/layout.scale);});}
exports.grid=function(count){var cells=[];for(var i=0;i<count;i++)cells.push({x:-405+(i%4)*270,y:-120-Math.floor(i/4)*240});return cells;};
exports.blockedLayer=function(name){return /^prefab\/recharge\/Withdrawal(?:Comfirm|Info)?$/.test(name);};
function widgets(node){node.getComponents(cc.Widget).forEach(function(w){w.enabled=false;});}
function place(node,x,y,scale){if(!node)return;widgets(node);node.setPosition(x,y);node.scale=scale===undefined?1:scale;}
function panel(parent,name,x,y,w,h,fill,border,radius){
 var node=new cc.Node(name);parent.addChild(node);node.setPosition(x,y);node.setContentSize(w,h);
 var g=node.addComponent(cc.Graphics);g.fillColor=cc.color.apply(null,fill);g.strokeColor=cc.color.apply(null,border||[182,145,83]);
 g.lineWidth=2;g.roundRect(-w/2,-h/2,w,h,radius||12);g.fill();g.stroke();return node;
}
function text(parent,name,value,x,y,size,color){
 var node=new cc.Node(name);parent.addChild(node);node.setPosition(x,y-size*.2);
 var label=node.addComponent(cc.Label);label.string=value;label.fontSize=size;label.lineHeight=size+8;label.fontFamily='Arial';label.isBold=true;
 node.color=cc.color.apply(null,color||[255,233,181]);var outline=node.addComponent(cc.LabelOutline);outline.color=cc.color(43,28,19,230);outline.width=2;return node;
}
function sprite(parent,name,asset,x,y,w,h,quadrant){
 var node=new cc.Node(name);parent.addChild(node);node.setPosition(x,y);node.setContentSize(w,h);
 var image=node.addComponent(cc.Sprite);image.sizeMode=cc.Sprite.SizeMode.CUSTOM;
 cc.resources.load('texture/landscape-v2/'+asset,cc.Texture2D,function(error,texture){
  if(error||!cc.isValid(node))return;
  var regions=[[.045,.055,.40,.40],[.465,.17,.52,.19],[.01,.64,.48,.19],[.52,.53,.44,.36]];
  var region=asset==='icons'?[(quadrant%3)/3,Math.floor(quadrant/3)/2,1/3,1/2]:regions[quadrant];
  var rect=quadrant===undefined?cc.rect(0,0,texture.width,texture.height):cc.rect(region[0]*texture.width,region[1]*texture.height,region[2]*texture.width,region[3]*texture.height);
  image.spriteFrame=new cc.SpriteFrame(texture,rect);node.setContentSize(w,h);if(name==='native-wide-background')require('./LandscapeViewport').cover(node);
 });return node;
}
function entryMask(n,w,h){var mask=n.addComponent(cc.Mask);mask._updateGraphics=function(){var g=this._graphics;if(!g)return;var left=-w/2+2,right=w/2-2,bottom=-h/2+11,top=h/2+2;g.clear(false);g.moveTo(left+7,bottom);g.lineTo(right-7,bottom);g.bezierCurveTo(right,bottom,right,bottom,right,bottom+7);g.lineTo(right,top-55);g.bezierCurveTo(right,top-21,70,top-11,30,top-15);g.lineTo(23,top-18);g.lineTo(0,top);g.lineTo(-23,top-18);g.lineTo(-30,top-15);g.bezierCurveTo(-70,top-11,left,top-21,left,top-55);g.lineTo(left,bottom+7);g.bezierCurveTo(left,bottom,left,bottom,left+7,bottom);g.close();if(cc.game.renderType===cc.game.RENDER_TYPE_CANVAS)g.stroke();else g.fill();};mask._updateGraphics();}
exports.createHomeArtwork=function(parent){
 var root=new cc.Node('home-art');parent.addChild(root);root.setContentSize(1346,756);
 cc.resources.load('texture/landscape-v2/home',cc.Texture2D,function(error,texture){if(error||!cc.isValid(root))return;
  categories.forEach(function(c,index){var w=c.w+6,h=c.h+24,n=new cc.Node('entry-art-'+index);root.addChild(n);n.setPosition(c.x,c.y);n.setContentSize(w,h);var art=new cc.Node('art');n.addChild(art);art.setContentSize(w,h);var image=art.addComponent(cc.Sprite);image.sizeMode=cc.Sprite.SizeMode.CUSTOM;image.spriteFrame=new cc.SpriteFrame(texture,cc.rect((c.x-w/2+673)*texture.width/1346,(378-c.y-h/2)*texture.height/756,w*texture.width/1346,h*texture.height/756));
   // Creator 2.4.3 stencil follows the gold arch and gemstone rather than the crop rectangle.
   entryMask(n,w,h);});
 });return root;
};
function button(parent,name,title,x,y,w,h,callback,primary){
 var node=panel(parent,name,x,y,w,h,[18,25,40,primary?0:220],[0,0,0,0],9);
 if(primary)sprite(node,'gold-art','ui',0,0,w*1.05,h*1.25,2);
 else panel(node,'inset',0,0,w-4,h-4,[22,29,45,215],[180,144,85],9);
 text(node,'label',title,0,0,primary?28:22,primary?[74,43,16]:[255,232,182]);node.addComponent(cc.Button);node.on('click',callback);return node;
}
function back(parent,name,x,y,scale,callback){
 var node=new cc.Node(name);parent.addChild(node);node.setPosition(x,y);node.scale=scale||1;node.setContentSize(142,112);
 sprite(node,'back-art','ui',0,0,112,112,0);text(node,'back-label','返回',0,-60,16);node.addComponent(cc.Button);node.on('click',callback);return node;
}
function hallComponent(node){return node&&node.getComponents(cc.Component).filter(function(c){return c.gameList&&c.typeList;})[0];}
function themeSettings(node){
 if(node.name!=='prefab-Setting'||node._goldTheme)return;
 node._goldTheme=true;var box=node.getChildByName('box');if(!box)return;
 var original=box.getComponent(cc.Sprite);if(original)original.enabled=false;
 var base=panel(box,'navy-gold-settings',0,0,box.width,box.height,[15,27,47,255],[229,190,113],24);base.setSiblingIndex(0);
 var inner=panel(box,'settings-inner-border',0,0,box.width-18,box.height-18,[0,0,0,0],[105,84,48],21);inner.setSiblingIndex(1);
 var heading=sprite(box,'settings-heading','ui',0,box.height/2-48,box.width*.92,112,1);heading.setSiblingIndex(2);
 ['kuang','kuang2'].forEach(function(name){var field=box.getChildByName(name);if(!field)return;
  var image=field.getComponent(cc.Sprite);if(image)image.enabled=false;
  var bg=panel(field,'navy-field',0,0,field.width,field.height,[8,17,32,255],[147,119,71],15);bg.setSiblingIndex(0);
 });
 [box.getChildByName('quit'),box.getChildByName('btns')&&box.getChildByName('btns').getChildByName('sure')].forEach(function(control){
  if(!control)return;var image=control.getComponent(cc.Sprite);if(image)image.enabled=false;
  var bg=sprite(control,'gold-control','ui',0,0,control.width*1.05,control.height*1.25,2);bg.setSiblingIndex(0);
  control.children.filter(function(n){return n.name.indexOf('txt-')===0;}).forEach(function(n){n.color=cc.color(73,44,19);});
 });
}
exports.apply=function(hall){
 if(hall._landscapeApplied)return;
 hall._landscapeApplied=true;hall._landscapeNav=exports.initialState();gNative.setOrientation('H');require('./LandscapeViewport').apply();
 var root=hall.node;root.setContentSize(1346,756);place(root,0,0);
 root.children.forEach(function(n){if(n.name!=='GameRecoveryStatus')widgets(n);});
 ['bg','top','bottom','logo1','language','New Button','typelist','list'].forEach(function(name){root.children.filter(function(n){return n.name===name;}).forEach(function(n){n.active=false;});});
 hall.bottomBtn.active=false;hall.bannerPage.node.active=false;
 var skin=new cc.Node('landscape-v2');root.addChild(skin);skin.setSiblingIndex(0);skin.setContentSize(1346,756);
 panel(skin,'loading-stage',0,0,1346,756,[9,16,28],[0,0,0,0],1);
 var stage=sprite(skin,'secondary-art','stage',0,0,1346,756),home=exports.createHomeArtwork(skin);
 // One continuous, proportional scene; never place a second curtain behind it.
 var viewport=require('./LandscapeViewport').current(),extra=(viewport.width-1346)/2,artScale=viewport.width/1346;
 var proportions=exports.homeLayout(viewport.width);stage.scale=artScale;home.scale=proportions.entryScale;home.y=12*(artScale-1)/.22;
 var cards=new cc.Node('category-cards');root.addChild(cards);cards.scale=proportions.entryScale;cards.y=home.y;
 categories.forEach(function(c,index){
  var hit=new cc.Node('category-'+index);cards.addChild(hit);hit.setPosition(c.x,c.y);hit.setContentSize(c.w,c.h);hit.addComponent(cc.Button);entryMask(hit,c.w+6,c.h+24);
  hit.on('click',function(){hall.typeSelClick(index,true);});
  enhancements.animateCard(hall,hit,index,c.w,c.h);
  text(hit,'category-title-'+index,c.label,0,-c.h*.42,index<2?42:32,[255,247,218]);
 });
 text(skin,'logo','KG',-608,335,40,[255,225,154]);text(skin,'logo-caption','游戏大厅',-607,305,15,[202,187,153]);
 place(root.getChildByName('actity'),130,333,.53);place(hall.rollNotice,-65,323,.86);hall.rollNotice.active=false;
 ['notice_box','laba'].forEach(function(name){var n=hall.rollNotice.getChildByName(name);if(n)n.active=false;});
 var noticePanel=panel(hall.rollNotice,'notice-gold',0,0,756,47,[12,20,34,210],[203,158,75],12);noticePanel.setSiblingIndex(0);
 text(hall.rollNotice,'notice-caption','公告',-337,0,20,[255,221,148]);
 var heading=new cc.Node('category-heading');root.addChild(heading);sprite(heading,'title-plate','ui',417,322,340,80,1);
 var title=text(heading,'title','',417,322,32),goBack=back(root,'category-back',-592,322,1,function(){exports.home(hall);});
 var rail=new cc.Node('service-rail');root.addChild(rail);rail.setPosition(610,-10);panel(rail,'rail-art',0,-8,114,518,[14,21,35,200],[204,168,97],14);
 var links=[['客服',function(){hall.btnClick(null,'kf');}],['钱包',function(){hall.pageClick(null,1);}],['我的',function(){hall.pageClick(null,2);}],
  ['设置',function(){hall.btnClick(null,'setting');}],['菜单',function(){hall.btnClick(null,'menu');}],['推广',function(){hall.pageClick(null,3);}]];
 links.forEach(function(link,i){
  var control=button(rail,'utility-'+i,link[0],0,207-i*82,94,72,link[1]);
  sprite(control,'utility-icon','icons',0,14,62,62,i);
  var caption=control.getChildByName('label');caption.setPosition(0,-23);caption.getComponent(cc.Label).fontSize=22;caption.getComponent(cc.Label).lineHeight=28;
 });
 var ui={panel:panel,sprite:sprite,text:text,back:back};
 require('./HallFooter').attach(hall,true);
 var list=hall.gameList.node,content=hall.gameList.content;place(list,0,238);list.setContentSize(1120,480);
 place(content.parent,0,0);content.parent.setContentSize(1120,480);place(content,0,0);content.width=1120;
 content.getComponents(cc.Layout).forEach(function(c){c.enabled=false;});widgets(content);
 hall.gameList.horizontal=false;hall.gameList.vertical=true;hall.gameList.verticalScrollBar=null;
 var listBar=list.getChildByName('scrollBar');if(listBar)listBar.active=false;place(hall.btnTop,590,-258,.48);
 var hint=text(root,'game-scroll-hint','上下滑动查看更多游戏',0,-268,15,[214,205,182]);
 var layer=root.getChildByName('layer');place(layer,0,0);layer.setContentSize(1346,756);layer.setSiblingIndex(root.childrenCount-1);
 // Anchor controls independently of the proportional artwork.
 rail.x=proportions.railX;rail.scale=proportions.railScale;
 {var activities=root.getChildByName('actity');activities.setPosition(proportions.activityX,0);hall._wideActivities=activities;activities.getComponents(cc.Layout).forEach(function(l){l.enabled=false;});activities.setSiblingIndex(root.childrenCount-2);arrangeActivities(hall);}

 skin.getChildByName('logo').x-=extra;skin.getChildByName('logo-caption').x-=extra;
 hall._skin={home:home,stage:stage,cards:cards,titleRoot:heading,title:title,back:goBack,rail:rail,hint:hint};exports.home(hall);
};
exports.home=function(hall){
 if(!hall._skin)return;hall._landscapeNav=exports.transition(hall._landscapeNav,'home');
 hall._skin.home.active=true;hall._skin.cards.active=true;hall._skin.stage.active=true;hall._skin.titleRoot.active=false;hall._skin.back.active=false;
 hall._skin.rail.active=true;hall._skin.hint.active=false;hall.rollNotice.active=false;hall.gameList.node.active=false;hall.btnTop.active=false;hall.node.getChildByName('actity').active=true;
 hall._skin.home.parent.getChildByName('logo').active=true;hall._skin.home.parent.getChildByName('logo-caption').active=true;
};
exports.openCategory=function(hall,index){
 if(!hall._skin)return;hall._landscapeNav=exports.transition(hall._landscapeNav,'category',index);
 hall._skin.home.active=false;hall._skin.cards.active=false;hall._skin.stage.active=true;hall._skin.titleRoot.active=true;
 hall._skin.title.getComponent(cc.Label).string=categories[index].label;hall._skin.back.active=true;hall._skin.rail.active=false;
 hall._skin.hint.active=true;hall.rollNotice.active=true;hall.gameList.node.active=true;hall.node.getChildByName('actity').active=false;
 hall._skin.home.parent.getChildByName('logo').active=false;hall._skin.home.parent.getChildByName('logo-caption').active=false;
};
exports.sync=function(hall){
 if(!hall._skin)return;require('./HallFooter').syncPlayerInfo(hall);arrangeActivities(hall);var original=hall.bottomBtn.getChildByName('node').getChildByName('friend');hall._skin.rail.getChildByName('utility-5').active=original.active;enhancements.layoutMenu(hall);
};
exports.arrange=function(hall){
 if(!hall._landscapeApplied)return;
 var content=hall.gameList.content,nodes=content.children.filter(function(n){return n.active;}).sort(function(a,b){return a.zIndex-b.zIndex;});
 var cells=exports.grid(nodes.length);content.height=Math.max(480,Math.ceil(nodes.length/4)*240);
 nodes.forEach(function(node,i){
  place(node,cells[i].x,cells[i].y,.83);
  if(!node.getChildByName('landscape-card-frame')){
   var frame=panel(node,'landscape-card-frame',0,0,258,258,[17,28,45,210],[222,182,104],18);frame.setSiblingIndex(0);
   panel(node,'game-name-plate',0,-110,246,38,[17,22,36,235],[167,131,73],7);
   text(node,'game-name-label',gConfig.getGameConfigByName(node.name).zh_name,0,-109,25,[255,245,216]);
   var oldName=node.getChildByName('name');if(oldName)oldName.active=false;
  }
 });
};
exports.fitLayer=function(node,modal){
 if(require('./GameTheme').fitLayer(node,modal))return;
 if(!node||!cc.Canvas.instance||cc.Canvas.instance.designResolution.width<1000||node.name==='prefab-hall-Hall')return;
 widgets(node);var w=node.width||756,h=node.height||1346,scale=Math.min(1,1120/w,592/h);node.scale=scale;node.setPosition(0,12);
 themeSettings(node);
 if(!node.getChildByName('landscape-modal-blocker')){
  var blocker=panel(node,'landscape-modal-blocker',0,-12/scale,1346/scale,756/scale,[0,0,0,155],[0,0,0,0],1);
  blocker.addComponent(cc.BlockInputEvents);blocker.setSiblingIndex(0);
 }
 if(!node.getChildByName('landscape-page-back')){
  var goBack=back(node,'landscape-page-back',-592/scale,(322-12)/scale,1/scale,function(){
   if(!modal){var hall=hallComponent(node.parent&&node.parent.parent);if(hall){hall.pageClick(null,0,false);return;}}
   var component=node.getComponents(cc.Component).filter(function(c){return typeof c.close==='function';})[0];if(component)component.close();else node.destroy();
  });goBack.zIndex=10000;
 }
};
