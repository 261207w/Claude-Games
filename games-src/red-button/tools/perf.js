const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto('file:///home/user/claude-games/public/games/red-button/index.html'); await p.tap('#play');
  await p.evaluate(() => { const R = __rb; Object.assign(R.S, { rebuilds: 3, p: 1e8, allTotal: 1e9, runTotal: 1e8, clicks: 9000, owned: { finger: 80, bird: 60, cat: 50, piston: 40, robot: 30, factory: 20 }, seen: { pps: 1, heat: 1, vent: 1, ups: 1, stats: 1, buy: 1 } });
    window.__ft = []; let l = performance.now(); (function f() { const n = performance.now(); __ft.push(n - l); l = n; requestAnimationFrame(f); })(); });
  await p.waitForTimeout(500);
  // idle 3s
  await p.evaluate(() => __ft.length = 0); await p.waitForTimeout(3000);
  const idle = await p.evaluate(() => __ft.slice());
  // tapping 8/s for 4s via dispatching pointer events
  await p.evaluate(() => __ft.length = 0);
  await p.evaluate(() => new Promise(r => { let i = 0; const big = document.getElementById('big'); const id = setInterval(() => { const bb = big.getBoundingClientRect(); big.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: bb.x + bb.width / 2, clientY: bb.y + bb.height / 2, pointerType: 'touch' })); big.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); if (++i >= 40) { clearInterval(id); r(); } }, 100); }));
  const tap = await p.evaluate(() => __ft.slice());
  const st = a => { a = a.slice(1); const s = a.slice().sort((x, y) => x - y); return `frames ${a.length}, avg ${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)}ms, p95 ${s[Math.floor(s.length * .95)].toFixed(1)}ms, >33ms ${a.filter(x => x > 33).length}`; };
  const m = await cdp.send('Performance.enable').then(() => cdp.send('Performance.getMetrics'));
  const g = n => (m.metrics.find(x => x.name === n) || {}).value;
  console.log('idle  ', st(idle)); console.log('tapping', st(tap)); console.log('layouts', g('LayoutCount'), 'recalc', g('RecalcStyleCount'), 'script', g('ScriptDuration').toFixed(2), 'layoutDur', g('LayoutDuration').toFixed(2));
  await b.close();
})();
