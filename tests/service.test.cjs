const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
function environment(os) {
  const calls = [], tips = [], timers=[];
  function Layer() {}
  Layer.prototype.close = function () { this.closed = true; };
  const context = {
    exports: {}, require: () => ({LayerBase: Layer}),
    __extends: (child, parent) => { child.prototype = Object.create(parent.prototype); child.prototype.constructor = child; },
    __decorate: (decorators, target) => target,
    cc: {sys: {isNative: true, os, OS_IOS: 'ios', OS_ANDROID: 'android'}, WebView: function(){}, _decorator: {ccclass: x => x, property: () => () => {}}},
    gPlayer: {getInfo: () => 42}, gUI: {showTip: text => tips.push(text)},
    gEvent: {on: () => 1, off: () => {}}, gNetWork: {send: () => {}},
    setTimeout: (fn,delay) => {timers.push({fn,delay});return timers.length;}, clearTimeout: () => {},
    jsb: {reflection: {callStaticMethod: (...args) => calls.push(args)}}
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/_script/Service.js'), 'utf8'), context);
  const layer = new context.exports.webView(); layer.webView = {url: ''}; layer.init();
  const reply=layer._supportReply;layer._supportReply=function(value){reply(value);timers.filter(x=>x.delay===1800).splice(0).forEach(x=>x.fn());};
  return {layer, calls, tips};
}
const reply = {status: 1, data: {enabled: true, player_id: 42, url: 'https://support.example/kg/entry?ticket=sample', origin: 'https://support.example', name: '客服', description: ''}};
{
  const {layer, calls} = environment('ios'); layer._supportReply(reply);
  assert.equal(calls.length, 1); assert.equal(calls[0][0], 'GameInterface'); assert.equal(calls[0][1], 'openSupport:');
  assert.deepEqual(JSON.parse(calls[0][2]), {url: reply.data.url, origin: reply.data.origin, name: '客服', description: '',orders:[]});
  assert.equal(layer.closed, true);
}
{
  const {layer, calls} = environment('ios'); layer._supportReply({status: 1, data: {...reply.data, player_id: 99}});
  assert.equal(calls.length, 0);
}
{
  const {layer, calls, tips} = environment('ios'); layer._supportReply({status: 1, data: {...reply.data, enabled: false}});
  assert.equal(calls.length, 0); assert.equal(layer.closed, true); assert.equal(tips.length, 1);
}
{
  const {layer, calls} = environment('ios'); layer.onDisable(); layer._supportReply(reply); assert.equal(calls.length, 0);
}
console.log('Service iOS behavior: 4 scenarios passed');
