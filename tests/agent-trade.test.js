'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = process.env.KG_PLAYER_PROJECT || path.resolve(__dirname, '..');
const scriptPath = (name) => path.join(root, 'assets', '_script', name);
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadModule(name, dependencies = {}, globals = {}) {
  const module = { exports: {} };
  const context = vm.createContext({
    module,
    exports: module.exports,
    require(id) {
      if (Object.prototype.hasOwnProperty.call(dependencies, id)) {
        return dependencies[id];
      }
      throw new Error(`Unexpected require: ${id}`);
    },
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    ...globals
  });
  new vm.Script(fs.readFileSync(scriptPath(name), 'utf8'), { filename: name }).runInContext(context);
  return module.exports;
}

function loadApi() {
  return loadModule('AgentTradeApi.js');
}

function loadPanel(api) {
  return loadModule('AgentTradePanel.js', { AgentTradeApi: api }, {
    cc: { isValid: (node) => !!node && !node.destroyed }
  });
}

function agent(overrides = {}) {
  return {
    agent_uid: '1001',
    nickname: '闪充一号',
    online_status: 'online',
    accepting_orders: true,
    can_accept: true,
    direction: 'inbound',
    ...overrides
  };
}

function response(agents) {
  return {
    code: 200,
    data: {
      agents,
      server_time: 1760000000,
      presence_ttl_seconds: 30
    }
  };
}

class FakeEventBus {
  constructor() {
    this.listeners = new Map();
    this.history = [];
    this.nextId = 1;
  }
  on(name, callback, target) {
    const handle = { name, id: this.nextId++, callback, target };
    this.listeners.set(handle.id, handle);
    this.history.push(handle);
    return handle;
  }
  off(handle) {
    this.listeners.delete(handle.id);
  }
  emit(name, payload) {
    for (const handle of [...this.listeners.values()]) {
      if (handle.name === name) {
        handle.callback.call(handle.target, payload);
      }
    }
  }
}

class FakeTimers {
  constructor() {
    this.nextId = 1;
    this.timeouts = new Map();
    this.intervals = new Map();
  }
  setTimeout(callback) {
    const id = this.nextId++;
    this.timeouts.set(id, callback);
    return id;
  }
  clearTimeout(id) {
    this.timeouts.delete(id);
  }
  setInterval(callback) {
    const id = this.nextId++;
    this.intervals.set(id, callback);
    return id;
  }
  clearInterval(id) {
    this.intervals.delete(id);
  }
  fireTimeouts() {
    const callbacks = [...this.timeouts.values()];
    this.timeouts.clear();
    callbacks.forEach((callback) => callback());
  }
  tickIntervals() {
    [...this.intervals.values()].forEach((callback) => callback());
  }
}

function createApiHarness() {
  const apiModule = loadApi();
  const bus = new FakeEventBus();
  const timers = new FakeTimers();
  const sent = [];
  const network = {
    send(name, payload, mask) {
      sent.push({ name, payload: plain(payload), mask });
      return true;
    }
  };
  const api = new apiModule.AgentTradeApi({
    network,
    eventBus: bus,
    owner: {},
    setTimeout: timers.setTimeout.bind(timers),
    clearTimeout: timers.clearTimeout.bind(timers),
    timeoutMs: 10000
  });
  return { apiModule, api, bus, timers, sent, network };
}

test('API uses the existing socket with inbound-only payload and adapts envelope response', () => {
  const h = createApiHarness();
  let result;
  h.api.fetchAgents((value) => { result = value; });
  assert.equal(h.sent.length, 1);
  assert.deepEqual(h.sent[0], {
    name: 'Msg_Hall_AgentTradeAgents',
    payload: { direction: 'inbound', request_id: h.sent[0].payload.request_id },
    mask: false
  });
  assert.match(h.sent[0].payload.request_id, /^agt_[a-z0-9]+_[a-z0-9]+_[a-z0-9]{2,8}$/);
  assert.equal('uid' in h.sent[0].payload, false);
  assert.equal('token' in h.sent[0].payload, false);
  h.bus.emit(h.apiModule.MESSAGE, signedFor(h, {
    event: h.apiModule.MESSAGE,
    data: response([agent(), agent({ agent_uid: 1002, nickname: null, online_status: 'offline', accepting_orders: false, can_accept: false })])
  }));
  assert.equal(result.ok, true);
  assert.equal(result.agents.length, 2);
  assert.equal(result.agents[0].agent_uid, '1001');
  assert.equal(result.agents[1].agent_uid, '1002');
  assert.equal(result.agents[1].nickname, '');
  assert.equal(result.serverTime, 1760000000);
  assert.equal(result.presenceTtlSeconds, 30);
  assert.equal(h.bus.listeners.size, 0);
  assert.equal(h.timers.timeouts.size, 0);
});

function signedFor(h, payload) {
  if (typeof payload.data === 'object' && payload.data !== null) {
    payload.data.request_id = h.sent[h.sent.length - 1].payload.request_id;
  } else {
    payload.request_id = h.sent[h.sent.length - 1].payload.request_id;
  }
  return payload;
}

test('API accepts direct outer data arrays, including JSON strings', () => {
  const { normalizeResponse } = loadApi();
  const list = [agent({ nickname: undefined })];
  const direct = normalizeResponse({ event: 'Msg_Hall_AgentTradeAgents', data: list }, undefined);
  assert.equal(direct.agents.length, 1);
  assert.equal(direct.serverTime, null);
  const wrapped = normalizeResponse(JSON.stringify({ code: 200, data: JSON.stringify(list) }), undefined);
  assert.equal(wrapped.agents[0].agent_uid, '1001');
  assert.equal(wrapped.presenceTtlSeconds, null);
});

test('API strictly rejects malformed agents, metadata and JSON', () => {
  const { normalizeResponse } = loadApi();
  const invalid = [
    '{bad json',
    response([agent({ direction: 'outbound' })]),
    response([agent({ online_status: 'busy' })]),
    response([agent({ accepting_orders: 'true' })]),
    response([agent({ can_accept: 1 })]),
    response([agent({ agent_uid: '' })]),
    response([agent(), agent({ nickname: 'duplicate' })]),
    { code: 200, data: { agents: [] } },
    { code: '200', data: { agents: [], server_time: 1, presence_ttl_seconds: 30 } },
    response([agent({ nickname: { text: 'unsafe' } })])
  ];
  invalid.forEach((payload) => {
    assert.throws(() => normalizeResponse(payload, undefined), (error) => error.code === 'INVALID_RESPONSE');
  });
});

test('API maps 401/403/404/503 and never retains a listener or timeout', () => {
  for (const code of [401, 403, 404, 503]) {
    const h = createApiHarness();
    let result;
    h.api.fetchAgents((value) => { result = value; });
    h.bus.emit(h.apiModule.MESSAGE, signedFor(h, { event: h.apiModule.MESSAGE, data: { code, data: {} } }));
    assert.equal(result.ok, false);
    assert.equal(result.code, code);
    assert.ok(result.message.length > 0);
    assert.equal(h.bus.listeners.size, 0);
    assert.equal(h.timers.timeouts.size, 0);
  }
});

test('API correlates responses by request_id even if the cancelled listener was reused', () => {
  const h = createApiHarness();
  const results = [];
  h.api.fetchAgents((value) => results.push(value));
  const firstHandler = h.bus.history[0];
  h.api.fetchAgents((value) => results.push(value));
  const firstPacket = { event: h.apiModule.MESSAGE, data: { ...response([]), request_id: h.sent[0].payload.request_id } };
  firstHandler.callback(firstPacket);
  h.bus.emit(h.apiModule.MESSAGE, firstPacket);
  assert.equal(results.length, 0);
  h.bus.emit(h.apiModule.MESSAGE, signedFor(h, { event: h.apiModule.MESSAGE, data: response([]) }));
  assert.equal(results.length, 1);
  assert.equal(results[0].ok, true);
});

test('API timeout and invalid JSON return errors exactly once', () => {
  const timeout = createApiHarness();
  const results = [];
  timeout.api.fetchAgents((value) => results.push(value));
  const staleHandler = timeout.bus.history[0];
  timeout.timers.fireTimeouts();
  staleHandler.callback({ event: timeout.apiModule.MESSAGE, data: response([]) });
  assert.equal(results.length, 1);
  assert.equal(results[0].code, 'TIMEOUT');

  const invalid = createApiHarness();
  let invalidResult;
  invalid.api.fetchAgents((value) => { invalidResult = value; });
  invalid.bus.emit(invalid.apiModule.MESSAGE, signedFor(invalid, { event: invalid.apiModule.MESSAGE, data: '{bad' }));
  assert.equal(invalidResult.ok, false);
  assert.equal(invalidResult.code, 'INVALID_RESPONSE');
});

test('API stale callbacks cannot settle a newer request', () => {
  const h = createApiHarness();
  const first = [];
  const second = [];
  h.api.fetchAgents((value) => first.push(value));
  const staleHandler = h.bus.history[0];
  h.api.fetchAgents((value) => second.push(value));
  staleHandler.callback({ event: h.apiModule.MESSAGE, data: response([agent({ agent_uid: 'old' })]) });
  h.bus.emit(h.apiModule.MESSAGE, signedFor({ sent: [h.sent[0]] }, { event: h.apiModule.MESSAGE, data: response([agent({ agent_uid: 'old' })]) }));
  assert.equal(first.length, 0);
  assert.equal(second.length, 0);
  h.bus.emit(h.apiModule.MESSAGE, signedFor(h, { event: h.apiModule.MESSAGE, data: response([agent({ agent_uid: 'new' })]) }));
  assert.equal(second.length, 1);
  assert.equal(second[0].agents[0].agent_uid, 'new');
});

class FakePanelApi {
  constructor() {
    this.callbacks = [];
    this.cancelCount = 0;
  }
  fetchAgents(callback) {
    this.callbacks.push(callback);
  }
  cancel() {
    this.cancelCount++;
  }
}

class FakeView {
  constructor() {
    this.bindCount = 0;
    this.states = [];
    this.visible = false;
    this.destroyCount = 0;
  }
  bind(handlers) {
    this.bindCount++;
    this.handlers = handlers;
  }
  render(state) {
    this.state = plain(state);
    this.states.push(this.state);
  }
  setVisible(visible) {
    this.visible = visible;
  }
  destroy() {
    this.destroyCount++;
  }
}

function createPanelHarness() {
  const apiModule = loadApi();
  const panelModule = loadPanel(apiModule);
  const api = new FakePanelApi();
  const view = new FakeView();
  const timers = new FakeTimers();
  const owner = { node: { active: true, activeInHierarchy: true, destroyed: false } };
  const panel = new panelModule.AgentTradePanel({
    api,
    view,
    owner,
    tabIndex: 2,
    setInterval: timers.setInterval.bind(timers),
    clearInterval: timers.clearInterval.bind(timers),
    refreshIntervalMs: 30000
  });
  panel.attach();
  return { panel, api, view, timers, owner, panelModule };
}

function ok(agents) {
  return { ok: true, agents };
}

test('panel hides paused rows and retains selectable accepting agents', () => {
  const h = createPanelHarness();
  assert.equal(h.panel.show(), true);
  h.api.callbacks[0](ok([
    agent({ agent_uid: 'online', nickname: '阿尔法' }),
    agent({ agent_uid: 'offline', nickname: '', online_status: 'offline', accepting_orders: false }),
    agent({ agent_uid: 'paused', nickname: '暂停代理', accepting_orders: false, can_accept: false })
  ]));
  const rows = h.view.state.rows;
  assert.equal(rows.length, 1);
  assert.deepEqual(rows.map((row) => [row.uid, row.selectable, row.presence]), [
    ['online', true, 'online']
  ]);
  assert.equal(h.view.state.totalCount,1);
  assert.equal(h.panel.select('offline'), false);
  assert.equal(h.panel.select('paused'), false);
  assert.equal(h.panel.select('online'), true);
  assert.equal(h.view.state.selectedUid, 'online');
  assert.equal(h.view.state.orderEnabled, false);
  assert.equal(h.view.state.orderHint, '订单能力待后续接入');
});

test('panel searches nickname and UID with safe empty states', () => {
  const h = createPanelHarness();
  h.panel.show();
  h.api.callbacks[0](ok([
    agent({ agent_uid: '9001', nickname: '晨光' }),
    agent({ agent_uid: '9002', nickname: '', online_status: 'offline' })
  ]));
  h.panel.setSearch('晨光');
  assert.deepEqual(h.view.state.rows.map((row) => row.uid), ['9001']);
  h.panel.setSearch('9002');
  assert.deepEqual(h.view.state.rows.map((row) => row.displayName), ['9002']);
  h.panel.setSearch('not-found');
  assert.equal(h.view.state.rows.length, 0);
  assert.equal(h.view.state.empty, true);
  h.panel.refresh();
  h.api.callbacks[1](ok([]));
  assert.equal(h.view.state.empty, true);
  assert.equal(h.view.state.totalCount, 0);
});

test('panel refreshes every 30 seconds only while visible and alive', () => {
  const h = createPanelHarness();
  h.panel.show();
  assert.equal(h.api.callbacks.length, 1);
  assert.equal(h.timers.intervals.size, 1);
  h.timers.tickIntervals();
  assert.equal(h.api.callbacks.length, 2);
  h.panel.hide();
  assert.equal(h.timers.intervals.size, 0);
  h.timers.tickIntervals();
  assert.equal(h.api.callbacks.length, 2);
  h.panel.show();
  assert.equal(h.api.callbacks.length, 3);
  h.owner.node.activeInHierarchy = false;
  h.timers.tickIntervals();
  assert.equal(h.api.callbacks.length, 3);
  assert.equal(h.timers.intervals.size, 0);
});

test('panel errors clear old agents and selection instead of showing stale cache', () => {
  const h = createPanelHarness();
  h.panel.show();
  h.api.callbacks[0](ok([agent({ agent_uid: 'cached' })]));
  h.panel.select('cached');
  h.panel.refresh();
  h.api.callbacks[1]({ ok: false, code: 503, message: '闪充服务繁忙，请稍后重试' });
  assert.equal(h.view.state.error, '闪充服务繁忙，请稍后重试');
  assert.equal(h.view.state.agents.length, 0);
  assert.equal(h.view.state.rows.length, 0);
  assert.equal(h.view.state.selectedUid, null);
  assert.equal(h.view.state.empty, false);
});

test('panel ignores late responses from superseded requests', () => {
  const h = createPanelHarness();
  h.panel.show();
  h.panel.refresh();
  h.api.callbacks[1](ok([agent({ agent_uid: 'new' })]));
  h.api.callbacks[0](ok([agent({ agent_uid: 'old' })]));
  assert.deepEqual(h.view.state.agents.map((item) => item.agent_uid), ['new']);
});

test('panel hide/destroy cancel work, clean timers and never process late callbacks', () => {
  const h = createPanelHarness();
  h.panel.attach();
  assert.equal(h.view.bindCount, 1);
  h.panel.show();
  const beforeHide = h.api.cancelCount;
  h.panel.hide();
  assert.ok(h.api.cancelCount > beforeHide);
  assert.equal(h.view.visible, false);
  assert.equal(h.timers.intervals.size, 0);
  h.api.callbacks[0](ok([agent({ agent_uid: 'late-hide' })]));
  assert.equal(h.view.state.agents.length, 0);

  h.panel.show();
  h.panel.destroy();
  const destroyedStateCount = h.view.states.length;
  h.api.callbacks[1](ok([agent({ agent_uid: 'late-destroy' })]));
  assert.equal(h.view.destroyCount, 1);
  assert.equal(h.timers.intervals.size, 0);
  assert.equal(h.view.states.length, destroyedStateCount);
  assert.equal(h.panel.refresh(), false);
});

test('panel does not start when its owner node is not alive', () => {
  const h = createPanelHarness();
  h.owner.node.destroyed = true;
  assert.equal(h.panel.show(), false);
  assert.equal(h.api.callbacks.length, 0);
  assert.equal(h.timers.intervals.size, 0);
});

test('official recharge DSList -> DS -> openURL static contract remains intact', () => {
  const recharge = fs.readFileSync(scriptPath('Recharge.js'), 'utf8');
  const events = fs.readFileSync(scriptPath('Events.js'), 'utf8');
  assert.match(events, /CHANNEL_LIST:\s*"Msg_Hall_DSList"/);
  assert.match(events, /CHANNEL_DATA:\s*"Msg_Hall_DS"/);
  assert.match(recharge, /gNetWork\.send\(\$Events\.GameEvent\.CHANNEL_LIST, \{\}, false\)/);
  assert.match(recharge, /gNetWork\.send\(\$Events\.GameEvent\.CHANNEL_DATA, e, true\)/);
  assert.match(recharge, /cc\.sys\.openURL\(t\)/);
  assert.match(recharge, /money:\s*this\.money/);
  assert.match(recharge, /type:\s*this\.officialPayTypes\[this\.officialTypeIndex\]/);
  assert.match(recharge, /code:\s*this\.code/);
  assert.match(recharge, /showRecord[\s\S]*gConfig\.layer\.record/);

  const additions = ['AgentTradeApi.js', 'AgentTradePanel.js']
    .map((name) => fs.readFileSync(scriptPath(name), 'utf8')).join('\n');
  for (const forbidden of ['Msg_Hall_DS', 'CHANNEL_DATA', 'openURL', 'XMLHttpRequest', 'gPlayer.getInfo', 'Http.js']) {
    assert.equal(additions.includes(forbidden), false, `flash recharge must not contain ${forbidden}`);
  }
  assert.match(additions, /order\.button\.interactable = false/);
  assert.match(additions, /amountEdit\.enabled = false/);
});

test('pending game catalog stays visible but cannot authorize a recharge',()=>{
 const api=loadApi();const parsed=api.normalizeResponse({event:'Msg_Hall_AgentTradeAgents',data:[agent({presence_pending:true})]});
 assert.equal(parsed.agents[0].presence_pending,true);assert.equal(api.isSelectable(parsed.agents[0]),false);
 assert.throws(()=>api.normalizeResponse({event:'Msg_Hall_AgentTradeAgents',data:[agent({presence_pending:"yes"})]}));
});

test('show restores an externally hidden panel without issuing another directory request',()=>{
 const h=createPanelHarness();h.panel.show();const calls=h.api.callbacks.length,cancelled=h.api.cancelCount;
 h.view.visible=false;h.panel.show();assert.equal(h.view.visible,true);assert.equal(h.api.callbacks.length,calls);assert.equal(h.api.cancelCount,cancelled);
 assert.match(loadApi().errorMessage(409),/刷新/);
});

test('only accepting agents remain visible and offline accepting can create orders', () => {
  const h = createPanelHarness(); h.panel.show();
  h.api.callbacks[0](ok([
    agent({agent_uid:'paused',accepting_orders:false,can_accept:false}),
    agent({agent_uid:'888888',online_status:'offline',accepting_orders:true,can_accept:false}),
    agent({agent_uid:'ready',online_status:'online',accepting_orders:true,can_accept:true})
  ]));
  const rows=h.view.state.rows;
  assert.deepEqual(rows.map(r=>r.uid),['888888','ready']);
  assert.equal(rows[0].acceptingText,'接单中');
  assert.equal(rows[0].selectable,true);
  assert.match(rows[0].statusText,/离线.*接单中/);
  assert.equal(h.panel.select('888888'),true);assert.equal(h.view.state.totalCount,2);
  h.panel.setSearch('paused');assert.equal(h.view.state.rows.length,0);assert.equal(h.view.state.totalCount,2);
});


test('first directory request waits for socket authentication and cancellation stops retry', () => {
  const h = createApiHarness();
  const ws = { readyState: 1 };
  h.network.socket = { _socket: { _ws: ws } };
  h.network._kgAuthenticatedSocket = null;
  h.api.fetchAgents(() => {});
  assert.equal(h.sent.length, 0);
  h.network._kgAuthenticatedSocket = ws;
  const [retryId, retry] = [...h.timers.timeouts.entries()][1];
  h.timers.timeouts.delete(retryId);
  retry();
  assert.equal(h.sent.length, 1);
  h.api.cancel();
  retry();
  assert.equal(h.sent.length, 1);
  assert.equal(h.timers.timeouts.size, 0);
});
