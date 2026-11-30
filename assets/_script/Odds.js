var i;
var cc__extends = __extends;
var cc__decorate = __decorate;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Odds = undefined;
var $LayerBase = require("LayerBase");
var cc__decorator = cc._decorator;
var ccp_ccclass = cc__decorator.ccclass;
cc__decorator.property;
var exp_Odds = function (e) {
  function _ctor() {
    var t = null !== e && e.apply(this, arguments) || this;
    t.viewData = null;
    return t;
  }
  cc__extends(_ctor, e);
  _ctor.prototype.onLoad = function () {
    var e = cc.winSize;
    this.node.getChildByName("bg").width = e.width;
    this.node.getChildByName("bg").height = e.height;
  };
  _ctor.prototype.init = function (e) {
    this.viewData = e;
  };
  _ctor.prototype.show = function (e) {
    this.node.active = true;
    var t = this.node.getChildByName("bg").getChildByName("list").getComponent(cc.ScrollView).content;
    this.renderContent(t);
    var r = this.node.getChildByName("bg");
    cc.find("top/title", r).color = this.viewData.color;
    var a = r.getBoundingBox();
    r.y = -a.height;
    r.x = 0;
    var s = cc.moveTo(.3, cc.v2(0, 0)).easing(cc.easeSineOut());
    var c = cc.callFunc(function () {
      e && e();
    });
    r.stopAllActions();
    r.runAction(cc.sequence(s, c));
  };
  _ctor.prototype.renderContent = function (content) {
    for (var index = 0; index < content.childrenCount; index++) content.children[index].active = false;
    if (typeof this.viewData.ruleText === "string" && this.viewData.ruleText) {
      var textNode = content.getChildByName("dynamicRules");
      if (!textNode) { textNode = new cc.Node("dynamicRules"); textNode.parent = content; textNode.addComponent(cc.Label); }
      textNode.active = true; textNode.anchorY = 1; textNode.y = 0;
      textNode.width = Math.max(content.width || 0, 280);
      textNode.height = (this.viewData.ruleText.split("\n").length + 2) * 48;
      var label = textNode.getComponent(cc.Label); label.string = this.viewData.ruleText;
      label.fontSize = 24; label.lineHeight = 36; label.enableWrapText = true;
      label.overflow = cc.Label.Overflow.CLAMP;
      label.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
      label.verticalAlign = cc.Label.VerticalAlign.TOP;
      content.height = textNode.height;
      return;
    }
    var pictures = content.children.filter(function (node) { return node.name !== "dynamicRules"; });
    for (var n = 0; n < this.viewData.pics.length; n++) {
      var picture = pictures[n];
      if (!picture) { picture = cc.instantiate(pictures[0]); picture.parent = content; pictures.push(picture); }
      picture.active = true;
      gHelper.loadPic(this.viewData.pics[n], picture, this.viewData.game);
    }
  };
  _ctor.prototype.hide = function (e) {
    var t = this.node.getChildByName("bg");
    var n = t.getBoundingBox();
    t.y = 0;
    var i = cc.moveTo(.3, cc.v2(0, -n.height)).easing(cc.easeSineOut());
    var o = cc.callFunc(function () {
      e && e();
    });
    t.stopAllActions();
    t.runAction(cc.sequence(i, o));
  };
  _ctor.prototype.closeClick = function () {
    gAudio.playSound("sound/menu_icon_press");
    this.close();
  };
  return cc__decorate([ccp_ccclass], _ctor);
}($LayerBase.LayerBase);
exports.Odds = exp_Odds;