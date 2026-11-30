var i;
var cc__extends = __extends;
var cc__decorate = __decorate;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Sign = undefined;
var $Events = require("Events");
var $LayerBase = require("LayerBase");
var cc__decorator = cc._decorator;
var ccp_ccclass = cc__decorator.ccclass;
var ccp_property = cc__decorator.property;
var exp_Sign = function (e) {
  function _ctor() {
    var t = null !== e && e.apply(this, arguments) || this;
    t.signList = null;
    t.signBtn = null;
    t.claimPending = false;
    t.signedToday = false;
    return t;
  }
  cc__extends(_ctor, e);
  _ctor.prototype.onLoad = function () {
    var e = this;
    gEvent.on($Events.GameEvent.SIGN_LIST, function (t) {
      e.initList(t.data);
    }, this);
    gEvent.on($Events.GameEvent.SIGN_GET, function (result) {
      e.claimPending = false;
      e.signBtn.interactable = false;
      gUI.showTip(result && result.data && result.data.already_signed ? "今日已经签到" : "今日签到成功！");
      gNetWork.send($Events.GameEvent.SIGN_LIST, {});
    }, this);
    gEvent.on($Events.GameEvent.ERROR, function () {
      if (!e.claimPending) return;
      e.claimPending = false;
      e.signBtn.interactable = false;
      gNetWork.send($Events.GameEvent.SIGN_LIST, {});
    }, this);
    for (var t = 0; t < this.signList.childrenCount; ++t) {
      this.signList.children[t].active = false;
    }
    this.signBtn.node.active = false;
  };
  _ctor.prototype.init = function () {
    gNetWork.send($Events.GameEvent.SIGN_LIST, {});
  };
  _ctor.prototype.initList = function (e) {
    e = e && typeof e === "object" ? e : {};
    var now = new Date();
    var localToday = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
    var today = typeof e.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.today) ? e.today : localToday;
    var signed = typeof e.signed_today === "boolean" ? e.signed_today : String(e.last_sign_time || "").slice(0, 10) === today;
    var day = Number(e.sign_day);
    if (!Number.isInteger(day) || day < 0 || day > 7) day = 0;
    var next = Number(e.next_day);
    if (!Number.isInteger(next) || next < 1 || next > 7) next = day % 7 + 1;
    var rewards = e.sign_bouns && typeof e.sign_bouns === "object" ? e.sign_bouns : {};
    var valid = true;
    var claimed = signed ? (day === 0 ? 7 : day) : (next === 1 ? 0 : day);
    for (var s = 0; s < 7; ++s) {
      var c = this.signList.children[s];
      if (!c && this.signList.children[0]) (c = cc.instantiate(this.signList.children[0])).parent = this.signList;
      if (!c) { valid = false; continue; }
      c.active = true;
      gHelper.loadPic("texture/home/sign/" + (s + 1), c.getChildByName("day"));
      var reward = rewards[s + 1];
      var rewardValid = (typeof reward === "string" || typeof reward === "number") && /^[1-9][0-9]*$/.test(String(reward));
      valid = valid && rewardValid;
      cc.find("reward/money", c).getComponent(cc.Label).string = rewardValid ? String(reward) : "—";
      c.getChildByName("sign").active = s < claimed;
      c.getChildByName("cur").active = signed ? s === claimed - 1 : s === next - 1;
    }
    this.signedToday = signed;
    this.signBtn.node.active = true;
    this.signBtn.node.children[0].getComponent(cc.Label).string = !valid ? "签到暂不可用" : signed ? "今日已经签到" : this.claimPending ? "领取中…" : "签到领取";
    this.signBtn.interactable = valid && !signed && !this.claimPending;
  };
  _ctor.prototype.show = function () {
    var e = this.node.getChildByName("mask");
    var t = this.node.getChildByName("box");
    t.active = true;
    e.opacity = 0;
    e.active = true;
    t.scale = .4;
    t.runAction(cc.scaleTo(.3, 1.2).easing(cc.easeBackOut()));
    gHelper.fadeTo(.2, 150, e);
  };
  _ctor.prototype.closeClick = function () {
    gAudio.playSound("sound/btn_close");
    this.close();
  };
  _ctor.prototype.getClick = function () {
    if (this.claimPending || this.signedToday || !this.signBtn.interactable) return;
    this.claimPending = true;
    this.signBtn.interactable = false;
    this.signBtn.node.children[0].getComponent(cc.Label).string = "领取中…";
    if (gNetWork.send($Events.GameEvent.SIGN_GET, {}, true) === false) {
      this.claimPending = false;
      this.signBtn.interactable = true;
      this.signBtn.node.children[0].getComponent(cc.Label).string = "签到领取";
      gUI.showTip("网络未连接，请稍后重试");
    }
  };
  cc__decorate([ccp_property(cc.Node)], _ctor.prototype, "signList", undefined);
  cc__decorate([ccp_property(cc.Button)], _ctor.prototype, "signBtn", undefined);
  return cc__decorate([ccp_ccclass], _ctor);
}($LayerBase.LayerBase);
exports.Sign = exp_Sign;
