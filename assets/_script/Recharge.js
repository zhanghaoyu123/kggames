var i;
var cc__extends = __extends;
var cc__decorate = __decorate;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Recharge = undefined;
var $Events = require("Events");
var $LayerBase = require("LayerBase");
var $AgentTradeApi = require("AgentTradeApi");
var $AgentTradePanel = require("AgentTradePanel");
var $RechargeEntryPolicy = require("RechargeEntryPolicy");
var $AgentChatOrientation = require("AgentChatOrientation");
var $AgentContactPanel = require("AgentContactPanel");
var $AgentConversationApi = require("AgentConversationApi");
var $AgentConversationModel = require("AgentConversationModel");
var $AgentConversationPanel = require("AgentConversationPanel");
var $AgentConversationDetail = require("AgentConversationDetail");
var cc__decorator = cc._decorator;
var ccp_ccclass = cc__decorator.ccclass;
var ccp_property = cc__decorator.property;
var exp_Recharge = function (e) {
  function _ctor() {
    var t = null !== e && e.apply(this, arguments) || this;
    t.goldCount = null;
    t.bankCount = null;
    t.typeList = null;
    t.infoView = null;
    t.showType = -1;
    t.officialTypeIndex = 0;
    t.showCB = null;
    t.code = "";
    t.money = "0";
    t._kgMockMode = true;
    t.limitMin = "0";
    t.limitMax = "0";
    t.fw = 1;
    t.codeNormal = [];
    t.limitMinNormal = [];
    t.limitMaxNormal = [];
    t.fwType = [];
    t.rechargeEntries = $RechargeEntryPolicy.parse();
    t.officialTabs = [];
    t.officialViews = [];
    t.officialPayTypes = [];
    t.agentContactPanel = null;
    t.agentConversationApi = null;
    t.agentConversationList = null;
    t.agentConversationDetail = null;
    t._conversationDead = false;
    t._consultOpening = false;
    t._consultSerial = 0;
    t.agentTradePanel = null;
    t.agentTradeTabIndex = -1;
    return t;
  }
  cc__extends(_ctor, e);
  _ctor.prototype.onLoad = function () {
    var e = this;
    gEvent.on($Events.GameEvent.UPD_USER, function (t) {
      e.goldCount.string = t.gold;
      e.bankCount.string = t.bank || 0;
    }, this);
    gEvent.on($Events.GameEvent.CHANNEL_LIST, function (t) {
      if (1 == t.status) {
        try { e._channelListLoaded = true; e._kgMockMode = t.mock_recharge !== false; e.rechargeEntries = $RechargeEntryPolicy.parse(t.recharge_entries); e.initChannelList(t.data); } catch (error) { e.agentTradePanel && e.agentTradePanel.hide(); e.typeList.children.forEach(function(n){n.active=false;}); e.infoView.children.forEach(function(n){n.active=false;}); gUI.showTip("充值入口配置暂不可用，请重试"); }
      } else {
        gUI.showTip("获取失败，请重新加载");
        // Keep the independent agent tab available when official channels fail.
      }
    }, this);
    gEvent.on($Events.GameEvent.CHANNEL_DATA, function (e) {
      if (1 == e.status) {
        var t = e.data.url;
        cc.sys.openURL(t);
      } else {
        gUI.showTip(e.msg);
      }
    }, this);
  };
  _ctor.prototype.init = function (e) {
    this.showCB = e;
    this.goldCount.string = gPlayer.getInfo("gold");
    this.bankCount.string = gPlayer.getInfo("bank") || 0;
    this.applyBlueGoldBackground();
    this.initAgentTrade();
    this.selectAgentTrade();
    this.traceRechargeLayout();
    this._channelListLoaded = false; gNetWork.send($Events.GameEvent.CHANNEL_LIST, {}, false); if (this.scheduleOnce) { var selfInit = this; this.scheduleOnce(function () { if (cc.isValid(selfInit.node) && !selfInit._channelListLoaded) gNetWork.send($Events.GameEvent.CHANNEL_LIST, {}, false); }, 0.6); }
  };
  _ctor.prototype.applyBlueGoldBackground = function () {
    var background=this.node&&this.node.getChildByName('bg');if(!background)return;
    var sprite=background.getComponent(cc.Sprite);if(sprite)sprite.enabled=false;
    var surface=background.getChildByName('BlueGoldSurface');if(!surface){surface=new cc.Node('BlueGoldSurface');surface.parent=background;}var graphics=surface.getComponent(cc.Graphics)||surface.addComponent(cc.Graphics);
    function paint(){var w=background.width,h=background.height;if(w<=0||h<=0)return;surface.setContentSize(w,h);graphics.clear();for(var i=0;i<20;i++){var t=i/19;graphics.fillColor=cc.color(Math.round(12+8*t),Math.round(30+18*t),Math.round(53+24*t));graphics.rect(-w/2,-h/2+h*i/20,w,h/20+1);graphics.fill();}graphics.strokeColor=cc.color(180,148,84);graphics.lineWidth=1;graphics.rect(-w/2+1,-h/2+1,w-2,h-2);graphics.stroke();}
    if(!background._kgBlueGoldPaint){background._kgBlueGoldPaint=true;background.on('size-changed',paint,this);}paint();
  };
  _ctor.prototype.show = function (e) {
    this.showCB && this.showCB();
    e && e();
  };
  _ctor.prototype.traceRechargeLayout = function () {
    var self = this;
    if (!this.scheduleOnce) return;
    this.scheduleOnce(function () {
      if (!self.typeList || !self.infoView) return;
      function snap(n) {
        var caption = n.getChildByName('kg-theme-channel-label');
        var label = caption && caption.getComponent(cc.Label);
        return {name:n.name,id:n.uuid,active:n.active,visible:n.activeInHierarchy,x:n.x,y:n.y,w:n.width,h:n.height,z:n.zIndex,caption:n._kgChannelLabel,label:label&&label.string};
      }
      console.error('KGV010_LAYOUT ' + JSON.stringify({rev:111,ownerActive:self.node.activeInHierarchy,showType:self.showType,agentIndex:self.agentTradeTabIndex,panel:!!self.agentTradePanel,panelVisible:self.agentTradePanel&&self.agentTradePanel.visible,tabs:self.typeList.children.map(snap),views:self.infoView.children.map(snap)}));
    }, .4);
  };
  _ctor.prototype.initTypeList = function () {
    var e = this;
    var t = function (t) {
      var i = n.typeList.children[t];
      i.stopAllActions();
      var o = i.getChildByName("sel");
      o.active = false;
      o.scaleX = 0;
      o.opacity = 0;
      i.off("click");
      i.on("click", function () {
        e.setTypeSelect(e.typeList.children.indexOf(i));
      });
    };
    var n = this;
    for (var i = 0; i < this.typeList.childrenCount; ++i) {
      t(i);
    }
  };
  _ctor.prototype.setTypeSelect = function (e, t) {
    undefined === t && (t = true);
    var tab = this.typeList.children[e];
    if (!tab || !tab.active) return;
    var officialIndex = tab._kgOfficialIndex !== undefined ? tab._kgOfficialIndex : (this.agentTradePanel && e > this.agentTradeTabIndex ? e - 1 : e);
    var officialView=this.officialViews[officialIndex] || this.infoView.children[officialIndex];
    if (e != this.showType) {
      t && gAudio.playSound("sound/btn_click");
      if (this.agentTradePanel && e == this.agentTradeTabIndex) {
        this.selectAgentTrade();
        return;
      }
      if (officialView) {
        this.agentTradePanel && this.agentTradePanel.hide();
        var n = this.typeList.children[this.showType];
        if (n) {
          var i = n.getChildByName("sel");
          i.stopAllActions();
          var o = cc.scaleTo(.2, 0, 1);
          var r = cc.fadeTo(.2, 0);
          i.active = true;
          i.runAction(cc.spawn(o, r));
        }
        this.showType = e;
        this.officialTypeIndex = officialIndex;
        var a = this.typeList.children[e].getChildByName("sel");
        a.stopAllActions();
        var s = cc.scaleTo(.2, 1, 1);
        var c = cc.fadeTo(.2, 255);
        a.active = true;
        a.runAction(cc.spawn(s, c));
        for (var l = 0; l < this.infoView.childrenCount; ++l) {
          this.infoView.children[l].active = false;
        }
        officialView.active = true;
        this.code = this.codeNormal[officialIndex];
        this.limitMin = this.limitMinNormal[officialIndex];
        this.limitMax = this.limitMaxNormal[officialIndex];
        this.fw = this.fwType[officialIndex];
        var h = officialView.getComponent(cc.ScrollView).content;
        var u = h.getChildByName("channel");
        for (l = 0; l < u.childrenCount; l++) {
          var f = u.children[l];
          f.getChildByName("sel").active = false;
          0 == l && (f.getChildByName("sel").active = true);
        }
        this.initFastBtn(h);
      } else {
        gUI.showTip("暂时未开通");
      }
    }
  };
  _ctor.prototype.initChannelList = function (e) {
    this._kgChannelsVersion = (this._kgChannelsVersion || 0) + 1;
    var agentTab=this.agentTradePanel&&this.agentTradePanel.view.tabNode;
    var agentRoot=this.agentTradePanel&&this.agentTradePanel.view.root;
    var tabTemplates=this.typeList.children.filter(function(n){return n!==agentTab;});
    var viewTemplates=this.infoView.children.filter(function(n){return n!==agentRoot;});
    this.officialTabs = []; this.officialViews = []; this.officialPayTypes = [];
    this.codeNormal = []; this.limitMinNormal = []; this.limitMaxNormal = []; this.fwType = []; this.showType = -1;
    this.typeList.children.forEach(function(node) { node.active = false; });
    this.infoView.children.forEach(function(node) { node.active = false; });
    var t = this;
    var n = 0;
    var i = this.typeList;
    var o = this.infoView;
    var r = function (r) {
      var s = e[r];
      if (!s.code_arr || !Object.keys(s.code_arr).length) return "continue";
      var c = tabTemplates[n];
      c || ((c = cc.instantiate(tabTemplates[0])).parent = i);
      c.active = true;
      t.officialTabs.push(c); t.officialPayTypes.push(Number(s.type || r));
      c._kgEntryKind = "official"; c._kgOfficialIndex = n;
      c._kgGroupDisplayName = typeof s.display_name==='string'&&s.display_name.trim()===s.display_name&&Array.from(s.display_name).length>0&&Array.from(s.display_name).length<=12&&!/[\x00-\x1f\x7f]/.test(s.display_name)?s.display_name:null;
      var l = c.getChildByName("bg");
      var h = c.getChildByName("sel");
      gHelper.loadPic("texture/home/recharge/pay" + r + "_blur", l);
      gHelper.loadPic("texture/home/recharge/pay" + r, h);
      if (!s.code_arr) {
        return "continue";
      }
      var u = viewTemplates[n];
      u || ((u = cc.instantiate(viewTemplates[0])).parent = o);
      t.officialViews.push(u);
      var f = u.getComponent(cc.ScrollView).content;
      var p = f.getChildByName("gold").getChildByName("edit").getComponent(cc.EditBox);
      p.node.off("editing-did-ended");
      p.node.on("editing-did-ended", function () {
        t.money = Number(p.string).toFixed(2);
      }, a);
      var d = f.getChildByName("channel");
      for (var g = 0; g < d.childrenCount; g++) {
        d.children[g].active = false;
      }
      var y = 0;
      var v = function (e) {
        var n = d.children[y];
        n || ((n = cc.instantiate(d.children[0])).parent = d);
        n.active = true;
        var i = s.code_arr[e];
        var o = n.getChildByName("btn");
        o.off("click");
        o.on("click", function () {
          for (var n = 0; n < d.childrenCount; n++) {
            d.children[n].getChildByName("sel").active = false;
          }
          r.active = true;
          p.placeholder = i.value[0] + "-" + i.value[1];
          t.code = e;
          t.limitMin = i.value[0];
          t.limitMax = i.value[1];
          t.fw = i.fw;
          p.string = "";
          t.initFastBtn(f);
          gAudio.playSound("sound/btn_click");
        });
        var r = n.getChildByName("sel");
        r.active = false;
        var c = n.getChildByName("name").getComponent(cc.Label);
        var l = n.getChildByName("num").getComponent(cc.Label);
        if ("" != i.name) {
          c.string = i.name;
        } else {
          c.string = (s.display_name || "在线支付") + (y > 0 ? " " + (y + 1) : "");
        }
        l.string = i.value[0] + "-" + i.value[1];
        if (0 == y) {
          a.limitMinNormal.push(i.value[0]);
          a.limitMaxNormal.push(i.value[1]);
          a.codeNormal.push(e);
          a.fwType.push(i.fw);
          r.active = true;
          p.placeholder = i.value[0] + "-" + i.value[1];
        }
        y++;
      };
      for (var m in s.code_arr) {
        v(m);
      }
      f.getChildByName("tips").getChildByName("label").getComponent(cc.Label).string = s.notice;
      n++;
    };
    var a = this;
    Object.keys(e).map(function(key,index){var value=e[key]&&e[key].display_sort;return {key:key,index:index,sort:typeof value==='number'&&value%1===0&&value>=0&&value<=1000?value:1000};}).sort(function(a,b){return a.sort-b.sort||a.index-b.index;}).forEach(function(group){r(group.key);});
    this.initTypeList();
    this.initAgentTrade();
    this.applyRechargeEntries();
    this.traceRechargeLayout();
  };
  _ctor.prototype.applyRechargeEntries = function () {
    var self=this, ordered=[],portrait=!!(cc.Canvas&&cc.Canvas.instance&&cc.Canvas.instance.designResolution.height>cc.Canvas.instance.designResolution.width);
    this.typeList.children.forEach(function(n){n.active=false;});
    this.rechargeEntries.forEach(function(entry){
      if(entry.id==='agent'&&self.agentTradePanel){var title=self.agentTradePanel.view.root.getChildByName&&self.agentTradePanel.view.root.getChildByName('Title');if(title&&title.getComponent(cc.Label))title.getComponent(cc.Label).string=entry.name;}
      var nodes=entry.id==='agent' ? (self.agentTradePanel ? [self.agentTradePanel.view.tabNode] : []) : self.officialTabs;
      nodes.forEach(function(n,i){n.active=true;n._kgChannelLabel=entry.id==='official'&&n._kgGroupDisplayName?n._kgGroupDisplayName:entry.name+(entry.name==='充值通道'&&nodes.length>1?' '+(i+1):'');ordered.push(n);});
    });
    ordered.forEach(function(n,i){
      n.setSiblingIndex(i);
      if(portrait)n.setContentSize(84,70);
      var legacy=n.getChildByName('Label'); if(legacy)legacy.active=false;
      // Keep the existing button and selection animation nodes; replace only their artwork.
      ['bg','sel'].forEach(function(name){
        var face=n.getChildByName(name); if(!face)return;
        if(portrait){face.setContentSize(84,70);face.setPosition(0,-35);var previous=face.getComponent(cc.Graphics);if(previous)previous.enabled=false;}
        var sprite=face.getComponent(cc.Sprite); if(sprite)sprite.enabled=false;
        var surface=face.getChildByName('kg-entry-surface');
        if(!surface){
          surface=new cc.Node('kg-entry-surface');surface.parent=face;
          surface.setContentSize(face.width||94,face.height||76);
          var g=surface.addComponent(cc.Graphics);g.fillColor=name==='sel'?cc.color(35,93,150):cc.color(20,48,82);
          g.roundRect(-surface.width/2,-surface.height/2,surface.width,surface.height,8);g.fill();
        }
        if(portrait){surface.setContentSize(84,70);var graphics=surface.getComponent(cc.Graphics);graphics.clear();graphics.roundRect(-42,-35,84,70,8);graphics.fill();}
      });
      var caption=n.getChildByName('kg-theme-channel-label');
      if(!caption){caption=new cc.Node('kg-theme-channel-label');caption.active=false;caption.parent=n;caption.setContentSize(96,58);caption.setPosition(0,-42);var label=caption.addComponent(cc.Label);label.fontSize=23;label.lineHeight=27;label.horizontalAlign=cc.Label.HorizontalAlign.CENTER;label.verticalAlign=cc.Label.VerticalAlign.CENTER;label.overflow=cc.Label.Overflow.SHRINK;}
      caption.active=false;caption.color=cc.color(246,223,173);caption.getComponent(cc.Label).string=n._kgChannelLabel;caption.setContentSize(portrait?74:96,portrait?62:58);if(portrait){caption.setPosition(0,-35);var configuredLabel=caption.getComponent(cc.Label);configuredLabel.fontSize=17;configuredLabel.lineHeight=22;configuredLabel.enableWrapText=false;}caption.active=true;caption.setSiblingIndex(n.childrenCount-1);
    });
    if(portrait&&this.typeList.getComponent){var layout=this.typeList.getComponent(cc.Layout);if(layout){layout.paddingTop=12;layout.spacingY=16;}}
    this.agentTradeTabIndex=this.agentTradePanel?this.typeList.children.indexOf(this.agentTradePanel.view.tabNode):-1;
    var tlLayout=this.typeList&&this.typeList.getComponent&&this.typeList.getComponent(cc.Layout);if(tlLayout)tlLayout.updateLayout();this.initTypeList();this.showType=-1;
    if(ordered.length)this.setTypeSelect(this.typeList.children.indexOf(ordered[0]),false);
    else if(this.agentTradePanel)this.agentTradePanel.hide();
  };
  _ctor.prototype._conversationAlive = function () {
    return !this._conversationDead && (!this.node || (false !== this.node.activeInHierarchy && (!cc.isValid || cc.isValid(this.node))));
  };
  _ctor.prototype._ensureChatOrientation = function () {
    if(!this._chatLease&&typeof $AgentChatOrientation.enter==='function'){
      var self=this;this._chatLease=$AgentChatOrientation.enter(this.node);
      if(this._chatLease.onChange)this._chatUnsubscribe=this._chatLease.onChange(function(){self._reflowChatViews();});
    }
    return this._chatLease;
  };
  _ctor.prototype._reflowChatViews = function () {
    if(!this._conversationAlive())return;
    [this.agentContactPanel,this.agentConversationList,this.agentConversationDetail].forEach(function(panel){if(panel&&panel.reflow)panel.reflow();});
  };
  _ctor.prototype._toggleChatOrientation = function () {
    var lease=this._chatLease;if(!lease)return false;var ok=lease.toggle();return ok;
  };
  _ctor.prototype._releaseChatOrientation = function () {
    if(this._chatUnsubscribe){this._chatUnsubscribe();this._chatUnsubscribe=null;}
    if(this._chatLease){this._chatLease.release();this._chatLease=null;}
  };
  _ctor.prototype._conversationApi = function () {
    if (!this.agentConversationApi) this.agentConversationApi = $AgentConversationApi.createRuntime(this);
    return this.agentConversationApi;
  };
  _ctor.prototype._conversationFailure = function (error) {
    var code=error&&error.code;
    gUI.showTip(code===401?'登录状态已失效，请重新登录':code===403?'暂无咨询权限':code===404?'该代理暂不可咨询':code==='TIMEOUT'?'咨询请求超时，请重试':'咨询服务暂不可用，请稍后重试');
  };
  _ctor.prototype.openAgentMessages = function (hall) {
    if(!this._conversationAlive())return false;
      if(this.agentConversationDetail||this.agentContactPanel||this._consultOpening)return this._openMessageListFromChat();
      if(this.agentConversationList){this.agentConversationList.view.root.active=true;return true;}
    var self=this;
    try {
      this._ensureChatOrientation();
      this.agentConversationList=$AgentConversationPanel.open({api:this._conversationApi(),onAccountChanges:hall?function(parent){require('HallFooter').openMessages(hall,true,parent);}:null,onConversation:function(row){
        if(self._conversationAlive()&&!self.agentConversationDetail){try{self._showAgentConversation(row,true);}catch(error){self._conversationFailure(error);}}
      },onBack:function(){self.agentConversationList=null;self._consultSerial++;self._releaseChatOrientation();}});
      return true;
    }catch(error){this._releaseChatOrientation();this._conversationFailure(error);return false;}
  };
  _ctor.prototype._showAgentConversation = function (summary,fromList,paymentOrder) {
    if(!this._conversationAlive()||this.agentConversationDetail)return false;
    this._ensureChatOrientation();
    var row=$AgentConversationModel.normalizePage({items:[summary],next_cursor:null}).items[0],self=this;
    var catalog=this.agentTradePanel&&this.agentTradePanel.agents||[];
    for(var k=0;k<catalog.length;k++)if(catalog[k].agent_uid===row.agent_uid){row.presence_pending=!!catalog[k].presence_pending;row.online_status=catalog[k].online_status;break;}
    var list=fromList&&this.agentConversationList,contact=!fromList&&this.agentContactPanel;
    if(contact&&contact.view&&contact.view.root)contact.view.root.active=false;
    if(list&&list.view&&list.view.root)list.view.root.active=false;
    try {
      this.agentConversationDetail=$AgentConversationDetail.open({conversation:row,paymentOrder:paymentOrder||null,api:this._conversationApi(),onMessages:function(){self._openMessageListFromChat();},onBack:function(){
          self.agentConversationDetail=null;
          self._openMessageListFromChat();
        }});
      return true;
    }catch(error){if(contact&&contact.view&&contact.view.root)contact.view.root.active=true;if(list&&list.view&&list.view.root)list.view.root.active=true;throw error;}
  };
  _ctor.prototype._openMessageListFromChat = function () {
    if(!this._conversationAlive())return false;
    if(this.agentConversationDetail){this.agentConversationDetail.destroy();this.agentConversationDetail=null;}
    if(this.agentContactPanel){this.agentContactPanel.destroy();this.agentContactPanel=null;}
    this._consultSerial++;this._consultOpening=false;
    var list=this.agentConversationList;
    if(list){if(list.view&&list.view.root)list.view.root.active=true;list.refresh();return true;}
    return this.openAgentMessages();
  };
  _ctor.prototype.openAgentConsultation = function (uid) {
    if(!this._conversationAlive()||this.agentContactPanel||this.agentConversationDetail||this.agentConversationList)return false;
    var agents=this.agentTradePanel&&this.agentTradePanel.agents||[],agent=null;
    for(var i=0;i<agents.length;i++)if(agents[i].agent_uid===uid){agent=agents[i];break;}
    if(!agent)return false;
    var self=this,profile;
    try {
      this._ensureChatOrientation();
      profile=$AgentContactPanel.open({autoContact:true,agent:agent,onContact:function(){return self._contactAgent(profile,uid);},onBack:function(){
        if(self.agentContactPanel!==profile)return;self.agentContactPanel=null;self._consultSerial++;self._consultOpening=false;self._releaseChatOrientation();
      }});
      this.agentContactPanel=profile;return true;
    }catch(error){this._releaseChatOrientation();this._conversationFailure(error);return false;}
  };
  _ctor.prototype._contactAgent = function (profile,uid) {
    if(!this._conversationAlive()||this.agentContactPanel!==profile||this._consultOpening||this.agentConversationDetail)return Promise.resolve(false);
    var self=this,serial=++this._consultSerial;this._consultOpening=true;
    return Promise.resolve().then(function(){
      if(!self._conversationAlive()||self.agentContactPanel!==profile||serial!==self._consultSerial)return null;
      return self._conversationApi().open({agent_uid:uid});
    }).then(function(summary){
      if(!self._conversationAlive()||self.agentContactPanel!==profile||serial!==self._consultSerial)return false;
      self._consultOpening=false;
      if(!summary||summary.agent_uid!==uid)throw new Error('INVALID_CONVERSATION');
      return self._showAgentConversation(summary,false);
    }).catch(function(error){
      if(!self._conversationAlive()||self.agentContactPanel!==profile||serial!==self._consultSerial)return false;
      self._consultOpening=false;throw error;
    });
  };
  _ctor.prototype.initAgentTrade = function () {
    if (this.agentTradePanel) {
      return;
    }
    var panel = null;
    try {
      var api = new $AgentTradeApi.AgentTradeApi({
        owner: this
      });
      panel = new $AgentTradePanel.AgentTradePanel({
        owner: this,
        api: api,
        typeList: this.typeList,
        infoView: this.infoView,
        onMessages: this.openAgentMessages.bind(this),
        onConsult: this.openAgentConsultation.bind(this),
          onChannels: function(uid){return this._conversationApi().channels({agent_uid:uid});}.bind(this),
          onCheckout: function(input){var self=this;return this._conversationApi().checkout(input).then(function(result){
            if(!self._conversationAlive())return false;
            if(!result||!result.order||typeof result.order.order_id!=='string'||!result.order.payment_channel)throw new Error('INVALID_ORDER_RESPONSE');
            if(!result.conversation){result.chat_opened=false;return result;}
            if(result.conversation.agent_uid!==input.agent_uid)throw new Error('INVALID_ORDER_RESPONSE');
            self._ensureChatOrientation();result.chat_opened=self._showAgentConversation(result.conversation,false,result.order);return result;
          });}.bind(this),
        onTab: function () {
          this.setTypeSelect(this.agentTradeTabIndex);
        }.bind(this)
      });
      panel.attach();
      panel.view.tabNode.setSiblingIndex(0);
      panel.view.tabNode._kgChannelLabel = '专享闪充';
      panel.view.tabNode._kgEntryKind = "agent";
      panel.tabIndex = 0;
      this.agentTradePanel = panel;
      this.agentTradeTabIndex = 0;
      this.typeList.height = Math.max(this.typeList.height, this.typeList.childrenCount * 88);
      this.initTypeList();
      // Prepare the new viewport before show(); the periodic theme refresh is too late for frame one.
      var landscapeWindows=require('./LandscapeWindows');
      if(landscapeWindows&&typeof landscapeWindows.refresh==='function')landscapeWindows.refresh(this.node);
    } catch (e) {
      panel && panel.destroy();
      console.error("闪充面板初始化失败", e && e.stack ? e.stack : e);
    }
  };
  _ctor.prototype.selectAgentTrade = function () {
    if (!this.agentTradePanel || !this.typeList.children[this.agentTradeTabIndex]) {
      return;
    }
    var e = this.typeList.children[this.showType];
    if (e) {
      var t = e.getChildByName("sel");
      t.stopAllActions();
      t.active = true;
      t.runAction(cc.spawn(cc.scaleTo(.2, 0, 1), cc.fadeTo(.2, 0)));
    }
    this.showType = this.agentTradeTabIndex;
    var i = this.typeList.children[this.agentTradeTabIndex].getChildByName("sel");
    i.stopAllActions();
    i.active = true;
    i.scaleX = 1;
    i.opacity = 255;
    for (var n = 0; n < this.infoView.childrenCount; n++) {
      this.infoView.children[n].active = false;
    }
    this.agentTradePanel.show();
  };
  _ctor.prototype.initFastBtn = function (e) {
    var t = this;
    var n = e.getChildByName("gold").getChildByName("edit").getComponent(cc.EditBox);
    n.string = "";
    n.enabled = 1 == this.fw;
    var i = e.getChildByName("per");
    var o = function (e) {
      var o = i.children[e];
      var a = Number(o.getChildByName("bg").getChildByName("des").getComponent(cc.Label).string);
      if (a < Number(r.limitMin) || a > Number(r.limitMax)) {
        o.active = false;
      } else {
        o.active = true;
        o.off("click");
        o.on("click", function () {
          n.string = a.toString();
          t.money = Number(n.string).toFixed(2);
          for (var e = 0; e < i.childrenCount; e++) {
            i.children[e].getChildByName("sel").active = false;
          }
          s.active = true;
          gAudio.playSound("sound/btn_click");
        });
        var s = o.getChildByName("sel");
        s.active = false;
      }
    };
    var r = this;
    for (var a = 0; a < i.childrenCount; a++) {
      o(a);
    }
    var layout=i.getComponent&&i.getComponent(cc.Layout);if(layout)layout.enabled=false;
    var active=i.children.filter(function(child){return child.active;});
    if(active.length){var cols=Math.min(4,active.length),w=active[0].width||130,h=active[0].height||48,gap=14,top=Math.max.apply(null,i.children.map(function(child){return child.y||0;}));active.forEach(function(child,index){child.setPosition((index%cols-(cols-1)/2)*(w+gap),top-Math.floor(index/cols)*(h+gap));});}

  };
  _ctor.prototype.openKefu = function () {
    gUI.showLayer(gConfig.layer.service);
  };
  _ctor.prototype.back = function () {
    if (typeof gPlayer !== "undefined" && gPlayer.refreshBalances) gPlayer.refreshBalances();
    this.close();
  };
  _ctor.prototype.confirm = function () {
    if (this.agentTradePanel && this.showType == this.agentTradeTabIndex) {
      gUI.showTip("订单能力待后续接入");
      return;
    }
    if (Number(this.money) < Number(this.limitMin)) {
      gUI.showTip("小于最低充值金额，请重新输入");
    } else if (Number(this.money) > Number(this.limitMax)) {
      gUI.showTip("大于最高充值金额，请重新输入");
    } else {
      var e = {
        money: this.money,
        type: this.officialPayTypes[this.officialTypeIndex] || this.officialTypeIndex + 1,
        code: this.code
      };
      if(this._kgMockMode){gUI.showTip("模拟充值预览：人民币 " + this.money + " 元。不会付款、创建订单或发放金币。");return;}
      gNetWork.send($Events.GameEvent.CHANNEL_DATA, e, true);
      gAudio.playSound("sound/btn_click");
    }
  };
  _ctor.prototype.showRecord = function () {
    gUI.showLayer(gConfig.layer.record);
    gAudio.playSound("sound/btn_click");
  };
  _ctor.prototype._closeAgentConversations = function () {
    this._conversationDead=true;this._consultSerial++;this._consultOpening=false;
    if(this.agentContactPanel){this.agentContactPanel.destroy();this.agentContactPanel=null;}
    if(this.agentConversationDetail){this.agentConversationDetail.destroy();this.agentConversationDetail=null;}
    if(this.agentConversationList){this.agentConversationList.destroy();this.agentConversationList=null;}
    if(this.agentConversationApi){this.agentConversationApi.destroy();this.agentConversationApi=null;}
    this._releaseChatOrientation();
  };
  _ctor.prototype.hide = function (callback) {
    this._closeAgentConversations();
    callback && callback();
  };
  _ctor.prototype.onDestroy = function () {
    this._closeAgentConversations();
    if (this.agentTradePanel) {
      this.agentTradePanel.destroy();
      this.agentTradePanel = null;
      this.agentTradeTabIndex = -1;
    }
  };
  cc__decorate([ccp_property(cc.Label)], _ctor.prototype, "goldCount", undefined);
  cc__decorate([ccp_property(cc.Label)], _ctor.prototype, "bankCount", undefined);
  cc__decorate([ccp_property(cc.Node)], _ctor.prototype, "typeList", undefined);
  cc__decorate([ccp_property(cc.Node)], _ctor.prototype, "infoView", undefined);
  return cc__decorate([ccp_ccclass], _ctor);
}($LayerBase.LayerBase);
exports.Recharge = exp_Recharge;