// node race.cjs sun 8 —— 一個老師加 N 個學生的全班比賽（假的 Firestore，照 firestore.rules 檢查每一筆寫入）
const { serve, chrome, MISS } = require('./pw.cjs'), mock = require('./mock.cjs'), fs = require('fs');
const NAMES = ['王小明', '陳怡君', '林冠宇', '張雅婷', '黃志豪', '李欣怡', '吳承恩', '劉子涵', '蔡宜蓁', '楊博翔', '許家豪', '鄭雅文'];
(async () => {
  const L = process.argv[2] || 'sun', NP = +(process.argv[3] || 6), DIR = { sun: 'sun', mackay: 'mackay', canal: 'canal', vote: 'vote', boat: 'boat' }[L], T = { sun: 'zh2', mackay: 'zh3', canal: 'zh4', vote: 'zh5', boat: 'zh1' }[L], out = '/tmp/race_' + L; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(8123, true), b = await chrome(), errs = [];
  const mk = async (teacher, vp) => { const c = await b.newContext({ viewport: vp, hasTouch: !teacher }); await mock.attach(c, { teacher }); await c.addInitScript({ path: __dirname + '/bots.js' }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto(`http://localhost:8123/${DIR}/?test=1`); await p.waitForFunction('window.READY===true', null, { timeout: 60000 }); await p.waitForTimeout(500); return p; };
  const Tp = await mk(true, { width: 1366, height: 768 }), shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` });
  console.log('老師的選單：', await Tp.textContent('#m-race')); await Tp.click('#m-race'); await Tp.waitForTimeout(300); await shot(Tp, 't_home');
  await Tp.click('[data-a=new]'); await Tp.waitForTimeout(400);
  const S = []; for (let i = 0; i < NP; i++) { const p = await mk(false, i % 2 ? { width: 1180, height: 820 } : { width: 390, height: 844 }); await p.waitForSelector('#nm', { timeout: 8000 }); if (!i) await shot(p, 's_name'); await p.type('#nm', NAMES[i].slice(0, 1)); if (i === NP - 1) await p.waitForTimeout(4200); await p.type('#nm', NAMES[i].slice(1)); if (await p.inputValue('#nm') !== NAMES[i]) console.log('名字被清掉！', i); await p.click('#nmok'); await p.waitForTimeout(250); S.push(p); }
  await Tp.waitForTimeout(1500); await shot(Tp, 't_lobby'); await shot(S[0], 's_lobby'); console.log('大廳：', (await Tp.textContent('.cnt')).trim());
  await Tp.click('[data-a=start]');
  await Promise.all(S.map(async (p, i) => { try { await p.waitForFunction(() => GAME.G.st === 'play', null, { timeout: 15000 }); } catch (e) { console.log('沒開始', i, await p.evaluate(() => JSON.stringify({ st: GAME.G.st, view: GAME.race.view }))); } }));
  console.log('全部開始了');
  let hitSeen = 0;
  for (let k = 0; k < 80; k++) {
    const R = await Promise.all(S.map((p, i) => p.evaluate(([L, sk]) => DRIVE(L, 3, sk), [L, .95 - .8 * i / NP])));
    hitSeen += (await Promise.all(S.map(p => p.evaluate(() => { const l = KF.S.L[0]; return !!(l.dust > 0 || l.rain > 0 || l.hitT > 0 || l.fog > 0); })))).filter(Boolean).length;
    await Tp.waitForTimeout(600);
    if (k === 10) { await shot(Tp, 't_live'); await shot(S[0], 's_play'); console.log('中途：', R.map(r => `${r.sc}(${r.rank}/${r.of})`).join(' ')); }
    if (R.every(r => r.st !== 'play')) break;
  }
  console.log('被風沙吹到的次數（取樣）：', hitSeen);
  for (const p of S) await p.evaluate(() => { for (let i = 0; i < 200; i++) GAME.step(1 / 30); });
  await Tp.waitForTimeout(5500); await shot(Tp, 't_end'); await shot(S[0], 's_end'); await shot(S[NP - 1], 's_end_last');
  console.log('學生看到：', (await S[0].textContent('#race')).replace(/\s+/g, ' ').slice(0, 80));
  const room = mock.store.get('camp_rooms/' + T); console.log('房間：', room && room.st, (room.top || []).map(t => t.n + ':' + t.s).join(' '));
  console.log('老師畫面：', (await Tp.textContent('#host')).replace(/\s+/g, ' ').slice(0, 200));
  // 再比一場：學生自己回來
  await Tp.click('[data-a=new]'); await Tp.waitForTimeout(1800); console.log('第二場大廳：', (await Tp.textContent('.cnt')).trim());
  await Tp.click('[data-a=start]'); await S[1].waitForFunction(() => GAME.G.st === 'play', null, { timeout: 15000 }); await Promise.all(S.map(p => p.evaluate(L => DRIVE(L, 15, .8), L)));
  await Tp.waitForTimeout(4000); await Tp.click('[data-a=stop]'); await S[1].waitForTimeout(1500); await S[1].evaluate(() => { for (let i = 0; i < 120; i++) GAME.step(1 / 30); }); await S[1].waitForTimeout(600);
  console.log('提早結束後學生：', await S[1].evaluate(() => GAME.G.st + ' ' + GAME.race.view));
  // 自己玩的成績
  const sp = S[2]; await sp.evaluate(() => { GAME.race.view = ''; document.getElementById('race').hidden = true; GAME.menu(); GAME.start('solo'); }); await sp.evaluate(L => DRIVE(L, 200, .7), L); await sp.evaluate(() => { for (let i = 0; i < 600 && GAME.G.st !== 'end'; i++) GAME.step(1 / 30); }); await sp.waitForTimeout(800);
  await Tp.click('[data-a=home]').catch(() => { }); await Tp.waitForTimeout(300); await Tp.click('[data-a=day]'); await Tp.waitForTimeout(1200); await shot(Tp, 't_day'); console.log('練習成績：', (await Tp.textContent('#day')).replace(/\s+/g, ' ').slice(0, 160));
  console.log('寫入統計', JSON.stringify(mock.stats())); console.log('404', MISS); console.log('錯誤', errs);
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
