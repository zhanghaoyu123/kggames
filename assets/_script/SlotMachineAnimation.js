/* Articulated slot-machine demonstration, driven by a Cocos animation clip. */
var duration=8.4;
function ease(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
exports.stateAt=function(time){
 var t=((time%duration)+duration)%duration,pull=0;
 if(t>=1&&t<1.48)pull=ease((t-1)/.48);
 else if(t>=1.48&&t<1.65)pull=1;
 else if(t>=1.65&&t<2.2)pull=1-ease((t-1.65)/.55);
 var reels=[];
 for(var i=0;i<3;i++){
  var start=1.35,acc=.4,cruise=3.25+i*.22,stop=4.25+i*.35,brake=stop-cruise,cycles=8+i;
  var speedMax=cycles/(acc*.5+cruise-start-acc+brake*.5),d=0,speed=0,q;
  if(t>start&&t<start+acc){q=(t-start)/acc;speed=speedMax*ease(q);d=speedMax*acc*(q*q*q-.5*q*q*q*q);}
  else if(t>=start+acc&&t<cruise){speed=speedMax;d=speedMax*(acc*.5+t-start-acc);}
  else if(t>=cruise&&t<stop){q=(t-cruise)/brake;speed=speedMax*(1-ease(q));d=speedMax*(acc*.5+cruise-start-acc+brake*(q-q*q*q+.5*q*q*q*q));}
  else if(t>=stop)d=cycles;
  var phase=d%1;if(phase<.000001||phase>.999999)phase=0;
  reels.push({distance:d,phase:phase,speed:speed,stopped:t>=stop});
 }
 return {time:t,pull:pull,reels:reels,win:t>=5&&t<6.6?Math.sin((t-5)/1.6*Math.PI):0};
};
function image(parent,name,frame,w,h){var n=new cc.Node(name);parent.addChild(n);n.setContentSize(w,h);var s=n.addComponent(cc.Sprite);s.sizeMode=cc.Sprite.SizeMode.CUSTOM;s.spriteFrame=frame;return n;}
function region(texture,x,y,w,h){var frame=new cc.SpriteFrame(texture,cc.rect(x*texture.width,y*texture.height,w*texture.width,h*texture.height));frame.setOriginalSize(cc.size(w*texture.width,h*texture.height));return frame;}
exports.reelPoint=function(column,u,v,w,h){
 var x=(column+u)/3,topX=142+(389-142)*x,topY=252+(279-252)*x,bottomX=165+(416-165)*x,bottomY=430+(454-430)*x;
 var projected=.5+.5*Math.sin((v-.5)*2.1)/Math.sin(1.05);
 return {x:((topX+(bottomX-topX)*projected-30)/471-.5)*w,y:(.5-(topY+(bottomY-topY)*projected)/737)*h};
};
exports.leverPoint=function(pull){var a=pull*1.38;return {x:14+17*Math.sin(a),y:97*Math.cos(a)};};
function polygon(g,points){g.moveTo(points[0].x,points[0].y);for(var i=1;i<points.length;i++)g.lineTo(points[i].x,points[i].y);g.close();}
function buildReels(card,texture,w,h){
 var reels=[];
 for(var i=0;i<3;i++){
  var root=new cc.Node('cylinder-reel-'+i);card.addChild(root);
  var surface=new cc.Node('reel-surface');root.addChild(surface);var g=surface.addComponent(cc.Graphics);
  for(var row=0;row<32;row++)for(var col=0;col<12;col++){
   var mid=(row+.5)/32,metal=(.62+.38*Math.sin(Math.PI*mid))*(.78+.22*Math.sin(Math.PI*(col+.5)/12));
   g.fillColor=cc.color(Math.round(255*metal),Math.round(235*metal),Math.round(177*metal));
   var left=Math.max(0,col/12-.005),right=Math.min(1,(col+1)/12+.005),top=Math.max(0,row/32-.003),bottom=Math.min(1,(row+1)/32+.003);
   polygon(g,[exports.reelPoint(i,left,top,w,h),exports.reelPoint(i,right,top,w,h),exports.reelPoint(i,right,bottom,w,h),exports.reelPoint(i,left,bottom,w,h)]);g.fill();
  }
  var tiles=[];
  for(var j=-2;j<=2;j++){
   var n=new cc.Node('cylinder-symbol-'+j);root.addChild(n);n.setContentSize(w,h);var sprite=n.addComponent(cc.Sprite);sprite.type=cc.Sprite.Type.MESH;sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;
   var frames=[];
   for(var f=0;f<6;f++)frames.push(region(texture,(f%2)/2,Math.floor(f/2)/3,.5,1/3));
   var verts={x:[],y:[],u:[],v:[],nu:[],nv:[],triangles:[]};
   for(var y=0;y<=16;y++)for(var x=0;x<=2;x++){verts.x.push(0);verts.y.push(0);verts.u.push(0);verts.v.push(0);verts.nu.push(0);verts.nv.push(0);if(y<16&&x<2){var q=y*3+x;verts.triangles.push(q,q+3,q+1,q+1,q+3,q+4);}}
   frames.forEach(function(frame){frame.vertices=verts;});sprite.spriteFrame=frames[0];tiles.push({node:n,sprite:sprite,index:j,frames:frames,vertices:verts});
  }
  var edge=new cc.Node('reel-rim-shadow');root.addChild(edge);var line=edge.addComponent(cc.Graphics);line.lineWidth=1.6;line.strokeColor=cc.color(96,56,20,240);
  polygon(line,[exports.reelPoint(i,0,0,w,h),exports.reelPoint(i,1,0,w,h),exports.reelPoint(i,1,1,w,h),exports.reelPoint(i,0,1,w,h)]);line.stroke();
  reels.push({node:root,tiles:tiles,column:i,width:w,height:h,texture:texture});
 }
 return reels;
}
function updateReel(reel,distance){
 var cells=distance*6,whole=Math.floor(cells+.0000001),fraction=cells-whole;if(fraction<0)fraction=0;
 reel.tiles.forEach(function(tile){
  var center=.5+(tile.index-fraction)*.78;tile.node.active=center>-.39&&center<1.39;if(!tile.node.active)return;
  var symbol=((whole+tile.index)%6+6)%6,frame=tile.frames[symbol],rect=frame.getRect(),verts=tile.vertices;
  tile.sprite.spriteFrame=frame;
  for(var row=0;row<=16;row++)for(var col=0;col<=2;col++){
   var logical=center+(row/16-.5)*.78,v=Math.max(0,Math.min(1,logical)),sourceV=Math.max(0,Math.min(1,(v-center)/.78+.5)),sourceU=col/2;
   var point=exports.reelPoint(reel.column,.055+sourceU*.89,v,reel.width,reel.height),idx=row*3+col;
   verts.x[idx]=(point.x/reel.width+.5)*rect.width;verts.y[idx]=(.5-point.y/reel.height)*rect.height;
   verts.u[idx]=rect.x+sourceU*rect.width;verts.v[idx]=rect.y+sourceV*rect.height;verts.nu[idx]=verts.u[idx]/reel.texture.width;verts.nv[idx]=verts.v[idx]/reel.texture.height;
  }
  var brightness=Math.round(255*(.68+.32*Math.max(0,Math.cos((center-.5)*2))));tile.node.color=cc.color(brightness,brightness,brightness);tile.sprite.setVertsDirty();
 });
}
function buildLever(card,texture,w,h){
 var joint=new cc.Node('slot-lever-joint');card.addChild(joint);joint.setPosition(w*.350,-h*.035);
 var rod=image(joint,'lever-rod',region(texture,.454,.255,.092,.535),6.5,94);rod.setAnchorPoint(.5,0);
 var knob=image(joint,'lever-knob',region(texture,.338,.038,.326,.211),29,29);
 var hub=image(joint,'lever-pivot',region(texture,.373,.786,.256,.174),18,18);
 return {node:joint,rod:rod,knob:knob,hub:hub};
}
exports.attach=function(hall,card,width,height){
 var driver=new cc.Node('slot-timeline-driver');card.addChild(driver);
 var c={kind:'slot',node:card,time:0,steps:0,mode:'articulated-animation',frames:null,driver:driver};
 (hall._subjectAnimations||(hall._subjectAnimations=[])).push(c);card._subjectAnimation=c;
 var textures={},loaded=0;
 [['body','texture/landscape-v5/slot-body-sheet'],['lever','texture/landscape-v5/slot-lever'],['symbols','texture/landscape-v3/slot-sheet'],['reelSymbols','texture/landscape-v6/reel-symbols']].forEach(function(item){
  cc.resources.load(item[1],cc.Texture2D,function(error,texture){
   if(error||!cc.isValid(card))return;textures[item[0]]=texture;if(++loaded!==4)return;
   var body=region(textures.body,.03,0,.46,.48),bodyNode=new cc.Node('card-illustration');card.addChild(bodyNode);bodyNode.setSiblingIndex(0);bodyNode.setContentSize(width,height);
   var silhouette=bodyNode.addComponent(cc.Mask);silhouette.type=cc.Mask.Type.IMAGE_STENCIL;silhouette.spriteFrame=region(textures.symbols,.03,0,.46,.48);silhouette.alphaThreshold=.01;image(bodyNode,'clean-machine-body',body,width,height);
   c.reelNodes=buildReels(card,textures.reelSymbols,width,height);c.lever=buildLever(card,textures.lever,width,height);
   var light=new cc.Node('win-light');card.addChild(light);light.opacity=0;var g=light.addComponent(cc.Graphics);g.lineWidth=2;g.strokeColor=cc.color(255,239,158);polygon(g,[exports.reelPoint(0,0,0,width,height),exports.reelPoint(2,1,0,width,height),exports.reelPoint(2,1,1,width,height),exports.reelPoint(0,0,1,width,height)]);g.stroke();c.light=light;
   var animation=card.addComponent(cc.Animation),clip=new cc.AnimationClip();clip.name='slot-lever-spin-cycle';clip.sample=60;clip._duration=duration;clip.wrapMode=cc.WrapMode.Loop;
   clip.curveData={paths:{'slot-timeline-driver':{props:{x:[{frame:0,value:0},{frame:duration,value:duration}]}}}};
   animation.addClip(clip);c.animation=animation;c.clip=clip;c.frames=[body];animation.play(clip.name);c.update(0);
  });
 });
 c.update=function(){
  var s=exports.stateAt(driver.x);c.state=s;c.motion={x:c.lever?c.lever.knob.x:0,y:c.lever?c.lever.knob.y:0};
  if(!c.lever)return;
  var point=exports.leverPoint(s.pull),x=point.x,y=point.y,length=Math.sqrt(x*x+y*y);
  c.lever.knob.setPosition(x,y);c.motion={x:x,y:y};c.lever.rod.height=Math.max(12,length-10);c.lever.rod.angle=-Math.atan2(x,y)*180/Math.PI;
  c.reelNodes.forEach(function(reel,i){updateReel(reel,s.reels[i].distance);});
  c.light.opacity=Math.round(s.win*170);
 };
 return c;
};
