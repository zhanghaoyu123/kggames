// Shared policy for the Creator 2.4.3 Android light client.
exports.isEnabled = function (config, sys) {
  return !!config.isHotupdate && !!sys.isNative && !sys.isBrowser && (sys.os === sys.OS_ANDROID || sys.os === sys.OS_IOS);
};
exports.isVersion = function (value) {
  return typeof value === 'string' && /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(value);
};
exports.compareVersions = function (left, right) {
  if (!exports.isVersion(left) || !exports.isVersion(right)) throw new Error('Invalid numeric semantic version');
  var a = left.split('.'), b = right.split('.');
  for (var i = 0; i < 3; i++) {
    if (a[i].length !== b[i].length) return a[i].length > b[i].length ? 1 : -1;
    if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  }
  return 0;
};
exports.bundleNames = function (config) {
  return ['Main'].concat(Object.keys(config.games_bundle).filter(function (name) {
    return config.games_bundle[name].inType === config.game_in_type.down;
  }));
};
exports.validateEdition = function (edition, config) {
  var meta = edition && edition._meta;
  if (!meta || meta.schemaVersion !== 1 || meta.platform !== 'android' ||
      meta.variant !== config.lightVariant || meta.runtime !== config.lightRuntime ||
      typeof meta.releaseId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(meta.releaseId) || meta.releaseId.indexOf('..') !== -1) {
    throw new Error('Invalid light update release metadata');
  }
  var names = exports.bundleNames(config);
  Object.keys(edition).forEach(function (name) {
    if (name !== '_meta' && names.indexOf(name) === -1) throw new Error('Unknown light bundle: ' + name);
  });
  names.forEach(function (name) {
    if (!exports.isVersion(edition[name])) throw new Error('Missing or invalid bundle version: ' + name);
  });
  return edition;
};
exports.releaseBase = function (edition, config) {
  exports.validateEdition(edition, config);
  return config.server.hotUpd.replace(/\/+$/, '') + '/releases/' + edition._meta.releaseId + '/';
};
exports.bundlePath = function (name, files) {
  return files.getWritablePath().replace(/[\\/]+$/, '') + '/' + name;
};
exports.readManifest = function (name, files) {
  try {
    var manifest = JSON.parse(files.getStringFromFile(exports.bundlePath(name, files) + '/project.manifest'));
    return exports.isVersion(manifest.version) && manifest.assets && typeof manifest.assets === 'object' ? manifest : null;
  } catch (_) { return null; }
};
exports.hasPayload = function (name, files) {
  var folder = exports.bundlePath(name, files) + '/', manifest = exports.readManifest(name, files);
  if (!manifest) return false;
  var keys = Object.keys(manifest.assets);
  if (!keys.length || !keys.every(function (key) {
    return key.indexOf('..') === -1 && !/^[\\/]|:/.test(key) && files.isFileExist(folder + key);
  })) return false;
  return (name === 'Main' && files.isFileExist(folder + 'main.js')) || (name !== 'Main' && files.isFileExist(folder + 'config.light.json') && files.isFileExist(folder + 'index.light.js'));
};
exports.needsDownload = function (name, installed, remote, files, builtin, config) {
  if (name === 'Main' && typeof cc !== 'undefined' && cc.sys && cc.sys.os === cc.sys.OS_IOS) return false;
  if (!exports.isVersion(remote)) return true;
  var manifest = exports.readManifest(name, files);
  if (name === 'Main' && !exports.hasPayload(name, files)) return exports.compareVersions(remote, builtin || '0.0.4') > 0;
  if (!exports.hasPayload(name, files)) return true;
  if (name === 'Main') {
    try {
      var marker = JSON.parse(files.getStringFromFile(exports.bundlePath(name, files) + '/.kg-ready.json'));
      if (!marker.complete || marker.version !== manifest.version || marker.variant !== config.lightVariant || marker.runtime !== config.lightRuntime) return true;
    } catch (_) { return true; }
  }
  return exports.compareVersions(remote, manifest.version) > 0;
};

exports.validResourceOrigin = function (origin, variant) {
  if (typeof origin !== 'string' || origin.length > 2048 || /[\\\s?#]/.test(origin)) return false;
  var match = /^(https?):\/\/([^/]+)(\/.*)$/i.exec(origin);
  if (!match || match[2].indexOf('@') !== -1 || !/^\/[A-Za-z0-9._~!$&'()*+,;=:@%\/-]*$/.test(match[3])) return false;
  var authority = /^(\[[0-9a-fA-F:]+\]|[a-zA-Z0-9.-]+)(?::([0-9]{1,5}))?$/.exec(match[2]);
  if (!authority || (authority[2] && (+authority[2] < 1 || +authority[2] > 65535))) return false;
  if (authority[1][0] !== '[' && !authority[1].split('.').every(function (label) {
    return /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label);
  })) return false;
  var decoded;
  try { decoded = decodeURIComponent(match[3]); } catch (_) { return false; }
  if (/[\u0000-\u0020\u007f\\?#]/.test(decoded) || decoded.split('/').some(function (part) { return part === '.' || part === '..'; })) return false;
  return match[3].slice(-(variant.length + 2)) === '/' + variant + '/';
};

exports.mainRejectionPath = function (files) { return files.getWritablePath().replace(/[\\/]+$/, '') + '/kg-main-rejected.json'; };
exports.readMainRejection = function (files, config) {
  try {
    var marker = JSON.parse(files.getStringFromFile(exports.mainRejectionPath(files)));
    return marker.variant === config.lightVariant && marker.runtime === config.lightRuntime && exports.isVersion(marker.version) ? marker : null;
  } catch (_) { return null; }
};
