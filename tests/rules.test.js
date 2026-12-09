// Core ledger rules: a current client is a whole firm, and the Priority filter works on firms, not people.
const { setup } = require('./harness'); const P = require('papaparse');
const H = setup({ clients: ['existing-client.com'] }); const { w, d, nav, pane, sleep, ok, store, saved, finish, errors } = H;
const fire = (el, ev) => el.dispatchEvent(new w.Event(ev, { bubbles: true }));
const mk = (email, cats, seg, extra) => { const m = {}; cats.forEach((c, i) => { m[c] = { segment: seg, dateAdded: 100 + i }; if (c === 'Priority') m[c].vertical = cats.includes('Vertical B') ? 'PI' : 'ID'; }); store.contacts.set(email, Object.assign({ email, firstName: email.split('@')[0], firmDomain: email.split('@')[1], status: 'active', categories: cats, categoryMeta: m, createdAt: 1 }, extra || {})); };
const g = e => store.contacts.get(e); const logs = t => [...store.changelog.values()].filter(e => e.type === t).sort((a, b) => b.at - a.at);
const clients = () => (store.meta.get('clientDomains') || { domains: [] }).domains; const CT = 'Current Client';
(async () => {
  await sleep(1500);
  await H.db.doc('meta/categories').set({ names: ['General Firms', 'Mid-size Firms', 'Team Leads', 'Vertical A', 'Vertical B', 'Consulting', 'Priority', 'Newsletter List', 'Current Client'] }); await sleep(400);
  // adding a client domain makes the whole firm a client
  mk('c0@cl-new.com', ['General Firms'], 'B2B'); mk('c1@cl-new.com', ['General Firms'], 'B2B'); mk('c2@cl-new.com', ['Consulting'], 'B2B', { status: 'do_not_email', dnelReason: 'Unsubscribed', dnelDate: 5 });
  nav('dnel'); await sleep(500); d.getElementById('newClientDomainInput').value = 'cl-new.com'; d.getElementById('addClientDomainBtn').click(); await sleep(1500);
  const box = d.getElementById('clientDomainMsg');
  ok(/has 3 contacts/.test(box.textContent) && /block the 2 active contacts/.test(box.textContent) && g('c0@cl-new.com').status === 'active', 'adding a client domain says who will be blocked and tagged, and changes nothing yet');
  box.querySelector('[data-cf-yes]').click(); await sleep(4000);
  ok(clients().includes('cl-new.com') && ['c0', 'c1', 'c2'].every(n => g(n + '@cl-new.com').status === 'do_not_email' && g(n + '@cl-new.com').categories.includes(CT)), 'confirming: domain on the list, everyone blocked and tagged Current Client');
  const lg = logs('client_firm_add')[0]; ok(lg && lg.verify.ok && lg.delta.activeToDnel === 2, 'one logged change whose totals reconcile');
  // the block form: ticking Current Client makes it the whole firm
  mk('b0@cl-form.com', ['General Firms'], 'B2B'); mk('b1@cl-form.com', ['General Firms'], 'B2B');
  nav('dnel'); await sleep(500); d.getElementById('dnelEmail').value = 'b0@cl-form.com'; d.getElementById('dnelLookupBtn').click(); await sleep(1000);
  const cc = d.querySelector('[data-dnel-tag="Current Client"]'); cc.checked = true; fire(cc, 'change');
  ok(/whole firm/.test(d.getElementById('dnelClientHint').textContent) && d.getElementById('dnelWholeFirm').disabled, 'ticking Current Client in the block form says it is the whole firm');
  d.getElementById('confirmDnelBtn').click(); await sleep(4000);
  ok(clients().includes('cl-form.com') && g('b1@cl-form.com').status === 'do_not_email' && g('b1@cl-form.com').categories.includes(CT), 'the colleague is blocked and tagged too');
  // one client person cannot be taken off
  nav('dnel'); await sleep(500); d.getElementById('dnelEmail').value = 'c0@cl-new.com'; d.getElementById('dnelLookupBtn').click(); await sleep(1000);
  ok(!d.getElementById('dnelRemoveConfirm') && /whole firm stays on do-not-email/.test(d.getElementById('dnelLookupResult').textContent), 'a client person has no Take off button, and the page says why');
  // the Priority filter on Generate / view lists works on firms
  mk('mso1@firm-x.com', ['General Firms', 'Vertical A', 'Priority'], 'B2B'); mk('gen1@firm-x.com', ['General Firms'], 'B2B'); mk('gen2@firm-y.com', ['General Firms'], 'B2B'); mk('mid1@firm-z.com', ['General Firms', 'Mid-size Firms'], 'B2B');
  const run = async mso => {
    nav('lists'); await sleep(500);
    [...pane().querySelectorAll('#listCats input')].forEach(i => { i.checked = i.value === 'General Firms'; fire(i, 'change'); });
    d.getElementById('listSegment').value = 'B2B'; d.getElementById('listMso').value = mso; d.getElementById('genListsBtn').click(); await sleep(3500);
    saved.length = 0; for (const b of [...pane().querySelectorAll('button')].filter(x => /Export all \(\.csv\)/.test(x.textContent))) b.click(); await sleep(800);
    const out = []; saved.forEach(s => P.parse(String(s.data).replace(/^﻿/, ''), { header: true, skipEmptyLines: true }).data.forEach(r => String(r.Email || '').split(/;\s*/).filter(Boolean).forEach(e => out.push(e.trim().toLowerCase())))); return new Set(out);
  };
  let e1 = await run('excludeFirm');
  ok(!e1.has('gen1@firm-x.com') && !e1.has('mso1@firm-x.com') && e1.has('gen2@firm-y.com') && e1.has('mid1@firm-z.com'), 'Exclude Priority firms removes the untagged colleague at a Priority firm as well: ' + [...e1].join(', '));
  e1 = await run('onlyFirm'); ok(e1.has('gen1@firm-x.com') && e1.has('mso1@firm-x.com') && !e1.has('gen2@firm-y.com'), 'Only Priority firms keeps everyone at the Priority firm and nobody else');
  ok([...pane().querySelectorAll('#listMso option')].map(o => o.value).join() === 'any,onlyFirm,excludeFirm', 'the Priority filter has exactly three choices');
  ok(errors.length === 0, 'no script errors ' + errors.slice(0, 2).join('|'));
  finish();
})().catch(e => { console.log('ERROR', e); process.exit(1); });
