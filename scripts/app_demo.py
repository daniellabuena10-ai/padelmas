"""Capturas paso a paso del test de pala en padelmas.club (para vídeos). Varios perfiles."""
import asyncio, json, os
from playwright.async_api import async_playwright
PROFILES = json.loads(os.environ.get("PROFILES") or '[{"id":"p1","single":[1,1,1,1],"extras":[1],"texto":"Juego de revés y quiero más control"}]')
async def center(loc):
    b = await loc.bounding_box(); return [b["x"] + b["width"] / 2, b["y"] + b["height"] / 2] if b else None
async def run(p, prof):
    OUT = f"demo/{prof['id']}"; os.makedirs(OUT, exist_ok=True); META = []
    async def shot(pg, name, tap=None):
        await pg.screenshot(path=f"{OUT}/{len(META):02d}_{name}.png"); META.append({"i": len(META), "name": name, "tap": tap})
    br = await p.chromium.launch(); ctx = await br.new_context(**p.devices["iPhone 13"], locale="es-ES"); pg = await ctx.new_page()
    await pg.goto("https://padelmas.club/", wait_until="networkidle"); await pg.wait_for_timeout(2500)
    await shot(pg, "landing")
    if prof.get("kind") == "zapa":
        await pg.evaluate("(async()=>{if(typeof loadCatalogo==='function')await loadCatalogo();openRecZapa()})()"); await pg.wait_for_timeout(1500)
    else:
        b = pg.locator("#goPala"); META[-1]["tap"] = await center(b); await b.click(); await pg.wait_for_timeout(1200)
    single = list(prof["single"])
    for step in range(14):
        if await pg.locator("#sheet .rwhero").count(): break
        await shot(pg, f"paso{step}")
        if await pg.locator("#rpAll").count():
            l = pg.locator("#rpAll"); META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(900); continue
        ta = pg.locator("#rpT")
        if await ta.count():
            await ta.click(); await ta.type(prof.get("texto", ""), delay=30); await shot(pg, f"paso{step}_texto")
            l = pg.locator("#rpNext"); META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(3500); continue
        multi = await pg.locator("#sheet .rwopts.multi").count(); opts = pg.locator("#sheet .rwopt"); n = await opts.count()
        if multi:
            for k in prof.get("extras", []):
                l = opts.nth(k); META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(300)
            await shot(pg, f"paso{step}_sel"); l = pg.locator("#rpNext, #zqN").first; META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(900); continue
        if n:
            k = min(single.pop(0) if single else 0, n - 1); l = opts.nth(k); META[-1]["tap"] = await center(l)
            await l.click(); await pg.wait_for_timeout(90); await shot(pg, f"paso{step}_sel"); await pg.wait_for_timeout(900); continue
        l = pg.locator("#rpNext")
        if await l.count(): META[-1]["tap"] = await center(l); await l.click(); await pg.wait_for_timeout(900); continue
        break
    await pg.wait_for_timeout(2500); await shot(pg, "resultado")
    res = await pg.evaluate("(()=>{const h=document.querySelector('#sheet .rwhero');return h?h.innerText.split('\\n').slice(0,8).join(' | '):''})()")
    for k in range(3):
        await pg.evaluate("(()=>{const s=document.querySelector('#sheet .sb')||document.querySelector('#sheet');s.scrollBy(0,420)})()"); await pg.wait_for_timeout(1200)
        await shot(pg, f"resultado_scroll{k}")
    json.dump({"meta": META, "result": res, "profile": prof}, open(f"{OUT}/meta.json", "w"), indent=1, ensure_ascii=False)
    await br.close(); print(prof["id"], "=>", res)
async def main():
    async with async_playwright() as p:
        for prof in PROFILES: await run(p, prof)
asyncio.run(main())
