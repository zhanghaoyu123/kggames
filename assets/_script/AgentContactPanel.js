Object.defineProperty(exports,"__esModule",{value:true});
function errorText(error){var code=error&&error.code;return code===401?'登录状态已失效，请重新登录':code===403?'暂无咨询权限，请稍后重试':code===404?'该代理暂不可咨询':code==='TIMEOUT'?'联系代理超时，请重试':'咨询服务暂不可用，请稍后重试';}
function AgentContactPanel(options){options=options||{};var a=options.agent;if(!a||typeof a.agent_uid!=='string'||! /^[1-9][0-9]{0,9}$/.test(a.agent_uid)||typeof a.nickname!=='string')throw new Error('INVALID_AGENT_CONTACT');this.options=options;this.agent={agent_uid:a.agent_uid,nickname:a.nickname,presence_pending:!!a.presence_pending,online_status:a.online_status,accepting_orders:a.accepting_orders===true,can_accept:a.can_accept===true};this.view=options.view||null;this.loading=false;this.error=null;this._dead=false;this._bound=false;this._work=null;}
AgentContactPanel.prototype.getState=function(){var a={},self=this;Object.keys(this.agent).forEach(function(k){a[k]=self.agent[k];});return {agent:a,loading:this.loading,error:this.error,presenceText:a.presence_pending?'状态待确认':a.online_status==='online'?'在线':'离线',acceptingText:a.presence_pending?'接单状态待确认':a.accepting_orders?'接单中':'暂停接单'};};
AgentContactPanel.prototype.attach=function(){if(this._dead)return this;if(!this.view)this.view=createRuntimeView(this.options);if(!this._bound){var self=this;this.view.bind({back:function(){if(self._dead)return;self.destroy();if(self.options.onBack)self.options.onBack();},contact:function(){return self.contact();}});this._bound=true;}this._render();return this;};
AgentContactPanel.prototype._render=function(){if(!this._dead&&this.view)this.view.render(this.getState());};
AgentContactPanel.prototype.contact=function(){if(this._dead)return Promise.resolve(false);if(this.loading)return this._work;var self=this;this.loading=true;this.error=null;this._render();this._work=Promise.resolve().then(function(){if(self._dead)return false;return self.options.onContact?self.options.onContact():Promise.reject(new Error('UNAVAILABLE'));}).then(function(ok){if(self._dead)return false;self.loading=false;self._render();return !!ok;}).catch(function(error){if(self._dead)return false;self.loading=false;self.error=errorText(error);self._render();return false;});return this._work;};
AgentContactPanel .prototype.reflow=function(){
 if(this._dead||this.options.view||!this.view)return false;
 var visible=this.view.root.active,draft=this.view.input&&this.view.input.string;
 this.view.destroy();this.view=createRuntimeView(this.options);this._bound=false;this.attach();
 this.view.root.active=visible;if(draft!==undefined&&this.view.input)this.view.input.string=draft;return true;
};
AgentContactPanel.prototype.destroy=function(){if(this._dead)return;this._dead=true;this.loading=false;if(this.view)this.view.destroy();};
function node(name,parent,w,h,x,y){var n=new cc.Node(name);n.parent=parent;n.setContentSize(w,h);n.setPosition(x||0,y||0);return n;}
function rect(name,parent,w,h,x,y,color){var n=node(name,parent,w,h,x,y),g=n.addComponent(cc.Graphics);g.fillColor=color;g.roundRect(-w/2,-h/2,w,h,12);g.fill();return n;}
function label(name,parent,text,size,w,h,x,y){var n=node(name,parent,w,h,x,y);n.active=false;var l=n.addComponent(cc.Label);l.overflow=cc.Label.Overflow.SHRINK;l.string=text;l.fontSize=size;l.lineHeight=size+8;l.overflow=cc.Label.Overflow.SHRINK;l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;l.verticalAlign=cc.Label.VerticalAlign.CENTER;n.color=cc.color(47,57,72);n.setContentSize(w,h);n.active=true;return l;}
function screenSize(canvas){
 var d=canvas.designResolution,v=cc.view&&typeof cc.view.getVisibleSize==='function'?cc.view.getVisibleSize():d;
 var w=v.width>0?v.width:d.width,h=v.height>0?v.height:d.height;
 if((w>h)!==(d.width>d.height)){w=d.width;h=d.height;}
 var f=cc.view&&typeof cc.view.getFrameSize==='function'?cc.view.getFrameSize():null;
 if(f&&f.width>0&&f.height>0){var ratio=Math.max(f.width,f.height)/Math.min(f.width,f.height);if(d.width>d.height)w=Math.max(w,Math.round(h*ratio));else h=Math.max(h,Math.round(w*ratio));}
 return {width:w,height:h};
}
function RuntimeView(options){
 var canvas=cc.Canvas.instance,design=screenSize(canvas),w=design.width,h=design.height,self=this;this._dead=false;
 this.root=rect('AgentContact',options.parent||canvas.node,w,h,0,0,cc.color(255,255,255));this.root.zIndex=3050;this.root.addComponent(cc.BlockInputEvents);
 label('Title',this.root,'代理资料',22,w-260,42,0,h/2-35);
 var back=rect('Back',this.root,88,42,-w/2+58,h/2-35,cc.color(245,248,252)),b=back.addComponent(cc.Button);b.target=back;label('Label',back,'‹ 返回',18,80,38,0,0).node.color=cc.color(61,102,168);back.on('click',function(){if(self.handlers)self.handlers.back();});
 if(options.onToggleOrientation){var orient=rect('Orientation',this.root,116,40,w/2-76,h/2-35,cc.color(245,248,252)),ob=orient.addComponent(cc.Button);ob.target=orient;label('Label',orient,'横竖切换',16,110,36,0,0).node.color=cc.color(61,102,168);orient.on('click',options.onToggleOrientation);}
 rect('ProfileHeader',this.root,w-32,126,0,h/2-140,cc.color(246,248,251));
 var avatar=rect('Avatar',this.root,60,60,-w/2+60,h/2-132,cc.color(231,239,249));this.initial=label('Initial',avatar,'',30,54,54,0,0);
 this.name=label('Nickname',this.root,'',23,w-144,42,36,h/2-115);this.name.horizontalAlign=cc.Label.HorizontalAlign.LEFT;
 this.uid=label('GameUID',this.root,'',17,w-144,32,36,h/2-153);this.uid.horizontalAlign=cc.Label.HorizontalAlign.LEFT;
 this.presence=label('Presence',this.root,'',21,w/2-32,36,-w/4,h/2-230);this.accepting=label('Accepting',this.root,'',20,w/2-32,36,w/4,h/2-230);
 var guideWidth=Math.min(680,w-48);var guide=rect('ConsultationGuide',this.root,guideWidth,110,0,h/2-340,cc.color(246,248,251));label('GuideTitle',guide,'咨询提示',18,guideWidth-32,28,0,27).node.color=cc.color(56,76,105);var guideText=label('GuideText',guide,'请核对代理ID，收款方式与金额请在聊天中确认。',16,guideWidth-40,48,0,-15);guideText.enableWrapText=true;guideText.lineHeight=24;guideText.node.color=cc.color(116,129,147);
 this.status=label('Status',this.root,'',20,w-48,64,0,-h/2+143);
 label('PaymentNote',this.root,'充值资格以实际接单状态为准',17,w-40,30,0,-h/2+29);
 var contact=rect('Contact',this.root,220,46,0,-h/2+76,cc.color(51,115,199));this.button=contact.addComponent(cc.Button);this.button.target=contact;
 this.buttonLabel=label('Label',contact,'联系代理',20,210,46,0,0);this.buttonLabel.node.color=cc.color(255,255,255);contact.on('click',function(){if(self.handlers)self.handlers.contact();});
}
RuntimeView.prototype.bind=function(handlers){this.handlers=handlers;};
RuntimeView.prototype.render=function(state){if(this._dead||!cc.isValid(this.root))return;this.name.string=state.agent.nickname||state.agent.agent_uid;this.initial.string=Array.from(this.name.string)[0]||'代';this.uid.string='代理ID：'+state.agent.agent_uid;this.presence.string=state.presenceText;this.accepting.string=state.acceptingText;this.status.string=state.loading?'正在联系代理…':state.error||'';this.button.interactable=!state.loading;this.buttonLabel.string=state.loading?'联系中…':state.error?'重试联系代理':'联系代理';};
RuntimeView.prototype.destroy=function(){if(this._dead)return;this._dead=true;this.handlers=null;if(cc.isValid(this.root)){this.root.removeFromParent();this.root.destroy();}};
function createRuntimeView(options){return new RuntimeView(options||{});}
exports.AgentContactPanel=AgentContactPanel;exports.createRuntimeView=createRuntimeView;exports.open=function(options){var panel=new AgentContactPanel(options);panel.attach();if(options&&options.autoContact===true)panel.contact();return panel;};
