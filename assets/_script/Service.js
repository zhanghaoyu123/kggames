var i;
var cc__extends = __extends;
var cc__decorate = __decorate;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.webView = undefined;
var $LayerBase = require("LayerBase");
var cc__decorator = cc._decorator;
var ccp_ccclass = cc__decorator.ccclass;
var ccp_property = cc__decorator.property;
var exp_webView = function (e) {
  function _ctor() {
    var t = null !== e && e.apply(this, arguments) || this;
    t.webView = null;
    return t;
  }
  cc__extends(_ctor, e);
  _ctor.prototype.init = function () {
    var self = this;
    this._supportClosed = false;
    this._supportUid = Number(gPlayer.getInfo('uid')) || 0;
    if (this.webView) this.webView.url = "about:blank";
    this._supportReply = function (reply) {
      if (self._supportClosed || Number(gPlayer.getInfo('uid')) !== self._supportUid) return;
      clearTimeout(self._supportTimeout);
      if (self._supportSubscription) { gEvent.off(self._supportSubscription); self._supportSubscription = null; }
      if (reply.data && reply.data.player_id && Number(reply.data.player_id) !== self._supportUid) return;
      if (reply.status === 1 && reply.data && !reply.data.enabled) {
        gUI.showTip(reply.data.description || '客服暂未开放');self.close();return;
      }
      if (reply.status !== 1 || !reply.data || !/^https:\/\//.test(reply.data.url || '')) {
        gUI.showTip(reply.data && reply.data.info || '客服连接失败，请稍后重试');
        return;
      }
      clearTimeout(self._supportTimeout);
      if (self._supportSubscription) { gEvent.off(self._supportSubscription); self._supportSubscription = null; }
      if (cc.sys.isNative && cc.sys.os === cc.sys.OS_ANDROID) {
        self.openNativeSupport(reply.data);
      } else if (cc.sys.isNative && cc.sys.os === cc.sys.OS_IOS) {
        jsb.reflection.callStaticMethod('GameInterface', 'openSupport:', JSON.stringify({
          url: reply.data.url,
          origin: reply.data.origin || '',
          name: reply.data.name || '客服',
          description: reply.data.description || ''
        }));
        self.close();
      } else {
        self.webView.url = reply.data.url;
      }
    };
    this._supportSubscription = gEvent.on('Msg_Hall_SupportConfig', this._supportReply, this);
    this._supportTimeout = setTimeout(function () {
      if (!self._supportClosed) gUI.showTip('客服连接超时，请重新打开');
      if (self._supportSubscription) { gEvent.off(self._supportSubscription); self._supportSubscription = null; }
    }, 15000);
    gNetWork.send('Msg_Hall_SupportConfig', {source: 'landscape'}, false);
  };
  _ctor.prototype.openNativeSupport = function (config) {
    var self=this, orders=[], pending=2, opened=false, subscription, api, timer;
    function collect(source, rows, field) {
      if(!Array.isArray(rows))return;
      rows.slice(0,20).forEach(function(row){
        var code=String(row&&row[field]||'');
        if(/^[A-Za-z0-9_-]{1,80}$/.test(code))orders.push({source:source,code:code});
      });
    }
    function open() {
      if(opened)return;
      opened=true;clearTimeout(timer);
      if(subscription)gEvent.off(subscription);
      if(api)api.destroy();
      if(self._supportClosed||Number(gPlayer.getInfo('uid'))!==self._supportUid)return;
      try {
        jsb.reflection.callStaticMethod('org/cocos2dx/javascript/SupportActivity','openWithOrders',
          '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V',
          config.url,config.origin,config.name||'在线客服',config.description||'',JSON.stringify(orders));
        self.close();
      } catch(error) {
        gUI.showTip('请安装新版客户端');
      }
    }
    function done(){if(--pending===0)open();}
    timer=setTimeout(open,1800);
    var recordEvent='Msg_Hall_RechargeRecord';
    subscription=gEvent.on(recordEvent,function(reply){
      if(!subscription||!reply.data||Number(reply.data.page)!==1)return;
      gEvent.off(subscription);subscription=null;
      collect('official',reply.data.list,'deal_id');done();
    },this);
    gNetWork.send(recordEvent,{page:1,pagenum:20},false);
    try {
      api=require('AgentConversationApi').createRuntime(this);
      api.list({cursor:'support-orders'}).then(function(result){
        collect('agent',result&&result.support_orders,'order_no');
      }).then(done,done);
    }catch(error){done();}
  };
  _ctor.prototype.onDisable = function () {
    this._supportClosed = true;
    clearTimeout(this._supportTimeout);
    if (this._supportSubscription) { gEvent.off(this._supportSubscription); this._supportSubscription = null; }
  };
  _ctor.prototype.closeWebView = function () {
    this.close();
  };
  cc__decorate([ccp_property(cc.WebView)], _ctor.prototype, "webView", undefined);
  return cc__decorate([ccp_ccclass], _ctor);
}($LayerBase.LayerBase);
exports.webView = exp_webView;