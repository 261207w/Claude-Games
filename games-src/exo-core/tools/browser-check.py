# python3 tools/browser-check.py <html> <outprefix>
# Loads the game in headless Chromium at phone / laptop sizes, drives it with touch, keyboard and mouse,
# reports whether the sim advanced, captures screenshots, and records console errors.
import sys, json, asyncio, os
from playwright.async_api import async_playwright
html, prefix = sys.argv[1], sys.argv[2]
url = "file://" + os.path.abspath(html) + "?log&seed=7"
CASES = [
  ("phone-portrait",  dict(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True, device_scale_factor=2), "touch"),
  ("phone-landscape", dict(viewport=dict(width=844, height=390), has_touch=True, is_mobile=True, device_scale_factor=2), "touch"),
  ("laptop",          dict(viewport=dict(width=1440, height=900)), "key"),
  ("laptop-click",    dict(viewport=dict(width=1280, height=720)), "mouse"),
]
async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, ctxargs, mode in CASES:
            ctx = await b.new_context(**ctxargs)
            page = await ctx.new_page(); errs = []
            page.on("console", lambda m, errs=errs: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e, errs=errs: errs.append(str(e)))
            await page.goto(url); await page.wait_for_timeout(300)
            vp = ctxargs["viewport"]
            async def press(ms):
                if mode == "touch":
                    await page.evaluate("""(ms)=>{const c=document.getElementById('c');const r=c.getBoundingClientRect();
                      const mk=(t)=>new PointerEvent(t,{pointerId:5,pointerType:'touch',clientX:r.width/2,clientY:r.height/2,bubbles:true,isPrimary:true});
                      c.dispatchEvent(mk('pointerdown'));setTimeout(()=>c.dispatchEvent(mk('pointerup')),ms);}""", ms)
                elif mode == "key":
                    await page.keyboard.down("Space"); await page.wait_for_timeout(ms); await page.keyboard.up("Space")
                else:
                    await page.mouse.move(vp["width"]/2, vp["height"]/2); await page.mouse.down(); await page.wait_for_timeout(ms); await page.mouse.up()
            await press(120); await page.wait_for_timeout(400)
            mode_after = await page.evaluate("__lab.ui.mode")
            for _ in range(6):
                await press(80); await page.wait_for_timeout(250)
            await page.wait_for_timeout(300)
            r = await page.evaluate("({mode:__lab.ui.mode,t:__lab.ui.t,scale:__lab.ui.scale,held:__lab.heldLog.reduce((a,b)=>a+b,0),n:__lab.heldLog.length})")
            await page.screenshot(path=f"{prefix}-{name}.png")
            r["started_after_first_press"] = mode_after == "play"; r["errors"] = errs; out[name] = r
            await ctx.close()
        await b.close()
    print(json.dumps(out, indent=1))
asyncio.run(main())
