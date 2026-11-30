var i;
var cc__extends = __extends;
var cc__decorate = __decorate;
var cc__awaiter = __awaiter;
var cc__generator = __generator;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.GameItem = undefined;
var $HotUpdate = require("HotUpdate");
var lightPolicy = require("LightBundlePolicy");
var $Config = require("Config");
var $Events = require("Events");
var cc__decorator = cc._decorator;
var ccp_ccclass = cc__decorator.ccclass;
var ccp_property = cc__decorator.property;
var exp_GameItem = function (e) {
  function _ctor() {
    var t = null !== e && e.apply(this, arguments) || this;
    t.mask = null;
    t.newAni = null;
    t.hotAni = null;
    t.itemName = "";
    t.onCheckUpd = false;
    t.onEnterGame = false;
    t.downFailCount = 0;
    return t;
  }
  cc__extends(_ctor, e);
  _ctor.prototype.init = function (e) {
    return cc__awaiter(this, undefined, undefined, function () {
      var t;
      var n;
      return cc__generator(this, function () {
        this.itemName = e;
        t = gConfig.getGameConfigByName(e);
        this.setName(t.zh_name);
        this.setBrand(t.brand);
        this.setPic(e);
        this.checkDown();
        this.newAni.active = false;
        this.hotAni.active = false;
        if (0 == (n = gHelper.random(0, 2))) {
          this.newAni.active = true;
          this.newAni.getComponent(sp.Skeleton).setAnimation(0, "animation", true);
        } else if (1 == n) {
          this.hotAni.active = true;
          this.hotAni.getComponent(sp.Skeleton).setAnimation(0, "animation", true);
        }
        this.resumePendingGame();
        return [2];
      });
    });
  };
  _ctor.prototype.resumePendingGame = function () {
    if (!lightPolicy.isEnabled(gConfig, cc.sys) || gHotupd.isRestartPending()) return;
    if (typeof gPlayer.getGame === 'function' && gPlayer.getGame()) return;
    var pending;
    try { pending = JSON.parse(cc.sys.localStorage.getItem('LightPendingGame')); }
    catch (_) { cc.sys.localStorage.removeItem('LightPendingGame'); return; }
    if (!pending) return;
    var game = gConfig.games_bundle[pending.name];
    if (!game || game.inType !== gConfig.game_in_type.down || pending.variant !== gConfig.lightVariant ||
        pending.runtime !== gConfig.lightRuntime || !lightPolicy.isVersion(pending.version)) {
      cc.sys.localStorage.removeItem('LightPendingGame'); return;
    }
    if (pending.name !== this.itemName) return;
    var manifest = lightPolicy.readManifest(this.itemName, jsb.fileUtils);
    cc.sys.localStorage.removeItem('LightPendingGame');
    if (!manifest || manifest.version !== pending.version || !lightPolicy.hasPayload(this.itemName, jsb.fileUtils)) return;
    // A repaired package stays ready in the hall. Never auto-enter beneath login popups.
  };
  _ctor.prototype.setName = function (e) {
    this.node.getChildByName("name").getComponent(cc.Label).string = e;
  };
  _ctor.prototype.setBrand = function (e) {
    this.node.getChildByName("brand").getComponent(cc.Label).string = e;
  };
  _ctor.prototype.setPic = function (e) {
    var t = this.mask.getChildByName("game");
    var n = gConfig.getGameConfigByName(e);
    gHelper.loadPic("texture/game/" + gConfig.game_type_name[n.type] + "/" + n.id, t);
  };
  _ctor.prototype.gameClick = function () {
    var self = this;
    if (this.onCheckUpd || this.onEnterGame || (lightPolicy.isEnabled(gConfig, cc.sys) && gHotupd.isRestartPending())) return;
    gAudio.playSound('sound/btn_click');
    var config = gConfig.getGameConfigByName(this.itemName);
    if (!config.main || config.dev) return gUI.showConfrim({content:'游戏暂未开放',sure:function(){}});
    gHotupd._entryIntent = this.itemName;
    if (config.inType === $Config.GameInType.web) return this.enterGameWeb(config);
    if (!lightPolicy.isEnabled(gConfig, cc.sys)) return this.enterGame();
    this.onCheckUpd = true;
    gHotupd.fetchEdition(function (error) {
      if (error) {
        self.onCheckUpd = false;
        gUI.showTip('版本信息请求失败，请稍后重试');
        return;
      }
      if (self.checkDown()) self.downClick();
      else { self.onCheckUpd = false; self.enterGame(); }
    });
  };
  _ctor.prototype.enterGame = function () {
    if (this.onEnterGame || (typeof gPlayer.getGame === 'function' && gPlayer.getGame()) || gUI.onLoadGame) return;
    var self = this;
    this.onEnterGame = true;
    try {
      gUI.loadGame(this.itemName, function (error) {
        self.onEnterGame = false;
        if (error) gUI.showTip('游戏加载失败，请重试');
      });
    } catch (error) {
      this.onEnterGame = false;
      gUI.showTip('游戏加载失败，请重试');
    }
  };
  _ctor.prototype.enterGameWeb = function (e) {
    gNetWork.send($Events.GameEvent.OTHER_GAME, {
      gtype: e.id,
      browser: gConfig.getPlatform()
    }, true);
  };
  _ctor.prototype.setDownloadBadge = function (state, percent) {
    if (!this.node) return;
    // Reuse the portrait circular download artwork, clear of the game-name strip.
    var progress = this.mask.getChildByName('down').getComponent(cc.ProgressBar);
    var node = progress.node;
    node.setContentSize(78, 79);
    node.setPosition(this.node.width / 2 - 44, -this.node.height / 2 + 82);
    node.children.forEach(function (child) { child.setPosition(0, 0); });
    node.active = state !== 'hidden';
    if (!node.active) return;
    var downloading = state === 'downloading';
    var value = Math.max(0, Math.min(100, percent || 0));
    progress.progress = downloading ? value / 100 : 0;
    node.children[0].active = true;
    node.children[1].active = downloading;
    node.children[2].active = state === 'download';
    node.children[3].active = state === 'update' || downloading;
    var label = node.children[3].getComponent(cc.Label);
    label.node.setContentSize(72, 40);
    label.fontSize = 22; label.lineHeight = 26;
    label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
    label.verticalAlign = cc.Label.VerticalAlign.CENTER;
    label.string = downloading ? value + '%' : '更新';
  };
  _ctor.prototype.checkDown = function () {
    var progress = this.mask.getChildByName('down').getComponent(cc.ProgressBar);
    progress.node.active = false;
    this.setDownloadBadge('hidden');
    if (gConfig.getGameConfigByName(this.itemName).inType === gConfig.game_in_type.web || !lightPolicy.isEnabled(gConfig, cc.sys)) return false;
    var needed = gHotupd.needsDownload(this.itemName);
    if (needed) {
      this.setDownloadBadge(lightPolicy.hasPayload(this.itemName, jsb.fileUtils) ? 'update' : 'download');
    }
    return needed;
  };
  _ctor.prototype.downClick = function () {
    // The prefab circle invokes this handler directly; share the validated entry flow.
    if (!this.onCheckUpd) return this.gameClick();
    var self = this;
    if (gPlayer.onUpdateGame) {
      if (gPlayer.onUpdateGame !== this.itemName) {
        this.onCheckUpd = false;
        gUI.showTip('其他游戏正在下载中，请稍候');
      }
      return;
    }
    gPlayer.onUpdateGame = this.itemName;
    this.onCheckUpd = true;
    var progress = this.mask.getChildByName('down').getComponent(cc.ProgressBar);
    progress.node.active = true;
    this.setDownloadBadge('downloading', 0);
    gHotupd.upDateGame(function (state, data) {
      if (state === $HotUpdate.HotUpDateState.UPDATE_PROGRESSION) {
        var ratio = data.totalBytes > 0 ? data.downloadedBytes / data.totalBytes : 0;
        progress.progress = Math.max(0, Math.min(1, ratio));
        progress.node.children[0].active = true; progress.node.children[1].active = true;
        progress.node.children[2].active = false; progress.node.children[3].active = true;
        progress.node.children[3].getComponent(cc.Label).string = Math.floor(100 * progress.progress) + '%';
        self.setDownloadBadge('downloading', Math.floor(100 * progress.progress));
        return;
      }
      if (state === $HotUpdate.HotUpDateState.NEW_VERSION_FOUND) return;
      self.onCheckUpd = false; self.downFailCount = 0;
      gPlayer.onUpdateGame = '';
      if (state === $HotUpdate.HotUpDateState.UPDATE_FINISHED || state === $HotUpdate.HotUpDateState.ALREADY_UP_TO_DATE) {
        progress.node.active = false;
        self.setDownloadBadge('hidden');
        if (data && data.restarting) gUI.showTip('更新完成，正在重启游戏');
        else if (gHotupd._entryIntent === self.itemName &&
                 !(typeof gPlayer.getGame === 'function' && gPlayer.getGame()) && !gUI.onLoadGame) self.enterGame();
      } else {
        self.checkDown();
        gUI.showTip(data && data.error || '游戏下载失败，请检查网络后重试');
      }
    }, this.itemName);
  };
  cc__decorate([ccp_property(cc.Node)], _ctor.prototype, "mask", undefined);
  cc__decorate([ccp_property(cc.Node)], _ctor.prototype, "newAni", undefined);
  cc__decorate([ccp_property(cc.Node)], _ctor.prototype, "hotAni", undefined);
  return cc__decorate([ccp_ccclass], _ctor);
}(cc.Component);
exports.GameItem = exp_GameItem;
