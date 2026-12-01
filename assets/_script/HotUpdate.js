Object.defineProperty(exports, '__esModule', {value: true});
var policy = require('LightBundlePolicy');
var states = exports.HotUpDateState = {
  ISNATIVE: '非原生环境', NEW_VERSION_FOUND: '找到新版本', ERROR_NO_LOCAL_MANIFEST: '未找到本地清单文件',
  ERROR_PARSE_MANIFEST: '无法下载清单文件', ALREADY_UP_TO_DATE: '已经是最新的远程版本',
  UPDATE_PROGRESSION: '下载中', UPDATE_FINISHED: '更新完成', UPDATE_FAILED: '更新失败'
};
function verifyFile(path, asset) {
  try {
    if (!asset || !/^[a-fA-F0-9]{32}$/.test(asset.md5) || !/^\d+$/.test(String(asset.size)) ||
        !jsb.reflection || typeof jsb.reflection.callStaticMethod !== 'function') return false;
    if (typeof cc !== 'undefined' && cc.sys && cc.sys.os === cc.sys.OS_IOS) {
      return jsb.reflection.callStaticMethod('GameInterface', 'verifyFile:md5:size:', path, asset.md5, String(asset.size)) === true;
    }
    return jsb.reflection.callStaticMethod('org/cocos2dx/javascript/KGHotUpdateVerifier', 'verifyFile',
      '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Z', path, asset.md5, String(asset.size)) === true;
  } catch (_) { return false; }
}
function HotUpdate() { this.remoteVersion = {}; this._operations = {}; this._editionCallbacks = null; this._loadedBundles = {}; this._repairRestart = {}; this._restartingGame = null; }
function nativeFailure(event, bundle, stage) {
  function value(method, fallback) { try { return typeof event[method] === 'function' ? event[method]() : fallback; } catch (_) { return fallback; } }
  var message = String(value('getMessage', '')).replace(/[\u0000-\u001f]/g, ' ').slice(0, 300);
  message = message.replace(/(https?:\/\/[^\s?]+)\?[^\s]*/g, '$1?[redacted]');
  if (/password|authorization|token|session|telephone|[?&]sign=/i.test(message)) message = '[redacted]';
  var diagnostic = {bundle:bundle,stage:stage,eventCode:value('getEventCode', -1),transportCode:value('getCURLECode', 0),internalCode:value('getCURLMCode', 0),message:message};
  if (typeof console !== 'undefined' && typeof console.warn === 'function') console.warn('[KG-HOTUPDATE] ' + JSON.stringify(diagnostic));
  return diagnostic;
}
HotUpdate.prototype.fetchEdition = function (callback) {
  if (!policy.isEnabled(gConfig, cc.sys)) return callback(new Error(states.ISNATIVE));
  if (this._editionCallbacks) { this._editionCallbacks.push(callback); return; }
  this._editionCallbacks = [callback];
  var self = this, done = false;
  var timeout = setTimeout(function () { finish(new Error('版本信息请求超时')); }, 30000);
  function finish(error, edition) {
    if (done) return;
    done = true; clearTimeout(timeout);
    var callbacks = self._editionCallbacks; self._editionCallbacks = null;
    callbacks.forEach(function (cb) { cb(error, edition); });
  }
  try {
    cc.assetManager.loadRemote(gConfig.server.hotUpd.replace(/\/+$/, '') + '/allEdition.json',
      {reload: true, cacheAsset: false, cacheEnabled: false}, function (error, asset) {
        if (done) { if (asset) cc.assetManager.releaseAsset(asset); return; }
        try {
          if (error) throw error;
          var edition = policy.validateEdition(asset && asset.json, gConfig);
          // Snapshot this release, so another request cannot change an in-flight operation.
          self.remoteVersion = JSON.parse(JSON.stringify(edition));
          finish(null, self.remoteVersion);
        } catch (e) { finish(e); }
        finally { if (asset) cc.assetManager.releaseAsset(asset); }
      });
  } catch (error) { finish(error); }
};
HotUpdate.prototype.getVersion = function (name) { return cc.sys.localStorage.getItem(name + 'Version'); };
HotUpdate.prototype.saveVersion = function (name, version) {
  if (!policy.isVersion(version)) throw new Error('Invalid installed version');
  cc.sys.localStorage.setItem(name + 'Version', version);
};
HotUpdate.prototype.markBundleLoaded = function (name) {
  if (this._loadedBundles[name]) return;
  var manifest = policy.readManifest(name, jsb.fileUtils);
  if (manifest) this._loadedBundles[name] = manifest.version;
};
HotUpdate.prototype.isRestartPending = function () { return !!this._restartingGame; };
HotUpdate.prototype.isBundleBusy = function (name) { return !!this._operations[name]; };
HotUpdate.prototype.invalidateBundle = function (name) {
  if (name === 'Main' || policy.bundleNames(gConfig).indexOf(name) < 0 || this.isBundleBusy(name)) return false;
  if (typeof gPlayer.getGame === 'function' && gPlayer.getGame()) {
    cc.sys.localStorage.setItem(name + 'LightDeferredRepair', '1');
    return false;
  }
  cc.sys.localStorage.removeItem(name + 'LightDeferredRepair');
  // Retain files for diagnosis/recovery; revoke only the manifest and its trusted installation record.
  cc.sys.localStorage.setItem(name + 'LightRepair', '1');
  cc.sys.localStorage.removeItem(name + 'Version');
  jsb.fileUtils.removeFile(policy.bundlePath(name, jsb.fileUtils) + '/project.manifest');
  return true;
};
HotUpdate.prototype.needsDownload = function (name) {
  if (cc.sys.localStorage.getItem(name + 'LightDeferredRepair') === '1' && !this.isBundleBusy(name) &&
      !(typeof gPlayer.getGame === 'function' && gPlayer.getGame())) {
    // Older APKs flagged optional runtime request errors as broken installations.
    // Keep a complete byte-verified package; only repair actual missing/corrupt files.
    var pending = policy.readManifest(name, jsb.fileUtils);
    var folder = policy.bundlePath(name, jsb.fileUtils) + '/';
    var valid = policy.hasPayload(name, jsb.fileUtils) && Object.keys(pending.assets).every(function (path) {
      return verifyFile(folder + path, pending.assets[path]);
    });
    if (valid) cc.sys.localStorage.removeItem(name + 'LightDeferredRepair');
    else this.invalidateBundle(name);
  }
  if (this._repairRestart[name]) return true;
  if (this.isBundleBusy(name) || cc.sys.localStorage.getItem(name + 'LightRepair') === '1') return true;
  var actual = policy.readManifest(name, jsb.fileUtils);
  if (name !== 'Main' && actual && this._loadedBundles[name] && this._loadedBundles[name] !== actual.version) return true;
  return policy.needsDownload(name, this.getVersion(name), this.remoteVersion[name], jsb.fileUtils, gConfig.lightBuiltinVersion, gConfig);
};
HotUpdate.prototype.checkUpdate = function (callback, name) { this._run(callback, name || 'Main', true); };
HotUpdate.prototype.upDateGame = function (callback, name) { this._run(callback, name || 'Main', false); };
HotUpdate.prototype._run = function (callback, name, checkOnly) {
  callback = callback || function () {};
  if (!policy.isEnabled(gConfig, cc.sys)) return callback(states.ISNATIVE);
  if (typeof gPlayer !== 'undefined' && typeof gPlayer.getGame === 'function' && gPlayer.getGame()) {
    callback(states.UPDATE_FAILED, {error:'请先返回大厅后更新游戏'}); return;
  }
  if (this._restartingGame) { callback(states.UPDATE_FAILED, {error:'更新完成，正在重启',restarting:true}); return; }
  var self = this, edition, base;
  try {
    edition = JSON.parse(JSON.stringify(policy.validateEdition(this.remoteVersion, gConfig)));
    if (policy.bundleNames(gConfig).indexOf(name) < 0) throw new Error('Unknown bundle');
    base = policy.releaseBase(edition, gConfig) + name + '/';
  } catch (error) { callback(states.ERROR_PARSE_MANIFEST, {error: error.message}); return; }
  if (name === 'Main') {
    var rejected = policy.readMainRejection(jsb.fileUtils, gConfig);
    if (rejected && policy.compareVersions(edition.Main, rejected.version) <= 0) {
      callback(states.UPDATE_FAILED, {error:'该大厅版本已被启动器拒绝，请等待更高版本更新',rejectedVersion:rejected.version}); return;
    }
  }
  if (this._operations[name]) {
    if (this._operations[name].timedOut) callback(states.UPDATE_FAILED, {error:'下载仍在后台结束处理中，请重启应用后恢复',background:true});
    else this._operations[name].callbacks.push(callback);
    return;
  }
  if (!this.needsDownload(name)) {
    callback(states.ALREADY_UP_TO_DATE, {version: name === 'Main' && !policy.hasPayload(name, jsb.fileUtils) ? gConfig.lightBuiltinVersion : policy.readManifest(name, jsb.fileUtils).version});
    return;
  }
  if (checkOnly) { callback(states.NEW_VERSION_FOUND); return; }
  var operation = {callbacks: [callback], retries: 0, done: false, timedOut: false, repair: cc.sys.localStorage.getItem(name + 'LightRepair') === '1', timer: null, am: null};
  this._operations[name] = operation;
  var folder = policy.bundlePath(name, jsb.fileUtils);
  function emit(state, data) { operation.callbacks.slice().forEach(function (cb) { cb(state, data); }); }
  function finish(state, data) {
    if (operation.done) return;
    operation.done = true; clearTimeout(operation.timer);
    if (operation.am) operation.am.setEventCallback(null);
    delete self._operations[name];
    emit(state, data);
  }
  function armTimeout() {
    clearTimeout(operation.timer);
    if (operation.timedOut) return;
    operation.timer = setTimeout(function () {
      if (operation.done || operation.timedOut) return;
      operation.timedOut = true;
      var callbacks = operation.callbacks; operation.callbacks = [];
      // JS cannot cancel AssetsManager. Keep its lock and native listener until a terminal event.
      callbacks.forEach(function (cb) { cb(states.UPDATE_FAILED, {error:'下载超时，后台任务仍在结束处理中；可重启应用恢复',background:true}); });
    }, 60000);
  }
  function installed() {
    var manifest = policy.readManifest(name, jsb.fileUtils);
    if (!manifest || manifest.version !== edition[name] || !policy.hasPayload(name, jsb.fileUtils)) {
      finish(states.UPDATE_FAILED, {error:'下载后的版本或资源不完整'}); return;
    }
    if (name === 'Main') {
      var marker = {variant:gConfig.lightVariant, runtime:gConfig.lightRuntime, version:manifest.version, complete:true};
      if (!jsb.fileUtils.writeStringToFile(JSON.stringify(marker), folder + '/.kg-ready.json')) {
        finish(states.UPDATE_FAILED, {error:'大厅更新就绪标记写入失败'}); return;
      }
    }
    if (name === 'Main') {
      var rejected = policy.readMainRejection(jsb.fileUtils, gConfig);
      if (rejected && policy.compareVersions(manifest.version, rejected.version) > 0) jsb.fileUtils.removeFile(policy.mainRejectionPath(jsb.fileUtils));
    }
    if (operation.repair && self._loadedBundles[name]) self._repairRestart[name] = true;
    cc.sys.localStorage.removeItem(name + 'LightRepair');
    if (operation.timedOut) {
      self.saveVersion(name, manifest.version);
      finish(states.UPDATE_FINISHED, {version:manifest.version,background:true});
      return;
    }
    var restartGame = name !== 'Main' && self._loadedBundles[name] && (self._loadedBundles[name] !== manifest.version || self._repairRestart[name]);
    // A background download may complete after the player opens another game.
    // Save the verified payload now; defer any JS restart until a later hall click.
    if (restartGame && ((typeof gPlayer.getGame === 'function' && gPlayer.getGame()) || gUI.onLoadGame)) {
      self._repairRestart[name] = true;
      restartGame = false;
    }
    if (restartGame) {
      try {
        cc.sys.localStorage.setItem('LightPendingGame', JSON.stringify({name:name,version:manifest.version,variant:gConfig.lightVariant,runtime:gConfig.lightRuntime}));
      } catch (_) { finish(states.UPDATE_FAILED, {error:'游戏重启信息保存失败'}); return; }
      delete self._repairRestart[name];
      self._restartingGame = name;
    }
    self.saveVersion(name, manifest.version);
    if (name !== 'Main') {
      var oldBundle = cc.assetManager.getBundle(name);
      if (oldBundle) { oldBundle.releaseAll(); cc.assetManager.removeBundle(oldBundle); }
    }
    if (name === 'Main') {
      // Only the trusted, per-app writable Main root may enter native search paths.
      var paths = jsb.fileUtils.getSearchPaths().filter(function (p) { return p.replace(/\/+$/, '') !== folder; });
      paths.unshift(folder + '/');
      cc.sys.localStorage.setItem('HotUpdateSearchPaths', JSON.stringify(paths));
      jsb.fileUtils.setSearchPaths(paths);
      var key = 'MainRestartVersion';
      var restart = cc.sys.localStorage.getItem(key) !== manifest.version;
      cc.sys.localStorage.setItem(key, manifest.version);
      finish(states.UPDATE_FINISHED, {version:manifest.version, restarting:restart});
      if (restart) setTimeout(function () { cc.audioEngine.stopAll(); cc.game.restart(); }, 100);
    } else {
      finish(states.UPDATE_FINISHED, {version:manifest.version,restarting:!!restartGame});
      if (restartGame) setTimeout(function () { cc.audioEngine.stopAll(); cc.game.restart(); }, 100);
    }
  }
  try {
    var local = cc.sys.localStorage.getItem(name + 'LightRepair') === '1' ? null : policy.readManifest(name, jsb.fileUtils);
    if (!local || !policy.hasPayload(name, jsb.fileUtils)) local = {version: name === 'Main' && !local ? gConfig.lightBuiltinVersion : '0.0.0', assets:{}};
    // Refresh URLs even when a cached manifest belongs to a previous immutable release.
    local.packageUrl = base;
    local.remoteManifestUrl = base + 'project.manifest';
    local.remoteVersionUrl = base + 'version.manifest';
    local.searchPaths = [];
    jsb.fileUtils.createDirectory(folder);
    if (!jsb.fileUtils.writeStringToFile(JSON.stringify(local), folder + '/project.manifest')) throw new Error('清单写入失败');
    var am = operation.am = new jsb.AssetsManager('', folder, policy.compareVersions);
    am.setVerifyCallback(verifyFile);
    am.setMaxConcurrentTask(4);
    // JSB's single-argument overload accepts a file path, not a Manifest object.
    var initialized = am.loadLocalManifest(new jsb.Manifest(JSON.stringify(local), folder + '/'), folder + '/');
    if (initialized === false || !am.getLocalManifest() || !am.getLocalManifest().isLoaded()) {
      finish(states.ERROR_NO_LOCAL_MANIFEST, {error:'本地更新清单初始化失败，请重试'}); return;
    }
    am.setEventCallback(function (event) {
      if (operation.done) return;
      var code = event.getEventCode(), nativeStates = jsb.EventAssetsManager;
      if (code === nativeStates.UPDATE_PROGRESSION) {
        armTimeout();
        emit(states.UPDATE_PROGRESSION, {downloadedFiles:event.getDownloadedFiles(),totalFiles:event.getTotalFiles(),
          downloadedBytes:event.getDownloadedBytes(),totalBytes:event.getTotalBytes()});
      } else if (code === nativeStates.UPDATE_FINISHED || code === nativeStates.ALREADY_UP_TO_DATE) installed();
      else if (code === nativeStates.ERROR_UPDATING) {
        // AssetsManager emits this per failed asset, then emits UPDATE_FAILED once the batch ends.
        // Keep the same manager and its -temp files until that batch can be retried.
        if (!operation.reportedErrors || operation.reportedErrors < 3) {
          operation.lastNativeFailure = nativeFailure(event, name, 'asset');
          operation.reportedErrors = (operation.reportedErrors || 0) + 1;
        }
        armTimeout();
      } else if (code === nativeStates.UPDATE_FAILED) {
        if (operation.timedOut) { finish(states.UPDATE_FAILED); return; }
        if (operation.retries++ < 2) { armTimeout(); am.downloadFailedAssets(); }
        else finish(states.UPDATE_FAILED, {error:'资源下载失败，请重试',diagnostic:operation.lastNativeFailure || nativeFailure(event, name, 'asset')});
      } else if (code === nativeStates.ERROR_NO_LOCAL_MANIFEST) finish(states.ERROR_NO_LOCAL_MANIFEST);
      else if (code === nativeStates.ERROR_DOWNLOAD_MANIFEST || code === nativeStates.ERROR_PARSE_MANIFEST || code === nativeStates.ERROR_DECOMPRESS) {
        finish(states.ERROR_PARSE_MANIFEST, {error:code === nativeStates.ERROR_DOWNLOAD_MANIFEST ? '版本清单下载失败，请检查网络后重试' : '版本清单或资源解析失败，请重试',diagnostic:nativeFailure(event, name, 'manifest')});
      }
    });
    armTimeout(); am.update();
  } catch (error) { finish(states.UPDATE_FAILED, {error:error.message}); }
};
exports.HotUpdate = HotUpdate;
