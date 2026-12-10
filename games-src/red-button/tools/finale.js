const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const vp of [[390, 844], [844, 390], [1280, 720]]) {
    const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, hasTouch: true, isMobile: vp[0] < 1000 });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file:///home/user/claude-games/public/games/red-button/index.html'); await p.tap('#play');
    await p.evaluate(() => { const R = __rb; Object.assign(R.S, { rebuilds: 5, rubber: 20, runTotal: 1.2e11, allTotal: 5e11, p: 1e9, clicks: 30000, owned: { finger: 50, bird: 40 }, seen: { pps: 1, heat: 1, vent: 1, ups: 1, stats: 1, buy: 1 }, logs: 12 }); document.querySelector('[data-tab=stats]').click(); });
    await p.waitForTimeout(600);
    const wake = await p.evaluate(() => { const w = document.getElementById('wakeBtn'); return w && !w.disabled && w.textContent; });
    if (vp[0] === 390) { await p.evaluate(() => document.getElementById('wakeBtn').scrollIntoView()); await p.screenshot({ path: '/tmp/rbt/wake.png' }); }
    await p.tap('#wakeBtn'); await p.waitForTimeout(200);
    if (vp[0] === 390) { for (let i = 0; i < 100; i++) await p.tap('#big'); } else await p.evaluate(() => { for (let i = 0; i < 100; i++) __rb.press(); });
    if (vp[0] === 390) await p.screenshot({ path: '/tmp/rbt/finale.png' });
    await p.evaluate(() => { for (let i = 0; i < 50; i++) __rb.press(); });
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `/tmp/rbt/ending${vp[0]}.png` });
    const r = await p.evaluate(() => ({ ended: __rb.S.ended, overlay: !document.getElementById('ending').hidden, logs: __rb.S.logs, ach: __rb.S.ach.includes("The last press"), fin: __rb.finaleOn,
      clip: (() => { const e = document.querySelector('#ending .panel').getBoundingClientRect(); return [Math.round(e.top), Math.round(e.bottom), innerHeight, document.querySelector('#ending .panel').scrollHeight > document.querySelector('#ending .panel').clientHeight]; })() }));
    console.log(vp.join('x'), wake, JSON.stringify(r));
    await p.tap('#endOk'); await p.waitForTimeout(300);
    console.log(' after', await p.evaluate(() => [document.getElementById('ending').hidden, document.getElementById('big').className, document.getElementById('rbGoal').hidden]));
    await ctx.close();
  }
  console.log(errs); await b.close();
})();
