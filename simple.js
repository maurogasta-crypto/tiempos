// ─────────────────────────────────────────────────────────────────────────────
// simple.js — El Timón simple: la cabecera, la barra de abajo, «＋ Anotar» y por dónde se camina. Sello: simple-6 (31-dic-2026: los toques de Conexiones) · simple-5 (27-dic-2026: en qué lugar de Casa Verde) · simple-4 (26-dic-2026: la casa aparte) · simple-3 (26-dic-2026: anotar para Casa Verde, y `?observar=`).
// Mauro: «Hazlo en la app, desarrolla la app completa, simplificada de Timón, con todas las propuestas que has mostrado en la maqueta».
//
// Es la MISMA app con otra cara: los mismos datos, las mismas reglas, las mismas escrituras. Es la que se abre; un teléfono puede volver a la de antes
// (Todo → Este teléfono, o `?nuevo=0`) y regresar con «Más» → «Volver al Timón nuevo» o `?nuevo=1`.
// Los ids de solapa y las direcciones de los widgets (`?solapa=`, `?abrir=`, `?gasto=`…) siguen valiendo: acá se traducen.
//
// Cupo (para 10 personas): suma DOS escuchas —mis avisos sin leer (hasta 50) y los últimos 30 mensajes—, sólo con esto prendido:
// ~40 lecturas por abrir la app, ~4 000 al día si 10 personas la abren 10 veces, contra 50 000. Ninguna regla ni colección nueva.
// ─────────────────────────────────────────────────────────────────────────────
import { db, F } from "./firebase-init.js";
import { esc, MONEDAS, CATEGORIAS, sumarDias, esISO, frecuenciaDeseo } from "./nucleo.js";
import { E, $, aviso, ganchos, repintar, fallo } from "./estado.js";
import { S, PANTALLAS, HACER, MANDAR, CAMPOS, BUSCAR, ico, tiene, comprar, compraElegida, verDia } from "./simple-pantallas.js";
import { PANTALLA_DE_SOLAPA, TIPO_AL_ANOTAR, NOMBRE_MONEDA, SIGNO, leerConHora, leerGastoEscrito, categoriaProbable, monedaHabitual, chicosNombrados, diaEnPalabras, plata, temaCorto } from "./simple-nucleo.js";
import { agendarMio } from "./propone.js";
import { guardarEnAgenda, diaDePieza } from "./agenda.js";
import { abrirGasto, abrirMovimiento, anotarGasto } from "./plata.js";
import { abrirSuper, misListas } from "./compras.js";
import { abrirProyecto, esCuentaValida } from "./proyecto.js";
import { abrirExploracion } from "./explorar.js";
import { abrirConsulta } from "./sugerir.js";
import { puedeCrearCV, crearCV, gruposCV } from "./casaverde.js";

const CLAVE = "tiempos:nuevo-timon", CLAVE_NOCHE = "tiempos:noche";
const leer = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const guardar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* sin memoria: vale hasta cerrar */ } };

/* ── Prender y apagar ── */
// simple-2 (Mauro, 23-dic-2026: «tendría que ser la versión que funciona para todos»): es EL Timón. Sólo un teléfono que eligió volver al de antes («0») no lo ve.
let prendido = leer(CLAVE) !== "0";
{ const q = new URLSearchParams(location.search);
  if (q.has("nuevo")) { prendido = q.get("nuevo") !== "0"; guardar(CLAVE, prendido ? "1" : "0"); q.delete("nuevo"); const r = q.toString(); history.replaceState(null, "", location.pathname + (r ? "?" + r : "")); } }
export const encendido = () => prendido;
export function prender() { guardar(CLAVE, "1"); location.href = location.pathname; }
S.apagar = () => { guardar(CLAVE, "0"); location.href = location.pathname; };
S.noche = () => leer(CLAVE_NOCHE) || "auto";
S.ponerNoche = (k) => { guardar(CLAVE_NOCHE, k === "auto" ? "" : k); vestir(); repintar(); };
const oscuro = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : { matches: false, addEventListener() {} };
function vestir() {
  document.body.classList.toggle("nuevo", prendido);
  document.body.classList.toggle("noche", prendido && (S.noche() === "noche" || (S.noche() === "auto" && oscuro.matches)));
  if (prendido) { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = "#0E4A5A"; }
}
vestir(); oscuro.addEventListener("change", vestir);
/** Al salir de la cuenta: la ropa de adentro (cabecera y barra) no puede quedar sobre la pantalla de entrar. */
export const desvestir = () => document.body.classList.remove("s-dentro", "con-hoja");

/* ── Por dónde se camina ─────────────────────────────────────────────────────
   Cada pantalla es una entrada del historial del navegador: el «atrás» de Android (y el gesto) vuelve a la anterior, igual que
   el botón de la cabecera. `pila` es lo que hay detrás; viaja entera en `history.state`, así volver no depende de la memoria. */
let pila = [], aqui = { p: "hoy", x: {} }, num = 1, hojaAbierta = false, despuesDeCerrar = null, recien = true;
const alturas = {};
const TABS = ["hoy", "semana", "plata", "todo"], NOMBRES = { hoy: "Hoy", semana: "Semana", plata: "Plata", todo: "Todo" };
const estado = (hoja = false) => ({ s: 1, n: num, pila: JSON.parse(JSON.stringify(pila)), aqui: JSON.parse(JSON.stringify(aqui)), hoja });
S.aqui = () => aqui;
S.ir = (p, x = {}) => {
  if (!PANTALLAS[p]) return;
  if (p !== "mei" && !tiene(p)) p = "hoy";   // una casa aparte no tiene las pantallas de la familia
  if (p === aqui.p && JSON.stringify({ ...aqui.x, ya: 0 }) === JSON.stringify({ ...x, ya: 0 }) && p !== "semana") return repintar();
  alturas[num] = scrollY;
  if (TABS.includes(p)) pila = p === "hoy" ? [] : [{ p: "hoy", x: {} }]; else pila = [...pila, { p: aqui.p, x: { ...aqui.x, ya: undefined } }].slice(-12);
  aqui = { p, x: { ...x } }; num++; recien = true;
  if (hojaAbierta) { hojaAbierta = false; history.replaceState(estado(), ""); } else history.pushState(estado(), "");
  E.abierta = null; repintar(); scrollTo(0, 0);
};
S.volver = () => { if (pila.length && history.state && history.state.s) history.back(); else if (pila.length) { aqui = pila.pop(); recien = true; repintar(); } else S.ir("hoy"); };
export const irASolapa = (s) => S.irASolapa(s);
S.irASolapa = (s) => S.ir(PANTALLA_DE_SOLAPA[s] || "hoy");
const capaAbierta = () => [...document.querySelectorAll(".hoja, .pantalla-ficha")].filter((h) => !h.hidden && h.id !== "s-hoja").pop();
addEventListener("popstate", (ev) => {
  if (!prendido) return;
  if (hojaAbierta) { hojaAbierta = false; pintarHoja(); if (despuesDeCerrar) { const f = despuesDeCerrar; despuesDeCerrar = null; f(); } return; }
  const capa = capaAbierta();
  if (capa) {   // una hoja de siempre (un proyecto, la respuesta de la IA) estaba encima: atrás la cierra, no cambia de pantalla
    const b = capa.querySelector("[data-cerrar], [data-h-cerrar], [data-p-volver], [data-x-volver], .atras, .hoja-cab button"); if (b) b.click();
    history.pushState(estado(), ""); return;
  }
  const st = ev.state; if (!st || !st.s) return;
  alturas[num] = scrollY; pila = st.pila || []; aqui = st.aqui || { p: "hoy", x: {} }; num = st.n; recien = true; E.abierta = null;
  if (st.hoja) history.replaceState(estado(), "");
  repintar(); scrollTo(0, alturas[num] || 0);
});

/* ── Dibujar ── */
const VISTAS = ["pizarra", "ahora", "inicio", "hoy", "agenda", "tareas", "chicos", "plata", "balance", "conexiones"];
const SOLAPA_DE = Object.fromEntries(Object.entries(PANTALLA_DE_SOLAPA).map(([s, p]) => [p, s]));
let ultimo = {}, vueltas = 0;
export function pintar() {
  document.body.classList.add("s-dentro");
  if (!history.state || !history.state.s) history.replaceState(estado(), "");
  E.solapa = SOLAPA_DE[aqui.p] || "inicio";
  const r = PANTALLAS[aqui.p](aqui.x) || {};
  if (r.salir) { if (vueltas++ < 3) { S.volver(); } return; }
  vueltas = 0;
  const clasicas = [].concat(r.clasica || []), llave = num + aqui.p, cab = $("s-cab"), c = $("s-cuerpo"), pie = $("s-pie");
  if (clasicas.length && !r.overlayTarea) E.solapa = r.solapa || clasicas[0];
  const atras = pila.length && !TABS.includes(aqui.p) ? pila[pila.length - 1] : null;
  const htmlCab = `${atras ? `<button class="s-volver" data-sdo="volver">${ico("volver")}${esc(nombreDePantalla(atras))}</button>` : ""}<div class="s-arriba"><div><h1>${esc(r.titulo)}</h1>${r.sub ? `<p>${esc(r.sub)}</p>` : ""}</div>${r.extra || ""}</div>`;
  cab.className = r.clase || (atras ? "vuelve" : "");
  if (ultimo.cab !== htmlCab) cab.innerHTML = htmlCab;
  document.body.classList.toggle("sin-nav", !!r.sinNav);
  const cuerpo = r.cuerpo || r.antes || "";
  if (r.montar) { r.montar(c); ultimo.cuerpo = null; }
  else if (ultimo.cuerpo !== cuerpo || ultimo.llave !== llave) { conLoEscrito(c, () => { c.innerHTML = cuerpo; }, ultimo.llave === llave); ultimo.cuerpo = cuerpo; }
  for (const v of VISTAS) $("v-" + v).hidden = !clasicas.includes(v);
  $("t-arriba").hidden = !(r.tambien || []).includes("t-arriba");
  if (r.pintar) r.pintar();
  for (const v of clasicas) $("v-" + v).classList.add("s-clasica");
  if (ultimo.pie !== (r.despues || "")) pie.innerHTML = ultimo.pie = r.despues || "";
  ultimo.cab = htmlCab; ultimo.llave = llave;
  const tab = TABS.includes(aqui.p) ? aqui.p : (pila.filter((q) => TABS.includes(q.p)).pop() || { p: "hoy" }).p;
  for (const b of $("s-barra").querySelectorAll("[data-tab]")) b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  S.app.pintarReloj();
  if (recien) { recien = false; if (r.alEntrar) r.alEntrar(); }
}
const NOMBRE_CORTO = { tareas: "Tareas", decidir: "Para decidir", chicos: "Los chicos", casaverde: "Casa Verde", acuerdos: "Acuerdos", anio: "El año", cuentas: "Cuentas", telefono: "Este teléfono", compras: "Compras", rutinas: "Rutinas", tarea: "La tarea", pieza: "La actividad", puntos: "Puntos", escuela: "Escuela", movimientos: "Gastos", fijos: "Pagos fijos", mes: "Calendario", ideas: "Ideas", mensajes: "Mensajes", desarrollos: "Desarrollos", desarrollo: "El desarrollo", observar: "La observación", horas: "Horas", preguntar: "Preguntar" };
const nombreDePantalla = (q) => NOMBRES[q.p] || NOMBRE_CORTO[q.p] || "Volver";
/* Lo que se estaba escribiendo en un renglón de agregar no se pierde si llega un cambio de la base y se redibuja. */
function conLoEscrito(c, dibujar, misma) {
  const antes = misma ? [...c.querySelectorAll("form[data-sform]")].map((f) => [f.dataset.sform + (f.dataset.sx || ""), f.t.value]) : [], abiertos = misma ? [...c.querySelectorAll("details")].map((d) => d.open) : [];
  dibujar();
  for (const [k, v] of antes) if (v) { const f = [...c.querySelectorAll("form[data-sform]")].find((q) => q.dataset.sform + (q.dataset.sx || "") === k); if (f) f.t.value = v; }
  [...c.querySelectorAll("details")].forEach((d, i) => { if (abiertos[i]) d.open = true; });
}

/* ── Los toques: uno solo atiende todo lo dibujado acá ── */
function atender(zona) {
  zona.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-sir], [data-sdo]"); if (!b || !zona.contains(b)) return;
    const x = b.dataset.sx;
    if (b.dataset.sir) return S.ir(b.dataset.sir, x ? JSON.parse(x) : {});
    if (b.dataset.sdo === "volver") return S.volver();
    const f = HACER[b.dataset.sdo]; if (f) Promise.resolve().then(() => f(x, b)).catch(fallo);
  });
  zona.addEventListener("submit", (ev) => {
    const f = ev.target.closest("form[data-sform]"); if (!f) return;
    ev.preventDefault();
    const t = f.t.value.trim(); if (!t) return aviso("Escribí algo primero.", true);
    f.t.value = "";
    Promise.resolve().then(() => MANDAR[f.dataset.sform](t, f.dataset.sx)).catch((e) => { f.t.value = t; fallo(e); });
  });
  zona.addEventListener("change", (ev) => { const k = ev.target.dataset && ev.target.dataset.scampo; if (k) Promise.resolve(CAMPOS[k](ev.target.dataset.sid, ev.target.value, ev.target)).catch(fallo); });
  zona.addEventListener("input", (ev) => {   // el buscador: la lista cambia mientras se escribe, sin soltar el teclado
    const i = ev.target, k = i.dataset && i.dataset.sbusca; if (!k) return;
    BUSCAR[k](i.value);
    const d = document.createElement("div"); d.innerHTML = PANTALLAS[aqui.p](aqui.x).cuerpo;
    const mio = i.closest(".s-ed"); while (mio.nextSibling) mio.nextSibling.remove();
    let hay = false; for (const n of [...d.childNodes]) { if (hay) mio.after(...[...d.childNodes].slice([...d.childNodes].indexOf(n))); if (hay) break; if (n.nodeType === 1 && n.classList.contains("s-ed")) hay = true; }
    ultimo.cuerpo = null;
  });
}
S.conDeshacer = (t, fn) => { aviso(t); const b = Object.assign(document.createElement("button"), { className: "deshacer", textContent: "Deshacer" }); b.onclick = () => { $("aviso").hidden = true; Promise.resolve(fn()).catch(fallo); }; $("aviso").append(b); setTimeout(() => { if (b.isConnected) $("aviso").hidden = true; }, 6000); };

/* ═══ ＋ Anotar ═══ */
const QUE = { Tarea: ["¿Qué hay que hacer?", "Cambiar la lamparita"], Gasto: ["¿Cuánto y en qué?", "850 en la panadería"], Actividad: ["¿Qué actividad?", "Dentista, 15:00"], Compra: ["¿Qué falta?", "Huevos"] };
let an = null;
S.anotar = (x = {}) => {
  const tipo = x.tipo || TIPO_AL_ANOTAR[aqui.p] || "Tarea", dia = x.dia || (aqui.p === "semana" ? HACER.diaVisto() : "") || E.hoy;
  an = { tipo, texto: "", dia, hora: "", mia: E.casa || leer("tiempos:anotar-mia") === "1", cv: (x.donde === "cv" || (aqui.p === "casaverde" && !x.tipo)) && puedeCrearCV(), grupo: "", ninos: x.chicos ? (E.familia.ninos || []).map((n) => n.id) : null, mon: "", cat: "", lista: compraElegida() };
  $("aviso").hidden = true;
  if (!hojaAbierta) { hojaAbierta = true; history.pushState(estado(true), ""); }
  pintarHoja(); const i = $("s-hoja").querySelector("[name=t]"); if (i) i.focus();
};
HACER.diaVisto = () => verDia();
const chipA = (t, on, k, v) => `<button type="button" class="s-chip" aria-pressed="${!!on}" data-an="${k}" data-v="${esc(v)}">${esc(t)}</button>`;
function lectura() {   // lo que se entendió de lo escrito; se rehace con cada letra
  if (an.tipo === "Gasto") { const g = leerGastoEscrito(an.texto); return { ...g, moneda: an.mon || g.moneda || monedaHabitual(E.movs, E.yo.uid), cat: an.cat || categoriaProbable(g.que, E.movs) }; }
  const { titulo, hora } = leerConHora(an.texto);
  return { titulo, hora: an.hora || hora, ninos: an.ninos || (an.tipo === "Actividad" ? chicosNombrados(an.texto, E.familia.ninos) : []) };
}
function debajo() {
  const l = lectura(), man = sumarDias(E.hoy, 1), otroDia = an.dia && an.dia !== E.hoy && an.dia !== man;
  const dias = `<span class="s-et">Cuándo</span><div class="s-chips">${chipA("Hoy", an.dia === E.hoy, "dia", E.hoy)}${chipA("Mañana", an.dia === man, "dia", man)}${otroDia ? chipA(diaEnPalabras(an.dia, E.hoy), true, "dia", an.dia) : ""}${chipA("Sin fecha", !an.dia, "dia", "")}</div>`;
  if (an.tipo === "Tarea") return dias + (E.casa && !puedeCrearCV() ? "" : `<span class="s-et">Para quién</span><div class="s-chips">${E.casa ? "" : chipA("La ven los dos", !an.cv && !an.mia, "mia", "")}${chipA(E.casa ? "Para mí" : "Sólo mía", !an.cv && an.mia, "mia", "1")}${puedeCrearCV() ? chipA("Casa Verde", an.cv, "cv", "1") : ""}</div>${an.cv ? `<span class="s-et">En qué lugar</span><div class="s-chips">${gruposCV().map((g, i) => chipA(g.nombre, an.grupo ? an.grupo === g.id : !i, "grupo", g.id)).join("")}</div><p class="s-lee">La ve todo el equipo, también quien usa sólo Casa Verde.</p>` : ""}`) + `<p class="s-lee">${l.hora && an.dia && !an.cv ? `Va también a tu agenda, a las <b>${esc(l.hora)}</b>.` : ""}</p>`;
  if (an.tipo === "Actividad") return dias + `${E.casa ? "" : `<span class="s-et">De quién</span><div class="s-chips">${chipA("Mía", !l.ninos.length, "nino", "")}${(E.familia.ninos || []).map((n) => chipA(n.nombre, l.ninos.includes(n.id), "nino", n.id)).join("")}</div>`}
    <p class="s-lee">${!an.dia ? "Sin fecha queda guardada en <b>Ideas</b>." : l.hora ? `A las <b>${esc(l.hora)}</b>.${l.ninos.length ? " La ven los dos." : " Queda en tu agenda."}` : "Escribí la hora si tiene: «15:00»."}</p>`;
  if (an.tipo === "Compra") { const ls = misListas(); return ls.length > 1 ? `<span class="s-et">En qué lista</span><div class="s-chips">${ls.map((q) => chipA(q.nombre, q.id === an.lista, "lista", q.id)).join("")}</div>` : `<p class="s-lee">Podés poner varias, separadas por comas.</p>`; }
  return `<p class="s-lee">${l.monto ? `<b>${esc(plata(l.monto, l.moneda))}</b>${l.monto % 1 ? " (con centavos)" : ""}${l.que ? " en <b>" + esc(l.que) + "</b>" : ""}, hoy.` : "Poné el monto y en qué fue."}</p>
    <div class="s-chips">${MONEDAS.slice().sort((a) => (a === "UYU" ? -1 : 0)).map((m) => chipA(NOMBRE_MONEDA[m], l.moneda === m, "mon", m)).join("")}</div>
    <label class="s-et">Tema<select class="s-campo" data-an-cat><option value="">Elegilo</option>${Object.entries(CATEGORIAS).filter(([, c]) => c.tipo === "salio").map(([k]) => `<option value="${k}"${l.cat === k ? " selected" : ""}>${esc(temaCorto(k))}</option>`).join("")}</select></label>
    <div class="s-botones"><label class="s-b s">Sacarle una foto a la boleta<input type="file" accept="image/*" capture="environment" data-an-foto hidden></label><label class="s-b s">Elegir una foto<input type="file" accept="image/*,application/pdf" data-an-foto hidden></label></div>
    <button type="button" class="s-mas-link" data-an="detalle"><span>Con más detalle, o una entrada</span>${ico("derecha")}</button>`;
}
function pintarHoja() {
  const h = $("s-hoja"); h.hidden = !hojaAbierta; document.body.classList.toggle("con-hoja", hojaAbierta); if (!hojaAbierta) { h.innerHTML = ""; an = null; return; }
  const [q, ej] = QUE[an.tipo], ya = !!h.innerHTML;
  h.innerHTML = `<div class="s-hoja-caja${ya ? " quieta" : ""}" role="dialog" aria-modal="true" aria-label="Anotar"><div class="s-hoja-cab"><h2>Anotar</h2><button type="button" data-an="cerrar" aria-label="Cerrar">${ico("cerrar")}</button></div>
    <div class="s-chips">${Object.keys(QUE).map((t) => chipA(t, an.tipo === t, "tipo", t)).join("")}</div>
    <form><label class="s-et">${q}<input class="s-campo" name="t" maxlength="200" autocomplete="off" value="${esc(an.texto)}" placeholder="${esc(ej)}"></label>
    <div data-debajo>${debajo()}</div>${an.tipo === "Actividad" ? `<label class="s-et">Otro día<input class="s-campo" type="date" name="dia" value="${esc(an.dia)}"></label>` : ""}<button class="s-guardar">Guardar</button></form></div>`;
}
const refrescar = () => { const d = $("s-hoja").querySelector("[data-debajo]"); if (d) d.innerHTML = debajo(); };
function cerrar(luego = null) { despuesDeCerrar = luego; if (history.state && history.state.hoja) history.back(); else { hojaAbierta = false; pintarHoja(); despuesDeCerrar = null; if (luego) luego(); } }
function engancharHoja() {
  const h = $("s-hoja");
  h.addEventListener("click", (ev) => {
    if (ev.target === h) return cerrar();
    const b = ev.target.closest("[data-an]"); if (!b) return;
    const k = b.dataset.an, v = b.dataset.v;
    if (k === "cerrar") return cerrar();
    if (k === "detalle") { const l = lectura(); return cerrar(() => abrirMovimiento({ datos: { ...(l.monto ? { monto: l.monto } : {}), moneda: l.moneda, comercio: l.que, categoria: l.cat, fecha: E.hoy } })); }
    if (k === "tipo") { an.tipo = v; pintarHoja(); const i = h.querySelector("[name=t]"); if (i) i.focus(); return; }
    if (k === "dia") { an.dia = v; const d = h.querySelector("[name=dia]"); if (d) d.value = v; }
    if (k === "cv") an.cv = true; if (k === "grupo") an.grupo = v;
    if (k === "mia") { an.cv = false; an.mia = !!v; guardar("tiempos:anotar-mia", v); }
    if (k === "mon") an.mon = v; if (k === "lista") an.lista = v;
    if (k === "nino") { const ya = lectura().ninos; an.ninos = !v ? [] : ya.includes(v) ? ya.filter((n) => n !== v) : [...ya, v]; }
    refrescar();
  });
  h.addEventListener("input", (ev) => { if (ev.target.name === "t") { an.texto = ev.target.value; refrescar(); } });
  h.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.name === "dia") { an.dia = esISO(t.value) ? t.value : ""; refrescar(); }
    if (t.hasAttribute("data-an-cat")) an.cat = t.value;
    if (t.hasAttribute("data-an-foto") && t.files[0]) { const archivo = t.files[0], l = lectura(); cerrar(() => abrirMovimiento({ datos: { moneda: l.moneda, fecha: E.hoy, ...(l.monto ? { monto: l.monto, comercio: l.que } : {}) }, archivo })); }
  });
  h.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!an.texto.trim()) return aviso("Escribí algo primero.", true);
    const b = h.querySelector(".s-guardar"); b.disabled = true;
    anotarTodo().then((m) => { if (m === false) return void (b.disabled = false); cerrar(() => aviso(m || "Guardado.")); }).catch((e) => { b.disabled = false; fallo(e); });
  });
}
/* Guardar lo anotado. Devuelve lo que hay que decir, o `false` si falta algo (y la hoja queda como está). */
async function anotarTodo() {
  const l = lectura(), u = E.yo.uid, falta = (t) => { aviso(t, true); return false; };
  if (an.tipo === "Compra") { HACER.lista(an.lista); const n = await comprar(an.texto.trim()); return n > 1 ? `Guardadas ${n} cosas.` : "Guardado."; }
  if (an.tipo === "Gasto") {
    if (!l.monto) return falta("Falta cuánto fue."); if (!l.cat) return falta("Falta elegir el tema.");
    const mal = await anotarGasto({ monto: l.monto, moneda: l.moneda, categoria: l.cat, que: l.que, fecha: E.hoy });
    return mal ? falta("Falta: " + mal + ".") : `Guardado: ${SIGNO[l.moneda]}${String(l.monto).replace(".", ",")} en ${temaCorto(l.cat)}.`;
  }
  const tarea = async (mia, tipo) => {
    const r = await F.addDoc(F.collection(db, "tareas"), { titulo: l.titulo.slice(0, 120), parentId: null, tipo, alcance: mia ? "personal" : "comun", duenio: u, hecho: false, encargados: mia ? [u] : [], meta: null, detalle: "",
      ...(an.dia && an.tipo === "Tarea" ? { limite: an.dia } : {}), creadoEn: F.serverTimestamp() });
    if (an.dia && (l.hora || an.tipo === "Actividad")) await guardarEnAgenda("f:" + r.id, { dia: an.dia, hora: l.hora || "", franja: "" });
  };
  if (an.tipo === "Tarea" && an.cv) { await crearCV({ titulo: l.titulo, dia: an.dia, hora: an.dia ? l.hora || "" : "", parentId: an.grupo }); return "Guardado en Casa Verde."; }
  if (an.tipo === "Tarea") { await tarea(an.mia, an.mia ? "personal" : "casa"); return "Guardado."; }
  if (!an.dia) { await F.addDoc(F.collection(db, "deseos"), { titulo: l.titulo.slice(0, 120), lugar: "", para: l.ninos.length ? "chicos" : "yo", detalle: "", cuando: "", imagen: "", ...frecuenciaDeseo({}), uid: u, estado: "deseo", creadoEn: F.serverTimestamp() }); return "Guardado en Ideas."; }
  if (l.ninos.length) { await F.addDoc(F.collection(db, "eventos"), { titulo: l.titulo.slice(0, 120), fecha: an.dia, hora: l.hora || "", horaFin: "", semanal: false, dias: [], ninos: l.ninos, quienes: [], nota: "", excepto: [], creadoPor: u, creadoEn: F.serverTimestamp(), actualizadoEn: F.serverTimestamp() }); return "Guardado. Lo ven los dos."; }
  if (!l.hora) { await tarea(true, "personal"); return "Guardado en tu agenda."; }
  return (await agendarMio({ titulo: l.titulo, dia: an.dia, hi: l.hora, hf: "", tipo: "personal" }, { origen: "app" })) ? "Guardado en tu agenda." : false;
}

/* ═══ Enchufarlo a la app ═══ */
/** Lo de app.js que las pantallas usan (los relojes, la tarea hecha, la lista de siempre). Los botones de la barra y el resto se enganchan una vez. */
export function conectar(app) {
  S.app = app;
  if (!prendido) return;
  const tab = (p) => `<button data-tab="${p}" data-sir="${p}">${ico(p)}<span>${NOMBRES[p]}</span></button>`;
  $("s-barra").innerHTML = tab("hoy") + tab("semana") + `<button class="s-anota" data-sdo="anotar" data-sx="{}" aria-label="Anotar">${ico("mas")}</button>` + tab("plata") + tab("todo");
  for (const z of ["s-cab", "s-cuerpo", "s-pie", "s-barra", "v-conexiones"]) atender($(z));
  engancharHoja();
  // Quien quería ir a una solapa, va a la pantalla que ahora la reemplaza.
  ganchos.irATarea = (c) => (/^f:/.test(c || "") ? S.ir("tarea", { id: c.slice(2) }) : S.ir("tareas"));
  ganchos.irAItem = (c) => (/^it:/.test(c || "") ? S.ir("item", { c }) : S.ir("hoy"));
  ganchos.irAAgenda = () => S.ir("semana"); ganchos.irAPizarra = () => S.ir("decidir"); ganchos.irAConexiones = () => S.ir("conexiones"); ganchos.irAChicos = () => S.ir("chicos"); ganchos.irADeseos = () => S.ir("ideas");
  ganchos.verMovimientos = () => S.ir("movimientos");
}
let charla = false;
function escucharCharla() {
  if (charla) return; charla = true;
  const oir = (q, k) => F.onSnapshot(q, (s) => { E[k] = s.docs.map((d) => ({ id: d.id, ...d.data() })); repintar(); }, () => { E[k] = []; });
  oir(F.query(F.collection(db, "avisos"), F.where("uid", "==", E.yo.uid), F.where("leido", "==", false), F.limit(50)), "sAvisos");
  // En una casa aparte, `mensajes` es su charla con la familia (casas/{uid}/mensajes); la nuestra no se le abre.
  oir(F.query(F.collection(db, "mensajes"), F.orderBy("creadoEn", "desc"), F.limit(30)), "sMensajes");
  // Y la familia escucha la charla con cada persona que tiene su casa: una por persona, y nada más de lo suyo.
  const conCasa = new Set(); E.sConCasa = []; E.sDeCasa = {};
  if (!E.casa) F.onSnapshot(F.collection(db, "casas"), (s) => {
    E.sConCasa = s.docs.map((d) => ({ uid: d.id, nombre: d.data().nombre || "" })); repintar();
    for (const c of E.sConCasa) if (!conCasa.has(c.uid)) { conCasa.add(c.uid); F.onSnapshot(F.query(F.collection(db, "casas", c.uid, "mensajes"), F.orderBy("creadoEn", "desc"), F.limit(30)), (q) => { E.sDeCasa[c.uid] = q.docs.map((d) => ({ id: d.id, ...d.data() })); repintar(); }, () => {}); }
  }, () => { E.sConCasa = []; });
}
/** Al entrar: las escuchas y lo que pide la dirección (los widgets, los avisos, los accesos directos). */
export function entrar(params) {
  escucharCharla();
  const hay = [...params.keys()].length; if (!hay) return;
  history.replaceState(estado(), "", location.pathname);
  const abrir = params.get("abrir") || "", dia = params.get("dia") || "", sol = params.get("solapa");
  if (params.get("super")) { abrirSuper(params.get("super").slice(0, 60)); S.ir("compras"); }
  else if (sol === "agenda") { const clave = /^(f|cv|act|ev):/.test(abrir) ? abrir : ""; clave ? S.ir("pieza", { c: clave, d: diaDePieza(clave) || dia }) : S.ir("semana", esISO(dia) ? { d: dia } : {}); }
  else if (sol === "tareas" && /^f:[\w-]{1,80}$/.test(abrir)) S.ir("tarea", { id: abrir.slice(2) });
  else if (sol === "inicio" && /^it:/.test(abrir)) S.ir("item", { c: abrir });
  else if (sol && PANTALLA_DE_SOLAPA[sol]) S.irASolapa(sol);
  else if (PANTALLAS[params.get("ver")]) S.ir(params.get("ver"));
  if (esCuentaValida(params.get("proyecto"))) abrirProyecto(params.get("proyecto"));
  if (params.get("explorar")) abrirExploracion(params.get("explorar"));
  if (params.get("gasto")) abrirGasto(params.get("imagen") || "");
  const ob = params.get("observar") || "";   // el «avisar algo» de cualquier app: un desarrollo, o «1» para elegirlo acá (Compartir de Android)
  if (/^[a-z0-9-]{1,30}$/.test(ob)) S.ir("observar", { id: ob === "1" ? "" : ob, desde: (params.get("desde") || "").slice(0, 60), imagenes: params.getAll("imagen").slice(0, 3), texto: (params.get("texto") || "").slice(0, 1500) });
  if (params.get("dictar") && E.casa) { S.anotar({ tipo: "Tarea" }); an.texto = params.get("dictar").slice(0, 120); pintarHoja(); }   // la pregunta a la IA es de la familia: acá lo dictado se anota
  else if (params.get("dictar")) abrirConsulta(params.get("dictar").slice(0, 2000));
}
