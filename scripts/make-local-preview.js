// Builds dist/local.html: the page with the mock Claude runtime injected first, so it can be
// opened in any browser for development. Data stays in that browser's localStorage.
//   npm run preview   →   open dist/local.html
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
const mock = fs.readFileSync(path.join(root, 'dev/mock-claude-runtime.js'), 'utf8');
const tag = '<script>\n' + mock + '\n</script>\n';
const i = page.search(/<script\b/i);
if (i < 0) throw new Error('No <script> tag found in src/index.html');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/local.html'), page.slice(0, i) + tag + page.slice(i));
console.log('Wrote dist/local.html: open it in a browser.');
