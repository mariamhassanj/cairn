// New firm lists: kind, group, extra tag on a parent list, the parent rule, the map band.
const { setup } = require('./harness');
const H = setup(); const { w, d, nav, sleep, ok, store, finish, errors } = H;
const fire = (el, ev) => el.dispatchEvent(new w.Event(ev, { bubbles: true }));
const info = () => (store.meta.get('categoryInfo') || { info: {} }).info; const P = 'Ranked200', LD = 'Ranked200: L&D';
async function create(name, kind, group, parent) {
  nav('import'); await sleep(400); const inp = d.getElementById('oneNewCatInput'), msg = d.getElementById('oneNewCatMsg');
  inp.value = name; d.getElementById('oneNewCatBtn').click(); await sleep(200);
  msg.querySelector('[data-newcat-kind][value="' + kind + '"]').click(); await sleep(50);
  if (group) msg.querySelector('[data-newcat-group]').value = group; if (parent) msg.querySelector('[data-newcat-parent]').value = parent;
  msg.querySelector('[data-newcat-yes]').click(); await sleep(800);
}
(async () => {
  await sleep(1500);
  nav('import'); await sleep(400); d.getElementById('oneNewCatInput').value = P; d.getElementById('oneNewCatBtn').click(); await sleep(200);
  ok(d.getElementById('oneNewCatMsg').querySelector('[data-newcat-yes]').disabled === true && /What kind of list is it\?/.test(d.getElementById('oneNewCatMsg').textContent), 'creating a category asks what kind of list it is, and Create is disabled until you choose');
  d.getElementById('oneNewCatMsg').querySelector('[data-newcat-kind][value="law"]').click(); d.getElementById('oneNewCatMsg').querySelector('[data-newcat-group]').value = 'Ranked200'; d.getElementById('oneNewCatMsg').querySelector('[data-newcat-yes]').click(); await sleep(800);
  await create(LD, 'law', 'Ranked200', P);
  ok(info()[P].kind === 'law' && info()[P].group === 'Ranked200' && info()[LD].parent === P, 'saved: Ranked200 is a core list in its group and Ranked200: L&D is an extra tag on it');
  nav('import'); await sleep(400); d.getElementById('oneClearBtn').click(); await sleep(200); const box = n => d.querySelector('[data-one-cat="' + n + '"]');
  box(LD).checked = true; fire(box(LD), 'change'); ok(box(P).checked, 'ticking the extra tag ticks its parent');
  box(P).checked = false; fire(box(P), 'change'); ok(box(P).checked, 'the parent cannot be unticked while its extra tag is ticked');
  d.getElementById('oneEmail').value = 'amy@ranked-test.com'; d.getElementById('oneName').value = 'Amy'; d.querySelector('input[name="oneSeg"][value="Untagged"]').checked = true; d.getElementById('oneCheck').click(); await sleep(900);
  ok(/must be B2B or B2C/.test(d.getElementById('oneResult').textContent), 'a core list refuses Untagged');
  d.querySelector('input[name="oneSeg"][value="B2B"]').checked = true; d.getElementById('oneCheck').click(); await sleep(900); d.getElementById('oneConfirm').click(); await sleep(2800);
  const c = store.contacts.get('amy@ranked-test.com'); ok(c && c.categories.slice().sort().join() === [P, LD].sort().join() && c.categoryMeta[P].segment === 'B2B', 'saved with both tags, B2B');
  store.contacts.set('seed@seedfirm.com', { email: 'seed@seedfirm.com', firstName: 'S', firmDomain: 'seedfirm.com', status: 'active', categories: ['General Firms'], categoryMeta: { 'General Firms': { segment: 'B2B', dateAdded: 1 } }, createdAt: 1 });
  nav('dashboard'); await sleep(5000); const svg = d.querySelector('svg.lawmap');
  ok(svg && svg.textContent.includes('Ranked200') && /extra tag on Ranked200/.test(svg.textContent), 'the Dashboard map has an Ranked200 band with the extra tag shown');
  ok(errors.length === 0, 'no script errors ' + errors.slice(0, 2).join('|'));
  finish();
})().catch(e => { console.log('ERROR', e); process.exit(1); });
