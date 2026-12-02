const test=require('node:test'),assert=require('node:assert/strict');
for(const pre of ['../assets/_script/']){
 const model=()=>require(pre+'AccountChangesView');
 test(pre+' parses real order identity and states destination without inventing external receipt',()=>{
  const a=model().normalize({text:'闪充已到账：1500000 金币 · ¥100.00 · RK237728344110',time:1796200000000});
  assert.equal(a.orderNo,'RK237728344110');assert.equal(a.destination,'游戏银行余额');assert.equal(a.gold,'1,500,000');
  const b=model().normalize({text:'金币回收已完成：10000 金币 · ¥0.67 · CK098696546883'});
  assert.equal(b.destination,'本订单约定的收款账户');assert.match(b.explanation,/聊天/);assert.doesNotMatch(b.explanation,/已到账至支付宝/);
 });
 test(pre+' deduplicates legacy and live notices by persisted order number',()=>{
  const rows=model().notices([{text:'闪充已到账：1500000 金币 · ¥100.00 · RK237728344110',time:1796200000000},{text:'【充值到账提醒】订单 RK237728344110 充值成功，1500000 金币已到账（2026-11-27 06:23:04）。'}]);
  assert.equal(rows.length,1);assert.equal(rows[0].timeText,'2026-11-27 06:23:04');
 });
}
