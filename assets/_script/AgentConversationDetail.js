var TradeChat;try{TradeChat=require('TradeChatPresentation');}catch(ignore){TradeChat=require('./TradeChatPresentation');}
var PlayerAvatar;try{PlayerAvatar=require('PlayerAvatar');}catch(ignore){PlayerAvatar=require('./PlayerAvatar');}
Object.defineProperty(exports,"__esModule",{value:true});
function invalid(){throw new Error('INVALID_CONVERSATION_MESSAGE');}
function integer(n){return typeof n==='number'&&isFinite(n)&&Math.floor(n)===n&&Math.abs(n)<=9007199254740991;}
function consultationImage(x){
 if(!x||typeof x!=='object'||typeof x.url!=='string'||!/^https:\/\/kgadmin\.w180\.cn\/api\/v1\/consultation-images\/[a-f0-9]{64}\.png\?expires=[0-9]{10}&signature=[a-f0-9]{64}$/.test(x.url)||!integer(x.width)||!integer(x.height)||x.width<1||x.height<1||x.width>4096||x.height>4096)invalid();
 return {url:x.url,width:x.width,height:x.height};
}
function normalizeMessage(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||!integer(x.message_id)||x.message_id<1||(x.sender_role!=='player'&&x.sender_role!=='agent')||x.type!=='text'||typeof x.content!=='string'||!integer(x.created_at)||x.created_at<0)invalid();
 var out={message_id:x.message_id,sender_role:x.sender_role,type:'text',content:x.content,created_at:x.created_at};if(x.sender_uid!==undefined){if(typeof x.sender_uid!=='string'||!/^[1-9][0-9]{0,9}$/.test(x.sender_uid)||typeof x.sender_name!=='string'||typeof x.sender_avatar_url!=='string'||(x.sender_avatar_url!==''&&!PlayerAvatar.safeUrl(x.sender_avatar_url)))invalid();out.sender_uid=x.sender_uid;out.sender_name=x.sender_name;out.sender_avatar_url=x.sender_avatar_url;out.sender_avatar_preset=x.sender_avatar_preset==null?null:x.sender_avatar_preset;if(out.sender_avatar_preset!==null&&(!Number.isInteger(out.sender_avatar_preset)||out.sender_avatar_preset<0||out.sender_avatar_preset>97))invalid();}if(x.image!=null)out.image=consultationImage(x.image);if(x.order){if(!/^[a-f0-9]{32}$/.test(x.order.order_id||'')||!['inbound','outbound'].includes(x.order.type)||typeof x.order.order_no!=='string'||typeof x.order.gold_amount!=='string')invalid();out.order=copy(x.order);}return out;
}
function normalizeMessages(input){
 if(!Array.isArray(input))invalid();var seen=Object.create(null),rows=[];
 input.forEach(function(raw){var x=normalizeMessage(raw),old=seen[x.message_id];if(old){if(JSON.stringify(old)!==JSON.stringify(x))invalid();return;}seen[x.message_id]=x;rows.push(x);});
 return rows.sort(function(a,b){return a.message_id-b.message_id;});
}
function copy(x){var out={};Object.keys(x).forEach(function(k){out[k]=x[k];});return out;}
function clientId(){var s=Date.now().toString(16);while(s.length<16)s='0'+s;for(var i=0;i<16;i++)s+=Math.floor(Math.random()*16).toString(16);return s;}
function AgentConversationDetail(options){
 options=options||{};var c=options.conversation;
 if(!c||typeof c.conversation_id!=='string'||! /^[0-9a-f]{32}$/.test(c.conversation_id)||typeof c.agent_uid!=='string'||! /^[1-9][0-9]{0,9}$/.test(c.agent_uid)||typeof c.nickname!=='string')throw new Error('INVALID_CONVERSATION');
 if(!options.api||['messages','send','read'].some(function(k){return typeof options.api[k]!=='function';}))throw new Error('Conversation messages/send/read API required');
 this.options=options;this.conversation=copy(c);this.api=options.api;this.view=options.view||null;this.items=[];this.after=0;this.loading=false;this.sending=false;this.error=null;this.sendError=null;this.readError=null;this._dead=false;this._bound=false;this._serial=0;this._timer=null;this._pendingSend=null;this._sendPromise=null;this._activeSendKind=null;this._activeSendPayload=null;this._readPromise=null;this._readTarget=0;this._readDone=0;
 this.setInterval=options.setInterval||setInterval;this.clearInterval=options.clearInterval||clearInterval;this.createClientId=options.createClientId||clientId;
}
AgentConversationDetail.prototype.getState=function(){return {conversation:copy(this.conversation),items:this.items.map(copy),loading:this.loading,sending:this.sending,error:this.error,sendError:this.sendError,readError:this.readError,after:this.after};};
AgentConversationDetail.prototype.attach=function(){
 if(this._dead)return this;if(!this.view)this.view=createRuntimeView(this.options);
 if(!this._bound){var self=this;this.view.bind({back:function(){if(self._dead)return;self.destroy();if(self.options.onBack)self.options.onBack();},messages:function(){if(!self._dead&&self.options.onMessages)self.options.onMessages();},qrcode:function(){self.showPaymentQr();},refresh:function(){self.refresh(true);},send:function(text){return self.send(text);},sendImage:function(image){return self.sendImage(image);},retryRead:function(){return self.retryRead();}});this._bound=true;}
 this._render();this.restorePaymentOrder();return this;
};
AgentConversationDetail.prototype.restorePaymentOrder=function(){
 if(this._orderLookup||typeof this.api.lastPaymentOrder!=='function')return Promise.resolve(this.options.paymentOrder||null);
 var self=this;this._orderLookup=Promise.resolve().then(function(){return self.api.lastPaymentOrder(self.conversation.agent_uid);}).then(function(order){if(!self._dead&&order&&self.view&&self.view.setPaymentOrder){self.options.paymentOrder=order;self.view.setPaymentOrder(order);}return order;}).catch(function(){return null;});return this._orderLookup;
};
AgentConversationDetail.prototype.showPaymentQr=function(){
 var self=this;if(this._qrOpening)return Promise.resolve(false);this._qrOpening=true;this._orderLookup=null;return this.restorePaymentOrder().then(function(order){self._qrOpening=false;if(self._dead||!self.view)return false;if(!order){if(self.view.paymentUnavailable)self.view.paymentUnavailable();return false;}if(self.view.showPaymentQr)self.view.showPaymentQr();return true;},function(){self._qrOpening=false;if(!self._dead&&self.view&&self.view.paymentUnavailable)self.view.paymentUnavailable();return false;});
};
AgentConversationDetail.prototype._render=function(){if(this._dead||!this.view)return false;try{return this.view.render(this.getState())!==false;}catch(e){return false;}};
AgentConversationDetail.prototype._showAndRead=function(){
 if(this._render()&&this.items.length){this._readTarget=Math.max(this._readTarget,this.items[this.items.length-1].message_id);this.retryRead();}
};
AgentConversationDetail.prototype.refresh=function(restart,refreshThrough){
 if(this._dead)return Promise.resolve(false);this.attach();var self=this,serial=++this._serial,target=restart===true?this.after:(refreshThrough||0),after=restart===true?0:this.after;this.loading=true;this.error=null;this._render();
 return Promise.resolve().then(function(){if(self._dead||serial!==self._serial)return null;return self.api.messages({conversation_id:self.conversation.conversation_id,after:after});}).then(function(page){
  if(self._dead||serial!==self._serial)return false;
  if(!page||!Array.isArray(page.items)||!integer(page.next_after)||page.next_after<after)invalid();
  if(page.items.some(function(x){return x&&x.conversation_id!==undefined&&x.conversation_id!==self.conversation.conversation_id;}))invalid();
  var incoming=normalizeMessages(page.items);if(incoming.some(function(x){return x.message_id>page.next_after;}))invalid();
  var merged={};self.items.concat(incoming).forEach(function(m){merged[m.message_id]=m;});var rows=normalizeMessages(Object.keys(merged).map(function(key){return merged[key];})),latestOrders={};rows.forEach(function(m){if(m.order)latestOrders[m.order.order_id]=m.order;});rows.forEach(function(m){if(!m.order)return;var live=latestOrders[m.order.order_id];['order_no','status','processing_at','acceptance_deadline_at','expires_at','server_now'].forEach(function(k){if(Object.prototype.hasOwnProperty.call(live,k))m.order[k]=live[k];});});var completed=Object.keys(latestOrders).filter(function(id){return latestOrders[id].status==='completed';}).sort().join(',');if(completed&&completed!==self._walletRefreshSignature){var prevCompleted=self._walletRefreshSignature||'';self._walletRefreshSignature=completed;if(typeof gPlayer!=='undefined'&&gPlayer.refreshBalances)gPlayer.refreshBalances();if(prevCompleted){try{var hallNode=cc.Canvas&&cc.Canvas.instance&&cc.Canvas.instance.node,hallComp=hallNode&&hallNode.getComponent('Hall'),hf=null;try{hf=require('HallFooter');}catch(e){hf=require('./HallFooter');}if(hallComp&&hf&&hf.record){Object.keys(latestOrders).forEach(function(id){var o=latestOrders[id];if(o.status==='completed'&&prevCompleted.indexOf(id)<0&&o.type==='inbound'){hf.record(hallComp,'充值入账提醒：订单 '+TradeChat.displayOrderNumber(o)+' 已完成，'+o.gold_amount+' 金币已转入您的银行余额，请查收。');}});}}catch(ignore){}}}self.items=rows;self.after=page.next_after;self.loading=false;self.error=null;self._showAndRead();if(incoming.length===100&&self.after<target)return self.refresh(false,target);return true;
 }).catch(function(e){if(self._dead||serial!==self._serial)return false;self.loading=false;self.error=e&&e.message||'加载失败';self._render();return false;});
};
AgentConversationDetail.prototype.send=function(content){
 if(this._dead)return Promise.resolve(false);
 if(this.sending)return this._activeSendKind==='text'&&this._activeSendPayload===content&&this._sendPromise||Promise.resolve(false);
 if(typeof content!=='string'||!content.trim()||content.length>2000){this.sendError='请输入1至2000字的文本消息';this._render();return Promise.resolve(false);}
 var self=this,pending=this._pendingSend;
 if(!pending||pending.content!==content)pending={client_id:this.createClientId(),content:content};
 this._pendingSend=pending;this._activeSendKind='text';this._activeSendPayload=content;this.sending=true;this.sendError=null;this._render();
 this._sendPromise=Promise.resolve().then(function(){if(self._dead)return null;return self.api.send({conversation_id:self.conversation.conversation_id,client_id:pending.client_id,content:pending.content});}).then(function(raw){
  if(self._dead)return false;if(raw&&raw.conversation_id!==undefined&&raw.conversation_id!==self.conversation.conversation_id)invalid();var message=normalizeMessage(raw);if(message.sender_role!=='player'||message.content!==pending.content)invalid();
  self.items=normalizeMessages(self.items.concat([message]));self._pendingSend=null;self.sending=false;self._activeSendKind=null;self._activeSendPayload=null;self._sendPromise=null;self.sendError=null;self._showAndRead();return true;
 }).catch(function(e){if(self._dead)return false;self.sending=false;self._activeSendKind=null;self._activeSendPayload=null;self._sendPromise=null;self.sendError=e&&e.message||'发送失败，请重试';self._render();return false;});
 return this._sendPromise;
};
AgentConversationDetail.prototype.sendImage=function(image){
 if(this._dead||!this.api.sendImage)return Promise.resolve(false);if(this.sending)return this._activeSendKind==='image'&&this._activeSendPayload===image&&this._sendPromise||Promise.resolve(false);
 if(typeof image!=='string'||image.length>350000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image))return Promise.resolve(false);
 var self=this,pending=this._pendingImage;if(!pending||pending.image!==image)pending={client_id:this.createClientId(),image:image};this._pendingImage=pending;this._activeSendKind='image';this._activeSendPayload=image;this.sending=true;this.sendError=null;this._render();
 this._sendPromise=Promise.resolve().then(function(){if(self._dead)return null;return self.api.sendImage({conversation_id:self.conversation.conversation_id,client_id:pending.client_id,image:pending.image});}).then(function(raw){
  if(self._dead)return false;if(raw&&raw.conversation_id!==undefined&&raw.conversation_id!==self.conversation.conversation_id)invalid();var message=normalizeMessage(raw);if(message.sender_role!=='player'||!message.image)invalid();self.items=normalizeMessages(self.items.concat([message]));self._pendingImage=null;self.sending=false;self._activeSendKind=null;self._activeSendPayload=null;self._sendPromise=null;self.sendError=null;self._showAndRead();return true;
 }).catch(function(e){if(self._dead)return false;self.sending=false;self._activeSendKind=null;self._activeSendPayload=null;self._sendPromise=null;self.sendError=e&&e.message||'图片发送失败';self._render();return false;});return this._sendPromise;
};
AgentConversationDetail.prototype.retryRead=function(){
 if(this._dead||this._readTarget<=this._readDone)return Promise.resolve(false);if(this._readPromise)return this._readPromise;
 var self=this,target=this._readTarget;this.readError=null;
 var work=Promise.resolve().then(function(){if(self._dead)return null;return self.api.read({conversation_id:self.conversation.conversation_id,message_id:target});}).then(function(){
  if(self._dead)return false;self._readDone=Math.max(self._readDone,target);self.readError=null;return true;
 }).catch(function(e){if(self._dead)return false;self.readError=e&&e.message||'已读确认失败';return false;});
 this._readPromise=work.then(function(ok){self._readPromise=null;if(!self._dead){self._render();if(ok&&self._readTarget>self._readDone)self.retryRead();}return ok;});return this._readPromise;
};
AgentConversationDetail.prototype.startPolling=function(){if(this._dead||this._timer!==null)return;var self=this;this._timer=this.setInterval(function(){if(!self._dead&&!self.loading)self.refresh();},2000);};
AgentConversationDetail .prototype.reflow=function(){
 if(this._dead||this.options.view||!this.view)return false;
 var visible=this.view.root.active,draft=this.view.input&&this.view.input.string;
 this.view.destroy();this.view=createRuntimeView(this.options);this._bound=false;this.attach();
 this.view.root.active=visible;if(draft!==undefined&&this.view.input)this.view.input.string=draft;return true;
};
AgentConversationDetail.prototype.destroy=function(){if(this._dead)return;this._dead=true;this._serial++;if(this._timer!==null){this.clearInterval(this._timer);this._timer=null;}this.loading=false;this.sending=false;this._activeSendKind=null;this._activeSendPayload=null;this._sendPromise=null;if(this.view)this.view.destroy();};
function node(name,parent,w,h,x,y){var n=new cc.Node(name);n.parent=parent;n.setContentSize(w,h);n.setPosition(x||0,y||0);return n;}
function rect(name,parent,w,h,x,y,tint){var n=node(name,parent,w,h,x,y),g=n.addComponent(cc.Graphics);g.fillColor=tint;g.roundRect(-w/2,-h/2,w,h,Math.min(8,w/2,h/2));g.fill();return n;}
function label(name,parent,value,size,w,h,x,y,left){var n=node(name,parent,w,h,x,y);n.active=false;var l=n.addComponent(cc.Label);l.overflow=cc.Label.Overflow.SHRINK;l.string=value;l.fontSize=size;l.lineHeight=size+6;l.overflow=cc.Label.Overflow.SHRINK;l.horizontalAlign=left?cc.Label.HorizontalAlign.LEFT:cc.Label.HorizontalAlign.CENTER;l.verticalAlign=cc.Label.VerticalAlign.CENTER;n.color=cc.color(62,43,79);n.setContentSize(w,h);n.active=true;return l;}
function fixedText(name,parent,value,size,w,h,x,y,left,wrap){var text=label(name,parent,value,size,w,h,x,y,left);text.enableWrapText=!!wrap;text.overflow=cc.Label.Overflow.CLAMP;text.node.setContentSize(w,h);return text;}
function copyPayment(value){if(!value)return;try{gNative.copy(value);if(!cc.sys.isNative&&typeof gUI!=='undefined')gUI.showTip('收款信息已复制');}catch(error){if(typeof gUI!=='undefined')gUI.showTip('复制失败，请重试');}}
function button(name,parent,value,w,h,x,y,action){
 var back=name==='Back',refresh=name==='Refresh'||name==='Retry',send=name==='Send'||name==='ConfirmQuick';
 var n=rect(name,parent,w,h,x,y,send?cc.color(35,87,170):cc.color(255,255,255)),b=n.addComponent(cc.Button);b.target=n;
 if(back){var g=n.getComponent(cc.Graphics);g.clear();g.strokeColor=cc.color(39,53,69);g.lineWidth=3;g.moveTo(5,10);g.lineTo(-5,0);g.lineTo(5,-10);g.stroke();}
 else {var t=label('Label',n,refresh?'刷新':value,refresh?23:22,w-10,h-4,0,0);t.node.color=send?cc.color(255,255,255):cc.color(35,87,170);}
 n.on('click',action);return b;
}
function chatLayout(w,h){var top=h/2-172,bottom=-h/2+176;return {headerBottom:h/2-160,composerTop:-h/2+168,viewportTop:top,viewportBottom:bottom,viewportHeight:Math.max(1,top-bottom),inputWidth:w-184};}
function messageGeometry(text,w){var max=Math.min(500,w-208),size=36,rows=String(text).split('\n'),units=function(t){return Array.from(t).reduce(function(n,c){return n+(c.codePointAt(0)>767?1:0.58);},0);},widest=Math.max.apply(Math,rows.map(units)),width=Math.min(max,Math.max(68,Math.ceil(widest*size)+32)),capacity=Math.max(1,(width-32)/size),lines=rows.reduce(function(n,t){return n+Math.max(1,Math.ceil(units(t)/capacity));},0);return {width:width,height:lines*46+30,lines:lines};}
exports.chatLayout=chatLayout;exports.messageGeometry=messageGeometry;
function time(seconds){var d=new Date(seconds*1000);if(!isFinite(d.getTime()))return '';var pad=function(n){return n<10?'0'+n:String(n);};return pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());}
exports.formatMessageTime=time;
var configureSearchAlignment=function(edit){
  if(!edit)return;
  function apply(){
    var width=edit.node.width,height=edit.node.height;
    [edit.textLabel,edit.placeholderLabel].forEach(function(label){if(!label)return;
      label.node.anchorX=0;label.node.anchorY=.5;
      label.horizontalAlign=cc.Label.HorizontalAlign.LEFT;label.verticalAlign=cc.Label.VerticalAlign.CENTER;
      label.enableWrapText=false;label.overflow=cc.Label.Overflow.CLAMP;
      label.node.setContentSize(Math.max(1,width-24),Math.max(1,height-8));label.node.setPosition(-width/2+12,0);
    });
  }
  if(!edit._kgSearchAlignment){edit._kgSearchAlignment=true;
    ['_updateTextLabel','_updatePlaceholderLabel'].forEach(function(name){var original=edit[name];if(typeof original==='function')edit[name]=function(){var result=original.apply(this,arguments);apply();return result;};});
  }
  apply();
};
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
function paymentState(order,now){
 var status=order&&order.status,raw=order&&order.expires_at,expiry=NaN;
 if(typeof raw==='string'){raw=raw.replace(' ','T').replace(/(\.[0-9]{3})[0-9]+/,'$1');if(!/(Z|[+-][0-9]{2}:[0-9]{2})$/.test(raw))raw+='Z';expiry=Date.parse(raw);}
 var canPay=status==='pending_payment'&&(!!order.processing_at||(isFinite(expiry)&&expiry>(now===undefined?Date.now():now)));
 var names={completed:'订单已完成，请勿再次付款',cancelled:'订单已取消，请勿付款',player_paid:'等待代理确认，请勿重复付款',disputed:'订单正在申诉，请勿重复付款'};
 return {canPay:canPay,text:canPay?'请核对收款方及订单金额':names[status]||(status==='pending_payment'?'订单已过期或状态待核对，请勿付款':'此订单当前不可付款')};
}
exports.paymentState=paymentState;
function RuntimeView(options){
 this.options=options;var viewUid=typeof gPlayer!=='undefined'?String(gPlayer.getInfo('uid')||''):'';this._identityGuard=function(){return !this._dead&&(typeof gPlayer!=='undefined'?String(gPlayer.getInfo('uid')||''):'')===viewUid;};
 this._dead=false;this.handlers=null;this._signature='';var canvas=cc.Canvas.instance,design=screenSize(canvas);this.width=design.width;this.height=design.height;var w=this.width,h=this.height,self=this,g=chatLayout(w,h);
 this.root=rect('AgentConversationDetail',options.parent||canvas.node,w,h,0,0,cc.color(237,237,237));this.root.zIndex=3100;this.root.addComponent(cc.BlockInputEvents);
 var fullBg=rect('FullScreenBackdrop',this.root,w+40,h+600,0,0,cc.color(237,237,237));fullBg.zIndex=-10;
 rect('Header',this.root,w,160,0,h/2-80,cc.color(237,237,237));rect('HeaderDivider',this.root,w,1,0,g.headerBottom,cc.color(229,232,237));
 button('Back',this.root,'‹',88,88,-w/2+48,h/2-46,function(){self.handlers&&self.handlers.back();});
 this.avatar=rect('Avatar',this.root,72,72,-w/2+106,h/2-60,cc.color(241,233,248));this.initial=label('Initial',this.avatar,'',28,54,54,0,0);this.initial.node.color=cc.color(111,75,143);
 this.avatar.active=false;var nameWidth=w-184,left=-nameWidth/2;
 this.title=label('Nickname',this.root,'',36,nameWidth,48,0,h/2-42,false);this.title.node.color=cc.color(36,42,52);
 this.uid=label('Uid',this.root,'',26,nameWidth,34,0,h/2-89,false);this.uid.node.color=cc.color(119,130,145);

 this.paymentOrder=options.paymentOrder||null;this.qrButton=button('PaymentQr',this.root,'收款信息',136,46,w/2-82,h/2-140,function(){if(self.handlers)self.handlers.qrcode();});this.qrButton.node.active=false;
 this.retry=button('ChatMenu',this.root,'•••',88,88,w/2-48,h/2-46,function(){self.showChatMenu();});
 this.status=label('Status',this.root,'',24,w-32,34,0,h/2-133);this.status.node.color=cc.color(153,93,75);
 this.retryImage=button('RetryChatImage',this.root,'重试图片',160,42,w/2-90,h/2-136,function(){self.chooseChatImage();});this.retryImage.node.active=false;
 var sh=g.viewportHeight,cy=(g.viewportTop+g.viewportBottom)/2;this.scroll=node('Messages',this.root,w-24,sh,0,cy);var scroll=this.scroll.addComponent(cc.ScrollView);scroll.horizontal=false;scroll.vertical=true;var viewport=node('view',this.scroll,w-24,sh,0,0);viewport.addComponent(cc.Mask);this.content=node('content',viewport,w-24,sh,0,sh/2);this.content.anchorY=1;scroll.content=this.content;this.scrollView=scroll;
 rect('Composer',this.root,w,168,0,-h/2+84,cc.color(247,247,247));rect('ComposerDivider',this.root,w,1,0,g.composerTop,cc.color(229,232,237));
 if(this.qrButton){this.qrButton.node.zIndex=2;this.qrButton.node.active=false;}
 var shortcuts=[['gift','回收金币'],['alipay','支付宝'],['wechat','微信收款'],['bank','银行卡'],['usdt','USDT']];
 this.shortcutStrip=rect('ChatShortcutStrip',this.root,w-16,64,0,-h/2+132,cc.color(245,247,250));var shortcutEdge=this.shortcutStrip.getComponent(cc.Graphics);shortcutEdge.strokeColor=cc.color(222,228,236);shortcutEdge.lineWidth=1;shortcutEdge.roundRect(-(w-16)/2+1,-31,w-18,62,10);shortcutEdge.stroke();
 var gap=8,shortcutWidth=Math.min(168,(w-36-gap*(shortcuts.length-1))/shortcuts.length);
 shortcuts.forEach(function(action,index){
  var x=(index-2)*(shortcutWidth+gap);
  var sb=button('Quick_'+action[0],self.shortcutStrip,action[1],shortcutWidth,48,x,0,function(){
   self.openQuickAction(options,action[0],action[1]);
  });
  var sg=sb.node.getComponent(cc.Graphics);
  if(sg){sg.clear();sg.fillColor=action[0]==='gift'?cc.color(255,245,235):cc.color(255,255,255);sg.roundRect(-shortcutWidth/2,-24,shortcutWidth,48,22);sg.fill();sg.strokeColor=action[0]==='gift'?cc.color(235,168,94):cc.color(202,216,232);sg.lineWidth=1.5;sg.roundRect(-shortcutWidth/2,-24,shortcutWidth,48,22);sg.stroke();}
  var sl=sb.node.getChildByName('Label').getComponent(cc.Label);sl.fontSize=24;sl.node.color=action[0]==='gift'?cc.color(196,102,24):cc.color(36,92,168);
 });

 this.shortcutStrip.active=true;var inputNode=rect('MessageInput',this.root,g.inputWidth,80,-76,-h/2+56,cc.color(255,255,255));this.input=inputNode.addComponent(cc.EditBox);this.input.inputMode=cc.EditBox.InputMode.ANY;this.input.inputFlag=cc.EditBox.InputFlag.DEFAULT;this.input.maxLength=2000;if(cc.EditBox.KeyboardReturnType)this.input.returnType=cc.EditBox.KeyboardReturnType.SEND;
 this._editing=false;inputNode.on('editing-did-began',function(){self._setEditing(true);self.followNativeKeyboard(true);});inputNode.on('editing-did-ended',function(){self.followNativeKeyboard(false);self._setEditing(false);});
 this.input.textLabel=label('TEXT_LABEL',inputNode,'',36,g.inputWidth-24,44,0,0,true);this.input.placeholderLabel=label('PLACEHOLDER_LABEL',inputNode,'输入消息…',30,g.inputWidth-24,44,0,0,true);this.input.placeholder='输入消息…';configureSearchAlignment(this.input);
 var submit=function(){if(!self.handlers||self._submitting||self.sendButton.interactable===false)return Promise.resolve(false);var value=self.input.string;self._submitting=true;return Promise.resolve().then(function(){return !self._dead&&self.handlers?self.handlers.send(value):false;}).then(function(ok){self._submitting=false;if(ok&&!self._dead&&self.input.string===value)self.input.string='';if(!self._dead)self.syncComposer();return ok;},function(){self._submitting=false;return false;});};
 button('ChooseChatImage',this.root,'＋',60,80,w/2-44,-h/2+56,function(){self.showAttachments();});button('ChooseEmoji',this.root,'☺',60,80,w/2-116,-h/2+56,function(){self.showEmoji();});
 this.sendButton=button('Send',this.root,'发送',80,80,w/2-44,-h/2+56,submit);inputNode.on('editing-return',submit);inputNode.on('text-changed',function(){self.syncComposer();});this.paintComposerIcons();this.syncComposer();this._baseScrollHeight=this.scroll.height;this._baseScrollY=this.scroll.y;
 this._countdownLabels=[];this._countdownTimer=setInterval(function(){if(self._dead)return;self._countdownLabels=self._countdownLabels.filter(function(item){if(!cc.isValid(item.label.node))return false;item.label.string=acceptanceCountdown(item.order,Date.now(),item.loadedAt);return true;});},1000);if(this._countdownTimer.unref)this._countdownTimer.unref();
 try{var navigation;try{navigation=require('NativeBackNavigation');}catch(ignore){navigation=require('./NativeBackNavigation');}this._releaseNativeBack=navigation.register(this.root,function(){return self.back();});}catch(ignore){}
}
RuntimeView.prototype.paintComposerIcons=function(){var root=this.root;[['ChooseEmoji','smile'],['ChooseChatImage','plus']].forEach(function(item){var n=root.getChildByName(item[0]),g=n.getComponent(cc.Graphics),l=n.getChildByName('Label');if(l)l.active=false;g.clear();g.strokeColor=cc.color(40,43,45);g.fillColor=cc.color(40,43,45);g.lineWidth=2.8;g.circle(0,0,22);g.stroke();if(item[1]==='plus'){g.moveTo(-12,0);g.lineTo(12,0);g.moveTo(0,-12);g.lineTo(0,12);g.stroke();}else{g.circle(-7,6,2.4);g.fill();g.circle(7,6,2.4);g.fill();g.moveTo(-10,-5);g.lineTo(-6,-11);g.lineTo(0,-13);g.lineTo(6,-11);g.lineTo(10,-5);g.stroke();}});};
RuntimeView.prototype.syncComposer=function(){if(!this.input||!this.sendButton)return;var has=!!String(this.input.string||'').trim();this.sendButton.node.active=has;var plus=this.root.getChildByName('ChooseChatImage');if(plus)plus.active=!has;if(this.syncImageRetry)this.syncImageRetry();};
RuntimeView.prototype.syncImageRetry=function(){
 if(!this.retryImage)return;var pending=!!this._pendingChatImage;this.retryImage.node.active=pending;this.retryImage.interactable=pending&&!this._choosingChatImage&&!this._stateSending;
 this.status.node.width=pending?this.width-208:this.width-32;this.status.node.x=pending?-88:0;
};
RuntimeView.prototype.layoutChatControls=function(){
 if(!this.scroll||!this.shortcutStrip)return;var g=chatLayout(this.width,this.height),resting=-this.height/2+132+(this._accessoryHeight||0),y=resting;
 if(this._keyboardTop>0)y=Math.max(resting,this.height/2-this._keyboardTop*this.height/1000+40);
 var accessory=this._accessoryHeight||0;
 ['Composer','ComposerDivider','MessageInput','ChooseEmoji','ChooseChatImage','Send'].forEach(function(name){
  var control=this.root.getChildByName(name);
  if(control){if(control._baseChatY===undefined)control._baseChatY=control.y;control.y=control._baseChatY+accessory;}
 },this);
 this.shortcutStrip.y=y;this.shortcutStrip.active=y+44<=g.viewportTop-80;
 var bottom=this.shortcutStrip.active?y+44:Math.min(g.viewportTop-80,Math.max(g.viewportBottom,this.height/2-this._keyboardTop*this.height/1000+12)),height=Math.max(1,g.viewportTop-bottom);
 this.scroll.height=height;this.scroll.y=(g.viewportTop+bottom)/2;this.scroll.getChildByName('view').height=height;this.content.y=height/2;
};
RuntimeView.prototype.accessoryHeight=function(height){return Math.max(0,Math.min(height,chatLayout(this.width,this.height).viewportHeight-80));};
RuntimeView.prototype.setAccessoryHeight=function(height){this._accessoryHeight=this.accessoryHeight(height);this.layoutChatControls();if(this.scrollView&&this.scrollView.scrollToBottom)this.scrollView.scrollToBottom(0);};
RuntimeView.prototype.updateKeyboardTop=function(top){this._keyboardTop=typeof top==='number'&&top>0&&top<=1000?top:0;this.layoutChatControls();};
RuntimeView.prototype.closeAccessories=function(){var self=this;['emojiOverlay','attachmentOverlay'].forEach(function(k){if(self[k]&&cc.isValid(self[k]))self[k].destroy();self[k]=null;});this.setAccessoryHeight(0);};
RuntimeView.prototype.showAttachments=function(){if(this.attachmentOverlay&&cc.isValid(this.attachmentOverlay)){this.closeAccessories();return;}this.closeAccessories();var self=this,w=this.width,h=this.accessoryHeight(200),panel=rect('ChatAttachments',this.root,w,h,0,-this.height/2+h/2,cc.color(247,247,247));panel.zIndex=90;panel.addComponent(cc.BlockInputEvents);this.attachmentOverlay=panel;this.setAccessoryHeight(h);[['photo','相册'],['camera','拍照']].forEach(function(item,i){
 var b=button('Attachment_'+item[0],panel,'',136,132,(i-.5)*w/2,12,function(){self.closeAccessories();self.chooseChatImage(item[0]==='camera'?'camera':'gallery');});
 var icon=node('Icon',b.node,48,48,0,17).addComponent(cc.Graphics);
 icon.strokeColor=cc.color(55,98,86);icon.lineWidth=3;
 if(item[0]==='camera'){
  icon.roundRect(-22,-16,44,31,5);icon.circle(0,-1,8);icon.moveTo(-12,15);icon.lineTo(-8,21);icon.lineTo(8,21);icon.lineTo(12,15);
 }else{
  icon.roundRect(-22,-18,44,36,5);icon.circle(-10,7,3);icon.moveTo(-18,-12);icon.lineTo(-6,-2);icon.lineTo(1,-8);icon.lineTo(10,2);icon.lineTo(19,-8);
 }
 icon.stroke();fixedText('Caption',b.node,item[1],23,124,34,0,-42);
 });};
RuntimeView.prototype.showChatMenu=function(){if(this.menuOverlay&&cc.isValid(this.menuOverlay)){this.menuOverlay.destroy();this.menuOverlay=null;return;}var self=this,w=230,h=156,panel=rect('ChatMenuOverlay',this.root,w,h,this.width/2-w/2-16,this.height/2-104-h/2,cc.color(255,255,255));panel.zIndex=100;panel.addComponent(cc.BlockInputEvents);this.menuOverlay=panel;button('MenuRefresh',panel,'刷新消息',w-16,60,0,36,function(){panel.destroy();self.menuOverlay=null;if(self.handlers){self.handlers.refresh();self.handlers.retryRead();}});button('MenuPayment',panel,'订单收款信息',w-16,60,0,-36,function(){panel.destroy();self.menuOverlay=null;if(self.handlers)self.handlers.qrcode();});};
RuntimeView.prototype.back=function(){
 var layers=['proofOverlay','paidOverlay','ratingOverlay','qrOverlay','orderOverlay','receivingOverlay','quickOverlay','emojiOverlay','attachmentOverlay','menuOverlay'];for(var i=0;i<layers.length;i++){var key=layers[i],n=this[key];if(n&&cc.isValid(n)){if(n._busy||n._submitting)return true;var closePath={paidOverlay:['PaidCard','ClosePaid'],ratingOverlay:['RatingCard','CloseRating'],receivingOverlay:['PlayerReceivingCard','CloseReceiving'],quickOverlay:['QuickActionCard','Close']}[key];if(closePath){var closeNode=n.getChildByName(closePath[0]);closeNode=closeNode&&closeNode.getChildByName(closePath[1]);if(closeNode&&closeNode.emit){closeNode.emit('click');return true;}}if(key==='proofOverlay'&&this.options.api.cancelImageSave)this.options.api.cancelImageSave();n.destroy();this[key]=null;if(key==='emojiOverlay'||key==='attachmentOverlay')this.setAccessoryHeight(0);return true;}}
 if(this.handlers)this.handlers.back();return true;
};
RuntimeView.prototype.chooseChatImage=function(source){
 if(source&&this._pendingChatImage){this.status.string='有待发图片，请先重试';return;}var self=this,api=this.options.api;if(this._choosingChatImage||!api||!api.choosePaymentProof||!this.handlers||!this._identityGuard())return;this._choosingChatImage=true;this.status.string=source==='camera'?'正在打开相机…':'从相册选择图片';
 Promise.resolve().then(function(){return self._pendingChatImage||api.choosePaymentProof(source==='camera'?'camera':'gallery');}).then(function(image){if(self._dead||!self._identityGuard())return false;if(!image)return false;self._pendingChatImage=image;self.status.string='正在发送图片…';return self.handlers.sendImage(image);}).then(function(ok){if(!self._dead){if(ok)self._pendingChatImage=null;self.status.string=ok?'图片已发送':self._pendingChatImage?'图片未发送，请重试':'';}}).catch(function(){if(!self._dead)self.status.string=self._pendingChatImage?'图片未发送，请重试':source==='camera'?'未能拍照，请重试或使用相册':'未能读取图片，请重新选择';}).then(function(){self._choosingChatImage=false;if(!self._dead)self.syncImageRetry();});
};
RuntimeView.prototype.showEmoji=function(){
 if(this.emojiOverlay&&cc.isValid(this.emojiOverlay)){this.closeAccessories();return;}this.closeAccessories();
 var self=this,w=this.width,h=this.accessoryHeight(340);if(h<180)return;var panel=rect('EmojiPanel',this.root,w,h,0,-this.height/2+h/2,cc.color(246,247,249));
 panel.zIndex=90;panel.addComponent(cc.BlockInputEvents);this.emojiOverlay=panel;this.setAccessoryHeight(h);
 rect('EmojiTopLine',panel,w,1,0,h/2-1,cc.color(224,228,234));
 var emojiHost=node('EmojiGrid',panel,w-20,h-116,0,2);
 var phraseHost=node('PhraseGrid',panel,w-20,h-116,0,2);phraseHost.active=false;
 var tabW=156,tabY=h/2-26;
 var tabEmoji=button('TabEmoji',panel,'常用表情',tabW,38,-tabW/2-8,tabY,function(){switchTab('emoji');});
 var tabPhrase=button('TabPhrase',panel,'快捷短语',tabW,38,tabW/2+8,tabY,function(){switchTab('phrase');});
 function styleTab(btn,on){
  var g=btn.node.getComponent(cc.Graphics);if(g){g.clear();g.fillColor=on?cc.color(7,193,96):cc.color(233,237,242);g.roundRect(-tabW/2,-19,tabW,38,19);g.fill();}
  var l=btn.node.getChildByName('Label').getComponent(cc.Label);l.fontSize=22;l.node.color=on?cc.color(255,255,255):cc.color(86,96,110);
 }
 function switchTab(next){emojiHost.active=next==='emoji';phraseHost.active=next==='phrase';styleTab(tabEmoji,next==='emoji');styleTab(tabPhrase,next==='phrase');}
 styleTab(tabEmoji,true);styleTab(tabPhrase,false);
 var symbols=['😀','😄','😁','😊','😍','🥰','😎','🥳','😂','🤣','😭','😅','🤔','🙏','👍','👌','🤝','❤️','🎉','🌹','💪','✅','💰','🔥','💯','👏','🙌','✨'];
 var cols=7,cellW=(w-28)/cols,cellH=Math.min(54,(h-124)/4);
 symbols.forEach(function(value,i){
  var col=i%cols,row=Math.floor(i/cols);
  var eb=button('Emoji_'+i,emojiHost,value,cellW-6,cellH-4,(col-(cols-1)/2)*cellW,(1.5-row)*cellH,function(){
   var text=String(self.input.string||'');if(text.length+value.length<=2000)self.input.string=text+value;self.syncComposer();
  });
  var eg=eb.node.getComponent(cc.Graphics);if(eg){eg.clear();eg.fillColor=cc.color(255,255,255,220);eg.roundRect(-(cellW-6)/2,-(cellH-4)/2,cellW-6,cellH-4,10);eg.fill();}
  eb.node.getChildByName('Label').getComponent(cc.Label).fontSize=34;
 });
 var phrases=['你好，在吗？','已付款，请查收','请问支持哪种收款？','麻烦尽快上分','感谢老板处理','稍等一下，马上转','收到，谢谢','请问如何回收金币？'];
 var pW=(w-44)/2,pH=cellH-4;
 phrases.forEach(function(textVal,i){
  var col=i%2,row=Math.floor(i/2);
  var pb=button('Phrase_'+i,phraseHost,textVal,pW,pH,(col-0.5)*(pW+12),(1.5-row)*cellH,function(){
   var cur=String(self.input.string||'');if(cur.length+textVal.length+(cur?1:0)<=2000)self.input.string=cur?cur+' '+textVal:textVal;self.syncComposer();
  });
  var pg=pb.node.getComponent(cc.Graphics);if(pg){pg.clear();pg.fillColor=cc.color(255,255,255);pg.roundRect(-pW/2,-pH/2,pW,pH,10);pg.fill();pg.strokeColor=cc.color(216,224,234);pg.lineWidth=1;pg.roundRect(-pW/2,-pH/2,pW,pH,10);pg.stroke();}
  var pl=pb.node.getChildByName('Label').getComponent(cc.Label);pl.fontSize=22;pl.node.color=cc.color(40,52,68);
 });
 var footerY=-h/2+26;
 var albumBtn=button('AlbumSticker',panel,'从相册发送图片表情',Math.min(280,w-190),40,-68,footerY,function(){self.closeAccessories();self.chooseChatImage();});
 var ag=albumBtn.node.getComponent(cc.Graphics);if(ag){ag.clear();ag.fillColor=cc.color(255,255,255);ag.roundRect(-albumBtn.node.width/2,-20,albumBtn.node.width,40,10);ag.fill();ag.strokeColor=cc.color(206,216,228);ag.lineWidth=1;ag.roundRect(-albumBtn.node.width/2,-20,albumBtn.node.width,40,10);ag.stroke();}
 albumBtn.node.getChildByName('Label').getComponent(cc.Label).fontSize=21;
 var delBtn=button('EmojiBackspace',panel,'删除',88,40,w/2-60,footerY,function(){var arr=Array.from(String(self.input.string||''));arr.pop();self.input.string=arr.join('');self.syncComposer();});
 var dg=delBtn.node.getComponent(cc.Graphics);if(dg){dg.clear();dg.fillColor=cc.color(235,239,245);dg.roundRect(-44,-20,88,40,10);dg.fill();}
 delBtn.node.getChildByName('Label').getComponent(cc.Label).fontSize=21;
};
function acceptanceCountdown(order,now,loadedAt){
 if(!order||['completed','cancelled','disputed','expired'].indexOf(order.status)>=0)return '';if(order.processing_at)return '代理已接单';if(order.status==='player_paid'||order.paid_at||order.player_confirmed_at)return '玩家已付款，等待代理处理（不自动取消）';var raw=order.acceptance_deadline_at||order.expires_at;if(typeof raw!=='string')return '等待代理接单';function parse(s){s=s.replace(' ','T').replace(/(\.\d{3})\d+/,'$1');if(!/(Z|[+-]\d{2}:\d{2})$/.test(s))s+='Z';return Date.parse(s);}var expiry=parse(raw),current=now===undefined?Date.now():now;if(order.server_now&&loadedAt!==undefined){var server=parse(order.server_now);if(isFinite(server))current=server+Math.max(0,current-loadedAt);}if(!isFinite(expiry))return '等待代理接单';var seconds=Math.max(0,Math.ceil((expiry-current)/1000));return seconds?'等待接单 '+('0'+Math.floor(seconds/60)).slice(-2)+':'+('0'+seconds%60).slice(-2):'受理时间已到，等待服务器确认';
}
exports.acceptanceCountdown=acceptanceCountdown;
var countdownClocks=Object.create(null);
function countdownSnapshot(order,now){now=now===undefined?Date.now():now;var key=order.order_id||order.order_no,stamp=TradeChat.eventSeconds({event_created_at:order.server_now}),old=countdownClocks[key];if(!key||stamp===null)return {order:order,loadedAt:now};var expected=old?old.stamp+Math.max(0,now-old.loadedAt)/1000:0;if(!old||stamp>old.stamp&&stamp>=expected-2){old=countdownClocks[key]={stamp:stamp,server:order.server_now,loadedAt:now};if(Object.keys(countdownClocks).length>1000)delete countdownClocks[Object.keys(countdownClocks)[0]];}var snapshot=copy(order);snapshot.server_now=old.server;return {order:snapshot,loadedAt:old.loadedAt};}
exports.countdownSnapshot=countdownSnapshot;
RuntimeView.prototype.trackCountdown=function(parent,order,w,x,y){var clock=countdownSnapshot(order),text=fixedText('AcceptanceCountdown',parent,acceptanceCountdown(clock.order,Date.now(),clock.loadedAt),24,w,36,x||0,y||0);text.node.color=cc.color(189,112,23);this._countdownLabels=this._countdownLabels||[];this._countdownLabels.push({label:text,order:clock.order,loadedAt:clock.loadedAt});return text;};
RuntimeView.prototype.openQuickAction=function(options,kind,title){
 if(this._dead||this.quickOverlay&&cc.isValid(this.quickOverlay))return;
 var self=this,uid=String(options.conversation.agent_uid);
 if(!/^[1-9][0-9]{0,9}$/.test(uid))return;
 var width=Math.min(kind==='gift'?680:580,this.width-28),height=Math.min(kind==='gift'?520:460,this.height-36);
 var shade=rect('QuickAction',this.root,this.width,this.height,0,0,cc.color(0,0,0,155));
 this.quickOverlay=shade;shade.zIndex=120;shade.addComponent(cc.BlockInputEvents);
 var card=rect('QuickActionCard',shade,width,height,0,0,cc.color(255,255,255));
 var busy=false,channel=null,channels=[],selected=0,intent=null,giftConfirmation=null,availability=null;
 var close=function(){if(!busy&&cc.isValid(shade)){shade.destroy();self.quickOverlay=null;}};
 var frame=card.getComponent(cc.Graphics);frame.strokeColor=cc.color(196,209,223);frame.lineWidth=1.5;frame.roundRect(-width/2,-height/2,width,height,12);frame.stroke();label('Title',card,kind==='gift'?'回收金币':title,32,width-128,44,0,height/2-36).node.color=cc.color(30,45,62);
 button('Close',card,'关闭',84,46,width/2-52,height/2-36,close);
 var info=fixedText('Channel',card,kind==='gift'?'交由代理 UID '+uid+' 回收':'正在读取收款渠道…',23,width-32,52,0,kind==='gift'?height/2-88:42,false,true);
 var amountRowY=kind==='gift'?24:-18,unitWidth=kind==='gift'?142:0,editWidth=kind==='gift'?width-44-unitWidth-10:width-40,editX=kind==='gift'?(unitWidth+10)/2:0;
 var editNode=rect('QuickAmount',card,editWidth,54,editX,amountRowY,cc.color(242,247,252));var amountBorder=editNode.getComponent(cc.Graphics);amountBorder.strokeColor=cc.color(130,159,194);amountBorder.lineWidth=2;amountBorder.roundRect(-editWidth/2,-27,editWidth,54,8);amountBorder.stroke();
 var sourceAsset='bank',bankSource,walletSource,receiving=null,inputUnit='gold',goldPercent=15000,unitDropdown=null,unitButton=null,conversionHint=null;
 function paintToggle(btn,active,text){
  if(!btn||!cc.isValid(btn.node))return;
  var g=btn.node.getComponent(cc.Graphics),w=btn.node.width,h=btn.node.height;
  g.clear();g.fillColor=active?cc.color(24,134,98):cc.color(236,243,250);g.roundRect(-w/2,-h/2,w,h,10);g.fill();
  g.strokeColor=active?cc.color(18,108,79):cc.color(160,182,206);g.lineWidth=2;g.roundRect(-w/2,-h/2,w,h,10);g.stroke();
  var lbl=btn.node.getChildByName('Label').getComponent(cc.Label);lbl.string=text;lbl.fontSize=24;lbl.node.color=active?cc.color(255,255,255):cc.color(45,66,90);
 }
 function paintReceivingButton(hasValue,text){
  if(!receivingButton||!cc.isValid(receivingButton.node))return;
  var g=receivingButton.node.getComponent(cc.Graphics),w=receivingButton.node.width,h=receivingButton.node.height;
  g.clear();g.fillColor=hasValue?cc.color(24,134,98):cc.color(230,126,34);g.roundRect(-w/2,-h/2,w,h,10);g.fill();
  var lbl=receivingButton.node.getChildByName('Label').getComponent(cc.Label);lbl.string=text;lbl.fontSize=24;lbl.node.color=cc.color(255,255,255);
 }
 function computeGiftGold(raw){
  var s=String(raw||'').trim();if(!s)return null;
  if(inputUnit==='gold'){return /^[1-9][0-9]{0,12}$/.test(s)?s:null;}
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(s)||!/[1-9]/.test(s))return null;
  var g=Math.round(Number(s)*goldPercent);return g>0&&Number.isSafeInteger(g)?String(g):null;
 }
 function updateConversionHint(){
  if(!conversionHint)return;
  var raw=String(input&&input.string||'').trim();
  if(!raw){conversionHint.string=inputUnit==='cny'?'按 1 元 = '+goldPercent.toLocaleString()+' 金币自动折算金币':'按 '+goldPercent.toLocaleString()+' 金币 = 1 元自动折算人民币';return;}
  var g=computeGiftGold(raw);
  if(!g){conversionHint.string=inputUnit==='cny'?'请输入有效人民币金额（最多两位小数）':'请输入有效正整数金币数量';return;}
  if(inputUnit==='cny'){conversionHint.string='实际回收 '+Number(g).toLocaleString()+' 金币（1元 = '+goldPercent.toLocaleString()+'金币）';}
  else {conversionHint.string='折合人民币约 ¥'+(Number(g)/goldPercent).toFixed(2)+'（1元 = '+goldPercent.toLocaleString()+'金币）';}
 }
 if(kind==='gift'){
  var rawRate=typeof gPlayer!=='undefined'&&gPlayer.getInfo?Number(gPlayer.getInfo('gold_percent')||gPlayer.getInfo('goldPercent')):NaN;
  if(Number.isSafeInteger(rawRate)&&rawRate>0)goldPercent=rawRate;
  var toggleW=(width-56)/2,toggleY=height/2-146;
  bankSource=button('SourceBank',card,'✓ 银行余额',toggleW,50,-toggleW/2-6,toggleY,function(){if(busy||intent)return;sourceAsset='bank';giftConfirmation=null;updateAvailable();paintToggle(bankSource,true,'✓ 银行余额');paintToggle(walletSource,false,'钱包余额');});
  walletSource=button('SourceWallet',card,'钱包余额',toggleW,50,toggleW/2+6,toggleY,function(){if(busy||intent)return;sourceAsset='wallet';giftConfirmation=null;updateAvailable();paintToggle(bankSource,false,'银行余额');paintToggle(walletSource,true,'✓ 钱包余额');});
  paintToggle(bankSource,true,'✓ 银行余额');paintToggle(walletSource,false,'钱包余额');
  var closeUnitDropdown=function(){if(unitDropdown&&cc.isValid(unitDropdown)){unitDropdown.destroy();unitDropdown=null;}};
  var setUnit=function(nextUnit){
   if(busy||intent)return;inputUnit=nextUnit;closeUnitDropdown();
   if(unitButton&&cc.isValid(unitButton.node))unitButton.node.getChildByName('Label').getComponent(cc.Label).string=(inputUnit==='cny'?'人民币 ▾':'金币 ▾');
   if(input){input.inputMode=inputUnit==='cny'?cc.EditBox.InputMode.DECIMAL:cc.EditBox.InputMode.NUMERIC;input.string='';}
   giftConfirmation=null;feedback.string='';updateAvailable();updateConversionHint();
  };
  unitButton=button('UnitSelect',card,'金币 ▾',unitWidth,54,-width/2+22+unitWidth/2,amountRowY,function(){
   if(busy||intent)return;
   if(unitDropdown&&cc.isValid(unitDropdown)){closeUnitDropdown();return;}
   unitDropdown=rect('UnitDropdown',card,unitWidth,108,-width/2+22+unitWidth/2,amountRowY-84,cc.color(255,255,255));
   unitDropdown.zIndex=20;var dg=unitDropdown.getComponent(cc.Graphics);dg.strokeColor=cc.color(130,159,194);dg.lineWidth=2;dg.roundRect(-unitWidth/2,-54,unitWidth,108,8);dg.stroke();
   [['gold','金币'],['cny','人民币']].forEach(function(item,idx){
    var opt=button('UnitOpt_'+item[0],unitDropdown,(inputUnit===item[0]?'✓ ':'')+item[1],unitWidth-8,46,0,26-idx*52,function(){setUnit(item[0]);});
    var og=opt.node.getComponent(cc.Graphics);og.clear();og.fillColor=inputUnit===item[0]?cc.color(230,245,239):cc.color(255,255,255);og.roundRect(-(unitWidth-8)/2,-23,unitWidth-8,46,6);og.fill();
    var ol=opt.node.getChildByName('Label').getComponent(cc.Label);ol.fontSize=23;ol.node.color=inputUnit===item[0]?cc.color(24,134,98):cc.color(45,66,90);
   });
  });
  var ug=unitButton.node.getComponent(cc.Graphics);ug.clear();ug.fillColor=cc.color(232,241,252);ug.roundRect(-unitWidth/2,-27,unitWidth,54,8);ug.fill();ug.strokeColor=cc.color(130,159,194);ug.lineWidth=2;ug.roundRect(-unitWidth/2,-27,unitWidth,54,8);ug.stroke();
  var ul=unitButton.node.getChildByName('Label').getComponent(cc.Label);ul.fontSize=23;ul.node.color=cc.color(30,68,128);
 }
 var available=null,allButton=null,availableGold=null,availableTimer=null;
 function updateAvailable(){if(!available)return;var raw=typeof gPlayer!=='undefined'?gPlayer.getInfo(sourceAsset==='wallet'?'gold':'bank'):null,number=typeof raw==='number'?raw:typeof raw==='string'&&/^[0-9]+$/.test(raw)?Number(raw):NaN;availableGold=Number.isSafeInteger(number)&&number>=0?String(number):null;var cnyAvail=availableGold===null?'':('（约 ¥'+(Math.floor(Number(availableGold)*100/goldPercent)/100).toFixed(2)+'）');var labelText=(sourceAsset==='bank'?'银行':'钱包')+'可回收：'+(availableGold===null?'读取中…':Number(availableGold).toLocaleString()+' 金币'+cnyAvail);available.string=labelText;available.node.active=true;var placeholder=inputUnit==='cny'?'输入人民币金额':'输入金币数量';if(input){input.placeholder=placeholder;input.placeholderLabel.string=placeholder;input.placeholderLabel.node.opacity=150;}if(allButton)allButton.interactable=availableGold!==null&&availableGold!=='0'&&!busy&&!intent;}
 if(kind==='gift'){available=fixedText('AvailableRecovery',card,'正在读取可回收金币…',22,width-44,34,0,height/2-198,true);available.node.color=cc.color(24,134,98);conversionHint=fixedText('ConversionHint',card,'',20,width-44,32,0,amountRowY-48,true);conversionHint.node.color=cc.color(86,105,126);allButton=button('AllRecovery',editNode,'全部',78,44,editWidth/2-45,0,function(){updateAvailable();if(!busy&&!intent&&availableGold!==null){input.string=inputUnit==='cny'?(Math.floor(Number(availableGold)*100/goldPercent)/100).toFixed(2):availableGold;giftConfirmation=null;updateConversionHint();}});if(typeof gPlayer!=='undefined'&&gPlayer.refreshBalances)gPlayer.refreshBalances();updateAvailable();availableTimer=setInterval(function(){if(self._dead||!cc.isValid(shade)){clearInterval(availableTimer);return;}updateAvailable();},1000);if(availableTimer.unref)availableTimer.unref();}
 var input=editNode.addComponent(cc.EditBox);
 input.inputMode=kind==='gift'?cc.EditBox.InputMode.NUMERIC:cc.EditBox.InputMode.DECIMAL;
 input.maxLength=13;
 input.textLabel=label('QuickText',editNode,'',25,editWidth-24,44,0,0,true);
 input.placeholderLabel=label('QuickPlaceholder',editNode,kind==='gift'?'输入金币数量':'输入人民币金额',24,editWidth-24,44,0,0,true);
 input.placeholder=kind==='gift'?'输入金币数量':'输入人民币金额';
 configureSearchAlignment(input);if(kind==='gift'){[input.textLabel,input.placeholderLabel].forEach(function(text){text.node.width=Math.max(80,editWidth-104);});updateAvailable();updateConversionHint();}input.placeholderLabel.node.opacity=150;
 editNode.on('editing-did-began',function(){self._setEditing(true);});
 editNode.on('editing-did-ended',function(){self._setEditing(false);});
 var feedback=label('QuickFeedback',card,'',22,width-36,48,0,kind==='gift'?-height/2+102:-110);feedback.node.color=cc.color(198,56,48);
 if(kind==='gift')fixedText('ReceivingHint',card,'创建后可点击聊天框「+」发送自己的收款码',21,width-44,62,0,-height/2+174,false,true);
 editNode.on('text-changed',function(){if(kind==='gift'){updateConversionHint();var g=computeGiftGold(input.string);if(availableGold!==null&&g!==null){feedback.string=Number(g)>Number(availableGold)?'超过当前可回收数量 '+Number(availableGold).toLocaleString()+' 金币':'';}else{feedback.string='';}giftConfirmation=null;}});
 var next=button('NextChannel',card,'切换渠道',128,36,0,92,function(){
  if(!busy&&!intent){if(availability&&availability.can_checkout===false){loadChannels();return;}selected=(selected+1)%channels.length;showChannel();}
 });
 next.node.active=false;
 function showChannel(){
  channel=channels[selected]||null;
  info.string=channel?channel.name+' · '+channel.min_amount+' 至 '+channel.max_amount+' 元':'代理未启用此收款方式';
  next.node.active=channels.length>1;
  var old=card.getChildByName('FixedAmounts');if(old)old.destroy();var amounts=channel&&Array.isArray(channel.fixed_amounts)?channel.fixed_amounts:[];var strip=node('FixedAmounts',card,width-40,44,0,-68);amounts.slice(0,6).forEach(function(amount,i){button('Fixed_'+i,strip,'¥'+amount,(width-50)/Math.min(amounts.length,6)-4,38,(i-(Math.min(amounts.length,6)-1)/2)*(width-50)/Math.min(amounts.length,6),0,function(){if(!busy&&!intent)input.string=amount;});});
  if(availability&&availability.can_checkout===false){channel=null;info.string=availability.unavailable_reason==='agent_offline'?'代理当前离线，暂不能创建订单':'代理已暂停接单，暂不能创建订单';}
  next.node.active=channels.length>1||!!(availability&&availability.can_checkout===false);var nextText=next.node.getChildByName('Label');if(nextText)nextText.getComponent(cc.Label).string=availability&&availability.can_checkout===false?'刷新状态':'切换渠道';
  submit.interactable=!!channel;
 }
 function loadChannels(){
  submit.interactable=false;
  return Promise.resolve().then(function(){return options.api.channels({agent_uid:uid});}).then(function(data){
   if(self._dead||!cc.isValid(shade))return;
   channels=(Array.isArray(data.items)?data.items:[]).filter(function(item){return item.kind===kind||(kind==='usdt'&&item.kind==='other'&&/\bUSDT\b/i.test(item.name));});
   availability=data;if(availability.unavailable_reason==='agent_offline')availability=Object.assign({},availability,{can_checkout:true});selected=0;showChannel();
  }).catch(function(error){if(cc.isValid(shade)){channel=null;submit.interactable=false;info.string=error&&error.definitive?error.message:'收款渠道暂不可用，请关闭后重新打开';}});
 }
 var submit=button('ConfirmQuick',card,kind==='gift'?'创建回收订单':'创建订单',width-44,54,0,-height/2+40,function(){
  if(busy||!self._identityGuard())return;
  var amount=String(input.string||'').trim();
  if(kind==='gift'){
   updateAvailable();if(availableGold===null){feedback.string='余额尚未读取，请稍后重试';return;}
   var goldAmount=computeGiftGold(amount);
   if(!goldAmount){feedback.string=inputUnit==='cny'?'请输入有效人民币金额（最多两位小数）':'请输入有效金币数量';return;}
   if(Number(goldAmount)>Number(availableGold)){feedback.string='超过当前可回收数量 '+Number(availableGold).toLocaleString()+' 金币';return;}
   if(intent&&intent.gold_amount!==goldAmount){feedback.string='上一笔请求待确认，请按原金额重试';return;}
   if(!intent)intent={agent_uid:uid,gold_amount:goldAmount,source_asset:sourceAsset,
    request_id:'redeem_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2)};
   busy=true;submit.interactable=false;feedback.string='正在创建回收订单…';
   options.api.redeem(intent).then(function(result){
    if(self._dead||!cc.isValid(shade))return;
    busy=false;close();gUI.showTip('回收订单已创建：'+TradeChat.displayOrderNumber(result.order));
   }).catch(function(error){
    if(!cc.isValid(shade))return;
    busy=false;submit.interactable=true;feedback.string=error&&error.definitive?error.message:error&&error.wasSent===false?'尚未发出请求，请恢复连接后重试':'结果待确认，请按原金额重试';
   });
   return;
  }
  if(!channel||!/^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/.test(amount)||Number(amount)<Number(channel.min_amount)||Number(amount)>Number(channel.max_amount)){
   feedback.string='请输入渠道限额内的有效金额';return;
  }
  if(channel.fixed_amounts&&channel.fixed_amounts.length&&channel.fixed_amounts.indexOf(Number(amount).toFixed(2))<0){feedback.string='请选择渠道提供的固定金额';return;}
  if(intent&&intent.amount!==amount){feedback.string='上一笔请求待确认，请按原金额重试';return;}
  if(!intent)intent={agent_uid:uid,channel_id:channel.channel_id,channel_version:channel.version,amount:amount,
   request_id:'recharge_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2)};
  busy=true;submit.interactable=false;feedback.string='正在创建订单…';
  Promise.resolve().then(function(){return options.api.checkout(intent);}).then(function(result){
   if(self._dead||!cc.isValid(shade))return;
   busy=false;close();options.paymentOrder=result.order;
   return self.showCheckoutPayment(result.order);
  }).catch(function(error){
   if(!cc.isValid(shade))return;
   busy=false;
   if(error&&error.definitive){intent=null;feedback.string=error.message;loadChannels();}
   else {submit.interactable=true;feedback.string=error&&error.wasSent===false?'尚未发出请求，请恢复连接后重试':'结果待确认，请按原金额重试';}
  });
 });
 if(kind!=='gift'){
  loadChannels();
 }
};
RuntimeView.prototype.showPlayerReceiving=function(previous,done){
 var self=this,api=this.options.api;if(this.receivingOverlay&&cc.isValid(this.receivingOverlay))return;var w=Math.min(680,this.width-32),h=Math.min(620,this.height-36),shade=rect('PlayerReceivingOverlay',this.root,this.width,this.height,0,0,cc.color(15,26,44,190));shade.zIndex=1300;shade.addComponent(cc.BlockInputEvents);this.receivingOverlay=shade;var card=rect('PlayerReceivingCard',shade,w,h,0,0,cc.color(255,255,255)),kind=previous&&previous.kind||'alipay',qr=previous&&previous.qr_upload_id||null,previewUrl=previous&&previous._previewUrl,picking=false;
 fixedText('Title',card,'我的收款方式',27,w-100,40,0,h/2-34);button('CloseReceiving',card,'×',40,40,w/2-28,h/2-30,function(){if(!picking){shade.destroy();self.receivingOverlay=null;}});
 var kinds=['alipay','wechat','bank','usdt','other'],names=['支付宝','微信','银行卡','USDT','其他'],buttons=[],fields={};
 kinds.forEach(function(k,i){buttons.push(button('ReceivingKind_'+k,card,names[i],(w-36)/5-4,40,(i-2)*(w-36)/5,h/2-88,function(){if(picking)return;if(kind!==k){kind=k;qr=null;previewUrl=null;var oldPreview=card.getChildByName('ReceivingQrPreview');if(oldPreview)oldPreview.destroy();}update();}));});
 var spec=[['recipient','收款人'],['account','收款账号 / 地址'],['bank_name','开户行'],['bank_branch','支行（选填）'],['usdt_network','网络，例如 TRC20']];
 spec.forEach(function(f,i){var y=h/2-151-i*65,wrap=rect('ReceivingField_'+f[0],card,w-40,56,0,y,cc.color(242,247,252)),edit=wrap.addComponent(cc.EditBox);edit.inputMode=cc.EditBox.InputMode.ANY;edit.inputFlag=cc.EditBox.InputFlag.DEFAULT;edit.maxLength=128;edit.string=previous&&previous[f[0]]||'';edit.textLabel=label('TEXT_LABEL',wrap,'',22,w-64,42,0,0,true);edit.placeholderLabel=label('PLACEHOLDER_LABEL',wrap,f[1],20,w-64,42,0,0,true);edit.placeholder=f[1];configureSearchAlignment(edit);fields[f[0]]=edit;});
 var hint=fixedText('ReceivingHint',card,'',17,w-36,38,0,-h/2+76,false,true),choose=button('ChooseReceivingQr',card,'从相册上传我的收款码',w-40,44,0,h/2-279,function(){if(picking)return;picking=true;choose.interactable=false;hint.string='请选择您自己的收款码';Promise.resolve().then(function(){return api.choosePaymentProof();}).then(function(image){if(!image)return null;if(self._dead||!cc.isValid(shade)||!self._identityGuard())return null;hint.string='正在上传收款码…';return api.uploadReceivingQr({request_id:'receiving_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2),image:image});}).then(function(result){if(self._dead||!cc.isValid(shade)||!self._identityGuard())return;if(result){qr=result.qr_upload_id;previewUrl=result.qr_image_url;hint.string='收款码已选择，仅用于当前回收订单';if(TradeChat.safeImage(result.qr_image_url)){var preview=card.getChildByName('ReceivingQrPreview');if(preview)preview.destroy();preview=node('ReceivingQrPreview',card,112,112,0,-105);cc.loader.load({url:result.qr_image_url,type:'png'},function(error,texture){if(error||!texture||!cc.isValid(preview)||!self._identityGuard())return;var sprite=preview.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=new cc.SpriteFrame(texture);});}}else hint.string='已取消选图';}).catch(function(){if(cc.isValid(shade)&&self._identityGuard())hint.string='上传未完成，请重新选择';}).then(function(){picking=false;if(cc.isValid(shade))choose.interactable=true;});});
 function update(){spec.forEach(function(f){var active=kind==='bank'?f[0]!=='usdt_network':kind==='usdt'?['account','usdt_network'].indexOf(f[0])>=0:['recipient','account'].indexOf(f[0])>=0;fields[f[0]].node.active=active;});if(kind==='usdt'){fields.account.node.y=h/2-151;fields.usdt_network.node.y=h/2-216;}else{fields.account.node.y=h/2-216;}choose.node.active=kind!=='bank';choose.node.y=kind==='usdt'?h/2-286:h/2-279;hint.string=qr?'已上传本人的收款码':kind==='bank'?'请填写收款人、卡号及开户行':kind==='usdt'?'请核对网络与地址；二维码选填':'请上传您本人的收款二维码';buttons.forEach(function(b,i){b.node.getChildByName('Label').color=kind===kinds[i]?cc.color(14,137,101):cc.color(92,111,137);});}
 button('ConfirmReceiving',card,'使用此收款方式',w-40,46,0,-h/2+38,function(){if(picking||!self._identityGuard())return;var value={kind:kind};spec.forEach(function(f){if(fields[f[0]].node.active){var text=String(fields[f[0]].string||'').trim();if(text)value[f[0]]=text;}});if(kind==='bank'&&(!value.recipient||!value.account||!value.bank_name)){hint.string='请填写收款人、银行卡号和开户行';return;}if(kind==='usdt'&&(!value.account||!value.usdt_network)){hint.string='请填写地址和网络';return;}if(['alipay','wechat','other'].indexOf(kind)>=0&&!qr){hint.string='请从相册上传您的收款码';return;}if(qr&&kind!=='bank'){value.qr_upload_id=qr;value._previewUrl=previewUrl;}shade.destroy();self.receivingOverlay=null;done(value);});update();
 if(TradeChat.safeImage(previewUrl)){
  var viewUrl=previewUrl;
  button('OpenReceivingPreview',card,'查看已选收款码',w-40,48,0,-105,function(){
   if(previewUrl===viewUrl&&self._identityGuard())self.showProof(viewUrl,'我的收款码');
  });
 }
};
RuntimeView.prototype.showCheckoutPayment=function(receipt){
 var self=this,api=this.options.api,id=receipt&&receipt.order_id,serial=(this._paymentLookupSerial||0)+1;this._paymentLookupSerial=serial;this.setPaymentOrder(receipt);
 function alive(){return !self._dead&&serial===self._paymentLookupSerial&&(!self._identityGuard||self._identityGuard());}
 return Promise.resolve().then(function(){if(!alive()||!api||typeof api.order!=='function')return null;return api.order(id);}).then(function(result){
  if(!alive())return false;var order=result&&result.order,agent=self.options.conversation&&self.options.conversation.agent_uid;
  if(!order||order.order_id!==id||order.type!=='inbound'||!order.payment_channel||typeof order.payment_channel!=='object'||String(order.agent_uid)!==String(agent))throw new Error('PAYMENT_DETAILS_UNAVAILABLE');
  self.setPaymentOrder(order);self.showPaymentQr();return true;
 }).catch(function(){if(!alive())return false;var text='订单已创建，收款信息暂不可用，请刷新订单';if(self.status)self.status.string=text;if(typeof gUI!=='undefined'&&gUI.showTip)gUI.showTip(text);return false;});
};
RuntimeView.prototype.setPaymentOrder=function(order){this.paymentOrder=order;if(this.qrButton)this.qrButton.node.active=false;};
RuntimeView.prototype.paymentUnavailable=function(){if(this.qrOverlay&&cc.isValid(this.qrOverlay))this.qrOverlay.destroy();this.qrOverlay=null;if(this.status)this.status.string='订单状态暂时无法确认，请稍后重试收款码';if(typeof gUI!=='undefined'&&gUI.showTip)gUI.showTip('订单状态暂时无法确认，请稍后重试');};
RuntimeView.prototype.showPaymentQr=function(){
 var order=this.paymentOrder;if(!order||this._dead)return;if(order.type!=='inbound'&&order.type!=='outbound'){this.paymentUnavailable();return;}var payment=TradeChat.payment(order),self=this,w=Math.min(640,this.width-28),h=Math.min(payment.qrUrl?720:520,this.height-44);
 if(this.qrOverlay&&cc.isValid(this.qrOverlay))this.qrOverlay.destroy();var shade=rect('PaymentQrOverlay',this.root,this.width,this.height,0,0,cc.color(0,0,0,165));shade.zIndex=1150;shade.addComponent(cc.BlockInputEvents);this.qrOverlay=shade;
 var card=rect('PaymentQrCard',shade,w,h,0,0,cc.color(255,255,255));button('CloseQr',card,'×',52,52,w/2-36,h/2-38,function(){shade.destroy();self.qrOverlay=null;});
 fixedText('QrTitle',card,(payment.title==='收款信息'?payment.title:payment.title+' · 收款信息'),32,w-140,44,0,h/2-42).node.color=cc.color(30,45,63);
 fixedText('QrAmount',card,'订单金额 ¥'+order.cny_amount,30,w-48,40,0,h/2-90).node.color=cc.color(24,134,98);
 var viewport=node('PaymentFieldsView',card,w-36,h-206,0,-18),mask=node('view',viewport,w-36,h-206,0,0);mask.addComponent(cc.Mask);var content=node('content',mask,w-36,h-206,0,(h-206)/2);content.setAnchorPoint(.5,1);var scroll=viewport.addComponent(cc.ScrollView);scroll.content=content;scroll.horizontal=false;scroll.vertical=true;var y=0;
 function paragraph(name,text,size,tint){if(!text)return;var height=TradeChat.lines(text,content.width-24,size)*(size+8)+14;var t=fixedText(name,content,text,size,content.width-24,height,0,-y-height/2,true,true);t.node.color=tint||cc.color(86,102,119);y+=height+10;}
 paragraph('QrOrderNo','订单号 '+TradeChat.displayOrderNumber(order),22);var state=paymentState(order);paragraph('QrOrderStatus',order.type==='inbound'?state.text:payment.notice,24,state.canPay?cc.color(35,98,125):cc.color(167,93,57));
 payment.fields.forEach(function(field){var textWidth=content.width-124,lines=TradeChat.lines(field.value,textWidth,26),height=lines*34+46,row=rect('PaymentField_'+field.key,content,content.width,height,0,-y-height/2,cc.color(245,248,251));fixedText('FieldLabel',row,field.label,20,textWidth,28,-48,height/2-20,true).node.color=cc.color(105,118,132);fixedText('FieldValue',row,field.value,26,textWidth,lines*34,-48,-12,true,true).node.color=cc.color(30,42,56);button('Copy_'+field.key,row,'复制',78,46,content.width/2-48,0,function(){if(!self._dead&&cc.isValid(shade,true))copyPayment(field.value);});y+=height+12;});
 if(payment.qrUrl){var side=Math.min(280,content.width-32),row=rect('ReceivingQr',content,content.width,side+54,0,-y-(side+54)/2,cc.color(247,249,251)),image=node('QrImage',row,side,side,0,14),hint=fixedText('QrLoading',row,'正在加载收款码…',22,content.width-20,34,0,14);fixedText('QrImageHint',row,'点击放大，可保存到本地',22,content.width-20,34,0,-side/2-10).node.color=cc.color(88,104,120);var open=row.addComponent(cc.Button);row.on('click',function(){self.showProof(payment.qrUrl,payment.title+'收款码');});cc.loader.load({url:payment.qrUrl,type:'png'},function(error,texture){if(self._dead||!cc.isValid(shade,true))return;if(error||!texture){hint.string='收款码加载失败，请刷新订单重试';return;}var sprite=image.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=new cc.SpriteFrame(texture);var ratio=(texture.width||1)/(texture.height||1);image.setContentSize(ratio>1?side:side*ratio,ratio>1?side/ratio:side);hint.node.active=false;});y+=side+64;}
 if(payment.notice&&order.type==='inbound')paragraph('PaymentNotice',payment.notice,22,cc.color(167,93,57));paragraph('PaymentInstructions',payment.instructions,22);content.height=Math.max(viewport.height,y);
 var canConfirmPay=order.type==='inbound'&&state.canPay&&self.options.api&&typeof self.options.api.markPaid==='function';
 if(canConfirmPay){
  var confirmBtn=button('ConfirmPayFromQr',card,'请核对收款方，实际付款后再确认',w-36,56,0,-h/2+40,function(){if(self._dead||!cc.isValid(shade))return;shade.destroy();self.qrOverlay=null;self.showPaid(order);});
  var cg=confirmBtn.node.getComponent(cc.Graphics);cg.clear();cg.fillColor=cc.color(24,134,98);cg.roundRect(-(w-36)/2,-28,w-36,56,10);cg.fill();
  var cl=confirmBtn.node.getChildByName('Label').getComponent(cc.Label);cl.fontSize=24;cl.node.color=cc.color(255,255,255);
 }else{
  fixedText('QrNotice',card,order.type!=='inbound'?'请在聊天中核对玩家收款信息':state.canPay?'请核对收款方，实际付款后再确认':'历史收款信息，请勿再次付款',22,w-36,46,0,-h/2+36,false,true).node.color=cc.color(142,100,62);
 }
};
RuntimeView.prototype.showOrder=function(id){
 var self=this,api=this.options.api,serial=(this._orderSerial||0)+1;this._orderSerial=serial;if(!api||!api.order||(this._identityGuard&&!this._identityGuard()))return;
 return api.order(id).then(function(result){
  if(self._dead||serial!==self._orderSerial||(self._identityGuard&&!self._identityGuard()))return;var order=result.order;if(!order||order.order_id!==id)throw new Error('Invalid order');
  self.drawOrder(order);
 }).catch(function(){if(!self._dead&&(!self._identityGuard||self._identityGuard()))gUI.showTip('订单暂不可用，请刷新重试');});
};
RuntimeView.prototype.drawOrder=function(order){
 var self=this,api=this.options.api,id=order.order_id;if(this._dead||(this._identityGuard&&!this._identityGuard())||this.orderOverlay&&this.orderOverlay._busy)return;this._openOrder=order;
  if(self.orderOverlay&&cc.isValid(self.orderOverlay))self.orderOverlay.destroy();var w=Math.min(720,self.width-32),h=Math.min(520,self.height-40),shade=rect('OrderOverlay',self.root,self.width,self.height,0,0,cc.color(15,26,44,180));shade.zIndex=1100;shade.addComponent(cc.BlockInputEvents);self.orderOverlay=shade;var card=rect('OrderDetail',shade,w,h,0,0,cc.color(255,255,255));
  button('CloseOrder',card,'×',44,44,w/2-30,h/2-30,function(){shade.destroy();self.orderOverlay=null;self._openOrder=null;});fixedText('OrderTitle',card,order.type==='outbound'?'金币回收订单':'购买金币订单',26,w-120,38,0,h/2-35).node.color=cc.color(30,60,82);
  fixedText('OrderCoins',card,order.gold_amount+' 金币',32,w-48,44,0,h/2-88).node.color=cc.color(24,119,129);fixedText('OrderYuan',card,'订单金额 ¥'+order.cny_amount,22,w-48,34,0,h/2-132).node.color=cc.color(57,76,95);
  var flow=TradeChat.flow(order),timeline=node('OrderFlow',card,w-48,90,0,h/2-193),stepWidth=(w-48)/5;
  flow.steps.forEach(function(step,i){var x=(i-2)*stepWidth,tint=step.state==='done'?cc.color(43,150,95):step.state==='current'?cc.color(35,87,170):cc.color(177,187,197);if(i){var line=rect('FlowLine_'+i,timeline,stepWidth-34,2,x-stepWidth/2,18,step.state==='done'?cc.color(43,150,95):cc.color(215,222,229));}var n=node('FlowStep_'+i,timeline,stepWidth,80,x,0);n._flowState=step.state;fixedText('FlowIcon',n,step.state==='done'?'✓':step.state==='current'?'●':'○',29,40,36,0,18).node.color=tint;fixedText('FlowLabel',n,step.label,20,stepWidth-4,44,0,-22,false,true).node.color=tint;});
  var state=flow.exception||({completed:'订单已完成',cancelled:'订单已取消',pending_payment:'等待玩家付款',player_paid:'玩家已声明付款，等待代理核款',pending_agent_accept:'等待代理接单'})[order.status]||'代理处理中';if(!flow.exception&&order.processing_at&&!['completed','cancelled'].includes(order.status))state=order.status==='player_paid'?'代理已接单，正在核款':'代理正在处理';fixedText('OrderStatus',card,state,25,w-48,38,0,h/2-258).node.color=flow.exception?cc.color(178,79,55):cc.color(40,111,132);
  self.trackCountdown(card,order,w-48,0,h/2-368);fixedText('OrderId',card,TradeChat.displayOrderNumber(order),21,w-48,30,0,h/2-294).node.color=cc.color(124,137,149);var source=order.source_asset==='wallet'?'钱包余额':'银行余额';fixedText('OrderNotice',card,order.type==='outbound'?'请在聊天核对您的收款信息；金币按订单从'+source+'回收':'声明付款不代表到账；代理核款完成后金币转入银行',22,w-48,50,0,h/2-334,false,true).node.color=cc.color(113,127,141);
  if(order.type==='outbound'&&order.player_receiving)button('ViewPlayerReceiving',card,'查看我的收款方式',w-48,38,0,-h/2+143,function(){self.setPaymentOrder(order);self.showPaymentQr();});
  if(TradeChat.safeImage(order.proof_image_url))button('ViewProof',card,'查看付款凭证（如有）',w-48,42,0,-h/2+94,function(){shade.destroy();self.orderOverlay=null;self.showProof(order.proof_image_url);});
  if(order.status==='completed'&&order.rating){var action=ratingAction(order.rating);if(action.canRate&&api.rateOrder)button('RateAgent',card,action.label,w-48,34,0,-h/2+44,function(){self.showRating(id,order.rating);});else fixedText('SubmittedRating',card,action.label,18,w-48,30,0,-h/2+44).node.color=cc.color(181,125,22);}
  if(order.type==='inbound'&&!['completed','cancelled'].includes(order.status)){
   var canDeclare=order.status==='pending_payment'&&typeof api.markPaid==='function';button('PayOrder',card,'查看收款方式',canDeclare?(w-56)/2:w-48,42,canDeclare?-(w-48)/4:0,-h/2+94,function(){shade.destroy();self.orderOverlay=null;self.setPaymentOrder(order);self.showPaymentQr();});if(canDeclare)button('PaidOrder',card,'我已付款',(w-56)/2,42,(w-48)/4,-h/2+94,function(){shade.destroy();self.orderOverlay=null;self.showPaid(order);});
   if(!order.processing_at)button('CancelOrder',card,'取消订单',w-48,34,0,-h/2+44,function(){if(shade._busy)return;shade._busy=true;api.cancelOrder(id).then(function(){if(cc.isValid(shade))shade.destroy();self.orderOverlay=null;self.showOrder(id);}).catch(function(){shade._busy=false;gUI.showTip('取消未确认，请刷新核对状态');});});
  }

};
RuntimeView.prototype.projectOpenOrder=function(items){
 var current=this._openOrder;if(!current||!this.orderOverlay||!cc.isValid(this.orderOverlay)||this.orderOverlay._busy)return;
 var live=null;(items||[]).forEach(function(message){if(message.order&&message.order.order_id===current.order_id)live=message.order;});if(!live)return;
 var merged=copy(current),keys=['status','processing_at','acceptance_deadline_at','expires_at','proof_image_url','version','rating'],changed=false;
 keys.forEach(function(key){if(Object.prototype.hasOwnProperty.call(live,key)){if(JSON.stringify(current[key])!==JSON.stringify(live[key]))changed=true;merged[key]=live[key];}});
 if(!changed)return;if(live.server_now)merged.server_now=live.server_now;this.drawOrder(merged);
 if(merged.status==='completed'&&current.status!=='completed'&&this.options.api.order){var self=this;this.options.api.order(merged.order_id).then(function(result){if(!self._dead&&self._openOrder===merged&&self.orderOverlay&&cc.isValid(self.orderOverlay)&&result&&result.order&&result.order.order_id===merged.order_id&&result.order.status==='completed')self.drawOrder(result.order);}).catch(function(){});}
};
RuntimeView.prototype.showPaid=function(order){
 if(this._dead||!order||order.type!=='inbound'||order.status!=='pending_payment'||!this.options.api.markPaid)return;
 if(this.paidOverlay&&cc.isValid(this.paidOverlay))return;
 var self=this,api=this.options.api,id=order.order_id,w=Math.min(520,this.width-28),h=Math.min(460,this.height-32),busy=false;
 this._paidDrafts=this._paidDrafts||{};var draft=this._paidDrafts[id]||(this._paidDrafts[id]={image:null,proofRequestId:null,attachmentId:null});
 var shade=rect('PaidOverlay',this.root,this.width,this.height,0,0,cc.color(15,26,44,190));shade.zIndex=1250;shade.addComponent(cc.BlockInputEvents);this.paidOverlay=shade;
 var card=rect('PaidCard',shade,w,h,0,0,cc.color(255,255,255));
 label('PaidTitle',card,'付款完成确认',30,w-100,44,0,h/2-40).node.color=cc.color(31,62,96);
 var notice=label('PaidNotice',card,'请实际转账后再确认。截图可选；代理确认收款后，金币转入您的银行。',24,w-44,96,0,h/2-116);notice.enableWrapText=true;
 var info=label('ProofSelection',card,draft.image?'已选择截图':'未选择截图，也可直接确认付款',22,w-40,42,0,-24);info.node.color=cc.color(99,116,132);
 var feedback=label('PaidFeedback',card,'',21,w-40,60,0,-82);feedback.enableWrapText=true;
 button('ClosePaid',card,'×',38,38,w/2-28,h/2-30,function(){if(!busy){shade.destroy();self.paidOverlay=null;}});
 var choose=button('ChoosePaymentProof',card,'选择付款截图（可选）',w-44,48,0,30,function(){
  if(busy||draft.proofRequestId)return;if(!api.choosePaymentProof){feedback.string='此设备无法选图，可不选截图直接确认';return;}
  busy=true;choose.interactable=false;submit.interactable=false;feedback.string='请从相册选择付款截图';
  Promise.resolve().then(function(){return api.choosePaymentProof();}).then(function(image){if(self._dead||!cc.isValid(shade))return;if(image){draft.image=image;info.string='已选择截图，确认时上传';}feedback.string='';}).catch(function(){if(cc.isValid(shade))feedback.string='未能读取截图，可不选截图直接确认';}).then(function(){busy=false;if(cc.isValid(shade)){choose.interactable=true;submit.interactable=true;}});
 });
 var submit=button('ConfirmPaid',card,'我已付款，通知代理',w-44,54,0,-h/2+42,function(){
  if(busy)return;busy=true;choose.interactable=false;submit.interactable=false;feedback.string=draft.image&&!draft.attachmentId?'正在上传付款截图…':'正在通知代理…';
  var upload=Promise.resolve();
  if(draft.image&&!draft.attachmentId){if(!draft.proofRequestId)draft.proofRequestId='proof_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2);upload=upload.then(function(){return api.uploadPaymentProof({order_id:id,request_id:draft.proofRequestId,image:draft.image});}).then(function(result){draft.attachmentId=result.attachment_id;});}
  upload.then(function(){return api.markPaid(id);}).then(function(result){
   if(self._dead||!cc.isValid(shade))return;if(!result||!result.order||result.order.order_id!==id||['player_paid','completed'].indexOf(result.order.status)<0)throw Error('Invalid paid receipt');
   delete self._paidDrafts[id];shade.destroy();self.paidOverlay=null;gUI.showTip('已通知代理，请等待代理确认收款');
   if(self.handlers&&typeof self.handlers.send==='function'){try{self.handlers.send('付款完成，请尽快处理。');}catch(ignore){}}
   self.showOrder(id);
  }).catch(function(error){if(!cc.isValid(shade))return;busy=false;if(error&&error.definitive&&['invalid_order_proof','invalid_image','file_too_large'].indexOf(error.errorCode)>=0){draft.image=null;draft.proofRequestId=null;info.string='未选择截图，也可直接确认付款';}submit.interactable=true;choose.interactable=!draft.proofRequestId;feedback.string=error&&error.definitive?error.message:'结果待确认，请重试原请求或刷新订单核对';});
 });
 var sg=submit.node.getComponent(cc.Graphics);sg.clear();sg.fillColor=cc.color(24,134,98);sg.roundRect(-(w-44)/2,-27,w-44,54,10);sg.fill();
 var sl=submit.node.getChildByName('Label').getComponent(cc.Label);sl.fontSize=24;sl.node.color=cc.color(255,255,255);
 choose.interactable=!draft.proofRequestId;
};
RuntimeView.prototype.showRating=function(id,rating){
 var self=this,w=Math.min(420,this.width-28),h=280,score=0,locked=false,modifying=!!(rating&&rating.review_requested),reviewId=modifying?rating.review_id:undefined;
 if(modifying&&(!Number.isSafeInteger(reviewId)||reviewId<1)){gUI.showTip('修改申请信息已变化，请刷新订单');return;}
 if(self.ratingOverlay&&cc.isValid(self.ratingOverlay))self.ratingOverlay.destroy();
 var shade=rect('RatingOverlay',self.root,self.width,self.height,0,0,cc.color(15,26,44,190));shade.zIndex=1250;shade.addComponent(cc.BlockInputEvents);self.ratingOverlay=shade;
 var card=rect('RatingCard',shade,w,h,0,0,cc.color(255,255,255));
 label('RatingTitle',card,modifying?'修改本次服务评价':'本次代理服务评分',23,w-60,36,0,91).node.color=cc.color(31,62,96);
 var hint=label('RatingHint',card,modifying?'请主动选择星级并确认本次修改申请':'请选择星级；如需调整请联系代理沟通',15,w-28,30,0,-20);hint.node.color=cc.color(115,129,146);
 var stars=[];
 for(var i=1;i<=5;i++)(function(value){
  var b=button('ChooseStar_'+value,card,'★',48,52,(value-3)*57,29,function(){if(locked)return;score=value;stars.forEach(function(star,index){star.node.getChildByName('Label').color=index<score?cc.color(235,171,40):cc.color(185,196,210);});});
  b.node.getChildByName('Label').color=cc.color(185,196,210);b.node.getChildByName('Label').getComponent(cc.Label).fontSize=36;stars.push(b);
 })(i);
 button('CloseRating',card,'×',32,32,w/2-24,h/2-24,function(){if(!shade._submitting){shade.destroy();self.ratingOverlay=null;}});
 var submit=button('SubmitRating',card,modifying?'确认修改评价':'提交评价',w-48,42,0,-91,function(){
  if(shade._submitting||(self._identityGuard&&!self._identityGuard()))return;if(!score){hint.string='请先选择1至5星';return;}
  locked=true;shade._submitting=true;submit.interactable=false;hint.string='正在提交评价…';
  self.options.api.rateOrder(id,score,reviewId).then(function(result){
   if(self._dead||!cc.isValid(shade)||(self._identityGuard&&!self._identityGuard()))return;
   if(!result||result.order_id!==id||result.score!==score)throw new Error('Invalid rating receipt');
   shade.destroy();self.ratingOverlay=null;gUI.showTip('感谢评价');if(self.options.onRated)self.options.onRated();self.showOrder(id);
  }).catch(function(){if(!cc.isValid(shade))return;shade._submitting=false;submit.interactable=true;hint.string='结果未确认，可重试当前星级或重新打开订单核对';});
 });
};
RuntimeView.prototype.showProof=function(url,title){
 if(this._dead||!TradeChat.safeImage(url)||this.proofOverlay&&cc.isValid(this.proofOverlay,true))return;
 var self=this,w=this.width,h=this.height,shade=rect('ProofOverlay',this.root,w,h,0,0,cc.color(22,34,49,250)),api=this.options.api;shade.zIndex=1400;shade.addComponent(cc.BlockInputEvents);this.proofOverlay=shade;
 fixedText('ProofTitle',shade,title||'订单付款凭证',25,w-150,42,0,h/2-38).node.color=cc.color(255,255,255);
 button('CloseProof',shade,'×',48,48,w/2-34,h/2-36,function(){if(api&&api.cancelImageSave)api.cancelImageSave();shade.destroy();self.proofOverlay=null;});
 var image=node('ProofImage',shade,w-48,h-220,0,20),hint=fixedText('ProofLoading',shade,'正在加载图片…',18,w-60,40,0,0);hint.node.color=cc.color(238,241,245);
 var save=button('SaveProof',shade,'保存到本地',Math.min(300,w-80),46,0,-h/2+36,function(){if(!api||!api.saveImage){gUI.showTip('当前设备暂不支持保存');return;}save.interactable=false;hint.node.y=-h/2+90;hint.string='正在准备保存，请选择本地位置';hint.node.active=true;api.saveImage(url).then(function(saved){if(self._dead||!cc.isValid(shade,true))return;hint.string=saved?'图片已保存':'已取消保存';save.interactable=true;}).catch(function(){if(self._dead||!cc.isValid(shade,true))return;hint.string='保存未完成，请刷新图片后重试';save.interactable=true;});});
 cc.loader.load({url:url,type:'png'},function(error,texture){if(self._dead||!cc.isValid(shade,true)||(self._identityGuard&&!self._identityGuard()))return;if(error||!texture){hint.string='加载失败，请返回订单刷新后重试';save.interactable=false;return;}var sprite=image.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=new cc.SpriteFrame(texture);var scale=Math.min((w-48)/(texture.width||1),(h-220)/(texture.height||1));image.setContentSize((texture.width||1)*scale,(texture.height||1)*scale);hint.node.active=false;});
};
RuntimeView.prototype.followNativeKeyboard=function(active){
 clearInterval(this._keyboardTimer);this._keyboardTimer=null;this.updateKeyboardTop(0);var self=this;
 if(!active||!cc.sys.isNative||cc.sys.os!==cc.sys.OS_ANDROID)return;
 this._keyboardTimer=setInterval(function(){if(self._dead||!cc.isValid(self.shortcutStrip)){clearInterval(self._keyboardTimer);return;}try{self.updateKeyboardTop(jsb.reflection.callStaticMethod('org/cocos2dx/lib/Cocos2dxEditBox','getKeyboardEditorTopPermille','()I'));}catch(ignore){self.updateKeyboardTop(0);}},50);
};
RuntimeView.prototype._setEditing=function(value){if(value&&this._dead)return;if(this._editing===value)return;this._editing=value;if(value&&this.closeAccessories)this.closeAccessories();var c=typeof cc!=='undefined'?cc:null;if(c)c._kgChatInputEditingCount=Math.max(0,(c._kgChatInputEditingCount||0)+(value?1:-1));};
RuntimeView.prototype.bind=function(handlers){this.handlers=handlers;};
function visibleMessages(items){return TradeChat.visibleMessages(items);}
exports.visibleMessages=visibleMessages;
RuntimeView.prototype.render=function(state){
 if(this._dead||!cc.isValid(this.root)||!this.root.activeInHierarchy)return false;
 PlayerAvatar.apply(this.avatar,state.conversation.avatar_url,this.initial);
 this.title.string=TradeChat.clipName(state.conversation.card_label||state.conversation.nickname||('代理 '+state.conversation.agent_uid),Math.max(4,Math.floor((this.width-184)/36)));this.title.overflow=cc.Label.Overflow.CLAMP;this.title.node.setContentSize(this.width-184,48);this.uid.string='代理ID：'+state.conversation.agent_uid;this.initial.string=String(state.conversation.agent_uid).slice(-2);this._stateSending=!!state.sending;this.sendButton.interactable=!state.sending;this.syncComposer();this.retry.interactable=!state.loading;
 this.status.node.color=state.sendError||state.error?cc.color(175,67,49):cc.color(118,128,138);this.status.string=state.sendError?(this._pendingChatImage?'图片未发送，请重试':'发送失败，原文已保留，请重试'):state.error?'消息加载失败，请点刷新重试':state.readError?'已读状态未同步，请重试':state.sending?'正在发送…':state.loading?'正在加载消息…':this._pendingChatImage?'有待发图片，请重试':'';
 this.projectOpenOrder(state.items);
 var signature=JSON.stringify(state.items)+state.items.filter(function(m){return m.order&&m.order.type==='inbound';}).map(function(m){return paymentState(m.order).canPay?'pay':'blocked';}).join(',');if(signature===this._signature)return true;
 var follow=this._signature==='';if(!follow&&typeof this.scrollView.getScrollOffset==='function'&&typeof this.scrollView.getMaxScrollOffset==='function'){var offset=this.scrollView.getScrollOffset(),maximum=this.scrollView.getMaxScrollOffset();follow=Math.abs(maximum.y-offset.y)<60;}
 var previous=this._lastMessageId||0,last=state.items[state.items.length-1];if(last&&last.message_id>previous&&last.sender_role==='player')follow=true;this._lastMessageId=last?last.message_id:0;this._signature=signature;
 this._countdownLabels=(this._countdownLabels||[]).filter(function(item){return cc.isValid(item.label.node);});var old=this.content.children.slice();this.content.removeAllChildren();old.forEach(function(n){n.destroy();});var y=4,w=this.width-24,lastTime=0,paymentShown={};
 visibleMessages(state.items).forEach(function(message){
  var eventStamp=message.order?TradeChat.eventSeconds(message.order):null,stamp=eventStamp===null?message.created_at:eventStamp;if(!lastTime||stamp-lastTime>=300){var clock=label('Time_'+message.message_id,this.content,time(stamp),26,w-36,34,0,-y-14);clock.node.color=cc.color(146,154,166);y+=48;}lastTime=stamp;
  if(message.order){
   var order=message.order,event=TradeChat.event(order),right=event.actor?event.actor==='player':message.sender_role==='player',side=right?1:-1,cw=Math.min(460,w-196),x=side*(w/2-100-cw/2),ch=184;
   if(event.kind==='receiving'){}else if(event.compact){var note=fixedText('OrderEvent_'+message.message_id,this.content,event.heading+' · 点击查看订单',24,w-40,42,0,-y-21);note.node.color=cc.color(118,128,140);note.node.addComponent(cc.Button);note.node.on('click',function(){this.showOrder(order.order_id);},this);y+=56;}
   else{
    var actor=rect('OrderAvatar_'+message.message_id,this.content,72,72,side*(w/2-46),-y-36,cc.color(230,235,240)),initial=label('Initial',actor,event.actor==='admin'?'管':event.actor==='system'?'系':right?'我':'代',22,40,40,0,0);
    if(event.actor!=='admin'&&event.actor!=='system')PlayerAvatar.apply(actor,{avatar_url:message.sender_avatar_url||(right?PlayerAvatar.ownValue():state.conversation.avatar_url),avatar_preset:message.sender_avatar_preset},initial);
    var completed=event.kind==='complete'&&event.status==='completed',orderCard=rect('OrderCard_'+message.message_id,this.content,cw,ch,x,-y-ch/2,completed?cc.color(249,216,166):cc.color(247,179,88));
    fixedText('TransferIcon',orderCard,completed?'✓':'↗',36,48,48,-cw/2+36,30).node.color=cc.color(255,255,255);
    fixedText('OrderKind',orderCard,event.heading,26,cw-92,38,30,54,true).node.color=cc.color(86,57,25);
    fixedText('OrderAmount',orderCard,event.kind==='create'&&order.type==='inbound'?'¥'+order.cny_amount:order.gold_amount+' 金币',34,cw-92,46,30,10,true).node.color=cc.color(79,51,21);
    fixedText('OrderSummary',orderCard,event.kind==='create'&&order.type==='inbound'?order.gold_amount+' 金币':'订单金额 ¥'+order.cny_amount,22,cw-28,30,0,-30,true).node.color=cc.color(117,87,48);
    var footer=rect('TransferFooter',orderCard,cw,40,0,-ch/2+20,cc.color(255,250,242));
    var caption=order.type==='outbound'?(event.kind==='create'?'回收订单 · 请核对玩家收款信息':'金币回收 · 点击查看详情'):'购买金币 · 点击查看详情';
    fixedText('OrderState',footer,caption,22,cw-24,32,0,0,true).node.color=cc.color(139,118,87);
    var orderButton=orderCard.addComponent(cc.Button);orderButton.target=orderCard;orderCard.on('click',function(){this.showOrder(order.order_id);},this);y+=ch+20;
   }
   function receivingAvatar(key,ownerRight){var ownerSide=ownerRight?1:-1,face=rect('ReceivingAvatar_'+message.message_id+'_'+key,this.content,72,72,ownerSide*(w/2-46),-y-36,cc.color(230,235,240)),fallback=label('Initial',face,ownerRight?'我':'代',22,40,40,0,0),sameSender=message.sender_role===(ownerRight?'player':'agent');PlayerAvatar.apply(face,{avatar_url:sameSender&&message.sender_avatar_url||(ownerRight?PlayerAvatar.ownValue():state.conversation.avatar_url),avatar_preset:sameSender?message.sender_avatar_preset:undefined},fallback);}
   function imageCard(url,title,ownerRight){if(!TradeChat.safeImage(url))return;receivingAvatar.call(this,'image',ownerRight===undefined?right:ownerRight);var sideLength=Math.min(220,cw-40),qrCard=rect('OrderQr_'+message.message_id,this.content,cw,sideLength+58,x,-y-(sideLength+58)/2,cc.color(255,255,255)),image=node('QrImage',qrCard,sideLength,sideLength,0,14);fixedText('QrCaption',qrCard,title,22,cw-24,36,0,-(sideLength+58)/2+22).node.color=cc.color(93,113,130);qrCard.addComponent(cc.Button);qrCard.on('click',function(){this.showProof(url,title);},this);cc.loader.load({url:url,type:'png'},function(error,texture){if(error||!texture||!cc.isValid(image,true))return;var sprite=image.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=new cc.SpriteFrame(texture);var ratio=(texture.width||1)/(texture.height||1);image.setContentSize(ratio>1?sideLength:sideLength*ratio,ratio>1?sideLength/ratio:sideLength);});y+=sideLength+72;}
   if((event.paymentAllowed&&order.payment_channel||order.type==='outbound'&&['create','receiving'].indexOf(event.kind)>=0&&order.player_receiving)&&!paymentShown[order.order_id]){
    paymentShown[order.order_id]=true;x=(order.type==='outbound'?1:-1)*(w/2-100-cw/2);var receiving=TradeChat.payment(order),details=receiving.fields.map(function(f){return f.label+'：'+f.value;}).join('\n');if(details&&receiving.notice)details+='\n'+receiving.notice;
    if(details){receivingAvatar.call(this,'fields',order.type==='outbound');var height=TradeChat.lines(details,cw-28,24)*32+114,fields=rect('ReceivingFields_'+message.message_id,this.content,cw,height,x,-y-height/2,cc.color(255,255,255));fixedText('ReceivingState',fields,order.type==='outbound'?'本订单玩家收款信息':paymentState(order).canPay?'按此订单收款信息核对':'历史收款信息，请勿再次付款',20,cw-28,30,0,height/2-22,true);fixedText('ReceivingValues',fields,details,24,cw-28,height-108,0,6,true,true).node.color=cc.color(49,63,77);button('CopyReceiving',fields,'复制收款信息',cw-28,44,0,-height/2+26,function(){copyPayment(receiving.copyText);});y+=height+16;}
    if(receiving.qrUrl)imageCard.call(this,receiving.qrUrl,order.type==='outbound'?'玩家提供的收款码 · 点击放大':paymentState(order).canPay?(receiving.kind==='usdt'?'USDT收款码 · 数量请与代理确认':'¥'+order.cny_amount+' · 收款码（点击放大 / 保存）'):'历史收款码 · 请勿再次付款',order.type==='outbound');
   }
   if(event.kind==='complete'&&order.proof_image_url)imageCard.call(this,order.proof_image_url,'付款凭证（如有） · 点击查看');
   if(!message.image)return;
  }
  if(message.image){
   var photo=consultationImage(message.image),maxSide=Math.min(280,w-208),scale=Math.min(maxSide/photo.width,maxSide/photo.height,1),iw=Math.max(40,photo.width*scale),ih=Math.max(40,photo.height*scale);
   var imageRight=message.sender_role==='player',imageSide=imageRight?1:-1,pictureX=imageSide*(w/2-100-(iw+20)/2),pictureAvatar=rect('ImageAvatar_'+message.message_id,this.content,72,72,imageSide*(w/2-46),-y-36,cc.color(230,235,240)),pictureInitial=label('Initial',pictureAvatar,imageRight?'我':'代',22,40,40,0,0);PlayerAvatar.apply(pictureAvatar,{avatar_url:message.sender_avatar_url||(imageRight?PlayerAvatar.ownValue():state.conversation.avatar_url),avatar_preset:message.sender_avatar_preset},pictureInitial);var pictureCard=rect('ConsultationImage_'+message.message_id,this.content,iw+20,ih+48,pictureX,-y-(ih+48)/2,cc.color(255,255,255)),picture=node('Picture',pictureCard,iw,ih,0,12),hint=label('ImageHint',pictureCard,'正在加载图片…',20,iw,30,0,-ih/2-8);
   var pictureButton=pictureCard.addComponent(cc.Button);pictureButton.target=pictureCard;pictureCard.on('click',function(){this.showProof(photo.url,'咨询图片');},this);
   cc.loader.load({url:photo.url,type:'png'},function(error,texture){if(this._dead||!cc.isValid(picture))return;if(error||!texture){hint.string='加载失败，请点刷新重试';this._imageRefreshAttempts=this._imageRefreshAttempts||{};if(!this._imageRefreshAttempts[message.message_id]){this._imageRefreshAttempts[message.message_id]=true;if(this.handlers&&this.handlers.refresh)this.handlers.refresh();}return;}var sprite=picture.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=new cc.SpriteFrame(texture);hint.string='点击查看大图';}.bind(this));
   y+=ih+64;return;
  }
  var g=messageGeometry(message.content,this.width),right=message.sender_role==='player',side=right?1:-1,bubbleX=side*(w/2-100-g.width/2),rowHeight=Math.max(72,g.height);
  var avatar=rect('MessageAvatar_'+message.message_id,this.content,72,72,side*(w/2-46),-y-36,right?cc.color(218,232,245):cc.color(234,229,220));var initial=label('Initial',avatar,right?'我':(Array.from(this.title.string)[0]||'代'),22,38,38,0,0);initial.node.color=cc.color(94,112,133);
  var avatarText=String(state.conversation.agent_uid).slice(-2);
  if(!right)initial.string=avatarText;
  PlayerAvatar.apply(avatar,{avatar_url:message.sender_avatar_url||(right?PlayerAvatar.ownValue():state.conversation.avatar_url),avatar_preset:message.sender_avatar_preset},initial);
  var tint=right?cc.color(149,236,105):cc.color(255,255,255),card=rect('Message_'+message.message_id,this.content,g.width,g.height,bubbleX,-y-g.height/2,tint);
  var tail=card.getComponent(cc.Graphics);tail.fillColor=tint;tail.moveTo(side*g.width/2,g.height/2-18);tail.lineTo(side*(g.width/2+8),g.height/2-26);tail.lineTo(side*g.width/2,g.height/2-34);tail.close();tail.fill();var hold=null;card.on('touchstart',function(){clearTimeout(hold);hold=setTimeout(function(){if(cc.isValid(card)&&!this._dead&&this._identityGuard())copyPayment(message.content);}.bind(this),500);},this);['touchend','touchcancel','touchmove'].forEach(function(e){card.on(e,function(){clearTimeout(hold);});});var text=label('Content',card,message.content,36,g.width-30,g.height-18,0,0,true);text.enableWrapText=true;text.node.color=cc.color(41,48,57);y+=rowHeight+18;
 },this);
 this.content.height=Math.max(this.scroll.height,y+8);if(follow)this.scrollView.scrollToBottom(0);return true;
};
RuntimeView.prototype.destroy=function(){if(this._dead)return;clearInterval(this._countdownTimer);if(this._releaseNativeBack)this._releaseNativeBack();this.followNativeKeyboard(false);this._setEditing(false);this._dead=true;if(this.options.api&&this.options.api.cancelImageSave)this.options.api.cancelImageSave();if(this.options.api&&this.options.api.cancelImageChoice)this.options.api.cancelImageChoice();if(this.options.api&&this.options.api.cancelImageRequests)this.options.api.cancelImageRequests();this.handlers=null;if(cc.isValid(this.root)){this.root.removeFromParent();this.root.destroy();}};
function createRuntimeView(options){return new RuntimeView(options||{});}
exports.AgentConversationDetail=AgentConversationDetail;exports.normalizeMessages=normalizeMessages;exports.createRuntimeView=createRuntimeView;
exports.open=function(options){var detail=new AgentConversationDetail(options);detail.attach();detail.refresh();detail.startPolling();return detail;};

function ratingAction(rating){
 if(rating.review_requested){var valid=Number.isSafeInteger(rating.review_id)&&rating.review_id>0;return {canRate:!!rating.can_rate&&valid,label:valid?'修改评价（待确认）':'修改申请待刷新，请重新打开订单'};}
 return {canRate:!!rating.can_rate&&rating.score==null,label:rating.score!=null?'您已评价 '+rating.score+' 星':'评价本次代理服务'};
}
exports.ratingAction=ratingAction;
exports.createOrderView=function(options){var v=Object.create(RuntimeView.prototype),uid=options.identity?String(options.identity()):null;v.options=options;v.root=options.parent;v.width=options.width;v.height=options.height;v._dead=false;v._identityGuard=function(){return !v._dead&&(!options.identity||String(options.identity())===uid);};v._countdownLabels=[];v._countdownTimer=setInterval(function(){if(v._dead)return;v._countdownLabels=v._countdownLabels.filter(function(item){if(!cc.isValid(item.label.node))return false;item.label.string=acceptanceCountdown(item.order,Date.now(),item.loadedAt);return true;});},1000);if(v._countdownTimer.unref)v._countdownTimer.unref();v.destroy=function(){clearInterval(v._countdownTimer);v._dead=true;v._orderSerial=(v._orderSerial||0)+1;['orderOverlay','ratingOverlay','proofOverlay'].forEach(function(key){if(v[key]&&cc.isValid(v[key]))v[key].destroy();});};return v;};
