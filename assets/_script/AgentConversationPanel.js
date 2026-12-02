Object.defineProperty(exports,"__esModule",{value:true});
function AgentConversationPanel(options){
 options=options||{};this.options=options;this._destroyed=false;this._bound=false;this._ownsModel=!options.model;
 if(options.model)this.model=options.model;
 else {var mod;try{mod=require("AgentConversationModel");}catch(e){mod=require("./AgentConversationModel");}this.model=new mod.AgentConversationModel({api:options.api});}
 this.view=options.view||null;
}
AgentConversationPanel.prototype.attach=function(){
 if(this._destroyed)return this;
 if(!this.view)this.view=createRuntimeView(this.options);
 if(!this._bound){var self=this;this.view.bind({back:function(){if(self._destroyed)return;self.destroy();if(self.options.onBack)self.options.onBack();},refresh:function(){self.refresh();},more:function(){self.loadMore();},select:function(id){
  if(self._destroyed)return;var rows=self.model.getState().items;for(var i=0;i<rows.length;i++)if(rows[i].conversation_id===id){if(self.options.onConversation)self.options.onConversation(rows[i]);return;}
 }});this._bound=true;}
 this._render();if(!this._pollTimer){var panel=this;this._pollTimer=setInterval(function(){if(!panel._destroyed&&(!panel.view.root||panel.view.root.active!==false)&&!panel.model.getState().loading)panel.refresh();},3000);if(this._pollTimer.unref)this._pollTimer.unref();}return this;
};
AgentConversationPanel.prototype._render=function(){if(!this._destroyed&&this.view)this.view.render(this.model.getState());};
AgentConversationPanel.prototype._run=function(method){
 if(this._destroyed)return Promise.resolve(false);this.attach();var self=this,work;
 try{work=this.model[method]();}catch(e){return Promise.resolve(false);}this._render();
 return Promise.resolve(work).then(function(ok){if(self._destroyed)return false;self._render();return !!ok;},function(){if(!self._destroyed)self._render();return false;});
};
AgentConversationPanel.prototype.refresh=function(){return this._run('refresh');};
AgentConversationPanel.prototype.loadMore=function(){return this._run('loadMore');};
AgentConversationPanel .prototype.reflow=function(){
 if(this._destroyed||this.options.view||!this.view)return false;
 var visible=this.view.root.active,draft=this.view.input&&this.view.input.string;
 this.view.destroy();this.view=createRuntimeView(this.options);this._bound=false;this.attach();
 this.view.root.active=visible;if(draft!==undefined&&this.view.input)this.view.input.string=draft;return true;
};
AgentConversationPanel.prototype.destroy=function(){if(this._destroyed)return;this._destroyed=true;if(this._pollTimer)clearInterval(this._pollTimer);if(this._ownsModel)this.model.destroy();if(this.view)this.view.destroy();};
function node(name,parent,w,h,x,y){var n=new cc.Node(name);n.parent=parent;n.setContentSize(w,h);n.setPosition(x||0,y||0);return n;}
function rect(name,parent,w,h,x,y,tint){var n=node(name,parent,w,h,x,y),g=n.addComponent(cc.Graphics);g.fillColor=tint;g.roundRect(-w/2,-h/2,w,h,Math.min(8,w/2,h/2));g.fill();return n;}
function label(name,parent,value,size,w,h,x,y,tint,left){var n=node(name,parent,w,h,x,y);n.active=false;var l=n.addComponent(cc.Label);l.overflow=cc.Label.Overflow.SHRINK;l.string=value;l.fontSize=size;l.lineHeight=size+6;l.enableWrapText=false;l.overflow=cc.Label.Overflow.SHRINK;l.horizontalAlign=left?cc.Label.HorizontalAlign.LEFT:cc.Label.HorizontalAlign.CENTER;l.verticalAlign=cc.Label.VerticalAlign.CENTER;n.color=tint||cc.color(45,35,58);n.setContentSize(w,h);n.active=true;return l;}
function button(name,parent,value,w,h,x,y,action){
 var back=name==='Back',refresh=name==='Refresh'||name==='Retry',send=name==='Send';
 var n=rect(name,parent,w,h,x,y,send?cc.color(35,87,170):cc.color(255,255,255)),b=n.addComponent(cc.Button);b.target=n;
 if(back){var g=n.getComponent(cc.Graphics);g.clear();g.strokeColor=cc.color(39,53,69);g.lineWidth=3;g.moveTo(5,10);g.lineTo(-5,0);g.lineTo(5,-10);g.stroke();}
 else {var t=label('Label',n,refresh?'刷新':value,28,w-10,h-4,0,0);t.node.color=send?cc.color(255,255,255):cc.color(35,87,170);}
 n.on('click',action);return b;
}
function formatTime(seconds){var date=new Date(seconds*1000);if(!isFinite(date.getTime()))return '';function pad(x){return x<10?'0'+x:String(x);}var now=new Date();return date.toDateString()===now.toDateString()?pad(date.getHours())+':'+pad(date.getMinutes()):pad(date.getMonth()+1)+'/'+pad(date.getDate());}
function safeAvatar(url){return typeof url==='string'&&/^https:\/\/[^/?#@\s\\]+(?:[/?#][^\s\\]*)?$/.test(url);}
function screenSize(canvas){
 var d=canvas.designResolution,v=cc.view&&typeof cc.view.getVisibleSize==='function'?cc.view.getVisibleSize():d;
 var w=v.width>0?v.width:d.width,h=v.height>0?v.height:d.height;
 if((w>h)!==(d.width>d.height)){w=d.width;h=d.height;}
 var f=cc.view&&typeof cc.view.getFrameSize==='function'?cc.view.getFrameSize():null;
 if(f&&f.width>0&&f.height>0){var ratio=Math.max(f.width,f.height)/Math.min(f.width,f.height);if(d.width>d.height)w=Math.max(w,Math.round(h*ratio));else h=Math.max(h,Math.round(w*ratio));}
 var safe=typeof cc.sys!=='undefined'&&cc.sys.getSafeAreaRect?cc.sys.getSafeAreaRect():null;
 // Cocos returns the safe rectangle in design coordinates, not frame pixels.
 if(!cc.sys.isNative&&safe&&v&&v.height>0&&safe.height>0&&safe.height<v.height){
  var origin=cc.view&&cc.view.getVisibleOrigin?cc.view.getVisibleOrigin():{x:0,y:0};
  var inset=Math.max(safe.y-origin.y,origin.y+v.height-safe.y-safe.height)*h/v.height;
  h=Math.max(h*.75,h-2*Math.max(0,inset));
 }
 return {width:w,height:h};
}
function RuntimeView(options){
 this.options=options;this._destroyed=false;this._generation=0;this._handlers=null;
 var canvas=cc.Canvas.instance,parent=options.parent||canvas.node,design=screenSize(canvas),wide=design.width>design.height;
 var w=design.width,h=design.height;this.width=w;this.height=h;
 this.root=rect('AgentConversations',parent,w,h,0,0,cc.color(255,255,255));var fullBg=rect('FullScreenBackdrop',this.root,w+40,h+600,0,0,cc.color(255,255,255));fullBg.zIndex=-10;rect('HeaderBg',this.root,w,104,0,h/2-52,cc.color(237,237,237));rect('HeaderDivider',this.root,w,1,0,h/2-104,cc.color(220,220,220));this.root.zIndex=3000;this.root.addComponent(cc.BlockInputEvents);
 var self=this;label('Title',this.root,'消息中心',36,w-220,56,20,h/2-52,cc.color(25,25,25),true);
 this.back=button('Back',this.root,'‹',88,88,-w/2+48,h/2-52,function(){self._handlers&&self._handlers.back();});
 this.refresh=button('Refresh',this.root,'刷新',112,80,w/2-64,h/2-52,function(){self._handlers&&self._handlers.refresh();});
 this.status=label('Status',this.root,'',26,w-32,42,0,h/2-132,cc.color(135,76,76));
 this.creditBanner=rect('CreditNoticeBanner',this.root,w-32,44,0,h/2-112,cc.color(235,250,242));this.creditBanner.active=false;
 this.creditBannerLabel=label('CreditNoticeText',this.creditBanner,'',20,w-56,32,0,0,cc.color(7,154,78));
 var sh=h-246;this.scroll=node('Conversations',this.root,w-24,sh,0,-35);var scroll=this.scroll.addComponent(cc.ScrollView);scroll.horizontal=false;scroll.vertical=true;
 var viewport=node('view',this.scroll,w-24,sh,0,0);viewport.addComponent(cc.Mask);
 this.content=node('content',viewport,w-24,sh,0,sh/2);this.content.anchorY=1;scroll.content=this.content;
 this.more=button('More',this.root,'加载更多',210,80,0,-h/2+46,function(){self._handlers&&self._handlers.more();});
 try{var nav;try{nav=require('NativeBackNavigation');}catch(ignore){nav=require('./NativeBackNavigation');}this._releaseNativeBack=nav.register(this.root,function(){if(self._handlers)self._handlers.back();return true;});}catch(ignore){}
 this._loadAvatar=options.loadAvatar||function(url,done){cc.loader.load({url:url,type:'png'},done);};
}
RuntimeView.prototype.bind=function(handlers){this._handlers=handlers;};
RuntimeView.prototype._avatar=function(row,face,fallback,generation){
 if(!safeAvatar(row.avatar_url))return;var self=this;
 this._loadAvatar(row.avatar_url,function(error,texture){
  if(error||!texture||self._destroyed||generation!==self._generation||!cc.isValid(face)||!cc.isValid(self.root))return;
  var sprite=face.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=new cc.SpriteFrame(texture);fallback.node.active=false;
 });
};
function previewText(value,limit){
 var text=String(value||'').replace(/\s+/g,' ').trim(),status=text.match(/已完成|已取消|待付款|待代理确认|待代理处理|待处理|处理中/);
 if(/\b(?:PI|PO|RO)[A-Za-z0-9_-]{6,}/i.test(text)&&status){var kind=/回收|兑换/.test(text)?'金币回收':/购买|购币|充值/.test(text)?'购买金币':'订单';text=kind+' · '+status[0];}
 var count=Math.max(4,Math.min(24,limit||24)),chars=Array.from(text);
 return chars.length>count?chars.slice(0,count-1).join('')+'…':text;
}
exports.previewText=previewText;
RuntimeView.prototype.render=function(state){
 if(this._destroyed||!cc.isValid(this.root))return;
 var generation=++this._generation,self=this;this.refresh.interactable=!state.loading;this.more.interactable=!state.loading&&state.next_cursor!==null;this.more.node.active=state.next_cursor!==null;
 if(this.creditBanner&&cc.isValid(this.creditBanner))this.creditBanner.active=false;
 this.status.string=state.loading?'加载中…':state.error?'加载失败，请刷新重试':!state.items.length?'暂无消息':'';
 var old=this.content.children.slice();this.content.removeAllChildren();old.forEach(function(n){n.destroy();});
 var w=this.width-24,topPad=this.options.onAccountChanges?112:0;this.content.height=Math.max(this.scroll.height,topPad+state.items.length*140);
 if(this.options.onAccountChanges){
  var account=rect('AccountChanges',this.content,w,104,0,-52,cc.color(240,248,246));
  label('AccountIcon',account,'¥',32,60,52,-w/2+50,0,cc.color(13,116,92));
  label('AccountTitle',account,'账户变动提醒',34,w-180,46,8,24,cc.color(20,68,59),true);
  label('AccountSummary',account,'查看充值、回收与资金去向',28,w-180,42,8,-22,cc.color(91,116,111),true);
  label('AccountOpen',account,'›',32,42,52,w/2-32,0,cc.color(13,116,92));
  account.addComponent(cc.Button);account.on('click',function(){self.options.onAccountChanges(self.root);});
 }
 state.items.forEach(function(row,index){
  var credited=/已完成|已入账|已转入/.test(String(row.summary||''));
  var card=rect('Conversation_'+row.conversation_id,self.content,w,138,0,-topPad-69-index*140,cc.color(255,255,255));var b=card.addComponent(cc.Button);b.target=card;card.on('click',function(){if(self._handlers)self._handlers.select(row.conversation_id);});
  var left=-w/2+114, right=w/2-16, timeWidth=108, uidWidth=158;
  rect('Divider',card,right-left,1,(left+right)/2,-68,cc.color(237,237,237));
  var uid=String(row.agent_uid), hash=Array.from(uid).reduce(function(sum,c){return (sum*31+c.charCodeAt(0))>>>0;},0);
  var palette=[[7,193,96],[16,174,255],[250,157,59],[100,103,240],[238,102,102],[38,166,154]];
  var tint=palette[hash%palette.length];
  var face=rect('Avatar',card,84,84,-w/2+50,0,cc.color(tint[0],tint[1],tint[2]));
  var fallback=label('Initial',face,uid.slice(-2),24,56,56,0,0,cc.color(255,255,255));
  self._avatar(row,face,fallback,generation);
  function line(key,value,size,start,end,y,color){
   return label(key,card,value,size,end-start,44,(start+end)/2,y,color,true);
  }
  line('Nickname',row.nickname||row.agent_uid,34,left,right-timeWidth-12,20,cc.color(25,25,25));
  var summaryWidth=right-uidWidth-46-left,summary=line('Summary',previewText(row.summary,Math.floor(summaryWidth/23)),28,left,right-uidWidth-46,-20,credited?cc.color(7,154,78):cc.color(153,153,153));summary.overflow=cc.Label.Overflow.CLAMP;summary.lineHeight=28;
  line('Uid','代理 '+row.agent_uid,24,right-uidWidth-38,right-38,-20,cc.color(136,136,136));
  label('Time',card,formatTime(row.updated_at),23,timeWidth,26,right-timeWidth/2,20,cc.color(178,178,178));
  if(row.unread_count>0){
   var badge=rect('Unread',card,34,26,right-17,-20,cc.color(250,81,81));
   label('Count',badge,row.unreadLabel,15,32,24,0,0,cc.color(255,255,255));
  }
 });
};
RuntimeView.prototype.destroy=function(){if(this._releaseNativeBack)this._releaseNativeBack();if(this._destroyed)return;this._destroyed=true;this._generation++;this._handlers=null;if(cc.isValid(this.root)){this.root.removeFromParent();this.root.destroy();}};
function createRuntimeView(options){return new RuntimeView(options||{});}
exports.AgentConversationPanel=AgentConversationPanel;exports.createRuntimeView=createRuntimeView;exports.RuntimeView=RuntimeView;exports.formatTime=formatTime;
exports.open=function(options){var panel=new AgentConversationPanel(options);panel.attach();panel.refresh();return panel;};
