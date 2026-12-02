
function publicCard(item) {
  if(item.card_metadata_available===undefined)return {};
  if(item.card_metadata_available!==true)throw invalidResponse();
  var out={card_metadata_available:true},uid=String(item.agent_uid);
  ['card_name','card_label'].forEach(function(key){if(typeof item[key]!=='string'||item[key].length>(key==='card_name'?128:72)||/[\u0000-\u001f\u007f]/.test(item[key]))throw invalidResponse();out[key]=item[key];});
  var avatar=item.avatar_url;
  if(avatar!==null&&(typeof avatar!=='string'||avatar.length>400||!new RegExp('^https?://[A-Za-z0-9.-]+(?::[0-9]{1,5})?/api/v1/(?:(?:agent-avatars|player-avatars)/'+uid+'/[a-f0-9]{64}\\.jpg|player-avatar-presets/(?:[0-9]|[1-8][0-9]|9[0-7])\\.png)$').test(avatar)))throw invalidResponse();
  out.avatar_url=avatar;
  ['rating_count','monthly_rating_count'].forEach(function(key){if(!Number.isSafeInteger(item[key])||item[key]<0)throw invalidResponse();out[key]=item[key];});
  var score=item.rating_average_tenths;
  if((out.rating_count===0&&score!==null)||(out.rating_count>0&&(!Number.isInteger(score)||score<10||score>50))||out.monthly_rating_count>out.rating_count)throw invalidResponse();out.rating_average_tenths=score;
  if(!Array.isArray(item.payment_kinds)||item.payment_kinds.length>5)throw invalidResponse();out.payment_kinds=[];
  item.payment_kinds.forEach(function(kind){if(['alipay','wechat','usdt','bank','other'].indexOf(kind)<0||out.payment_kinds.indexOf(kind)>=0)throw invalidResponse();out.payment_kinds.push(kind);});return out;
}
exports.publicCard=publicCard;
Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.AgentTradeApi = undefined;
exports.MESSAGE = "Msg_Hall_AgentTradeAgents";
exports.DEFAULT_TIMEOUT_MS = 10000;
var requestSequence = 0;

var hasOwn = function (value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
};
var isObject = function (value) {
  return null !== value && "object" == typeof value && !Array.isArray(value);
};
function ResponseError(code, message) {
  this.name = "AgentTradeResponseError";
  this.code = code;
  this.message = message || "闪充代理响应无效";
  this.stack = (new Error(this.message)).stack;
}
ResponseError.prototype = Object.create(Error.prototype);
ResponseError.prototype.constructor = ResponseError;

var invalidResponse = function () {
  return new ResponseError("INVALID_RESPONSE", "闪充代理响应格式无效");
};
var parseJson = function (value) {
  if ("string" != typeof value) {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch (e) {
    throw invalidResponse();
  }
};
var readMetadata = function (sources, required) {
  var serverTime;
  var presenceTtl;
  var hasServerTime = false;
  var hasPresenceTtl = false;
  for (var i = 0; i < sources.length; i++) {
    var source = sources[i];
    if (!isObject(source)) {
      continue;
    }
    if (!hasServerTime && hasOwn(source, "server_time")) {
      serverTime = source.server_time;
      hasServerTime = true;
    }
    if (!hasPresenceTtl && hasOwn(source, "presence_ttl_seconds")) {
      presenceTtl = source.presence_ttl_seconds;
      hasPresenceTtl = true;
    }
  }
  if (required && (!hasServerTime || !hasPresenceTtl)) {
    throw invalidResponse();
  }
  if (hasServerTime && ("number" != typeof serverTime || !isFinite(serverTime) || serverTime < 0)) {
    throw invalidResponse();
  }
  if (hasPresenceTtl && ("number" != typeof presenceTtl || !isFinite(presenceTtl) || presenceTtl <= 0)) {
    throw invalidResponse();
  }
  return {
    serverTime: hasServerTime ? serverTime : null,
    presenceTtlSeconds: hasPresenceTtl ? presenceTtl : null
  };
};
var normalizeUid = function (value) {
  if ("number" == typeof value) {
    if (!isFinite(value) || value < 0 || Math.floor(value) !== value) {
      throw invalidResponse();
    }
    return String(value);
  }
  if ("string" == typeof value) {
    var uid = value.trim();
    if (!uid || uid.length > 64 || /[\u0000-\u001f\u007f]/.test(uid)) {
      throw invalidResponse();
    }
    return uid;
  }
  throw invalidResponse();
};
var normalizeAgents = function (input, sources, metadataRequired) {
  if (!Array.isArray(input)) {
    throw invalidResponse();
  }
  var metadata = readMetadata(sources, metadataRequired);
  var seen = Object.create(null);
  var agents = input.map(function (item) {
    if (!isObject(item)) {
      throw invalidResponse();
    }
    var uid = normalizeUid(item.agent_uid);
    if (seen[uid]) {
      throw invalidResponse();
    }
    seen[uid] = true;
    var nickname = "";
    if (null != item.nickname) {
      if ("string" != typeof item.nickname) {
        throw invalidResponse();
      }
      nickname = item.nickname.trim();
    }
    if ("online" !== item.online_status && "offline" !== item.online_status) {
      throw invalidResponse();
    }
    if ("boolean" != typeof item.accepting_orders || "boolean" != typeof item.can_accept) {
      throw invalidResponse();
    }
    if ("inbound" !== item.direction) {
      throw invalidResponse();
    }
    var clean = {
      agent_uid: uid,
      nickname: nickname,
      online_status: item.online_status,
      accepting_orders: item.accepting_orders,
      can_accept: item.can_accept,
      direction: "inbound"
    };
    if (hasOwn(item,"presence_pending")) { if(typeof item.presence_pending!=="boolean")throw invalidResponse();clean.presence_pending=item.presence_pending; }
    var card=publicCard(item);Object.keys(card).forEach(function(key){clean[key]=card[key];});
    return clean;
  });
  return {
    agents: agents,
    serverTime: metadata.serverTime,
    presenceTtlSeconds: metadata.presenceTtlSeconds
  };
};
var normalizeBody = function (body, envelope, expectedRequestId) {
  body = parseJson(body);
  var hasRequestId = hasOwn(body, "request_id") || !!(envelope && hasOwn(envelope, "request_id"));
  var requestId = hasOwn(body, "request_id") ? body.request_id : envelope && envelope.request_id;
  if (hasRequestId && requestId !== expectedRequestId) {
    throw new ResponseError("STALE_RESPONSE", "闪充代理响应已过期");
  }
  if (expectedRequestId !== undefined && !hasRequestId) {
    // Keep waiting for the correlated response; never settle from a legacy/late packet.
    throw new ResponseError("STALE_RESPONSE", "闪充代理响应已过期");
  }
  if (Array.isArray(body)) {
    return normalizeAgents(body, [envelope], false);
  }
  if (!isObject(body)) {
    throw invalidResponse();
  }
  var code = hasOwn(body, "code") ? body.code : envelope && envelope.code;
  if (undefined !== code) {
    if ("number" != typeof code || !isFinite(code)) {
      throw invalidResponse();
    }
    if (200 !== code) {
      throw new ResponseError(code, "闪充代理请求失败");
    }
  }
  if (!hasOwn(body, "data")) {
    throw invalidResponse();
  }
  var data = parseJson(body.data);
  if (Array.isArray(data)) {
    return normalizeAgents(data, [body, envelope], false);
  }
  if (!isObject(data) || 200 !== code) {
    throw invalidResponse();
  }
  return normalizeAgents(data.agents, [data, body, envelope], true);
};
var normalizeResponse = function (raw, expectedRequestId) {
  var root = parseJson(raw);
  if (isObject(root) && hasOwn(root, "event")) {
    if (exports.MESSAGE !== root.event) {
      throw invalidResponse();
    }
    if (hasOwn(root, "code")) {
      if ("number" != typeof root.code || !isFinite(root.code)) {
        throw invalidResponse();
      }
      if (200 !== root.code) {
        throw new ResponseError(root.code, "闪充代理请求失败");
      }
    }
    return normalizeBody(root.data, root, expectedRequestId);
  }
  return normalizeBody(root, null, expectedRequestId);
};
var isSelectable = function (agent) {
  return !!agent && !agent.presence_pending && true === agent.accepting_orders;
};
var errorMessage = function (code) {
  if(code === 409)return "代理列表正在加载，请稍后刷新";
  if ("TIMEOUT" === code) {
    return "请求超时，请重试";
  }
  if (401 === code) {
    return "登录状态已失效，请重新登录";
  }
  if (403 === code) {
    return "暂无闪充访问权限";
  }
  if (404 === code) {
    return "闪充服务暂不可用";
  }
  if (503 === code) {
    return "闪充服务繁忙，请稍后重试";
  }
  if ("INVALID_RESPONSE" === code) {
    return "返回数据异常，请重试";
  }
  return "加载失败，请检查网络后重试";
};

var exp_AgentTradeApi = function () {
  function _ctor(options) {
    options = options || {};
    this.network = options.network || ("undefined" != typeof gNetWork ? gNetWork : null);
    this.eventBus = options.eventBus || ("undefined" != typeof gEvent ? gEvent : null);
    this.owner = options.owner || this;
    this.timeoutMs = options.timeoutMs > 0 ? options.timeoutMs : exports.DEFAULT_TIMEOUT_MS;
    this.setTimeout = options.setTimeout || setTimeout;
    this.clearTimeout = options.clearTimeout || clearTimeout;
    this._generation = 0;
    this._pending = null;
  }
  _ctor.prototype._clearPending = function (pending) {
    if (pending.waitTimer) { this.clearTimeout(pending.waitTimer); pending.waitTimer=null; }
    if (pending.timer) {
      this.clearTimeout(pending.timer);
      pending.timer = null;
    }
    if (pending.listener && this.eventBus && "function" == typeof this.eventBus.off) {
      this.eventBus.off(pending.listener);
      pending.listener = null;
    }
  };
  _ctor.prototype.cancel = function () {
    this._generation++;
    var pending = this._pending;
    this._pending = null;
    if (pending) {
      pending.done = true;
      this._clearPending(pending);
    }
  };
  _ctor.prototype.fetchAgents = function (callback) {
    var self = this;
    callback = "function" == typeof callback ? callback : function () {};
    this.cancel();
    var generation = this._generation;
    requestSequence = (requestSequence + 1) % 9007199254740991;
    var requestId = "agt_" + Date.now().toString(36) + "_" + requestSequence.toString(36) + "_" + Math.random().toString(36).slice(2, 10);
    var pending = {
      done: false,
      listener: null,
      timer: null
    };
    this._pending = pending;
    var finish = function (result) {
      if (pending.done || self._pending !== pending || self._generation !== generation) {
        return;
      }
      pending.done = true;
      self._clearPending(pending);
      self._pending = null;
      result.requestId = generation;
      callback(result);
    };
    if (!this.network || !this.eventBus || "function" != typeof this.eventBus.on) {
      finish({
        ok: false,
        code: "SOCKET_UNAVAILABLE",
        message: errorMessage("SOCKET_UNAVAILABLE")
      });
      return generation;
    }
    pending.listener = this.eventBus.on(exports.MESSAGE, function (message) {
      if (pending.done || self._pending !== pending || self._generation !== generation) {
        return;
      }
      try {
        var data = normalizeResponse(message, requestId);
        finish({
          ok: true,
          agents: data.agents,
          serverTime: data.serverTime,
          presenceTtlSeconds: data.presenceTtlSeconds,
          message: ""
        });
      } catch (e) {
        var code = e && undefined !== e.code ? e.code : "INVALID_RESPONSE";
        if (code === "STALE_RESPONSE") {
          return;
        }
        finish({
          ok: false,
          code: code,
          message: errorMessage(code)
        });
      }
    }, this.owner);
    pending.timer = this.setTimeout(function () {
      finish({
        ok: false,
        code: "TIMEOUT",
        message: errorMessage("TIMEOUT")
      });
    }, this.timeoutMs);
    function sendWhenReady(){
      if(pending.done||self._pending!==pending||self._generation!==generation)return;
      if('socket' in self.network){
        var socket=self.network.socket,ws=socket&&socket._socket&&socket._socket._ws;
        if(!ws||ws.readyState!==1||('_kgAuthenticatedSocket' in self.network&&self.network._kgAuthenticatedSocket!==ws)){
          pending.waitTimer=self.setTimeout(sendWhenReady,200);return;
        }
      }
      pending.waitTimer=null;
      var sent=false;
      try{sent=self.network.send(exports.MESSAGE,{direction:'inbound',request_id:requestId},false);}catch(error){}
      if(!sent)finish({ok:false,code:'SEND_FAILED',message:errorMessage('SEND_FAILED')});
    }
    sendWhenReady();
    return generation;
  };
  _ctor.prototype.destroy = function () {
    this.cancel();
  };
  _ctor.normalizeResponse = normalizeResponse;
  _ctor.isSelectable = isSelectable;
  _ctor.errorMessage = errorMessage;
  return _ctor;
}();
exports.AgentTradeApi = exp_AgentTradeApi;
exports.normalizeResponse = normalizeResponse;
exports.isSelectable = isSelectable;
exports.errorMessage = errorMessage;
