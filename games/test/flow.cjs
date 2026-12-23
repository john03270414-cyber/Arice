// node flow.cjs boat —— 用真的點擊走完整流程（遊戲照實際時間跑）：自己玩→再玩一次→回選單→雙人對戰→再比一次→回選單
const { serve, chrome } = require('./pw.cjs');
const DIR = { boat: 'boat', sun: 'sun', mackay: 'mackay', canal: 'canal' };
(async () => {
  const L = process.argv[2] || 'boat', srv = await serve(), b = await chrome(); const out = [];
  for (const [vn, w, h] of [['L', 1180, 820], ['P', 820, 1180]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(`http://localhost:8123/${DIR[L]}/?test&live&dur=10`); await p.waitForFunction('window.READY');
    const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }, sel);
    const st = () => p.evaluate(() => GAME.G.st);
    // 玩到結束：一直亂點畫面（像小朋友），題目出來就點一個選項
    const playToEnd = async (duel) => { const t0 = Date.now(); let k = 0;
      while (Date.now() - t0 < 150000) {
        const s = await st(); if (s === 'end') return true;
        if (await vis('#ask')) { const bs = await p.$$('#ask button'); if (bs.length) { try { await bs[Math.floor(Math.random() * bs.length)].click({ timeout: 800 }); } catch (e) { } } await p.waitForTimeout(400); continue; }
        if (s === 'play') { k++; const x = 40 + Math.random() * (w - 80), y = (duel && h > w ? (k % 2 ? h * .25 : h * .75) : h * (.35 + Math.random() * .6)); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + (Math.random() - .5) * 300, y, { steps: 4 }); await p.mouse.up(); if (k % 5 === 0) await p.keyboard.press(['a', 'd', 's', 'w', 'ArrowUp', 'ArrowDown', ' '][k % 7]); }
        await p.waitForTimeout(120);
      } return false; };
    const r = {};
    await p.click('#go'); await p.waitForTimeout(500); r.solo1 = await playToEnd(false); r.sc1 = await p.evaluate(() => GAME.SCENE.score());
    await p.click('#again'); await p.waitForTimeout(600); r.again = await st(); r.reset = await p.evaluate(() => GAME.SCENE.score()); r.hud = await p.evaluate(() => document.querySelector('#hud').innerText.replace(/\s+/g, ' ').slice(0, 30));
    r.solo2 = await playToEnd(false);
    await p.click('#home'); await p.waitForTimeout(500); r.menu = await vis('#title');
    await p.click('#m-duel'); await p.waitForTimeout(400); for (const bt of await p.$$('#duel [data-r]')) await bt.click(); await p.waitForTimeout(2800); r.duelSt = await st();
    r.duel1 = await playToEnd(true); r.duelEnd = (await p.evaluate(() => document.querySelector('#end').innerText.split('\n').slice(0, 3).join(' ')));
    await p.click('#again'); await p.waitForTimeout(400); r.cards = await vis('#duel'); for (const bt of await p.$$('#duel [data-r]')) await bt.click(); await p.waitForTimeout(2800); r.duel2 = await playToEnd(true);
    await p.click('#home'); await p.waitForTimeout(500); r.menu2 = await vis('#title'); r.st = await st();
    await p.click('#go'); await p.waitForTimeout(800); r.solo3 = await st(); r.reset3 = await p.evaluate(() => GAME.SCENE.score());
    console.log(L, vn, JSON.stringify(r), 'errors', errs); await p.close();
  }
  await b.close(); srv.close();
})();
