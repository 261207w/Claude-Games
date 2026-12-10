# python3 tools/shots2.py <html> <outdir> [cases]  -- walks every screen at phone/laptop sizes, taps real rects, saves screenshots, prints console errors
import sys, os, asyncio, json
from playwright.async_api import async_playwright
html, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
url = "file://" + os.path.abspath(html) + "?seed=11&mute"
CASES = [("portrait", dict(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True, device_scale_factor=2)),
         ("landscape", dict(viewport=dict(width=844, height=390), has_touch=True, is_mobile=True, device_scale_factor=2)),
         ("laptop", dict(viewport=dict(width=1280, height=720)))]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, args in CASES:
            ctx = await b.new_context(**args); page = await ctx.new_page(); errs = []
            page.on("console", lambda m, errs=errs: errs.append(m.text) if m.type == "error" else None); page.on("pageerror", lambda e, errs=errs: errs.append(str(e)))
            await page.goto(url); await page.wait_for_timeout(500)
            shot = lambda tag: page.screenshot(path=f"{out}/{name}-{tag}.png")
            async def click_rect(expr):
                r = await page.evaluate(expr)
                if r: await page.mouse.click(r["x"] + r["w"] / 2, r["y"] + r["h"] / 2)
                return bool(r)
            await shot("1title"); await page.mouse.click(50, 50); await page.wait_for_timeout(900); await shot("2menu")
            await page.evaluate("__lab.ui.go('settings')"); await page.wait_for_timeout(300); await shot("3settings")
            await page.evaluate("__lab.ui.go('replays')"); await page.wait_for_timeout(300); await shot("4replays-empty")
            await page.evaluate("__lab.ui.toMenu()"); await page.wait_for_timeout(300)
            await page.evaluate("__lab.ui.openShop('tree')"); await page.wait_for_timeout(700); await shot("5tree")
            await click_rect("(()=>{const r=__lab.V.shop.rects[3+4];return r})()"); await page.wait_for_timeout(300); await shot("5tree-sel")
            await page.evaluate("__lab.ui.toggleShop()"); await page.wait_for_timeout(200)
            await page.evaluate("__lab.ui.openShop('styles')"); await page.wait_for_timeout(700); await shot("6styles")
            await page.evaluate("__lab.ui.toggleShop()"); await page.wait_for_timeout(200)
            await page.evaluate("__lab.ui.startGame('classic')"); await page.wait_for_timeout(4000); await shot("7play")
            for _ in range(60):
                if await page.evaluate("__lab.ui.mode") == "over": break
                await page.wait_for_timeout(1000)
            await page.wait_for_timeout(1500); await shot("8over")
            ok = await click_rect("(()=>{const r=__lab.V.over.rects[1];return r})()"); await page.wait_for_timeout(500); await shot("8over-saved")
            await page.evaluate("__lab.ui.toMenu()"); await page.wait_for_timeout(200); await page.evaluate("__lab.ui.go('replays')"); await page.wait_for_timeout(400); await shot("9replays")
            await click_rect("(()=>__lab.V.rep.rects[0])()"); await page.wait_for_timeout(200); await click_rect("(()=>__lab.V.rep.rects[0])()"); await page.wait_for_timeout(2500); await shot("10watch")
            print(name, "mode", await page.evaluate("__lab.ui.mode"), "saved-click", ok, "errors", errs[:5])
            await ctx.close()
        await b.close()
asyncio.run(main())
