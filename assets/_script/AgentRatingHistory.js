// Authenticated, paginated rating history. No caller-selected player identity.
function int(n){return Number.isSafeInteger(n)&&n>=0;}
function timestamp(s){if(typeof s!=='string'||s.length>64||!/^\d{4}-\d{2}-\d{2}[ T]/.test(s))return NaN;var value=s.replace(' ','T').replace(/(\.\d{3})\d+/,'$1');if(!/(Z|[+-]\d{2}:\d{2})$/.test(value))value+='Z';return Date.parse(value);}
function date(s){return isFinite(timestamp(s));}
function localTime(s){var d=new Date(timestamp(s));function pad(n){return n<10?'0'+n:String(n);}return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());}
function score(n){return Number.isInteger(n)&&n>=1&&n<=5;}
function normalizePage(raw,page){
 if(!raw||!Array.isArray(raw.items)||raw.items.length>20||raw.page!==page||raw.per_page!==20||!int(raw.total))throw Error('INVALID_RATINGS');
 var seen={};var items=raw.items.map(function(r){if(!r||typeof r.order_id!=='string'||!/^[a-f0-9]{32}$/.test(r.order_id)||seen[r.order_id]||typeof r.agent_uid!=='string'||!/^[1-9][0-9]{0,9}$/.test(r.agent_uid)||!score(r.score)||!score(r.original_score)||!date(r.created_at)||typeof r.review_requested!=='boolean'||!Array.isArray(r.history))throw Error('INVALID_RATINGS');seen[r.order_id]=true;var history=r.history.map(function(h){if(!h||!score(h.score)||!date(h.created_at))throw Error('INVALID_RATINGS');return {score:h.score,created_at:h.created_at};});return {order_id:r.order_id,agent_uid:r.agent_uid,score:r.score,original_score:r.original_score,created_at:r.created_at,review_requested:r.review_requested,history:history};});return {items:items,total:raw.total,page:page};
}
function Model(options){this.api=options.api;this.identity=options.identity;this.uid=String(this.identity());this.items=[];this.page=0;this.total=0;this.loading=false;this.error=null;this.loaded=false;this._dead=false;this._serial=0;}
Model.prototype.valid=function(){if(this._dead)return false;if(String(this.identity())!==this.uid){this.items=[];this.total=0;this.loaded=false;this.loading=false;this.error='账号已变化，请重新打开我的评价';this._serial++;return false;}return true;};
Model.prototype.getState=function(){this.valid();return {items:JSON.parse(JSON.stringify(this.items)),page:this.page,total:this.total,loading:this.loading,error:this.error,loaded:this.loaded,hasMore:this.loaded&&this.page<10000&&this.page*20<this.total};};
Model.prototype.refresh=function(){return this.fetch(1);};
Model.prototype.next=function(){if(this.loading||!this.getState().hasMore)return Promise.resolve(false);return this.fetch(this.page+1);};
Model.prototype.fetch=function(page){if(!this.valid())return Promise.resolve(false);var self=this,serial=++this._serial;this.loading=true;this.error=null;return Promise.resolve().then(function(){if(!self.valid()||serial!==self._serial)return null;return self.api.ratings({page:page});}).then(function(raw){if(!self.valid()||serial!==self._serial)return false;var result=normalizePage(raw,page),items=page===1?[]:self.items.slice(),byId={};items.forEach(function(r,i){byId[r.order_id]=i;});result.items.forEach(function(r){if(byId[r.order_id]!==undefined)items[byId[r.order_id]]=r;else{byId[r.order_id]=items.length;items.push(r);}});self.items=items;self.page=page;self.total=result.total;self.loaded=true;self.loading=false;return true;}).catch(function(){if(!self.valid()||serial!==self._serial)return false;self.loading=false;self.error='评价记录加载失败，请重试';return false;});};
Model.prototype.destroy=function(){this._dead=true;this._serial++;this.loading=false;this.items=[];};
function layout(width,height){var w=Math.max(280,Math.min(1060,width-40)),h=Math.max(280,height-64);return {width:w,height:h,scrollHeight:h-218};}
function rowHeight(row){return 104+row.history.length*24;}
function node(parent,name,w,h,x,y){var n=new cc.Node(name);n.parent=parent;n.setContentSize(w,h);n.setPosition(x||0,y||0);return n;}
function paint(n,role){var g=n.getComponent(cc.Graphics)||n.addComponent(cc.Graphics);g.clear();g.fillColor=role==='well'?cc.color(20,42,76,255):role==='secondary'?cc.color(26,56,98,255):cc.color(14,25,48,255);g.strokeColor=cc.color(230,186,96);g.lineWidth=2;g.roundRect(-n.width/2,-n.height/2,n.width,n.height,14);g.fill();g.stroke();}
function text(parent,name,value,size,w,h,x,y){var n=node(parent,name,w,h,x,y);n.active=false;var l=n.addComponent(cc.Label);l.font=null;l.useSystemFont=true;l.fontFamily='Arial';l.string=value;l.fontSize=size;l.lineHeight=size+5;l.enableWrapText=false;l.overflow=cc.Label.Overflow.CLAMP;l.horizontalAlign=cc.Label.HorizontalAlign.LEFT;l.verticalAlign=cc.Label.VerticalAlign.CENTER;n.color=cc.color(246,234,205);n.setContentSize(w,h);n.active=true;return l;}
function button(parent,name,title,w,h,x,y,callback){var n=node(parent,name,w,h,x,y);paint(n,'secondary');var l=text(n,'caption',title,21,w-16,h-6,0,0);l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;var b=n.addComponent(cc.Button);n.on('click',callback);return b;}
function open(options){
 options=options||{};var owner=options.owner,api=options.api||require('./AgentConversationApi').createRuntime(owner),identity=options.identity||function(){return String(gPlayer.getInfo('uid')||'');},model=new Model({api:api,identity:identity}),size=cc.view.getVisibleSize(),g=layout(size.width,size.height),root=node(options.parent||cc.Canvas.instance.node,'MyRatingHistory',size.width,size.height,0,0),dead=false;
 root.zIndex=20000;root.addComponent(cc.BlockInputEvents);var dim=root.addComponent(cc.Graphics);dim.fillColor=cc.color(0,0,0,190);dim.rect(-size.width/2,-size.height/2,size.width,size.height);dim.fill();var body=node(root,'RatingHistoryPanel',g.width,g.height);paint(body,'panel');text(body,'title','我的评价',29,g.width-280,42,-g.width/2+52+(g.width-280)/2,g.height/2-60);
 var status=text(body,'status','正在加载…',18,g.width-104,32,0,g.height/2-108),scroll=node(body,'RatingsScroll',g.width-104,g.scrollHeight,0,-18),mask=node(scroll,'view',scroll.width,scroll.height),content=node(mask,'content',scroll.width,scroll.height,0,scroll.height/2);content.setAnchorPoint(.5,1);mask.addComponent(cc.Mask);var sv=scroll.addComponent(cc.ScrollView);sv.content=content;sv.horizontal=false;sv.vertical=true;
 var detail=require('./AgentConversationDetail').createOrderView({api:api,parent:root,width:size.width,height:size.height,identity:identity,onRated:function(){run(false);}});
 var total=text(body,'total','',17,g.width-220,32,-82,-g.height/2+56),next=button(body,'next','下一页',132,40,g.width/2-90,-g.height/2+56,function(){run(true);});
 var pendingOrders=[];
 function loadPendingOrders(){
  if(dead||!api||typeof api.listConversations!=='function'||typeof api.messages!=='function')return;
  api.listConversations({limit:10}).then(function(res){
   if(dead||!res||!Array.isArray(res.items))return;
   var convs=res.items.slice(0,6);
   return Promise.all(convs.map(function(c){return api.messages(c.conversation_id,0).then(function(m){return {conv:c,items:m&&Array.isArray(m.items)?m.items:[]};}).catch(function(){return {conv:c,items:[]};});}));
  }).then(function(pages){
   if(dead||!Array.isArray(pages))return;
   var byId={};
   pages.forEach(function(p){
    p.items.forEach(function(m){
     if(m&&m.order&&m.order.order_id&&m.order.status==='completed'){
      byId[m.order.order_id]={order_id:m.order.order_id,agent_uid:String(p.conv.agent_uid||''),nickname:p.conv.nickname||('代理 '+p.conv.agent_uid),gold_amount:m.order.gold_amount||'',cny_amount:m.order.cny_amount||''};
     }
    });
   });
   pendingOrders=Object.keys(byId).map(function(k){return byId[k];});
   render();
  }).catch(function(){});
 }
 function render(){if(dead||!cc.isValid(root))return;var s=model.getState(),offset=sv.getScrollOffset?sv.getScrollOffset():null;
  var ratedMap={};s.items.forEach(function(r){ratedMap[r.order_id]=true;});
  var unrated=pendingOrders.filter(function(o){return !ratedMap[o.order_id];});
  status.string=s.error||(s.loading?'正在加载…':(!s.items.length&&!unrated.length)?'暂无评价。可在代理聊天中打开已完成订单，评价本次服务。':unrated.length?'您有 '+unrated.length+' 笔已完成订单待评价，点击下方卡片可直接评价':'点击评价查看原订单');
  total.string=s.total?'已评价 '+s.items.length+' / '+s.total:(unrated.length?'待评价 '+unrated.length+' 笔':'');
  next.node.active=!!s.total;next.interactable=!s.loading&&s.hasMore;next.node.opacity=next.interactable?255:100;next.node.getChildByName('caption').getComponent(cc.Label).string=s.loading?'加载中…':s.loaded&&!s.hasMore?'已到末页':'下一页';content.removeAllChildren();var y=0;
  unrated.forEach(function(o){
   var h=92,card=node(content,'PendingRate_'+o.order_id,content.width-4,h,0,-y-h/2);paint(card,'secondary');
   var left=-card.width/2+16,w=card.width-32;
   text(card,'pTitle','待评价 · '+o.nickname+'（点击去评价 ›）',22,w,32,left+w/2,h/2-26).node.color=cc.color(116,245,190);
   text(card,'pDesc','已完成订单'+(o.gold_amount?' · '+o.gold_amount+' 金币':'')+(o.cny_amount?' · ¥'+o.cny_amount:''),18,w,28,left+w/2,h/2-60);
   card.addComponent(cc.Button);card.on('click',function(){if(model.valid()&&!dead)detail.showOrder(o.order_id);});y+=h+12;
  });
  s.items.forEach(function(r){var h=rowHeight(r),card=node(content,'Rating_'+r.order_id,content.width-4,h,0,-y-h/2);paint(card,'well');var left=-card.width/2+16,w=card.width-32;function line(name,value,size,height,top){return text(card,name,value,size,w,height,left+w/2,h/2-top);}
   line('score','★'.repeat(r.score)+'☆'.repeat(5-r.score)+'  '+r.score+' 星 · 代理 '+r.agent_uid,22,32,24).node.color=cc.color(248,216,146);line('created','评价时间（本地） '+localTime(r.created_at),17,28,53);line('original','首次评分 '+r.original_score+' 星'+(r.review_requested?' · 待确认修改（进入订单后主动确认）':''),17,28,79);
   r.history.forEach(function(change,i){line('history_'+i,'修改记录 '+localTime(change.created_at)+' · '+change.score+' 星',16,25,105+i*24);});card.addComponent(cc.Button);card.on('click',function(){if(model.valid()&&!dead)detail.showOrder(r.order_id);});y+=h+12;
  });content.height=Math.max(scroll.height,y);if(offset&&sv.scrollToOffset)sv.scrollToOffset(offset,0);
 }
 function run(more){if(dead)return;if(!more)loadPendingOrders();var promise=more?model.next():model.refresh();render();return promise.then(function(){render();});}
 function destroy(){if(dead)return;dead=true;model.destroy();detail.destroy();if(owner&&owner.unschedule)owner.unschedule(watch);if(!options.api)api.destroy();if(cc.isValid(root))root.destroy();if(options.closed)options.closed();}
 function watch(){if(!model.valid()||!cc.isValid(root))destroy();}
 button(body,'refresh','刷新 / 重试',124,40,g.width/2-175,g.height/2-66,function(){run(false);});button(body,'close','×',44,40,g.width/2-66,g.height/2-66,destroy);scroll.on('bounce-top',function(){if(model.loaded&&!model.loading)run(false);});if(owner&&owner.schedule)owner.schedule(watch,.25);run(false);return {destroy:destroy,refresh:function(){return run(false);},model:model,root:root};
}
function bindProfile(owner){if(owner.list.getChildByName('MyRatings'))return;var template=owner.list.getChildByName('record')||owner.phone,n;
 if(template&&cc.instantiate){n=cc.instantiate(template);n.name='MyRatings';n.parent=owner.list;n.active=true;n.opacity=255;var button=n.getComponent(cc.Button);button.clickEvents=[];var caption=n.getChildByName('des').getComponent(cc.Label);caption.string='我的评价';var pwd=owner.list.getChildByName('pwd'),sourceArrow=pwd&&pwd.getChildByName('jiantou'),arrow=n.getChildByName('jiantou');if(sourceArrow&&arrow){arrow.getComponent(cc.Sprite).spriteFrame=sourceArrow.getComponent(cc.Sprite).spriteFrame;arrow.active=true;}}
 else{n=node(owner.list,'MyRatings',Math.max(310,owner.list.width),104,0,0);paint(n,'secondary');var l=text(n,'des','我的评价',26,n.width-40,48,0,0);l.horizontalAlign=cc.Label.HorizontalAlign.CENTER;n.addComponent(cc.Button);}
 n.setSiblingIndex(Math.max(0,owner.list.childrenCount-2));n.on('click',function(){if(owner._ratingHistory)owner._ratingHistory.destroy();owner._ratingHistory=open({owner:owner,closed:function(){owner._ratingHistory=null;}});});var listLayout=owner.list.getComponent(cc.Layout);if(listLayout)listLayout.updateLayout();}

exports.localTime=localTime;exports.Model=Model;exports.normalizePage=normalizePage;exports.layout=layout;exports.rowHeight=rowHeight;exports.open=open;exports.bindProfile=bindProfile;
