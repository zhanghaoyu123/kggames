// Pure conversation state. The caller supplies an authenticated API; no transport is created here.
Object.defineProperty(exports, "__esModule", {value:true});
function invalid(){throw new Error("INVALID_CONVERSATION_RESPONSE");}
function object(x){return x!==null&&typeof x==="object"&&!Array.isArray(x);}
function integer(x){return typeof x==="number"&&isFinite(x)&&Math.floor(x)===x&&Math.abs(x)<=9007199254740991;}
function timestamp(x){return integer(x)&&x>=0;}
function safeAvatar(value){
  if(typeof value!=="string")return false;
  if(value==="")return true;
  if(/[\\\s\u0000-\u001f\u007f]/.test(value))return false;
  var m=/^https:\/\/([^/?#]+)(?:[/?#].*)?$/.exec(value);
  if(!m||m[1].indexOf('@')!==-1)return false;
  var authority=/^([a-zA-Z0-9.-]+)(?::([0-9]{1,5}))?$/.exec(m[1]);
  if(!authority||authority[2]&&(Number(authority[2])<1||Number(authority[2])>65535))return false;
  return authority[1].split('.').every(function(label){return label.length>0&&label.length<=63&&/^[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?$/.test(label);});
}
function normalizeItem(item){
  if(!object(item)||typeof item.conversation_id!=="string"||! /^[0-9a-f]{32}$/.test(item.conversation_id)||typeof item.agent_uid!=="string"||! /^[1-9][0-9]{0,9}$/.test(item.agent_uid)||typeof item.nickname!=="string"||!safeAvatar(item.avatar_url)||!integer(item.unread_count)||item.unread_count<0||!timestamp(item.updated_at))invalid();
  var message=null;
  if(item.last_message!==null){
    var x=item.last_message;
    if(!object(x)||!integer(x.message_id)||x.message_id<=0||(x.type!=="text"&&x.type!=="image")||typeof x.content!=="string"||!timestamp(x.created_at))invalid();
    message={message_id:x.message_id,type:x.type,content:x.content,created_at:x.created_at};
  }
  return {conversation_id:item.conversation_id,agent_uid:item.agent_uid,nickname:item.nickname,card_label:typeof item.card_label==='string'?item.card_label:'',avatar_url:item.avatar_url,last_message:message,unread_count:item.unread_count,updated_at:item.updated_at,summary:message?(message.type==="image"?"[图片]":message.content.replace(/\s+/g," ").trim()):"暂无消息",unreadLabel:item.unread_count>99?"99+":String(item.unread_count)};
}
function stableSort(items){return items.map(function(x,i){return {item:x,index:i};}).sort(function(a,b){return b.item.updated_at-a.item.updated_at||a.index-b.index;}).map(function(x){return x.item;});}
function normalizePage(page){
  if(!object(page)||!Array.isArray(page.items)||(page.next_cursor!==null&&(typeof page.next_cursor!=="string"||!page.next_cursor.length)))invalid();
  var seen=Object.create(null),items=page.items.map(function(x){var item=normalizeItem(x);if(seen[item.conversation_id])invalid();seen[item.conversation_id]=true;return item;});
  return {items:stableSort(items),next_cursor:page.next_cursor};
}
function cloneItem(x){var out={};Object.keys(x).forEach(function(k){out[k]=x[k];});if(x.last_message){out.last_message={};Object.keys(x.last_message).forEach(function(k){out.last_message[k]=x.last_message[k];});}return out;}
function AgentConversationModel(options){
  if(!options||!options.api||typeof options.api.list!=="function")throw new Error("Conversation API list() required");
  this.api=options.api;this.items=[];this.next_cursor=null;this.loading=false;this.error=null;this.hasLoaded=false;this._serial=0;this._destroyed=false;
}
AgentConversationModel.prototype.getState=function(){return {items:this.items.map(cloneItem),next_cursor:this.next_cursor,loading:this.loading,error:this.error,hasLoaded:this.hasLoaded};};
AgentConversationModel.prototype.refresh=function(){return this._request(false);};
AgentConversationModel.prototype.loadMore=function(){if(this.loading||!this.hasLoaded||this.next_cursor===null)return Promise.resolve(false);return this._request(true);};
AgentConversationModel.prototype._request=function(append){
  if(this._destroyed)return Promise.resolve(false);
  var self=this,serial=++this._serial,cursor=append?this.next_cursor:null;
  this.loading=true;this.error=null;
  return Promise.resolve().then(function(){if(self._destroyed||serial!==self._serial)return null;return self.api.list({cursor:cursor});}).then(function(raw){
    if(self._destroyed||serial!==self._serial)return false;
    var page=normalizePage(raw),items=page.items;
    if(append){
      var seen=Object.create(null);self.items.forEach(function(x){seen[x.conversation_id]=true;});
      items.forEach(function(x){if(seen[x.conversation_id])invalid();});
      if(page.next_cursor!==null&&page.next_cursor===cursor)invalid();
      items=stableSort(self.items.concat(items));
    }
    self.items=items;self.next_cursor=page.next_cursor;self.hasLoaded=true;self.loading=false;self.error=null;return true;
  }).catch(function(error){if(self._destroyed||serial!==self._serial)return false;self.loading=false;self.error=error&&error.message?String(error.message):"CONVERSATION_REQUEST_FAILED";return false;});
};
AgentConversationModel.prototype.destroy=function(){this._destroyed=true;this._serial++;this.loading=false;};
exports.AgentConversationModel=AgentConversationModel;
exports.normalizePage=normalizePage;
