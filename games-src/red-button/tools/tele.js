const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.__docs = {}; window.claude = { use: async n => n === "db" ? { collection: c => ({ doc: id => ({ set: async d => { window.__docs[c + "/" + id] = JSON.parse(JSON.stringify(d)); } }) }) } : null }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/claude-games/public/games/red-button/index.html'); await p.tap('#play');
  for (let i = 0; i < 40; i++) { await p.tap('#big'); await p.waitForTimeout(60); }
  await p.evaluate(() => { __rb.S.p = 1e4; __rb.buyGen(__rb.GENS[0]); __rb.startEvent("gold"); __rb.TL.sample(); });
  await p.waitForTimeout(5200);
  await p.evaluate(() => __rb.TL.send(true)); await p.waitForTimeout(300);
  console.log(JSON.stringify(await p.evaluate(() => window.__docs)).slice(0, 900)); console.log(errs); await b.close();
})();
