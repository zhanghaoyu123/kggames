/* Presentation policy only. Payment authority is enforced by the server. */
exports.parse = function (input) {
  if (input === undefined) input = {version:1,entries:[{id:'agent',name:'专享闪充',enabled:true,sort:10},{id:'official',name:'充值通道',enabled:true,sort:20}]};
  if (!input || input.version !== 1 || !Array.isArray(input.entries) || input.entries.length !== 2 || Object.keys(input).length !== 2) throw Error('充值入口配置无效');
  var seen = {};
  input.entries.forEach(function (e) {
    if (!e || Object.keys(e).length !== 4 || ['agent','official'].indexOf(e.id) < 0 || seen[e.id] || typeof e.name !== 'string' || !e.name.trim() || e.name.trim() !== e.name || Array.from(e.name).length > 12 || /[\x00-\x1f\x7f]/.test(e.name) || typeof e.enabled !== 'boolean' || typeof e.sort !== 'number' || e.sort % 1 || e.sort < 0 || e.sort > 1000) throw Error('充值入口配置无效');
    seen[e.id] = true;
  });
  var result = input.entries.filter(function(e){return e.enabled;}).slice().sort(function(a,b){return a.sort-b.sort || (a.id < b.id ? -1 : 1);});
  if (!result.length) throw Error('暂无可用充值入口');
  return result;
};
