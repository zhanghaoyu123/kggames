const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const prefix of [''])test(prefix+' quick login stays quiet; slow login reports progress; failed sends release mask',()=>{
 const masks=[],timers=new Map();let id=0;const states={CLOSED:0,CLOSEDING:1,CONNECTING:2,CONNECTSUCCESS:3,RECONNECTSUCCESS:4,RECONNECT:5,RECONNECTFAIL:6};
 const ctx={exports:{},console:{log(){},error(){}},setTimeout:fn=>{timers.set(++id,fn);return id;},clearTimeout:key=>timers.delete(key),require:name=>name==='Events'?{GameEvent:{CONNECT:'auth',SOCKET_STATE:'state',HEART:'heart'},ExLogEvent:{}}:name==='NetInterface'?{NetWorkState:states}:{},gUI:{showMask:s=>masks.push(s),hideMask:()=>masks.push('hide'),enableMask:(key,on)=>masks.push([key,on]),showConfrim:()=>masks.push('error')},gPlayer:{getInfo:()=>'',getPos:()=>0},gEvent:{emit(){}},gConfig:{}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../'+prefix+'assets/_script/Network.js','utf8'),ctx);const network=Object.create(ctx.exports.NetWork.prototype);network.socket={send:()=>true};
 network.onStateCall(states.CONNECTING);assert.deepEqual(masks,[]);network.onStateCall(states.CONNECTSUCCESS);assert.equal(timers.size,1);assert.ok(!masks.some(x=>/繁忙/.test(String(x))));network._clearConnectionHint();assert.equal(timers.size,0);
 network.onStateCall(states.CONNECTING);const [key,fn]=[...timers.entries()][0];timers.delete(key);fn();assert.ok(masks.includes('正在连接游戏服务器…'));network.onStateCall(states.CLOSED);assert.equal(timers.size,0);
 network.socket.send=()=>false;assert.equal(network.send('order',{},true),false);assert.deepEqual(masks.at(-1),['order',false]);network.onStateCall(states.RECONNECTFAIL);assert.equal(masks.at(-1),'error');
});
