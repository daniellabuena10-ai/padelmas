// Lee la ficha técnica de una pala desde su descripción (Padel Market) → [forma, balance, dureza, peso, nivel, perfil] en las escalas del test
export function fichaPala(txt) {
  const s = (txt || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
  const num = x => parseFloat(String(x).replace(",", "."));
  // forma
  let forma = null; const fm = s.match(/forma(?: de)?:?\s*(?:de\s+)?(diamante|lagrima|redonda|hibrida|geometrica|hibrido)/) || s.match(/(?:con |de )?forma (?:de )?(diamante|lagrima|redonda|hibrida|geometrica)/);
  if (fm) forma = fm[1];
  // peso
  let peso = null; const pm = s.match(/peso:?\s*(?:de\s*)?(?:aprox\.?\s*|entre\s*)?(3\d\d)\s*(?:-|a|y)\s*(3\d\d)\s*g/) || s.match(/(3\d\d)\s*(?:-|a)\s*(3\d\d)\s*(?:g\b|gramos)/);
  if (pm) peso = Math.round((+pm[1] + +pm[2]) / 2); else { const p1 = s.match(/peso:?\s*(?:de\s*)?(?:aprox\.?\s*)?(3\d\d)\s*(?:g\b|gramos)/) || s.match(/\b(3[4-8]\d)\s*(?:g\b|gramos)/); if (p1) peso = +p1[1]; }
  // balance (cm o palabra)
  let balance = null; const bm = s.match(/balance:?[^.;]{0,40}?(2[3-8](?:[.,]\d)?)\s*cm/) || s.match(/balance (?:de )?(?:unos |aprox\.? |aproximadamente )?(2[3-8](?:[.,]\d)?)\s*cm/);
  if (bm) { const c = num(bm[1]); balance = c <= 24.8 ? 1.3 : c <= 25.3 ? 1.7 : c <= 25.8 ? 2 : c <= 26.2 ? 2.4 : 2.8; }
  else { const bw = s.match(/balance:?\s*(?:medio[- ]alto|medio[- ]bajo|alto|bajo|medio|equilibrado|neutro)/); if (bw) balance = /medio[- ]alto/.test(bw[0]) ? 2.4 : /medio[- ]bajo/.test(bw[0]) ? 1.6 : /alto/.test(bw[0]) ? 2.8 : /bajo/.test(bw[0]) ? 1.3 : 2; }
  // dureza (tacto)
  let dureza = null; const tm = s.match(/(?:tacto|dureza):?\s*(?:de\s*)?((?:muy |intermedio|medio|blando|duro|semi|-|\/| )+)/);
  if (tm) { const t = tm[1]; dureza = /muy blando/.test(t) ? 1.1 : /muy duro/.test(t) ? 2.9 : /(intermedio|medio)\s*[-\/ ]\s*blando|blando\s*[-\/ ]\s*(intermedio|medio)|semi ?blando/.test(t) ? 1.7 : /(intermedio|medio)\s*[-\/ ]\s*duro|duro\s*[-\/ ]\s*(intermedio|medio)|semi ?duro/.test(t) ? 2.4 : /blando/.test(t) ? 1.3 : /duro/.test(t) ? 2.8 : /intermedio|medio/.test(t) ? 2 : null; }
  // nivel
  let nivel = null; const nm = s.match(/nivel(?:es)?(?: y juego| de juego)?:?\s*([a-z ,\/y-]{3,60})/);
  const nt = nm ? nm[1] : "";
  const inic = /iniciacion|principiante|amateur|basico|novel/.test(nt), inter = /intermedio|medio/.test(nt), avz = /avanzado|profesional|competicion|alto|experto|pro\b/.test(nt);
  if (inic && inter) nivel = 1.5; else if (inter && avz) nivel = 2.5; else if (inic) nivel = 1; else if (inter) nivel = 2; else if (avz) nivel = 3;
  // tipo de juego → perfil (1 control … 3 ataque)
  let perfil = null;
  const jm = s.match(/tipo de juego:?\s*([a-z ,\/y-]{3,50})/) || s.match(/juego y nivel:?\s*([a-z ,\/y-]{3,50})/) || s.match(/(?:juego|estilo(?: de juego)?):\s*([a-z ,\/y-]{3,50})/);
  const jw = (s.match(/(?:juego|jugadores?|pala) (?:de |muy )?(ofensiv[oa]|polivalente|defensiv[oa]|de control|de ataque|de potencia|equilibrad[oa])/g) || []).join(" ");
  const jt = (jm ? jm[1] : jw) + " " + nt;
  const ctrl = /control|defensiv/.test(jt), poli = /polivalente|equilibrad|versatil|todoterreno/.test(jt), atk = /ofensiv|potencia|ataque|agresiv/.test(jt);
  if (ctrl && atk) perfil = 2; else if (poli && atk) perfil = 2.4; else if (poli && ctrl) perfil = 1.6; else if (atk) perfil = 2.8; else if (ctrl) perfil = 1.3; else if (poli) perfil = 2;
  // valoraciones de la marca (potencia vs control) afinan el perfil
  const vp = s.match(/potencia:?\s*(\d(?:[.,]\d)?)/), vc = s.match(/control:?\s*(\d(?:[.,]\d)?)/);
  if (vp && vc) { const d = num(vp[1]) - num(vc[1]); const pv = Math.max(1, Math.min(3, 2 + d * .45)); perfil = perfil ? (perfil + pv) / 2 : pv; }
  // forma por defecto según el juego
  if (forma === "hibrida" || forma === "hibrido") forma = "lagrima";
  if (forma === "geometrica") forma = perfil && perfil >= 2.3 ? "diamante" : "lagrima";
  if (!forma && perfil) forma = perfil >= 2.5 ? "diamante" : perfil <= 1.5 ? "redonda" : "lagrima";
  if (!forma || !perfil) return null;               // sin forma ni tipo de juego no sabemos recomendarla
  if (balance == null) balance = forma === "diamante" ? 2.6 : forma === "redonda" ? 1.4 : 2;
  if (dureza == null) dureza = 2;
  if (!peso) peso = 362;
  if (nivel == null) nivel = 2;
  const r = x => Math.round(x * 10) / 10;
  return [forma === "lagrima" ? "l" : forma === "diamante" ? "d" : "r", r(balance), r(dureza), peso, r(nivel), r(perfil)];
}
