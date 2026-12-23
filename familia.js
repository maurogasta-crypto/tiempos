// ─────────────────────────────────────────────────────────────────────────────
// familia.js — Lo de la casa que ven los dos. Sello: familia-12 (23-dic-2026: anotarRutina) · familia-10 (23-dic-2026: tildar y agregar una rutina se exportan) · familia-9 (12-dic-2026: Chicos en tres partes —Hoy, Calendario, Acuerdos—) · familia-8
//
// familia-8 (1-dic-2026): arriba de Chicos, la tarjeta de Casa de Puntos (`puntos.js`): lo que hacen los chicos hoy en su app.
//
// familia-7 (23-nov-2026, Mauro: el fútbol es «tres veces por semana»): una actividad de los chicos
// que se repite elige sus DÍAS (`dias`, diasDeEvento de nucleo-51): una sola para lunes, miércoles y
// viernes. `filaDiasEvento` es la misma fila en Chicos y en la Agenda.
//
// HOY    lo cotidiano: desayuno, almuerzo, merienda, cena, la basura, los
//        cuartos, la ropa. Se TILDA, no se cronometra, y cada tilde puede
//        llevar una observación. Queda quién lo hizo. (`dias/{fecha}`)
//
// CHICOS con quién están cada día, en la semana o en el mes, con un señalador
//        chico por persona y por chico. Sale de lo ACORDADO para cada día de
//        la semana (`familia/config.patron`) y de los cambios puntuales
//        (`turnos/{fecha}`), que mandan. Y sus actividades —básquet, kung fu,
//        amigos, la psicóloga—, que las ven LOS DOS siempre, las cargue quien
//        las cargue (`eventos`).
//
// Los nombres de los chicos viven en la base (`familia/config.ninos`), nunca
// en el código: este repositorio es público.
//
// familia-5 (11-oct-2026, Mauro): «en el acuerdo semanal de los chicos, cada
// checkbox que se activa cierra el menú». Cada tilde guarda y la pantalla se
// redibuja; el desplegable nacía cerrado. Ahora se recuerda cuál está abierto
// (`abiertos`). Y el formulario de una actividad de los chicos se exporta
// (`formEvento`, `engancharEvento`) para editarla tocándola en la Agenda.
// ─────────────────────────────────────────────────────────────────────────────

import { db, F } from "./firebase-init.js";
import { esc, cotidianasDe, idNuevo, progresoDia, chicosDelDia, eventosDelDia, proximosPorDia, grillaDelMes, semanaISO,
         lunesDe, sumarDias, DIAS, MESES, esISO, diasDeEvento, textoDiasEvento, diaSemana } from "./nucleo.js";
import { E, $, aviso, repintar, nombreDe, personas, ninoPorId, fallo } from "./estado.js";
import { htmlPosibles, enganchar as engancharDeseos } from "./deseos.js";
import { htmlPuntos, engancharPuntos } from "./puntos.js";
import { htmlEscuela, engancharEscuela } from "./escuela.js";

const fmtDia = (iso) => `${DIAS[new Date(iso + "T12:00").getDay()]} ${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`;
const COLORES = ["#c89bd8", "#7fb4bf", "#e0a47a", "#8fbf7f", "#d8a657"];

/* ── HOY ──────────────────────────────────────────────────────────────────── */
let dejarDeEscuchar = null;
let dia = { hechos: {}, nota: "" };
const notasAbiertas = new Set();   // la observación se abre con un toque: ocho campos a la vista es ruido

export function escucharDia() {
  if (dejarDeEscuchar) dejarDeEscuchar();
  dia = { hechos: {}, nota: "" };
  dejarDeEscuchar = F.onSnapshot(F.doc(db, "dias", E.diaVisto), (d) => {
    const x = d.exists() ? d.data() : {};
    dia = { hechos: x.hechos || {}, nota: x.nota || "" };
    repintar();
  }, (e) => aviso("No se pudo leer el día: " + (e.code || e.message), true));
}

/* familia-11 (23-dic-2026, el Timón simple): lo del día y sus tildes, para dibujarlos en otra pantalla sin copiar la escritura. */
export const hechosDelDia = () => dia.hechos;
export function tildarRutina(id, si) {
  const antes = dia.hechos[id] || {};
  return guardarDia({ hechos: { [id]: si
    ? { ...antes, hecho: true, por: E.yo.uid, nombre: E.miembro.nombre || "", hora: E.diaVisto === E.hoy ? new Date().toTimeString().slice(0, 5) : "" }
    : (antes.nota ? { nota: antes.nota, hecho: false } : F.deleteField()) } });
}
/** Una observación del día sobre una rutina; sin texto y sin hacer, no queda nada. */
export function anotarRutina(id, nota) {
  const antes = dia.hechos[id] || {}, v = String(nota || "").trim().slice(0, 300), { nota: _, ...resto } = antes;
  return guardarDia({ hechos: { [id]: v ? { ...antes, hecho: antes.hecho === true, nota: v } : antes.hecho ? { ...resto, nota: F.deleteField() } : F.deleteField() } });
}
export const agregarRutina = (nombre, grupo) => guardarConfig({ cotidianasExtra: { [idNuevo("c")]: { nombre: nombre.slice(0, 60), grupo, orden: Date.now() } } });
export const verParteChicos = (k) => { if (k in PARTES_CHICOS) parteC = k; };
const guardarDia = (datos) =>
  F.setDoc(F.doc(db, "dias", E.diaVisto), { ...datos, actualizadoEn: F.serverTimestamp() }, { merge: true }).catch(fallo);

export function pintarHoy() {
  const v = $("v-hoy");
  const iso = E.diaVisto;
  const lista = cotidianasDe(E.familia.cotidianasExtra);
  const { listos, total } = progresoDia(dia.hechos, lista);
  const chicos = chicosDelDia(iso, E.familia.patron, E.turnos);
  const evs = eventosDelDia(iso, E.eventos);
  const quien = (h) => h.hecho === true ? `<small class="gris">${esc(h.por === E.yo.uid ? "vos" : h.nombre || nombreDe(h.por))}${h.hora ? " · " + esc(h.hora) : ""}</small>` : "";
  // La vajilla de cada comida va en su mismo renglón (nucleo-4): es otra
  // tarea, con su propio tilde y su propio «quién».
  const junto = (c) => lista.filter((x) => x.junto === c.id).map((x) => {
    const h = dia.hechos[x.id] || {};
    return `<label class="check junto"><input type="checkbox" data-c="${x.id}"${h.hecho === true ? " checked" : ""}> 🍽 ${esc(x.nombre)} ${quien(h)}</label>`;
  }).join("");
  const grupo = (g, titulo) => `<h2>${titulo}</h2>` + lista.filter((c) => c.grupo === g && !c.junto).map((c) => {
    const h = dia.hechos[c.id] || {};
    return `<div class="cotidiana${h.hecho === true ? " lista" : ""}">
      <label class="check"><input type="checkbox" data-c="${c.id}"${h.hecho === true ? " checked" : ""}> <b>${esc(c.nombre)}</b>
        ${quien(h)}</label>${junto(c)}
        ${h.nota || notasAbiertas.has(c.id) ? "" : `<button class="mini nota" data-abrir-nota="${c.id}">＋ nota</button>`}
        ${c.propia ? `<button class="mini nota" data-quitar-cot="${esc(c.id)}" title="Quitarla de la lista">✕</button>` : ""}
      ${h.nota || notasAbiertas.has(c.id) ? `<input class="obs" data-obs="${c.id}" maxlength="300" placeholder="observación" value="${esc(h.nota || "")}">` : ""}</div>`;
  }).join("") + `<form class="dos agregar-cot" data-agregar-cot="${g}"><input name="nombre" maxlength="60" placeholder="＋ Agregar otra" required><button class="mini">Agregar</button></form>`;
  v.innerHTML = `<div class="nav-semana"><button class="mini" data-d="-1">‹</button><b>${iso === E.hoy ? "Hoy, " : ""}${fmtDia(iso)}</b>
      <button class="mini" data-d="1"${iso >= E.hoy ? " disabled" : ""}>›</button></div>
    <p class="gris">${listos} de ${total} hechas.</p>
    ${Object.keys(chicos).length || evs.length ? `<div class="tarjeta chica">
      ${Object.entries(chicos).map(([u, ns]) => `<div>${esc(u === E.yo.uid ? "Vos" : nombreDe(u))} con ${ns.map((id) => esc((ninoPorId(id) || {}).nombre || "?")).join(" y ")}</div>`).join("")}
      ${evs.map((e) => `<div>👦 ${esc(e.hora || "")} <b>${esc(e.titulo)}</b></div>`).join("")}</div>` : ""}
    <div class="dia-notas">${grupo("comidas", "Comidas")}${grupo("casa", "La casa")}
      <h2>Observaciones del día</h2>
      <textarea id="nota-dia" rows="3" maxlength="2000" placeholder="Lo que quieras dejar registrado">${esc(dia.nota)}</textarea></div>`;
  // deseos-1: lo que se puede hacer ese día (semanal o de fecha), arriba.
  const posibles = htmlPosibles(iso, iso === E.hoy ? "⭐ Hoy se puede" : "⭐ Ese día se podía");
  if (posibles) { const c = document.createElement("div"); c.innerHTML = posibles; v.querySelector(".dia-notas").before(c); engancharDeseos(c); }
  for (const b of v.querySelectorAll("[data-d]")) b.onclick = () => {
    E.diaVisto = sumarDias(iso, Number(b.dataset.d)); if (E.diaVisto > E.hoy) E.diaVisto = E.hoy;
    escucharDia(); repintar();
  };
  for (const c of v.querySelectorAll("[data-c]")) c.onchange = () => {
    tildarRutina(c.dataset.c, c.checked);   // destildar no borra la observación: se escribió por algo
  };
  for (const b of v.querySelectorAll("[data-abrir-nota]")) b.onclick = () => {
    notasAbiertas.add(b.dataset.abrirNota); repintar();
    const i = v.querySelector(`[data-obs="${b.dataset.abrirNota}"]`); if (i) i.focus();
  };
  for (const o of v.querySelectorAll("[data-obs]")) o.onchange = () => {
    const id = o.dataset.obs, antes = dia.hechos[id] || {};
    guardarDia({ hechos: { [id]: { ...antes, hecho: antes.hecho === true, nota: o.value.slice(0, 300) } } });
  };
  $("nota-dia").onchange = (ev) => guardarDia({ nota: ev.target.value.slice(0, 2000) });
  // Una cotidiana nueva es de los dos y queda para todos los días.
  for (const f of v.querySelectorAll("[data-agregar-cot]")) f.onsubmit = (ev) => {
    ev.preventDefault();
    const nombre = f.nombre.value.trim(); if (!nombre) return;
    agregarRutina(nombre, f.dataset.agregarCot);
  };
  for (const b of v.querySelectorAll("[data-quitar-cot]")) b.onclick = () => {
    const c = lista.find((x) => x.id === b.dataset.quitarCot);
    if (!c || !confirm(`¿Sacar «${c.nombre}» de la lista de todos los días? Lo tildado en días anteriores queda.`)) return;
    guardarConfig({ cotidianasExtra: { [c.id]: F.deleteField() } });
  };
}

/* ── CHICOS ───────────────────────────────────────────────────────────────── */
let vista = "mes";                 // "semana" | "mes"
let mesVisto = null;               // [año, mes0]
let lunesVisto = null;
let diaElegido = null;
let editandoEvento = null;         // id, "nuevo" o null
const abiertos = new Set();        // familia-5: los desplegables abiertos sobreviven al redibujado

const PARTES_CHICOS = { hoy: "Hoy", calendario: "Calendario", acuerdos: "Acuerdos" };
let parteC = "hoy";
try { parteC = localStorage.getItem("tiempos:chicos") || "hoy"; if (!(parteC in PARTES_CHICOS)) parteC = "hoy"; } catch { parteC = "hoy"; }

export function pintarChicos() {
  const v = $("v-chicos");
  const ninos = E.familia.ninos || [];
  if (!mesVisto) { const d = new Date(); mesVisto = [d.getFullYear(), d.getMonth()]; }
  if (!lunesVisto) lunesVisto = lunesDe(E.hoy);
  // familia-N (12-dic-2026, reforma de Timón): seis bloques apilados eran mucho. Ahora, tres partes:
  // «Hoy» (los puntos y la escuela: lo que hay que mirar y decidir), «Calendario» (quién los tiene) y «Acuerdos» (lo acordado y ellos).
  let h = `<nav class="solapas chicas" aria-label="Chicos">${Object.entries(PARTES_CHICOS).map(([k, n]) => `<button data-pc-parte="${k}" aria-selected="${parteC === k}">${n}</button>`).join("")}</nav>`;
  if (!ninos.length) h += `<p class="aviso">No aparecen los chicos: están en la base (<code>familia/config</code>). Pedíselo al agente.</p>`;
  if (parteC === "hoy") { h += htmlPuntos(); h += htmlEscuela(); }
  if (parteC === "calendario") {
    h += `<nav class="solapas chicas"><button data-vc="semana" aria-selected="${vista === "semana"}">Semana</button>
      <button data-vc="mes" aria-selected="${vista === "mes"}">Mes</button></nav>`;
    h += vista === "mes" ? mes() : semana();
    if (diaElegido) h += editorDia(diaElegido);
    h += proximos();
  }
  if (parteC === "acuerdos") { h += acordado(); h += listaNinos(); }
  v.innerHTML = h;
  for (const d of v.querySelectorAll("details[data-recordar]")) d.addEventListener("toggle", () => { d.open ? abiertos.add(d.dataset.recordar) : abiertos.delete(d.dataset.recordar); });
  enganchar(v);
  engancharPuntos(v);
  engancharEscuela(v);
  for (const b of v.querySelectorAll("[data-pc-parte]")) b.onclick = () => { parteC = b.dataset.pcParte; try { localStorage.setItem("tiempos:chicos", parteC); } catch { /* sin memoria: igual anda */ } repintar(); };
}
const abierto = (clave, porDefecto = false) => (abiertos.has(clave) || (porDefecto && !abiertos.has("!" + clave)) ? " open" : "");

const marcas = (iso) => Object.entries(chicosDelDia(iso, E.familia.patron, E.turnos)).map(([u, ns]) =>
  `<span class="marca-p">${esc(nombreDe(u).slice(0, 1))}${ns.map((id) => `<i class="punto" style="--c:${esc((ninoPorId(id) || {}).color || COLORES[0])}"></i>`).join("")}</span>`).join("");

function mes() {
  const [a, m] = mesVisto;
  const semanas = grillaDelMes(a, m);
  return `<div class="nav-semana"><button class="mini" data-m="-1">‹</button><b>${MESES[m]} ${a}</b><button class="mini" data-m="1">›</button></div>
    <div class="mes"><div class="mes-cab">${["L", "M", "M", "J", "V", "S", "D"].map((d) => `<span>${d}</span>`).join("")}</div>
    ${semanas.map((s) => `<div class="mes-fila">${s.map((iso) => {
      const fuera = Number(iso.slice(5, 7)) - 1 !== m;
      const nEv = eventosDelDia(iso, E.eventos).length;
      return `<button class="celda${fuera ? " fuera" : ""}${iso === E.hoy ? " es-hoy" : ""}${iso === diaElegido ? " elegida" : ""}${E.turnos[iso] ? " cambiado" : ""}" data-dia="${iso}">
        <span class="n">${Number(iso.slice(8))}</span><span class="ms">${marcas(iso)}</span>${nEv ? `<span class="ev">${"•".repeat(Math.min(nEv, 3))}</span>` : ""}</button>`;
    }).join("")}</div>`).join("")}</div>
    <p class="gris">Cada letra es quién los tiene; cada punto, qué chico. Los puntos de abajo son actividades. Tocá un día para cambiarlo.</p>`;
}

function semana() {
  const dias = semanaISO(lunesVisto);
  return `<div class="nav-semana"><button class="mini" data-w="-7">‹</button><b>Semana del ${Number(dias[0].slice(8))}/${Number(dias[0].slice(5, 7))}</b><button class="mini" data-w="7">›</button></div>
    ${dias.map((iso) => {
      const ch = chicosDelDia(iso, E.familia.patron, E.turnos);
      return `<button class="dia-chicos${iso === E.hoy ? " es-hoy" : ""}${iso === diaElegido ? " elegida" : ""}" data-dia="${iso}">
        <b>${esc(fmtDia(iso))}</b>${E.turnos[iso] ? ` <small class="gris">· cambiado</small>` : ""}
        <div>${Object.entries(ch).map(([u, ns]) => `${esc(nombreDe(u))}: ${ns.map((id) => `<i class="punto" style="--c:${esc((ninoPorId(id) || {}).color || COLORES[0])}"></i>${esc((ninoPorId(id) || {}).nombre || "?")}`).join(" ")}`).join(" · ") || `<span class="gris">sin nadie asignado</span>`}</div>
        ${eventosDelDia(iso, E.eventos).map((e) => `<div>👦 ${esc(e.hora || "")} ${esc(e.titulo)}</div>`).join("")}</button>`;
    }).join("")}`;
}

/* El día elegido: con quién están ESE día. Cambiarlo deja un turno puntual
   que manda sobre lo acordado; «volver a lo acordado» lo borra. */
function editorDia(iso) {
  const ch = chicosDelDia(iso, E.familia.patron, E.turnos);
  const ninos = E.familia.ninos || [];
  return `<div class="tarjeta chicos-ed"><h3>${esc(fmtDia(iso))}</h3>
    ${personas().map((p) => `<div class="fila-persona"><span>${esc(p.nombre)}</span>${ninos.map((n) =>
      `<label class="check"><input type="checkbox" data-turno="${esc(p.id)}|${esc(n.id)}"${(ch[p.id] || []).includes(n.id) ? " checked" : ""}> ${esc(n.nombre)}</label>`).join("")}</div>`).join("")}
    <div class="botones">${E.turnos[iso] ? `<button class="mini" data-acordado="${iso}">Volver a lo acordado</button>` : ""}
      <button class="mini" data-nuevo-ev="${iso}">＋ Actividad ese día</button><button class="mini" data-cerrar-dia>Cerrar</button></div>
    ${eventosDelDia(iso, E.eventos).map((e) => filaEvento(e, iso)).join("")}</div>`;
}

function filaEvento(e, iso) {
  if (editandoEvento === e.id) return formEvento(e);
  return `<div class="evento"><span>👦 <b>${esc(e.hora || "")}${e.horaFin ? "–" + esc(e.horaFin) : ""}</b> ${esc(e.titulo)}
      <small class="gris">${esc(textoDiasEvento(e))}
      ${(e.ninos || []).map((id) => esc((ninoPorId(id) || {}).nombre || "")).join(", ")}${(e.quienes || []).length ? " · van " + e.quienes.map((u) => esc(nombreDe(u))).join(" y ") : ""}</small>
      ${e.nota ? `<small>${esc(e.nota)}</small>` : ""}</span>
    <button class="mini" data-ed-ev="${esc(e.id)}">Editar</button>
    ${e.semanal && iso ? `<button class="mini" data-no-hubo="${esc(e.id)}|${iso}">Este día no</button>` : ""}</div>`;
}

/* familia-7: qué días de la semana (de lunes a domingo), sólo si se repite (lo esconde el CSS
   mientras «Se repite» no está marcado). Ninguno marcado = el día de su fecha. */
export function filaDiasEvento(marcados) {
  return `<div class="fila-persona dias-ev"><span>Los días</span>${[1, 2, 3, 4, 5, 6, 0].map((i) =>
    `<label class="check"><input type="checkbox" name="dias" value="${i}"${(marcados || []).includes(i) ? " checked" : ""}> ${esc(DIAS[i].slice(0, 3))}</label>`).join("")}</div>`;
}
/* Los días marcados del formulario; si no marcó ninguno, el de la fecha. */
export function diasDelForm(f, fecha) {
  const d = [...f.querySelectorAll('[name="dias"]:checked')].map((x) => Number(x.value));
  return d.length ? d.sort((a, b) => a - b) : (esISO(fecha) ? [diaSemana(fecha)] : []);
}

export function formEvento(e, diaPorDefecto = null) {
  const ninos = E.familia.ninos || [];
  const x = e || {};
  return `<form class="tarjeta evento-form" data-form-ev="${esc(x.id || "nuevo")}">
    <label>Qué <input name="titulo" maxlength="120" required value="${esc(x.titulo || "")}" placeholder="Básquet, kung fu, psicóloga…"></label>
    <div class="dos"><label>Día <input type="date" name="fecha" required value="${esc(x.fecha || diaPorDefecto || diaElegido || E.hoy)}"></label>
      <label>Desde <input type="time" name="hora" value="${esc(x.hora || "")}"></label>
      <label>Hasta <input type="time" name="horaFin" value="${esc(x.horaFin || "")}"></label></div>
    <label class="check"><input type="checkbox" name="semanal"${x.semanal ? " checked" : ""}> Se repite todas las semanas</label>
    ${filaDiasEvento(x.fecha ? diasDeEvento({ ...x, semanal: true }) : [])}
    <div class="fila-persona"><span>Chicos</span>${ninos.map((n) => `<label class="check"><input type="checkbox" name="nino" value="${esc(n.id)}"${(x.ninos || []).includes(n.id) ? " checked" : ""}> ${esc(n.nombre)}</label>`).join("")}</div>
    <div class="fila-persona"><span>Van</span>${personas().map((p) => `<label class="check"><input type="checkbox" name="quien" value="${esc(p.id)}"${(x.quienes || []).includes(p.id) ? " checked" : ""}> ${esc(p.nombre)}</label>`).join("")}</div>
    <label>Nota <input name="nota" maxlength="300" value="${esc(x.nota || "")}"></label>
    <div class="botones"><button class="boton">Guardar</button><button type="button" class="mini" data-cancelar-ev>Cancelar</button>
      ${x.id ? `<button type="button" class="mini" data-borrar-ev="${esc(x.id)}">Borrar</button>` : ""}</div></form>`;
}

function proximos() {
  // familia-6 (12-oct, Mauro: «no agrupa por el mismo día»): una fecha por día.
  const lista = proximosPorDia(E.hoy, E.eventos, 14);
  return `<h2>Actividades de los chicos — próximas dos semanas</h2>
    ${editandoEvento === "nuevo" ? formEvento(null) : `<button class="mini" data-nuevo-ev="${E.hoy}">＋ Nueva actividad</button>`}
    ${lista.length ? lista.map(([iso, es]) => `<div class="prox"><small class="gris">${esc(fmtDia(iso))}</small>${es.map((e) => filaEvento(e, iso)).join("")}</div>`).join("")
      : `<p class="gris">No hay actividades cargadas.</p>`}`;
}

/* Lo acordado: para cada día de la semana, con quién están. Es lo que se
   repite solo; un día distinto se cambia arriba, en el calendario.
   familia-4 (10-oct-2026, Mauro: «debería visualizarse como columnas Mauro y
   Flor»): una tabla, los días en filas y una columna por persona; en cada
   casilla, los chicos que están con ella ese día. */
function acordado() {
  const ninos = E.familia.ninos || [];
  if (!ninos.length) return "";
  const orden = [1, 2, 3, 4, 5, 6, 0];
  const ps = personas();
  return `<details class="tarjeta" data-recordar="acordado"${abierto("acordado")}><summary><b>Lo acordado cada semana</b></summary>
    <p class="gris">Esto se repite solo todas las semanas. Un día distinto se cambia tocándolo en el calendario.</p>
    <table class="acordado"><thead><tr><th></th>${ps.map((p) => `<th>${esc(p.nombre)}</th>`).join("")}</tr></thead><tbody>
    ${orden.map((w) => `<tr><th scope="row">${DIAS[w]}</th>${ps.map((p) => `<td>${ninos.map((n) =>
      `<label class="check" title="${esc(n.nombre)} con ${esc(p.nombre)}"><input type="checkbox" data-patron="${w}|${esc(p.id)}|${esc(n.id)}"${(((E.familia.patron[String(w)] || {})[p.id]) || []).includes(n.id) ? " checked" : ""}>${esc(n.nombre.slice(0, 1))}</label>`).join("")}</td>`).join("")}</tr>`).join("")}
    </tbody></table>
  </details>`;
}

function listaNinos() {
  const ninos = E.familia.ninos || [];
  return `<details class="tarjeta" data-recordar="ninos"${ninos.length ? abierto("ninos") : " open"}><summary><b>Los chicos</b></summary>
    ${ninos.map((n) => `<div class="fila"><i class="punto grande" style="--c:${esc(n.color)}"></i><span class="txt">${esc(n.nombre)}</span></div>`).join("")}
    <p class="gris">Son los que son: acá no se agregan chicos (pedido de Mauro, 30-sep).</p></details>`;
}

const guardarConfig = (datos) => F.setDoc(F.doc(db, "familia", "config"), { ...datos, actualizadoEn: F.serverTimestamp() }, { merge: true }).catch(fallo);

function enganchar(v) {
  const todos = (sel, fn) => { for (const el of v.querySelectorAll(sel)) fn(el); };
  todos("[data-vc]", (b) => b.onclick = () => { vista = b.dataset.vc; repintar(); });
  todos("[data-m]", (b) => b.onclick = () => { const [a, m] = mesVisto; const d = new Date(a, m + Number(b.dataset.m), 1); mesVisto = [d.getFullYear(), d.getMonth()]; repintar(); });
  todos("[data-w]", (b) => b.onclick = () => { lunesVisto = sumarDias(lunesVisto, Number(b.dataset.w)); repintar(); });
  todos("[data-dia]", (b) => b.onclick = () => { diaElegido = diaElegido === b.dataset.dia ? null : b.dataset.dia; editandoEvento = null; repintar(); });
  todos("[data-cerrar-dia]", (b) => b.onclick = () => { diaElegido = null; repintar(); });
  todos("[data-turno]", (c) => c.onchange = () => {
    const [uid, nino] = c.dataset.turno.split("|");
    const actual = chicosDelDia(diaElegido, E.familia.patron, E.turnos)[uid] || [];
    const nuevo = c.checked ? [...new Set([...actual, nino])] : actual.filter((x) => x !== nino);
    F.setDoc(F.doc(db, "turnos", diaElegido), { [uid]: nuevo, actualizadoEn: F.serverTimestamp() }, { merge: true }).catch(fallo);
  });
  todos("[data-acordado]", (b) => b.onclick = () => F.deleteDoc(F.doc(db, "turnos", b.dataset.acordado)).catch(fallo));
  todos("[data-patron]", (c) => c.onchange = () => {
    const [w, uid, nino] = c.dataset.patron.split("|");
    const actual = ((E.familia.patron[w] || {})[uid]) || [];
    const nuevo = c.checked ? [...new Set([...actual, nino])] : actual.filter((x) => x !== nino);
    guardarConfig({ patron: { [w]: { [uid]: nuevo } } });
  });
  todos("[data-nuevo-ev]", (b) => b.onclick = () => { editandoEvento = "nuevo"; if (b.dataset.nuevoEv !== E.hoy) diaElegido = b.dataset.nuevoEv; repintar(); });
  todos("[data-ed-ev]", (b) => b.onclick = () => { editandoEvento = b.dataset.edEv; repintar(); });
  todos("[data-cancelar-ev]", (b) => b.onclick = () => { editandoEvento = null; repintar(); });
  todos("[data-no-hubo]", (b) => b.onclick = () => {
    const [id, iso] = b.dataset.noHubo.split("|");
    F.updateDoc(F.doc(db, "eventos", id), { excepto: F.arrayUnion(iso), titulo: (E.eventos.find((e) => e.id === id) || {}).titulo || "" }).catch(fallo);
  });
  engancharEvento(v, () => { editandoEvento = null; });
}

/* El guardar y el borrar de una actividad de los chicos, para Chicos y para
   la Agenda (familia-5): la misma forma de dato desde los dos lugares. */
export function engancharEvento(v, alTerminar = () => {}) {
  for (const b of v.querySelectorAll("[data-borrar-ev]")) b.onclick = () => {
    if (!confirm("¿Borrar esta actividad? Si se repite, se borra entera.")) return;
    alTerminar(); F.deleteDoc(F.doc(db, "eventos", b.dataset.borrarEv)).catch(fallo);
  };
  for (const f of v.querySelectorAll("[data-form-ev]")) f.onsubmit = async (ev) => {
    ev.preventDefault();
    const id = f.dataset.formEv;
    const datos = {
      titulo: f.titulo.value.trim().slice(0, 120), fecha: f.fecha.value, hora: f.hora.value || "",
      horaFin: f.horaFin.value || "", semanal: f.semanal.checked,
      dias: f.semanal.checked ? diasDelForm(f, f.fecha.value) : [],
      ninos: [...f.querySelectorAll('[name="nino"]:checked')].map((x) => x.value),
      quienes: [...f.querySelectorAll('[name="quien"]:checked')].map((x) => x.value),
      nota: f.nota.value.slice(0, 300), actualizadoEn: F.serverTimestamp(),
    };
    if (!datos.titulo || !esISO(datos.fecha)) return aviso("Falta qué o qué día.", true);
    try {
      if (id === "nuevo") await F.addDoc(F.collection(db, "eventos"), { ...datos, creadoPor: E.yo.uid, excepto: [], creadoEn: F.serverTimestamp() });
      else await F.updateDoc(F.doc(db, "eventos", id), datos);
      alTerminar(); aviso("Guardada. La ven los dos."); repintar();
    } catch (e) { fallo(e); }
  };
}
