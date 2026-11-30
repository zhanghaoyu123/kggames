var cc__spreadArrays = __spreadArrays;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.ResLoader = undefined;
var lightPolicy = require("LightBundlePolicy");
var exp_ResLoader = function () {
  function _ctor() { this._bundleRequests = {}; }
  _ctor.prototype.loadRes = function () {
    var e = cc__spreadArrays(arguments);
    e[e.length - 1] || e.pop();
    if (e.length > 1 && "string" == typeof e[e.length - 1]) {
      this.loadBundleRes(e.pop(), e);
    } else {
      cc.resources.load.apply(cc.resources, e);
    }
  };
  _ctor.prototype.loadResDir = function () {
    var e = cc__spreadArrays(arguments);
    e[e.length - 1] || e.pop();
    if (e.length > 1 && "string" == typeof e[e.length - 1]) {
      this.loadBundleDir(e.pop(), e);
    } else {
      cc.resources.loadDir.apply(cc.resources, e);
    }
  };
  _ctor.prototype.loadRemoteRes = function () {
    cc.assetManager.loadRemote.apply(cc.assetManager, arguments);
  };
  _ctor.prototype.releaseArray = function (e) {
    for (var t = 0; t < e.length; ++t) {
      this.releaseAsset(e[t]);
    }
  };
  _ctor.prototype.releaseAsset = function (e) {
    e.decRef();
  };
  _ctor.prototype.releaseBundle = function (e) {
    var t = cc.assetManager.getBundle(e);
    if (t) {
      t.releaseAll();
      cc.assetManager.removeBundle(t);
    }
  };
  _ctor.prototype.loadBundle = function (name, callback) {
    callback = callback || function () {};
    var self = this;
    if (this._bundleRequests[name]) { this._bundleRequests[name].push(callback); return; }
    this._bundleRequests[name] = [callback];
    var settled = false;
    var timeout = setTimeout(function () { finish(new Error('游戏加载超时，请重试')); }, 30000);
    function finish(error, bundle) {
      if (settled) return;
      settled = true; clearTimeout(timeout);
      var callbacks = self._bundleRequests[name]; delete self._bundleRequests[name];
      if (!error && bundle && remoteGame) gHotupd.markBundleLoaded(name);
      callbacks.forEach(function (cb) { cb(error, bundle); });
    }
    var nativeLight = lightPolicy.isEnabled(gConfig, cc.sys);
    var game = gConfig.games_bundle[name];
    var remoteGame = nativeLight && game && game.inType === gConfig.game_in_type.down;
    if (remoteGame && gHotupd.isRestartPending()) { finish(new Error('更新完成，正在重启')); return; }
    function load() {
      if (settled) return;
      var url = name, options = {};
      if (remoteGame) { url = lightPolicy.bundlePath(name, jsb.fileUtils); options.version = gConfig.lightBundleVersion || 'light'; }
      else if (cc.sys.isBrowser && gConfig.server.hotUpd) url = gConfig.server.hotUpd + name;
      function loaded(error, bundle) {
        if (error && remoteGame) gHotupd.invalidateBundle(name);
        finish(error, bundle);
      }
      try { cc.assetManager.loadBundle(url, options, loaded); } catch (error) { loaded(error); }
    }
    function ensure() {
      if (!remoteGame || !gHotupd.needsDownload(name)) return load();
      // The hot update owns a separate bounded timeout. Keep this request alive while bytes arrive.
      clearTimeout(timeout);
      timeout = setTimeout(function () { finish(new Error('游戏下载超时，请重试')); }, 180000);
      gHotupd.upDateGame(function (state, data) {
        var states = require('HotUpdate').HotUpDateState;
        if (state === states.UPDATE_PROGRESSION || state === states.NEW_VERSION_FOUND) return;
        if (data && data.restarting) { finish(new Error('更新完成，正在重启')); return; }
        if (state === states.UPDATE_FINISHED || state === states.ALREADY_UP_TO_DATE) {
          if (gHotupd.needsDownload(name)) finish(new Error('游戏资源不完整，请重试'));
          else load();
        } else finish(new Error('游戏下载失败，请重试'));
      }, name);
    }
    if (remoteGame && !gHotupd.remoteVersion._meta) gHotupd.fetchEdition(function (error) { if (error) finish(error); else ensure(); });
    else ensure();
  };
  _ctor.prototype.preloadBundle = function (path, type, callback, bundleName) {
    this.loadBundle(bundleName, function (error, bundle) {
      if (error || !bundle) { if (callback) callback(error || new Error('游戏资源缺失')); return; }
      bundle.preload(path, type, callback);
    });
  };
  _ctor.prototype._loadBundleAsset = function (name, args, method) {
    var complete = args[args.length - 1];
    this.loadBundle(name, function (error, bundle) {
      if (error || !bundle) {
        if (typeof complete === 'function') complete(error || new Error('游戏资源缺失'), null);
        return;
      }
      var forwarded = args.slice(), completed = false;
      function loaded(error, asset) {
        if (error) {
          // Native release builds strip console output; retain only resource diagnostics.
          try {
            var detail = String(error.message || error).replace(/(https?:\/\/[^\s?]+)\?[^\s]*/g, '$1?[redacted]');
            if (/token|password|authorization|session/i.test(detail)) detail = '[redacted]';
            jsb.reflection.callStaticMethod('android/util/Log', 'w', '(Ljava/lang/String;Ljava/lang/String;)I',
              'KGResource', JSON.stringify({bundle:name,method:method,path:String(args[0]).slice(0,180),error:detail.slice(0,350)}));
          } catch (_) {}
        }
        if (completed) return;
        completed = true;
        // Missing optional sound clips must not revoke a verified game package.
        var optionalAudio = (!!cc.AudioClip && args[1] === cc.AudioClip) ||
          (typeof args[0] === 'string' && /^sound\//.test(args[0]));
        if (error && !optionalAudio && lightPolicy.isEnabled(gConfig, cc.sys) && gConfig.games_bundle[name] &&
            gConfig.games_bundle[name].inType === gConfig.game_in_type.down) {
          gHotupd.invalidateBundle(name);
          if (typeof gPlayer.getGame === 'function' && gPlayer.getGame()) gUI.showTip('资源加载失败，请返回大厅后重新进入以修复');
        }
        if (typeof complete === 'function') complete(error, asset);
      }
      if (typeof complete === 'function') forwarded[forwarded.length - 1] = loaded;
      else forwarded.push(loaded);
      try { bundle[method].apply(bundle, forwarded); } catch (failure) { loaded(failure); }
    });
  };
  _ctor.prototype.loadBundleRes = function (name, args) { this._loadBundleAsset(name, args, 'load'); };
  _ctor.prototype.loadBundleDir = function (name, args) { this._loadBundleAsset(name, args, 'loadDir'); };
  return _ctor;
}();
exports.ResLoader = exp_ResLoader;