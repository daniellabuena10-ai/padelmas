# Capturas de la app a pantalla completa de iPhone para la portada (img/land*.jpg)
import asyncio, os, shutil, subprocess, re, time
from playwright.async_api import async_playwright
SRC = os.getcwd(); TMP = "/tmp/site"; OUT = os.path.join(SRC, "demo", "land")
shutil.rmtree(TMP, ignore_errors=True); shutil.copytree(SRC, TMP, ignore=shutil.ignore_patterns(".git", "demo"))
h = open(f"{TMP}/index.html").read()
h = "\n".join(l for l in h.split("\n") if "gstatic.com/firebasejs" not in l and "cloudflareinsights" not in l)
open(f"{TMP}/index.html", "w").write(h)
if os.path.exists(f"{TMP}/sw.js"): os.remove(f"{TMP}/sw.js")
os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(["python3", "-m", "http.server", "8813", "--directory", TMP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(**{**p.devices["iPhone 13"], "viewport": {"width": 390, "height": 844}}); q = await c.new_page()
        await q.goto("http://localhost:8813/index.html"); await q.wait_for_timeout(800)
        await q.evaluate("""localStorage.setItem('ritmo-local',JSON.stringify({user:{uid:'local',email:'hola@padelmas.club',name:'Daniel'},perfil:{nombre:'Daniel',onb:1,padel:{lado:'reves',nivel0:3}}}));
          localStorage.setItem('pm-recpala',JSON.stringify({nivel:2,estilo:2,lado:'reves',extras:[],marcas:[],precio:0,max:0,texto:''}))""")
        await q.goto("http://localhost:8813/index.html"); await q.wait_for_timeout(6000)
        await q.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); await q.wait_for_timeout(3000)
        await q.evaluate("""(()=>{const S=[[[6,4],[6,3]],[[6,2],[4,6],[6,4]],[[3,6],[6,4],[7,5]],[[6,4],[6,4]],[[4,6],[3,6]],[[6,3],[7,6]],[[2,6],[6,4],[6,3]]];
          S.forEach((sets,i)=>{const a={id:'demo'+i,deporte:'padel',fecha:new Date(Date.now()-(S.length-i)*3*864e5).toISOString(),dur:5400,dist:0,fuente:'manual',padel:{sets,comp:null,riv:[],club:'',tipo:'amistoso',lado:'reves'}};state.act[a.id]=a;store.save('act',a);});
          view='inicio';render();window.scrollTo(0,0)})()"""); await q.wait_for_timeout(2500)
        await q.screenshot(path=f"{OUT}/land1.jpg", type="jpeg", quality=88)
        await q.evaluate("tdCat='pala';tdOrden='top';view='material';gearSeg='tienda';render();window.scrollTo(0,0)"); await q.wait_for_timeout(2500)
        await q.evaluate("(()=>{const g=document.querySelector('.tdgrid');if(g)window.scrollTo(0,g.getBoundingClientRect().top+scrollY-150)})()"); await q.wait_for_timeout(4000)
        await q.screenshot(path=f"{OUT}/land2.jpg", type="jpeg", quality=88)
        await q.evaluate("view='padel';render();window.scrollTo(0,0)"); await q.wait_for_timeout(2500)
        await q.screenshot(path=f"{OUT}/land3.jpg", type="jpeg", quality=88)
        await b.close()
asyncio.run(main()); srv.terminate()
print(os.listdir(OUT))
