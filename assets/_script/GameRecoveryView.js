// No balance arithmetic here: coin values stay strings, including > 2^53.
var messages = {
  checking: '正在检查三方金币', starting: '正在进入三方游戏，金币已预留', active: '正在检查三方金币',
  online: '三方游戏仍在线，退出后将自动回收', settling: '游戏尚在结算，结束后将自动回收',
  waiting: '三方已离线，等待自动回收', transferring: '金币回收中，请稍候',
  retry: '暂时无法回收，正在自动重试', done: '三方金币已回到大厅',
  blocked: '金币回收暂未完成，请联系客服核对', disabled: '三方金币自动回收尚未启用，请使用退出功能'
};
function text(state) {
  if (!state || state.state === 'none') return '';
  var result = messages[state.state] || messages.transferring;
  if (state.state === 'done' && state.recovered_amount != null) result += '\n本次回收金币：' + String(state.recovered_amount);
  return result;
}
function remaining(state, now) {
  if (!text(state)) return 0;
  return state.state === 'done' ? Math.max(0, 5000 - (now - state.received_at)) : Infinity;
}
function apply(player, state, now) {
  now = now == null ? Date.now() : now;
  if (!state || typeof state !== 'object') return;
  state = Object.assign({}, state);
  if (state.state === 'done') {
    if (!/^\d+(?:\.00)?$/.test(String(state.gold)) || !/^-?\d+(?:\.00)?$/.test(String(state.bank)) || state.binding !== 0) {
      state = {state:'retry'};
    } else {
      player.setInfo('gold', String(state.gold));player.setInfo('bank', String(state.bank));player.setInfo('binding', 0);
    }
  }
  var old = player.getInfo('gameRecovery');
  state.key = [state.session_id || '',state.state,state.recovered_amount || ''].join(':');
  state.received_at = old && old.key === state.key ? old.received_at : now;
  player.setInfo('gameRecovery',state);
}
function render(parent, state) {
  if (!parent || !cc.isValid(parent)) return;
  if (parent._gameRecoveryTimer) {clearTimeout(parent._gameRecoveryTimer);parent._gameRecoveryTimer=null;}
  var box = parent.getChildByName('GameRecoveryStatus');
  var life = remaining(state,Date.now());
  if (!text(state) || life <= 0) {if(box)box.active=false;return;}
  if (!box) {
    box=new cc.Node('GameRecoveryStatus');box.zIndex=2000;parent.addChild(box);
    var widget=box.addComponent(cc.Widget);widget.isAlignTop=true;widget.top=112;
    widget.isAlignHorizontalCenter=true;widget.horizontalCenter=0;
    widget.alignMode=cc.Widget.AlignMode.ALWAYS;
    box.addComponent(cc.Graphics);
    var node=new cc.Node('Message');box.addChild(node);
    var label=node.addComponent(cc.Label);label.fontSize=24;label.lineHeight=32;
    label.horizontalAlign=cc.Label.HorizontalAlign.CENTER;label.verticalAlign=cc.Label.VerticalAlign.CENTER;
    label.overflow=cc.Label.Overflow.SHRINK;label.enableWrapText=true;
    node.color=new cc.Color(255,255,255);
  }
  box.setContentSize(Math.max(240,Math.min(720,parent.width-32)),state.state==='done'?88:64);
  box.getComponent(cc.Widget).updateAlignment();
  var background=box.getComponent(cc.Graphics);background.clear();background.fillColor=new cc.Color(25,29,45,238);
  background.roundRect(-box.width/2,-box.height/2,box.width,box.height,10);background.fill();
  var message=box.getChildByName('Message'),messageLabel=message.getComponent(cc.Label);
  messageLabel.overflow=cc.Label.Overflow.SHRINK;message.setContentSize(box.width-28,box.height-12);
  box.active=true;messageLabel.string=text(state);
  if (life!==Infinity) {
    var key=state.key;
    parent._gameRecoveryTimer=setTimeout(function(){
      parent._gameRecoveryTimer=null;
      if(cc.isValid(parent) && cc.isValid(box) && box._recoveryKey===key)box.active=false;
    },life);
  }
  box._recoveryKey=state.key;
}
function clear(parent) {
  if(!parent)return;
  if(parent._gameRecoveryTimer){clearTimeout(parent._gameRecoveryTimer);parent._gameRecoveryTimer=null;}
  var node=parent.getChildByName('GameRecoveryStatus');if(node)node.active=false;
}
module.exports={apply:apply,text:text,remaining:remaining,render:render,clear:clear};
