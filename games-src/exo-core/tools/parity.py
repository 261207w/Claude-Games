# python3 tools/parity.py <html>
# Drives the SAME scripted press pattern through touch (real CDP touch), mouse and keyboard at phone and laptop sizes,
# then compares the per-tick `held` log the simulation actually saw. Parity = same number of presses, same hold lengths (+-4 ticks),
# and a 4 ms tap still registers (latch). Also checks: multi-touch holds until the LAST finger lifts; blur releases + pauses.
import sys, os, asyncio, json
from playwright.async_api import async_playwright
html = sys.argv[1]; url = "file://" + os.path.abspath(html) + "?log&seed=5&mute"
def segs(log):
    out, i = [], 0
    while i < len(log):
        if log[i]:
            j = i
            while j < len(log) and log[j]: j += 1
            out.append(j - i); i = j
        else: i += 1
    return out
SCRIPT = [("hold", 500), ("wait", 500), ("hold", 30), ("wait", 70), ("hold", 30), ("wait", 70), ("hold", 30), ("wait", 200), ("hold", 4), ("wait", 300), ("multi", 400), ("wait", 300)]
EXPECT = [30, 2, 2, 2, 1, "multi"]
async def run(browser, label, ctxargs, method):
    ctx = await browser.new_context(**ctxargs); page = await ctx.new_page(); await page.goto(url); await page.wait_for_timeout(400)
    vp = ctxargs["viewport"]; cx, cy = vp["width"] / 2, vp["height"] / 2
    cdp = await ctx.new_cdp_session(page) if method == "touch" else None
    async def down(i=0):
        if method == "touch": await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": cx + i * 40, "y": cy, "id": i}]} if i == 0 else {"type": "touchStart", "touchPoints": [{"x": cx, "y": cy, "id": 0}, {"x": cx + 40, "y": cy, "id": 1}]})
        elif method == "mouse": await page.mouse.move(cx, cy); await page.mouse.down()
        else: await page.keyboard.down(["Space", "Enter", "KeyZ", "ArrowUp"][i])
    async def up(i=0, last=True):
        if method == "touch": await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []} if last else {"type": "touchEnd", "touchPoints": [{"x": cx, "y": cy, "id": 0}]})
        elif method == "mouse": await page.mouse.up()
        else: await page.keyboard.up(["Space", "Enter", "KeyZ", "ArrowUp"][i])
    # first press starts the run; release; then settle
    await down(); await page.wait_for_timeout(60); await up(); await page.wait_for_timeout(400)
    await page.evaluate("__lab.heldLog.length = 0")
    for kind, ms in SCRIPT:
        if kind == "hold": await down(); await page.wait_for_timeout(ms) if ms > 5 else None; await up()
        elif kind == "wait": await page.wait_for_timeout(ms)
        elif kind == "multi":
            await down(0); await page.wait_for_timeout(100); await down(1); await page.wait_for_timeout(100); await up(0, last=False); await page.wait_for_timeout(100); await up(1, last=True)
    await page.wait_for_timeout(200)
    log = await page.evaluate("__lab.heldLog.slice()"); mode_before_blur = await page.evaluate("__lab.ui.mode")
    # blur while holding must release and pause
    await down(); await page.wait_for_timeout(120); await page.evaluate("window.dispatchEvent(new Event('blur'))"); await page.wait_for_timeout(150)
    mode_after = await page.evaluate("__lab.ui.mode"); await up(); await ctx.close()
    return dict(label=label, method=method, segs=segs(log), mode_before_blur=mode_before_blur, mode_after_blur=mode_after)
async def main():
    CASES = [("phone-portrait", dict(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True, device_scale_factor=2), ["touch"]),
             ("phone-landscape", dict(viewport=dict(width=844, height=390), has_touch=True, is_mobile=True, device_scale_factor=2), ["touch"]),
             ("laptop", dict(viewport=dict(width=1440, height=900)), ["key", "mouse"])]
    res = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for label, args, methods in CASES:
            for m in methods: res.append(await run(b, label, args, m))
        await b.close()
    ok = True
    for r in res:
        sg = r["segs"]; mouse = r["method"] == "mouse"
        # relative criteria (CDP touch dispatch adds ~1-2 ticks of latency; that is the harness, not the game)
        c_count = len(sg) == 6
        c_long = c_count and 27 <= sg[0] <= 38
        c_taps = c_count and all(1 <= x <= 7 for x in sg[1:4])
        c_tiny = c_count and sg[4] >= 1                   # a 4 ms tap must still register (latch)
        c_multi = c_count and (mouse or sg[5] >= 16)      # holds until the LAST finger/key lifts (single-button mouse can't test this)
        c_blur = r["mode_after_blur"] == "paused"
        c = all([c_count, c_long, c_taps, c_tiny, c_multi, c_blur]); ok &= c
        why = [n for n, v in zip(["count", "long", "taps", "tiny", "multi", "blur"], [c_count, c_long, c_taps, c_tiny, c_multi, c_blur]) if not v]
        print(f"{'PASS' if c else 'FAIL'}  {r['label']:16} {r['method']:6} segments(ticks)={sg}  blur: {r['mode_before_blur']} -> {r['mode_after_blur']}  {('failed: ' + ','.join(why)) if why else ''}")
    print("PARITY:", "ALL PASS" if ok else "FAILURES")
asyncio.run(main())
