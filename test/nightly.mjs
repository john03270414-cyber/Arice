// 每天晚上的平台健康檢查：node test/nightly.mjs [報告資料夾]
// 只做「不用登入」就查得到的事：網站有沒有上線、頁面載入有沒有程式錯誤、題庫格式、資料庫有沒有回應。
// 有問題時 exit code = 1，報告寫成 Markdown。
import { readFileSync, writeFileSync, mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://john03270414-cyber.github.io/Arice/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGES = ['index.html', 'island/index.html', 'island/geo.html', 'island/mgame.html', 'brave/index.html', 'parent.html', 'accounts.html', 'points.html', 'roster-fix.html'];
const OUT = process.argv[2] || path.join(ROOT, 'test', 'reports');
const bad = [], ok = [];
const fail = (s) => bad.push(s), pass = (s) => ok.push(s);

// 1. 網站上線：每頁 200，而且線上的首頁和學習島跟 GitHub 上最新版一樣
for (const p of [...PAGES, 'help/a2hs_iphone.mp4', 'help/a2hs_android.mp4']) {
  try {
    const r = await fetch(SITE + p + '?nc=' + Date.now(), { method: p.endsWith('.mp4') ? 'HEAD' : 'GET' });
    if (r.status !== 200) fail(`網站：${p} 回應 ${r.status}`);
    else if (p.endsWith('.html')) {
      const live = await r.text(), local = readFileSync(path.join(ROOT, p), 'utf8');
      if (live !== local) fail(`網站：${p} 線上版本和 GitHub 最新版不一樣（可能還沒部署完，或有人直接在網站上改）`);
    }
  } catch (e) { fail(`網站：${p} 連不上（${e.message}）`); }
}
if (!bad.some((s) => s.startsWith('網站'))) pass(`網站：${PAGES.length} 個頁面和 2 支教學影片都正常，線上是最新版`);

// 2. 頁面載入錯誤：複製一份頁面、最前面加錯誤收集器，用無頭 Chrome 開 6 秒
const HOOK = `<script>window.__E=[];addEventListener('error',e=>__E.push((e.message||'資源載入失敗')+(e.filename?' @'+e.filename.split('/').pop()+':'+e.lineno:'')),true);addEventListener('unhandledrejection',e=>__E.push('未處理的錯誤：'+((e.reason&&(e.reason.message||e.reason.code))||e.reason)));setTimeout(()=>document.documentElement.setAttribute('data-errs',JSON.stringify(__E)),5500)</script>`;
for (const p of PAGES) {
  const src = path.join(ROOT, p), tmp = path.join(path.dirname(src), '_nightly_' + path.basename(p));
  try {
    writeFileSync(tmp, readFileSync(src, 'utf8').replace(/<head>|<html[^>]*>/i, (m) => m + HOOK));
    const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--virtual-time-budget=7000', '--dump-dom', 'file://' + tmp], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = dom.match(/data-errs="([^"]*)"/);
    // 沒登入、離線用 file:// 打開時，連不到 Firebase 是正常的，不算錯
    const errs = m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')).filter((e) => !/firebase|firestore|network|offline|auth\/|permission|Failed to fetch|資源載入失敗/i.test(e)) : ['頁面沒有跑完（可能卡住或整頁壞掉）'];
    if (errs.length) fail(`頁面錯誤：${p} → ${errs.slice(0, 3).join('；')}`);
  } catch (e) { fail(`頁面錯誤：${p} 打不開（${e.message.split('\n')[0]}）`); }
  finally { if (existsSync(tmp)) unlinkSync(tmp); }
}
if (!bad.some((s) => s.startsWith('頁面錯誤'))) pass(`頁面：${PAGES.length} 個頁面載入都沒有程式錯誤`);

// 3. 題庫格式：每個 bank*.js 載入後逐題檢查
const ctx = { window: {} }; vm.createContext(ctx);
// 照 island/index.html 裡 <script src> 的順序載入（圖檔、地圖要比題庫先載）
const order = [...readFileSync(path.join(ROOT, 'island/index.html'), 'utf8').matchAll(/<script src="([^"?]+\.js)/g)].map((m) => m[1]).filter((f) => !f.includes('/') && f !== 'qart.js' && f !== 'duel.js' && f !== 'en_play.js');
for (const f of order) {
  try { vm.runInContext(readFileSync(path.join(ROOT, 'island', f), 'utf8'), ctx, { filename: f }); }
  catch (e) { fail(`題庫：${f} 載入失敗（${e.message}）`); }
}
// 家長專區要載入和學習島同一批題庫、同一個版本號（12/10 發現家長專區少了南一自然，南一的小孩看不到自然進度）
const bankList = (html, pre) => new Set([...readFileSync(path.join(ROOT, html), 'utf8').matchAll(new RegExp(`<script src="${pre}((?:bank|so_maps|sc_figs)[^"]*)"`, 'g'))].map((m) => m[1]));
const islB = bankList('island/index.html', ''), parB = bankList('parent.html', 'island/');
const parMiss = [...islB].filter((f) => !parB.has(f)), parOld = [...parB].filter((f) => !islB.has(f));
if (parMiss.length || parOld.length) fail(`題庫：家長專區（parent.html）載入的題庫和學習島不一樣，家長看到的進度會少科目或用舊題庫 → 學習島有、家長專區沒有：${parMiss.join('、') || '無'}；家長專區多出或版本號不同：${parOld.join('、') || '無'}`);
let nq = 0;
const B = ctx.window.BANK || {};
for (const subj of Object.keys(B)) for (const pub of Object.keys(B[subj] || {})) for (const u of (B[subj][pub].units || [])) {
  const ids = new Set();
  for (const it of u.items || []) {
    nq++; const w = `題庫：${subj}／${pub}／${u.name}／${it.id}`;
    if (ids.has(it.id)) fail(`${w} 題號重複`); ids.add(it.id);
    if (it.type === 'mc' && (!Array.isArray(it.opts) || it.opts.length < 2 || new Set(it.opts).size !== it.opts.length || !(it.a >= 0 && it.a < it.opts.length))) fail(`${w} 選擇題選項或答案有問題`);
    if (it.type === 'multi' && !(Array.isArray(it.ans) && it.ans.length && it.ans.every((k) => k >= 0 && k < it.items.length))) fail(`${w} 勾選題答案有問題`);
    if (it.type === 'errstep' && !(it.a >= 0 && it.a < it.steps.length)) fail(`${w} 找錯題答案有問題`);
    if (it.type === 'order' && !(Array.isArray(it.steps) && it.steps.length >= 2)) fail(`${w} 排序題步驟太少`);
    if (it.type === 'num' && !(it.ans && (it.ans.t === 'frac' ? it.ans.d > 0 : Number.isFinite(it.ans.v)))) fail(`${w} 計算題沒有正確答案`);
  }
}
if (!bad.some((s) => s.startsWith('題庫'))) pass(`題庫：${nq} 題格式都正確`);

// 4. 資料庫有沒有回應（讀取額度用完時會回 RESOURCE_EXHAUSTED）
try {
  const key = readFileSync(path.join(ROOT, 'lib/config.js'), 'utf8').match(/apiKey:\s*"([^"]+)"/)[1];
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/arice-77967/databases/(default)/documents/login/_nightly_probe?key=${key}`);
  const j = await r.json().catch(() => ({}));
  if (r.status === 404) pass('資料庫：有正常回應（今天的讀取額度沒有用完）');
  else fail(`資料庫：回應異常 ${r.status} ${(j.error && j.error.status) || ''}${r.status === 429 || (j.error && j.error.status === 'RESOURCE_EXHAUSTED') ? '（今天的免費額度用完了，學生會讀不到資料）' : ''}`);
} catch (e) { fail(`資料庫：連不上（${e.message}）`); }

// 報告
const d = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
mkdirSync(OUT, { recursive: true });
const md = `# 學習平台每日檢查 ${d}\n\n**結果：${bad.length ? `發現 ${bad.length} 個問題` : '全部正常'}**\n\n${bad.length ? '## 問題\n' + bad.map((s) => '- ' + s).join('\n') + '\n\n' : ''}## 正常的項目\n${ok.map((s) => '- ' + s).join('\n')}\n\n（這份檢查不用登入，看不到學生名單、成績這類要登入才讀得到的資料。）\n`;
writeFileSync(path.join(OUT, `${d}.md`), md);
console.log(md);
process.exit(bad.length ? 1 : 0);
