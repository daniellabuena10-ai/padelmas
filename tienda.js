// ===== Pádel+ · Catálogo real de Padel Market (data/catalogo.json, se actualiza cada noche) =====
let CAT = null, CATBY = {}, catLoading = null;
// Copia guardada en el móvil: así la primera pantalla sale ya con fotos y precios, sin parpadeos
try { const c = JSON.parse(localStorage.getItem("pm-cat") || "null"); if (c && c.p) { CAT = c; CATBY = Object.fromEntries(c.p.map(p => [p.i, p])); } } catch {}
const eur = n => n == null ? "" : n.toLocaleString("es-ES", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";
function loadCatalogo() {
  if (catLoading) return catLoading;
  const had = !!CAT, oldT = CAT && CAT.t;
  catLoading = fetch("data/catalogo.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.p) return CAT; if (d.t === oldT) return CAT;
    CAT = d; CATBY = Object.fromEntries(d.p.map(p => [p.i, p]));
    try { localStorage.setItem("pm-cat", JSON.stringify(d)); } catch {}
    // Si ya se veía la tienda con datos, no redibujamos Inicio (evita el salto); la tienda sí se refresca
    if (typeof view !== "undefined" && !sheetOpen && (!had ? ["material", "inicio"].includes(view) : view === "material")) render();
    return d;
  }).catch(() => CAT);
  return catLoading;
}
// Producto real enlazado a una de nuestras fichas
function realOf(g) { if (g && g._r) return CATBY[g._r.i] || g._r; return CAT && g && CAT.match && CATBY[CAT.match[g.id]] || null; }
function dto(p) { return p.o && p.o > p.p ? Math.round((1 - p.p / p.o) * 100) : 0; }
function precioReal(p) { return `<span class="num" style="color:var(--ink)">${eur(p.p)}</span>${p.o ? ` <s class="tiny mute">${eur(p.o)}</s>` : ""}${dto(p) >= 5 ? ` <span class="dtob">-${dto(p)}%</span>` : ""}`; }
// Pocos tamaños fijos: así la foto ya está en caché cuando abres la ficha
const FOTO_W = [250, 400, 600];
function fotoW(size) { const w = size * 2.4; return FOTO_W.find(x => x >= w) || 600; }
function fotoUrl(u, size) { return /cdn\.shopify\.com/.test(u) ? u + (u.includes("?") ? "&" : "?") + "width=" + fotoW(size) : u; }
const fotoPre = new Set();
function fotoPrecarga(p, size) { if (!p || !p.f) return; const u = fotoUrl(p.f, size || 230); if (fotoPre.has(u)) return; fotoPre.add(u); const i = new Image(); i.referrerPolicy = "no-referrer"; i.decoding = "async"; i.src = u; }
// Ficha: enseña al momento la foto que ya tenemos (más pequeña) y la cambia por la grande en cuanto llega
function fotoProg(p, size) {
  const hi = fotoUrl(p.f, size), base = String(p.f).split("?")[0];
  const have = [...document.images].filter(i => i.complete && i.naturalWidth && i.src.split("?")[0] === base).sort((a, b) => b.naturalWidth - a.naturalWidth)[0];
  const html = fotoReal(p, size).replace("<img ", '<img fetchpriority="high" loading="eager" ');
  if (!have || have.src === hi) return html;
  const id = "fp" + Math.random().toString(36).slice(2, 9);
  const im = new Image(); im.referrerPolicy = "no-referrer"; im.onload = () => { const e = document.getElementById(id); if (e) e.src = hi; }; im.src = hi;
  return html.replace("<img ", `<img id="${id}" `).replace(`src="${esc(hi)}"`, `src="${esc(have.src)}"`);
}
// Precarga la foto grande al pasar el ratón o al tocar una pala, antes de que se abra la ficha
(function () {
  const pre = e => { const t = e.target.closest && e.target.closest("[data-gear],[data-fp],[data-bp],[data-cf]"); if (!t || typeof CAT === "undefined" || !CAT) return;
    let p = null; const id = t.dataset.fp || t.dataset.bp || t.dataset.cf; if (id) p = CAT.p.find(x => x.i === id);
    else if (t.dataset.gear && typeof gearOf === "function" && typeof realOf === "function") { const g = gearOf(t.dataset.gear); p = g && realOf(g); }
    if (p) fotoPrecarga(p, 230); };
  document.addEventListener("pointerover", pre, { passive: true }); document.addEventListener("pointerdown", pre, { passive: true }); document.addEventListener("touchstart", pre, { passive: true });
})();
function fotoReal(p, size) { return `<img src="${esc(fotoUrl(p.f, size))}" alt="${esc(p.n)}" decoding="async" referrerpolicy="no-referrer" style="width:${size}px;height:${size}px;object-fit:contain;border-radius:14px" onerror="this.style.opacity=0">`; }
// Precarga las fotos que se ven nada más entrar (para que la pantalla aparezca ya completa)
function fotosListas(root, max) { const imgs = [...(root || document).querySelectorAll("img")].slice(0, 8).filter(i => !i.complete); return imgs.length ? Promise.race([Promise.all(imgs.map(i => new Promise(r => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); }))), new Promise(r => setTimeout(r, max))]) : Promise.resolve(); }

// ---------- Tienda (en Material) ----------
let tdCat = "pala", tdQ = "", tdOrden = "top", tdN = 30, tdGen = "", tdSuela = "";
// Carpetas de ropa: cada prenda va a su tipo por el nombre
const ROPA_TIPOS = [["cami", "Camisetas", /camiseta|t ?shirt|\btee\b|tirantes|tank|\btop\b/], ["polo", "Polos", /\bpolo\b/], ["sudad", "Sudaderas y chaquetas", /sudadera|hoodie|chaqueta|jacket|cortavientos|jersey|sweat|forro|anorak|plumas|chaleco/], ["pant", "Pantalones y shorts", /short|pantal|bermuda|\bpants?\b/], ["falda", "Faldas y vestidos", /falda|skirt|skort|vestido|dress/], ["mallas", "Mallas y leggings", /malla|legging|tight/], ["chandal", "Chándal", /chandal|tracksuit|conjunto/], ["inter", "Ropa interior y sujetadores", /sujetador|bra\b|boxer|slip|interior/]];
let tdTipo = "";
const ropaTipo = p => { const s = norm2(p.n); const r = ROPA_TIPOS.find(x => x[2].test(s)); return r ? r[0] : ""; };
function ropaCarpetasHTML() {
  if (!CAT) return "";
  const base = CAT.p.filter(p => p.c === "ropa" && !p.x && p.f && (!tdGen || p.g === tdGen) && !/\bjr\b|junior|nino|nina|kids/.test(norm2(p.n)));
  const grupos = ROPA_TIPOS.map(([k, n]) => { const L = base.filter(p => ropaTipo(p) === k); const f = L.sort((a, b) => dto(b) - dto(a))[0]; return { k, n, c: L.length, f }; }).filter(g => g.c >= 3 || g.k === tdTipo);
  return `<div class="sec" style="margin:4px 2px 8px">¿Qué buscas?</div><div class="rpgrid">${grupos.map(g => `<button data-r="${g.k}" class="${tdTipo === g.k ? "on" : ""}"><span class="rpimg">${g.f ? fotoReal(g.f, 90) : ""}</span><b>${g.n}</b><small>${g.c} prendas</small></button>`).join("")}</div>${tdTipo ? `<button class="link tiny" data-r="" style="margin:0 2px 10px;font-size:13px">✕ Ver toda la ropa</button>` : ""}`;
}
const TD_SUELAS = [["", "Todas", "", ""], ["e", "Espiga", "〰️", "Agarre y deslizamiento controlado. La más usada: pistas de césped con arena."], ["o", "Omni", "⚫", "Máximo agarre. Para pistas con mucha arena o muy resbaladizas."], ["h", "Híbrida", "🔀", "Espiga + omni. Si juegas en clubes distintos o no sabes cómo es tu pista."], ["a", "Amortiguadas", "☁️", "Más comodidad y menos impacto en rodillas y tobillos. Para jugar muchas horas."]];
const TD_CATS = [["pala", "Palas"], ["zapa", "Zapatillas"], ["ropa", "Ropa"], ["acces", "Accesorios"]];
function tiendaHTML(fija) {
  if (fija) tdCat = fija;
  if (!CAT) { loadCatalogo(); return `<div class="card empty"><p>${catLoading ? "Cargando el catálogo de Padel Market…" : "El catálogo se está preparando. Vuelve en un rato."}</p></div>`; }
  const qs = norm2(tdQ).split(/\s+/).filter(Boolean);
  const kidQ = /\bjr\b|junior|nin|kid/.test(norm2(tdQ));
  let L = CAT.p.filter(p => p.c === tdCat && !p.x && (!tdGen || p.g === tdGen) && (tdCat !== "ropa" || !tdTipo || ropaTipo(p) === tdTipo) && (tdCat !== "zapa" || !tdSuela || (tdSuela === "a" ? p.a : p.s === tdSuela || (tdSuela !== "h" && p.s === "h"))) && (kidQ || tdCat === "pala" || !/\bjr\b|junior|nino|nina|kids/.test(norm2(p.n))) && (!qs.length || (s => qs.every(w => s.includes(w)))(norm2(`${p.m} ${p.n}`))));
  const TOPM = ["nox", "bullpadel", "adidas", "head", "babolat", "siux", "starvie", "star vie", "wilson", "black crown", "kombat", "drop shot", "asics"];
  const rec = new Set(Object.values(CAT.match || {}));
  const score = p => (rec.has(p.i) ? 100 : 0) + (dto(p) * 2) + (TOPM.some(m => norm2(p.m || p.n).startsWith(m)) ? 20 : 0) + (/\bjr\b|junior|nino|nina|kids/.test(norm2(p.n)) ? -40 : 0) + Math.min(10, p.p / 30);
  L.sort(tdOrden === "barato" ? (a, b) => a.p - b.p : tdOrden === "caro" ? (a, b) => b.p - a.p : tdOrden === "oferta" ? (a, b) => dto(b) - dto(a) || a.p - b.p : (a, b) => score(b) - score(a));
  const tot = L.length; L = L.slice(0, tdN);
  return `${fija ? "" : `<div class="card" style="padding:12px;border-color:rgba(132,204,22,.3)"><div style="display:flex;gap:10px;align-items:center"><span style="font-size:22px">🛒</span><div style="flex:1"><div style="font-weight:800">Tienda Pádel+</div><div class="tiny mute">${CAT.p.length.toLocaleString("es-ES")} productos de ${esc(CAT.tienda)} · precios de hoy</div></div></div></div>
    <div class="seg" id="tdC" style="margin:4px 0 10px">${TD_CATS.map(([k, n]) => `<button data-c="${k}" class="${tdCat === k ? "on" : ""}">${n}</button>`).join("")}</div>`}
    <div class="row" style="gap:8px;margin-bottom:10px"><label class="field" style="margin:0;flex:1"><input id="tdQ" value="${esc(tdQ)}" placeholder="Busca marca o modelo (ej. Bullpadel)" style="margin:0" enterkeyhint="search"></label>
      <select id="tdO" style="flex:0 0 auto;width:auto;margin:0;padding:0 10px;border-radius:14px;background:var(--card2);color:var(--ink);border:1px solid var(--line2)"><option value="top" ${tdOrden === "top" ? "selected" : ""}>Destacadas</option>${CAT.p.some(p => p.o) ? `<option value="oferta" ${tdOrden === "oferta" ? "selected" : ""}>Ofertas</option>` : ""}<option value="barato" ${tdOrden === "barato" ? "selected" : ""}>Más barato</option><option value="caro" ${tdOrden === "caro" ? "selected" : ""}>Más caro</option></select></div>
    ${tdCat === "zapa" && typeof zsTiposHTML === "function" ? `<div id="tdS">${zsTiposHTML(tdSuela)}</div>` : ""}
    ${tdCat === "ropa" ? `<div id="tdR">${ropaCarpetasHTML()}</div>` : ""}
    ${tdCat === "ropa" || tdCat === "zapa" ? `<div class="seg" id="tdG" style="margin-bottom:10px">${[["", "Todo"], ["m", "Mujer"], ["h", "Hombre"]].map(([k, n]) => `<button data-g="${k}" class="${tdGen === k ? "on" : ""}">${n}</button>`).join("")}</div>` : ""}
    <p class="tiny mute" style="margin:0 2px 8px">${tot.toLocaleString("es-ES")} resultados</p>
    <div class="tdgrid">${L.map(p => `<a class="tdcard" href="${esc(p.u)}" target="_blank" rel="noopener sponsored" data-out="${esc(p.i)}"${p.c === "pala" ? ` data-fp="${esc(p.i)}"` : ""}>
      <div class="tdimg">${fotoReal(p, 130)}${dto(p) >= 5 ? `<span class="dtob" style="position:absolute;top:8px;left:8px">-${dto(p)}%</span>` : ""}</div>
      <div class="tiny mute" style="margin-top:8px">${esc(p.m || "")}</div><div class="tdname">${esc(limpiaNombre(p.n, p.m))}</div>
      <div style="margin-top:4px"><span class="num" style="color:var(--ink);font-size:17px">${eur(p.p)}</span>${p.o ? ` <s class="tiny mute">${eur(p.o)}</s>` : ""}</div><span class="buyrow" style="margin-top:8px;justify-content:center">${p.c === "pala" ? "Ver ficha" : svg("cart") + "Comprar"}</span></a>`).join("")}</div>
    ${tot > tdN ? `<button class="btn block" id="tdMas" style="margin-top:10px">Ver más</button>` : ""}
    <p class="tiny mute" style="text-align:center;margin:12px 0 4px">🤝 Enlaces de afiliado: si compras, Pádel+ recibe una comisión sin coste para ti. Precios y stock de ${esc(CAT.tienda)}, actualizados a diario.</p>`;
}
function ropaTopHTML(g, n) {
  if (!CAT) return "";
  const gg = g === "mujer" ? "m" : g === "hombre" ? "h" : "";
  const TOPM = ["nox", "bullpadel", "adidas", "head", "babolat", "siux", "joma", "drop shot", "black crown", "kombat"];
  const L = CAT.p.filter(p => p.c === "ropa" && !p.x && (!gg || p.g === gg) && !/\bjr\b|junior|nino|nina|kids/.test(norm2(p.n)))
    .sort((a, b) => (dto(b) * 2 + (TOPM.some(m => norm2(b.m || b.n).startsWith(m)) ? 20 : 0)) - (dto(a) * 2 + (TOPM.some(m => norm2(a.m || a.n).startsWith(m)) ? 20 : 0))).slice(0, n || 4);
  return L.length ? `<div class="tdgrid">${L.map(p => `<a class="tdcard" href="${esc(p.u)}" target="_blank" rel="noopener sponsored"><div class="tdimg">${fotoReal(p, 120)}${dto(p) >= 5 ? `<span class="dtob" style="position:absolute;top:8px;left:8px">-${dto(p)}%</span>` : ""}</div><div class="tiny mute" style="margin-top:8px">${esc(p.m || "")}</div><div class="tdname">${esc(limpiaNombre(p.n, p.m))}</div><div style="margin-top:4px"><span class="num" style="color:var(--ink);font-size:17px">${eur(p.p)}</span>${p.o ? ` <s class="tiny mute">${eur(p.o)}</s>` : ""}</div><span class="buyrow" style="margin-top:8px;justify-content:center">${svg("cart")}Comprar</span></a>`).join("")}</div>` : "";
}
function wireTienda(root) {
  $$("#tdC [data-c]", root).forEach(b => b.onclick = () => { tdCat = b.dataset.c; tdN = 30; tdGen = ""; tdSuela = ""; tdTipo = ""; render(); });
  $$("#tdG [data-g]", root).forEach(b => b.onclick = () => { tdGen = b.dataset.g; tdN = 30; render(); });
  $$("#tdS [data-s]", root).forEach(b => b.onclick = () => { tdSuela = tdSuela === b.dataset.s ? "" : b.dataset.s; tdN = 30; render(); });
  { const zq = $("#zsQuiz", root); if (zq) zq.onclick = () => openRecZapa(); }
  $$("[data-fp]", root).forEach(a => a.onclick = e => { e.preventDefault(); openPalaFicha(a.dataset.fp); });
  $$("#tdR [data-r]", root).forEach(b => b.onclick = () => { tdTipo = tdTipo === b.dataset.r ? "" : b.dataset.r; tdN = 30; render(); });
  const q = $("#tdQ", root); if (q) { let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { tdQ = q.value; tdN = 30; render(); setTimeout(() => { const n = $("#tdQ"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0); }, 350); }; }
  const o = $("#tdO", root); if (o) o.onchange = () => { tdOrden = o.value; render(); };
  const m = $("#tdMas", root); if (m) m.onclick = () => { tdN += 30; render(); };
}
const norm2 = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const limpiaNombre = (n, m) => { let s = n.replace(/\s*\((pala|zapatillas?|racket|ropa)\)\s*$/i, ""); if (m && norm2(s).startsWith(norm2(m) + " ")) s = s.slice(m.length + 1); return s; };

// ---------- Bloque de tienda en Inicio ----------
function inicioTiendaHTML(palas) {
  // Siempre un producto que se pueda comprar y con foto real (el mejor de los recomendados que esté en la tienda)
  const conFoto = l => { l = Array.isArray(l) ? l : [l]; return l.slice(0, 12).find(x => x && x.s && realOf(x.s)) || l[0]; };
  const pala = conFoto(palas);
  const zp = typeof recZP === "function" ? conFoto(recZP({ pista: "arena", frec: 2, horma: "normal", kg: Math.round(weightKg()), precio: 0 }) || []) : null;
  const picks = [pala && pala.s, zp && zp.s].filter(Boolean);
  const card = (g, lbl) => { const r = realOf(g); return `<button class="hpick" data-gear="${g.id}"><div class="tdimg" style="height:118px">${r ? fotoReal(r, 110) : CAT ? gearArt(g, 90) : ""}${r && dto(r) >= 5 ? `<span class="dtob" style="position:absolute;top:6px;left:6px">-${dto(r)}%</span>` : ""}</div>
    <div class="tiny" style="color:var(--vt);font-weight:800;margin-top:8px">${lbl}</div><div class="tdname" style="min-height:0">${esc(g.marca)} ${esc(g.modelo)}</div>
    <div style="margin-top:4px">${r ? `<span class="num" style="color:var(--ink);font-size:17px">${eur(r.p)}</span>${r.o ? ` <s class="tiny mute">${eur(r.o)}</s>` : ""}` : `<span class="small mute">${priceTxt(g)}</span>`}</div>
    <span class="buyrow" data-buy="${g.id}" style="margin-top:8px;justify-content:center">${svg("cart")}Comprar</span></button>`; };
  const ofertas = CAT ? CAT.p.filter(p => p.c === "pala" && !p.x && dto(p) >= 15 && !/\bjr\b|junior|nino|nina/.test(norm2(p.n))).sort((a, b) => dto(b) - dto(a)).slice(0, 10) : [];
  return `<div class="card" style="padding:16px 14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div><h3 style="margin:0">${svg("target")}Elegido para ti</h3><p class="tiny mute" style="margin-top:3px">Según tu nivel${state.perfil.padel && state.perfil.padel.nivel0 ? "" : " (haz el test para afinar)"} · cómpralo aquí</p></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">${card(picks[0] || PALAS[0], "TU PALA")}${picks[1] ? card(picks[1], "TUS ZAPATILLAS") : ""}</div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" id="hRec" style="flex:1">${svg("target")}Afinar a mi juego</button><button class="btn sm" id="hShop" style="flex:1;background:var(--ink);color:#fff;border:0">${svg("cart")}Ir a la tienda</button></div></div>
  <a class="gbanner" href="guia.html"><span class="gi">🎾</span><span><small>Guía 2026</small><b>¿Qué pala de pádel me compro?</b><span class="s">Las mejores por nivel, con fotos y precio de hoy</span></span><span class="ar">→</span></a>
  <button class="lgbanner" id="hLiga"><span class="gi">🏆</span><span><b>Crea tu liga con amigos</b><span class="s">Ranking propio y muro para organizar partidos</span></span><span class="ar">→</span></button>
  ${ofertas.length ? `<div class="sec" style="display:flex;justify-content:space-between;align-items:center">${(() => { const d = new Date(), m = d.getMonth(), n = d.getDate(); return m === 10 && n >= 24 && n <= 30 ? (n >= 27 ? "🖤 Black Friday en palas" : "🔥 Ofertas Black Friday") : m === 11 && n >= 10 && n <= 24 ? "🎁 Ofertas para regalar" : "🔥 Ofertas en palas"; })()}<button class="tiny" id="hOfAll" style="color:var(--vt);font-weight:700;text-transform:none;letter-spacing:0">Ver todas</button></div>
    <div class="hscroll">${ofertas.map(p => `<a class="tdcard" href="${esc(p.u)}" target="_blank" rel="noopener sponsored" style="flex:0 0 150px"><div class="tdimg" style="height:120px">${fotoReal(p, 110)}<span class="dtob" style="position:absolute;top:6px;left:6px">-${dto(p)}%</span></div>
      <div class="tdname" style="margin-top:8px;font-size:13px">${esc(limpiaNombre(p.n, ""))}</div><div><span class="num" style="color:var(--ink)">${eur(p.p)}</span> <s class="tiny mute">${eur(p.o)}</s></div></a>`).join("")}</div>` : ""}`;
}
const TOPMARCAS = ["bullpadel", "nox", "adidas", "head", "babolat", "siux", "star vie", "starvie", "black crown", "wilson", "drop shot", "kombat", "joma", "asics", "mizuno"];
const esTop = p => TOPMARCAS.some(m => norm2(p.m || p.n).startsWith(m));
const sinNino = p => !/\bjr\b|junior|nino|nina|kids/.test(norm2(p.n));
function escaparate(cat, n, off) { if (!CAT) return []; return CAT.p.filter(p => p.c === cat && !p.x && p.f && sinNino(p) && !p.n.includes(" + ")).sort((a, b) => ((esTop(b) ? 30 : 0) + dto(b)) - ((esTop(a) ? 30 : 0) + dto(a))).slice(off || 0, (off || 0) + n); }
// ===== Inicio elegante (opción A): cartel del recomendador + 4 accesos + ofertas/guía/liga =====
function inicioHomeHTML() {
  const sv = typeof rpSaved === "function" ? rpSaved() : null;
  let top = null; if (sv && typeof rpScore === "function") { try { top = rpScore({ ...sv, extras: new Set(sv.extras || []) }).list[0]; } catch {} }
  const palaSvg = (document.querySelector("#goPala svg") || {}).outerHTML || "🎾";
  const nPal = CAT ? CAT.p.filter(x => x.c === "pala" && !x.x).length : 400;
  const guia = `<a class="hxguide" href="guia.html"><span class="icir" style="width:34px;height:34px;border-radius:10px">${svg("list")}</span><span><b>Guía 2026</b> · ¿Qué pala de pádel me compro?</span><span class="ar">→</span></a>`;
  const hero = top ? `<div class="hx"><div class="hxtx"><span class="hxk">✓ Tu pala ideal · ${top.pct}%</span>
      <h2 style="font-size:23px;overflow-wrap:anywhere">${esc(top.s.modelo)}</h2><p>${esc(top.s.marca)}${top.r ? ` · <b>${eur(top.r.p)}</b>${top.r.o && top.r.o > top.r.p ? ` <s>${eur(top.r.o)}</s>` : ""}` : ""}${(() => { const pi = state.perfil && state.perfil.palaIdeal; return top.r && pi && pi.id === top.s.id && pi.p > top.r.p ? `<br><b style="color:#4d7c0f">↓ Ha bajado ${eur(pi.p - top.r.p)}</b>` : ""; })()}</p>
      <button class="hxbtn" id="hMis">Ver mis palas <i>→</i></button><br><button class="hxbtn2" id="hRe">Cambiar mis respuestas</button></div>
      <div class="hxim">${top.r ? fotoReal(top.r, 160) : palaArt(top.s, 130)}${top.r && dto(top.r) >= 10 ? `<span class="hxbadge">-${dto(top.r)}%</span>` : ""}</div>${guia}</div>`
    : (() => { const f = escaparate("pala", 1)[0]; return `<div class="hx"><div class="hxtx"><span class="hxk">Test de 1 minuto</span>
      <h2>Tu pala ideal, en 6 preguntas.</h2><p>Comparamos <b>${nPal} palas</b> con tu nivel, tu juego y el precio de hoy.</p>
      <button class="hxbtn" id="hRe">Descubrir mi pala <i>→</i></button></div>
      ${f ? `<div class="hxim">${fotoReal(f, 160)}</div>` : ""}${guia}</div>`; })();
  const of = CAT ? CAT.p.filter(p => p.c === "pala" && !p.x && dto(p) >= 15) : [];
  const maxd = of.reduce((m, p) => Math.max(m, dto(p)), 0);
  const ofTit = (() => { const d = new Date(), m = d.getMonth(), n = d.getDate(); return m === 10 && n >= 24 && n <= 30 ? "Black Friday" : m === 11 && n >= 10 && n <= 24 ? "Para regalar" : "Ofertas"; })();
  return `${hero}
    <div id="hRank">${typeof rankingInicioHTML === "function" ? (rkUltimo = rankingInicioHTML()) : ""}</div>
    <div class="sec">Equípate</div>
    <div class="hgrid">${[["palas", "pala", "Palas", "Por nivel y juego", palaSvg], ["zpadel", "zapa", "Zapatillas", "Suela, horma y peso", "👟"], ["outfits", "ropa", "Ropa", "Mujer y hombre", "👕"], ["acces", "acces", "Accesorios", "Paleteros, grips…", "🎒"]].map(([seg, cat, tit, sub, ic]) => { const f = escaparate(cat, 1, cat === "pala" ? 3 : 0)[0]; return `<button data-hg="${seg}"><span class="hgimg">${f ? fotoReal(f, 96) : `<span class="pe">${ic}</span>`}</span><b>${tit}</b><small>${sub}</small></button>`; }).join("")}</div>
    ${CAT ? `<div class="sec" style="display:flex;justify-content:space-between;align-items:center"><span>${ofTit}${maxd ? `<small>hasta -${maxd}%</small>` : ""}</span><button class="link tiny" id="hOfAll" style="font-size:13px">Ver todas</button></div>
    <div class="hsel">${[...escaparate("pala", 4), ...escaparate("zapa", 2), ...escaparate("pala", 2, 4)].map(p => `<a class="hsi" href="${esc(p.u)}" target="_blank" rel="noopener sponsored"><span class="hsimg">${fotoReal(p, 130)}${dto(p) >= 5 ? `<span class="hsd">-${dto(p)}%</span>` : ""}</span><span class="hsm">${esc(p.m || "")}</span><span class="hsn">${esc(limpiaNombre(p.n, p.m))}</span><span class="hsp"><b>${eur(p.p)}</b>${p.o && p.o > p.p ? ` <s>${eur(p.o)}</s>` : ""}</span></a>`).join("")}</div>` : ""}`;
}
function wireInicioTienda() {
  $$("[data-hg]").forEach(b => b.onclick = () => { gearSeg = b.dataset.hg; setView("material"); window.scrollTo(0, 0); });
  { const e = $("#hMis"); if (e) e.onclick = () => { const s = rpSaved(); rpQ = { ...s, extras: new Set(s.extras || []) }; rpResultados(); }; }
  { const e = $("#hRe"); if (e) e.onclick = () => openRecPala(); }
  if (typeof wireRankingInicio === "function") wireRankingInicio();
  { const e = $("#hSelAll"); if (e) e.onclick = () => { gearSeg = "tienda"; tdCat = "pala"; setView("material"); window.scrollTo(0, 0); }; }
  const v = $("#view"); if (typeof wireGearRows === "function") wireGearRows(v);
  const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
  on("#hLiga", () => { padelTab = "ligas"; setView("padel"); }); on("#hRec", () => { gearSeg = "palas"; openRecPala(); }); on("#hShop", () => { gearSeg = "tienda"; tdCat = "pala"; setView("material"); });
  on("#hOfAll", () => { gearSeg = "tienda"; tdCat = "pala"; tdQ = ""; tdGen = ""; tdOrden = "oferta"; setView("material"); window.scrollTo(0, 0); });
}
// ---------- Buscador de palas con ficha técnica ----------
const bonito = t => String(t || "").replace(/\b([A-ZÁÉÍÓÚÑ]{4,})\b/g, w => w[0] + w.slice(1).toLowerCase());
let bpQ = "";
function palaGearId(p) {
  const cur = Object.entries((CAT && CAT.match) || {}).find(([, v]) => v === p.i);
  if (cur && typeof PALAS !== "undefined" && PALAS.some(x => x.id === cur[0])) return cur[0];
  return p.t ? "pala_x" + p.i : null;
}
function openPalaFicha(pid) {
  const p = CAT && CAT.p.find(x => x.i === pid); if (!p) return;
  const gid = palaGearId(p);
  if (gid && typeof openGear === "function" && gearOf(gid)) return openGear(gid);
  openSheet(bonito(limpiaNombre(p.n, p.m)), `<div class="gartbig" style="background:#fff">${fotoProg(p, 230)}${dto(p) >= 5 ? `<span class="dtob" style="position:absolute;top:10px;right:10px">-${dto(p)}%</span>` : ""}</div>
    <div class="tiny mute" style="text-transform:uppercase;letter-spacing:.4px;font-weight:700">${esc(p.m || "")}</div>
    <div style="font-size:21px;font-weight:900;line-height:1.15;margin-bottom:10px">${esc(bonito(limpiaNombre(p.n, p.m)))}</div>
    <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:10px"><span class="num" style="font-size:24px;color:var(--ink)">${eur(p.p)}</span>${p.o && p.o > p.p ? `<s class="tiny mute">${eur(p.o)}</s>` : ""}</div>
    <a class="btn buy block" href="${esc(p.u)}" target="_blank" rel="noopener sponsored">${svg("cart")}Comprar en Padel Market</a>
    <div class="hint" style="margin-top:12px">${svg("info")}<span>Todavía no tenemos la ficha técnica completa de esta pala. Haz el test y te decimos si encaja con tu juego.</span></div>
    <button class="btn block" id="bpC2" style="margin-top:10px">⚖️ Comparar con otra pala</button><button class="btn block" id="bpTest" style="margin-top:8px">Hacer el test de 1 minuto</button>`, s => { const t = $("#bpTest", s); if (t) t.onclick = () => { closeSheet(); openRecPala(); }; $("#bpC2", s).onclick = () => { cmpAdd(p.i); openComparador(); }; });
}
function bpResultados(q) {
  const qs = norm2(q).split(/\s+/).filter(Boolean);
  const F = { l: "Lágrima", d: "Diamante", r: "Redonda" };
  let L = CAT.p.filter(p => p.c === "pala" && !p.x && (!qs.length || (s => qs.every(w => s.includes(w)))(norm2(`${p.m} ${p.n}`))));
  const yr = p => +((p.n.match(/\b20(2\d)\b/) || [])[1] || 0);
  L.sort((a, b) => (b.t ? 1 : 0) - (a.t ? 1 : 0) || yr(b) - yr(a) || dto(b) - dto(a) || a.p - b.p);
  const tot = L.length; L = L.slice(0, 40);
  if (!L.length) return `<p class="mute" style="text-align:center;margin:24px 0">No encontramos esa pala. Prueba solo con la marca o una palabra del modelo.</p>`;
  return `<p class="tiny mute" style="margin:0 2px 8px">${tot} palas${tot > 40 ? " · enseñamos las 40 primeras, afina la búsqueda" : ""}</p>` + L.map(p => `<button class="rwalt" data-bp="${esc(p.i)}" style="width:100%;text-align:left;border:0;cursor:pointer">
    <span class="rwaltimg">${fotoReal(p, 72)}</span><div style="flex:1;min-width:0"><div class="tiny mute">${esc(p.m || "")}${dto(p) >= 5 ? ` · <b style="color:#dc2626">-${dto(p)}%</b>` : ""}</div>
    <div style="font-weight:800;line-height:1.2">${esc(bonito(limpiaNombre(p.n, p.m)))}</div>
    ${p.t ? `<div class="tiny mute" style="margin-top:3px">${F[p.t[0]] || ""} · ${nivTxt(p.t[4])}${p.t[3] ? ` · ~${p.t[3]} g` : ""}</div>` : ""}
    <div style="margin-top:4px"><span class="num" style="color:var(--ink);font-size:16px">${eur(p.p)}</span>${p.o && p.o > p.p ? ` <s class="tiny mute">${eur(p.o)}</s>` : ""}</div></div><i style="font-style:normal;color:var(--mute);font-size:22px">›</i></button>`).join("");
}
function openBuscadorPalas(pick) {
  if (!CAT) { openSheet("Busca tu pala", `<p class="mute" style="text-align:center;margin:30px 0">Cargando el catálogo…</p>`); if (typeof loadCatalogo === "function") loadCatalogo().then(() => CAT && openBuscadorPalas(pick)); return; }
  sheetFull(); openSheet(pick ? "Elige una pala para comparar" : "Busca tu pala", `${pick ? `<button class="link small" id="bpBack" style="margin:-4px 0 10px">‹ Volver al comparador</button>` : `<p class="small mute" style="margin:-2px 0 10px">Escribe la marca o el modelo y mira su ficha: forma, balance, tacto, peso y nivel.</p>`}
    <label class="bpin">${svg("search")}<input id="bpQ" value="${esc(bpQ)}" placeholder="Metalbone, Vertex, AT10…" autocomplete="off" enterkeyhint="search"></label>
    ${pick ? "" : `<button class="bpcmp" id="bpCmp">⚖️ <span><b>Comparar palas</b><small>Hasta 3, lado a lado</small></span><i>›</i></button>`}
    <div id="bpL">${bpResultados(bpQ)}</div>`, s => {
    const inp = $("#bpQ", s), box = $("#bpL", s);
    const wire = () => $$("[data-bp]", box).forEach(b => b.onclick = () => { if (pick) { cmpAdd(b.dataset.bp); openComparador(); } else openPalaFicha(b.dataset.bp); });
    const bk = $("#bpBack", s); if (bk) bk.onclick = () => openComparador();
    const bc = $("#bpCmp", s); if (bc) bc.onclick = () => openComparador();
    let tm; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { bpQ = inp.value; box.innerHTML = bpResultados(bpQ); wire(); }, 150); };
    wire(); setTimeout(() => inp.focus(), 250);
  });
}
// ---------- Comparador de palas ----------
let cmpL = [];
function palaSpecs(p) { const gid = palaGearId(p), g = gid && typeof gearOf === "function" ? gearOf(gid) : null; return g && g.forma ? g : null; }
function cmpAdd(pid) { if (!cmpL.includes(pid)) { if (cmpL.length >= 3) cmpL.shift(); cmpL.push(pid); } }
function openComparador() {
  if (!CAT) { if (typeof loadCatalogo === "function") loadCatalogo().then(() => CAT && openComparador()); return; }
  const P = cmpL.map(i => CAT.p.find(x => x.i === i)).filter(Boolean); cmpL = P.map(p => p.i);
  const S = P.map(palaSpecs), n = P.length + (P.length < 3 ? 1 : 0);
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "—";
  const juego = x => x <= 1.5 ? "Control" : x < 2.3 ? "Polivalente" : "Ataque";
  const pot = g => g ? g.perfil / 3 : null, ctl = g => g ? (4 - g.perfil) / 3 : null, com = g => g ? (3.2 - g.dureza) / 2.2 : null, man = g => g ? Math.max(.2, (380 - g.peso) / 40 * .6 + (3 - g.balance) / 2 * .4) : null;
  const best = (f, min) => { let bi = -1, bv = null; P.forEach((p, i) => { const v = f(p, S[i]); if (v != null && (bv == null || (min ? v < bv : v > bv))) { bv = v; bi = i; } }); return P.length > 1 ? bi : -1; };
  const col = `grid-template-columns:repeat(${n},minmax(0,1fr))`;
  const row = (k, vals, hi) => `<div class="cmpk">${k}</div><div class="cmpr" style="${col}">${vals.map((v, i) => `<div class="${i === hi ? "hi" : ""}">${v}</div>`).join("")}${P.length < 3 ? "<div></div>" : ""}</div>`;
  const bar = (f, hiI) => P.map((p, i) => { const v = f(S[i]); return v == null ? "—" : `<i class="cmpb"><b style="width:${Math.max(6, Math.min(100, v * 100))}%"></b></i>`; });
  const iPot = best((p, g) => pot(g)), iCtl = best((p, g) => ctl(g)), iCom = best((p, g) => com(g)), iMan = best((p, g) => man(g)), iBar = best(p => p.p, true), iPeso = best((p, g) => g ? g.peso : null, true);
  const nm = i => esc(bonito(limpiaNombre(P[i].n, P[i].m)));
  const ver = P.length > 1 ? [[iPot, "Más potencia"], [iCtl, "Más control"], [iCom, "Más cómoda para el brazo"], [iBar, "Más barata"]].filter(([i]) => i >= 0).map(([i, t]) => `<div class="cmpv"><span>${t}</span><b>${nm(i)}</b></div>`).join("") : "";
  sheetFull();
  openSheet("Comparar palas", `${P.length < 2 ? `<p class="small mute" style="margin:-2px 0 12px">Elige hasta 3 palas y míralas lado a lado: forma, balance, tacto, peso, nivel y precio.</p>` : ""}
    <div class="cmpr cmph" style="${col}">${P.map((p, i) => `<div class="cmpc"><button class="cmpx" data-cx="${esc(p.i)}" aria-label="Quitar">${svg("close")}</button><div class="cmpimg">${fotoReal(p, 92)}${dto(p) >= 5 ? `<span class="dtob">-${dto(p)}%</span>` : ""}</div><div class="tiny mute" style="margin-top:6px">${esc(p.m || "")}</div><div class="cmpn">${nm(i)}</div><div class="num" style="font-size:17px;color:var(--ink);margin-top:4px">${eur(p.p)}</div>${p.o && p.o > p.p ? `<s class="tiny mute">${eur(p.o)}</s>` : ""}</div>`).join("")}
      ${P.length < 3 ? `<button class="cmpadd" id="cmpAdd">${svg("plus")}<span>${P.length ? "Añadir pala" : "Elegir pala"}</span></button>` : ""}</div>
    ${P.length ? `
    ${ver ? `<div class="cmpvs">${ver}</div>` : ""}
    <div class="cmpt">
      ${row("Forma", S.map(g => g ? cap(g.forma) : "—"))}
      ${row("Juego", S.map(g => g ? juego(g.perfil) : "—"))}
      ${row("Balance", S.map(g => g ? blTxt(g.balance) : "—"))}
      ${row("Tacto", S.map(g => g ? durTxt(g.dureza) : "—"))}
      ${row("Peso", S.map(g => g ? `~${g.peso} g` : "—"), iPeso)}
      ${row("Nivel", S.map(g => g ? nivTxt(g.nivel) : "—"))}
      ${S.some(g => g && g.cara) ? row("Caras", S.map(g => g && g.cara ? cap(g.cara) : "—")) : ""}
      ${row("Potencia", bar(pot), iPot)}
      ${row("Control", bar(ctl), iCtl)}
      ${row("Manejable", bar(man), iMan)}
      ${row("Comodidad brazo", bar(com), iCom)}
      ${row("Precio hoy", P.map(p => `<b>${eur(p.p)}</b>`), iBar)}
    </div>
    ${S.some(g => !g) ? `<p class="tiny mute" style="margin:8px 2px 0">— = de esa pala aún no tenemos la ficha técnica completa.</p>` : ""}
    <div class="cmpr" style="${col};margin-top:12px">${P.map(p => `<a class="btn buy sm" href="${esc(p.u)}" target="_blank" rel="noopener sponsored" style="padding:10px 4px;font-size:13px">${svg("cart")}Comprar</a>`).join("")}${P.length < 3 ? "<div></div>" : ""}</div>
    <div class="cmpr" style="${col};margin-top:8px">${P.map(p => `<button class="btn sm" data-cf="${esc(p.i)}" style="padding:9px 4px;font-size:13px">Ver ficha</button>`).join("")}${P.length < 3 ? "<div></div>" : ""}</div>
    <p class="tiny mute" style="text-align:center;margin:12px 0 4px">🤝 Enlaces de afiliado: si compras, Pádel+ recibe una comisión sin coste para ti.</p>` : ""}`, s => {
    const a = $("#cmpAdd", s); if (a) a.onclick = () => openBuscadorPalas(true);
    $$("[data-cx]", s).forEach(b => b.onclick = () => { cmpL = cmpL.filter(x => x !== b.dataset.cx); openComparador(); });
    $$("[data-cf]", s).forEach(b => b.onclick = () => openPalaFicha(b.dataset.cf));
  });
}
function bpBarHTML(idB, idC) { return `<div class="bpwrap"><button class="bpbar" id="${idB}">${svg("search")}<span>Busca una pala: Metalbone, Vertex…</span></button><button class="bpcbtn" id="${idC}"><span>⚖️</span>Comparar palas lado a lado</button></div>`; }
function wireBpBar(root, idB, idC, guest) { const b = $("#" + idB, root), c = $("#" + idC, root); if (b) b.onclick = () => { if (guest) window.guest = true; openBuscadorPalas(); }; if (c) c.onclick = () => { if (guest) window.guest = true; openComparador(); }; }
