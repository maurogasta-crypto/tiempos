// ─────────────────────────────────────────────────
// costo-datos.js — Plata → Costo de vida: de los extractos y movimientos vivos a «lo gastado por mes, por moneda y por rubro». Sello: costo-datos-2
//
// Mauro, 13-dic-2026: «el tablero debería traer los datos que están en la base de datos… todo quedaría guardado, no sería
// público, nadie tendría acceso si no estuviera logueado» y «las modificaciones y ediciones tienen que tener un
// correspondiente en la base de datos que yo vaya actualizando y que quede con persistencia».
//
// Esto es CÓDIGO PURO, sin Firebase, sin DOM y sin una sola cifra ni nombre de proveedor: las reglas que dicen qué
// es «Luz» o «Alimentación» viven en la base (`familia/costo-vida.reglas`) y las edita Mauro. Con reglas vacías
// todo cae en «Otros sin clasificar»: nada se pierde ni se inventa.
//
// ── LA CUENTA ───────────────────────────────────────────────────────────────
// · Entran los extractos de clase `gasto` (lo que dijo el banco, ya sin lo propio ni lo devuelto) y los movimientos
//   registrados a mano que son gasto de la familia (no entradas, no lo del negocio, no lo que ya es de Casa Verde).
// · Cada línea cae en UN rubro: la primera regla que calza (por texto del comercio/descripción o por categoría de
//   Timón); una regla con `rubro: null` EXCLUYE la línea (p. ej. las actividades de los chicos, a pedido).
// · UYU, BRL y USD nunca se suman ni se convierten acá: cada moneda es un sistema aparte.
// · Un REINTEGRO (lo que el comercio o el Estado devuelve de una compra: IVA, crédito directo, cashback) es un extracto
//   de clase `devuelto` que entra; baja el rubro SÓLO si una regla marcada «(reintegro)» lo reclama. Una devolución
//   completa, ya compensada a mano, no tiene regla y no se toca.
// · Lo de Casa Verde que paga la familia cuenta como cualquier otro gasto (criterio de Mauro, 13-dic-2026: «todos los
//   gastos de costos fijos de Casa Verde tienen que ser contemplados… son gastos que tengo que igualmente mantener»).
// · El año analizado son 12 meses seguidos desde `periodo` («AAAA-MM»); lo que no cae adentro no cuenta.
// ─────────────────────────────────────────────────

export const SIN_CLASIFICAR = "Otros sin clasificar";
const redondo = (n) => Math.round(n * 100) / 100;

/** Los 12 meses «AAAA-MM» que arrancan en `desde` («AAAA-MM»). Un `desde` inválido da []. */
export function mesesDelPeriodo(desde) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(desde || ""));
  if (!m) return [];
  let a = Number(m[1]), mm = Number(m[2]);
  const out = [];
  for (let i = 0; i < 12; i++) { out.push(`${a}-${String(mm).padStart(2, "0")}`); if (++mm > 12) { mm = 1; a++; } }
  return out;
}

/** Compila las reglas de la base. Una regla mal escrita se descarta (y se cuenta), nunca rompe la pantalla. */
export function compilarReglas(reglas) {
  const ok = [], malas = [];
  (Array.isArray(reglas) ? reglas : []).forEach((r, i) => {
    if (!r || typeof r !== "object") { malas.push(i); return; }
    const rubro = r.rubro === null || r.rubro === "" ? null : typeof r.rubro === "string" ? r.rubro.trim() : undefined;
    if (rubro === undefined) { malas.push(i); return; }
    let re = null;
    if (r.desc) {
      try { re = new RegExp(String(r.desc).slice(0, 300), "i"); } catch (e) { malas.push(i); return; }
    }
    const cat = Array.isArray(r.cat) ? r.cat.map(String) : r.cat ? [String(r.cat)] : [];
    if (!re && !cat.length) { malas.push(i); return; }
    ok.push({ rubro, re, cat, reintegro: r.reintegro === true });
  });
  return { ok, malas };
}

/** El rubro de una línea: `{rubro}` (puede ser null = excluida) o `{rubro: SIN_CLASIFICAR}` si nadie la reclama. */
export function rubroDe(linea, compiladas) {
  const d = String(linea.desc || ""), c = String(linea.categoria || "");
  for (const r of compiladas.ok) {
    if (r.reintegro) continue;   // las reglas de reintegro sólo miran los reintegros
    if ((r.re && r.re.test(d)) || (r.cat.length && r.cat.includes(c))) return { rubro: r.rubro };
  }
  return { rubro: SIN_CLASIFICAR };
}

/** El rubro al que un reintegro le resta: la primera regla «(reintegro)» que lo reclama por el texto, o `undefined`. */
export function rubroDeReintegro(linea, compiladas) {
  const d = String(linea.desc || "");
  for (const r of compiladas.ok) if (r.reintegro && r.re && r.re.test(d) && r.rubro) return r.rubro;
  return undefined;
}

/** Las líneas que cuentan, con la forma común {fecha, moneda, monto, desc, categoria}. */
export function lineasDeGasto({ extractos = [], movs = [] } = {}) {
  const out = [];
  for (const x of extractos) {
    if (!x || x.estado === "excluido") continue;   // lo excluido a mano no cuenta
    if (x.clase === "devuelto" && x.sentido === "entro") {   // candidato a reintegro: baja un rubro sólo si una regla lo reclama
      out.push({ fecha: String(x.fecha || ""), moneda: x.moneda, monto: Number(x.monto), desc: x.desc || "", categoria: "", de: "extracto", reintegro: true });
      continue;
    }
    if (x.clase !== "gasto") continue;
    out.push({ fecha: String(x.fecha || ""), moneda: x.moneda, monto: Number(x.monto), desc: x.desc || "", categoria: x.categoria || "", de: "extracto" });
  }
  const NO = ["ingreso", "negocio", "negocio_gasto"];
  for (const m of movs) {
    if (!m || m.tipo === "entro" || NO.includes(m.categoria)) continue;   // lo de Casa Verde que pagó la familia SÍ cuenta
    if (m.extracto || m.origen === "extracto") continue;   // ya cuenta como extracto: no se repite
    out.push({ fecha: String(m.fecha || ""), moneda: m.moneda, monto: Number(m.monto), desc: m.comercio || m.desc || "", categoria: m.categoria || "", de: "movimiento" });
  }
  return out.filter((l) => l.fecha && Number.isFinite(l.monto) && l.monto > 0 && ["UYU", "BRL", "USD"].includes(l.moneda));
}

/**
 * Lo gastado por mes, moneda y rubro.
 * Devuelve { meses, filas: [{mes, moneda, rubro, valor}], excluidas, sinClasificar, sinLista, reglasMalas }.
 */
export function gastosPorRubro({ extractos, movs, reglas, periodo } = {}) {
  const meses = mesesDelPeriodo(periodo);
  const comp = compilarReglas(reglas);
  const acum = new Map();
  let excluidas = 0, sinClasificar = 0, reintegros = 0;
  const sin = new Map();   // lo que nadie reclamó, por descripción, para poder escribirle una regla
  if (meses.length) {
    const set = new Set(meses);
    for (const l of lineasDeGasto({ extractos, movs })) {
      const mes = l.fecha.slice(0, 7);
      if (!set.has(mes)) continue;
      if (l.reintegro) {
        const ru = rubroDeReintegro(l, comp);
        if (ru === undefined) continue;   // una devolución sin regla de reintegro no toca nada
        reintegros++;
        const k = `${mes}|${l.moneda}|${ru}`;
        acum.set(k, (acum.get(k) || 0) - l.monto);
        continue;
      }
      const { rubro } = rubroDe(l, comp);
      if (rubro === null) { excluidas++; continue; }
      if (rubro === SIN_CLASIFICAR) {
        sinClasificar++;
        const d = String(l.desc || "").replace(/\d{3,}/g, "#").replace(/\s+/g, " ").trim().slice(0, 40) || "(sin descripción)";
        const o = sin.get(d + "|" + l.moneda) || { desc: d, moneda: l.moneda, total: 0, n: 0 };
        o.total = redondo(o.total + l.monto); o.n++; sin.set(d + "|" + l.moneda, o);
      }
      const k = `${mes}|${l.moneda}|${rubro}`;
      acum.set(k, (acum.get(k) || 0) + l.monto);
    }
  }
  const filas = [...acum.entries()].map(([k, v]) => { const [mes, moneda, rubro] = k.split("|"); return { mes, moneda, rubro, valor: redondo(v) }; })
    .filter((f) => f.valor > 0)   // un rubro con más reintegros que gasto no baja de cero
    .sort((a, b) => a.mes.localeCompare(b.mes) || a.moneda.localeCompare(b.moneda) || a.rubro.localeCompare(b.rubro));
  const sinLista = [...sin.values()].sort((a, b) => b.total - a.total).slice(0, 25);
  return { meses, filas, excluidas, sinClasificar, sinLista, reintegros, reglasMalas: comp.malas };
}

/** El formato que lee el tablero: «mes|moneda|rubro|valor;…». Un `|` o `;` en un rubro se cambia por un espacio. */
export function filasComoTexto(filas) {
  return filas.map((f) => `${f.mes}|${f.moneda}|${String(f.rubro).replace(/[|;]/g, " ")}|${f.valor}`).join(";");
}

/** Hasta qué día hay datos de cada medio (BTG, Prex…): lo que el tablero llama «cobertura». */
export function coberturaPorMedio(extractos = []) {
  const o = {};
  for (const x of extractos) {
    if (!x || !x.medio || !x.fecha) continue;
    const c = (o[x.medio] = o[x.medio] || { desde: x.fecha, hasta: x.fecha, n: 0 });
    if (x.fecha < c.desde) c.desde = x.fecha;
    if (x.fecha > c.hasta) c.hasta = x.fecha;
    c.n++;
  }
  return o;
}

// ─────────────────────────────────────────────────
// LAS EDICIONES: cada dato del tablero tiene su campo en `familia/costo-vida` y su texto para editarlo a mano.
// `aTexto(campo, valor)` lo muestra; `deTexto(campo, texto)` lo lee y devuelve {ok, valor} o {ok:false, error}.
// Nada se inventa: un renglón mal escrito frena el guardado y dice cuál es.
// ─────────────────────────────────────────────────
export const CAMPOS = {
  periodo: "El año analizado (mes de arranque)",
  cambio: "El cambio oficial del día",
  reglas: "Cómo se clasifica cada gasto (rubros)",
  costos: "Presupuestos anuales de referencia",
  cobertura: "Meses bien cargados por moneda",
  casaVerde: "Fijos de Casa Verde que se sostienen siempre",
  facturas: "Facturas reales por mes (luz y agua)",
  facturasPago: "Facturas ya pagadas y cargadas (1) o no (0)",
  notas: "Notas por gasto",
  textos: "Textos del tablero",
};
export const MONEDAS_COSTO = ["UYU", "BRL", "USD"];
const lineas = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
const num = (x) => { const n = Number(String(x).trim().replace(",", ".")); return Number.isFinite(n) ? n : NaN; };

export function aTexto(campo, v) {
  if (campo === "periodo") return String(v || "");
  if (campo === "cambio") { const c = v || {}; return `fecha: ${c.fecha || ""}\ntexto: ${c.txt || ""}\nUYU: ${c.uyu || ""}\nBRL: ${c.brl || ""}`; }
  if (campo === "reglas") return (Array.isArray(v) ? v : []).map((r) => `${r.rubro === null || r.rubro === "" ? "-" : r.rubro}${r.reintegro === true ? " (reintegro)" : ""} => ${r.desc || ""}${(Array.isArray(r.cat) ? r.cat : r.cat ? [r.cat] : []).length ? " @ " + [].concat(r.cat).join(", ") : ""}`).join("\n");
  if (campo === "costos") return (Array.isArray(v) ? v : []).map((r) => `${r[0]} | ${r[1]} | ${r[2]}`).join("\n");
  if (campo === "casaVerde") return (Array.isArray(v) ? v : []).map((r) => `${r[0]} | ${r[1]}`).join("\n");
  if (campo === "cobertura") return MONEDAS_COSTO.map((m) => `${m}: ${v && Array.isArray(v[m]) ? v[m].join(", ") : "-"}`).join("\n");
  if (campo === "facturas") return Object.entries(v || {}).map(([k, a]) => `${k}: ${a.map((x) => (x === null || x === undefined ? "-" : x)).join(", ")}`).join("\n");
  if (campo === "facturasPago") return Object.entries(v || {}).map(([k, a]) => `${k}: ${a.join(", ")}`).join("\n");
  if (campo === "notas" || campo === "textos") return Object.entries(v || {}).map(([k, t]) => `${k}: ${String(t).replace(/\n/g, "\\n")}`).join("\n");
  return "";
}

export function deTexto(campo, texto) {
  const L = lineas(texto), mal = (n, q) => ({ ok: false, error: `Renglón ${n}: ${q}` });
  if (campo === "periodo") { const p = String(texto || "").trim(); return mesesDelPeriodo(p).length ? { ok: true, valor: p } : { ok: false, error: "Escribí el mes de arranque como AAAA-MM (año, guion y mes de dos cifras)." }; }
  if (campo === "cambio") {
    const o = { fecha: "", txt: "", uyu: 0, brl: 0 };
    for (let i = 0; i < L.length; i++) {
      const m = /^(fecha|texto|UYU|BRL)\s*:\s*(.*)$/.exec(L[i]); if (!m) return mal(i + 1, "va «fecha:», «texto:», «UYU:» o «BRL:».");
      if (m[1] === "fecha") o.fecha = m[2]; else if (m[1] === "texto") o.txt = m[2];
      else { const n = num(m[2]); if (!(n > 0)) return mal(i + 1, `${m[1]} tiene que ser un número mayor que cero.`); o[m[1].toLowerCase()] = n; }
    }
    if (!(o.uyu > 0 && o.brl > 0)) return { ok: false, error: "Faltan el cambio de UYU y el de BRL (pesos por dólar y reales por dólar)." };
    return { ok: true, valor: o };
  }
  if (campo === "reglas") {
    const out = [];
    for (let i = 0; i < L.length; i++) {
      const [izq, ...r] = L[i].split(" => "); if (!r.length) return mal(i + 1, "va «Rubro => texto a buscar @ categorías».");
      const der = r.join(" => "), k = der.lastIndexOf(" @ ");
      const desc = (k >= 0 ? der.slice(0, k) : der).replace(/^@\s*/, "").trim(), cats = k >= 0 ? der.slice(k + 3) : der.startsWith("@") ? der.slice(1) : "";
      const cat = cats.split(",").map((x) => x.trim()).filter(Boolean);
      const reintegro = /\s*\(reintegro\)\s*$/i.test(izq);
      const rubro = izq.replace(/\s*\(reintegro\)\s*$/i, "").trim() === "-" ? null : izq.replace(/\s*\(reintegro\)\s*$/i, "").trim();
      if (rubro === "") return mal(i + 1, "falta el rubro (o «-» para excluir).");
      if (reintegro && rubro === null) return mal(i + 1, "un reintegro baja un rubro: no puede ir con «-».");
      if (reintegro && !desc) return mal(i + 1, "un reintegro se reconoce por el texto: falta qué buscar.");
      if (!desc && !cat.length) return mal(i + 1, "falta qué buscar o una categoría.");
      if (desc) { try { new RegExp(desc, "i"); } catch (e) { return mal(i + 1, "el texto a buscar no es una expresión válida."); } }
      const regla = { rubro }; if (desc) regla.desc = desc; if (cat.length) regla.cat = cat; if (reintegro) regla.reintegro = true;
      out.push(regla);
    }
    return { ok: true, valor: out };
  }
  if (campo === "costos") {
    const out = [];
    for (let i = 0; i < L.length; i++) {
      const p = L[i].split("|").map((x) => x.trim()); const n = num(p[2]);
      if (p.length !== 3 || !MONEDAS_COSTO.includes(p[0]) || !p[1] || !(n >= 0)) return mal(i + 1, "va «UYU | Rubro | monto anual».");
      out.push([p[0], p[1], n]);
    }
    return { ok: true, valor: out };
  }
  if (campo === "casaVerde") {
    const out = [];
    for (let i = 0; i < L.length; i++) {
      const p = L[i].split("|").map((x) => x.trim());
      if (p.length !== 2 || !MONEDAS_COSTO.includes(p[0]) || !p[1]) return mal(i + 1, "va «BRL | Luz» (moneda y rubro).");
      if (out.some((o) => o[0] === p[0] && o[1] === p[1])) return mal(i + 1, "ese rubro ya está en la lista.");
      out.push([p[0], p[1]]);
    }
    return { ok: true, valor: out };
  }
  if (campo === "cobertura") {
    const o = { UYU: null, BRL: null, USD: null };
    for (let i = 0; i < L.length; i++) {
      const m = /^(UYU|BRL|USD)\s*:\s*(.*)$/.exec(L[i]); if (!m) return mal(i + 1, "va «UYU: AAAA-MM, AAAA-MM» o «UYU: -».");
      if (m[2].trim() === "-") { o[m[1]] = null; continue; }
      const ms = m[2].split(",").map((x) => x.trim()).filter(Boolean);
      if (!ms.every((x) => /^\d{4}-(0[1-9]|1[0-2])$/.test(x))) return mal(i + 1, "los meses van como AAAA-MM.");
      o[m[1]] = ms;
    }
    return { ok: true, valor: o };
  }
  if (campo === "facturas" || campo === "facturasPago") {
    const o = {};
    for (let i = 0; i < L.length; i++) {
      const m = /^(UYU|BRL|USD)\|([^:]+):\s*(.*)$/.exec(L[i]); if (!m) return mal(i + 1, "va «BRL|Luz: 12 valores separados por coma».");
      const v = m[3].split(",").map((x) => x.trim());
      if (v.length !== 12) return mal(i + 1, `hacen falta 12 valores (uno por mes) y hay ${v.length}.`);
      const arr = v.map((x) => (x === "-" && campo === "facturas" ? null : num(x)));
      if (arr.some((x) => x !== null && !Number.isFinite(x))) return mal(i + 1, "hay un valor que no es un número (usá «-» para un mes sin factura).");
      if (campo === "facturasPago" && arr.some((x) => x !== 0 && x !== 1)) return mal(i + 1, "los valores son 0 o 1.");
      o[`${m[1]}|${m[2].trim()}`] = arr;
    }
    return { ok: true, valor: o };
  }
  if (campo === "notas" || campo === "textos") {
    const o = {};
    for (let i = 0; i < L.length; i++) {
      const k = L[i].indexOf(": "); if (k < 1) return mal(i + 1, "va «clave: texto».");
      o[L[i].slice(0, k).trim()] = L[i].slice(k + 2).replace(/\\n/g, "\n");
    }
    return { ok: true, valor: o };
  }
  return { ok: false, error: "Ese dato no se edita acá." };
}
