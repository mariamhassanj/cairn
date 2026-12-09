// A stand-in for the Claude artifact runtime (window.claude.use), for running Cairn
// in an ordinary browser during development. It is NOT used on claude.ai.
//
// - db:        an in-browser database kept in localStorage ("cairn-dev-db"), with the same
//              calls Cairn uses: collection/doc, where/orderBy/limit, get/set/update/delete,
//              onSnapshot. update() merges nested maps; set() replaces.
// - downloads: save({ filename, data, mimeType }) downloads the file through the browser.
// - mcp, assets: not available locally; calls fail with a clear message, and Cairn shows
//              its normal "couldn't reach Google" handling.
//
// Reset the local data with:  localStorage.removeItem('cairn-dev-db'); location.reload();
(function () {
  var KEY = 'cairn-dev-db';
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { state = {}; }
  var persist = function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('[mock] could not save to localStorage', e); } };
  var coll = function (n) { return (state[n] = state[n] || {}); };
  var isMap = function (x) { return x && typeof x === 'object' && !Array.isArray(x); };
  var merge = function (a, b) {
    var o = Object.assign({}, a);
    Object.keys(b).forEach(function (k) { o[k] = isMap(b[k]) && isMap(o[k]) ? merge(o[k], b[k]) : clone(b[k]); });
    return o;
  };
  var L = {};
  var snap = function (n, id) { var m = coll(n); return { exists: id in m, id: id, data: function () { return clone(m[id]); } }; };
  var notify = function (n, id) {
    persist();
    (L[n + '/' + id] || []).forEach(function (cb) { cb(snap(n, id)); });
    (L[n + '/*'] || []).forEach(function (f) { f(); });
  };
  var docRef = function (n, id) {
    return {
      id: id,
      get: async function () { return snap(n, id); },
      set: async function (d) { coll(n)[id] = clone(d); notify(n, id); },
      update: async function (d) { var m = coll(n); if (!(id in m)) throw new Error('No document ' + n + '/' + id); m[id] = merge(m[id], d); notify(n, id); },
      delete: async function () { delete coll(n)[id]; notify(n, id); },
      onSnapshot: function (cb) { (L[n + '/' + id] = L[n + '/' + id] || []).push(cb); setTimeout(function () { cb(snap(n, id)); }, 0); return function () {}; }
    };
  };
  var query = function (n, conds, ord, lim) {
    return {
      where: function (f, op, v) { return query(n, conds.concat([[f, op, v]]), ord, lim); },
      orderBy: function (f, dir) { return query(n, conds, [f, dir], lim); },
      limit: function (k) { return query(n, conds, ord, k); },
      get: async function () {
        var m = coll(n);
        var rows = Object.keys(m).map(function (id) { return { id: id, d: m[id] }; });
        conds.forEach(function (c) {
          rows = rows.filter(function (r) {
            var x = c[0] === 'email' && r.d[c[0]] == null ? r.id : r.d[c[0]];
            if (c[1] === '==') return x === c[2];
            if (c[1] === '!=') return x !== c[2];
            if (c[1] === '>') return x > c[2];
            if (c[1] === '>=') return x >= c[2];
            if (c[1] === '<') return x < c[2];
            if (c[1] === '<=') return x <= c[2];
            if (c[1] === 'in') return c[2].indexOf(x) >= 0;
            if (c[1] === 'array-contains') return (x || []).indexOf(c[2]) >= 0;
            return true;
          });
        });
        var key = ord ? ord[0] : 'email', sign = ord && ord[1] === 'desc' ? -1 : 1;
        rows.sort(function (a, b) { var x = a.d[key] != null ? a.d[key] : a.id, y = b.d[key] != null ? b.d[key] : b.id; return (x > y ? 1 : x < y ? -1 : 0) * sign; });
        if (lim) rows = rows.slice(0, lim);
        var docs = rows.map(function (r) { return { id: r.id, data: function () { return clone(r.d); } }; });
        return { docs: docs, size: docs.length, empty: !docs.length, forEach: function (f) { docs.forEach(f); } };
      },
      onSnapshot: function (cb) { var run = function () { query(n, conds, ord, lim).get().then(cb); }; (L[n + '/*'] = L[n + '/*'] || []).push(run); run(); return function () {}; }
    };
  };
  var db = {
    collection: function (n) { return Object.assign(query(n, [], null, 0), { doc: function (id) { return docRef(n, id); } }); },
    doc: function (p) { var i = p.indexOf('/'); return docRef(p.slice(0, i), p.slice(i + 1)); }
  };
  var downloads = {
    save: async function (o) {
      var blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: o.mimeType || 'application/octet-stream' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = o.filename || 'download';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
  };
  var unavailable = new Proxy({}, {
    get: function (t, k) { return k === 'then' ? undefined : async function () { throw new Error('Not available in the local preview (Google connectors only work on claude.ai)'); }; }
  });
  window.claude = window.claude || {};
  window.claude.use = async function (name) { return name === 'db' ? db : name === 'downloads' ? downloads : unavailable; };
  console.info('[mock] Claude runtime stand-in loaded. Data is kept in localStorage["' + KEY + '"].');
})();
