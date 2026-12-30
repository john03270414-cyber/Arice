/* 伺服器的檢查：假的 Claude、假的 Firebase，不用金鑰也不花錢。
   跑法（在這個資料夾）：npm i && node test.mjs。加 --serve 會一直開著，給網頁測試用。 */
import http from 'node:http'; import { spawn } from 'node:child_process'; import { generateKeyPairSync, createSign } from 'node:crypto'; import assert from 'node:assert/strict'; import { rmSync, existsSync } from 'node:fs';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), evil = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'), P = 'arice-77967', now = () => Math.floor(Date.now() / 1000);
export const token = (sub, email, x = {}, key = privateKey) => { const a = b64({ alg: 'RS256', kid: 'k1' }) + '.' + b64({ aud: P, iss: 'https://securetoken.google.com/' + P, sub, email, iat: now() - 5, exp: now() + 3600, ...x }); return a + '.' + createSign('RSA-SHA256').update(a).sign(key).toString('base64url'); };
const mem = { u1: { sid: 'a01', name: '小安' }, u2: { sid: 'a02', name: '小美' }, p1: { sid: 'a01', name: '小安', role: 'parent' } };
export const st = { mode: 'ok', last: null, calls: 0, delay: 4 };
const ANS = '[[科:數學]]\n我們先畫張圖。**二分之一**和**三分之一**，切的大小不一樣，不能直接加。\n```圖\n{"t":"fbar","title":"切成一樣大","items":[{"n":3,"d":6,"label":"1/2 變成 3/6"},{"n":2,"d":6,"label":"1/3 變成 2/6"}]}\n```\n所以 3/6＋2/6＝5/6。\n**答案：5/6 個披薩**\n小心：分母不能直接相加。';
http.createServer(async (q, s) => {
  let b = ''; for await (const c of q) b += c; const u = new URL(q.url, 'http://x');
  if (u.pathname === '/token') { s.setHeader('access-control-allow-origin', '*'); return s.end(u.searchParams.get('t') ? token('T', 'john03270414@gmail.com') : token(u.searchParams.get('u') || 'u1', 'a@b.c')); }
  if (u.pathname === '/mode') { st.mode = u.searchParams.get('m'); st.delay = +(u.searchParams.get('d') || 4); return s.end('ok'); }
  if (u.pathname === '/jwk') return s.end(JSON.stringify({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] }));
  if (u.pathname.startsWith('/v1/projects/')) { const m = mem[decodeURIComponent(u.pathname.split('/').pop())]; s.statusCode = m ? 200 : 404; return s.end(JSON.stringify(m ? { fields: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { stringValue: v }])) } : {})); }
  if (u.pathname === '/v1/messages') {
    st.calls++; st.last = { body: JSON.parse(b), key: q.headers['x-api-key'] };
    if (st.mode === '401') { s.statusCode = 401; return s.end('{}'); } if (st.mode === 'credit') { s.statusCode = 400; return s.end('{"error":{"message":"Your credit balance is too low"}}'); }
    if (st.mode === 'once529') { st.mode = 'ok'; s.statusCode = 529; return s.end('{}'); }
    s.setHeader('content-type', 'text/event-stream'); const ev = o => s.write(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
    ev({ type: 'message_start', message: { usage: { input_tokens: 3000, output_tokens: 1 } } }); ev({ type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } }); ev({ type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: '秘密的想法' } });
    const t = st.mode === 'care' ? '[[請老師關心]]\n[[科:其他]]\n謝謝你告訴我，這不是你的錯。' : ANS;
    if (st.mode === 'empty') { ev({ type: 'message_delta', delta: { stop_reason: 'refusal' }, usage: { output_tokens: 5 } }); return s.end(); }
    for (let i = 0; i < t.length; i += 3) { ev({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: t.slice(i, i + 3) } }); if (st.mode === 'cut' && i > 30) return s.destroy(); await new Promise(r => setTimeout(r, st.delay)); }
    ev({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 900 } }); ev({ type: 'message_stop' }); return s.end();
  }
  s.statusCode = 404; s.end();
}).listen(8200);
rmSync('.wrangler', { recursive: true, force: true });
const bin = existsSync('node_modules/.bin/wrangler') ? 'node_modules/.bin/wrangler' : (process.env.WRANGLER || 'wrangler');
const V = { AI_URL: 'http://127.0.0.1:8200', FS_URL: 'http://127.0.0.1:8200', JWK_URL: 'http://127.0.0.1:8200/jwk', ANTHROPIC_API_KEY: 'test-key', DEV: '1' };
const w = spawn(bin, ['dev', '--port', '8201', '--ip', '127.0.0.1', '--show-interactive-dev-session=false', ...Object.entries(V).flatMap(([k, v]) => ['--var', k + ':' + v])], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, HTTPS_PROXY: '', HTTP_PROXY: '', https_proxy: '', http_proxy: '', WRANGLER_SEND_METRICS: 'false' } });
let log = ''; w.stdout.on('data', d => log += d); w.stderr.on('data', d => log += d); process.on('exit', () => w.kill());
const U = 'http://127.0.0.1:8201'; for (let i = 0; ; i++) { try { await fetch(U); break; } catch { if (i > 80) { console.log(log); process.exit(1); } await new Promise(r => setTimeout(r, 500)); } }
if (process.argv.includes('--serve')) console.log('ready'); else {
  const call = async (p, tk, body) => { const r = await fetch(U + p, { method: body ? 'POST' : 'GET', headers: tk ? { Authorization: 'Bearer ' + tk, Origin: 'http://localhost:8123' } : {}, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); if (/event-stream/.test(r.headers.get('content-type'))) { const ev = t.split('\n\n').filter(Boolean).map(x => JSON.parse(x.slice(6))); return { s: r.status, ev, x: ev.map(e => e.x || '').join(''), end: ev.at(-1), id: ev[0].id }; } return { s: r.status, ...JSON.parse(t) }; };
  const T = token('T', 'john03270414@gmail.com'), A = token('u1', 'a@b.c'), B = token('u2', 'b@b.c'); let n = 0; const ok = (m, f) => { assert.ok(f, m); n++; };
  ok('沒登入', (await call('/me')).s === 401); ok('假簽章', (await call('/me', token('u1', 'x', {}, evil))).s === 401); ok('過期', (await call('/me', token('u1', 'x', { exp: now() - 9 }))).s === 401); ok('別的專案', (await call('/me', token('u1', 'x', { aud: 'zz' }))).s === 401);
  ok('偽造老師', (await call('/t/home', token('T', 'john03270414@gmail.com', {}, evil))).s === 401); ok('學生進不了後台', (await call('/t/home', A)).s === 403); ok('家長不能用', (await call('/me', token('p1', 'p@b.c'))).s === 403); ok('不存在的帳號', (await call('/me', token('zz', 'p@b.c'))).s === 403);
  ok('還沒開放', (await call('/me', A)).err === 'closed'); ok('開放', (await call('/t/cfg', T, { open: true, perDay: 2, usd: 5 })).cfg.perDay === 2);
  let r = await call('/ask', A, { who: 'liu', how: 'both', text: '1/2+1/3 是多少' });
  ok('標記拿掉', r.x.startsWith('我們先畫張圖') && !/\[\[|秘密/.test(r.x)); ok('科目', r.end.subj === '數學' && r.end.left === 1); const q1 = r.id;
  ok('不送名字', !/小安|a01/.test(JSON.stringify(st.last.body))); ok('模型和金鑰', st.last.body.model === 'claude-haiku-5-5' && st.last.key === 'test-key' && /劉徽/.test(st.last.body.system));
  r = await call('/ask', A, { id: q1, who: 'li', act: 'again' }); ok('追問不扣題數', r.end.left === 1); ok('有帶前面的對話', st.last.body.messages.length === 3 && /換一種/.test(st.last.body.messages[2].content) && /李白/.test(st.last.body.system)); ok('歷史不含標記', !/\[\[/.test(st.last.body.messages[1].content));
  ok('別人看不到', (await call('/thread?id=' + q1, B)).s === 404); ok('別人不能追問', (await call('/ask', B, { id: q1, text: 'x' })).s === 404); ok('自己看得到', (await call('/thread?id=' + q1, A)).ms.length === 4); ok('學生看不到費用', !('usd' in (await call('/thread?id=' + q1, A)).t));
  const img = 'data:image/jpeg;base64,' + Buffer.alloc(3000, 7).toString('base64'); r = await call('/ask', A, { who: 'zzz', how: '?', img }); ok('照片', st.last.body.messages[0].content[0].type === 'image' && r.end.left === 0); ok('照片存起來', (await call('/thread?id=' + r.id, A)).img === img);
  ok('題數用完', (await call('/ask', A, { text: '第三題' })).err === 'limit'); ok('用完還能追問', (await call('/ask', A, { id: q1, text: '為什麼' })).end.end === 1); ok('別人不受影響', (await call('/me', B)).left === 2);
  ok('空的', (await call('/ask', B, { text: '  ' })).err === 'empty'); ok('壞照片', (await call('/ask', B, { img: 'data:text/html;base64,AAAA' })).err === 'img'); ok('照片太大', [400, 413].includes((await call('/ask', B, { img: 'data:image/jpeg;base64,' + 'A'.repeat(8e5) })).s));
  st.mode = 'cut'; r = await call('/ask', B, { text: '斷線' }); ok('斷線不算一題', r.end.err === 'ai' && r.end.left === 2 && (await call('/me', B)).list.length === 0);
  st.mode = '401'; ok('金鑰錯', (await call('/ask', B, { text: 'x' })).err === 'key'); st.mode = 'credit'; ok('沒錢', (await call('/ask', B, { text: 'x' })).err === 'money'); ok('失敗都不算', (await call('/me', B)).left === 2);
  st.mode = 'once529'; ok('忙線自動重試', (await call('/ask', B, { text: 'x' })).end.end === 1); st.mode = 'empty'; ok('拒答有說明', /不能回答/.test((await call('/ask', B, { text: 'y' })).x));
  st.mode = 'care'; r = await call('/ask', T, { text: '老師試問' }); ok('老師試問', r.x.startsWith('謝謝你')); let h = await call('/t/home', T); ok('關心名單', h.care.length === 1 && h.care[0].id === r.id); await call('/t/seen', T, { id: r.id }); h = await call('/t/home', T); ok('看過就拿掉', h.care.length === 0);
  st.mode = 'ok'; st.delay = 20; const two = await Promise.all([call('/ask', T, { text: '1' }), new Promise(f => setTimeout(f, 200)).then(() => call('/ask', T, { text: '2' }))]); ok('同時只回答一題', two[1].err === 'busy' && two[0].end.end); st.delay = 1;
  for (let i = 0; i < 9; i++) r = await call('/ask', A, { id: q1, text: '再問' + i }); ok('追問有上限', r.err === 'follow'); ok('統計', h.kids.length === 2 && h.kids.find(k => k.sid === 'a01').again === 1 && !h.kids.some(k => k.sid === '_t') && h.month.usd > 0);
  await call('/t/cfg', T, { usd: 0 }); ok('每月上限', (await call('/ask', T, { text: 'x' })).err === 'money'); await call('/t/cfg', T, { usd: 5, off: ['liu', 'li', 'vin', 'xu', 'sha'] }); ok('至少留一位老師', (await call('/me', T)).off.length === 4);
  await call('/t/del', T, { id: q1 }); ok('刪除', (await call('/thread?id=' + q1, T)).s === 404);
  const o = await fetch(U + '/me', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }); ok('別的網站不能用', o.headers.get('access-control-allow-origin') === 'https://john03270414-cyber.github.io');
  console.log('全部通過：' + n + ' 項'); process.exit(0);
}
