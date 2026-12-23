// 共用：起一個本機伺服器、開 Chromium（@sparticuz/chromium + playwright）
const path = require('path'), http = require('http'), fs = require('fs');
const PW = require(process.env.PW || '/opt/node-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg' };
const MISS = []; let FAKE = true;
function serve(port = 8123, fake = true) { FAKE = fake; return new Promise(ok => { const s = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; if (FAKE && /\/lib\/firebase-app-compat\.js$/.test(f)) f = '/games/test/fakefb.js'; else if (FAKE && /\/lib\/firebase-(auth|firestore)-compat\.js$/.test(f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(''); } const p = path.join(ROOT, f); if (!fs.existsSync(p)) MISS.push(q.url); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end('nf'); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); s.listen(port, () => ok(s)); }); }
async function chrome() { const C = require(require.resolve('@sparticuz/chromium', { paths: [process.env.TOOLS || '/home/claude/tools'] })).default; return PW.chromium.launch({ executablePath: await C.executablePath(), args: C.args }); }
module.exports = { serve, chrome, PW, ROOT, MISS };
