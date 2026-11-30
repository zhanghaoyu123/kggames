/* Scoped native back ownership; never serialize callbacks into evaluated text. */
var entries=[],dispatching=false;
function host(){return typeof window!=='undefined'?window:null;}
function node(owner){return owner&&owner.node?owner.node:owner;}
function alive(entry){var n=node(entry.owner);return !entry.released&&!!n&&n.valid!==false&&(!cc.isValid||cc.isValid(n,true));}
function nativeCall(method,value){if(typeof cc==='undefined'||!cc.sys||!cc.sys.isNative||cc.sys.os!==cc.sys.OS_ANDROID||typeof jsb==='undefined'||!jsb.reflection)return;try{if(value===undefined)jsb.reflection.callStaticMethod('org/cocos2dx/javascript/AppActivity',method,'()V');else jsb.reflection.callStaticMethod('org/cocos2dx/javascript/AppActivity',method,'(Ljava/lang/String;)V',value);}catch(ignore){}}
function sync(){entries=entries.filter(alive);nativeCall('setNativeBackEnabled',entries.length?'1':'0');}
function dispatch(){if(dispatching)return true;dispatching=true;try{sync();for(var i=entries.length-1;i>=0;i--){var entry=entries[i],n=node(entry.owner);if(n.active===false||n.activeInHierarchy===false)continue;try{if(entry.callback()!==false){sync();return true;}}catch(ignore){console.warn('KG_NATIVE_BACK_HANDLER_FAILED');return true;}}nativeCall('setNativeBackEnabled','0');nativeCall('nativeBackUnhandled');return false;}finally{dispatching=false;}}
exports.register=function(owner,callback){if(typeof callback!=='function')throw new Error('Back callback required');var n=node(owner),entry={owner:owner,callback:callback,released:false};if(!n||!alive(entry))return function(){};var event=(cc.Node&&cc.Node.EventType&&cc.Node.EventType.NODE_DESTROYED)||'node-destroyed';function release(){if(entry.released)return;entry.released=true;if(n.off)n.off(event,release);sync();}entries.push(entry);if(n.on)n.on(event,release);var h=host();if(h)h.__kgNativeBack=dispatch;sync();return release;};
exports.dispatch=dispatch;exports.refresh=sync;
