// The page loads, connects to the stand-in database, and every tab opens without errors.
const { setup } = require('./harness');
const H = setup(); const { d, sleep, ok, nav, finish, errors, store } = H;
(async () => {
  await sleep(1500);
  ok(/connected/.test(d.getElementById('status') ? d.getElementById('status').textContent : d.body.textContent), 'the page loads and connects to the stand-in ledger');
  store.contacts.set('x@y.com', { email: 'x@y.com', firstName: 'X', firmDomain: 'y.com', status: 'active', categories: ['General Firms'], categoryMeta: { 'General Firms': { segment: 'B2B', dateAdded: 1 } }, createdAt: 1 });
  const tabs = [...d.querySelectorAll('#tabs button')].map(b => b.getAttribute('data-tab')); const bad = [];
  for (const t of tabs) { const before = errors.length; try { nav(t); await sleep(500); } catch (e) { bad.push(t + ': ' + e.message); } if (errors.length > before) bad.push(t + ': ' + errors.slice(before).join('|')); }
  ok(tabs.length >= 13 && bad.length === 0, 'every tab (' + tabs.length + ') opens without errors: ' + (bad.join(' ; ') || tabs.join(', ')));
  nav('dashboard'); await sleep(2500); ok(!!d.getElementById('lawMapBox'), 'the dashboard draws the firm map');
  nav('lists'); await sleep(600); ok(!!d.getElementById('listCatsDrop') && !!d.getElementById('genListsBtn'), 'Generate / view lists draws with its Categories dropdown');
  nav('import'); await sleep(400); ok(!!d.getElementById('siWrap') && !!d.getElementById('csvFile'), 'Import contacts has the CSV import and the Import with instructions section');
  ok(errors.length === 0, 'no script errors ' + errors.slice(0, 2).join('|'));
  finish();
})().catch(e => { console.log('ERROR', e); process.exit(1); });
