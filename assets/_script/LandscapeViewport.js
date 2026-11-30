exports.metrics=function(w,h){return {width:Math.max(1346,Math.round(756*w/h)),height:756};};
exports.isSuspended=function(){return !!cc._kgChatOrientationLeaseCount;};
exports.apply=function(){if(exports.isSuspended()||!cc.sys.isNative||!cc.Canvas.instance)return;var c=cc.Canvas.instance;if(c.designResolution.height>c.designResolution.width)return;if(!c._kgOriginalFit)c._kgOriginalFit={width:c.fitWidth,height:c.fitHeight};var f=cc.view.getFrameSize(),s=exports.metrics(Math.max(f.width,f.height),Math.min(f.width,f.height));c.fitWidth=false;c.fitHeight=true;c.designResolution=cc.size(s.width,s.height);return s;};
exports.cover=function(n){if(exports.isSuspended()||!cc.sys.isNative||!n)return;var f=cc.view.getFrameSize(),s=exports.metrics(Math.max(f.width,f.height),Math.min(f.width,f.height));n.width=s.width;n.height=s.height;};

exports.restore=function(){if(exports.isSuspended()||!cc.sys.isNative||!cc.Canvas.instance)return;var c=cc.Canvas.instance,o=c._kgOriginalFit;if(o){c.fitWidth=o.width;c.fitHeight=o.height;}};

exports.current=function(){if(exports.isSuspended()&&cc.Canvas.instance){var d=cc.Canvas.instance.designResolution;return {width:d.width,height:d.height};}var f=cc.view.getFrameSize();return exports.metrics(Math.max(f.width,f.height),Math.min(f.width,f.height));};
