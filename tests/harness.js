// Test harness: loads src/index.html in jsdom with an in-memory stand-in for the Claude artifact runtime.
// The stand-in database behaves like the real one where it matters: update() merges nested maps, set() replaces,
// and onSnapshot listeners are told when a document changes. Downloads are captured in `saved`.
// Connectors (Google Drive / Calendar) are not available in tests and fail cleanly.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));

function setup(opts) {
  opts = opts || {};
  const page = process.env.PAGE || path.join(__dirname, '..', 'src', 'index.html');
  const html = fs.readFileSync(page, 'utf8').replace(/<script src="[^"]*"><\/script>/g, '');
  const store = { contacts: new Map(), changelog: new Map(), meta: new Map(), presets: new Map() };
  const saved = []; const errors = [];
  if (opts.clients) store.meta.set('clientDomains', { domains: opts.clients.slice() });
  const coll = n => { if (!store[n]) store[n] = new Map(); return store[n]; };
  const merge = (a, b) => {
    const o = Object.assign({}, a);
    Object.keys(b).forEach(k => {
      o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? merge(o[k], b[k]) : clone(b[k]);
    });
    return o;
  };
  const L = {};
  const notify = (n, id) => {
    (L[n + '/' + id] || []).forEach(cb => cb({ exists: coll(n).has(id), id, data: () => clone(coll(n).get(id)) }));
    (L[n + '/*'] || []).forEach(f => f());
  };
  const docRef = (n, id) => ({
    id,
    get: async () => { const m = coll(n); return { exists: m.has(id), id, data: () => clone(m.get(id)) }; },
    set: async d => { coll(n).set(id, clone(d)); notify(n, id); },
    update: async d => { const m = coll(n); if (!m.has(id)) throw new Error('missing'); m.set(id, merge(m.get(id), d)); notify(n, id); },
    delete: async () => { coll(n).delete(id); notify(n, id); },
    onSnapshot: cb => { (L[n + '/' + id] = L[n + '/' + id] || []).push(cb); setTimeout(() => cb({ exists: coll(n).has(id), id, data: () => clone(coll(n).get(id)) }), 0); }
  });
  const query = (n, conds, ord, lim) => ({
    where: (f, op, v) => query(n, conds.concat([[f, op, v]]), ord, lim),
    orderBy: (f, d) => query(n, conds, [f, d], lim),
    limit: k => query(n, conds, ord, k),
    get: async () => {
      let rows = [...coll(n).entries()].map(([id, d]) => ({ id, d }));
      conds.forEach(([f, op, v]) => {
        rows = rows.filter(({ d, id }) => {
          const x = f === 'email' && d[f] == null ? id : d[f];
          if (op === '==') return x === v;
          if (op === '>') return x > v;
          if (op === 'in') return v.includes(x);
          if (op === 'array-contains') return (x || []).includes(v);
          return true;
        });
      });
      const key = ord ? ord[0] : 'email', dir = ord && ord[1] === 'desc' ? -1 : 1;
      rows.sort((a, b) => ((a.d[key] ?? a.id) > (b.d[key] ?? b.id) ? 1 : -1) * dir);
      if (lim) rows = rows.slice(0, lim);
      const docs = rows.map(({ id, d }) => ({ id, data: () => clone(d) }));
      return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) };
    },
    onSnapshot: cb => { const run = () => query(n, conds, ord, lim).get().then(cb); (L[n + '/*'] = L[n + '/*'] || []).push(run); run(); }
  });
  const db = { collection: n => Object.assign(query(n, [], null, 0), { doc: id => docRef(n, id) }), doc: p => { const [c, id] = p.split('/'); return docRef(c, id); } };

  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/',
    beforeParse(w) {
      w.eval(fs.readFileSync(require.resolve('papaparse/papaparse.min.js'), 'utf8'));
      w.XLSX = XLSX; w.Blob = Blob;
      w.matchMedia = () => ({ matches: false, addListener() {}, addEventListener() {} });
      const unavailable = new Proxy({}, { get: (t, k) => k === 'then' ? undefined : async () => { throw new Error('not available in tests'); } });
      w.claude = { use: async n => n === 'db' ? db : n === 'downloads' ? { save: async o => { saved.push(o); } } : unavailable };
      w.addEventListener('error', e => errors.push(e.message));
      w.alert = () => {}; w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    }
  });
  const w = dom.window, d = w.document;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const nav = t => { const b = [...d.querySelectorAll('#tabs button')].find(x => x.getAttribute('data-tab') === t); b.click(); };
  const pane = () => d.getElementById('main') || d.body;
  let fails = 0;
  const ok = (c, m) => { if (c) console.log('PASS', m); else { fails++; console.log('FAIL', m); } };
  const finish = () => { console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0); };
  return { w, d, db, store, saved, errors, sleep, nav, pane, ok, finish };
}

module.exports = { setup };
