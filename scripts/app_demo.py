"""Capturas paso a paso del test de pala en padelmas.club (para el vídeo de presentación)."""
import asyncio, json, os
from playwright.async_api import async_playwright
OUT = "demo"; os.makedirs(OUT, exist_ok=True)
META = []
async def shot(pg, name, tap=None):
    await pg.screenshot(path=f"{OUT}/{len(META):02d}_{name}.png")
    META.append({"i": len(META), "name": name, "tap": tap})
async def center(loc):
    b = await loc.bounding_box(); return [b["x"] + b["width"] / 2, b["y"] + b["height"] / 2] if b else None
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(**p.devices["iPhone 13"], locale="es-ES")
        pg = await ctx.new_page()
        await pg.goto("https://padelmas.club/", wait_until="networkidle"); await pg.wait_for_timeout(2500)
        await shot(pg, "landing")
        b = pg.locator("#goPala"); t = await center(b); await b.click(); await pg.wait_for_timeout(1200)
        META[-1]["tap"] = t
        for step in range(14):
            await shot(pg, f"paso{step}")
            if await pg.locator("#sheet .rwhero").count(): break
            if await pg.locator("#rpAll").count():
                l = pg.locator("#rpAll"); META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(900); continue
            ta = pg.locator("#rpT")
            if await ta.count():
                await ta.click(); await ta.type("Juego de revés y quiero más control", delay=35); await shot(pg, f"paso{step}_texto")
                l = pg.locator("#rpNext"); META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(3500); continue
            multi = await pg.locator("#sheet .rwopts.multi").count()
            opts = pg.locator("#sheet .rwopt")
            n = await opts.count()
            if n:
                k = 1 if n > 1 else 0
                l = opts.nth(k); META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(500)
                if multi:
                    await shot(pg, f"paso{step}_sel")
                    l = pg.locator("#rpNext"); META[-1]["tap"] = await center(l); await l.click()
                await pg.wait_for_timeout(900); continue
            l = pg.locator("#rpNext")
            if await l.count(): META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(900); continue
            break
        await pg.wait_for_timeout(2500); await shot(pg, "resultado")
        for k in range(3):
            await pg.evaluate("(()=>{const s=document.querySelector('#sheet .sb')||document.querySelector('#sheet');s.scrollBy(0,420)})()"); await pg.wait_for_timeout(1200)
            await shot(pg, f"resultado_scroll{k}")
        json.dump(META, open(f"{OUT}/meta.json", "w"), indent=1)
        await br.close()
asyncio.run(main())
