// ─────────────────────────────────────────────────────────────────────────────
// global.js — Plata → Global: lo que cuesta la familia en TODOS los países. Sello: global-2 (12-dic-2026: Plata → Mes) · global-1
//
// Mauro, 12-dic-2026 (tiempos:V24): «tiene que haber una pestaña que haga un
// global de gastos y de costos contemplando los costos de Uruguay y los costos
// de Brasil y los costos de los gastos realizados también en Argentina para el
// caso de los viajes… por más que sea en otra moneda». Y: las transferencias
// dentro de Prex —a otra cuenta y las «Envío Prex a Prex ARG»— son GASTOS: lo
// que se mandó a Argentina se gastó allá, no volvió.
//
// Por moneda (reales, pesos uruguayos, dólares: NUNCA se suman ni se convierten)
// se muestra cada país: lo gastado en los últimos 12 meses (lo real), lo que
// eso es llevado a un año con los meses medidos (igual que el Año) y cómo se
// reparte por mes y por categoría. El país se deduce (`paisDeGasto` de
// nucleo.js: lo dice el movimiento, el banco, el medio o la moneda); nada nuevo
// en la base. Los estados de cuenta de Brasil que se vayan cargando entran solos.
// Las cuentas: `globalPorPais` y `serieMensual` de nucleo.js.
// ─────────────────────────────────────────────────────────────────────────────

import { esc, CATEGORIAS, CLASES_EXTRACTO, MESES, PAISES, globalPorPais, serieMensual, pendientesComoMovs, resumenExtractos, paisDeGasto } from "./nucleo.js";
import { E } from "./estado.js";

const fmt = (n) => Math.round(n).toLocaleString("es");
const CLASE_PAIS = { UY: "uy", BR: "br", AR: "ar", "?": "sp" };
const mes3 = (m) => MESES[Number(m.slice(5)) - 1].slice(0, 3);
const todosLosGastos = () => [...(E.movs || []), ...pendientesComoMovs(E.extractos)];

/** Barras por mes de una moneda, cada una repartida por país. `series` = { país: [{mes, salio}] }. */
function barrasPorMes(mon, series) {
  const paises = Object.keys(series), meses = (series[paises[0]] || []).map((x) => x.mes);
  const tot = meses.map((_, i) => paises.reduce((t, p) => t + series[p][i].salio, 0));
  const max = Math.max(...tot, 1);
  return `<div class="gl-meses" role="img" aria-label="Gasto por mes en ${esc(mon)}">${meses.map((m, i) => `<div class="gl-mes" title="${esc(mes3(m))} ${esc(m.slice(0, 4))}: ${fmt(tot[i])} ${esc(mon)}">
    <div class="gl-col">${paises.map((p) => series[p][i].salio > 0 ? `<i class="gl-${CLASE_PAIS[p] || "sp"}" style="height:${(series[p][i].salio / max * 100).toFixed(1)}%"></i>` : "").join("")}</div>
    <small class="gris">${esc(mes3(m))}</small></div>`).join("")}</div>`;
}

/** El mes por mes de TODA la familia, por moneda, para el Año (sin separar por país). */
export function htmlMesPorMes(hasta) {
  const serie = serieMensual(todosLosGastos(), { hasta });
  const monedas = Object.keys(serie).filter((mon) => serie[mon].some((x) => x.salio > 0));
  if (!monedas.length) return "";
  return `<div class="tarjeta disp"><h3>Mes por mes</h3>
    <p class="gris chica">Lo que salió cada mes de los últimos 12, de todo lo cargado. Cada moneda aparte.</p>
    ${monedas.map((mon) => {
      const s = serie[mon], max = Math.max(...s.map((x) => x.salio), 1), tot = s.reduce((t, x) => t + x.salio, 0);
      return `<div class="barra-fila"><span>${esc(mon)}</span><b class="num">${fmt(tot)}</b><small class="gris">en 12 meses</small></div>
        <div class="gl-meses">${s.map((x) => `<div class="gl-mes" title="${esc(mes3(x.mes))} ${esc(x.mes.slice(0, 4))}: ${fmt(x.salio)} ${esc(mon)}"><div class="gl-col">${x.salio > 0 ? `<i class="gl-uy" style="height:${(x.salio / max * 100).toFixed(1)}%"></i>` : ""}</div><small class="gris">${esc(mes3(x.mes))}</small></div>`).join("")}</div>`;
    }).join("")}</div>`;
}

export function pintarGlobal(v) {
  const g = globalPorPais(todosLosGastos(), { hasta: E.hoy });
  const monedas = Object.keys(g.total).sort();
  let h = `<p class="gris">Lo que cuesta la familia en <b>todos los países</b>: Uruguay, Brasil y lo que se gasta en Argentina cuando se viaja. Cada moneda va aparte —nada se convierte ni se suma entre monedas—, pero todas cuentan.</p>`;
  if (!monedas.length) { v.insertAdjacentHTML("beforeend", h + `<p class="gris">Todavía no hay gastos con categoría para mostrar.</p>`); return; }
  for (const mon of monedas) {
    const t = g.total[mon], porPais = g.paises.filter((p) => p.monedas[mon] && (p.monedas[mon].ultimos12 || p.monedas[mon].anual));
    const series = Object.fromEntries(porPais.map((p) => [p.pais, p.monedas[mon].serie]));
    h += `<div class="tarjeta disp"><h3>${esc(mon)}</h3>
      <div class="barra-fila"><span>Últimos 12 meses</span><b class="num">${fmt(t.ultimos12)}</b><small class="gris">${esc(mon)} gastados de verdad · a ritmo de un año: ${fmt(t.anual)}</small></div>
      <div class="gl-reparto" aria-hidden="true">${porPais.map((p) => `<i class="gl-${CLASE_PAIS[p.pais]}" style="width:${t.ultimos12 ? (p.monedas[mon].ultimos12 / t.ultimos12 * 100).toFixed(1) : 0}%"></i>`).join("")}</div>
      ${porPais.map((p) => { const o = p.monedas[mon], pc = t.ultimos12 ? Math.round(o.ultimos12 / t.ultimos12 * 100) : 0;
        return `<details class="gl-pais"><summary><span class="gl-punto gl-${CLASE_PAIS[p.pais]}"></span><b>${esc(p.nombre)}</b>
          <span class="num">${fmt(o.ultimos12)}</span><small class="gris"> ${pc}% · ${o.meses ? `a ritmo de un año ${fmt(o.anual)} (${fmt(o.porMes)} por mes, medido en ${o.meses} mes${o.meses === 1 ? "" : "es"}${o.desde ? `: ${esc(o.desde)} a ${esc(o.hasta)}` : ""})` : "sin meses medidos todavía"}</small></summary>
          ${o.categorias.map((c) => `<div class="barra-fila"><span class="txt chica">${esc((CATEGORIAS[c.categoria] || {}).nombre || c.categoria)}</span><small class="gris">${fmt(c.porMes)}/mes · <b>${fmt(c.anual)}</b>/año</small></div>`).join("") || `<p class="gris chica">Sin categorías.</p>`}
        </details>`; }).join("")}
      ${barrasPorMes(mon, series)}
      <p class="gris chica gl-ref">${porPais.map((p) => `<span class="gl-punto gl-${CLASE_PAIS[p.pais]}"></span>${esc(p.nombre)}`).join(" · ")}</p>
    </div>`;
  }
  h += `<p class="gris chica">Lo que va a Argentina (las «Envío Prex a Prex ARG») cuenta como gasto hecho allá: esa plata no volvió. Brasil crece a medida que se cargan los estados de cuenta de BTG.</p>`;
  v.insertAdjacentHTML("beforeend", h);
}

/* ── Plata → Mes (global-2, 12-dic-2026): lo que salió y entró en un mes, por moneda y categoría. ──────────
   «Aparte» (movimiento propio, ya en Casa Verde, compra devuelta) NO suma ni resta, y «A revisar» se
   pregunta: así una carga de Prex o un cambio de moneda no inflan los gastos del mes. */
export function pintarMes(v, mes) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const del = todosLosGastos().filter((m) => m && CATEGORIAS[m.categoria] && Number(m.monto) > 0 && String(m.fecha || "").slice(0, 7) === mes);
  const porMon = {};
  for (const m of del) {
    const o = (porMon[m.moneda] = porMon[m.moneda] || { entro: 0, salio: 0, cats: {} });
    const lado = CATEGORIAS[m.categoria].tipo === "entro" ? "entro" : "salio";
    o[lado] = r2(o[lado] + Number(m.monto));
    if (lado === "salio") o.cats[m.categoria] = r2((o.cats[m.categoria] || 0) + Number(m.monto));
  }
  const ex = resumenExtractos(E.extractos, { desde: mes + "-01", hasta: mes + "-31" });
  let h = "";
  const monedas = Object.keys(porMon).sort();
  if (!monedas.length) h += `<p class="gris">No hay gastos ni entradas con categoría en este mes.</p>`;
  for (const mon of monedas) {
    const o = porMon[mon], q = r2(o.entro - o.salio), pc = o.salio ? Math.min(100, Math.round(o.entro / o.salio * 100)) : 100;
    const cats = Object.entries(o.cats).sort((a, b) => b[1] - a[1]);
    h += `<div class="tarjeta disp"><h3>${esc(mon)}</h3>
      <div class="barra-fila"><span>Salió</span><b class="num">${fmt(o.salio)}</b><small class="gris">en el mes</small></div>
      <div class="barra-fila"><span>Entró</span><b class="num">${fmt(o.entro)}</b><small class="gris">${o.salio ? `alcanzó para el ${pc} % de lo que salió` : "—"}</small></div>
      <div class="barra-fila"><span>Quedó</span><b class="num">${q < 0 ? "−" : ""}${fmt(Math.abs(q))}</b></div>
      <div class="gl-reparto" aria-hidden="true"><i class="gl-br" style="width:${pc}%"></i></div>
      ${cats.map(([k, t]) => `<div class="barra-fila"><span class="txt chica">${esc(CATEGORIAS[k].nombre)}</span><b class="num">${fmt(t)}</b><small class="gris">${o.salio ? Math.round(t / o.salio * 100) : 0} %</small></div>`).join("")}
    </div>`;
  }
  // Aparte: lo que no suma ni resta, por clase y moneda.
  const aparte = ["interno", "negocio", "devuelto"].filter((c) => ex.porClase[c]);
  if (aparte.length) h += `<div class="tarjeta chica"><h3>Aparte <small class="gris">no suma ni resta</small></h3>${aparte.map((c) => `<div class="barra-fila"><span class="txt chica">${esc(CLASES_EXTRACTO[c].nombre)}</span><small class="gris">${Object.entries(ex.porClase[c]).map(([mon, t]) => fmt(t) + " " + esc(mon)).join(" · ")}</small></div>`).join("")}</div>`;
  if (ex.revisar.length) h += `<div class="tarjeta chica"><h3>A revisar <small class="gris">${ex.revisar.length} sin clasificar</small></h3>${ex.revisar.slice(0, 12).map((x) => `<div class="barra-fila"><span class="txt chica">${esc(x.desc)}</span><small class="gris">${esc(x.fecha)} · ${fmt(x.monto)} ${esc(x.moneda)}${x.duda ? " · " + esc(x.duda) : ""}</small></div>`).join("")}</div>`;
  v.insertAdjacentHTML("beforeend", h);
}
