// 數學加強題（island/bank_math2.js）核對：node --test test/math2.test.mjs
// 答案不看題庫寫的，從題目文字的算式或這裡另外寫的公式重算一次，再跟題庫比對。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const w = { ARPV: true }; const ctx = vm.createContext({ window: w });
for (const f of ['bank.js', 'bank_math.js', 'bank_math2.js']) vm.runInContext(readFileSync(new URL('../island/' + f, import.meta.url), 'utf8'), ctx);
const units = Object.entries(w.BANK.數學).flatMap(([p, b]) => b.units.map((u) => ({ p, u })));
const extra = new Map(); units.forEach(({ u }) => u.items.filter((i) => i.x2).forEach((i) => extra.set(i.id, i)));

/* 分數四則：回傳 [分子, 分母]（最簡） */
const g = (a, b) => (b ? g(b, a % b) : Math.abs(a));
const R = (n, d = 1) => { const k = g(n, d) || 1; return [n / k, d / k]; };
function ev(src) {
  const s = src.replace(/（.*?）/g, '').replace(/[=？\s]/g, '').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, ':');
  let i = 0;
  const expr = () => { let a = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], b = term(); a = R(a[0] * b[1] + (o === '+' ? 1 : -1) * b[0] * a[1], a[1] * b[1]); } return a; };
  const term = () => { let a = atom(); while (s[i] === '*' || s[i] === ':') { const o = s[i++], b = atom(); a = o === '*' ? R(a[0] * b[0], a[1] * b[1]) : R(a[0] * b[1], a[1] * b[0]); } return a; };
  const atom = () => { if (s[i] === '(') { i++; const v = expr(); assert.equal(s[i++], ')'); return v; }
    const m = /^(?:(\d+)又(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+))/.exec(s.slice(i)); assert.ok(m, `看不懂的算式：${src}`); i += m[0].length;
    return m[1] ? R(+m[1] * +m[3] + +m[2], +m[3]) : m[4] ? R(+m[4], +m[5]) : R(+m[6]); };
  const v = expr(); assert.equal(i, s.length, `算式沒有讀完：${src}`); return v;
}
const same = (a, b) => a[0] * b[1] === b[0] * a[1];
const val = (it) => (it.ans.t === 'frac' ? R(it.ans.w * it.ans.d + it.ans.n, it.ans.d) : R(it.ans.v));
const n = (s) => [...s.matchAll(/\d+(?:\.\d+)?/g)].map((m) => +m[0]);
const prism = (k) => ({ 面: k + 2, 頂點: 2 * k, 邊: 3 * k }), pyr = (k) => ({ 面: k + 1, 頂點: k + 1, 邊: 2 * k });
const HM = (h, m) => h * 60 + m;

/* 文字題：用另外寫的公式重算（數字盡量直接從題目抓，題目改了這裡就會對不起來） */
const F = {
  af20: () => ev('1/2+3/5'), af21: () => ev('3-1又2/5'), af22: () => ev('1又1/4-5/6'), af23: () => ev('2又1/3+3/4'), af24: () => ev('1-1/4-1/6'), af25: () => ev('4又1/2-1又3/5'),
  an11: () => 12 * 2 / 3 + 12 / 4, an12: () => [...Array(100).keys()].slice(1).find((x) => x % 4 === 0 && x % 6 === 0),
  yn11: () => 5, yn12: () => 6, yn13: () => 1, yn14: () => 2, yn15: (q) => n(q)[0], yn16: (q) => n(q)[0] * 2, yn17: (q) => n(q)[0] / 2, yn18: (q) => n(q)[0] * 2,
  rn27: (q) => { const [a, b, c] = n(q); return c - a * b; }, rn28: (q) => { const [a, b, c] = n(q); return a * b - c; }, rn29: (q) => { const [a, b, c] = n(q); return a * b / c; },
  rn30: (q) => { const [a, b] = n(q); return a * 2 - b; }, rn31: (q) => { const [a, b, c] = n(q); return a * c + b * c; },
  ha01: (q) => n(q)[0] * n(q)[1], ha02: (q) => n(q)[0] * n(q)[1], ha03: (q) => n(q)[0] * n(q)[2],
  ha04: (q) => n(q)[0] * n(q)[1] / 2, ha05: (q) => n(q)[0] * n(q)[1] / 2, ha06: (q) => n(q)[0] * n(q)[1] / 2,
  ...Object.fromEntries(['ha07', 'ha08', 'ha09'].map((k) => [k, (q) => { const [a, b, h] = n(q); return a * h / 2 + b * h / 2; }])),
  ha10: (q) => n(q)[0] / n(q)[1], ha11: (q) => n(q)[0] / n(q)[1], ha12: (q) => 2 * n(q)[0] / n(q)[1], ha13: (q) => 2 * n(q)[0] / n(q)[1],
  ha14: (q) => { const [a, b, s] = n(q); return 2 * s / (a + b); }, ha15: (q) => { const [s, h, a] = n(q); return 2 * s / h - a; },
  ha16: (q) => { const [a, b, c, d] = n(q); return a * b - c * d; }, ha17: (q) => n(q)[0] * (n(q)[0] / 2) / 2, ha18: (q) => n(q)[0] * n(q)[1] / 2, ha19: (q) => { const x = n(q); return 2 * (x[1] * x[2] / 2); },
  ha20: () => (2 * 7 * 3) / (7 * 3), ha21: () => (2 * 7 * 2 * 4 / 2) / (7 * 4 / 2),
  cn11: () => 8, cn12: () => 6 / 2, cn13: (q) => n(q)[0] * 12, cn14: (q) => n(q)[0] / 12, cn15: (q) => 4 * n(q).reduce((a, b) => a + b), cn16: (q) => 4 * n(q).reduce((a, b) => a + b),
  cn17: (q) => { const [s, a, b] = n(q); return (s - 4 * a - 4 * b) / 4; }, cn18: (q) => { const [a, b, c] = n(q); return Math.max(a * b, a * c, b * c); }, cn19: (q) => { const [a, b, c] = n(q); return Math.min(a * b, a * c, b * c); },
  cn20: (q) => n(q)[0] ** 2, cn21: (q) => n(q)[0] * 12, cn22: () => 3, cn23: () => 6, cn24: () => 4, cn25: () => 4, cn26: () => 4,
  tn11: (q) => { const [h, m, k] = n(q); return HM(h, m) * k; }, tn12: (q) => { const [h, m, k] = n(q); return HM(h, m) * k; }, tn13: (q) => { const [h, m, k] = n(q); return HM(h, m) * k; },
  tn14: (q) => { const [h, m, k] = n(q); return HM(h, m) / k; }, tn15: (q) => { const [h, m, k] = n(q); return HM(h, m) / k; }, tn16: (q) => { const [h, m, k] = n(q); return HM(h, m) / k; },
  tn17: (q) => { const [d, h, k] = n(q); return (d * 24 + h) / k; }, tn18: (q) => n(q)[0] * 24 + n(q)[1], tn19: (q) => n(q)[0] % 24, tn20: (q) => n(q)[0] % 60, tn21: (q) => n(q)[0] * 60, tn22: (q) => Math.round(n(q)[0] * 60 * 1e6) / 1e6,
  tn23: (q) => { const [h, m, k] = n(q); return HM(h, m) * k; }, tn24: (q) => n(q)[0] * n(q)[1] / 60, tn25: (q) => { const x = n(q); return HM(x[0], x[1]) * x[2]; }, tn26: (q) => n(q)[0] * 60 / n(q)[1],
  tn27: (q) => 4 * n(q)[0] + 3 * n(q)[1], tn28: (q) => { const [len, h, m, k] = n(q); const t = HM(h, m) + len * k; assert.equal(Math.floor(t / 60), 9); return t % 60; }, tn29: (q) => n(q)[0] * 60 / n(q)[1], tn30: (q) => HM(n(q)[0], n(q)[1]) / n(q)[2],
  bn11: () => prism(4).面, bn12: () => prism(8).面, bn13: () => prism(6).頂點, bn14: () => prism(7).邊, bn15: () => pyr(3).邊, bn16: () => pyr(8).面, bn17: () => pyr(10).頂點, bn18: () => pyr(5).邊,
  bn19: () => [3, 4, 5, 6, 7, 8, 9].find((k) => prism(k).頂點 === 10), bn20: () => [3, 4, 5, 6, 7, 8, 9].find((k) => prism(k).面 === 9), bn21: () => [3, 4, 5, 6, 7, 8, 9].find((k) => pyr(k).邊 === 16), bn22: () => [3, 4, 5, 6, 7, 8, 9].find((k) => pyr(k).面 === 7),
  bn23: () => 3, bn24: (q) => n(q)[0] * 2, bn25: (q) => n(q)[0] / 2,
};

test('每一題填答：重算的答案和題庫一樣', () => {
  let c = 0;
  for (const it of extra.values()) if (it.type === 'num') {
    const exprQ = /= ？/.test(it.q);
    let v = exprQ ? ev(it.q) : (assert.ok(F[it.id], `${it.id} 沒有寫重算公式`), F[it.id](it.q));
    if (!Array.isArray(v)) { assert.ok(Number.isInteger(v), `${it.id} 算出來不是整數 ${v}`); v = R(v); }
    assert.ok(same(v, val(it)), `${it.id} ${it.q} 重算 ${v}，題庫 ${val(it)}`);
    if (it.ans.t === 'frac') { assert.equal(g(it.ans.n, it.ans.d), 1, `${it.id} 答案沒有約成最簡`); assert.ok(it.ans.n < it.ans.d, `${it.id} 要寫成帶分數`); }
    c++;
  }
  assert.ok(c > 100);
});

test('勾選題：照條件重新判斷', () => {
  const on = (id, f) => assert.deepEqual([...extra.get(id).items].map((t, i) => (f(t) ? i : -1)).filter((i) => i >= 0), [...extra.get(id).ans], id);
  const gt1 = (v) => v[0] > v[1];
  on('ak1', (t) => gt1(ev(t))); on('ak2', (t) => same(ev(t), [1, 2]));
  on('rk1', (t) => same(ev(t), [300, 1])); on('rk2', (t) => same(ev(t), ev(t.replace(/[()]/g, ''))));
  on('hk1', (t) => { const x = n(t); return (/平行/.test(t) ? x[0] * x[1] : /三角/.test(t) ? x[0] * x[1] / 2 : (x[0] + x[1]) * x[2] / 2) === 24; });
  on('tk11', (t) => { const x = n(t); return (/秒/.test(t) ? x[0] / 60 : /分/.test(t) ? HM(x[0], x[1]) : x[0] * 60) === 90; });
  on('bk12', (t) => ({ 四角柱: prism(4).面, 五角錐: pyr(5).面, 正方體: 6, 三角柱: prism(3).面, 六角錐: pyr(6).面 })[t] === 6);
  on('bk11', (t) => /錐/.test(t));
  on('ck12', (t) => new Set(n(t)).size === 2);
});

test('選擇題裡有數字答案的，也重算一次', () => {
  assert.equal(extra.get('am11').opts[0], String([...Array(200).keys()].slice(1).find((x) => x % 6 === 0 && x % 8 === 0)));
  assert.ok(same(ev(extra.get('rm11').opts[0]), [98 * 7, 1])); extra.get('rm11').opts.slice(1).forEach((o) => assert.ok(!same(ev(o), [686, 1])));
  const t = (s) => { const x = n(s); return /天/.test(s) ? (x[0] * 24 + (x[1] || 0)) * 60 : HM(x[0], x[1] || 0); };
  for (const [id, v] of [['tm11', HM(1, 45) * 4], ['tm12', 540 / 4], ['tm13', (2 * 24 + 10) * 3 * 60]]) { const o = extra.get(id).opts; assert.equal(t(o[0]), v, id); o.slice(1).forEach((x) => assert.notEqual(t(x), v, id)); }
});

test('解析裡的每個等式都成立', () => {
  let c = 0;
  for (const it of extra.values()) for (const seg of [it.exp, ...(it.steps || []), it.fix || ''].join('；').split(/[，。；：、（）]|→/)) {
    if (it.type === 'errstep' && it.steps.some((s) => s.includes(seg))) continue;   // 找錯題的步驟本來就有錯
    const parts = seg.split('=').map((s) => s.trim()); if (parts.length < 2) continue;
    if (!parts.every((p) => /^[\d又/+−×÷() ]+$/.test(p))) continue;
    parts.slice(1).forEach((p) => { assert.ok(same(ev(parts[0]), ev(p)), `${it.id}：${seg}`); c++; });
  }
  assert.ok(c > 90, String(c));
});

test('題庫結構：題號不重複、選項不重複、每個單元至少 40 題', () => {
  for (const { p, u } of units) {
    assert.equal(new Set(u.items.map((i) => i.id)).size, u.items.length, `${p} ${u.id} 題號重複`);
    if (+u.id.slice(1) >= 6) assert.ok(u.items.length >= 40, `${p} ${u.id} 只有 ${u.items.length} 題`);
    for (const it of u.items) if (it.type === 'mc') assert.equal(new Set(it.opts).size, it.opts.length, it.id);
  }
});
