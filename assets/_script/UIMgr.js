var GameEntryLoading = require('GameEntryLoading');
var GameTheme = require('./GameTheme');
var LandscapeHall = require("LandscapeHall");
var cc__awaiter = __awaiter;
var cc__generator = __generator;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.UIMgr = undefined;
var $GameWeb = require("GameWeb");
var $Config = require("Config");
var $Events = require("Events");
var $ConfirmBox = require("ConfirmBox");
var $GameBase = require("GameBase");
var $LayerBase = require("LayerBase");
var $LoadingBase = require("LoadingBase");
var $PlayerInfoMgr = require("PlayerInfoMgr");
var exp_UIMgr = function () {
  function _ctor() {
    this.tipPool = [];
    this.onCreateLayer = {};
    this.maskMap = {};
    this.scene = null;
    this.onLoadGame = false;
    this.scene = cc.Canvas.instance.node;
    this.maskNode = this.scene.getChildByName("Mask");
    this.lock = this.scene.getChildByName("lock");
    this.lock.active = false;
    this.maskNode.active = false;
    this._maskOriginal=cc.instantiate(this.maskNode);
    this._maskOriginal.active=false;
    GameTheme.apply(this.maskNode, "prefab/Mask");
  }
  _ctor.prototype.prepareMask = function () {
    if(!!this.maskNode._kgOriginalUi !== GameTheme.isPortrait()){
      var old=this.maskNode,next=cc.instantiate(this._maskOriginal);
      old.active=false;old.name="MaskRetired";old.destroy();
      next.name="Mask";next.parent=this.scene;next.active=false;this.maskNode=next;
      GameTheme.apply(next,"prefab/Mask");
    }
    return this.maskNode;
  };
  _ctor.prototype.showLayer = function (e, t, n) {
    if (LandscapeHall.blockedLayer(e)) return;
    return cc__awaiter(this, undefined, undefined, function () {
      var i;
      var r;
      var a;
      var s;
      return cc__generator(this, function (o) {
        switch (o.label) {
          case 0:
            if (this.onCreateLayer[e]) {
              console.error("正在创建:", e);
              return [2];
            } else {
              this.onCreateLayer[e] = true;
              i = this.scene.getChildByName("layer");
              r = e.replace(/\//g, "-");
              if (a = i.getChildByName(r)) {
                return [3, 2];
              } else {
                return console.log("创建:", e), [4, this.laodPrefab(e, null, n)];
              }
            }
          case 1:
            (a = o.sent()).parent = i;
            a.name = r;
            o.label = 2;
          case 2:
            a.active = true;
            delete this.onCreateLayer[e];
            (s = a.getComponent($LayerBase.LayerBase)).init(t);
            s.show();
            LandscapeHall.fitLayer(a, true);
            return [2];
        }
      });
    });
  };
  _ctor.prototype.showHallLayer = function (e, t, n, r) {
    return cc__awaiter(this, undefined, undefined, function () {
      var i;
      var a;
      var s;
      var c;
      return cc__generator(this, function (o) {
        switch (o.label) {
          case 0:
            if (this.onCreateLayer[t]) {
              console.error("正在创建:", t);
              return [2];
            } else {
              this.onCreateLayer[t] = true;
              i = e;
              a = t.replace(/\//g, "-");
              if (s = i.getChildByName(a)) {
                return [3, 2];
              } else {
                return console.log("创建:", t), [4, this.laodPrefab(t, null, r)];
              }
            }
          case 1:
            (s = o.sent()).parent = i;
            s.name = a;
            o.label = 2;
          case 2:
            s.active = true;
            delete this.onCreateLayer[t];
            (c = s.getComponent($LayerBase.LayerBase)).init(n);
            c.show();
            LandscapeHall.fitLayer(s);
            return [2];
        }
      });
    });
  };
  _ctor.prototype.closeLayer = function (e, t) {
    var n = this.scene.getChildByName("layer");
    var i = e.replace(/\//g, "-");
    var o = n.getChildByName(i);
    o && o.getComponent($LayerBase.LayerBase).close(t);
  };
  _ctor.prototype.closeHallLayer = function (e, t, n) {
    var i = e;
    var o = t.replace(/\//g, "-");
    var r = i.getChildByName(o);
    r && r.getComponent($LayerBase.LayerBase).hallClose(n);
  };
  _ctor.prototype.clearLayer = function () {
    var e = this.scene.getChildByName("layer");
    for (var t = 0; t < e.childrenCount; ++t) {
      var n = e.children[t];
      cc.isValid(n) && n.destroy();
    }
  };
  _ctor.prototype.loadGame = function (key, callback) {
    var self=this,settled=false;if(this.onLoadGame){if(callback)callback(new Error('游戏正在加载'));return;}
    if (typeof gPlayer.getGame === 'function' && gPlayer.getGame()) { if (callback) callback(new Error('请先返回大厅再进入其他游戏')); return; }
    gHotupd._entryIntent = key;
    this.lock.active=true;this.onLoadGame=true;
    var config=gConfig.getGameConfigByName(key);gNative.setOrientation(config.dir==$Config.GameDirection.v?'V':'H');
    var loading=GameEntryLoading.show(config.zh_name);
    function fail(error){if(settled)return;settled=true;self.lock.active=false;self.onLoadGame=false;loading.fail('游戏资源加载失败，请返回后重试',function(){if(gPlayer.getGame()===key)self.quitGame();else gNative.setOrientation('H');});if(callback)callback(error||new Error('游戏资源加载失败'));}
    // Give the loading screen a draw before starting asset decoding/upload.
    setTimeout(function(){gRes.loadRes(config.main,function(error,prefab){
      if(error||!prefab){fail(error);return;}if(settled)return;
      try{gPlayer.setPos($PlayerInfoMgr.PlayerPos.loading);gPlayer.setGame(key);
        var root=cc.instantiate(prefab);root.parent=self.scene.getChildByName('layer');root.name=key;
        var component=root.getComponent($LoadingBase.LoadingBase);
        if(component){component._entryLoading=loading;component.init(key);}else loading.finish();
        settled=true;self.onLoadGame=false;self.lock.active=false;if(callback)callback();
      }catch(e){console.error('Game loading view failed',key,e);fail(e);}
    },key);},40);
  };
  _ctor.prototype.loadGame_web = function (key,url,callback) {
    var self=this;if(this.onLoadGame)return;
    this.lock.active=true;this.onLoadGame=true;
    var config=gConfig.getGameConfigByName(key);if($GameWeb.showLoading)$GameWeb.showLoading(config.zh_name);gNative.setOrientation(config.dir==$Config.GameDirection.v?'V':'H');
    var loading=GameEntryLoading.show(config.zh_name);loading.wait('正在打开游戏窗口');
    setTimeout(function(){gRes.loadRes(gConfig.layer.game_web,function(error,prefab){
      if(error||!prefab){self.onLoadGame=false;self.lock.active=false;if($GameWeb.hideLoading)$GameWeb.hideLoading();loading.fail('游戏窗口加载失败，请返回后重试',function(){gNative.setOrientation('H');self.closeWeb();});if(callback)callback();return;}
      gPlayer.setPos($PlayerInfoMgr.PlayerPos.game);gPlayer.setGame(key);
      var root=cc.instantiate(prefab);root.parent=self.scene.getChildByName('layer');root.name=key;
      root.setContentSize(cc.winSize.width,cc.winSize.height);root.setPosition(0,0);
      root.getComponent($GameWeb.GameWeb).open(url,config.zh_name);loading.finish();
      self.onLoadGame=false;self.lock.active=false;if(callback)callback();
    });},40);
  };
  _ctor.prototype.enterGame = function (path,callback) {
    var self=this,key=gPlayer.getGame(),loading=GameEntryLoading.show(gConfig.getGameConfigByName(key).zh_name);loading.wait('正在准备游戏画面');
    gRes.loadRes(path,function(error,prefab){
      if(error||!prefab){loading.fail('游戏画面加载失败，请返回后重试',function(){self.quitGame();});return;}
      var root=cc.instantiate(prefab);root.name=key;root.getComponent($GameBase.GameBase).startListener();root.parent=self.scene.getChildByName('layer');
      gPlayer.setPos($PlayerInfoMgr.PlayerPos.game);
      cc.director.once(cc.Director.EVENT_AFTER_DRAW,function(){loading.finish();});
      if(callback)callback();
    },key);
  };
  _ctor.prototype.quitGame = function () {
      GameEntryLoading.finish();
    var e = gPlayer.getGame();
    if (!e) {
      return console.error("玩家不在游戏中", e);
    }
    var t = this.scene.getChildByName("layer").getChildByName(e);
    if (cc.isValid(t)) {
      gPlayer.setGame("");
      gPlayer.setInfo("rid", 0);
      gPlayer.setPos($PlayerInfoMgr.PlayerPos.hall);
      gRes.releaseBundle(e);
      t.destroy();
      gAudio.stopMusic();
      gAudio.playMusic("sound/hall_bgm");
      gEvent.clearByPos($PlayerInfoMgr.PlayerPos.game);
      gEvent.clearByPos($PlayerInfoMgr.PlayerPos.loading);
      gNative.setOrientation("H");
    } else {
      console.error("未找到游戏节点:", e);
    }
  };
  _ctor.prototype.closeWeb = function () {
    console.log("关闭三方网页");
    this.quitGame();
    setTimeout(function () {
      // Settlement can continue in the background; the recovery banner reports it.
      gNetWork.send($Events.GameEvent.OTHER_GAME_QUIT, {}, false);
    }, 10);
  };
  _ctor.prototype.enableMask = function (e, t, n) {
    undefined === n && (n = "");
    return cc__awaiter(this, undefined, undefined, function () {
      var i;
      var r;
      return cc__generator(this, function () {
        i = this.prepareMask();
        i.getChildByName("show").getChildByName("des").getComponent(cc.Label).string = n;
        if (t) {
          this.maskMap[e] = true;
        } else {
          delete this.maskMap[e];
        }
        r = Object.keys(this.maskMap);
        i.active = r.length > 0;
        GameTheme.fitMask(i);
        return [2];
      });
    });
  };
  _ctor.prototype.showMask = function (e) {
    undefined === e && (e = "");
    return cc__awaiter(this, undefined, undefined, function () {
      var t;
      return cc__generator(this, function () {
        t = this.prepareMask();
        t.getChildByName("show").getChildByName("des").getComponent(cc.Label).string = e;
        t.active = true;
        GameTheme.fitMask(t);
        return [2];
      });
    });
  };
  _ctor.prototype.hideMask = function () {
    this.maskMap = {};
    var e = this.maskNode;
    e && (e.active = false);
  };
  _ctor.prototype.showTip = function (e, t) {
    return cc__awaiter(this, undefined, undefined, function () {
      var n;
      var i;
      var r;
      var a;
      var s;
      var c;
      var l;
      var h;
      var u;
      var f;
      var p;
      var d;
      var g;
      var y;
      var v;
      var m = this;
      return cc__generator(this, function (o) {
        switch (o.label) {
          case 0:
            n = this.tipPool.shift();
            while(n && !!n._kgOriginalUi !== GameTheme.isPortrait()){n.destroy();n=this.tipPool.shift();}
            i = this.scene.getChildByName("tip");
            if (n) {
              return [3, 2];
            } else {
              return [4, this.laodPrefab("prefab/Tip")];
            }
          case 1:
            (n = o.sent()).parent = i;
            o.label = 2;
          case 2:
            r = n.height;
            for (a = 0; a < i.childrenCount; ++a) {
              if ((s = i.children[a]).active) {
                c = cc.moveBy(.2, cc.v2(0, r + 2));
                s.runAction(c);
              }
            }
            n.active = true;
            l = n.getChildByName("bg");
            (h = l.children[0].getComponent(cc.Label)).string = e;
            t && (h.node.color = t);
            n.x = 0;
            n.y = -r / 2 - 2;
            n.opacity = 0;
            n.zIndex = 1;
            h._forceUpdateRenderData(true);
            l.getComponent(cc.Layout).updateLayout();
            // Center the message after the backdrop has been sized to its content.
            h.node.setPosition((.5-l.anchorX)*l.width+(h.node.anchorX-.5)*h.node.width,
              (.5-l.anchorY)*l.height+(h.node.anchorY-.5)*h.node.height);
            u = cc.moveTo(.2, cc.v2(0, 0)).easing(cc.easeOut(2));
            f = cc.fadeTo(.2, 255);
            p = cc.spawn(u, f);
            d = cc.delayTime(1.2);
            g = cc.fadeTo(.4, 0);
            y = cc.callFunc(function () {
              n.zIndex = -1;
              n.active = false;
              m.tipPool.push(n);
            });
            v = cc.sequence(p, d, g, y);
            n.stopAllActions();
            n.runAction(v);
            return [2];
        }
      });
    });
  };
  _ctor.prototype.showConfrim = function (e) {
    return cc__awaiter(this, undefined, undefined, function () {
      var t;
      var n;
      var i;
      return cc__generator(this, function (o) {
        switch (o.label) {
          case 0:
            t = this.scene.getChildByName("pop");
            return [4, this.laodPrefab("prefab/ConfirmBox")];
          case 1:
            (n = o.sent()).parent = t;
            n.active = true;
            (i = n.getComponent($ConfirmBox.ConfirmBox)).init(e);
            i.show();
            GameTheme.fitLayer(n);
            return [2];
        }
      });
    });
  };
  _ctor.prototype.showSysNotice = function (e) {
    return cc__awaiter(this, undefined, undefined, function () {
      var t;
      var n;
      var i;
      return cc__generator(this, function (o) {
        switch (o.label) {
          case 0:
            t = "sys_notice";
            n = this.scene.getChildByName(t);
            if(n && !!n._kgOriginalUi !== GameTheme.isPortrait()){n.destroy();n=null;}
            if (n) {
              return [3, 2];
            } else {
              return [4, this.laodPrefab(gConfig.layer.sys_notice)];
            }
          case 1:
            (n = o.sent()).parent = this.scene;
            n.name = t;
            o.label = 2;
          case 2:
            n.active = true;
            (i = n.getComponent($LayerBase.LayerBase)).init(e);
            i.show();
            GameTheme.fitLayer(n);
            return [2];
        }
      });
    });
  };
  _ctor.prototype.laodPrefab = function (e, t, n) {
    var themePath = e;
    return new Promise(function (i, o) {
      gRes.loadRes(e, cc.Prefab, function (e, n) {
        if (e) {
          o(e);
        } else {
          var r = cc.instantiate(n);
          GameTheme.apply(r, themePath).then(function () { i(r); t && t(r); }, o);
        }
      }, n);
    });
  };
  return _ctor;
}();
exports.UIMgr = exp_UIMgr;
