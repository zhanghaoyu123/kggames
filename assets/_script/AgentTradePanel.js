Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.AgentTradePanel = undefined;
var $AgentTradeApi = require("AgentTradeApi");

var ORDER_HINT = "订单能力待后续接入";
var trim = function (value) {
  return "string" == typeof value ? value.trim() : "";
};
var displayName = function (agent) {
  return trim(agent.card_name) || trim(agent.nickname) || agent.agent_uid;
};
var isAlive = function (owner) {
  if (!owner) {
    return true;
  }
  var node = owner.node || owner;
  if (!node || false === node.active || false === node.activeInHierarchy) {
    return false;
  }
  return "undefined" == typeof cc || "function" != typeof cc.isValid || cc.isValid(node);
};

var exp_AgentTradePanel = function () {
  function _ctor(options) {
    options = options || {};
    if (!options.api) {
      throw new Error("AgentTradePanel requires an api");
    }
    this.api = options.api;
    this.owner = options.owner || null;
    this.typeList = options.typeList || null;
    this.infoView = options.infoView || null;
    this.onTab = "function" == typeof options.onTab ? options.onTab : function () {};
    this.onMessages = typeof options.onMessages === "function" ? options.onMessages : function(){};
    this.onConsult = typeof options.onConsult === "function" ? options.onConsult : function(){};
    this.onChannels=options.onChannels;this.onCheckout=options.onCheckout;
    this.view = options.view || null;
    this.tabIndex = "number" == typeof options.tabIndex ? options.tabIndex : -1;
    this.refreshIntervalMs = options.refreshIntervalMs > 0 ? options.refreshIntervalMs : 30000;
    this.setInterval = options.setInterval || setInterval;
    this.clearInterval = options.clearInterval || clearInterval;
    this.agents = [];
    this.selectedUid = null;
    this.query = "";
    this.loading = false;
    this.error = null;
    this.hasLoaded = false;
    this.visible = false;
    this._refreshTimer = null;
    this._requestSerial = 0;
    this._bound = false;
    this._destroyed = false;
  }
  _ctor.prototype.attach = function () {
    if (this._destroyed) {
      return this.tabIndex;
    }
    if (!this.view) {
      var runtime = createRuntimeView(this.typeList, this.infoView);
      this.view = runtime.view;
      this.tabIndex = runtime.tabIndex;
    }
    if (!this._bound) {
      var self = this;
      this.view.bind({
        tab: function () {
          self.onTab();
        },
        search: function (value) {
          self.setSearch(value);
        },
        refresh: function () {
          self.refresh();
        },
        retry: function () {
          self.refresh();
        },
        messages: function () {if(self._isActive())self.onMessages();},
        consult: function (uid) {
          if(!self._isActive())return;
          for(var i=0;i<self.agents.length;i++)if(self.agents[i].agent_uid===uid){self.onConsult(uid);return;}
        },
        channels: function(uid){if(!self._isActive()||typeof self.onChannels!=='function')return Promise.reject(new Error('CHANNELS_UNAVAILABLE'));return self.onChannels(uid);},
        checkout: function(input){if(!self._isActive()||typeof self.onCheckout!=='function')return Promise.reject(new Error('CHECKOUT_UNAVAILABLE'));return self.onCheckout(input);},
        select: function (uid) {
          self.select(uid);
        }
      });
      this._bound = true;
    }
    this._render();
    return this.tabIndex;
  };
  _ctor.prototype._isActive = function () {
    return !this._destroyed && this.visible && isAlive(this.owner);
  };
  _ctor.prototype._rows = function () {
    var query = trim(this.query).toLowerCase();
    var rows = [];
    for (var i = 0; i < this.agents.length; i++) {
      var agent = this.agents[i];
      if(agent.accepting_orders!==true)continue;
      var name = displayName(agent);
      if (query) {
        var haystack = (name + " " + agent.agent_uid).toLowerCase();
        if (haystack.indexOf(query) < 0) {
          continue;
        }
      }
      var online = "online" === agent.online_status;
      var selectable = $AgentTradeApi.isSelectable(agent);
      rows.push({
        uid: agent.agent_uid,
        nickname: agent.nickname,
        cardLabel: agent.card_label||'',
        avatarUrl: agent.avatar_url||null,
        cardMetadataAvailable: agent.card_metadata_available===true,
        ratingAverageTenths: agent.rating_average_tenths==null?null:agent.rating_average_tenths,
        ratingCount: agent.rating_count||0,
        monthlyRatingCount: agent.monthly_rating_count||0,
        paymentKinds: agent.payment_kinds||[],
        displayName: name,
        online: online,
        presencePending: !!agent.presence_pending,
        acceptingOrders: agent.accepting_orders,
        acceptingText: agent.presence_pending ? "待同步" : agent.accepting_orders ? "接单中" : "暂停接单",
        canAccept: agent.can_accept,
        selectable: selectable,
        presence: online ? "online" : "offline",
        statusText: agent.presence_pending ? "状态待确认" : (online ? "在线" : "离线") + " · " + (agent.accepting_orders ? "接单中" : "暂停接单"),
        disabledReason: !selectable ? "暂停接单" : ""
      });
    }
    return rows.map(function(row, index) { return {row: row, index: index}; }).sort(function(a, b) {
      return Number(!!b.row.acceptingOrders) - Number(!!a.row.acceptingOrders) || Number(!!b.row.selectable) - Number(!!a.row.selectable) || a.index - b.index;
    }).map(function(item) { return item.row; });
  };
  _ctor.prototype.getState = function () {
    var rows = this._rows();
    return {
      visible: this.visible,
      loading: this.loading,
      error: this.error,
      hasLoaded: this.hasLoaded,
      agents: this.agents.slice(),
      rows: rows,
      totalCount: this.agents.filter(function(agent){return agent.accepting_orders===true;}).length,
      selectedUid: this.selectedUid,
      query: this.query,
      empty: this.hasLoaded && !this.loading && !this.error && 0 === rows.length,
      orderEnabled: false,
      orderHint: ORDER_HINT
    };
  };
  _ctor.prototype._render = function () {
    if (!this._destroyed && this.view) {
      this.view.render(this.getState());
    }
  };
  _ctor.prototype.show = function () {
    if (this._destroyed || !isAlive(this.owner)) {
      return false;
    }
    if (this.visible) {
      this.view && this.view.setVisible(true);
      return true;
    }
    this.view || this.attach();
    this.visible = true;
    this.view.setVisible(true);
    this.refresh();
    this._startRefreshTimer();
    return true;
  };
  _ctor.prototype._startRefreshTimer = function () {
    var self = this;
    this._stopRefreshTimer();
    this._refreshTimer = this.setInterval(function () {
      if (!self._isActive()) {
        self._stopRefreshTimer();
        return;
      }
      self.refresh();
    }, this.refreshIntervalMs);
  };
  _ctor.prototype._stopRefreshTimer = function () {
    if (this._refreshTimer) {
      this.clearInterval(this._refreshTimer);
      this._refreshTimer = null;
    }
  };
  _ctor.prototype.refresh = function () {
    var self = this;
    if (!this._isActive()) {
      return false;
    }
    var serial = ++this._requestSerial;
    this.loading = true;
    this.error = null;
    this._render();
    this.api.fetchAgents(function (result) {
      if (self._destroyed || serial !== self._requestSerial || !self._isActive()) {
        return;
      }
      self.loading = false;
      if (result && result.ok && Array.isArray(result.agents)) {
        self.agents = result.agents;
        self.error = null;
        var selected = null;
        for (var i = 0; i < self.agents.length; i++) {
          if (self.agents[i].agent_uid === self.selectedUid && $AgentTradeApi.isSelectable(self.agents[i])) {
            selected = self.selectedUid;
            break;
          }
        }
        self.selectedUid = selected;
      } else {
        self.agents = [];
        self.selectedUid = null;
        self.error = result && result.message ? result.message : $AgentTradeApi.errorMessage(result && result.code);
      }
      self.hasLoaded = true;
      self._render();
    });
    return true;
  };
  _ctor.prototype.setSearch = function (value) {
    if (this._destroyed) {
      return;
    }
    this.query = trim(value).slice(0, 80);
    this._render();
  };
  _ctor.prototype.select = function (uid) {
    if (!this._isActive()) {
      return false;
    }
    for (var i = 0; i < this.agents.length; i++) {
      var agent = this.agents[i];
      if (agent.agent_uid === String(uid) && $AgentTradeApi.isSelectable(agent)) {
        this.selectedUid = agent.agent_uid;
        this._render();
        return true;
      }
    }
    return false;
  };
  _ctor.prototype.hide = function () {
    this.visible = false;
    this._stopRefreshTimer();
    this._requestSerial++;
    this.api.cancel();
    this.agents = [];
    this.selectedUid = null;
    this.loading = false;
    this.error = null;
    this.hasLoaded = false;
    if (this.view) {
      this.view.setVisible(false);
    }
    this._render();
  };
  _ctor.prototype.destroy = function () {
    if (this._destroyed) {
      return;
    }
    this.hide();
    this._destroyed = true;
    if (this.view) {
      this.view.destroy();
      this.view = null;
    }
    this._bound = false;
  };
  return _ctor;
}();

var makeNode = function (name, parent, width, height, x, y) {
  var node = new cc.Node(name);
  node.parent = parent;
  node.setContentSize(width, height);
  node.setPosition(x || 0, y || 0);
  return node;
};
var makeRect = function (name, parent, width, height, x, y, color, radius, border) {
  var node = makeNode(name, parent, width, height, x, y);
  var graphics = node.addComponent(cc.Graphics);
  graphics.fillColor = color;
  graphics.roundRect(-width/2,-height/2,width,height,radius||0);graphics.fill();
  // A restrained top highlight gives game controls depth without bitmap stretching.
  if(name!=='AgentSearch'&&name!=='AgentAmount'&&name!=='PaymentChannels'&&name!=='PaymentCard'&&name!=='DirectorySurface'){
    graphics.fillColor=cc.color(255,255,255,18);graphics.roundRect(-width/2+1,0,width-2,Math.max(1,height/2-1),Math.min(radius||0,height/4));graphics.fill();
  }
  if(border){graphics.strokeColor=border;graphics.lineWidth=1;graphics.roundRect(-width/2+.5,-height/2+.5,width-1,height-1,radius||0);graphics.stroke();}
  return node;
};
var makeDot = function (parent, online) {
  var node = makeNode("PresenceDot", parent, 18, 18, -232, 22);
  var graphics = node.addComponent(cc.Graphics);
  graphics.fillColor = online ? cc.color(46, 204, 113) : cc.color(145, 145, 145);
  graphics.circle(0, 0, 8);
  graphics.fill();
  return node;
};
var makeLabel = function (name, parent, text, fontSize, color, x, y, width, height) {
  var node = makeNode(name, parent, width, height, x, y);
  node.active=false;
  var label = node.addComponent(cc.Label);
  label.overflow = cc.Label.Overflow.SHRINK;
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = height;
  label.enableWrapText = false;
  label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
  label.verticalAlign = cc.Label.VerticalAlign.CENTER;
  label.overflow = cc.Label.Overflow.SHRINK;
  node.color = color;
  node.setContentSize(width,height);
  node.active=true;
  return label;
};
var makeButton = function (name, parent, text, width, height, x, y, color) {
  var node = makeRect(name, parent, width, height, x, y, color, 6,cc.color(158,194,255,110));
  var button = node.addComponent(cc.Button);
  button.target = node;
  var label = makeLabel("Label", node, text, 20, cc.color(255, 255, 255), 0, 0, width - 12, height - 8);
  return {
    node: node,
    button: button,
    label: label
  };
};
var configureSearchAlignment=function(edit){
  if(!edit)return;
  function apply(){
    var width=edit.node.width,height=edit.node.height,inset=edit._kgTextInset||12;
    [edit.textLabel,edit.placeholderLabel].forEach(function(label){if(!label)return;
      label.node.anchorX=0;label.node.anchorY=.5;
      label.horizontalAlign=cc.Label.HorizontalAlign.LEFT;label.verticalAlign=cc.Label.VerticalAlign.CENTER;
      label.enableWrapText=false;label.overflow=cc.Label.Overflow.CLAMP;
      label.node.setContentSize(Math.max(1,width-inset*2),Math.max(1,height-8));label.node.setPosition(-width/2+inset,0);
    });
  }
  if(!edit._kgSearchAlignment){edit._kgSearchAlignment=true;
    ['_updateTextLabel','_updatePlaceholderLabel'].forEach(function(name){var original=edit[name];if(typeof original==='function')edit[name]=function(){var result=original.apply(this,arguments);apply();return result;};});
  }
  apply();
};
exports.configureSearchAlignment=configureSearchAlignment;
var createBasicEdit = function (name, parent, width, height, x, y) {
  var node = makeRect(name, parent, width, height, x, y, cc.color(242, 244, 248), 7);
  var edit = node.addComponent(cc.EditBox);
  var text = makeLabel("TEXT_LABEL", node, "", 24, cc.color(40, 45, 55), 0, 0, width - 24, height - 8);
  var placeholder = makeLabel("PLACEHOLDER_LABEL", node, "", 24, cc.color(135, 140, 150), 0, 0, width - 24, height - 8);
  edit.textLabel = text;
  edit.placeholderLabel = placeholder;
  configureSearchAlignment(edit);
  return {
    node: node,
    edit: edit
  };
};
var createEdit = function (name, parent, template, width, height, x, y, placeholderText, enabled) {
  var created;
  if (template && name !== "AgentSearch") {
    var node = cc.instantiate(template);
    node.name = name;
    node.parent = parent;
    node.active = true;
    node.anchorX=.5; node.anchorY=.5; node.scaleX=1; node.scaleY=1;
    var inheritedWidget=node.getComponent(cc.Widget); if(inheritedWidget)inheritedWidget.enabled=false;
    node.setContentSize(width, height);
    node.setPosition(x, y);
    node.off("text-changed");
    node.off("editing-did-ended");
    node.off("editing-return");
    created = {
      node: node,
      edit: node.getComponent(cc.EditBox)
    };
  } else {
    created = createBasicEdit(name, parent, width, height, x, y);
  }
  if (name === "AgentSearch") {
    created.edit.inputMode = cc.EditBox.InputMode.ANY;
    created.edit.inputFlag = cc.EditBox.InputFlag.DEFAULT;
  }
  created.edit.fontSize=24; created.edit.placeholderFontSize=24;
  created.edit.string = "";
  created.edit.placeholder = placeholderText;
  if (created.edit.placeholderLabel) {
    created.edit.placeholderLabel.string = placeholderText;
  }
  created.edit.maxLength = 80;
  created.edit.enabled = enabled;
  created.node.opacity = enabled ? 255 : 160;
  if(name === "AgentSearch")configureSearchAlignment(created.edit);
  return created;
};
var findOfficialEditTemplate = function (infoView) {
  if (!infoView || !infoView.children || !infoView.children[0]) {
    return null;
  }
  return cc.find("view/content/gold/edit", infoView.children[0]);
};

function AgentTradeView(nodes) {
  this.root = nodes.root;
  this.tabNode = nodes.tabNode;
  this.searchNode = nodes.searchNode;
  this.messagesNode = nodes.messagesNode;
  this.refreshNode = nodes.refreshNode;
  this.refreshButton = nodes.refreshButton;
  this.refreshLabel = nodes.refreshLabel;
  this.scrollNode = nodes.scrollNode;
  this.content = nodes.content;
  this.statusNode = nodes.statusNode;
  this.statusLabel = nodes.statusLabel;
  this.retryNode = nodes.retryNode;
  this.retryButton = nodes.retryButton;
  this.selectionLabel = nodes.selectionLabel;
  this.amountEdit = nodes.amountEdit;
  this.orderButton = nodes.orderButton;
  this.orderLabel = nodes.orderLabel;
  this._bound = false;
  this._handlers = null;
}
AgentTradeView.prototype.bind = function (handlers) {
  if (this._bound) {
    return;
  }
  this._handlers = handlers;
  this._onTab = function () {
    handlers.tab();
  };
  this._onSearch = function (editBox) {
    handlers.search(editBox.string);
  };
  this._onRefresh = function () {
    handlers.refresh();
  };
  this._onRetry = function () {
    handlers.retry();
  };
  this._onMessages=function(){handlers.messages();};
  if(this.messagesNode)this.messagesNode.on("click",this._onMessages,this);
  this.tabNode.on("click", this._onTab, this);
  this.searchNode.on("text-changed", this._onSearch, this);
  this.refreshNode.on("click", this._onRefresh, this);
  this.retryNode.on("click", this._onRetry, this);
  this._bound = true;
};
AgentTradeView.prototype.setVisible = function (visible) {
  if (cc.isValid(this.root)) {
    this.root.active = visible;
    // LandscapeWindows owns position and sizing; do not run the portrait Widget path.
  }
};
AgentTradeView.prototype._clearRows = function () {
  var children = this.content.children.slice();
  this.content.removeAllChildren();
  for (var i = 0; i < children.length; i++) {
    children[i].destroy();
  }
};
var cardGeometry = function(wide,index,availableWidth,availableHeight) {
 var columns=wide?2:1,viewport=Math.min(700,Math.max(162,availableHeight||404)),rows=wide?3:Math.max(1,Math.min(3,Math.floor((viewport-4)/158))),height=Math.min(220,(viewport-16-(rows-1)*12)/rows),width=wide?((availableWidth||720)-68)/2:Math.max(280,(availableWidth||560)-40),offset=(width+14)/2;
 return {width:width,height:height,viewportHeight:viewport,rows:rows,pitch:height+12,scale:Math.min(1.3,wide?Math.max(1,height/186):Math.max(1,height/146)),x:wide?(index%2?offset:-offset):0,y:-8-height/2-Math.floor(index/columns)*(height+12)};
};
AgentTradeView.prototype._createRow = function (row, selectedUid, index) {
  var wide=this.root.width>600,g=cardGeometry(wide,index,this.root.width,this.scrollNode.height),self=this;
  var node=makeRect('Agent_'+row.uid,this.content,g.width,g.height,g.x,g.y,cc.color(15,37,67),12,cc.color(185,154,91,130));
  var white=cc.color(245,240,255),muted=cc.color(176,179,222),gold=cc.color(244,210,136),left=-g.width/2,ui=g.scale,avatarSize=58*ui,upper=g.height/2;
  var avatar=makeRect('Avatar',node,avatarSize,avatarSize,left+12+avatarSize/2,upper-10-avatarSize/2,cc.color(18,44,75),8);
  var avatarButton=avatar.addComponent(cc.Button);avatarButton.target=avatar;avatar.on('click',function(){self._handlers.consult(row.uid);});
  function showAvatar(asset,remote){if(!asset||!cc.isValid(avatar)||(!remote&&avatar._kgUploadedAvatar))return;var image=avatar.getChildByName&&avatar.getChildByName('AvatarImage');if(!image)image=makeNode('AvatarImage',avatar,avatarSize-4,avatarSize-4,0,0);var sprite=image.getComponent(cc.Sprite)||image.addComponent(cc.Sprite);sprite.sizeMode=cc.Sprite.SizeMode.CUSTOM;sprite.spriteFrame=remote?new cc.SpriteFrame(asset):asset;if(remote)avatar._kgUploadedAvatar=true;}
  if(typeof gRes!=='undefined'&&gRes.loadRes)gRes.loadRes('texture/head/0',cc.SpriteFrame,function(error,asset){if(!error)showAvatar(asset,false);});
  else if(cc.resources&&cc.resources.load)cc.resources.load('texture/head/0',cc.SpriteFrame,function(error,asset){if(!error)showAvatar(asset,false);});
  if(row.avatarUrl&&cc.loader&&cc.loader.load)cc.loader.load({url:row.avatarUrl,type:'jpg'},function(error,texture){if(!error)showAvatar(texture,true);});
  var caption=row.cardLabel||row.nickname||(row.displayName!==String(row.uid)?row.displayName:'闪充代理');
  var nameWidth=Math.max(70,g.width-avatarSize-24-80*ui-26),nameLeft=left+avatarSize+24;var captionChars=Array.from(caption),captionLimit=Math.max(6,Math.floor(nameWidth/(25*ui)));if(captionChars.length>captionLimit)caption=captionChars.slice(0,captionLimit-1).join('')+'…';var name=makeLabel('Nickname',node,caption,26*ui,white,nameLeft+nameWidth/2,upper-24*ui,nameWidth,36*ui);name.horizontalAlign=cc.Label.HorizontalAlign.LEFT;name.overflow=cc.Label.Overflow.CLAMP;name.enableWrapText=false;
  var filled=row.ratingCount>0&&row.ratingAverageTenths!=null?Math.round(row.ratingAverageTenths/10):0;
  for(var i=0;i<5;i++)makeLabel('RatingStar_'+i,node,i<filled?'★':'☆',22*ui,i<filled?gold:muted,nameLeft+10+i*20*ui,upper-58*ui,20*ui,26*ui);
  makeLabel('RatingValue',node,row.ratingCount>0&&row.ratingAverageTenths!=null?(row.ratingAverageTenths/10).toFixed(1):'暂无评分',18*ui,row.ratingCount>0?gold:muted,nameLeft+135*ui,upper-58*ui,76*ui,26*ui);
  makeLabel('Presence',node,row.acceptingText||'',17*ui,row.acceptingOrders?cc.color(112,227,159):muted,nameLeft+235*ui,upper-58*ui,74*ui,20*ui);
  var monthly=makeLabel('MonthlyRating',node,row.cardMetadataAvailable?'月评价\n'+row.monthlyRatingCount:'评价待同步',Math.max(20,21*ui),gold,g.width/2-47*ui,upper-31*ui,80*ui,Math.max(34,46*ui));monthly.enableWrapText=true;monthly.fontSize=Math.max(20,21*ui);monthly.lineHeight=Math.max(24,25*ui);
  var rechargeWidth=140*ui,rechargeX=g.width/2-12-rechargeWidth/2,railLeft=left+12,railWidth=g.width-rechargeWidth-44,detailsX=railLeft+railWidth-28,railRight=detailsX-18,railY=-g.height/2+8+28*ui;
  makeRect('ChannelRail',node,railWidth,52*ui,railLeft+railWidth/2,railY,cc.color(10,31,57),6,cc.color(151,133,91));
  var kinds=(row.paymentKinds||[]).slice(0,5);
  if(kinds.length){for(var k=0;k<kinds.length;k++){var icon=channelKindIcon(node,kinds[k],railLeft+22+k*Math.min(42*ui,(railWidth-88)/Math.max(1,kinds.length-1)),railY);icon.setContentSize&&icon.setContentSize(24,24);icon.scale=1.0*ui;var iconButton=icon.addComponent(cc.Button);iconButton.target=icon;icon.on('click',function(){self._showDetails(row);});}}
  else makeLabel('Channel',node,row.cardMetadataAvailable?'暂未配置渠道':'渠道待同步',14*ui,muted,(railLeft+railRight)/2,railY,Math.max(30,railRight-railLeft-4),28*ui);
  var details=makeButton('Details',node,'＋',46,48*ui,detailsX,railY,cc.color(29,65,105));details.label.fontSize=27;if(wide){try{require('LandscapeWindows').paint(details.node,'secondary');}catch(ignore){}}
  this._channelAnchors=this._channelAnchors||{};this._channelAnchors[row.uid]=details.node;details.node.on('click',function(){self._showDetails(row);});
  var action=makeButton('Recharge',node,'充值',rechargeWidth,56*ui,rechargeX,railY,row.selectable?cc.color(235,174,42):cc.color(71,67,128));
  if(row.selectable&&wide){try{var chromeModule='LandscapeWindows';require(chromeModule).paint(action.node,'primary');}catch(ignore){}}
  action.button.interactable=row.selectable;action.label.fontSize=27*ui;action.label.node.color=row.selectable?cc.color(101,56,8):muted;
  if(row.selectable)action.node.on('click',function(){self._startRecharge(row);});
  node.on('touchend',function(event){var target=event.target;while(target&&target!==node){if(target.getComponent&&target.getComponent(cc.Button))return;target=target.parent;}self._handlers.consult(row.uid);});
};
AgentTradeView.prototype._paymentModal=function(title,height,maxWidth){
 if(this.detailsNode&&cc.isValid(this.detailsNode))this.detailsNode.destroy();
 var self=this,w=Math.min(maxWidth||520,this.root.width-28),h=Math.min(height,this.root.height-30),shade=makeRect('PaymentChannels',this.root,this.root.width,this.root.height,0,-this.root.height/2,cc.color(7,15,35,200),0);shade.zIndex=50;shade.addComponent(cc.BlockInputEvents);this.detailsNode=shade;
 var card=makeRect('PaymentCard',shade,w,h,0,0,cc.color(31,52,112),12,cc.color(109,145,212));
 makeLabel('Title',card,title,22,cc.color(247,231,187),-12,h/2-30,w-80,34);
 var close=makeButton('Close',card,'×',52,48,w/2-36,h/2-29,cc.color(56,91,159));close.label.fontSize=24;
 close.node.on('click',function(){if(shade._submitting)return;shade.destroy();if(self.detailsNode===shade)self.detailsNode=null;});
 return {shade:shade,card:card,width:w,height:h};
};
function dropdownGeometry(width,height,anchorX,anchorY,count){
 var w=Math.min(460,width-52),h=Math.min(Math.max(152,92+Math.max(1,count)*76),430,height-52);
 var x=Math.max(-width/2+w/2+26,Math.min(width/2-w/2-26,anchorX-w/2+22));
 var y=anchorY-16-h/2;if(y-h/2<-height+26)y=anchorY+16+h/2;
 y=Math.max(-height+h/2+26,Math.min(-h/2-26,y));return {width:w,height:h,x:x,y:y};
}
exports.dropdownGeometry=dropdownGeometry;
function channelKindIcon(parent,kind,x,y){
 var colors={alipay:cc.color(0,160,234),wechat:cc.color(25,185,88),usdt:cc.color(32,164,136),bank:cc.color(43,111,197),other:cc.color(137,104,190)},n=makeRect('ChannelIcon_'+kind,parent,32,32,x,y,colors[kind]||colors.other,7),g;
 if(kind==='wechat'){g=n.getComponent(cc.Graphics);g.fillColor=cc.color(255,255,255);g.circle(-4,3,9);g.fill();g.fillColor=cc.color(224,255,234);g.circle(6,-4,7);g.fill();g.fillColor=colors.wechat;[-7,-1,3,8].forEach(function(px,i){g.circle(px,i<2?5:-3,1);g.fill();});}
 else if(kind==='bank'){g=n.getComponent(cc.Graphics);g.fillColor=cc.color(255,255,255);g.roundRect(-12,-8,24,16,3);g.fill();g.fillColor=colors.bank;g.roundRect(-12,1,24,4,0);g.fill();g.roundRect(-8,-5,7,2,0);g.fill();}
 else makeLabel('KindSymbol',n,kind==='alipay'?'支':kind==='usdt'?'T':'收',22,cc.color(255,255,255),0,0,30,30);
 return n;
}
AgentTradeView.prototype._channelDropdown=function(row,count){
 var anchor=this._channelAnchors&&this._channelAnchors[row.uid],point={x:this.root.width/2-160,y:-220};
 if(anchor&&cc.isValid(anchor)&&anchor.convertToWorldSpaceAR&&this.root.convertToNodeSpaceAR)point=this.root.convertToNodeSpaceAR(anchor.convertToWorldSpaceAR(cc.v2(0,0)));
 var g=dropdownGeometry(this.root.width,this.root.height,point.x,point.y,count),m=this._paymentModal('收款方式 · 金额范围',g.height,g.width);
 var shadeGraphic=m.shade.getComponent(cc.Graphics);if(shadeGraphic)shadeGraphic.clear();m.card.setPosition(g.x,g.y+this.root.height/2);
 return m;
};
AgentTradeView.prototype._showDetails=function(row){
 var self=this,m=this._channelDropdown(row,1),hint=makeLabel('Loading',m.card,'正在读取收款渠道…',16,cc.color(220,228,245),0,-22,m.width-34,34);
 Promise.resolve().then(function(){return self._handlers.channels(row.uid);}).then(function(data){
  if(!cc.isValid(m.shade)||self.detailsNode!==m.shade)return;
  if(!data||!Array.isArray(data.items))throw new Error('INVALID_CHANNELS');
  m=self._channelDropdown(row,data.items.length);hint=makeLabel('Empty',m.card,data.items.length?'':'代理尚未启用收款渠道',16,cc.color(220,228,245),0,-22,m.width-34,34);
  var scroll=new cc.Node('ChannelsScroll');scroll.parent=m.card;scroll.setContentSize(m.width-24,m.height-66);scroll.setPosition(0,-25);scroll.addComponent(cc.Mask);
  var content=new cc.Node('content');content.parent=scroll;content.anchorY=1;content.setContentSize(m.width-24,Math.max(m.height-66,data.items.length*76));content.setPosition(0,(m.height-66)/2);
  var sv=scroll.addComponent(cc.ScrollView);sv.content=content;sv.horizontal=false;sv.vertical=true;
  data.items.forEach(function(channel,index){
   if(!channel||typeof channel.channel_id!=='string'||typeof channel.name!=='string'||typeof channel.min_amount!=='string'||typeof channel.max_amount!=='string')return;
   var b=makeButton('Channel_'+channel.channel_id,content,'',m.width-30,68,0,-37-index*76,cc.color(44,72,139));
   channelKindIcon(b.node,channel.kind,-(m.width-30)/2+25,0);
   var label=makeLabel('ChannelText',b.node,channel.name+'  '+channel.min_amount+'–'+channel.max_amount+'元',22,cc.color(244,248,255),20,0,m.width-106,40);label.horizontalAlign=cc.Label.HorizontalAlign.LEFT;
   b.node.on('click',function(){self._channelSelections=self._channelSelections||{};self._channelSelections[row.uid]=channel;m.shade.destroy();self.detailsNode=null;if(self._lastState)self.render(self._lastState);});
  });
 }).catch(function(error){if(cc.isValid(m.shade)){var code=error&&(error.code||error.errorCode||error.message),safe=String(code||'UNKNOWN').replace(/[^A-Za-z0-9_ .:-]/g,'').slice(0,64);console.warn('KG_CHANNEL_FAILURE '+safe);hint.string='收款渠道暂不可用，请重试';}});
};
function amountCents(value){if(typeof value!=='string'||!/^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/.test(value))return null;var parts=value.split('.'),cents=Number(parts[0])*100+Number(((parts[1]||'')+'00').slice(0,2));return Number.isSafeInteger(cents)?cents:null;}
function fixedAmounts(channel){var min=amountCents(channel.min_amount),max=amountCents(channel.max_amount),seen={};return (Array.isArray(channel.fixed_amounts)?channel.fixed_amounts:[]).slice(0,20).filter(function(value){var cents=amountCents(value);if(typeof value!=='string'||!/^\d+\.\d{2}$/.test(value)||cents===null||cents<=0||min===null||max===null||cents<min||cents>max||seen[value])return false;seen[value]=true;return true;});}
exports.fixedAmounts=fixedAmounts;exports.amountCents=amountCents;
AgentTradeView.prototype._startRecharge=function(row){
 var selected=this._channelSelections&&this._channelSelections[row.uid];if(!selected){this._showDetails(row);return;}
 var self=this,choices=fixedAmounts(selected),choiceColumns=Math.min(620,this.root.width-28)-44>=400?3:2,desiredHeight=choices.length?Math.min(520,350+Math.ceil(choices.length/choiceColumns)*52):350,m=this._paymentModal('确认充值 · '+selected.name,desiredHeight,620),intent=null;
 var hint=makeLabel('Result',m.card,'选择或输入金额后，点击确认下单',18,cc.color(244,218,161),0,m.height/2-82,m.width-44,42);hint.overflow=cc.Label.Overflow.CLAMP;hint.enableWrapText=true;
 var bodyHeight=Math.max(80,m.height-218),body=makeNode('AmountScroll',m.card,m.width-36,bodyHeight,0,-1),viewport=makeNode('view',body,m.width-36,bodyHeight,0,0);viewport.addComponent(cc.Mask);
 var content=makeNode('content',viewport,m.width-44,bodyHeight,0,bodyHeight/2);content.anchorY=1;var scroll=body.addComponent(cc.ScrollView);scroll.content=content;scroll.horizontal=false;scroll.vertical=true;
 makeLabel('Range',content,'金额范围 '+selected.min_amount+'–'+selected.max_amount+' 元',17,cc.color(200,213,231),0,-14,content.width-12,28);
 makeRect('AmountSurface',content,content.width,60,0,-62,cc.color(249,246,237),9,cc.color(218,183,107));
 var input=createBasicEdit('RechargeAmount',content,content.width-72,52,-28,-62);input.edit.placeholder='请输入金额';input.edit.maxLength=13;input.edit.inputMode=cc.EditBox.InputMode.DECIMAL;input.edit.fontSize=24;input.edit.placeholderFontSize=21;input.edit.fontColor=cc.color(20,42,66);input.edit.placeholderFontColor=cc.color(91,109,129);
 makeLabel('CurrencyUnit',content,'元',24,cc.color(83,60,25),content.width/2-25,-62,36,48);
 var y=114,bottom=104,columns=content.width>=400?3:2,gap=10,buttonWidth=(content.width-(columns-1)*gap)/columns,choiceButtons=[];
 if(choices.length){makeLabel('FixedAmountsTitle',content,'快捷金额',17,cc.color(228,207,160),0,-y,content.width,26);y+=39;choices.forEach(function(value,index){var col=index%columns,line=Math.floor(index/columns),button=makeButton('FixedAmount_'+value,content,'¥'+value,buttonWidth,42,-content.width/2+buttonWidth/2+col*(buttonWidth+gap),-y-line*52,cc.color(27,63,103));button.node.on('click',function(){if(m.shade._submitting||intent)return;input.edit.string=value;hint.string='已选择 ¥'+value+'，请确认下单';});choiceButtons.push(button);});bottom=y+(Math.ceil(choices.length/columns)-1)*52+21;}
 content.height=Math.max(bodyHeight,bottom+12);
 var submit=makeButton('CreateOrder',m.card,'确认下单',m.width-54,50,0,-m.height/2+38,cc.color(230,177,64));submit.label.node.color=cc.color(68,43,12);submit.label.fontSize=24;
 submit.node.on('click',function(){
  if(m.shade._submitting)return;var amount=String(input.edit.string||'').trim(),cents=amountCents(amount),min=amountCents(selected.min_amount),max=amountCents(selected.max_amount);
  if(cents===null||cents<=0||min===null||max===null||cents<min||cents>max){hint.string='请输入渠道限额内的有效金额';return;}
  if(choices.length&&!choices.some(function(value){return amountCents(value)===cents;})){hint.string='请选择渠道提供的固定金额';return;}
  if(intent&&intent.amount!==amount){hint.string='上次提交状态待确认，请先用原金额重试';return;}
  if(!intent)intent={agent_uid:row.uid,channel_id:selected.channel_id,channel_version:selected.version,amount:amount,request_id:'recharge_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2)};
  m.shade._submitting=true;submit.button.interactable=false;submit.label.string='正在创建…';hint.string='正在生成订单，请稍候…';input.edit.enabled=false;choiceButtons.forEach(function(button){button.button.interactable=false;});
  Promise.resolve().then(function(){return self._handlers.checkout(intent);}).then(function(result){if(!result)throw new Error('CHECKOUT_INCOMPLETE');if(result.chat_opened===false){if(cc.isValid(m.shade)){m.shade._submitting=false;submit.button.interactable=true;submit.label.string='联系代理';hint.string='订单已生成：'+result.order.order_no+'，聊天暂不可用，请重试联系';}return;}if(cc.isValid(m.shade))m.shade.destroy();if(self.detailsNode===m.shade)self.detailsNode=null;}).catch(function(error){if(!cc.isValid(m.shade))return;m.shade._submitting=false;submit.button.interactable=true;submit.label.string='重试原请求';var code=error&&(error.errorCode||error.code||error.message),safe=String(code||'UNKNOWN').replace(/[^A-Za-z0-9_ .:-]/g,'').slice(0,64);console.warn('KG_CHECKOUT_FAILURE '+safe);hint.string=error&&error.definitive?error.message:'结果待确认，请重试原请求或刷新核对；不要重复付款';});
 });
};
exports.cardGeometry=cardGeometry;
var headerGeometry=function(width){var buttonWidth=Math.min(96,Math.max(64,(width-150)/2)),titleWidth=Math.min(200,Math.max(40,width-48-2*buttonWidth));return {buttonWidth:buttonWidth,titleWidth:titleWidth,titleX:-width/2+12+titleWidth/2,messagesX:width/2-24-buttonWidth*1.5,refreshX:width/2-12-buttonWidth/2};};
exports.headerGeometry=headerGeometry;
AgentTradeView.prototype.reflow = function(width,height) {
  var signature=width+':'+height;if(this._sizeSignature===signature)return;this._sizeSignature=signature;
  this.root.setContentSize(width,height);
  var wide=width>600,scrollTop=wide?76:126,footer=wide?42:82,scrollHeight=Math.min(700,Math.max(100,height-scrollTop-footer)),backgroundHeight=Math.min(height,scrollHeight+scrollTop+footer);
  var backdrop=this.root.getChildByName('DirectorySurface');if(backdrop)backdrop.active=false;
  var header=headerGeometry(width),title=this.root.getChildByName('Title');title.setPosition(header.titleX,-28);title.width=header.titleWidth;title.active=!wide;
  this.refreshNode.setPosition(header.refreshX,-28);if(this.messagesNode)this.messagesNode.setPosition(header.messagesX,-28);
  [this.messagesNode,this.refreshNode].forEach(function(btn){
    if(!btn||(cc.isValid&&!cc.isValid(btn)))return;
    var bw=wide?128:header.buttonWidth,bh=wide?64:48;if(btn.setContentSize)btn.setContentSize(bw,bh);
    var bg=btn.getComponent&&btn.getComponent(cc.Graphics);if(bg){bg.clear();bg.fillColor=cc.color(24,52,92,255);bg.roundRect(-bw/2,-bh/2,bw,bh,10);bg.fill();bg.strokeColor=cc.color(230,186,96,255);bg.lineWidth=1.8;bg.roundRect(-bw/2,-bh/2,bw,bh,10);bg.stroke();}
    var lblNode=btn.getChildByName&&btn.getChildByName('Label');if(lblNode){lblNode.color=cc.color(255,228,154);var l=lblNode.getComponent&&lblNode.getComponent(cc.Label);if(l){l.fontSize=wide?26:22;lblNode.setContentSize(bw-16,bh-8);}}
    if(wide){try{require('LandscapeWindows').paint(btn,'secondary');}catch(ignore){}}
  });
  var sw=wide?Math.max(260,(width-336)*.8):width-40,sh=wide?56:50;
  this.searchNode.setPosition(wide?width/2-20-sw/2:0,wide?-34:-86);this.searchNode.setContentSize(sw,sh);
  if(wide){this.messagesNode.setPosition(-width/2+80,-34);this.refreshNode.setPosition(-width/2+224,-34);}
  var graphic=this.searchNode.getComponent(cc.Graphics);if(graphic){graphic.clear();graphic.fillColor=wide?cc.color(10,31,57):cc.color(242,244,248);graphic.roundRect(-sw/2,-sh/2,sw,sh,12);graphic.fill();if(wide){graphic.strokeColor=cc.color(174,146,88);graphic.lineWidth=1.5;graphic.roundRect(-sw/2,-sh/2,sw,sh,12);graphic.stroke();}}
  var edit=this.searchNode.getComponent(cc.EditBox);edit.fontSize=26;edit.placeholderFontSize=24;edit.fontColor=wide?cc.color(245,233,204):cc.color(40,45,55);edit.placeholderFontColor=wide?cc.color(178,190,208):cc.color(135,140,150);edit._kgTextInset=wide?48:18;
  ['TEXT_LABEL','PLACEHOLDER_LABEL'].forEach(function(name){var text=this.searchNode.getChildByName(name);if(text){var label=text.getComponent(cc.Label);label.fontSize=name==='TEXT_LABEL'?26:24;text.color=name==='TEXT_LABEL'?edit.fontColor:edit.placeholderFontColor;}},this);
  configureSearchAlignment(edit);
  if(wide){var icon=this.searchNode.getChildByName('SearchIcon');if(!icon){icon=makeNode('SearchIcon',this.searchNode,28,28,0,0);icon.addComponent(cc.Graphics);}icon.setPosition(-sw/2+25,0);var ink=icon.getComponent(cc.Graphics);ink.clear();ink.strokeColor=cc.color(195,171,116);ink.lineWidth=2.4;ink.circle(-3,3,8);ink.stroke();ink.moveTo(3,-3);ink.lineTo(11,-11);ink.stroke();}
  var scrollWidth=width-32;
  this.scrollNode.setContentSize(scrollWidth,scrollHeight);this.scrollNode.setPosition(0,-scrollTop-scrollHeight/2);
  var viewport=this.scrollNode.getChildByName('view');viewport.setContentSize(scrollWidth,scrollHeight);
  this.content.width=scrollWidth;this.content.setPosition(0,scrollHeight/2);
  this.statusNode.setPosition(0,-scrollTop-scrollHeight/2);this.selectionLabel.node.setPosition(wide?-width/2+108:0,wide?-height+36:-Math.min(height-42,126+scrollHeight+38));this.selectionLabel.node.width=wide?192:width-40;
  if(wide){this._ensurePager();this._pagePrevious.node.setPosition(-110,-height+36);this._pageNext.node.setPosition(110,-height+36);this._pageLabel.node.setPosition(0,-height+36);}
  if(this._lastState)this.render(this._lastState);
};
AgentTradeView.prototype._ensurePager=function(){
 if(this._pagePrevious)return;var self=this;
 this._pagePrevious=makeButton('PreviousPage',this.root,'上一页',90,40,-110,-this.root.height+36,cc.color(29,65,105));
 this._pageNext=makeButton('NextPage',this.root,'下一页',90,40,110,-this.root.height+36,cc.color(29,65,105));
 this._pageLabel=makeLabel('PageNumber',this.root,'1 / 1',20,cc.color(245,238,218),0,-this.root.height+36,100,32);
 this._pagePrevious.node.on('click',function(){if(self._pageIndex>0){self._pageIndex--;self.render(self._lastState);}});
 this._pageNext.node.on('click',function(){if(self._pageIndex+1<self._pageCount){self._pageIndex++;self.render(self._lastState);}});
};
AgentTradeView.prototype._createSkeletonRow = function (index) {
  var wide=this.root.width>600,g=cardGeometry(wide,index,this.root.width,this.scrollNode.height);
  var node=makeRect('AgentSkeleton_'+index,this.content,g.width,g.height,g.x,g.y,cc.color(17,42,72,225),8,cc.color(130,112,72,110));
  var left=-g.width/2,ui=g.scale,avatarSize=50*ui,upper=g.height/2;
  makeRect('SkelAvatar',node,avatarSize,avatarSize,left+12+avatarSize/2,upper-10-avatarSize/2,cc.color(28,58,92,220),8);
  var nameLeft=left+avatarSize+24,nameW=Math.max(80,g.width-avatarSize-120*ui);
  makeRect('SkelName',node,nameW,20*ui,nameLeft+nameW/2,upper-25*ui,cc.color(32,66,104,220),5);
  makeRect('SkelStars',node,Math.min(140*ui,nameW),14*ui,nameLeft+Math.min(140*ui,nameW)/2,upper-64*ui,cc.color(26,56,90,200),4);
  var rechargeWidth=140*ui,rechargeX=g.width/2-12-rechargeWidth/2,railLeft=left+12,railWidth=g.width-rechargeWidth-44,railY=-g.height/2+8+28*ui;
  makeRect('SkelRail',node,railWidth,34*ui,railLeft+railWidth/2,railY,cc.color(12,34,62,220),6,cc.color(92,86,68,90));
  makeRect('SkelAction',node,rechargeWidth,40*ui,rechargeX,railY,cc.color(58,76,108,210),8);
};
AgentTradeView.prototype._rowsSignature = function (rows, wide, selectedUid) {
  var parts = [wide ? 'W' : 'P', Math.round(this.root.width), Math.round(this.scrollNode.height), selectedUid || ''];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    parts.push([
      r.uid, r.cardLabel || r.nickname || r.displayName || '',
      r.ratingCount || 0, r.ratingAverageTenths == null ? '' : r.ratingAverageTenths,
      r.monthlyRatingCount || 0, r.acceptingOrders ? 1 : 0, r.acceptingText || '',
      r.selectable ? 1 : 0, r.avatarUrl || '', (r.paymentKinds || []).join('.')
    ].join('|'));
  }
  return parts.join(';');
};
AgentTradeView.prototype.render = function (state) {
  this._lastState=state;
  if (!cc.isValid(this.root)) {
    return;
  }
  this.refreshButton.interactable = !state.loading;
  this.refreshLabel.string = state.loading ? "刷新中" : "刷新";
  var allRows=state.rows||[],paged=this.root.width>600;
  if(this._lastQuery!==state.query){this._pageIndex=0;this._lastQuery=state.query;}
  this._pageCount=paged?Math.max(1,Math.ceil(allRows.length/6)):1;
  this._pageIndex=Math.min(Math.max(0,this._pageIndex||0),this._pageCount-1);
  var rows=paged?allRows.slice(this._pageIndex*6,this._pageIndex*6+6):allRows;
  var hasRows = rows.length > 0;
  var initialLoading = !!state.loading && !hasRows && !state.error;
  var showRows = hasRows && (!state.error || state.hasLoaded);
  var showScroll = showRows || initialLoading;
  var wide = this.root.width > 600;
  if (this._pagePrevious) {
    this._pagePrevious.node.active = false;
    this._pageNext.node.active = false;
    this._pageLabel.node.active = false;
  }
  var scrollView = this.scrollNode.getComponent(cc.ScrollView);
  this.scrollNode.active = showScroll;
  if (showRows) {
    var sig = this._rowsSignature(rows, wide, state.selectedUid);
    if (this._renderedMode !== 'rows' || this._renderedSig !== sig) {
      var prevOffset = scrollView && scrollView.getScrollOffset ? scrollView.getScrollOffset() : null;
      this._clearRows();
      for (var i = 0; i < rows.length; i++) this._createRow(rows[i], state.selectedUid, i);
      this._renderedMode = 'rows';
      this._renderedSig = sig;
      var cols = wide ? 2 : 1;
      var gridRows = Math.ceil(rows.length / cols);
      var pitch = cardGeometry(wide, 0, this.root.width, this.scrollNode.height).pitch;
      this.content.height = Math.max(this.scrollNode.height, gridRows * pitch + 4);
      if (prevOffset && scrollView && scrollView.scrollToOffset) {
        var maxY = Math.max(0, this.content.height - this.scrollNode.height);
        scrollView.scrollToOffset(cc.v2(0, Math.min(Math.max(0, prevOffset.y), maxY)), 0);
      }
    }
  } else if (initialLoading) {
    var skelCount = wide ? 6 : 3;
    var skelSig = 'skel:' + (wide ? 'W' : 'P') + ':' + Math.round(this.root.width) + ':' + Math.round(this.scrollNode.height);
    if (this._renderedMode !== 'skeleton' || this._renderedSig !== skelSig) {
      this._clearRows();
      for (var s = 0; s < skelCount; s++) this._createSkeletonRow(s);
      this._renderedMode = 'skeleton';
      this._renderedSig = skelSig;
      var sCols = wide ? 2 : 1;
      var sPitch = cardGeometry(wide, 0, this.root.width, this.scrollNode.height).pitch;
      this.content.height = Math.max(this.scrollNode.height, Math.ceil(skelCount / sCols) * sPitch + 4);
    }
  } else {
    if (this._renderedMode !== 'empty') {
      this._clearRows();
      this._renderedMode = 'empty';
      this._renderedSig = '';
    }
    this.content.height = this.scrollNode.height;
  }
  if (scrollView) {
    scrollView.vertical = true;
  }
  if(wide&&this._pagePrevious&&showRows){var paging=this._pageCount>1;this._pagePrevious.node.active=paging;this._pageNext.node.active=paging;this._pageLabel.node.active=paging;this._pagePrevious.button.interactable=this._pageIndex>0;this._pageNext.button.interactable=this._pageIndex+1<this._pageCount;this._pageLabel.string=(this._pageIndex+1)+' / '+this._pageCount;}
  var showStatus = !showScroll && (!!state.error || !!state.empty);
  this.statusNode.active = showStatus;
  this.statusLabel.string = state.error || (state.totalCount > 0 && state.query ? "未找到匹配的代理" : "暂无闪充代理");
  this.retryNode.active = !state.loading && !!state.error && !hasRows;
  this.retryButton.interactable = !state.loading && !!state.error && !hasRows;
  var canScrollMore = this.content.height > this.scrollNode.height + 1;
  this.selectionLabel.string = state.totalCount > 0 ? "共" + state.totalCount + "位接单代理 · " + (canScrollMore ? "上下滑动查看更多" : "点卡片咨询") : initialLoading ? "正在同步代理列表..." : "";
  this.amountEdit.enabled = false;
  this.orderButton.interactable = false;
  this.orderLabel.string = ORDER_HINT;
};
AgentTradeView.prototype.destroy = function () {
  if (this._bound) {
    if(this.messagesNode)this.messagesNode.off("click",this._onMessages,this);
    this.tabNode.off("click", this._onTab, this);
    this.searchNode.off("text-changed", this._onSearch, this);
    this.refreshNode.off("click", this._onRefresh, this);
    this.retryNode.off("click", this._onRetry, this);
    this._bound = false;
  }
  this._handlers = null;
  if (cc.isValid(this.root)) {
    this.root.removeFromParent();
    this.root.destroy();
  }
  if (cc.isValid(this.tabNode)) {
    this.tabNode.removeFromParent();
    this.tabNode.destroy();
  }
};

var createRuntimeView = function (typeList, infoView) {
  if (!typeList || !infoView) {
    throw new Error("AgentTradePanel requires typeList and infoView");
  }
  var tab = null; var root = null;
  try {
  var wide = !!(cc.Canvas && cc.Canvas.instance && cc.Canvas.instance.designResolution.width > cc.Canvas.instance.designResolution.height);
  var tabIndex = typeList.childrenCount;
  var tab = makeNode("AgentTradeTab", typeList, 100, 84, 0, 0);
  tab.anchorX = .5;
  tab.anchorY = 1;
  makeRect("bg", tab, 94, 76, 0, -42, cc.color(66, 72, 88), 8);
  var selected = makeRect("sel", tab, 94, 76, 0, -42, cc.color(38, 139, 92), 8);
  selected.active = false;
  makeLabel("Label", tab, "专享闪充", 25, cc.color(255, 255, 255), 0, -42, 90, 40);
  var tabButton = tab.addComponent(cc.Button);
  tabButton.target = tab;

  var root = makeNode("AgentTrade", infoView, wide ? 720 : (infoView.width || 576), wide ? 350 : (infoView.height || 961), 0, 0);
  root.anchorX = .5;
  root.anchorY = 1;
  var widget = root.addComponent(cc.Widget);
  widget.isAlignLeft = true;
  widget.isAlignRight = true;
  widget.isAlignTop = true;
  widget.isAlignBottom = true;
  widget.left = 0;
  widget.right = 0;
  widget.top = 0;
  widget.bottom = 0;
  root.active = false;
  makeRect('DirectorySurface',root,root.width,root.height,0,-root.height/2,cc.color(30,51,117),12,cc.color(91,126,198)).active=false;

  var header=headerGeometry(root.width);
  makeLabel("Title", root, "专享闪充", 28, cc.color(245, 238, 218), header.titleX, wide ? -22 : -32, header.titleWidth, 40);
  var messages = makeButton("Messages", root, "消息", header.buttonWidth, 44, header.messagesX, wide ? -22 : -32, cc.color(71,112,192));
  var refresh = makeButton("Refresh", root, "刷新", header.buttonWidth, 44, header.refreshX, wide ? -22 : -32, cc.color(71,112,192));
  var editTemplate = findOfficialEditTemplate(infoView);
  var search = createEdit("AgentSearch", root, editTemplate, wide ? 650 : 520, wide ? 46 : 58, 0, wide ? -66 : -94, "搜索代理UID/昵称", true);

  var scrollNode = makeNode("AgentScroll", root, wide ? 680 : 540, wide ? 210 : 540, 0, wide ? -197 : -420);
  var scroll = scrollNode.addComponent(cc.ScrollView);
  scroll.horizontal = false;
  scroll.vertical = true;
  var viewport = makeNode("view", scrollNode, wide ? 680 : 540, wide ? 210 : 540, 0, 0);
  var mask = viewport.addComponent(cc.Mask);
  // RECT is the default; its setter draws before an inactive native Mask has preloaded.
  var content = makeNode("content", viewport, wide ? 680 : 540, wide ? 210 : 540, 0, wide ? 105 : 270);
  content.anchorX = .5;
  content.anchorY = 1;
  var layout = content.addComponent(cc.Layout);
  layout.enabled = false; // Cards use explicit two-column / one-column geometry.
  layout.resizeMode = cc.Layout.ResizeMode.CONTAINER;
  layout.paddingTop = 6;
  layout.paddingBottom = 6;
  layout.spacingY = 10;
  scroll.content = content;

  var statusNode = makeNode("Status", root, 520, 160, 0, wide ? -177 : -410);
  var statusLabel = makeLabel("Label", statusNode, "加载中...", 25, wide ? cc.color(205, 211, 220) : cc.color(100, 108, 120), 0, 30, 500, 70);
  var retry = makeButton("Retry", statusNode, "重试", 150, 52, 0, -48, cc.color(71,112,192));
  var selectionLabel = makeLabel("Selection", root, "请选择在线且可接单的代理", 22, cc.color(245, 238, 218), 0, wide ? -330 : -716, wide ? 680 : 520, 28);
  var amount = createEdit("AgentAmount", root, editTemplate, wide ? 300 : 520, wide ? 42 : 58, wide ? -170 : 0, wide ? -316 : -770, "金额输入待后续接入", false);
  var order = makeButton("AgentOrderDisabled", root, ORDER_HINT, wide ? 300 : 520, wide ? 42 : 64, wide ? 170 : 0, wide ? -316 : -872, cc.color(150, 153, 160));
  order.button.interactable = false;
  order.node.opacity = 170;
  amount.node.active=false; order.node.active=false; // The directory does not yet authorize payment creation.

  return {
    tabIndex: tabIndex,
    view: new AgentTradeView({
      root: root,
      tabNode: tab,
      searchNode: search.node,
      messagesNode: messages.node,
      refreshNode: refresh.node,
      refreshButton: refresh.button,
      refreshLabel: refresh.label,
      scrollNode: scrollNode,
      content: content,
      statusNode: statusNode,
      statusLabel: statusLabel,
      retryNode: retry.node,
      retryButton: retry.button,
      selectionLabel: selectionLabel,
      amountEdit: amount.edit,
      orderButton: order.button,
      orderLabel: order.label
    })
  };
  } catch (error) {
    if (root && cc.isValid(root)) { root.removeFromParent(); root.destroy(); }
    if (tab && cc.isValid(tab)) { tab.removeFromParent(); tab.destroy(); }
    throw error;
  }
};

exports.AgentTradePanel = exp_AgentTradePanel;
exports.ORDER_HINT = ORDER_HINT;
exports.displayName = displayName;
exports.createRuntimeView = createRuntimeView;

exports.NATIVE_INPUT_REVISION = 'v010-103-mask-lifecycle';
