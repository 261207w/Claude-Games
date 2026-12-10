# python3 tools/shots.py <html> <prefix>  -> title / mid-play / game-over screenshots at phone-portrait and laptop sizes
import sys, os, asyncio
from playwright.async_api import async_playwright
html, prefix = sys.argv[1], sys.argv[2]
url = "file://" + os.path.abspath(html) + "?seed=11&mute"
CASES = [("phone", dict(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True, device_scale_factor=2)),
         ("laptop", dict(viewport=dict(width=1440, height=900)))]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, args in CASES:
            ctx = await b.new_context(**args); page = await ctx.new_page(); errs = []
            page.on("pageerror", lambda e: errs.append(str(e)))
            await page.goto(url); await page.wait_for_timeout(1800)
            await page.screenshot(path=f"{prefix}-{name}-title.png")
            await page.keyboard.press("Space"); await page.wait_for_timeout(300)
            # mash: alternate hold/release so the shield moves and things get destroyed
            shot = False
            for i in range(160):
                await page.keyboard.down("Space"); await page.wait_for_timeout(260); await page.keyboard.up("Space"); await page.wait_for_timeout(340)
                st = await page.evaluate("({m:__lab.ui.mode,w:__lab.state.wave,sc:__lab.state.score})")
                if not shot and st["w"] >= 3: await page.screenshot(path=f"{prefix}-{name}-play.png"); shot = True
                if st["m"] == "over": break
            await page.wait_for_timeout(1500); await page.screenshot(path=f"{prefix}-{name}-over.png")
            print(name, "final", st, "errors", errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
