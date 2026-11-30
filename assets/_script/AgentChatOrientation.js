/* Temporary chat direction ownership; uses the existing gNative bridge only. */
var leases=[],baseline=null,requested=null,writing=false,resizeHook=null,epoch=0;
function engine(){return typeof cc!=='undefined'?cc:null;}
function valid(owner){var c=engine();return !!owner&&owner.valid!==false&&(!c||!c.isValid||c.isValid(owner,true));}
function nodeOf(owner){return owner&&owner.node?owner.node:owner;}
function current(){var c=engine(),canvas=c&&c.Canvas&&c.Canvas.instance,view=c&&c.view;if(!canvas||!view)throw new Error('Chat orientation requires an active Canvas');return {c:c,canvas:canvas,view:view};}
function direction(s){var raw=s.view.getOrientation?s.view.getOrientation():s.view._orientation;if(raw===s.c.macro.ORIENTATION_PORTRAIT)return 'V';if(raw===s.c.macro.ORIENTATION_LANDSCAPE)return 'H';return s.canvas.designResolution.height>s.canvas.designResolution.width?'V':'H';}
function capture(){var s=current(),d=s.canvas.designResolution,f=s.view.getFrameSize();return {orientation:direction(s),raw:s.view.getOrientation?s.view.getOrientation():s.view._orientation,width:d.width,height:d.height,fitWidth:s.canvas.fitWidth,fitHeight:s.canvas.fitHeight,frame:{width:f.width,height:f.height}};}
function gate(){var c=engine();if(c)c._kgChatOrientationLeaseCount=leases.length;}
function nativeDirection(value,chat){var c=engine();if(c&&c.sys&&c.sys.isNative){if(typeof gNative==='undefined'||!gNative||typeof gNative.setOrientation!=='function')throw new Error('Existing native orientation bridge is unavailable');gNative.setOrientation(value,chat!==false);}}
function apply(value,notify){var s=current();if(writing)return;writing=true;try{
    if(requested!==value){nativeDirection(value);requested=value;}
    s.view.setOrientation(value==='V'?s.c.macro.ORIENTATION_PORTRAIT:s.c.macro.ORIENTATION_LANDSCAPE);
    var f=s.view.getFrameSize(),w=f.width,h=f.height;
    if((value==='V'&&w>h)||(value==='H'&&h>w)){s.view.setFrameSize(h,w);f={width:h,height:w};}
    s.canvas.fitWidth=value==='V';s.canvas.fitHeight=value==='H';
    s.canvas.designResolution=value==='V'?s.c.size(756,1346):s.c.size(Math.max(1346,Math.round(756*Math.max(f.width,f.height)/Math.max(1,Math.min(f.width,f.height)))),756);
}finally{writing=false;}if(notify)announce();}
function top(){return leases.length?leases[leases.length-1]:null;}
function announce(){var lease=top();if(!lease||!lease.active)return;lease.listeners.slice().forEach(function(fn){if(lease.active&&top()===lease)try{fn(lease.target);}catch(ignore){}});}
function restoreSnapshot(snapshot){var c=engine(),view=c&&c.view,canvas=c&&c.Canvas&&c.Canvas.instance;writing=true;try{
    try{nativeDirection(snapshot.orientation,false);}catch(ignore){}
    requested=snapshot.orientation;
    if(view){view.setOrientation(snapshot.raw===undefined?(snapshot.orientation==='V'?c.macro.ORIENTATION_PORTRAIT:c.macro.ORIENTATION_LANDSCAPE):snapshot.raw);view.setFrameSize(snapshot.frame.width,snapshot.frame.height);}
    if(canvas){canvas.designResolution=c.size(snapshot.width,snapshot.height);canvas.fitWidth=snapshot.fitWidth;canvas.fitHeight=snapshot.fitHeight;}
}finally{writing=false;}}
function listen(){var s=current(),generation=++epoch;resizeHook=function(){if(generation!==epoch||writing)return;var lease=top();if(!lease)return;if(!valid(lease.owner)||!valid(lease.node)){lease.api.restore();return;}if((s.c._kgChatInputEditingCount||0)>0)return;apply(lease.target,true);};if(s.view.on)s.view.on('canvas-resize',resizeHook);}
function unlisten(){var c=engine(),view=c&&c.view;++epoch;if(resizeHook&&view&&view.off)view.off('canvas-resize',resizeHook);resizeHook=null;}
exports.enter=exports.acquire=function(owner){
    var node=nodeOf(owner);if(!valid(owner)||!valid(node))throw new Error('Chat owner is destroyed');
    if(!leases.length){baseline=capture();requested=baseline.orientation;listen();}
    var lease={owner:owner,node:node,active:true,target:'V',listeners:[],api:null};
    var destroyEvent=(engine().Node&&engine().Node.EventType&&engine().Node.EventType.NODE_DESTROYED)||'node-destroyed';
    var api={
        restore:function(){
            if(!lease.active)return false;var wasTop=top()===lease;lease.active=false;
            if(node.off)node.off(destroyEvent,api.restore);lease.listeners=[];
            var index=leases.indexOf(lease);if(index!==-1)leases.splice(index,1);
            // Keep the gate raised while native restore calls LandscapeViewport.
            if(wasTop){var next=top();if(next){try{apply(next.target,true);}catch(ignore){}}else{var saved=baseline;baseline=null;unlisten();try{restoreSnapshot(saved);}finally{gate();}}}
            gate();return true;
        },
        setOrientation:function(value){
            if(!lease.active||top()!==lease||!valid(owner)||!valid(node)||value!=='V')return false;
            var previous=lease.target;try{apply(value,false);lease.target=value;announce();return true;}catch(ignore){requested=null;try{apply(previous,false);}catch(ignoreAgain){}return false;}
        },
        toggle:function(){return false;},
        getHint:function(){return '竖屏聊天';},
        onChange:function(fn){if(typeof fn!=='function'||!lease.active)return function(){};lease.listeners.push(fn);return function(){var i=lease.listeners.indexOf(fn);if(i!==-1)lease.listeners.splice(i,1);};},
        isActive:function(){return lease.active;}
    };
    api.release=api.restore;lease.api=api;leases.push(lease);gate();if(node.on)node.on(destroyEvent,api.restore);
    try{apply('V',false);}catch(error){requested=null;api.restore();throw error;}
    return api;
};
