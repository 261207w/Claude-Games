# python3 tools/viewports.py <html> <prefix> : play-state screenshot (bot-driven) at 5 screen shapes + console error check
import sys, os, asyncio
from playwright.async_api import async_playwright
html, prefix = sys.argv[1], sys.argv[2]; url = "file://" + os.path.abspath(html) + "?seed=21&mute"
V = [("phone-portrait", 390, 844, True), ("phone-landscape", 844, 390, True), ("tablet-portrait", 820, 1180, True), ("laptop", 1440, 900, False), ("laptop-small", 1280, 720, False)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, w, h, touch in V:
            ctx = await b.new_context(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1)
            page = await ctx.new_page(); errs = []
            page.on("pageerror", lambda e: errs.append(str(e))); page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            await page.goto(url); await page.wait_for_timeout(500); await page.keyboard.press("Space")
            for i in range(60):
                await page.keyboard.down("Space"); await page.wait_for_timeout(230); await page.keyboard.up("Space"); await page.wait_for_timeout(300)
                st = await page.evaluate("({m:__lab.ui.mode,w:__lab.state.wave,n:__lab.state.shots.length})")
                if st["m"] == "over": await page.keyboard.press("Space"); await page.wait_for_timeout(900); await page.keyboard.press("Space")
                if st["n"] >= 3 and st["w"] >= 2: break
            await page.screenshot(path=f"{prefix}-{name}.png"); print(f"{name:16} wave {st['w']} shots {st['n']}  errors={errs}")
            await ctx.close()
        await b.close()
asyncio.run(main())
