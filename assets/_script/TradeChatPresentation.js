'use strict';
function value(input){return typeof input==='string'?input:'';}
function safeImage(url){return typeof url==='string'&&/^https:\/\/kgadmin\.w180\.cn\/api\/v1\/(?:payment-qrcodes\/[a-f0-9]{64}\.png|order-proofs\/[a-f0-9]{32}\/[1-9][0-9]*|consultation-images\/[a-f0-9]{64}\.png)\?expires=[0-9]{10}&signature=[a-f0-9]{64}$/.test(url);}
function payment(order){
 var out={fields:[],qrUrl:null,copyText:'',kind:'',title:'收款信息',notice:'',instructions:''};
 if(!order||order.type!=='inbound'&&!(order.type==='outbound'&&order.player_receiving)){out.notice=order&&order.type==='outbound'?'回收订单请在聊天中核对玩家收款信息':'订单方向待确认，请刷新订单详情';return out;}
 var channel=order.type==='outbound'?order.player_receiving:order.payment_channel;if(!channel){out.notice='收款信息暂不可用，请刷新订单核对';return out;}
 out.kind=value(channel.kind);out.title=value(channel.name)||'收款信息';
 function field(key,label){var text=value(channel[key]);if(text)out.fields.push({key:key,label:label,value:text});}
 if(out.kind==='bank'){field('recipient','收款人');field('account','银行卡号');field('bank_name','开户行');field('bank_branch','开户支行');}
 else if(out.kind==='usdt'){field('usdt_network','USDT网络');field('account','收款地址');}
 else{field('recipient','收款人');field('account','收款账号');}
 if(['alipay','wechat','usdt','other'].indexOf(out.kind)>=0)out.qrUrl=safeImage(channel.qr_image_url)&&channel.qr_image_url.indexOf('/payment-qrcodes/')>=0?channel.qr_image_url:null;
 out.instructions=value(channel.instructions);if(order.type==='outbound')out.notice='这是本订单玩家提供的收款方式，请核对后付款';out.copyText=out.fields.map(function(f){return f.label+'：'+f.value;}).join('\n');
 if(out.kind==='usdt')out.notice='请核对网络与地址，USDT付款数量请在聊天确认';if(out.kind==='bank'&&!value(channel.bank_name))out.notice='此订单未记录开户行，请与代理核对';
 return out;
}
exports.payment=payment;

function event(order){
 order=order||{};var kind=value(order.event_kind)||'unknown',status=value(order.event_status),actor=value(order.event_sender_role),outbound=order.type==='outbound',heading;
 if(kind==='create')heading=(actor==='player'?'玩家':actor==='agent'?'代理':'系统')+'生成'+(outbound?'回收订单':'购买订单');
 else if(kind==='receiving')heading=outbound?'玩家收款信息':'代理收款信息';
 else if(kind==='complete')heading=status==='completed'?(outbound?'金币已回收':'金币已下发'):'订单状态待核对';
 else heading={player_paid:'玩家已声明付款',start:'代理开始处理',cancel:'订单已取消',expire:'订单已过期',dispute:'订单进入申诉',dispute_resolved:'申诉已处理',unknown:'订单记录'}[kind]||'订单通知';
 return {kind:kind,status:status,actor:actor,createdAt:value(order.event_created_at),heading:heading,compact:['create','complete','unknown','receiving'].indexOf(kind)<0,key:value(order.order_id)+':'+kind,paymentAllowed:!outbound&&['create','player_paid','receiving'].indexOf(kind)>=0};
}
function visibleMessages(items){var latest={};items.forEach(function(m,i){if(m.order)latest[event(m.order).key]=i;});return items.reduce(function(rows,m,i){if(!m.order||latest[event(m.order).key]===i)rows.push(m);else if(m.image){var image=Object.assign({},m);delete image.order;rows.push(image);}return rows;},[]);}
exports.event=event;exports.visibleMessages=visibleMessages;

exports.safeImage=safeImage;exports.clipName=function(input,limit){var used=0,out='',chars=Array.from(String(input||''));for(var i=0;i<chars.length;i++){var n=chars[i].charCodeAt(0)<128?.58:1;if(used+n>limit)return out+'…';used+=n;out+=chars[i];}return out;};

exports.lines=function(text,width,size){var capacity=Math.max(1,width/size);return String(text||'').split('\n').reduce(function(sum,line){var units=Array.from(line).reduce(function(n,c){return n+(c.charCodeAt(0)<128?.58:1);},0);return sum+Math.max(1,Math.ceil(units/capacity));},0);};

function utcSeconds(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.test(value))return null;var raw=value.replace(' ','T').replace(/(\.\d{3})\d+/,'$1');if(!/(Z|[+-]\d{2}:\d{2})$/.test(raw))raw+='Z';var stamp=Date.parse(raw);return isFinite(stamp)?Math.floor(stamp/1000):null;}
exports.eventSeconds=function(order){return utcSeconds(order&&order.event_created_at);};
exports.flow=function(order,now){order=order||{};var outgoing=order.type==='outbound',status=order.status,expiry=utcSeconds(order.expires_at),expired=status==='pending_payment'&&!order.processing_at&&expiry!==null&&expiry*1000<=(now===undefined?Date.now():now),exception=({cancelled:'订单已取消',expired:'订单已过期',disputed:'订单申诉处理中'})[status]||(expired?'订单已过期':''),paid=!!order.player_confirmed_at||status==='player_paid',complete=status==='completed',current=outgoing?(order.processing_at?2:1):(paid?2:1),labels=outgoing?['创建订单','代理接单','代理付款确认','金币回收','订单完成']:['创建订单','付款声明','代理核款','金币发放','金币到账'];return {exception:exception,steps:labels.map(function(label,i){var done=complete||i===0||(!outgoing&&i===1&&paid)||(outgoing&&i===1&&!!order.processing_at);return {label:label,state:done?'done':!exception&&i===current?'current':'future'};})};};

function receivingPayload(input){
 if(input===undefined||input===null)return undefined;
 if(typeof input!=='object'||Array.isArray(input)||['alipay','wechat','bank','usdt','other'].indexOf(input.kind)<0)throw Error('请选择有效收款方式');
 var limits={recipient:100,account:256,bank_name:120,bank_branch:200,usdt_network:40},out={kind:input.kind},any=false;
 Object.keys(limits).forEach(function(key){var raw=input[key];if(raw===undefined||raw==='')return;if(typeof raw!=='string'||/[\x00-\x1f\x7f]/.test(raw)||unescape(encodeURIComponent(raw)).length>limits[key])throw Error('收款字段格式或长度不正确');var text=raw.trim();if(text){out[key]=text;any=true;}});
 if(input.qr_upload_id!==undefined&&input.qr_upload_id!==null&&input.qr_upload_id!==''){if(typeof input.qr_upload_id!=='string'||!/^[a-f0-9]{32}$/.test(input.qr_upload_id))throw Error('请重新上传收款码');out.qr_upload_id=input.qr_upload_id;any=true;}
 if(!any)return undefined;
 if(out.kind==='bank'){delete out.usdt_network;delete out.qr_upload_id;if(!out.recipient||!out.account||!out.bank_name)throw Error('请完整填写收款人、银行卡号和开户行');}
 else{delete out.bank_name;delete out.bank_branch;if(out.kind==='usdt'){if(!out.account||!out.usdt_network)throw Error('请完整填写USDT地址和网络');}else{delete out.usdt_network;if(['alipay','wechat'].indexOf(out.kind)>=0&&!out.qr_upload_id)throw Error('请上传收款码，或清空后稍后在聊天补充');if(out.kind==='other'&&!out.account&&!out.qr_upload_id)throw Error('请填写收款账号或上传收款码');}}
 return out;
}
exports.receivingPayload=receivingPayload;
function receivingSummary(draft){var p=receivingPayload(draft);if(!p)return '收款信息待补充，可在聊天中发送';var names={alipay:'支付宝收款码',wechat:'微信收款码',bank:'银行卡',usdt:'USDT',other:'其他收款方式'},lines=[names[p.kind]];[['recipient','收款人'],['account',p.kind==='usdt'?'地址':'账号'],['bank_name','开户行'],['bank_branch','支行'],['usdt_network','网络']].forEach(function(f){if(p[f[0]])lines.push(f[1]+'：'+p[f[0]]);});if(p.qr_upload_id)lines.push('已选择本人收款码，可点击预览核对');return lines.join('\n');}
exports.receivingSummary=receivingSummary;

function orderCode(type,id){if(!/^[a-f0-9]{32}$/.test(id||''))return String(id||'');var prefix={inbound:'CK',outbound:'RK',gold_recharge:'GC',gold_redemption:'HS',margin_deposit:'BZ',margin_exit:'TC',margin_withdrawal:'TH',reward:'JL',transfer:'HZ'}[type]||'DD',digits=[0,0,0,0,0,0,0,0,0,0,0,0],alphabet='0123456789';for(var h=0;h<id.length;h++){var carry=parseInt(id[h],16);for(var i=11;i>=0;i--){var v=digits[i]*16+carry;digits[i]=v%10;carry=Math.floor(v/10);}}return prefix+digits.map(function(d){return alphabet[d];}).join('');}
exports.orderCode=orderCode;

// Display the server's persisted business number. Internal IDs are never display numbers.
function displayOrderNumber(order){
 if(order&&typeof order.order_no==='string'&&order.order_no.trim())return order.order_no.trim();
 if(order&&typeof order.display_order_no==='string'&&order.display_order_no.trim())return order.display_order_no.trim();
 return '订单号待同步';
}
exports.displayOrderNumber=displayOrderNumber;
