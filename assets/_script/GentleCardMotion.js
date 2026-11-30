/* Original V2 artwork, fixed borders and restrained continuous accents. */
var originalMotion=require('./NaturalCardMotion').offset;
exports.sample=function(kind,u,v,time){
 if(kind==='slot')return {x:0,y:0};
 var p=originalMotion(kind,u,v,time*.72);return {x:p.x*.4,y:p.y*.4};
};
exports.attach=function(hall,card,index,width,height){
 var kind=['slot','dragon','poker','fish'][index],node=new cc.Node('card-illustration');card.addChild(node);node.setContentSize(width,height);
 var sprite=node.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;
 var c={kind:kind,node:card,sprite:sprite,time:index*.83,mode:'v2-gentle',frames:null,steps:0};
 (hall._subjectAnimations||(hall._subjectAnimations=[])).push(c);card._subjectAnimation=c;
 cc.resources.load('texture/landscape-v2/home',cc.Texture2D,function(error,texture){
  if(error||!cc.isValid(card))return;
  var rect=cc.rect((673+card.x-width/2)/1346*texture.width,(378-card.y-height/2)/756*texture.height,width/1346*texture.width,height/756*texture.height);
  var frame=new cc.SpriteFrame(texture,rect);frame.setOriginalSize(cc.size(rect.width,rect.height));
  if(index){
   var v={x:[],y:[],u:[],v:[],nu:[],nv:[],triangles:[]},points=[];
   for(var row=0;row<=36;row++)for(var col=0;col<=30;col++){
    var u=col/30,w=row/36;points.push([u,w]);v.x.push(u*rect.width);v.y.push(w*rect.height);v.u.push(rect.x+u*rect.width);v.v.push(rect.y+w*rect.height);v.nu.push(v.u[v.u.length-1]/texture.width);v.nv.push(v.v[v.v.length-1]/texture.height);
    if(row<36&&col<30){var a=row*31+col;v.triangles.push(a,a+31,a+1,a+1,a+31,a+32);}
   }
   frame.vertices=v;c.mesh={vertices:v,points:points,width:rect.width,height:rect.height};sprite.type=cc.Sprite.Type.MESH;
  }else{
   var glint=new cc.Node('subtle-metal-glint');card.addChild(glint);var g=glint.addComponent(cc.Graphics);g.strokeColor=cc.color(255,244,198);g.lineWidth=.8;
   [[width*.20,-height*.18],[-width*.30,-height*.25]].forEach(function(p){g.moveTo(p[0]-2.2,p[1]);g.lineTo(p[0]+2.2,p[1]);g.moveTo(p[0],p[1]-2.2);g.lineTo(p[0],p[1]+2.2);g.stroke();});c.glint=glint;
  }
  sprite.spriteFrame=frame;c.frames=[frame];
 });
 if(hall._gentleTicker)return;hall._gentleTicker=true;
 hall.schedule(function(dt){hall._subjectAnimations.forEach(function(c){
  if(!c.frames||!cc.isValid(c.node)||!c.node.activeInHierarchy)return;c.time+=Math.min(dt,.05);c.steps++;c.motion=exports.sample(c.kind,.56,.34,c.time);
  if(c.mesh){var m=c.mesh;for(var i=0;i<m.points.length;i++){var uv=m.points[i],p=exports.sample(c.kind,uv[0],uv[1],c.time);m.vertices.x[i]=(uv[0]+p.x)*m.width;m.vertices.y[i]=(uv[1]+p.y)*m.height;}c.sprite.setVertsDirty();}
  if(c.glint)c.glint.opacity=Math.round(65*Math.pow(Math.max(0,Math.sin(c.time*.85)),6));
 });},1/30);
};
