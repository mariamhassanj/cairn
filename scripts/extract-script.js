// Copies the app's main inline script out of src/index.html into build/app.js, so it can be linted on its own.
const fs = require('fs'); const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
const start = html.indexOf('<script>\n(function(){'); const end = html.lastIndexOf('</script>');
if (start < 0 || end < start) { console.error('Could not find the main script in src/index.html'); process.exit(1); }
fs.mkdirSync(path.join(__dirname, '..', 'build'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'build', 'app.js'), html.slice(start + '<script>'.length, end));
console.log('build/app.js written');
