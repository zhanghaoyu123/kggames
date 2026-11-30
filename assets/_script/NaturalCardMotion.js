/* Continuous local deformation of a single illustration: no pose swapping. */
function smooth(a,b,x){var t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
function area(u,v,x,y,rx,ry){return Math.exp(-2*(Math.pow((u-x)/rx,2)+Math.pow((v-y)/ry,2)));}
function pose(kind,t){
 if(kind==='poker'){var phase=(t+1.4)%5.8;return [Math.sin(t*1.12),Math.sin(t*1.5),Math.cos(t*1.5),Math.sin(t*1.7),phase<.26?Math.pow(Math.sin(Math.PI*phase/.26),2):0];}
 if(kind==='fish')return [Math.sin(t*1.28),Math.sin(t*2.1),Math.cos(t*2.1),Math.sin(t*1.28+.45)];
 return [Math.sin(t*1.2),Math.sin(t*1.5+.8),Math.sin(t*1.8),Math.cos(t*1.8),Math.sin(t*1.65)];
}
function weights(kind,u,v){
 var edge=smooth(.055,.15,u)*(1-smooth(.85,.945,u))*smooth(.045,.14,v)*(1-smooth(.70,.79,v)),x=[0,0,0,0,0],y=[0,0,0,0,0];
 if(edge){
  if(kind==='poker'){
   var body=area(u,v,.56,.60,.28,.29),head=area(u,v,.55,.32,.19,.23),hair=area(u,v,.79,.48,.21,.29);
   x[0]=.0022*head;x[1]=.006*Math.cos(v*5)*hair;x[2]=-.006*Math.sin(v*5)*hair;
   y[0]=-.0022*head;y[3]=-.0038*body;
   y[4]=(.274-v)*.86*area(u,v,.500,.274,.040,.026)+(.295-v)*.86*area(u,v,.590,.295,.040,.026);
  }else if(kind==='fish'){
   var swim=area(u,v,.47,.43,.38,.32),tail=area(u,v,.82,.42,.19,.27),fin=area(u,v,.40,.64,.27,.12);
   x[0]=.006*swim;x[1]=.010*Math.cos(v*5)*tail;x[2]=-.010*Math.sin(v*5)*tail;
   y[3]=.008*swim;y[1]=.007*Math.cos(u*4)*fin;y[2]=.007*Math.sin(u*4)*fin;
  }else if(kind==='dragon'){
   var dragon=area(u,v,.43,.34,.27,.23),tiger=area(u,v,.70,.52,.27,.24),mane=area(u,v,.29,.38,.18,.34);
   x[0]=.0035*dragon;x[1]=-.003*tiger;x[2]=.004*Math.cos(v*6)*mane;x[3]=-.004*Math.sin(v*6)*mane;
   y[4]=.0037*dragon;y[1]=.0045*tiger;
  }
 }
 for(var i=0;i<5;i++){x[i]*=edge;y[i]*=edge;}return {x:x,y:y};
}
function displace(w,p,out){out.x=0;out.y=0;for(var i=0;i<p.length;i++){out.x+=w.x[i]*p[i];out.y+=w.y[i]*p[i];}return out;}
exports.offset=function(kind,u,v,time){return displace(weights(kind,u,v),pose(kind,time),{x:0,y:0});};
exports.reelPhase=function(t,index){return ((t*(.27+index*.025)+index*.27)%1+1)%1;};
var regions={slot:[.03,0,.46,.48],dragon:[.01,0,.485,.495],poker:[.078,0,.407,.496],fish:[.005,0,.49,.49]};
function mesh(frame,texture,kind){
 var rect=frame.getRect();frame.setOriginalSize(cc.size(rect.width,rect.height));
 var xs=[],ys=[],v={x:[],y:[],u:[],v:[],nu:[],nv:[],triangles:[]},points=[];
 for(var i=0;i<=42;i++)xs.push(i/42);
 for(var j=0;j<=56;j++)ys.push(j/56);
 if(rect.width<texture.width*.45){ys=ys.concat([.250,.264,.274,.285,.295,.306,.320]);ys.sort(function(a,b){return a-b;});}
 for(j=0;j<ys.length;j++)for(i=0;i<xs.length;i++){
  var u=xs[i],w=ys[j];points.push({u:u,v:w,weights:weights(kind,u,w)});v.x.push(u*rect.width);v.y.push(w*rect.height);
  v.u.push(rect.x+u*rect.width);v.v.push(rect.y+w*rect.height);v.nu.push((rect.x+u*rect.width)/texture.width);v.nv.push((rect.y+w*rect.height)/texture.height);
  if(i<xs.length-1&&j<ys.length-1){var a=j*xs.length+i,b=a+1,c=a+xs.length,d=c+1;v.triangles.push(a,c,b,b,c,d);}
 }
 frame.vertices=v;return {vertices:v,points:points,width:rect.width,height:rect.height};
}
function reels(card,texture,width,height){
 var result=[];
 for(var i=0;i<3;i++){
  var mask=new cc.Node('reel-window-'+i);card.addChild(mask);mask.setContentSize(width*.130,height*.190);
  mask.setPosition(width*(-.158+i*.183),height*(.005-i*.015));mask.angle=6;mask.addComponent(cc.Mask);
  var frame=new cc.SpriteFrame(texture,cc.rect(163+i*89,1010+i*15,62,156)),strips=[];
  for(var n=0;n<3;n++){var strip=new cc.Node('reel-strip-'+n);mask.addChild(strip);strip.setContentSize(mask.width,mask.height);var sprite=strip.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=frame;strips.push(strip);}
  var shade=new cc.Node('reel-edge-shading');mask.addChild(shade);var g=shade.addComponent(cc.Graphics);
  for(var k=0;k<14;k++){g.fillColor=cc.color(65,35,9,Math.round(95*(1-k/14)));g.rect(-mask.width/2,mask.height/2-k-1,mask.width,1.1);g.rect(-mask.width/2,-mask.height/2+k,mask.width,1.1);g.fill();}
  result.push({node:mask,strips:strips,height:mask.height});
 }
 return result;
}
exports.attach=function(hall,card,index,width,height){
 if(index===0)return require('./SlotMachineAnimation').attach(hall,card,width,height);
 var kind=['slot','dragon','poker','fish'][index],node=new cc.Node('card-illustration');card.addChild(node);node.setContentSize(width,height);
 var sprite=node.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;
 var controller={kind:kind,node:card,sprite:sprite,time:index*.57,steps:0,mode:'continuous',frames:null};
 (hall._subjectAnimations||(hall._subjectAnimations=[])).push(controller);card._subjectAnimation=controller;
 cc.resources.load('texture/landscape-v3/'+kind+'-sheet',cc.Texture2D,function(error,texture){
  if(error||!cc.isValid(card))return;
  var r=regions[kind],frame=new cc.SpriteFrame(texture,cc.rect(r[0]*texture.width,r[1]*texture.height,r[2]*texture.width,r[3]*texture.height));
  if(kind==='slot'){sprite.spriteFrame=frame;controller.reels=reels(card,texture,width,height);}
  else {controller.mesh=mesh(frame,texture,kind);sprite.type=cc.Sprite.Type.MESH;sprite.spriteFrame=frame;}
  controller.frames=[frame];
 });
 if(hall._subjectTicker)return;hall._subjectTicker=true;
 hall.schedule(function(dt){
  hall._subjectAnimations.forEach(function(c){if(!c.frames||!cc.isValid(c.node)||!c.node.activeInHierarchy)return;
   c.time+=Math.min(dt,.05);c.steps++;if(c.update){c.update(dt);return;}c.motion=exports.offset(c.kind,.56,.34,c.time);
   if(c.mesh){var m=c.mesh,state=pose(c.kind,c.time),out=c._offset||(c._offset={x:0,y:0});for(var p=0;p<m.points.length;p++){var uv=m.points[p],o=displace(uv.weights,state,out);m.vertices.x[p]=(uv.u+o.x)*m.width;m.vertices.y[p]=(uv.v+o.y)*m.height;}c.sprite.setVertsDirty();}
   if(c.reels)c.reels.forEach(function(reel,i){var phase=exports.reelPhase(c.time,i);reel.strips.forEach(function(n,j){n.y=(j-1-phase)*reel.height;});c.reelPhase=phase;});
  });
 },1/30);
};
