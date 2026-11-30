// Presentation only: settlement and balances always come from the game server.
function copy(value) { return JSON.parse(JSON.stringify(value)); }
function steps(value) {
  if (!Array.isArray(value) || value.length !== 4) return null;
  var last = 0;
  for (var i = 0; i < 4; i++) {
    if (typeof value[i] !== "number" || !isFinite(value[i]) || value[i] <= last || value[i] > 100000) return null;
    last = value[i];
  }
  return value.slice();
}
exports.steps = steps;
exports.defaults = function (payout) {
  return { revision: 0, payout: copy(payout), cascade: {0:[1,2,3,5],5:[6,12,18,40],10:[3,6,9,20],20:[1,2,3,5]} };
};
exports.apply = function (data, packet) {
  packet = packet || {};
  var incoming = packet.rules_v003, rules = copy(data.rules);
  if (incoming && typeof incoming === "object") {
    var valid = true, cascade = {};
    [0,5,10,20].forEach(function (mode) { cascade[mode] = incoming.cascade && steps(incoming.cascade[mode]); if (!cascade[mode]) valid = false; });
    if (valid) {
      rules.cascade = cascade;
      rules.revision = typeof incoming.revision === "number" ? incoming.revision : 0;
      if (incoming.payout && typeof incoming.payout === "object") {
        for (var symbol = 2; symbol <= 8; symbol++) {
          var row = incoming.payout[symbol];
          if (!row) continue;
          var clean = {}, ok = true;
          [3,4,5].forEach(function (count) { var n = row[count]; if (typeof n !== "number" || !isFinite(n) || n < 0 || n > 100000) ok = false; clean[count] = n; });
          if (ok) rules.payout[symbol] = clean;
        }
      }
    }
  }
  data.rules = rules; data.normalMul = rules.cascade[0].slice(); data.payout = copy(rules.payout);
  data.stageConfig = {1:rules.cascade[20].slice(),2:rules.cascade[10].slice(),3:rules.cascade[5].slice()};
  var active = steps(packet.win_double_arr), mode = incoming && incoming.free_mode;
  var selected = {20:1,10:2,5:3}[mode] || 0;
  if (!selected && active) {
    for (var index = 1; index <= 3; index++) if (JSON.stringify(active) === JSON.stringify(data.stageConfig[index])) { selected = index; break; }
  }
  // Old servers may supply a valid sequence absent from our legacy tables.
  var isFreeSequence = mode > 0 || packet.free > 0 || !incoming;
  if (active && isFreeSequence) { selected = selected || data.satgeSel || 1; data.stageConfig[selected] = active; }
  data.satgeSel = selected || data.satgeSel || 1;
};
exports.renderMultiplier = function (sprite, atlas, value, suffix) {
  var frame = atlas && atlas.getSpriteFrame("X" + value + (suffix || ""));
  var child = sprite.node.getChildByName("dynamicMultiplier");
  sprite.enabled = !!frame;
  if (frame) { sprite.spriteFrame = frame; if (child) child.active = false; return; }
  if (!child) { child = new cc.Node("dynamicMultiplier"); child.parent = sprite.node; child.addComponent(cc.Label); }
  child.active = true; child.color = sprite.node.color;
  child.width = Math.max(sprite.node.width || 0, 72); child.height = Math.max(sprite.node.height || 0, 36);
  var label = child.getComponent(cc.Label); label.string = "×" + value; label.fontSize = 28; label.lineHeight = 32;
  label.horizontalAlign = cc.Label.HorizontalAlign.CENTER; label.verticalAlign = cc.Label.VerticalAlign.CENTER;
  label.overflow = cc.Label.Overflow.SHRINK;
};
exports.describe = function (data) {
  var names = {2:"女王",3:"双枪",4:"指南针",5:"藏宝图",6:"A",7:"K",8:"Q"};
  var text = ["赏金女王 · 当前局参数", "配置版本：" + data.rules.revision, "结算与余额以服务器返回为准。", "", "图标赔付"];
  for (var symbol = 2; symbol <= 8; symbol++) {
    text.push(names[symbol]);
    [3,4,5].forEach(function (count) { text.push("  " + count + "连：×" + data.payout[symbol][count]); });
  }
  text.push("", "连消倍数");
  [0,5,10,20].forEach(function (mode) { text.push((mode ? mode + "次免费" : "普通局") + "："); text.push(data.rules.cascade[mode].join(" / ")); });
  text.push("", "免费期间沿用该次免费局的参数。", "免费结束后恢复普通局参数。");
  return text.join("\n");
};
