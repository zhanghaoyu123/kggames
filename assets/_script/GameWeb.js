var i;
var cc__extends = __extends;
var cc__decorate = __decorate;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.GameWeb = undefined;
var cc__decorator = cc._decorator;
var ccp_ccclass = cc__decorator.ccclass;
var ccp_property = cc__decorator.property;
function isNativeAndroid() {
  return !!cc.sys.isNative && !cc.sys.isBrowser && cc.sys.os === cc.sys.OS_ANDROID;
}
function splitGameUrl(value) {
  if (typeof value !== "string" || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  var match=/^(https?):\/\/([^/?#]+)(\/[^?#]*)(?:[?#].*)?$/.exec(value);
  if (!match) return null;
  var path=match[3];
  if (!/^\/games\/(?:63|728|jili)\//.test(path) || /%(?:2e|2f|5c|25)/i.test(path)) return null;
  var decoded;
  try { decoded=decodeURIComponent(path); } catch (_) { return null; }
  if (decoded.split('/').some(function(part){return part==='.'||part==='..';}) || /[\\\u0000-\u001f\u007f]/.test(decoded)) return null;
  return {scheme:match[1],authority:match[2]};
}
function safeGameUrl(value) {
  var url=splitGameUrl(value);
  if (!url) return false;
  if (url.scheme==='https' && /^kggame\.w180\.cn(?::443)?$/.test(url.authority)) return true;
  // Only the already configured explicit native LAN origin can admit debug HTTP.
  var api=gConfig.server && gConfig.server.http;
  var lan=typeof api==='string' && /^http:\/\/((?:[0-9]{1,3}\.){3}[0-9]{1,3})(?::([0-9]{1,5}))?\/backend\/$/.exec(api);
  if (!lan || url.scheme!=='http') return false;
  var parts=lan[1].split('.').map(Number),port=lan[2]?Number(lan[2]):80;
  var privateHost=parts.every(function(n){return n<=255;}) && (parts[0]===10 || (parts[0]===192&&parts[1]===168) || (parts[0]===172&&parts[1]>=16&&parts[1]<=31));
  return privateHost && port>0 && port<=65535 && url.authority===lan[1]+(lan[2]?':'+lan[2]:'');
}
var exp_GameWeb = function (e) {
  function _ctor() {
    var t = null !== e && e.apply(this, arguments) || this;
    t.gameView = null;
    return t;
  }
  cc__extends(_ctor, e);
  _ctor.prototype.onLoad = function () {};
  _ctor.prototype.open = function (url, gameName) {
    if (isNativeAndroid() && !safeGameUrl(url)) {
      this.gameView.node.active = false;
      gUI.showTip("游戏地址尚未迁移到安全入口，请稍后重试或联系客服");
      gUI.closeWeb();
      return false;
    }
    this.detachViewHandlers();
    this._destroyed = false;
    this._boundView = this.gameView;
    this.gameView.setJavascriptInterfaceScheme("closegameevt");
    this.gameView.setOnJSCallback(this.closeWebEvent.bind(this));
    this._loadedNode = this.gameView.node;
    this._loadedHandler = this.onGameLoaded.bind(this);
    this._loadedNode.on("loaded", this._loadedHandler, this);
    // Preserve the server-signed URL byte for byte, especially the query string.
    this.gameView.url = url;
    this.gameView.node.active = true;
    if (isNativeAndroid() && typeof jsb !== 'undefined' && jsb.reflection) {
      jsb.reflection.callStaticMethod('org/cocos2dx/javascript/GameWebLoading', 'show', '(Ljava/lang/String;)V', gameName || '游戏加载中');
      this._nativeLoadingShown = true;
    }
    return true;
  };
  _ctor.prototype.onGameLoaded = function () {
    var view = this._boundView;
    if (!this._destroyed && isNativeAndroid() && view && cc.isValid(view, true) && view.node && cc.isValid(view.node, true)) {
      view.evaluateJS('window.KG_NATIVE_WRAPPER=true;');
    }
  };
  _ctor.prototype.closeWebEvent = function () {
    if (this._destroyed) return;
    if (!isNativeAndroid()) { gUI.closeWeb(); return; }
    var url = null;
    for (var index=0; index<arguments.length; index++) {
      if (typeof arguments[index] === 'string' && /^closegameevt:\/\/(?:[A-Za-z0-9_-]+)?\/?$/.test(arguments[index])) {
        url = arguments[index];
        break;
      }
    }
    if (!url) return;
    if (url === 'closegameevt://support' || url === 'closegameevt://support/') {
      gUI.showLayer(gConfig.layer.service);
      return;
    }
    gUI.closeWeb();
  };
  _ctor.prototype.detachViewHandlers = function () {
    if (this._nativeLoadingShown && typeof jsb !== 'undefined' && jsb.reflection) {
      this._nativeLoadingShown = false;
      jsb.reflection.callStaticMethod('org/cocos2dx/javascript/GameWebLoading', 'dismiss', '()V');
    }
    // WebView can be destroyed first; retain the node where this owner registered.
    var node = this._loadedNode, handler = this._loadedHandler, view = this._boundView;
    this._loadedNode = null;
    this._loadedHandler = null;
    this._boundView = null;
    if (handler && node && cc.isValid(node, true)) node.off("loaded", handler, this);
    if (view && cc.isValid(view, true) && view.node && cc.isValid(view.node, true)) view.setOnJSCallback(null);
  };
  _ctor.prototype.onDisable = function () {
    this._destroyed = true;
    this.detachViewHandlers();
  };
  _ctor.prototype.onDestroy = function () {
    this._destroyed = true;
    this.detachViewHandlers();
  };
  cc__decorate([ccp_property(cc.WebView)], _ctor.prototype, "gameView", undefined);
  return cc__decorate([ccp_ccclass], _ctor);
}(cc.Component);
exports.GameWeb = exp_GameWeb;

exports.showLoading = function (name) {
  if (isNativeAndroid() && typeof jsb !== 'undefined' && jsb.reflection) jsb.reflection.callStaticMethod('org/cocos2dx/javascript/GameWebLoading', 'show', '(Ljava/lang/String;)V', name || '游戏加载中');
};
exports.hideLoading = function () {
  if (isNativeAndroid() && typeof jsb !== 'undefined' && jsb.reflection) jsb.reflection.callStaticMethod('org/cocos2dx/javascript/GameWebLoading', 'dismiss', '()V');
};
