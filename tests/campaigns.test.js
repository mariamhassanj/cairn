// The campaign presets select exactly the right people, and the Dashboard shows the campaign charts with live counts.
const { setup } = require('./harness'); const P = require('papaparse');
const H = setup(); const { w, d, nav, pane, sleep, ok, store, saved, finish, errors } = H;
const mk = (email, cats, seg, vert) => { const m = {}; cats.forEach((c, i) => { m[c] = { segment: seg, dateAdded: 100 + i }; if (c === 'Priority') m[c].vertical = vert; }); store.contacts.set(email, { email, firstName: email.split('@')[0], firmDomain: email.split('@')[1], status: 'active', categories: cats, categoryMeta: m, createdAt: 5 }); };
const emails = async () => { saved.length = 0; for (const b of [...pane().querySelectorAll('button')].filter(x => /Export all \(\.csv\)/.test(x.textContent))) b.click(); await sleep(900); const out = []; saved.forEach(s => P.parse(String(s.data).replace(/^﻿/, ''), { header: true, skipEmptyLines: true }).data.forEach(r => String(r.Email || '').split(/;\s*/).filter(Boolean).forEach(e => out.push(e.trim().toLowerCase())))); return new Set(out); };
const run = async name => { nav('lists'); await sleep(600); const row = [...pane().querySelectorAll('details.preset-row')].find(r => r.querySelector('.pr-name').textContent === name); row.querySelector('[data-preset-use]').click(); await sleep(5000); return emails(); };
(async () => {
  await sleep(1500);
  mk('gen.b2b@g1.com', ['General Firms'], 'B2B'); mk('gen.b2c@g2.com', ['General Firms'], 'B2C'); mk('mid.b2b@g3.com', ['General Firms', 'Mid-size Firms'], 'B2B'); mk('new.b2b@g4.com', ['General Firms', 'New Firms'], 'B2B');
  mk('id.b2b@i1.com', ['Vertical A', 'Priority'], 'B2B', 'ID'); mk('pi.b2c@p1.com', ['Vertical B', 'Priority'], 'B2C', 'PI'); mk('pgl.b2b@pg1.com', ['Team Leads'], 'B2B');
  const tm = await run('Campaign A outreach');
  ok(['gen.b2b@g1.com', 'mid.b2b@g3.com', 'new.b2b@g4.com', 'id.b2b@i1.com', 'pgl.b2b@pg1.com'].every(e => tm.has(e)) && !['gen.b2c@g2.com', 'pi.b2c@p1.com'].some(e => tm.has(e)), 'Campaign A outreach: every B2B General / Mid-size / New contact, Vertical A and the B2B Team Lead; no B2C or Vertical B: ' + [...tm].join(', '));
  mk('gen.mso@m1.com', ['General Firms'], 'B2B'); mk('id.mate@m1.com', ['Vertical A', 'Priority'], 'B2B', 'ID');
  const nm = await run('Campaign A outreach without Priority');
  ok(nm.has('gen.b2b@g1.com') && nm.has('mid.b2b@g3.com') && nm.has('pgl.b2b@pg1.com') && !nm.has('id.b2b@i1.com') && !nm.has('gen.mso@m1.com') && !nm.has('id.mate@m1.com') && !nm.has('gen.b2c@g2.com'), 'Campaign A outreach without Priority: nobody at a Priority firm, even an untagged colleague: ' + [...nm].join(', '));
  const lm = await run('Campaign B outreach');
  ok(['gen.b2b@g1.com', 'gen.b2c@g2.com', 'mid.b2b@g3.com', 'new.b2b@g4.com', 'id.b2b@i1.com', 'pi.b2c@p1.com', 'pgl.b2b@pg1.com'].every(e => lm.has(e)), 'Campaign B outreach: everyone, B2B and B2C, with the Team Lead');
  const pi = await run('Vertical B outreach'), idd = await run('Vertical A outreach');
  ok(pi.size === 1 && pi.has('pi.b2c@p1.com') && idd.has('id.b2b@i1.com') && !idd.has('pi.b2c@p1.com') && !idd.has('gen.b2b@g1.com'), 'Vertical B outreach and Vertical A outreach each give only their own people');
  // the Dashboard campaign charts
  nav('dashboard'); await sleep(5000); const box = d.getElementById('lawMapBox');
  const sums = [...box.querySelectorAll('details.preset-group > summary')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
  ok(sums.length === 3 && /^Groups, contacts and how to pick each one/.test(sums[0]) && /^Who each campaign goes to \(defaults\)/.test(sums[1]) && /^Every category and how it behaves/.test(sums[2]), 'three dropdowns under the map, in order: ' + sums.join(' | '));
  const camp = [...box.querySelectorAll('details.preset-group')][1], svgs = [...camp.querySelectorAll('svg.lawmap')], txt = svgs.map(x => x.textContent.replace(/\s+/g, ' '));
  ok(svgs.length === 4 && /Campaign A outreach/.test(txt[0]) && /Campaign B outreach/.test(txt[1]) && /Priority outreach/.test(txt[2]) && /Mixed outreach/.test(txt[3]), 'four campaign charts: Campaign A, Campaign B, Priority and the mixed outreach');
  ok(/Team Leads · B2B/.test(txt[0]) && /left out: always B2C/.test(txt[0]) && /Send 2: Vertical B/.test(txt[3]) && /its own white paper/.test(txt[3]), 'the Campaign A chart includes B2B Team Leads and leaves out Vertical B; the mixed chart has separate sends');
  ok(svgs.every(x => x.querySelectorAll('path[marker-end]').length >= 1 && (x.getAttribute('aria-label') || '').length > 40), 'each chart has arrows and a text description for screen readers');
  const ev = (el, t) => el.dispatchEvent(new w.MouseEvent(t, { bubbles: false }));
  ev(camp, 'mouseenter'); ok(camp.open === true, 'hovering over a dropdown opens it'); ev(camp, 'mouseleave'); ok(camp.open === false, 'moving away closes it');
  ok(errors.length === 0, 'no script errors ' + errors.slice(0, 2).join('|'));
  finish();
})().catch(e => { console.log('ERROR', e); process.exit(1); });
