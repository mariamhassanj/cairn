// Presets: ready-made ones, load, save your own (filters only), use, delete, restore a ready-made one.
const { setup } = require('./harness');
const H = setup(); const { w, d, nav, pane, sleep, ok, store, finish, errors } = H;
const fire = (el, ev) => el.dispatchEvent(new w.Event(ev, { bubbles: true }));
const mk = (email, cats, seg) => { const m = {}; cats.forEach((c, i) => { m[c] = { segment: seg, dateAdded: 100 + i }; }); store.contacts.set(email, { email, firstName: email.split('@')[0], firmDomain: email.split('@')[1], status: 'active', categories: cats, categoryMeta: m, createdAt: 5 }); };
const row = n => [...pane().querySelectorAll('details.preset-row')].find(r => r.querySelector('.pr-name').textContent === n);
(async () => {
  await sleep(1500);
  mk('g1@a.com', ['General Firms'], 'B2B'); mk('c1@c.com', ['Consulting'], 'B2B');
  nav('lists'); await sleep(900); const names = [...pane().querySelectorAll('details.preset-row .pr-name')].map(x => x.textContent);
  ok(names.length >= 8 && ['Campaign A outreach', 'Campaign A outreach without Priority', 'Campaign B outreach', 'Vertical B outreach', 'Vertical A outreach'].every(n => names.includes(n)), 'the ready-made presets include the campaign presets: ' + names.join(' | '));
  const bar = pane().querySelector('details.preset-bar');
  ok(bar.open === false && !!d.getElementById('genListsBtn') && !d.getElementById('genListsBtn').closest('details'), 'the Presets bar is closed by default and the Generate button is outside it');
  row('Campaign A outreach').querySelector('[data-preset-load]').click(); await sleep(600);
  ok([...pane().querySelectorAll('#listCats input:checked')].map(i => i.value).sort().join() === 'General Firms,Team Leads,Vertical A' && d.getElementById('listSegment').value === 'B2B' && /3 selected/.test(d.getElementById('listCatsSummary').textContent), 'Load the filters only sets Campaign A’s categories and B2B, and the Categories dropdown says so');
  [...pane().querySelectorAll('#listCats input')].forEach(i => { i.checked = i.value === 'Consulting'; fire(i, 'change'); });
  d.getElementById('presetSaveOpenBtn').click(); await sleep(200); d.getElementById('presetName').value = 'My consulting list'; d.getElementById('presetNote').value = 'note'; d.getElementById('presetSaveBtn').click(); await sleep(1500);
  ok(!!row('My consulting list') && [...store.presets.values()].some(p => p.name === 'My consulting list' && p.categories.join() === 'Consulting' && !('emails' in p)), 'a preset you save is stored as filters only, and listed under Your presets');
  d.getElementById('presetSaveOpenBtn').click(); await sleep(150); if (!d.getElementById('presetName')) { d.getElementById('presetSaveOpenBtn').click(); await sleep(150); }
  d.getElementById('presetName').value = 'my consulting list'; d.getElementById('presetSaveBtn').click(); await sleep(800);
  ok(/already exists/.test(d.getElementById('presetSaveMsg').textContent), 'a duplicate name is refused');
  row('My consulting list').querySelector('[data-preset-use]').click(); await sleep(4000);
  ok(/Built from the preset/.test(pane().textContent), 'Use this preset sets the filters and builds the lists from the live ledger');
  nav('lists'); await sleep(600); row('My consulting list').querySelector('[data-preset-delete]').click(); await sleep(200); row('My consulting list').querySelector('[data-pc-yes]').click(); await sleep(1200);
  ok(!row('My consulting list') && ![...store.presets.values()].some(p => p.name === 'My consulting list'), 'Delete asks first, then removes your preset');
  row('Campaign A outreach without Priority').querySelector('[data-preset-delete]').click(); await sleep(200);
  ok(/Remove this ready-made preset/.test(row('Campaign A outreach without Priority').textContent), 'deleting a ready-made preset asks first');
  row('Campaign A outreach without Priority').querySelector('[data-pc-yes]').click(); await sleep(1500);
  ok(!row('Campaign A outreach without Priority') && !!pane().querySelector('[data-preset-restore]') && (store.meta.get('presetPrefs') || {}).hidden.includes('b-gen-nomso'), 'it is removed and a Restore button appears');
  pane().querySelector('[data-preset-restore]').click(); await sleep(1500); ok(!!row('Campaign A outreach without Priority'), 'Restore brings it back');
  ok(errors.length === 0, 'no script errors ' + errors.slice(0, 2).join('|'));
  finish();
})().catch(e => { console.log('ERROR', e); process.exit(1); });
