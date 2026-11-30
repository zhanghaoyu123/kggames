/* Shared blue-and-gold game UI. Existing controls and their handlers are retained. */
var catalog=require('./GameThemeCatalog'),windows=require('./LandscapeWindows'),assets=null,pending=null;
var colors={text:[246,234,205],muted:[177,180,183],gold:[248,216,146],ink:[77,47,20]};
exports.catalog=catalog;
exports.isPortrait=function(){if(typeof cc==='undefined'||!cc.Canvas||!cc.Canvas.instance)return false;var s=cc.Canvas.instance.designResolution;return !!s&&s.height>s.width;};
exports.controlRole=function(n){if(/^(sure|cancel|confirm|submit|save|recharge|login|getcode|check|change)$/.test(n.name))return 'action';var handlers=n.handlers||[],data=n.data||[],key=n.name.replace(/[-_]/g,'').toLowerCase();if(data.some(function(x){return x==='close';}))return 'close';if(data.some(function(x){return x==='back';}))return 'back';if(handlers.some(function(h){return /^(close|closeClick|closeTip|closeLayer)$/.test(h);})||/^(?:btn)?close(?:btn|button)?\d*$/.test(key))return 'close';if(/^(back|btnBack)$/.test(n.name)||handlers.some(function(h){return /^(backClick|goBack)$/.test(h);}))return 'back';return 'action';};
exports.roleOf=function(n){
 if(n.edit||/^(k-shuru|BACKGROUND_SPRITE)$/.test(n.name))return 'input';
 if(n.button&&n.height<=180)return 'button';
 if(/^(sel|selected)$/.test(n.name)&&n.width>60)return 'selected';
 if(/^(bg\d*|box|panel|midk?|topbg|kuang\d*|playerbg|pop|tips)$/.test(n.name)&&n.width>=180&&n.height>=45)return 'panel';
 return 'art';
};
function color(v){return cc.color.apply(null,v);}
function widgets(n){n.getComponents(cc.Widget).forEach(function(w){w.enabled=false;});}
function walk(n,fn){fn(n);n.children.slice().forEach(function(c){walk(c,fn);});}
function center(n){return {x:(.5-n.anchorX)*n.width,y:(.5-n.anchorY)*n.height};}
function label(n,name,value,size,tint){
 var c=n.getChildByName(name);if(!c){c=new cc.Node(name);n.addChild(c);c.addComponent(cc.Label);}
 var l=c.getComponent(cc.Label);l.string=value;l.fontSize=size;l.lineHeight=size+8;l.fontFamily='Arial';l.isBold=true;l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;l.verticalAlign=cc.Label.VerticalAlign.CENTER;
 c.color=color(tint||colors.text);c.setContentSize(Math.max(60,n.width-18),Math.max(35,n.height-8));l.overflow=cc.Label.Overflow.SHRINK;return c;
}
function frame(role){
 if(assets.frames[role])return assets.frames[role];
 var r=role==='header'?[.465,.17,.52,.19]:role==='gold'?[.01,.64,.48,.19]:[.52,.53,.44,.36],t=assets.ui;
 var f=new cc.SpriteFrame(t,cc.rect(r[0]*t.width,r[1]*t.height,r[2]*t.width,r[3]*t.height));f.setOriginalSize(cc.size(r[2]*t.width,r[3]*t.height));
 var cap=role==='header'?90:role==='gold'?42:110;f.insetLeft=cap;f.insetRight=cap;f.insetTop=role==='header'?22:role==='gold'?32:100;f.insetBottom=role==='header'?22:role==='gold'?32:100;assets.frames[role]=f;return f;
}
function inputSurface(n){
 var old=n.getComponent(cc.Sprite);if(old)old.enabled=false;
 var g=n.getComponent(cc.Graphics)||n.addComponent(cc.Graphics),p=center(n),w=n.width,h=n.height;
 g.clear();g.fillColor=cc.color(8,20,39,245);g.strokeColor=cc.color(175,139,65);g.lineWidth=1.5;g.roundRect(p.x-w/2+1,p.y-h/2+1,w-2,h-2,Math.min(12,h/4));g.fill();g.stroke();n.color=cc.Color.WHITE;n._kgSurfaceRole='input';
}
function surface(n,role){
 if(role==='input'){inputSurface(n);return;}
 return windows.paint(n,role==='gold'?'primary':role==='panel'?'panel':'secondary');
}
function load(){
 if(assets)return Promise.resolve(assets);if(pending)return pending;
 pending=Promise.all(['texture/landscape-v2/ui','texture/landscape-v2/stage','texture/landscape-v2/home','texture/landscape-v10/chrome','texture/landscape-v10/wheel'].map(function(name){return new Promise(function(resolve,reject){cc.resources.load(name,cc.Texture2D,function(e,t){e?reject(e):resolve(t);});});})).then(function(t){assets={ui:t[0],stage:t[1],home:t[2],chrome:t[3],wheel:t[4],frames:{}};return assets;});return pending;
}
var words={'txt-qd':'确定','txt-tcdl':'退出登录','txt-qrcz':'确认充值','txt-cz':'充值','txt-fuli':'福利中心','txt-zy':'大厅','txt-qb':'钱包','txt-tg':'推广','txt-kf':'客服','txt-wd':'我的'};
var buttons={sure:'确定',cancel:'取消',quit:'退出登录',login:'登录',guest:'游客登录',reset:'忘记密码',getcode:'验证码',check:'验证',recharge:'充值',save:'存入',out:'取出',give:'赠送',bind:'绑定',change:'更换',copy:'复制',pre:'上一页',next:'下一页'};
function buttonText(n,title){
 var labels=[];walk(n,function(c){var l=c.getComponent(cc.Label);if(l)labels.push(l);});
 if(labels.length){labels.forEach(function(l){l.font=null;l.fontFamily='Arial';l.fontSize=26;l.lineHeight=34;l.overflow=cc.Label.Overflow.SHRINK;l.node.setAnchorPoint(.5,.5);l.node.setPosition(0,0);l.node.setContentSize(Math.max(80,n.width-36),Math.max(40,n.height-16));l.node.color=color(colors.ink);});return;}
 var baked=false;if(!title)return;walk(n,function(c){if(c!==n&&c.getComponent(cc.Sprite)&&(/^txt-/.test(c.name)||c.width/c.height>1.5&&c.width<n.width*.85&&!/icon|left|right|arrow/.test(c.name))){c.getComponent(cc.Sprite).enabled=false;baked=true;}});
 if(title){n._kgHasGeneratedLabel=true;var p=center(n),text=label(n,'kg-theme-button-label',title,Math.min(28,Math.max(14,n.height*.34)),colors.ink);text.setPosition(p.x,p.y);}
}
function closeButton(n,back){
 n._kgClose=true;windows.styleClose(n,back);
}
function decorate(n,entry){
 if(n._kgCloseStyled){windows.styleClose(n,n._kgCloseBack);return;}if(n.name.indexOf('kg-theme-')===0||n._kgThemeNode)return;
 n._kgThemeNode=true;
 var edit=n.getComponent(cc.EditBox),button=n.getComponent(cc.Button),sprite=n.getComponent(cc.Sprite),text=n.getComponent(cc.Label);
 if(edit){edit.backgroundImage=null;inputSurface(n);edit.fontColor=color(colors.text);edit.placeholderFontColor=color(colors.muted);edit.fontSize=Math.max(24,Math.min(30,edit.fontSize||28));}
 if(text){
  if(n.name==='PLACEHOLDER_LABEL')n.color=color(colors.muted);
  else if(n.name==='TEXT_LABEL')n.color=color(colors.text);
  else {var c=n.color;if(!(c.r>c.g*1.5&&c.r>c.b*1.5||c.g>c.r*1.5&&c.g>c.b*1.5))n.color=color(/gold|money|count/.test(n.name)?colors.gold:colors.text);}
 }
 if(entry.kind==='login'&&sprite&&/icon|eye|phone|lock/i.test(n.name))n.color=color(colors.gold);
 if(button){var control=exports.controlRole({name:n.name,handlers:button.clickEvents.map(function(e){return e.handler;}),data:button.clickEvents.map(function(e){return e.customEventData;})});if(control!=='action'){closeButton(n,control==='back');return;}}
 if(button&&text){text.font=null;text.fontFamily='Arial';text.fontSize=Math.max(24,text.fontSize);text.lineHeight=32;text.overflow=cc.Label.Overflow.SHRINK;return;}
 if(button&&/^(eye|switch|Handle|head|language|record|edit|refresh)$/.test(n.name)){if(sprite)n.color=color(colors.gold);return;}
 var role=exports.roleOf({name:n.name,width:n.width,height:n.height,edit:!!edit,sprite:!!sprite,button:!!button});
 if(role==='input'&&sprite)surface(n,'input');
 if(role==='panel'&&sprite){if(n.height<170)inputSurface(n);else surface(n,'panel');}
 if(role==='selected'&&sprite)windows.paint(n,'selected');
 if(role==='button'){
  if(/^(sure|cancel|bind|get|change|save|login|recharge|check|reset)$/.test(n.name)){n.width=Math.max(140,n.width);n.height=Math.max(64,n.height);}
  var title=buttons[n.name],primary=windows.buttonRole(n.name)==='primary';windows.paint(n,primary?'primary':'secondary');button.transition=cc.Button.Transition.COLOR;button.normalColor=cc.Color.WHITE;button.hoverColor=cc.color(255,249,224);button.pressedColor=cc.color(221,204,167);button.disabledColor=cc.color(137,137,137);button.duration=.12;
  buttonText(n,title);if(!primary)walk(n,function(c){if(c.getComponent(cc.Label))c.color=color(colors.gold);});
 }
 if(words[n.name]&&sprite&&!button){
  var ancestor=n.parent;while(ancestor&&!ancestor.getComponent(cc.Button))ancestor=ancestor.parent;
  if(ancestor&&ancestor._kgHasGeneratedLabel){sprite.enabled=false;return;}
  sprite.enabled=false;var t=n.getComponent(cc.Label)||n.addComponent(cc.Label);t.string=words[n.name];t.fontSize=28;t.lineHeight=36;t.fontFamily='Arial';t.isBold=true;n.color=color(colors.ink);
 }
}
exports.auditCloseControls=function(root){var found=[];walk(root,function(n){var b=n.getComponent(cc.Button);if(!b)return;var role=exports.controlRole({name:n.name,handlers:b.clickEvents.map(function(e){return e.handler;}),data:b.clickEvents.map(function(e){return e.customEventData;})});if(n._kgCloseStyled||role!=='action'){windows.styleClose(n,n._kgCloseStyled?n._kgCloseBack:role==='back');n.color=cc.Color.WHITE;n.opacity=255;var glyph=n.getChildByName('kg-theme-close-glyph');if(glyph){glyph.color=cc.color(255,231,161);glyph.opacity=255;}found.push(n);}});return found;};
exports.refresh=function(root){if(!assets||!root||!cc.isValid(root)||root._kgOriginalUi||exports.isPortrait())return;if(root._kgLandscapeWindow){windows.refresh(root);exports.auditCloseControls(root);windows.activate(root);return;}walk(root,function(n){decorate(n,root._kgThemeEntry);});windows.activate(root);if(root._kgThemeTitleSource){var title=root._kgThemeTitleSource;title.target.string=title.source.string||root._kgThemeEntry.title;}};
function addTitle(root,title){
 var header=new cc.Node('kg-theme-window-heading');root.addChild(header);header.setPosition(0,310);header.setContentSize(450,78);surface(header,'header');label(header,'kg-theme-window-title',title,30,colors.gold).setPosition(0,0);
}
function login(root){
 gNative.setOrientation('H');widgets(root);root.setContentSize(1346,756);root.setPosition(0,0);root.scale=1;root._kgThemeLayout='login';
 var bg=root.getChildByName('bg');widgets(bg);bg.setContentSize(1346,756);bg.setPosition(0,0);var s=bg.getComponent(cc.Sprite);s.spriteFrame=new cc.SpriteFrame(assets.stage);s.type=cc.Sprite.Type.SIMPLE;s.sizeMode=cc.Sprite.SizeMode.CUSTOM;bg.children.forEach(function(c){c.active=false;});
 root.children.filter(function(c){return c.name==='logo'||c.name==='tip'||c.name==='tip2';}).forEach(function(c){c.active=false;});
 var brand=new cc.Node('kg-theme-login-brand');root.addChild(brand);brand.setPosition(-330,292);brand.setContentSize(430,72);label(brand,'kg-theme-brand-title','KG 游戏大厅',45,colors.gold);
 var art=new cc.Node('kg-theme-login-art');root.addChild(art);art.setPosition(-330,-12);art.setContentSize(300,454);var image=art.addComponent(cc.Sprite);image.sizeMode=cc.Sprite.SizeMode.CUSTOM;
 image.spriteFrame=new cc.SpriteFrame(assets.home,cc.rect(142/1346*assets.home.width,98/756*assets.home.height,350/1346*assets.home.width,530/756*assets.home.height));
 label(art,'kg-theme-welcome','欢迎来到游戏大厅',22,colors.gold).setPosition(0,-191);
 var box=new cc.Node('kg-theme-login-panel');root.addChild(box);box.setPosition(280,0);box.setContentSize(580,578);surface(box,'panel');box.setSiblingIndex(1);
 var title=new cc.Node('kg-theme-login-heading');box.addChild(title);title.setPosition(0,245);title.setContentSize(440,80);surface(title,'header');label(title,'kg-theme-login-title','账号登录',32,colors.gold);
 var type=root.getChildByName('login_type');widgets(type);var ts=type.getComponent(cc.Sprite);if(ts)ts.enabled=false;type.setPosition(280,145);type.scale=.90;
 ['pass','code'].forEach(function(name){var tab=type.getChildByName(name);tab.children.forEach(function(c){var s=c.getComponent(cc.Sprite);if(s)s.enabled=false;if(c.name==='sel')c.children.forEach(function(x){var s=x.getComponent(cc.Sprite);if(s)s.enabled=false;});});var p=center(tab);label(tab,'kg-theme-tab-label',name==='pass'?'密码登录':'验证码登录',25,colors.gold).setPosition(p.x,p.y);});
 var edits=root.getChildByName('edits');widgets(edits);var layout=edits.getComponent(cc.Layout);if(layout)layout.enabled=false;edits.setPosition(280,65);edits.scale=.9;
 edits.getChildByName('phone').setPosition(0,0);edits.getChildByName('pass').setPosition(0,-96);edits.getChildByName('code').setPosition(-257,-96);
 var reset=edits.getChildByName('pass').getChildByName('reset');reset.setPosition(170,-64);reset.setContentSize(160,40);inputSurface(reset);var rl=reset.getChildByName('kg-theme-button-label');if(rl){rl.setContentSize(156,38);rl.color=color(colors.gold);rl.getComponent(cc.Label).fontSize=19;}
 var main=root.getChildByName('login');widgets(main);main.setPosition(280,-136);main.scale=.9;main.children.filter(function(c){return c.name==='New Node';}).forEach(function(c){c.active=false;});
 var guest=root.getChildByName('guest');widgets(guest);guest.setPosition(280,-226);guest.setContentSize(523,70);guest.scale=.9;inputSurface(guest);var gl=label(guest,'kg-theme-button-label','游客登录',26,colors.gold);gl.setContentSize(490,60);gl.setPosition(0,0);
 var ver=root.getChildByName('ver');widgets(ver);ver.setPosition(630,-350);ver.setAnchorPoint(1,.5);ver.getComponent(cc.Label).fontSize=15;
 var loading=root.getChildByName('loading');widgets(loading);loading.setPosition(280,-296);loading.scale=.7;var loadingTip=root.getChildByName('loading_tip');widgets(loadingTip);loadingTip.setPosition(280,-324);
}
exports.apply=function(root,path){
 // Login belongs to the landscape shell even when the previous game/startup canvas was portrait.
 if(path==='prefab/login/Login'&&typeof gNative!=='undefined')gNative.setOrientation('H');
 if(exports.isPortrait()){root._kgOriginalUi=true;return Promise.resolve(root);}
 var entry=catalog[path];if(!entry){root._kgThemeUnregistered=path;entry={title:root.name,kind:'page',body:'bg'};}
 root._kgThemeEntry=entry;root._kgThemePath=path;
 if(entry.kind==='managed'||entry.kind==='embedded'){root._kgThemeApplied=true;return Promise.resolve(root);}
 return load().then(function(){
  if(!cc.isValid(root))return root;
  if(exports.isPortrait()){root._kgOriginalUi=true;return root;}
  windows.configure(assets.ui,assets.chrome,assets.wheel,assets.stage);if(windows.apply(root,path)){exports.auditCloseControls(root);return root;}
  exports.refresh(root);root._kgThemeApplied=true;
  var body=root.getChildByName(entry.body);if(body&&entry.kind==='modal'){
   surface(body,'panel');var heading=body.getChildByName('title')||body.getChildByName('txt-gg');
   if(heading){heading.active=false;}
   var plaque=new cc.Node('kg-theme-modal-heading');body.addChild(plaque);plaque.setPosition(0,body.height*(1-body.anchorY)-32);plaque.setContentSize(Math.min(450,body.width-120),78);surface(plaque,'header');var titleLabel=label(plaque,'kg-theme-modal-title',entry.title,32,colors.gold);if(heading&&heading.getComponent(cc.Label))root._kgThemeTitleSource={source:heading.getComponent(cc.Label),target:titleLabel.getComponent(cc.Label)};

  }
  if(entry.kind==='loading'){var show=root.getChildByName('show');if(show){widgets(show);show.setPosition(0,0);show.setContentSize(400,140);surface(show,'panel');var cg=show.getChildByName('CG');if(cg)cg.active=false;var des=show.getChildByName('des');widgets(des);des.setAnchorPoint(.5,.5);des.setPosition(0,0);des.setContentSize(340,70);var dl=des.getComponent(cc.Label);dl.font=null;dl.fontFamily='Arial';dl.fontSize=26;dl.lineHeight=36;dl.overflow=cc.Label.Overflow.SHRINK;des.color=color(colors.text);}}
  if(entry.kind==='toast'){var tb=root.getChildByName('bg');if(tb){widgets(tb);tb.setContentSize(Math.max(520,tb.width),96);surface(tb,'button');var tl=tb.getChildByName('label');tl.setContentSize(tb.width-52,76);tl.setAnchorPoint(.5,.5);tl.setPosition(0,0);var tll=tl.getComponent(cc.Label);tll.font=null;tll.fontFamily='Arial';tll.fontSize=26;tll.lineHeight=36;tll.overflow=cc.Label.Overflow.SHRINK;tl.color=color(colors.gold);}}if(entry.kind==='login')login(root);
  if(entry.kind==='presentation'){var bg=root.getChildByName('bg');if(bg&&bg.getComponent(cc.Sprite)){bg.getComponent(cc.Sprite).spriteFrame=new cc.SpriteFrame(assets.stage);bg.getComponent(cc.Sprite).type=cc.Sprite.Type.SIMPLE;}}
  var owner=root.getComponents(cc.Component).filter(function(c){return typeof c.close==='function';})[0];
  if(owner&&!root._kgThemeWatch){root._kgThemeWatch=true;owner.schedule(function(){exports.refresh(root);},.35);}
  return root;
 });
};
exports.fitLayer=function(root){
 if(!root||root._kgOriginalUi||exports.isPortrait())return false;
 if(windows.fit(root))return true;
 if(!root||!root._kgThemeApplied)return false;var entry=root._kgThemeEntry;if(!entry)return false;
 if(entry.kind==='login'){root.scale=1;root.setPosition(0,0);return true;}
 // Sheets retain their original anchor-aware entrance and exit layout.
 if(entry.kind!=='modal')return false;
 var body=root.getChildByName(entry.body);if(!body)return false;
 var canvas=cc.Canvas.instance.designResolution,w=canvas.width,h=canvas.height,scale=Math.min(1,(w-100)/body.width,(h-120)/body.height);
 widgets(root);widgets(body);root.scale=scale;root.setPosition(0,0);root.setContentSize(w/scale,h/scale);body.setPosition(0,0);
 var mask=root.getChildByName('mask')||root.getChildByName('bg');if(mask&&mask!==body){widgets(mask);mask.setAnchorPoint(.5,.5);mask.setContentSize(w/scale,h/scale);mask.setPosition(0,0);}
 if(!root.getComponent(cc.BlockInputEvents))root.addComponent(cc.BlockInputEvents);
 return true;
};
exports.fitMask=function(root){
 if(!root||!cc.Canvas.instance)return;var size=cc.Canvas.instance.designResolution;
 root.setContentSize(size.width,size.height);var bg=root.getChildByName('bg');
 if(bg){widgets(bg);bg.setPosition(0,0);bg.setContentSize(size.width,size.height);bg.color=cc.Color.BLACK;bg.opacity=155;}
};
