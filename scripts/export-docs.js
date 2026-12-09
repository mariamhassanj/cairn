// Regenerates docs/how-it-works.md and docs/rebuild-prompt.md from the page,
// so the Markdown docs always match the in-app "How it works" tab.
//   node scripts/export-docs.js
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
const { document } = new JSDOM(html.replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/g, '')).window;

function inline(node) {
  let out = '';
  node.childNodes.forEach(n => {
    if (n.nodeType === 3) { out += n.textContent.replace(/\s+/g, ' '); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName.toLowerCase(), inner = inline(n);
    if (t === 'b' || t === 'strong') out += inner.trim() ? '**' + inner.trim() + '** ' : '';
    else if (t === 'i' || t === 'em') out += inner.trim() ? '*' + inner.trim() + '* ' : '';
    else if (t === 'code') out += '`' + n.textContent + '`';
    else if (t === 'a') out += '[' + inner.trim() + '](' + (n.getAttribute('href') || '') + ')';
    else if (t === 'br') out += '  \n';
    else out += inner;
  });
  return out;
}
const clean = s => s.replace(/[ \t]+/g, ' ').replace(/ +([.,;:)])/g, '$1').trim();

function block(node, depth) {
  const parts = [];
  node.childNodes.forEach(n => {
    if (n.nodeType === 3) { const t = clean(n.textContent); if (t) parts.push(t); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName.toLowerCase();
    if (t === 'h2') parts.push('# ' + clean(n.textContent));
    else if (t === 'h3') parts.push('## ' + clean(n.textContent));
    else if (t === 'h4') parts.push('#### ' + clean(n.textContent));
    else if (t === 'summary') parts.push('### ' + clean(n.textContent));
    else if (t === 'p') { const s = clean(inline(n)); if (s) parts.push(s); }
    else if (t === 'ul' || t === 'ol') {
      const items = [...n.children].filter(c => c.tagName === 'LI').map((li, i) => (t === 'ol' ? (i + 1) + '. ' : '- ') + clean(inline(li)));
      parts.push(items.join('\n'));
    } else if (t === 'table') {
      const rows = [...n.querySelectorAll('tr')].map(tr => [...tr.children].map(c => clean(inline(c)).replace(/\|/g, '\\|').replace(/\n/g, ' ')));
      if (rows.length) {
        const w = Math.max(...rows.map(r => r.length));
        const fmt = r => '| ' + Array.from({ length: w }, (_, i) => r[i] || '').join(' | ') + ' |';
        parts.push([fmt(rows[0]), '|' + ' --- |'.repeat(w), ...rows.slice(1).map(fmt)].join('\n'));
      }
    } else if (t === 'pre') parts.push('```\n' + n.textContent.trim() + '\n```');
    else if (t === 'svg' || t === 'style' || t === 'button' || t === 'script') { /* skip */ }
    else { const sub = block(n, depth + 1); if (sub) parts.push(sub); }
  });
  return parts.join('\n\n');
}

const tpl = document.getElementById('docsTpl'), wrap = document.createElement('div');
wrap.innerHTML = tpl.innerHTML;
const docs = '<!-- Generated from src/index.html by scripts/export-docs.js. Edit the page, then re-run. -->\n\n' + block(wrap, 0).replace(/\n{3,}/g, '\n\n') + '\n';
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/how-it-works.md'), docs);
const prompt = document.getElementById('rebuildPrompt').textContent.trim();
fs.writeFileSync(path.join(root, 'docs/rebuild-prompt.md'), '# Rebuild prompt\n\nThe full specification Cairn carries inside itself (Branding tab → rebuild prompt). Paste it into a new conversation to rebuild the tool from scratch.\n\n```text\n' + prompt + '\n```\n');
console.log('docs/how-it-works.md: ' + docs.length + ' chars; docs/rebuild-prompt.md: ' + prompt.length + ' chars');
