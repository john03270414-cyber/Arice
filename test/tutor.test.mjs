/* AI 老師：驗算器和圖解引擎。跑法：node --test test/tutor.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tutor/js/fig.js';
const F = globalThis.TF;

test('驗算：對的不亂報，錯的抓得到', () => {
  const T = [['1/2+1/3=3/6+2/6=5/6', 0], ['12×5=60', 0], ['12×5=50', 1], ['面積是 8×6÷2＝24 平方公分', 0], ['8×6÷2＝48 平方公分', 1], ['(4+8)×5÷2=30', 0], ['17÷5=3…2', 0], ['17÷5=3 餘 2', 0],
    ['3又1/4=13/4', 0], ['3又1/4=12/4', 1], ['0.1+0.2=0.3', 0], ['10÷1/2=20', 0], ['底×高=12×5=60', 0], ['5 公分+3 公分=8 公分', 0], ['x=5', 0], ['3.14×10=31.4', 0], ['每人 24÷6=4 顆', 0], ['共 3+4=8 個', 1],
    ['1/2=2/4', 0], ['36=2×2×3×3', 0], ['60 分=1 小時', 0], ['2 小時=120 分，120÷40=3', 0], ['長 3 公尺×寬 2 公尺=6 平方公尺', 0], ['□+3=8，□=8-3=5', 0], ['**5/6 − 1/2 = 2/6**', 0], ['5/6 − 1/2 = 2/6 = 1/2', 1], ['1 公尺=100 公分', 0], ['12 × 3 = 36，36 + 4 = 40', 0], ['10÷3≈3.33', 0], ['25×4=100，所以 25×8=200', 0], ['面積＝底×高＝8×5＝40（平方公分）', 0], ['2/3 × 6 = 4', 0], ['7/4=1又3/4', 0], ['答案是 1又3/4＋1/4＝2', 0]];
  for (const [s, n] of T) assert.equal(F.check(s).length, n, s + ' → ' + JSON.stringify(F.check(s)));
});
const OK = {
  fbar: { items: [{ n: 3, d: 4, label: '小明吃的' }, { n: 7, d: 6 }] }, seg: { rows: [{ label: '哥哥', parts: [{ v: '1份', w: 1 }, { v: '1份', w: 1 }, { v: '1份', w: 1 }], total: '共 36 顆' }, { label: '弟弟', parts: [{ v: '?', w: 1 }] }] },
  line: { min: 0, max: 2, step: 0.2, marks: [{ at: 1.4, label: '這裡' }], jumps: [{ from: 0, to: 1, label: '+1' }] }, shape: { kind: 'para', base: 8, height: 5, unit: '公分', cut: true }, box: { l: 5, w: 3, h: 4, unit: '公分' },
  calc: { op: '×', a: '34', b: '26' }, ladder: { nums: [12, 18] }, steps: { items: [{ h: '通分', b: '1/2 變 3/6' }, '加起來'] }, table: { head: ['', '酸', '鹼'], rows: [['石蕊試紙', '變紅', '變藍']] },
  flow: { items: ['蒸發', '凝結', '下雨'], loop: true }, word: { whole: '清', zh: 'ㄑㄧㄥ', parts: ['水', '青'], hint: '跟水有關' }, sent: { parts: [{ w: 'The dog', tag: '主詞' }, { w: 'runs.', tag: '動詞' }], zh: '狗在跑。' }, time: { items: [{ y: '1624 年', e: '荷蘭人到臺灣' }, { y: '1662 年', e: '鄭成功趕走荷蘭人' }] }
};
test('每一種圖都畫得出來', () => { assert.deepEqual(Object.keys(OK).sort(), [...F.kinds].sort()); for (const t in OK) assert.match(F.draw({ t, ...OK[t] }), /^<figure/, t); });
test('壞掉的資料不會壞掉畫面', () => {
  const junk = [null, undefined, 'x', -1, 1e99, NaN, [], [null], {}, [{}], ['<img onerror=1>'], true];
  for (const t of [...F.kinds, 'constructor', '__proto__', 'nope']) for (const j of junk) for (const k of ['items', 'rows', 'nums', 'parts', 'min', 'base', 'a', 'head', 'l', 'whole']) { const h = F.draw({ ...(OK[t] || {}), t, [k]: j }); assert.equal(typeof h, 'string'); assert.ok(!/<img|NaN|Infinity|undefined/.test(h), t + ' ' + k + ' ' + h.slice(0, 200)); }
});
test('直式和短除法的數字是對的', () => {
  const digits = h => h.replace(/<text[^>]*>/g, '').replace(/<\/text>/g, '').replace(/<[^>]*>/g, '|').replace(/\|+/g, '|');
  for (const [op, a, b, r] of [['×', '34', '26', '884'], ['+', '1.75', '0.4', '215'], ['-', '5', '0.36', '464'], ['×', '1.2', '0.5', '060'], ['×', '205', '30', '6150']]) assert.ok(digits(F.draw({ t: 'calc', op, a, b })).endsWith(r + '|') || digits(F.draw({ t: 'calc', op, a, b })).includes(r), op + a + b + digits(F.draw({ t: 'calc', op, a, b })));
  const h = F.draw({ t: 'ladder', nums: [24, 36] }); assert.match(h, /＝12</); assert.match(h, /＝72</);
});
test('文字：不讓網頁語法混進來，分數變直的，日期不動', () => {
  assert.ok(!/<script|<img/.test(F.reply('<script>x</script> <img src=x>')));
  assert.match(F.reply('答案是 3又1/4 個'), /class="mw">3/); assert.ok(!/mf/.test(F.reply('考試是 1/13 日')));
  assert.match(F.reply('看圖\n```圖\n{"t":"fbar"', false), /正在畫圖/); assert.ok(!/正在畫圖/.test(F.reply('看圖\n```圖\n{"t":"fbar"', true)));
});
test('回答不管斷在哪裡，都不會露出程式碼', () => {
  const j = '{"t":"fbar","items":[{"n":1,"d":2}]}', T = ['看圖\n```圖\n' + j + '\n```\n懂了嗎', '看圖\n```圖 ' + j + '```\n懂了嗎', '```json\n' + j + '\n```', '```\n[' + j + ',' + j + ']\n```\n好'];
  for (const t of T) { for (let i = 0; i <= t.length; i++) for (const d of [false, true]) { const h = F.reply(t.slice(0, i), d); assert.ok(!/"t"|&quot;|`|\{/.test(h), i + ' ' + h); } assert.match(F.reply(t, true), /<svg/); }
});
