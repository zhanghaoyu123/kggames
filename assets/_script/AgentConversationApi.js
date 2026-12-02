Object.defineProperty(exports,"__esModule",{value:true});
var MESSAGE='Msg_Hall_AgentConsultation',sequence=0;
function object(x){return x!==null&&typeof x==='object'&&!Array.isArray(x);}
var rejectionMessages={channel_changed:'收款渠道已更新，请重新选择后创建订单',agent_unavailable:'代理已暂停接单，请选择其他代理',agent_offline:'代理当前离线，请稍后重试或选择其他代理',insufficient_balance:'代理银行金币不足，请联系代理补充金币或选择其他代理',reward_not_configured:'代理奖励比例尚未配置，请联系管理员',invalid_payment_amount:'金额无效，请核对渠道限额后重试',invalid_live_parties:'不能向自己的代理账号创建购买订单',invalid_consultation_payload:'订单参数无效，请重新选择收款渠道',order_not_found:'当前账号无法查看此订单，请刷新核对',order_proof_state:'订单状态已变化，无法继续上传截图，请刷新订单',invalid_order_proof:'付款截图无效，请重新选择图片',invalid_image:'请选择有效的付款截图',file_too_large:'截图过大，请选择较小图片',client_id_conflict:'请求内容已变化，请按原内容重试或刷新核对',attachment_not_found:'截图不存在或不属于本订单',invalid_order_transition:'订单状态已变化，请关闭后刷新核对',actor_not_allowed:'当前账号不能执行此订单操作',avatar_invalid:'头像图片无效，请重新选择',avatar_not_found:'头像不存在，请重新选择',player_unavailable:'账号当前不可用，请重新登录核对'};
function failure(code,reason){var known=[400,401,403,404,409].indexOf(code)>=0&&typeof reason==='string'&&Object.prototype.hasOwnProperty.call(rejectionMessages,reason);var error=new Error(known?rejectionMessages[reason]:code===401?'登录已失效，请重新登录':code===403?'当前账号无此操作权限':typeof code==='number'?'请求失败，请刷新后重试':'咨询服务暂不可用');error.code=code;if(known){error.errorCode=reason;error.definitive=true;}return error;}
function diagnoseImageSend(operation,reason,error,network){
 if(['send_image','receiving_qr','checkout','redeem','send'].indexOf(operation)<0)return;
 try{var socket=network&&network.socket,ws=socket&&socket._socket&&socket._socket._ws;
  var name=error&&typeof error.name==='string'?error.name.replace(/[^A-Za-z0-9_.$-]/g,'').slice(0,48):'';
  var message=error&&typeof error.message==='string'?error.message.replace(/data:image[^\s"']*/gi,'[image]').replace(/[A-Za-z0-9+\/_=-]{16,}/g,'[redacted]').replace(/[\r\n]/g,' ').slice(0,160):'';
  console.warn('[KGConsultationSend]',JSON.stringify({operation:operation,reason:reason,hasSocket:!!socket,state:socket&&typeof socket._state==='string'?socket._state.slice(0,64):null,readyState:ws&&typeof ws.readyState==='number'?ws.readyState:null,errorName:name,errorMessage:message}));
 }catch(ignored){}
}
function AgentConversationApi(options){
 options=options||{};this.network=options.network||(typeof gNetWork!=='undefined'?gNetWork:null);this.eventBus=options.eventBus||(typeof gEvent!=='undefined'?gEvent:null);this.owner=options.owner||this;this.timeoutMs=options.timeoutMs>0?options.timeoutMs:10000;this.setTimeout=options.setTimeout||setTimeout;this.clearTimeout=options.clearTimeout||clearTimeout;this._pending=[];this._activeRequest=null;this._dead=false;
}
AgentConversationApi.prototype._drain=function(){if(this._dead||this._cancelingImages||this._activeRequest||!this._pending.length)return;this._pending[0].start();};
AgentConversationApi.prototype._request=function(operation,payload){
 var self=this;if(this._dead)return Promise.reject(failure('DESTROYED'));
 if(!this.network||typeof this.network.send!=='function'||!this.eventBus||typeof this.eventBus.on!=='function'||typeof this.eventBus.off!=='function')return Promise.reject(failure('SOCKET_UNAVAILABLE'));
 if(this._pending.length>=32)return Promise.reject(failure('BUSY'));
 var imageOperation=['send_image','receiving_qr','proof','avatar'].indexOf(operation)>=0,imageUid=typeof gPlayer!=='undefined'&&gPlayer.getInfo?String(gPlayer.getInfo('uid')||''):null;
 sequence=(sequence+1)%9007199254740991;var requestId='consult_'+Date.now().toString(36)+'_'+sequence.toString(36)+'_'+Math.random().toString(36).slice(2,10);
 return new Promise(function(resolve,reject){
  var pending={done:false,listener:null,timer:null,waitTimer:null,connectListener:null,authenticatedSocket:null,waitingAuth:false,sent:false,imageOperation:imageOperation,finish:null,start:null};
  function sameIdentity(){return imageUid===null||typeof gPlayer!=='undefined'&&gPlayer.getInfo&&String(gPlayer.getInfo('uid')||'')===imageUid;}
  function finish(error,value){
   if(pending.done)return;pending.done=true;
   if(pending.timer!==null){self.clearTimeout(pending.timer);pending.timer=null;}
   if(pending.listener!==null){self.eventBus.off(pending.listener);pending.listener=null;}
   if(pending.waitTimer!==null){self.clearTimeout(pending.waitTimer);pending.waitTimer=null;}
   if(pending.connectListener!==null){self.eventBus.off(pending.connectListener);pending.connectListener=null;}
   self._pending=self._pending.filter(function(x){return x!==pending;});if(self._activeRequest===pending)self._activeRequest=null;
   if(pending.wireClaimed){pending.wireClaimed=false;self.network._kgConsultationRequests=Math.max(0,(self.network._kgConsultationRequests||1)-1);}if(error){error.wasSent=pending.sent;if(error.code!=='SEND_FAILED')diagnoseImageSend(operation,String(error.code||'FAILED'),error,self.network);reject(error);}else resolve(value);self._drain();
  }
  pending.finish=finish;
  pending.start=function(){
   if(pending.done||self._dead||pending.sent)return;self._activeRequest=pending;
   try{
   {
    if(!sameIdentity()){finish(failure('IDENTITY_CHANGED'));return;}
    if('socket' in self.network){
     var socket=self.network.socket,ws=socket&&socket._socket&&socket._socket._ws,ready=socket&&socket._state==='socket---连接成功'&&ws&&ws.readyState===1&&(!('_kgAuthenticatedSocket' in self.network)||self.network._kgAuthenticatedSocket===ws);
     if(!ready||pending.waitingAuth&&pending.authenticatedSocket!==ws){
      if(!ready)pending.waitingAuth=true;
      if(pending.connectListener===null)pending.connectListener=self.eventBus.on('Msg_Hall_Connect',function(raw){
       if(pending.done||self._dead)return;if(!sameIdentity()){finish(failure('IDENTITY_CHANGED'));return;}
       if(raw&&raw.status===1){var current=self.network.socket;pending.authenticatedSocket=current&&current._socket&&current._socket._ws;if(self._activeRequest===pending)pending.start();}
      },self.owner);
      if(pending.waitTimer===null)pending.waitTimer=self.setTimeout(function(){pending.waitTimer=null;pending.start();},200);
      return;
     }
    }
   }
   if(pending.waitTimer!==null){self.clearTimeout(pending.waitTimer);pending.waitTimer=null;}
   if(self.network._kgConsultationRequests>0){if(pending.waitTimer===null)pending.waitTimer=self.setTimeout(function(){pending.waitTimer=null;pending.start();},100);return;}
   pending.wireClaimed=true;self.network._kgConsultationRequests=(self.network._kgConsultationRequests||0)+1;
   pending.sent=true;
    pending.listener=self.eventBus.on(MESSAGE,function(raw){
     if(pending.done||self._dead)return;
     if(!sameIdentity()){finish(failure('IDENTITY_CHANGED'));return;}
     if(typeof raw==='string'){try{raw=JSON.parse(raw);}catch(e){return;}}
     if(!object(raw)||raw.event!==MESSAGE||!object(raw.data)||raw.data.request_id!==requestId)return;
     var body=raw.data;
     if(raw.status!==1||body.code!==200){finish(failure(typeof body.code==='number'&&body.code!==200?body.code:'INVALID_RESPONSE',body.error||(object(body.data)?body.data.error:null)));return;}
     if(!object(body.data)){finish(failure('INVALID_RESPONSE'));return;}
     finish(null,body.data);
    },self.owner);
    var sent=self.network.send(MESSAGE,{request_id:requestId,operation:operation,payload:payload},false);
    if(!sent){diagnoseImageSend(operation,'returned_false',null,self.network);finish(failure('SEND_FAILED'));}
   }catch(error){diagnoseImageSend(operation,'exception',error,self.network);finish(failure('SEND_FAILED'));}
  };
  // Queue waiting is included in the deadline; an expired queued send never reaches the socket.
  pending.timer=self.setTimeout(function(){finish(failure('TIMEOUT'));},Math.max(self.timeoutMs,20000));
  self._pending.push(pending);self._drain();
 });
};
AgentConversationApi.prototype.cancelImageRequests=function(){var previous=this._cancelingImages;this._cancelingImages=true;try{this._pending.slice().forEach(function(p){if(p.imageOperation)p.finish(failure('DESTROYED'));});}finally{this._cancelingImages=previous;if(!previous)this._drain();}};
AgentConversationApi.prototype.open=function(input){input=input||{};return this._request('open',{agent_uid:input.agent_uid});};
AgentConversationApi.prototype.list=function(input){input=input||{};return this._request('list',{cursor:input.cursor===undefined?null:input.cursor});};
AgentConversationApi.prototype.messages=function(input){input=input||{};return this._request('messages',{conversation_id:input.conversation_id,after:input.after});};
AgentConversationApi.prototype.send=function(input){input=input||{};return this._request('send',{conversation_id:input.conversation_id,client_id:input.client_id,content:input.content});};
AgentConversationApi.prototype.sendImage=function(input){return this._request('send_image',{conversation_id:input.conversation_id,client_id:input.client_id,image:input.image});};
AgentConversationApi.prototype.uploadReceivingQr=function(input){return this._request('receiving_qr',{request_id:input.request_id,image:input.image});};
AgentConversationApi.prototype.read=function(input){input=input||{};return this._request('read',{conversation_id:input.conversation_id,message_id:input.message_id});};
AgentConversationApi.prototype.channels=function(input){return this._request('channels',{agent_uid:input.agent_uid});};
AgentConversationApi.prototype.checkout=function(input){
 var storage=typeof cc!=='undefined'&&cc.sys&&cc.sys.localStorage,uid=typeof gPlayer!=='undefined'&&gPlayer.getInfo?String(gPlayer.getInfo('uid')||''):'';
 if(!storage||!/^[1-9][0-9]{0,9}$/.test(uid))return Promise.reject(failure('CHECKOUT_STORAGE_UNAVAILABLE'));
 var parts=String(input.amount).split('.'),amount=parts[0]+'.'+((parts[1]||'')+'00').slice(0,2),key='kg_recharge_intent_v1:'+uid+':'+input.agent_uid+':'+input.channel_id+':'+input.channel_version+':'+amount;
 var request=Object.assign({},input,{amount:amount});
 try{var old=storage.getItem(key);if(old){if(!/^[A-Za-z0-9_-]{16,80}$/.test(old))throw new Error('Invalid pending request');request.request_id=old;}else{storage.setItem(key,request.request_id);if(storage.getItem(key)!==request.request_id)throw new Error('Request not persisted');}}catch(ignore){return Promise.reject(failure('CHECKOUT_STORAGE_UNAVAILABLE'));}
 return this._request('checkout',request).then(function(result){if(!result||!result.order||typeof result.order.order_id!=='string'||!/^[a-f0-9]{32}$/.test(result.order.order_id))throw failure('INVALID_ORDER_RESPONSE');try{storage.setItem('kg_last_recharge_v1:'+uid+':'+input.agent_uid,result.order.order_id);storage.removeItem(key);}catch(ignore){}return result;},function(error){if(error&&error.definitive)try{storage.removeItem(key);}catch(ignore){}throw error;});
};
AgentConversationApi.prototype.redeem=function(input){
 var storage=typeof cc!=='undefined'&&cc.sys&&cc.sys.localStorage,uid=typeof gPlayer!=='undefined'&&gPlayer.getInfo?String(gPlayer.getInfo('uid')||''):'';
 if(!storage||!/^[1-9][0-9]{0,9}$/.test(uid))return Promise.reject(failure('CHECKOUT_STORAGE_UNAVAILABLE'));
 var presentation;try{presentation=require('TradeChatPresentation');}catch(ignore){presentation=require('./TradeChatPresentation');}var receiving;try{receiving=presentation.receivingPayload(input.player_receiving);}catch(error){return Promise.reject(failure('INVALID_RECEIVING'));}
 var request={agent_uid:input.agent_uid,gold_amount:input.gold_amount,source_asset:input.source_asset||'bank',request_id:input.request_id};if(receiving!==undefined)request.player_receiving=receiving;
 var key='kg_redeem_intent_v2:'+uid+':'+input.agent_uid+':'+input.gold_amount+':'+request.source_asset+':'+JSON.stringify(receiving||null);
 try{
  var pending=storage.getItem(key);
  if(pending){
   if(!/^[A-Za-z0-9_-]{16,80}$/.test(pending))throw new Error('Invalid pending request');
   request.request_id=pending;
  }else{
   storage.setItem(key,request.request_id);
   if(storage.getItem(key)!==request.request_id)throw new Error('Request not persisted');
  }
 }catch(ignore){return Promise.reject(failure('CHECKOUT_STORAGE_UNAVAILABLE'));}
 return this._request('redeem',request).then(function(result){
  if(!result||!result.order||!/^[a-f0-9]{32}$/.test(result.order.order_id||''))throw failure('INVALID_ORDER_RESPONSE');
  try{storage.removeItem(key);}catch(ignore){}
  return result;
 });
};
AgentConversationApi.prototype.ratings=function(input){var page=!input||input.page===undefined?1:input.page;if(!Number.isInteger(page)||page<1||page>10000)return Promise.reject(failure('INVALID_PAGE'));return this._request('ratings',{page:page});};
AgentConversationApi.prototype.rateOrder=function(id,score,reviewId){var payload={order_id:id,score:score};if(reviewId!==undefined){if(!Number.isSafeInteger(reviewId)||reviewId<1)return Promise.reject(failure('INVALID_REVIEW'));payload.review_id=reviewId;}return this._request('rate_order',payload);};
AgentConversationApi.prototype.profile=function(){return this._request('profile',{});};
AgentConversationApi.prototype.uploadAvatar=function(input){return this._request('avatar',{request_id:input.request_id,image:input.image}).then(function(result){if(!result||typeof result.avatar_url!=='string')throw failure('INVALID_AVATAR_RESPONSE');return result;});};
AgentConversationApi.prototype.order=function(id){return this._request('order',{order_id:id});};
AgentConversationApi.prototype.markPaid=function(id){
 var storage=typeof cc!=='undefined'&&cc.sys&&cc.sys.localStorage,uid=typeof gPlayer!=='undefined'&&gPlayer.getInfo?String(gPlayer.getInfo('uid')||''):'';
 if(!storage||!/^[1-9][0-9]{0,9}$/.test(uid)||!/^[a-f0-9]{32}$/.test(id))return Promise.reject(failure('CHECKOUT_STORAGE_UNAVAILABLE'));
 var key='kg_paid_intent_v1:'+uid+':'+id,request;
 try{request=storage.getItem(key);if(request&&!/^[A-Za-z0-9_-]{16,80}$/.test(request))throw Error('Invalid intent');if(!request){request='paid_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2);storage.setItem(key,request);if(storage.getItem(key)!==request)throw Error('Intent not persisted');}}catch(ignore){return Promise.reject(failure('CHECKOUT_STORAGE_UNAVAILABLE'));}
 return this._request('paid',{order_id:id,request_id:request}).then(function(result){if(!result||!result.order||result.order.order_id!==id||['player_paid','completed'].indexOf(result.order.status)<0)throw failure('INVALID_ORDER_RESPONSE');try{storage.removeItem(key);}catch(ignore){}return result;});
};
AgentConversationApi.prototype.uploadPaymentProof=function(input){
 if(!input||!/^[a-f0-9]{32}$/.test(input.order_id)||!/^[A-Za-z0-9_-]{16,80}$/.test(input.request_id)||typeof input.image!=='string'||input.image.length>350000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(input.image))return Promise.reject(failure('INVALID_PROOF'));
 return this._request('proof',{order_id:input.order_id,request_id:input.request_id,image:input.image}).then(function(result){if(!result||!Number.isSafeInteger(result.attachment_id)||result.attachment_id<1)throw failure('INVALID_PROOF_RESPONSE');return result;});
};
AgentConversationApi.prototype.choosePaymentProof=function(source){
 source=source===undefined?'gallery':source;if(['gallery','camera'].indexOf(source)<0)return Promise.reject(failure('INVALID_IMAGE_SOURCE'));var self=this;if(this._proofChoice)return this._proofChoiceSource===source?this._proofChoice:Promise.reject(failure('PICKER_BUSY'));this._proofChoiceSource=source;
 if(this._dead||typeof cc==='undefined'||!cc.sys.isNative||(cc.sys.os!==cc.sys.OS_ANDROID&&cc.sys.os!==cc.sys.OS_IOS)||typeof jsb==='undefined'||!jsb.reflection)return Promise.reject(failure('PICKER_UNAVAILABLE'));
 var token='';for(var i=0;i<32;i++)token+=Math.floor(Math.random()*16).toString(16);var type='org/cocos2dx/javascript/PaymentProofPicker',timer=null,finished=false,deadline=Date.now()+300000,processingDeadline=null,uid=typeof gPlayer!=='undefined'?String(gPlayer.getInfo('uid')||''):'';
 function reflect(method,signature,value){if(cc.sys.os===cc.sys.OS_IOS)return jsb.reflection.callStaticMethod('KGPaymentProofPicker',method+':',value);return jsb.reflection.callStaticMethod(type,method,signature,value);}
 this._proofChoice=new Promise(function(resolve,reject){
  function finish(error,image){if(finished)return;finished=true;if(timer!==null)self.clearTimeout(timer);self._proofChoice=null;self._proofChoiceSource=null;self._cancelProofChoice=null;try{reflect('cancel','(Ljava/lang/String;)V',token);}catch(ignore){}if(error)reject(error);else resolve(image);}
  self._cancelProofChoice=function(){finish(failure('DESTROYED'));};
  function poll(){if(self._dead){finish(failure('DESTROYED'));return;}if(typeof gPlayer==='undefined'||String(gPlayer.getInfo('uid')||'')!==uid){finish(failure('IDENTITY_CHANGED'));return;}try{var value=JSON.parse(reflect('takeResult','(Ljava/lang/String;)Ljava/lang/String;',token));if(value.status==='waiting'||value.status==='processing'){if(value.status==='processing'&&processingDeadline===null)processingDeadline=Date.now()+15000;if(Date.now()>(processingDeadline===null?deadline:processingDeadline)){finish(failure('PICKER_TIMEOUT'));return;}timer=self.setTimeout(poll,200);return;}if(value.status==='cancelled'){finish(null,null);return;}if(value.status!=='picked'||typeof value.image!=='string'||value.image.length>350000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value.image)){finish(failure('INVALID_PROOF'));return;}finish(null,value.image);}catch(error){finish(failure('PICKER_UNAVAILABLE'));}}
  try{if(!reflect(source==='camera'?'capture':'choose','(Ljava/lang/String;)Z',token)){finish(failure(source==='camera'?'CAMERA_UNAVAILABLE':'PICKER_BUSY'));return;}timer=self.setTimeout(poll,200);}catch(error){finish(failure('PICKER_UNAVAILABLE'));}
 });return this._proofChoice.then(function(image){self._proofChoice=null;return image;},function(error){self._proofChoice=null;throw error;});
};
AgentConversationApi.prototype.cancelImageChoice=function(){if(this._cancelProofChoice)this._cancelProofChoice();};
AgentConversationApi.prototype.saveImage=function(url){
 var self=this;if(this._imageSaveChoice)return this._imageSaveChoice;
 if(this._dead)return Promise.reject(failure('DESTROYED'));
 if(typeof cc==='undefined'||!cc.sys.isNative||cc.sys.os!==cc.sys.OS_ANDROID||typeof jsb==='undefined'||!jsb.reflection)return Promise.reject(failure('SAVE_UNAVAILABLE'));
 if(typeof url!=='string'||!/^https:\/\/kgadmin\.w180\.cn\/api\/v1\/(?:payment-qrcodes\/[a-f0-9]{64}\.png|order-proofs\/[a-f0-9]{32}\/[1-9][0-9]*|consultation-images\/[a-f0-9]{64}\.png)\?expires=[0-9]{10}&signature=[a-f0-9]{64}$/.test(url))return Promise.reject(failure('INVALID_IMAGE_URL'));
 var uid=typeof gPlayer!=='undefined'?String(gPlayer.getInfo('uid')||''):'',token='',timer=null,finished=false,deadline=Date.now()+300000;
 for(var i=0;i<32;i++)token+=Math.floor(Math.random()*16).toString(16);
 function reflect(method,signature){var args=Array.prototype.slice.call(arguments,2);return jsb.reflection.callStaticMethod.apply(jsb.reflection,['org/cocos2dx/javascript/PaymentImageSaver',method,signature].concat(args));}
 this._imageSaveChoice=new Promise(function(resolve,reject){
  function finish(error,saved){if(finished)return;finished=true;if(timer!==null)self.clearTimeout(timer);self._cancelImageSave=null;try{reflect('cancel','(Ljava/lang/String;)V',token);}catch(ignore){}if(error)reject(error);else resolve(saved);}
  self._cancelImageSave=function(){finish(failure('DESTROYED'));};
  function poll(){if(self._dead){finish(failure('DESTROYED'));return;}if(typeof gPlayer==='undefined'||String(gPlayer.getInfo('uid')||'')!==uid){finish(failure('IDENTITY_CHANGED'));return;}try{var state=JSON.parse(reflect('takeResult','(Ljava/lang/String;)Ljava/lang/String;',token));if(state.status==='waiting'){if(Date.now()>deadline){finish(failure('SAVE_TIMEOUT'));return;}timer=self.setTimeout(poll,200);return;}if(state.status==='saved')finish(null,true);else if(state.status==='cancelled')finish(null,false);else finish(failure('IMAGE_SAVE_FAILED'));}catch(error){finish(failure('IMAGE_SAVE_FAILED'));}}
  try{if(!reflect('save','(Ljava/lang/String;Ljava/lang/String;)Z',token,url)){finish(failure('SAVE_BUSY'));return;}timer=self.setTimeout(poll,200);}catch(error){finish(failure('IMAGE_SAVE_FAILED'));}
 }).then(function(saved){self._imageSaveChoice=null;return saved;},function(error){self._imageSaveChoice=null;throw error;});return this._imageSaveChoice;
};
AgentConversationApi.prototype.cancelImageSave=function(){if(this._cancelImageSave)this._cancelImageSave();};
AgentConversationApi.prototype.cancelOrder=function(id){
 this._cancelIntents=this._cancelIntents||{};var request=this._cancelIntents[id];
 if(!request)request=this._cancelIntents[id]='cancel_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2);
 return this._request('cancel_order',{order_id:id,request_id:request});
};
AgentConversationApi.prototype.lastPaymentOrder=function(agentUid){
 var storage=typeof cc!=='undefined'&&cc.sys&&cc.sys.localStorage,uid=typeof gPlayer!=='undefined'&&gPlayer.getInfo?String(gPlayer.getInfo('uid')||''):'';
 if(!storage||!/^[1-9][0-9]{0,9}$/.test(uid))return Promise.resolve(null);
 var id;try{id=storage.getItem('kg_last_recharge_v1:'+uid+':'+agentUid);}catch(ignore){return Promise.resolve(null);}
 if(!id||!/^[a-f0-9]{32}$/.test(id))return Promise.resolve(null);
 return this._request('order',{order_id:id}).then(function(result){if(!result||!result.order||result.order.order_id!==id||String(result.order.agent_uid)!==String(agentUid))throw failure('INVALID_ORDER_RESPONSE');return result.order;});
};
AgentConversationApi.prototype.destroy=function(){if(this._dead)return;this._dead=true;if(this._cancelProofChoice)this._cancelProofChoice();if(this._cancelImageSave)this._cancelImageSave();this._pending.slice().forEach(function(p){p.finish(failure('DESTROYED'));});};
exports.AgentConversationApi=AgentConversationApi;exports.MESSAGE=MESSAGE;exports.createRuntime=function(owner){return new AgentConversationApi({owner:owner});};
