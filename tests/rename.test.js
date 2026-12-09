// Category rename: data saved under the old industry names is moved to the neutral names once, with nothing lost.
const { setup } = require('./harness');
const H = setup(); const { sleep, ok, store, finish, errors } = H;
const mk = (email, cats, seg, extra) => { const meta = {}; cats.forEach(c => { meta[c] = Object.assign({ segment: seg, dateAdded: 1, importBatch: 't' }, c === 'MSO' ? { vertical: 'PI' } : {}); }); store.contacts.set(email, Object.assign({ email, firstName: 'T', firmDomain: email.split('@')[1], status: 'active', categories: cats, categoryMeta: meta }, extra || {})); };
// seeded synchronously, before the app finishes starting
mk('a@oldfirm.com', ['General Law Firms', 'Midsize Law Firms', 'MSO', 'Personal Injury'], 'B2C');
mk('b@oldfirm2.com', ['Practice Group Leaders'], 'B2B');
mk('c@oldfirm3.com', ['Insurance Defense', 'MSO'], 'B2B');
mk('d@fine.com', ['Consulting'], 'B2B');
store.meta.set('categories', { names: ['General Law Firms', 'MSO', 'Ranked200'] });
store.meta.set('categoryInfo', { info: { Ranked200: { kind: 'law', group: 'Ranked200', parent: 'General Law Firms' } } });
store.presets.set('p1', { name: 'Mine', categories: ['Personal Injury', 'MSO'], segment: 'B2C', mso: 'any' });
(async () => {
  await sleep(4000);
  const a = store.contacts.get('a@oldfirm.com');
  ok(a.categories.join() === 'General Firms,Mid-size Firms,Priority,Vertical B' && Object.keys(a.categoryMeta).sort().join() === 'General Firms,Mid-size Firms,Priority,Vertical B', 'contact tags and their details move to the new names, no old key left behind');
  ok(a.categoryMeta.Priority.vertical === 'PI' && a.categoryMeta['Vertical B'].segment === 'B2C', 'the details (segment, vertical code) are kept');
  ok(store.contacts.get('b@oldfirm2.com').categories.join() === 'Team Leads' && store.contacts.get('c@oldfirm3.com').categories.join() === 'Vertical A,Priority', 'other contacts are renamed too');
  ok(store.contacts.get('d@fine.com').categories.join() === 'Consulting' && !store.contacts.get('d@fine.com').lastChangeId, 'a contact with no old names is left untouched');
  ok(store.contacts.size === 4 && [...store.contacts.values()].every(c => c.status === 'active'), 'nobody added, removed or blocked');
  ok(store.meta.get('categories').names.join() === 'General Firms,Priority,Ranked200' && store.meta.get('categoryInfo').info.Ranked200.parent === 'General Firms', 'the category list and the extra-tag parent are renamed');
  ok(store.presets.get('p1').categories.join() === 'Vertical B,Priority' && store.presets.get('p1').mso === 'any', 'saved presets are renamed, their other settings kept');
  const logs = [...store.changelog.values()].filter(x => x.type === 'category_rename');
  ok(logs.length === 1 && logs[0].verify.ok && logs[0].counts.tagsRenamed === 3, 'one change-log entry, totals reconcile');
  ok(store.meta.get('categoryRenameV1') && store.meta.get('categoryRenameV1').done === true, 'marked done so it runs once');
  ok(errors.length === 0, 'no script errors ' + errors.slice(0, 2).join('|'));
  finish();
})();
