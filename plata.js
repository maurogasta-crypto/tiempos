// ─────────────────────────────────────────────────────────────────────────────
// plata.js — Lo disponible y los gastos de la familia. Sello: plata-28 (30-dic-2026: la IA, con la sesión) · plata-27 (26-dic-2026: la casa aparte) · plata-26 (23-dic-2026: anotar, aprobar y descartar se exportan; los deseos ya no salen en «Por aprobar») · plata-25 (13-dic-2026: «Costo de vida» avisa si entraron datos nuevos) · plata-24 (13-dic-2026: «Costo de vida» detrás de «Más…») · plata-23 (12-dic-2026: una fila corta —Día a día, Año, Mes, Global, Cuentas— y el resto detrás de «Más…»; la solapa «Mes») · plata-22 (12-dic-2026: solapa «Global», los costos de Uruguay, Brasil y Argentina por moneda; «Año» antes que «Proyectos») · plata-21 (confirma al guardar aunque no haya señal) · plata-20 (guardar de a uno)
//
// Pedido de Mauro, 29-sep-2026: «una parte donde se ingrese el dinero
// disponible y se registren los gastos, usando los mismos recursos que tiene
// Casa Verde para los gastos, con las fotos de las boletas, además de
// registrar pagos automáticos… la IA debe ayudar a que la información sea
// consistente y lo más detallada posible».
//
// ── LOS RECURSOS DE CASA VERDE, USADOS Y NO COPIADOS ────────────────────────
// · La foto: `CV2.subirImagen` de su núcleo (comprime y sube a su Cloudinary,
//   carpeta `tiempos`). Se sube AL GUARDAR, no al elegirla: si no, cada foto
//   que se mira y se descarta queda huérfana en Cloudinary, y sin `api_secret`
//   nadie la puede borrar desde acá.
// · La lectura: su función de IA (`CV2.NETLIFY + "/claude-proxy"`), la misma
//   que lee facturas en Casa Verde. Lo que devuelve es una SUGERENCIA: llena
//   el formulario y la persona lo corrige antes de guardar.
//
// ── LO QUE PROPONE EL AGENTE ────────────────────────────────────────────────
// Un gasto que aparece en un chat o en un WhatsApp llega como `propuesta`:
// arriba de todo, con lo que la IA ya entendió, editable. «Aprobar» escribe el
// movimiento de verdad; el agente nunca lo escribe solo.
//
// plata-5 (app-19, tiempos:V9, 8-oct-2026): cuatro solapas. «Día a día» es lo
// de siempre; «Fijos», «Año» y «Reparto» viven en finanzas.js.
//
// plata-7 (10-oct-2026, tiempos:V11): las CUENTAS. Mauro: «un control de los
// gastos de cada lugar y/o vehículo y/o persona». Un gasto o una entrada dice
// a qué cuenta fue (General Flores, su depósito, la Hilux…) y para quién;
// la plata sigue siendo toda de la familia —«los cobros entran a la
// administración general y los costos salen del presupuesto general»—, la
// cuenta sólo dice a qué fue. La solapa «Cuentas» las arma y muestra el
// balance de cada una, por moneda. Viven en `familia/cuentas` (cuentasDe).
//
// plata-8 (10-oct-2026): el CIERRE de cada cuenta por mes (`familia/cierres`,
// con la firma de los números: si algo cambia después, pide volver a cerrar)
// y el «📊 Análisis de Claude» de una cuenta, que vuelve a Pizarra y queda
// listado abajo de las cuentas.
//
// plata-9 (10-oct-2026): la solapa «Trimestre» (finanzas.js, pintarTrimestre):
// el neto contra los fijos, el costo de funcionamiento y el ajuste del Año.
//
// plata-10 (10-oct-2026, tiempos:V12): la solapa «Extractos» (extractos.js):
// lo que dice el banco, línea por línea, para registrarlo de a muchas.
//
// plata-11 (10-oct-2026, tiempos:V13): la solapa «Proyectos» (proyectos.js),
// la primera después de Día a día: la economía centralizada, a qué destino va
// cada gasto y si cada proyecto es rentable.
//
// plata-12 (11-oct-2026, tiempos:V14): la solapa «Análisis» (cifras.js): lo
// estimado en el Año contra lo real, por categoría, de la familia o de un
// proyecto, para ir depurando el costo anual.
//
// plata-13 (11-oct-2026, tiempos:V14): al leer una boleta se PROPONE la cuenta
// (cuentaSugerida de nucleo.js: lo ya hecho, el Año, y lo que dijo la IA), y el
// formulario dice por qué. Mauro: «que la IA proponga la cuenta sola».
//
// plata-15 (15-oct-2026): el GASTO RÁPIDO. Mauro: «así como se agrega
// fácilmente una actividad en la agenda o un ítem de pizarra, quiero que sea
// claro y fácil cargar un gasto, usando la foto de la IA para que recupere
// toda la información posible de la factura». La ficha abre con la foto
// primero; a la vista quedan monto, moneda, fecha, categoría, comercio y
// proyecto, y lo demás en «Más detalles». La IA trae además RUT, número,
// medio de pago y renglones (`datosDeFactura`), que se guardan en `factura`.
// Se abre también desde afuera: `?gasto=1` (el $ del widget de la Pizarra), y
// `&imagen=` con la foto de una factura que se compartió a la Pizarra (ya
// subida a nuestro Cloudinary: se lee y no se vuelve a subir).
// ─────────────────────────────────────────────────────────────────────────────

import { db, F, CV, servidor, miSesion } from "./firebase-init.js";
import { esc, MONEDAS, CATEGORIAS, validarMovimiento, disponible, automaticosPendientes,
         leerSugerencia, esISO, MESES, TIPOS, MEDIOS_PAGO, imagenNuestra } from "./nucleo.js";
import { E, $, aviso, ganchos, repintar, nombreDe, personas, fallo, confirmarGuardado } from "./estado.js";
import { cuentasDe, idsDeCuenta, balanceDe, CLASES_CUENTA, idNuevo, balanceDelMes, firmaBalance, estadoCierre, trimestreDe } from "./nucleo.js";
import { pedirAnalisis, mandarReporte } from "./sugerir.js";
import { pintarFijos, pintarAnio, pintarReparto, pintarTrimestre } from "./finanzas.js";
import { pintarExtractos } from "./extractos.js";
import { pintarGlobal, pintarMes } from "./global.js";
import { pintarProyectos } from "./proyectos.js";
import { pintarCifras } from "./cifras.js";
import { pintarCosto, costoCambio } from "./costo.js";
import { cuentaSugerida, pendientesComoMovs, escudarNombres } from "./nucleo.js";

let mesVisto = null;              // "2026-09"
let form = null;                  // null | { id?, tipo, datos, archivo?, leyendo? }
let editandoProp = {};            // id de propuesta → datos editados

const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString("es", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const nombreMes = (m) => `${MESES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const sumarMes = (m, n) => { const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const categoriasDe = (tipo) => Object.entries(CATEGORIAS).filter(([, c]) => c.tipo === tipo);

let sub = "dia";                  // plata-5: dia | fijos | anio | reparto
// plata-23: lo de todos los días es una fila corta (Día a día · Año · Mes · Global · Cuentas) y el resto vive detrás de «Más…».
const SUBS_PPAL = { dia: "Día a día", anio: "Año", mes: "Mes", global: "Global", cuentas: "Cuentas" };
const SUBS_MAS = { proyectos: "Proyectos", analisis: "Análisis", costo: "Costo de vida", extractos: "Extractos", fijos: "Fijos", trimestre: "Trimestre", reparto: "Reparto" };
const SUBS = { ...SUBS_PPAL, ...SUBS_MAS };

/* La foto de una factura, leída por la IA: completa lo que está vacío (y la
   moneda y la fecha, que son por defecto) y propone el proyecto. `subida` es
   la dirección si la imagen ya está en Cloudinary (la compartió la Pizarra):
   entonces no se vuelve a subir. */
async function leerFoto(file, subida = "") {
  if (!form) return;
  const f = $("form-mov");
  if (f) form.datos = { ...form.datos, ...leerCamposSueltos(f) };
  form.archivo = file; form.subida = subida; form.leyendo = true; form.leida = false; repintar();
  try {
    const s = await leerBoleta(file);
    const cuentaIA = s ? s.cuenta : "";
    // plata-15: la moneda y la fecha del formulario son valores POR DEFECTO
    // (BRL, hoy), no algo que alguien eligió: lo que lee la factura les gana.
    // Antes una boleta en pesos quedaba en reales sin que nadie lo notara.
    const porDefecto = new Set(["moneda", "fecha"]);
    if (s) { delete s.cuenta; for (const [k, val] of Object.entries(s)) if (val !== "" && val !== null && (!form.datos[k] || porDefecto.has(k))) form.datos[k] = val; }
    if (s && !form.datos.cuenta) {
      const c = cuentaSugerida({ comercio: form.datos.comercio, cuentaIA },
        { conceptos: E.conceptos, movs: [...(E.movs || []), ...pendientesComoMovs(E.extractos)], cuentas: cuentasDe(E.cuentasDoc) });
      if (c) { form.datos.cuenta = c.cuenta; form.datos.cuentaPorque = c.porque; }
    }
    form.leida = !!s;
    if (!s) aviso("La IA no pudo leer la boleta: completala a mano.", true);
  } catch (e) { aviso("No se pudo leer con IA (" + e.message + "): completala a mano.", true); }
  form.leyendo = false; repintar();
}

/** plata-15: abrir el gasto desde afuera (`?gasto=1`, el $ del widget de la
    Pizarra): Plata → Día a día con la ficha abierta, la foto primero. */
export async function abrirGasto(imagen = "", cuenta = "") {
  sub = "dia";
  // proyecto-1: desde la pantalla de un proyecto, el gasto ya lleva su cuenta.
  form = { tipo: "salio", datos: { categoria: "", ...(cuenta ? { cuenta } : {}) } };
  const b = document.querySelector('[data-solapa="plata"]');
  if (ganchos.verMovimientos) ganchos.verMovimientos(); else if (b) b.click(); else repintar();
  setTimeout(() => { const f = $("form-mov"); if (f) f.scrollIntoView({ block: "start" }); }, 80);
  // La foto de una factura compartida desde la Pizarra ya viene subida; se
  // baja para que la lea la IA. Sólo de nuestra cuenta de Cloudinary.
  if (imagenNuestra(imagen)) {
    try {
      const bl = await (await fetch(imagen)).blob();
      await leerFoto(new File([bl], "factura.jpg", { type: bl.type || "image/jpeg" }), imagen);
    } catch (e) { aviso("No pude traer la foto: cargala de nuevo acá.", true); }
  }
}

/* plata-25 (23-dic-2026, el Timón simple): elegir qué parte de Plata se dibuja, y abrir la ficha con datos ya puestos. */
export function verPlata(k, mes = "") { if (k in SUBS) sub = k; if (/^\d{4}-\d{2}$/.test(mes)) mesVisto = mes; }
export function abrirMovimiento({ tipo = "salio", datos = {}, archivo = null } = {}) {
  sub = "dia"; form = { tipo, datos: { categoria: tipo === "entro" ? "ingreso" : "", ...datos } };
  if (ganchos.verMovimientos) ganchos.verMovimientos(); else repintar();
  if (archivo) return leerFoto(archivo);
}
/** Lo que propone el agente sobre plata, tareas y actividades (lo de `propone.js` va aparte). */
export const propuestasDePlata = () => (E.propuestas || []).filter((p) => p.estado === "pendiente" && ["gasto", "tarea", "evento"].includes(p.clase));
/** Aprobar un gasto propuesto TAL CUAL. "" = hecho; si le falta algo, dice qué (y se completa a mano). */
export async function aprobarGasto(id) {
  const p = (E.propuestas || []).find((x) => x.id === id); if (!p) return "";
  const x = p.datos || {}, d = { monto: Math.round(Number(x.monto) * 100) / 100, moneda: x.moneda, fecha: x.fecha, categoria: x.categoria,
    comercio: String(x.comercio || "").trim(), detalle: String(x.detalle || "").trim(), uid: x.uid || E.yo.uid, cuenta: x.cuenta || "", para: x.para || "" };
  const err = validarMovimiento({ ...d, tipo: (CATEGORIAS[d.categoria] || {}).tipo });
  if (err.length) return err.join("; ");
  const r = await F.addDoc(F.collection(db, "movimientos"), { ...d, comprobanteUrl: null, automatico: null,
    origen: "propuesta", propuestaId: id, creadoPor: E.yo.uid, creadoEn: F.serverTimestamp() });
  await decidir(id, "aprobada", r.id);
  return "";
}
/** Un gasto escrito en «＋ Anotar»: la misma forma y la misma validación que la ficha. "" = guardado. */
export async function anotarGasto(x) {
  const d = { monto: x.monto, moneda: x.moneda, fecha: x.fecha || E.hoy, categoria: x.categoria, comercio: String(x.que || "").slice(0, 80), detalle: "", uid: E.yo.uid, cuenta: "", para: "" };
  const err = validarMovimiento({ ...d, tipo: "salio" });
  if (err.length) return err.join("; ");
  const ok = await confirmarGuardado(F.setDoc(F.doc(F.collection(db, "movimientos")), { ...d, comprobanteUrl: null, automatico: null, origen: "app",
    creadoPor: E.yo.uid, creadoEn: F.serverTimestamp(), actualizadoEn: F.serverTimestamp() }));
  if (!ok) aviso("Guardado en el teléfono: se sube solo cuando haya señal.");
  return "";
}
export const descartarPropuesta = (id) => decidir(id, "descartada");
/** El pago automático de este mes: se registra (con el monto dado) o «este mes no». */
export const pagarAutomatico = (r, monto = Number(r.monto)) => F.addDoc(F.collection(db, "movimientos"), { monto: Math.round(monto * 100) / 100, moneda: r.moneda, fecha: r.fecha, categoria: r.categoria || "casa",
  comercio: r.titulo || "", detalle: "pago automático", uid: E.yo.uid, automatico: r.id, comprobanteUrl: null, origen: "automatico", creadoPor: E.yo.uid, creadoEn: F.serverTimestamp() });
export const saltarAutomatico = (id) => F.updateDoc(F.doc(db, "recurrentes", id), { saltados: F.arrayUnion(E.hoy.slice(0, 7)) });

export function pintarPlata() {
  const v = $("v-plata");
  if (!mesVisto) mesVisto = E.hoy.slice(0, 7);
  // costo-1: el tablero de «Costo de vida» vive en un marco; si ya está puesto no se redibuja (se perdería lo que se está tocando adentro)
  if (sub === "costo" && v.querySelector(".costo-marco")) { costoCambio(); return; }
  const enMas = sub in SUBS_MAS || sub === "mas";
  const nav = `<nav class="solapas chicas">${Object.entries(SUBS_PPAL).map(([k, n]) => `<button data-sub="${k}" aria-selected="${sub === k}">${n}</button>`).join("")}<button data-sub="mas" aria-selected="${enMas}">Más…</button></nav>`
    + (enMas ? `<nav class="chips" aria-label="Más de Plata">${Object.entries(SUBS_MAS).map(([k, n]) => `<button data-sub="${k}" aria-selected="${sub === k}">${n}</button>`).join("")}</nav>` : "");
  if (sub !== "dia") {
    v.innerHTML = nav + (sub === "anio" || sub === "global" || sub === "mas" ? "" : `<div class="nav-semana"><button class="mini" data-mes="-1">‹</button><b>${esc(nombreMes(mesVisto))}</b><button class="mini" data-mes="1">›</button></div>`);
    if (sub === "trimestre") {
      const t = trimestreDe(mesVisto);
      v.innerHTML = nav + `<div class="nav-semana"><button class="mini" data-mes="-3">‹</button><b>${esc(t.replace("-T", " · T"))}</b><button class="mini" data-mes="3">›</button></div>`;
      pintarTrimestre(v, t); engancharSub(v); return;
    }
    if (sub === "proyectos") { v.innerHTML = nav + `<div class="nav-semana"><button class="mini" data-mes="-1">‹</button><b>${esc(nombreMes(mesVisto))}</b><button class="mini" data-mes="1">›</button></div>`; pintarProyectos(v, mesVisto); engancharSub(v); return; }
    if (sub === "analisis") { v.innerHTML = nav; pintarCifras(v); engancharSub(v); return; }
    if (sub === "costo") { v.innerHTML = nav; pintarCosto(v); engancharSub(v); return; }
    if (sub === "extractos") { v.innerHTML = nav + `<div class="nav-semana"><button class="mini" data-mes="-1">‹</button><b>${esc(nombreMes(mesVisto))}</b><button class="mini" data-mes="1">›</button></div>`; pintarExtractos(v, mesVisto); engancharSub(v); return; }
    if (sub === "cuentas") { v.innerHTML = nav + `<div class="nav-semana"><button class="mini" data-mes="-1">‹</button><b>${esc(nombreMes(mesVisto))}</b><button class="mini" data-mes="1">›</button></div>`; pintarCuentas(v); engancharSub(v); return; }
    if (sub === "fijos") pintarFijos(v, mesVisto);
    else if (sub === "anio") pintarAnio(v);
    else if (sub === "global") pintarGlobal(v);
    else if (sub === "mes") pintarMes(v, mesVisto);
    else if (sub === "mas") v.insertAdjacentHTML("beforeend", `<p class="gris">Elegí arriba: Proyectos, Análisis, Costo de vida, Extractos, Fijos, Trimestre o Reparto.</p>`);
    else pintarReparto(v, mesVisto);
    engancharSub(v);
    return;
  }
  const movs = E.movs || [];
  const delMes = movs.filter((m) => String(m.fecha || "").slice(0, 7) === mesVisto)
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const total = disponible(movs);
  const mes = disponible(movs, { desde: mesVisto + "-01", hasta: mesVisto + "-31" });
  const props = propuestasDePlata();   // plata-3: las otras (agenda, consultas, análisis y, desde plata-26, los deseos) se deciden en su lugar
  const autos = automaticosPendientes(E.recurrentes, movs, E.hoy);

  let h = nav;
  // Disponible: el saldo de siempre, por moneda.
  h += `<div class="tarjeta disp"><h3>Disponible</h3>${Object.keys(total).length
    ? Object.entries(total).map(([mon, d]) => `<div class="barra-fila"><span>${mon}</span><b class="num">${fmt(d.saldo)}</b><small class="gris">entró ${fmt(d.entro)} · salió ${fmt(d.salio)}</small></div>`).join("")
    : `<p class="gris">Todavía no hay movimientos. Empezá cargando lo que hay: «＋ Entrada».</p>`}</div>`;

  if (props.length) h += `<h2>Por aprobar (${props.length})</h2>` + props.map(propuestaHTML).join("");
  if (autos.length) h += `<h2>Pagos automáticos de este mes</h2>` + autos.map((r) => `<div class="fila auto">
      <span class="txt"><b>${esc(r.titulo || "Pago")}</b> <small class="gris">${esc((CATEGORIAS[r.categoria] || {}).nombre || "")} · vence el ${Number(r.fecha.slice(8))}</small></span>
      <input class="monto-chico" type="number" step="0.01" data-auto-monto="${esc(r.id)}" value="${esc(r.monto)}"> <span>${esc(r.moneda)}</span>
      <button class="mini ok" data-auto-ok="${esc(r.id)}">Pagado</button><button class="mini" data-auto-no="${esc(r.id)}">Este mes no</button></div>`).join("");

  h += `<div class="botones grandes"><button class="boton" data-nuevo="salio">＋ Gasto</button><button class="boton sec" data-nuevo="entro">＋ Entrada</button></div>`;
  if (form) h += formHTML();

  h += `<div class="nav-semana"><button class="mini" data-mes="-1">‹</button><b>${esc(nombreMes(mesVisto))}</b><button class="mini" data-mes="1">›</button></div>`;
  h += Object.entries(mes).map(([mon, d]) => `<p class="gris">${mon}: entró ${fmt(d.entro)}, salió ${fmt(d.salio)} — mantenimiento ${fmt(d.mantenimiento)}${E.casa ? "" : `, chicos ${fmt(d.chicos)}`}, personal ${fmt(d.personal)}.</p>`).join("");
  h += delMes.length ? delMes.map((m) => {
    const c = CATEGORIAS[m.categoria] || {};
    return `<div class="fila mov${c.tipo === "entro" ? " entro" : ""}" data-editar-mov="${esc(m.id)}">
      <span class="fecha-chica">${Number(String(m.fecha).slice(8))}</span>
      <span class="txt"><b>${esc(m.comercio || m.detalle || c.nombre || "—")}</b>
        <small class="gris">${esc(c.nombre || m.categoria)}${m.comercio && m.detalle ? " · " + esc(m.detalle) : ""}${m.cuenta && rutaCuenta(m.cuenta) ? " · 📍 " + esc(rutaCuenta(m.cuenta)) : ""}${m.para ? " · para " + esc(nombrePara(m.para)) : ""}${m.uid ? " · " + esc(nombreDe(m.uid)) : ""}${m.automatico ? " · automático" : ""}${m.origen === "propuesta" ? " · del chat" : ""}${m.origen === "extracto" ? " · del extracto" : ""}</small></span>
      ${m.comprobanteUrl ? `<a href="${esc(m.comprobanteUrl)}" target="_blank" rel="noopener" class="clip" title="Boleta">📎</a>` : ""}
      <span class="num">${c.tipo === "entro" ? "+" : "−"}${fmt(Number(m.monto))} ${esc(m.moneda)}</span></div>`;
  }).join("") : `<p class="gris">Nada en ${esc(nombreMes(mesVisto))}.</p>`;

  if ((E.recurrentes || []).length) h += `<details class="tarjeta"><summary><b>Pagos automáticos</b> (${E.recurrentes.length})</summary>
    ${E.recurrentes.map((r) => `<div class="fila"><span class="txt">${esc(r.titulo)} <small class="gris">el ${esc(r.dia)} de cada mes · ${fmt(Number(r.monto))} ${esc(r.moneda)}${r.activo === false ? " · pausado" : ""}</small></span>
      <button class="mini" data-rec-pausa="${esc(r.id)}">${r.activo === false ? "Reanudar" : "Pausar"}</button><button class="mini" data-rec-borrar="${esc(r.id)}">Borrar</button></div>`).join("")}</details>`;
  v.innerHTML = h;
  enganchar(v, autos);
}

/* ── Una propuesta del agente, editable antes de aprobar ──────────────────── */
function propuestaHTML(p) {
  const d = { ...(p.datos || {}), ...(editandoProp[p.id] || {}) };
  // plata-6: `cuentas` = un ingreso que propone herramientas/ingresos.mjs desde Casa Verde y remate.
  const cab = `<p class="gris">${esc(p.fuente === "whatsapp" ? "De un WhatsApp" : p.fuente === "cuentas" ? "De las cuentas de los negocios" : "Del chat")}${p.resumen ? ": «" + esc(p.resumen) + "»" : ""}</p>`;
  if (p.clase === "gasto") {
    const tipo = (CATEGORIAS[d.categoria] || {}).tipo || d.tipo || "salio";
    return `<form class="tarjeta ficha prop" data-prop="${esc(p.id)}">${cab}${campos(d, tipo)}
      ${(p.dudas || []).length ? `<p class="aviso">La IA no está segura de: ${p.dudas.map(esc).join(", ")}.</p>` : ""}
      <div class="botones"><button class="boton">Aprobar</button><button type="button" class="mini" data-descartar="${esc(p.id)}">Descartar</button></div></form>`;
  }
  const que = p.clase === "tarea" ? `Tarea: <b>${esc(d.titulo || "")}</b> <small class="gris">${esc((TIPOS[d.tipo] || {}).nombre || "")}</small>`
    : p.clase === "evento" ? `Actividad de los chicos: <b>${esc(d.titulo || "")}</b> <small class="gris">${esc(d.fecha || "")} ${esc(d.hora || "")}${d.semanal ? " · todas las semanas" : ""}</small>`
    : esc(p.clase);
  return `<div class="tarjeta ficha prop">${cab}<p>${que}</p>
    <div class="botones"><button class="boton" data-aprobar-otra="${esc(p.id)}">Aprobar</button><button class="mini" data-descartar="${esc(p.id)}">Descartar</button></div></div>`;
}

function campos(d, tipo, extra = "") {
  const hoy = E.hoy;
  return `<div class="dos"><label>Monto <input name="monto" type="number" step="0.01" min="0" required value="${esc(d.monto ?? "")}"></label>
      <label>Moneda <select name="moneda">${MONEDAS.map((m) => `<option${(d.moneda || "BRL") === m ? " selected" : ""}>${m}</option>`).join("")}</select></label></div>
    <div class="dos"><label>Fecha <input name="fecha" type="date" required value="${esc(esISO(d.fecha) ? d.fecha : hoy)}"></label>
      <label>Categoría <select name="categoria" required><option value="">—</option>${categoriasDe(tipo).map(([k, c]) => `<option value="${k}"${d.categoria === k ? " selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label></div>
    <label>${tipo === "entro" ? "De dónde" : "Comercio"} <input name="comercio" maxlength="80" value="${esc(d.comercio || "")}"></label>
    <label>Proyecto <select name="cuenta"><option value="">— la casa en general —</option>${cuentasDe(E.cuentasDoc).map((c) => `<option value="${esc(c.id)}"${d.cuenta === c.id ? " selected" : ""}>${c.nivel ? "   " : ""}${esc(c.ruta)}</option>`).join("")}</select></label>
    <details class="mas-detalles" data-mas-detalles${form && form.detalles ? " open" : ""}><summary>Más detalles</summary>
    <label>Detalle <input name="detalle" maxlength="300" value="${esc(d.detalle || "")}" placeholder="qué fue, para quién"></label>
    <div class="dos"><label>${tipo === "entro" ? "Lo recibió" : "Pagó"} <select name="uid">${personas().map((p) => `<option value="${esc(p.id)}"${(d.uid || E.yo.uid) === p.id ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label>
      <label>Para <select name="para"><option value="">— nadie en especial —</option>${[...personas().map((p) => [p.id, p.nombre]), ...((E.familia && E.familia.ninos) || []).map((n) => [n.id, n.nombre])].map(([id, nom]) => `<option value="${esc(id)}"${d.para === id ? " selected" : ""}>${esc(nom)}</option>`).join("")}</select></label></div>
    ${extra}
    ${d.factura ? facturaHTML(d.factura) : ""}
    </details>`;
}
/* plata-15: lo que la IA sacó de la factura además del total, a la vista. */
function facturaHTML(f) {
  return `<div class="factura-leida"><small class="gris">De la factura:</small>
    ${f.rut ? `<div><small>RUT/CNPJ</small> ${esc(f.rut)}</div>` : ""}${f.numero ? `<div><small>Número</small> ${esc(f.numero)}</div>` : ""}
    ${f.medio ? `<div><small>Pago</small> ${esc(MEDIOS_PAGO[f.medio] || f.medio)}</div>` : ""}
    ${(f.renglones || []).length ? `<ul class="resp-lista">${f.renglones.map((r) => `<li>${esc(r.d)}${r.m ? " · " + esc(fmt(r.m)) : ""}</li>`).join("")}</ul>` : ""}</div>`;
}
const rutaCuenta = (id) => (cuentasDe(E.cuentasDoc).find((c) => c.id === id) || {}).ruta || "";
const nombrePara = (id) => (personas().find((p) => p.id === id) || ((E.familia && E.familia.ninos) || []).find((n) => n.id === id) || {}).nombre || "—";

/* ── Las cuentas (plata-7): cada una con su balance, por moneda ─────────────── */
let editandoCuenta = null;
function pintarCuentas(v) {
  const cuentas = cuentasDe(E.cuentasDoc);
  const mes = mesVisto;
  const cierres = (E.cierresDoc && E.cierresDoc.cierres) || {};
  const linea = (b) => Object.entries(b.porMoneda).map(([m, o]) => `${m} ${fmt(o.saldo)} <small class="gris">(entró ${fmt(o.entro)} · salió ${fmt(o.salio)})</small>`).join(" · ") || `<small class="gris">sin registros</small>`;
  let h = `<p class="gris">A qué fue cada gasto o entrada: un lugar, un vehículo, su depósito. ${E.casa ? "" : "La plata es toda de la familia; la cuenta sólo dice a qué fue. Para un balance con explicación, preguntale a la IA: «balance de General Flores de septiembre»."}</p>`;
  h += cuentas.length ? cuentas.map((c) => {
    const ids = idsDeCuenta(cuentas, c.id);
    const total = balanceDe(E.movs, { cuentas: c.nivel ? new Set([c.id]) : ids });
    const delMes = balanceDelMes(E.movs, cuentas, c.id, mes);
    const guardado = (cierres[c.id] || {})[mes];
    const est = estadoCierre(guardado, delMes);
    const cierreH = est === "cerrado" ? `<small class="ok">✓ ${esc(nombreMes(mes))} cerrado por ${esc(nombreDe(guardado.por))}</small>`
      : est === "cambio" ? `<small class="aviso">${esc(nombreMes(mes))} cambió después del cierre</small> <button class="mini" data-cerrar-mes="${esc(c.id)}">Volver a cerrar</button>`
      : mes < E.hoy.slice(0, 7) || delMes.lista.length ? `<button class="mini" data-cerrar-mes="${esc(c.id)}">Cerrar ${esc(nombreMes(mes))}</button>` : "";
    return `<div class="tarjeta cuenta${c.nivel ? " sub" : ""}"><div class="fila"><span class="txt"><b>${esc(c.nombre)}</b> <small class="gris">${esc(CLASES_CUENTA[c.clase])}${c.nivel ? " · parte de " + esc(c.ruta.split(" › ")[0]) : ""}${c.pais ? " · " + esc(c.pais) : ""}</small></span>
      <button class="mini" data-editar-cuenta="${esc(c.id)}">✎</button></div>
      <div class="gris">${esc(nombreMes(mes))}: ${linea(delMes)}</div><div>Total: ${linea(total)}</div>
      <div class="botones">${cierreH}<button class="mini" data-analisis-cuenta="${esc(c.id)}">📊 Análisis</button></div>
      ${total.faltan.length ? `<small class="aviso">${esc(total.faltan.join("; "))}</small>` : ""}
      ${editandoCuenta === c.id ? formCuenta(c, cuentas) : ""}</div>`;
  }).join("") : `<p class="gris">Todavía no hay cuentas.</p>`;
  h += editandoCuenta === "nueva" ? formCuenta(null, cuentas) : `<div class="botones"><button class="boton sec" data-editar-cuenta="nueva">＋ Cuenta</button></div>`;
  const an = (E.analisis || []).slice().sort((a, b) => String((b.creadoEn && b.creadoEn.seconds) || 0).localeCompare(String((a.creadoEn && a.creadoEn.seconds) || 0), undefined, { numeric: true }));
  if (an.length) h += `<h2>📊 Análisis de Claude</h2>` + an.slice(0, 20).map((p) => `<details class="tarjeta"><summary><b>${esc(p.resumen || "Análisis")}</b>${p.estado === "pendiente" ? " <small class=\"aviso\">nuevo</small>" : ""}</summary><div class="explicacion">${esc(p.texto || "")}</div></details>`).join("");
  v.insertAdjacentHTML("beforeend", h);
  const todos = (sel, fn) => { for (const el of v.querySelectorAll(sel)) fn(el); };
  todos("[data-cerrar-mes]", (b) => b.onclick = () => {
    const id = b.dataset.cerrarMes, bal = balanceDelMes(E.movs, cuentas, id, mes);
    const resumen = Object.fromEntries(Object.entries(bal.porMoneda).map(([m, o]) => [m, { entro: o.entro, salio: o.salio, saldo: o.saldo, porCategoria: o.porCategoria }]));
    F.setDoc(F.doc(db, "familia", "cierres"), { cierres: { [id]: { [mes]: { firma: firmaBalance(bal), porMoneda: resumen, registros: bal.lista.length,
      faltan: bal.faltan, por: E.yo.uid, en: new Date().toISOString() } } }, actualizadoEn: F.serverTimestamp() }, { merge: true })
      .then(() => aviso(`Cerrado ${nombreMes(mes)}.`)).catch(fallo);
  });
  todos("[data-analisis-cuenta]", (b) => b.onclick = () => {
    const c = cuentas.find((x) => x.id === b.dataset.analisisCuenta); if (!c) return;
    b.disabled = true;
    pedirAnalisis({ pregunta: `Balance y análisis de ${c.ruta}, con ${nombreMes(mes)} y lo acumulado`, que: "balance", cuenta: c.ruta })
      .then(() => aviso("Pedido. Claude lo analiza y te lo deja en Pizarra.")).catch(fallo);
  });
  todos("[data-editar-cuenta]", (b) => b.onclick = () => { editandoCuenta = editandoCuenta === b.dataset.editarCuenta ? null : b.dataset.editarCuenta; repintar(); });
  todos("[data-cerrar-cuenta]", (b) => b.onclick = () => { editandoCuenta = null; repintar(); });
  todos("[data-form-cuenta]", (f) => f.onsubmit = (ev) => {
    ev.preventDefault();
    const nombre = f.nombre.value.trim().slice(0, 60);
    if (!nombre) return aviso("Falta el nombre.", true);
    const id = f.dataset.formCuenta === "nueva" ? idNuevo("c") : f.dataset.formCuenta;
    const datos = { nombre, clase: f.clase.value, padre: f.padre.value, pais: f.pais.value };
    if (f.dataset.formCuenta === "nueva") datos.orden = Date.now();
    F.setDoc(F.doc(db, "familia", "cuentas"), { cuentas: { [id]: datos }, actualizadoEn: F.serverTimestamp() }, { merge: true })
      .then(() => { editandoCuenta = null; aviso("Guardada."); repintar(); }).catch(fallo);
  });
  todos("[data-baja-cuenta]", (b) => b.onclick = () => {
    if (!confirm("¿Dar de baja esta cuenta? Lo registrado queda; deja de ofrecerse.")) return;
    F.setDoc(F.doc(db, "familia", "cuentas"), { cuentas: { [b.dataset.bajaCuenta]: { baja: true } }, actualizadoEn: F.serverTimestamp() }, { merge: true })
      .then(() => { editandoCuenta = null; repintar(); }).catch(fallo);
  });
}
function formCuenta(c, cuentas) {
  const d = c || { nombre: "", clase: "lugar", padre: "", pais: "UY" };
  return `<form class="ficha" data-form-cuenta="${c ? esc(c.id) : "nueva"}">
    <label>Nombre <input name="nombre" maxlength="60" required value="${esc(d.nombre)}" placeholder="Ej.: Depósito, Pisquito"></label>
    <div class="dos"><label>Es <select name="clase">${Object.entries(CLASES_CUENTA).map(([k, n]) => `<option value="${k}"${d.clase === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>País <select name="pais">${["UY", "BR", ""].map((x) => `<option value="${x}"${d.pais === x ? " selected" : ""}>${x || "—"}</option>`).join("")}</select></label></div>
    <label>Parte de <select name="padre"><option value="">— nada, es una cuenta propia —</option>${cuentas.filter((x) => !x.nivel && (!c || x.id !== c.id)).map((x) => `<option value="${esc(x.id)}"${d.padre === x.id ? " selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></label>
    <div class="botones"><button class="boton">Guardar</button><button type="button" class="mini" data-cerrar-cuenta>Cancelar</button>${c ? `<button type="button" class="mini" data-baja-cuenta="${esc(c.id)}">Dar de baja</button>` : ""}</div></form>`;
}

/* ── El formulario de un movimiento ───────────────────────────────────────── */
function formHTML() {
  const tipo = form.tipo, d = form.datos || {};
  const hayCV2 = !!(CV && CV.CV2);
  return `<form class="tarjeta ficha" id="form-mov"><h3>${form.id ? "Editar" : tipo === "entro" ? "Entrada de plata" : "Gasto"}</h3>
    ${tipo === "salio" ? `<div class="boleta${form.id || form.archivo ? "" : " grande"}">${hayCV2 ? `
      <label class="${form.id || form.archivo ? "mini" : "boton"} boton-archivo">📷 Foto de la factura<input type="file" accept="image/*" capture="environment" data-foto hidden></label>
      <label class="mini boton-archivo">🖼 Elegir archivo<input type="file" accept="image/*" data-foto hidden></label>
      ${form.id || form.archivo ? "" : `<small class="gris">La IA lee la factura y llena todo; vos revisás y guardás. Sin factura, completá el monto y listo.</small>`}` : `<small class="gris">Sin Casa Verde no se pueden subir boletas.</small>`}
      ${form.archivo ? `<small>${esc(form.archivo.name)} ${form.leyendo ? "· leyendo con IA…" : form.leida ? "· leída: revisá los datos" : ""}</small>${d.cuentaPorque ? `<small class="gris">📍 Cuenta propuesta: ${esc(rutaCuenta(d.cuenta))} — ${esc(d.cuentaPorque)}. Cambiala si no es.</small>` : ""}` : d.comprobanteUrl ? `<a href="${esc(d.comprobanteUrl)}" target="_blank" rel="noopener">📎 boleta</a>` : ""}
    </div>` : ""}
    ${campos(d, tipo, !form.id && tipo === "salio" ? `<label class="check"><input type="checkbox" name="auto"> Es un pago automático: se repite todos los meses</label>` : "")}
    <div class="botones"><button class="boton">Guardar</button><button type="button" class="mini" data-cerrar-form>Cancelar</button>
      ${form.id ? `<button type="button" class="mini" data-borrar-mov="${esc(form.id)}">Borrar</button>` : ""}</div></form>`;
}

const leerCampos = (f) => ({
  monto: Math.round(Number(f.monto.value) * 100) / 100, moneda: f.moneda.value, fecha: f.fecha.value,
  categoria: f.categoria.value, comercio: f.comercio.value.trim(), detalle: f.detalle.value.trim(), uid: f.uid.value,
  cuenta: f.cuenta ? f.cuenta.value : "", para: f.para ? f.para.value : "",
});

/* La boleta, leída por la IA de Casa Verde. Nunca bloquea: si no anda, se
   completa a mano. */
const MODELO_BOLETA = "gemini-2.5-flash-lite";
const TOKENS_BOLETA = 2000;

/* plata-14 (11-oct-2026, Florencia: «poder editar cada pago a partir de un
   gasto por foto o por un texto, como las facturas de Casa Verde»): la misma
   lectura sirve con una foto, con un texto escrito, o con los dos. La usa
   también Fijos (finanzas.js) para pagar una casilla. */
export async function leerGasto({ file = null, texto = "" } = {}) {
  const CV2 = CV && CV.CV2;
  const contenido = [];
  if (file) {
    // init-6: la IA ya no depende de Casa Verde; achicar la foto, todavía sí.
    if (!CV2) throw new Error("hace falta la sesión de Casa Verde para leer una foto");
    const blob = await CV2.comprimirImagen(file);
    const data = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = mal; r.readAsDataURL(blob); });
    contenido.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } });
  }
  // Lo escrito pasa por el escudo de los nombres de los chicos, como el dictado:
  // a la IA no le van (regla de Tiempos), y en lo que vuelve no hace falta.
  const escrito = escudarNombres(String(texto || "").trim().slice(0, 600), (E.familia && E.familia.ninos) || []);
  return leerBoletaCon(contenido, escrito);
}
async function leerBoleta(file) { return leerGasto({ file }); }

async function leerBoletaCon(contenido, escrito) {
  const cats = Object.entries(CATEGORIAS).filter(([, c]) => c.tipo === "salio").map(([k, c]) => `${k} (${c.nombre})`).join(", ");
  const cuentas = cuentasDe(E.cuentasDoc);
  const lista = cuentas.map((c) => `${c.id} (${c.ruta}${c.pais ? ", " + c.pais : ""})`).join(", ");
  const S = await servidor();
  const dicho = await S.preguntarIA({
    // plata-2 (tiempos:A10): flash-lite y 2000 tokens. «gemini-2.5-flash»
    // piensa antes de contestar, el pensamiento se come el límite y el JSON
    // llega cortado — pasó igual en el inventario de remate.
    token: await miSesion(), model: MODELO_BOLETA, max_tokens: TOKENS_BOLETA, contenido: [
      ...contenido,
      { type: "text", text: `${contenido.length ? "Es una boleta o comprobante" : "Es lo que alguien escribió sobre un pago"} de un gasto de una ${E.casa ? "persona" : "familia"} en Brasil o Uruguay.${escrito ? ` Lo que escribió: «${escrito}».` : ""} Hoy es ${E.hoy}. Devolvé SOLO un JSON, sin texto alrededor:
{"monto": número total pagado, "moneda": "BRL" | "UYU" | "USD", "fecha": "AAAA-MM-DD", "comercio": nombre del comercio, "categoria": una de [${cats}], "detalle": qué se compró, en pocas palabras, "cuenta": a qué lugar o vehículo va, una de [${lista}], o "" si la boleta no lo deja claro,
 "rut": el RUT o CNPJ del comercio, "numero": número o serie del comprobante, "medio": "efectivo" | "debito" | "credito" | "transferencia" | "pix" | "", "renglones": [{"detalle": cada cosa comprada, "monto": su importe}] (hasta 40)}.
Si un dato no se lee con seguridad, dejalo vacío (""). No inventes.` }] });
  return leerSugerencia(dicho, new Set(cuentas.map((c) => c.id)));
}

/* plata-21 (1-dic-2026): «Guardado.» sale apenas el gasto está a salvo EN EL TELÉFONO: si el servidor no confirma en 3,5 s (sin señal),
   dice «Guardado en el teléfono: se sube sola cuando haya señal» en vez de quedarse mudo (`confirmarGuardado`, estado.js).
   plata-20 (1-dic-2026, Mauro: «No se pudo: Cannot read properties of null (reading 'datos')»). Guardar subía la foto, y
   mientras tanto —un segundo toque en «Guardar», o cerrar la ficha— el formulario global (`form`) pasaba a null: al volver de la
   subida se leía `form.datos` de un null y el gasto, que ya estaba guardado, mostraba un error. Ahora (1) se guarda de a UNO
   (un segundo toque no empieza otro guardado) y (2) el guardado trabaja con el formulario que recibió, no con el global. */
let guardando = false;
const soltarFormulario = (fm) => { if (form === fm) form = null; };
async function guardarMovimiento(f) {
  const fm = form;
  if (!fm) return;
  if (guardando) return aviso("Ya se está guardando: esperá un momento.");
  guardando = true;
  try { await guardarFicha(f, fm); } finally { guardando = false; }
}
async function guardarFicha(f, form) {
  const d = leerCampos(f);
  const tipo = form.tipo;
  const err = validarMovimiento({ ...d, tipo });
  if (err.length) return aviso("Falta: " + err.join("; ") + ".", true);
  let comprobanteUrl = (form.datos || {}).comprobanteUrl || null;
  if (form.archivo && form.subida) comprobanteUrl = form.subida;
  else if (form.archivo) {
    aviso("Subiendo la boleta…");
    try { comprobanteUrl = await CV.CV2.subirImagen(form.archivo, "tiempos"); }
    catch (e) { return aviso("No se pudo subir la boleta: " + e.message + ". No se guardó nada.", true); }
  }
  const fac = (form.datos || {}).factura;
  const base = { ...d, comprobanteUrl, ...(fac ? { factura: fac } : {}), actualizadoEn: F.serverTimestamp() };
  // plata-21: se guarda PRIMERO en el teléfono (el id se arma acá, no lo da el servidor) y el servidor confirma cuando puede.
  const escrituras = [];
  let idNuevo = null;
  if (form.id) escrituras.push(F.updateDoc(F.doc(db, "movimientos", form.id), { ...base, editadoPor: E.yo.uid }));
  else {
    let automatico = null;
    if (f.auto && f.auto.checked) {
      const rec = F.doc(F.collection(db, "recurrentes"));
      escrituras.push(F.setDoc(rec, { titulo: d.comercio || d.detalle || "Pago automático",
        monto: d.monto, moneda: d.moneda, categoria: d.categoria, dia: Number(d.fecha.slice(8)), desde: d.fecha,
        activo: true, saltados: [], creadoPor: E.yo.uid, creadoEn: F.serverTimestamp() }));
      automatico = rec.id;
    }
    const ref = F.doc(F.collection(db, "movimientos"));
    idNuevo = ref.id;
    escrituras.push(F.setDoc(ref, { ...base, automatico, origen: form.archivo ? "foto" : "app",
      creadoPor: E.yo.uid, creadoEn: F.serverTimestamp() }));
  }
  const todo = Promise.all(escrituras);
  // plata-19: un gasto CON FOTO despierta al chat (el mismo aviso en vivo de
  // «Consulta en vivo»: sólo base e id, nunca el texto) para que lo separe
  // por categoría. Se avisa cuando el servidor YA tiene el gasto (aunque tarde,
  // si no había señal): así el chat nunca llega antes que el gasto. Nunca
  // bloquea ni falla en voz alta: la ronda lo levanta igual.
  if (idNuevo && form.archivo) todo.then(() => avisarBoleta(idNuevo, d)).catch(() => {});
  const confirmado = await confirmarGuardado(todo);
  soltarFormulario(form);
  aviso(confirmado ? "Guardado." : "Guardado en el teléfono: se sube sola cuando haya señal.");
  repintar();
}

/* plata-19 (23-nov-2026): Mauro, «¿se puede despertar el chat cuando se carga
   una factura con foto?». Sí: un reporte `pedido` con el id del movimiento (la
   regla v-reportes ya lo deja) y `mandarReporte` lo avisa. El texto dice qué
   se pide; el chat lo cruza con `factura.renglones` del movimiento y, si la
   boleta mezcla categorías, PROPONE la separación (PROTOCOLO-PLATA § 9). */
export function textoBoleta(id, d) {
  const monto = Number(d && d.monto) > 0 ? ` · ${d.monto} ${d.moneda || ""}`.trimEnd() : "";
  return `Boleta con foto cargada en Plata (movimiento ${id}${d && d.comercio ? " · " + String(d.comercio).slice(0, 60) : ""}${monto}). `
    + "Revisar si mezcla categorías y proponer la separación (PROTOCOLO-PLATA § 9).";
}
function avisarBoleta(id, d) {
  Promise.resolve().then(() => mandarReporte({ texto: textoBoleta(id, d), tipo: "pedido", urgencia: "pronto" })).catch(() => {});
}

function engancharSub(v) {
  for (const b of v.querySelectorAll("[data-sub]")) b.onclick = () => { sub = b.dataset.sub; repintar(); };
  for (const b of v.querySelectorAll("[data-mes]")) b.onclick = () => { mesVisto = sumarMes(mesVisto, Number(b.dataset.mes)); repintar(); };
}

function enganchar(v, autos) {
  const todos = (sel, fn) => { for (const el of v.querySelectorAll(sel)) fn(el); };
  engancharSub(v);
  todos("[data-nuevo]", (b) => b.onclick = () => {
    form = { tipo: b.dataset.nuevo, datos: { categoria: b.dataset.nuevo === "entro" ? "ingreso" : "" } }; repintar();
  });
  todos("[data-cerrar-form]", (b) => b.onclick = () => { form = null; repintar(); });
  todos("[data-mas-detalles]", (d) => d.ontoggle = () => { if (form) form.detalles = d.open; });
  todos("[data-editar-mov]", (el) => el.onclick = (ev) => {
    if (ev.target.closest("a")) return;
    const m = (E.movs || []).find((x) => x.id === el.dataset.editarMov); if (!m) return;
    form = { id: m.id, tipo: (CATEGORIAS[m.categoria] || {}).tipo || "salio", datos: m }; repintar(); scrollTo(0, 0);
  });
  todos("[data-borrar-mov]", (b) => b.onclick = () => {
    if (!confirm("¿Borrar este movimiento?")) return;
    F.deleteDoc(F.doc(db, "movimientos", b.dataset.borrarMov)).then(() => { form = null; repintar(); }).catch(fallo);
  });
  todos("[data-foto]", (inp) => inp.onchange = () => {
    const file = inp.files && inp.files[0]; if (!file) return;
    leerFoto(file);
  });
  const f = $("form-mov");
  if (f) f.onsubmit = (ev) => { ev.preventDefault(); guardarMovimiento(f).catch(fallo); };

  todos("[data-auto-ok]", (b) => b.onclick = () => {
    const r = autos.find((x) => x.id === b.dataset.autoOk);
    const monto = Math.round(Number(v.querySelector(`[data-auto-monto="${r.id}"]`).value) * 100) / 100;
    if (!(monto > 0)) return aviso("Poné el monto que se pagó.", true);
    pagarAutomatico(r, monto).then(() => aviso("Registrado.")).catch(fallo);
  });
  todos("[data-auto-no]", (b) => b.onclick = () =>
    saltarAutomatico(b.dataset.autoNo).catch(fallo));
  todos("[data-rec-pausa]", (b) => b.onclick = () => {
    const r = E.recurrentes.find((x) => x.id === b.dataset.recPausa);
    F.updateDoc(F.doc(db, "recurrentes", r.id), { activo: r.activo === false }).catch(fallo);
  });
  todos("[data-rec-borrar]", (b) => b.onclick = () => {
    if (confirm("¿Borrar este pago automático? Lo ya registrado queda.")) F.deleteDoc(F.doc(db, "recurrentes", b.dataset.recBorrar)).catch(fallo);
  });

  // Propuestas del agente
  todos("[data-prop]", (fp) => {
    const id = fp.dataset.prop;
    fp.oninput = () => { editandoProp[id] = leerCamposSueltos(fp); };
    fp.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = leerCampos(fp);
      const tipo = (CATEGORIAS[d.categoria] || {}).tipo;
      const err = validarMovimiento({ ...d, tipo });
      if (err.length) return aviso("Falta: " + err.join("; ") + ".", true);
      try {
        const r = await F.addDoc(F.collection(db, "movimientos"), { ...d, comprobanteUrl: null, automatico: null,
          origen: "propuesta", propuestaId: id, creadoPor: E.yo.uid, creadoEn: F.serverTimestamp() });
        await decidir(id, "aprobada", r.id);
        aviso("Aprobado y registrado.");
      } catch (e) { fallo(e); }
    };
  });
  todos("[data-aprobar-otra]", (b) => b.onclick = () => aprobarOtra(b.dataset.aprobarOtra).catch(fallo));
  todos("[data-descartar]", (b) => b.onclick = () => decidir(b.dataset.descartar, "descartada").catch(fallo));
}

const leerCamposSueltos = (f) => {
  const o = {};
  for (const n of ["monto", "moneda", "fecha", "categoria", "comercio", "detalle", "uid"]) if (f[n] && f[n].value !== "") o[n] = n === "monto" ? Number(f[n].value) : f[n].value;
  return o;
};

async function decidir(id, estado, resultadoId = null) {
  delete editandoProp[id];
  await F.updateDoc(F.doc(db, "propuestas", id), { estado, decididoPor: E.yo.uid, decididoEn: F.serverTimestamp(), resultadoId });
}

/* Una tarea o una actividad propuestas: se crean con lo que trae, y se
   corrigen después en su solapa, que ya sabe editarlas. */
export async function aprobarOtra(id) {
  const p = (E.propuestas || []).find((x) => x.id === id); if (!p) return;
  const d = p.datos || {};
  let r;
  if (p.clase === "tarea") {
    r = await F.addDoc(F.collection(db, "tareas"), { titulo: String(d.titulo || "").slice(0, 120) || "(sin título)",
      tipo: TIPOS[d.tipo] ? d.tipo : "casa", alcance: "comun", duenio: E.yo.uid, parentId: null, hecho: false,
      encargados: [], meta: null, detalle: String(d.detalle || "").slice(0, 2000), creadoEn: F.serverTimestamp() });
  } else if (p.clase === "evento") {
    if (!d.titulo || !esISO(d.fecha)) return aviso("A esa actividad le falta el nombre o la fecha: cargala a mano en Chicos.", true);
    r = await F.addDoc(F.collection(db, "eventos"), { titulo: String(d.titulo).slice(0, 120), fecha: d.fecha, hora: d.hora || "",
      horaFin: d.horaFin || "", semanal: !!d.semanal, ninos: Array.isArray(d.ninos) ? d.ninos : [], quienes: Array.isArray(d.quienes) ? d.quienes : [],
      nota: String(d.nota || "").slice(0, 300), excepto: [], creadoPor: E.yo.uid, creadoEn: F.serverTimestamp() });
  } else return aviso("No sé aprobar eso desde acá.", true);
  await decidir(id, "aprobada", r.id);
  aviso("Aprobado.");
}
