// 直播教室教具的數學驗算：node --test test/live.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const box = { window: {}, Math, console };
box.window.LV = { BFONT: 'serif', clamp: (v, a, b) => (v < a ? a : v > b ? b : v), p2: (n) => (n < 10 ? '0' : '') + n };
vm.createContext(box);
vm.runInContext(readFileSync(new URL('../live/js/widgets.js', import.meta.url), 'utf8'), box);
const { W, SHAPES } = box.window.LV;

/* 假畫布：把畫上去的文字記下來，順便確認沒有 NaN */
function paint(k, v) {
  const out = [], w = W[k], num = (a) => a.forEach((x) => { if (typeof x === 'number') assert.ok(Number.isFinite(x), k + ' 畫到 NaN ' + JSON.stringify(v)); });
  const c = new Proxy({ measureText: (t) => ({ width: String(t).length * 20 }), createRadialGradient: () => ({ addColorStop() {} }), fillText: (t, ...a) => { num(a); out.push(String(t)); } }, { get: (o, p) => (p in o ? o[p] : (...a) => num(a)), set: (o, p, x) => { if (typeof x === 'number') num([x]); o[p] = x; return true; } });
  c.globalAlpha = 1; w.draw(c, Object.assign({}, w.def, v), box.window.LV.wpal(0)); return out.join('|');
}

test('線對稱：每個圖形的對稱軸數量', () => {
  const want = { 等腰三角形: 1, 正三角形: 3, 正方形: 4, 長方形: 2, 菱形: 2, 平行四邊形: 0, 正五邊形: 5, 正六邊形: 6, 正八邊形: 8, 等腰梯形: 1, 箏形: 1 };
  SHAPES.forEach((s, i) => { if (s[0] in want) assert.equal(W.sym.count(i), want[s[0]], s[0]); });
});
test('線對稱：畫面上的判斷和計算一樣（正八邊形要用 22.5 度）', () => {
  assert.match(paint('sym', { s: 8, g: 22.5, t: 1 }), /這條是對稱軸/);
  assert.match(paint('sym', { s: 5, g: 90, t: 1 }), /這條不是對稱軸/);
});
test('分數加減：所有分母 1～12 重新算一次', () => {
  for (let b = 1; b <= 12; b++) for (let d = 1; d <= 12; d++) for (let a = 1; a <= b * 2; a++) for (let c = 1; c <= d * 2; c++) for (const m of [0, 1]) {
    const v = W.fadd.fix({ a, b, c, d, m, p: 2 }), r = W.fadd.val(v), want = m ? v.a / v.b - v.c / v.d : v.a / v.b + v.c / v.d;
    assert.ok(Math.abs(r.z / r.L - want) < 1e-9); assert.ok(r.z >= 0);
  }
});
test('正方體展開圖：攻略本 10-4 的四個答案', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => W.fold.ok(i)), [true, false, true, false]);
  assert.equal(W.fold.ok(7), false);
});
test('柱體錐體：面、頂點、邊（用立體圖真的數一次）', () => {
  for (const k of [0, 1]) for (let n = 3; n <= 10; n++) {
    const M = W.solid.mesh(k, n), E = new Set(); M.F.forEach((f) => f.forEach((a, i) => { const b = f[(i + 1) % f.length]; E.add(Math.min(a, b) + '-' + Math.max(a, b)); }));
    assert.deepEqual({ ...W.solid.count(k, n) }, { f: M.F.length, v: M.V.length, e: E.size });
  }
});
test('時間軸：攻略本 9-4、9-9', () => {
  assert.equal(W.time.say(W.time.res({ h: 13, m: 0, a: 75, r: 30, n: 4 }).end)[0], '下午 7 時 30 分');
  assert.equal(W.time.say(W.time.res({ h: 7, m: 50, a: 40, r: 10, n: 5 }).end)[0], '上午 11 時 50 分');
});
test('展開圖面積加起來＝表面積（攻略本 10-8：7×5×4 → 166）', () => {
  assert.match(paint('net', { l: 7, w: 5, h: 4, t: 1 }), /= 166/);
  const area = (p) => { const u = p[1].map((x, i) => x - p[0][i]), v = p[3].map((x, i) => x - p[0][i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); };
  for (const t of [0, .4, 1]) assert.ok(Math.abs(W.net.faces(5, 3, 2, t).reduce((s, f) => s + area(f.p), 0) - 62) < 1e-9);
});
test('點子圖：對稱點離對稱軸一樣遠、而且都在格子點上', () => {
  for (let s = 0; s < 4; s++) for (const a of [0, 1, 2]) W.mir.pts(s, a).forEach(([p, q]) => {
    if (a === 0) assert.deepEqual([p[0] + q[0], p[1]], [0, q[1]]); else if (a === 1) assert.deepEqual([p[1] + q[1], p[0]], [0, q[0]]); else assert.deepEqual([p[0], p[1]], [q[1], q[0]]);
    [...p, ...q].forEach((x) => { assert.ok(Number.isInteger(x)); assert.ok(Math.abs(x) <= 9); });
  });
});
test('每個教具的每個控制鈕按到底都畫得出來', () => {
  for (const k of Object.keys(W)) {
    const w = W[k]; let v = Object.assign({}, w.def);
    for (let round = 0; round < 3; round++) for (const q of w.ctl(v)) {
      const set = (x) => { v = Object.assign({}, v, x); if (w.fix) w.fix(v, Object.keys(x)[0]); paint(k, v); };
      if (q.t === 'num' || q.t === 'rng') { set({ [q.k]: q.max }); set({ [q.k]: q.min }); set({ [q.k]: Math.round((q.min + q.max) / 2) }); } else if (q.o) q.o.forEach((o) => set({ [q.k]: o[0] })); else { if (q.from) set(q.from(v)); set(q.set(v)); }
    }
  }
});
