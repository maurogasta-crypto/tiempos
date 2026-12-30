// ─────────────────────────────────────────────────────────────────────────────
// hoy.js — La pantalla «Hoy»: los ítems de todos mis espacios. Sello: hoy-16 (30-dic-2026: lo que ya tomó otra persona, más suave) · hoy-15 (29-dic-2026: el «Hoy» del widget se compara con el guardado antes de escribir) · hoy-14 (26-dic-2026: quién se encarga, también en el widget) · hoy-13 (23-dic-2026: Casa Verde es parte de «Hoy») · hoy-12 (23-dic-2026: el detalle de cada renglón, también lo de la escuela) · hoy-11 (23-dic-2026: salir de la cuenta con un cambio en camino) · hoy-10 (23-dic-2026: tildar un renglón se exporta) · hoy-9 (12-dic-2026: «Para decidir» arriba de Hoy: las propuestas de los chicos, las fichas por revisar y lo que Claude propone). hoy-8 (7-dic-2026: lo de la escuela que le toca a cada uno por el calendario de los chicos —acompañar una ficha, revisar una entrega—, también en el widget). hoy-7 (6-dic-2026: el acceso a los DESEOS y a lo que Claude buscó para conocer, abajo de la lista; Mauro: «poné el acceso a los deseos en Hoy»). hoy-6 (23-nov-2026: una tarea que se REPITE dice «🔁 cada…» y al tildarla vuelve sola —cuerpoHecha de nucleo-51—, con el aviso «Vuelve el …»). hoy-5 (22-nov-2026: cada proyecto con su color suave en el chip y en el renglón, el punto de Familia, y al agregar se elige Mío o Familia). hoy-4 (20-nov-2026: la versión simplificada; muestra también las tareas de siempre, de sólo lectura, con su proyecto)
//
// Plan «Timón», etapa 4 (16-nov-2026; prototipo aprobado por Mauro ese día):
// «Hoy» junta lo de todos los espacios de la persona en UNA lista —tildás,
// elegís o agregás; tocando el texto se abre el detalle—. En esta tanda entra
// SÓLO el tipo `tarea`, en PARALELO con la solapa Tareas de siempre (regla 8
// de ARQUITECTURA.md: nada se apaga hasta que lo nuevo se usó una semana).
// Los espacios son dos e implícitos: `familia` y `p-<uid>` (ver nucleo.js).
//
// El orden no se elige acá: es `ordenarItems` de nucleo.js (la fecha pone la
// urgencia, la persona la importancia), probado en el banco. Esta pantalla
// sólo dibuja y llama, como todas.
//
// Y acá vive la MATERIALIZACIÓN de `hoy/{uid}` (regla 3 de ARQUITECTURA.md):
// cada vez que cambian mis ítems, la app deja ARMADO en la base el documento
// que el widget de la Pizarra (etapa 5) sólo pinta: cada renglón con su
// texto, su hora, la clave que abre Timón y la acción exacta que escribe el
// tilde. Se escribe con un respiro (2 s) y sólo si cambió: una lista quieta
// no gasta escrituras. Lo lee sólo su dueño (la regla lo exige).
// ─────────────────────────────────────────────────────────────────────────────

import { db, auth, F, ESCUELA, CASA_VERDE } from "./firebase-init.js";
import { esc, idNuevo, isoDe, TIPOS_ITEM, IMPORTANCIAS, espacioPersonal, esEspacioMio, nombreEspacio,
         ordenarItems, cuandoItem, urgenciaItem, validarItem, materializarHoy, firmaDeHoy, cuentasDe, idsDeCuenta, tareasComoItems, escuelaComoItems, lunesDe, colorDeProyecto, cuerpoHecha, avisoHecha, textoRepite, paraMi } from "./nucleo.js";
import { E, $, aviso, nombreDe, fallo, repintar, ganchos } from "./estado.js";
import { abrirExploracion } from "./explorar.js";
import { resumenEscuela, arrancarEscuela, fichasPorRevisar } from "./escuela.js";
import { propuestasPuntos } from "./puntos.js";
import { mias as propuestasDeClaude } from "./propone.js";
import { hayDia, deCasaVerde, proximosCV, responderCV, deshacerCV, puedeEsperarCV, puedeEncargarseCV, meEncargoCV, encargarmeCV } from "./casaverde.js";

let abierto = null;
/* hoy-5: lo que se agrega es «Mío» o «Familia», a elección (lo recuerda este teléfono). Antes de hoy-5,
   sin proyecto nacía siempre en lo mío y la otra persona no lo veía. */
let nuevoEsp = (() => { try { return localStorage.getItem("tiempos:nuevo") === "fam" ? "fam" : "mio"; } catch { return "mio"; } })();

/* hoy-3: el filtro de proyecto también es de esta pantalla y de este teléfono.
   "" = todos, "-" = sin proyecto, otro = el id de una cuenta (y sus partes).
   Los proyectos son las cuentas de Plata → Cuentas: no hay un catálogo aparte. */
let filtroProy = (() => { try { return localStorage.getItem("tiempos:proyecto") || ""; } catch { return ""; } })();
const cuentas = () => cuentasDe(E.cuentasDoc);
const nombreProyecto = (id) => (cuentas().find((c) => c.id === id) || {}).nombre || "";
const delProyecto = (i) => filtroProy === "" || (filtroProy === "-" ? !i.proyecto : idsDeCuenta(cuentas(), filtroProy).has(i.proyecto));

/* hoy-5: el color de un proyecto (colorDeProyecto, en el orden de Plata → Cuentas) y el terracota de
   Familia, el mismo del widget de Android. Lo mío sin proyecto no lleva punto: es lo de siempre. */
const COLOR_FAMILIA = "#c87f5a";
const colorProy = (id) => colorDeProyecto(cuentas(), id);
const puntoP = (c) => (c ? `<span class="pp" style="--p:${c}" aria-hidden="true"></span>` : "");

const misItems = () => (E.items || []).filter((i) => esEspacioMio(i.espacio, E.yo.uid));
/* hoy-4: lo de Hoy = mis ítems + las tareas de siempre (de sólo lectura, sin copiar). Todo junto:
   para una persona no importa si es suya o de la familia, importa el foco del día. */
const lasTareas = () => tareasComoItems(E.tareas, cuentas(), E.yo.uid, E.hoy);
/* hoy-12 (Mauro, 23-dic-2026: «marcar en el punto realizado y en la flechita la ampliación… y si no trae nada, el lugar disponible para escribir algo»):
   lo que se anota acá sobre algo de la escuela —ya lo acompañé, una nota— vive en `familia/escuela`, un MAPA por id. La ficha la sigue entregando el chico allá. */
const anotadoEscuela = () => (E.escuelaDoc && E.escuelaDoc.anotado) || {};
const anotarEscuela = (id, x) => F.setDoc(F.doc(db, "familia", "escuela"), { anotado: { [id]: x }, actualizadoEn: F.serverTimestamp() }, { merge: true });
/** Lo escrito en un renglón de «Hoy», venga de donde venga, y dónde se guarda. */
export const detalleDe = (it) => String((it.origen === "tareas" ? ((E.tareas || []).find((t) => t.id === it.tareaId) || {}).detalle : it.origen === "escuela" ? (anotadoEscuela()[it.id] || {}).nota : it.detalle) || "");
export function guardarDetalle(it, texto) {
  const v = String(texto || "").trim().slice(0, 2000);
  if (it.origen === "escuela") return anotarEscuela(it.id, { nota: v });
  return F.updateDoc(it.origen === "tareas" ? F.doc(db, "tareas", it.tareaId) : F.doc(db, "items", it.id), { detalle: v, actualizadoEn: F.serverTimestamp() });
}
/* hoy-8: lo de la escuela que me toca por el calendario de los chicos (escuelaComoItems; de sólo lectura, sin copiar). */
const deLaEscuela = () => { arrancarEscuela(); return escuelaComoItems(resumenEscuela(), { ninosTimon: E.familia.ninos, patron: E.familia.patron, turnos: E.turnos, uid: E.yo.uid, hoy: E.hoy, escuela: ESCUELA, anotado: anotadoEscuela() }); };
ganchos.alCambiarEscuela = () => publicarHoy();
ganchos.publicarHoy = () => publicarHoy();
export const todos = () => [...misItems(), ...lasTareas(), ...deLaEscuela(), ...deCasaVerde()];
const visibles = () => todos().filter(delProyecto);
const FOCO = 5;            // lo primero de la lista es el foco del día; el resto espera
let verTodo = false;

const campoDetalle = (it, titulo = "Detalle") => `<label>${titulo} <textarea data-a="detalle" rows="3" maxlength="2000" placeholder="Lo que haga falta saber">${esc(detalleDe(it))}</textarea></label>`;
const engancharDetalle = (d, it) => { d.querySelector('[data-a="detalle"]').onchange = (ev) => guardarDetalle(it, ev.target.value).catch(fallo); };
/* hoy-8: el detalle de algo de la escuela: de dónde viene y adónde se va a hacerlo. */
function fichaEscuela(it) {
  const d = document.createElement("div"); d.className = "ficha ficha-item";
  d.innerHTML = `<p class="gris">Viene de la escuela de los chicos: te toca porque ese día los tenés vos según el calendario de Chicos${it.espacio === "familia" ? " (ese día no hay nadie anotado, por eso lo ven los dos)" : ""}. Se da por hecho solo cuando el chico entrega la ficha o cuando un adulto revisa lo que entregó; el ○ la saca de la lista si ya lo hiciste.</p>
    ${campoDetalle(it, "Notas")}
    <div class="botones">${it.enlace ? `<a class="mini" href="${esc(it.enlace)}" target="_blank" rel="noopener">${it.id.startsWith("esr:") ? "Ir a Revisión" : "Abrir la guía"}</a>` : ""}<button type="button" class="mini" data-a="chicos">Ver en Chicos</button></div>`;
  engancharDetalle(d, it);
  d.querySelector('[data-a="chicos"]').onclick = () => ganchos.irAChicos && ganchos.irAChicos();
  return d;
}

/* hoy-13: lo de Casa Verde en la vista de siempre: lo mismo que se contesta allá. */
function fichaCasaVerde(it) {
  const d = document.createElement("div"); d.className = "ficha ficha-item";
  d.innerHTML = `<p class="gris">Viene de Casa Verde.${it.control ? " Es la limpieza de una entrada: antes de darla por hecha se cuenta el inventario allá." : ""}</p>${it.detalle ? `<p>${esc(it.detalle)}</p>` : ""}
    <div class="botones">${it.pedido || !puedeEncargarseCV() ? "" : `<button type="button" class="mini" data-encargo>${meEncargoCV(it.cvId) ? "Ya no me encargo" : "Me encargo yo"}</button>`}${it.pedido ? "" : `<button type="button" class="mini" data-r="no-hace-falta">No hace falta</button>${it.dia && it.dia <= E.hoy && puedeEsperarCV(it) ? `<button type="button" class="mini" data-r="manana">Queda para mañana</button>` : ""}`}
      <a class="mini" href="${esc(CASA_VERDE + (it.pedido ? "recorridos.html?ver=pedidos" : "actividades.html?a=" + encodeURIComponent(it.cvId)))}" target="_blank" rel="noopener">Abrir en Casa Verde</a></div>`;
  const enc = d.querySelector("[data-encargo]"); if (enc) enc.onclick = () => encargarmeCV(it.cvId, !meEncargoCV(it.cvId)).catch(fallo);
  for (const b of d.querySelectorAll("[data-r]")) b.onclick = () => responderCV(it, b.dataset.r).then(() => aviso("Guardado.")).catch(fallo);
  return d;
}
/* hoy-10: el tilde de un renglón, para «Hoy» de siempre y para el Timón simple. Devuelve lo que hay que decir ("" = nada). */
export async function tildar(it) {
  // hoy-12: el punto marca que VOS ya lo hiciste (acompañar o mirar la entrega) y sale de la lista de los dos; la guía se abre desde el detalle.
  if (it.origen === "escuela") { await anotarEscuela(it.id, { hecho: !it.hecho, por: E.yo.uid, dia: E.hoy }); return ""; }
  // hoy-13: lo de Casa Verde va a su cola y de ahí a su motor (casaverde.js).
  if (it.origen === "casaverde") { await (it.hecho ? deshacerCV(it) : responderCV(it, "hecha")); return ""; }
  // hoy-6: la tarea que se repite no se cierra: vuelve sola en su próxima vez.
  if (it.origen === "tareas" && it.repite && !it.hecho) {
    await F.updateDoc(F.doc(db, "tareas", it.tareaId), { ...cuerpoHecha(it, E.yo.uid, E.hoy), actualizadoEn: F.serverTimestamp() });
    return avisoHecha(it, E.hoy);
  }
  const x = { hecho: !it.hecho, hechoPor: it.hecho ? null : E.yo.uid, actualizadoEn: F.serverTimestamp() };
  await F.updateDoc(F.doc(db, it.origen === "tareas" ? "tareas" : "items", it.origen === "tareas" ? it.tareaId : it.id), x);
  return "";
}
/** Deshacer el tilde que se acaba de dar. */
export const reabrir = (it) => tildar({ ...it, hecho: true });

function filaItem(it) {
  const f = document.createElement("div");
  f.className = "fila-tarea" + (it.hecho ? " hecha" : "") + (it.turno === 2 && abierto !== it.id ? " ajena" : "");
  const esta = abierto === it.id;
  const cuando = cuandoItem(it, E.hoy);
  const vencido = urgenciaItem(it, E.hoy) === "vencido";
  const proy = nombreProyecto(it.proyecto);
  const origen = it.origen === "casaverde" ? puntoP("#3e7d5a") + esc(["Casa Verde", it.rama].filter(Boolean).join(" › ") + (it.quien ? " · " + it.quien : "")) : proy ? puntoP(colorProy(it.proyecto)) + esc(proy)
    : it.espacio === "familia" && !it.rama ? puntoP(COLOR_FAMILIA) + "Familia"
    : it.rama ? esc(it.rama) : "";
  const sub = [origen, cuando && `<span class="${vencido ? "mal" : ""}">${esc(cuando)}</span>`, it.repite && "🔁 " + esc(textoRepite(it.repite))].filter(Boolean).join(" · ");
  f.innerHTML = `<div class="fila">
      <button class="tilde" aria-label="${it.hecho ? "Volver a pendiente" : "Marcar hecha"}">${it.hecho ? "✓" : "○"}</button>
      <button class="txt abrir" aria-expanded="${esta}">${esc(it.titulo)}${it.importancia === 2 && !it.hecho ? ` <b class="alta" title="Importante">!</b>` : ""}
        ${sub ? `<small class="gris sub">${sub}</small>` : ""}</button></div>`;
  f.querySelector(".tilde").onclick = () => tildar(it).then((m) => m && aviso(m)).catch(fallo);
  f.querySelector(".abrir").onclick = () => { abierto = esta ? null : it.id; repintar(); };
  if (esta) f.append(it.origen === "tareas" ? fichaTarea(it) : it.origen === "escuela" ? fichaEscuela(it) : it.origen === "casaverde" ? fichaCasaVerde(it) : fichaItem(it));
  return f;
}

/* hoy-4: la ficha de una tarea de siempre. Acá sólo se ORDENA (meta de la semana y «Para cuándo»,
   con la misma forma que Tareas); todo lo demás se edita en Tareas. */
function fichaTarea(it) {
  const t = (E.tareas || []).find((x) => x.id === it.tareaId) || {};
  const lunes = lunesDe(E.hoy);
  const d = document.createElement("div");
  d.className = "ficha";
  d.innerHTML = `<p class="gris">${it.rama ? "De «" + esc(it.rama) + "» · " : ""}viene de Tareas: ahí se edita todo; acá se ordena.</p>
    ${t.alcance !== "personal" ? `<div class="botones"><button type="button" class="mini${t.meta ? " on" : ""}" data-a="meta">${t.meta ? "★" : "☆"} Meta de la semana</button></div>` : ""}
    <label>Para cuándo <input type="date" data-a="limite" value="${esc(t.limite || "")}"> <small class="gris">sin fecha, flota en hoy</small></label>
    ${it.repite ? `<p class="gris">🔁 Se repite ${esc(textoRepite(it.repite))}: al tildarla vuelve sola. Se cambia en Tareas.</p>` : ""}
    ${campoDetalle(it)}
    <div class="botones"><button type="button" class="mini" data-a="abrir">Abrir en Tareas</button></div>`;
  engancharDetalle(d, it);
  const up = (x) => F.updateDoc(F.doc(db, "tareas", it.tareaId), { ...x, actualizadoEn: F.serverTimestamp() }).catch(fallo);
  const m = d.querySelector('[data-a="meta"]');
  if (m) m.onclick = () => up({ meta: t.meta ? null : lunes });
  d.querySelector('[data-a="limite"]').onchange = (ev) => up({ limite: ev.target.value || null });
  d.querySelector('[data-a="abrir"]').onclick = () => { if (ganchos.irATarea) ganchos.irATarea("f:" + it.tareaId); };
  return d;
}

function fichaItem(it) {
  const d = document.createElement("div");
  d.className = "ficha";
  d.innerHTML = `
    <p class="gris">${esc(nombreEspacio(it.espacio, E.yo.uid))}${it.creadoPor ? " · la anotó " + esc(it.creadoPor === E.yo.uid ? "vos" : nombreDe(it.creadoPor)) : ""}${it.hecho && it.hechoPor ? " · la hizo " + esc(it.hechoPor === E.yo.uid ? "vos" : nombreDe(it.hechoPor)) : ""}</p>
    <div class="botones" data-imp>
      <span class="gris">Importancia</span>
      ${IMPORTANCIAS.map(([v, n]) => `<button type="button" class="mini${(it.importancia == null ? 1 : it.importancia) === v ? " on" : ""}" data-v="${v}">${n}</button>`).join("")}
    </div>
    <label>Título <input data-a="titulo" maxlength="120" value="${esc(it.titulo || "")}"></label>
    <label>Proyecto <select data-a="proyecto">
      <option value="">Sin proyecto</option>
      ${cuentas().map((c) => `<option value="${esc(c.id)}"${it.proyecto === c.id ? " selected" : ""}>${esc(c.ruta)}</option>`).join("")}
      ${it.proyecto && !nombreProyecto(it.proyecto) ? `<option value="${esc(it.proyecto)}" selected>(cuenta que ya no está)</option>` : ""}
    </select></label>
    <label>El día <input type="date" data-a="dia" value="${esc(it.dia || "")}"> <small class="gris">sin día, flota en hoy</small></label>
    <label>Hora <input type="time" data-a="hora" value="${esc(it.hora || "")}"></label>
    ${campoDetalle(it)}
    <div class="botones">${it.hecho ? `<button class="mini" data-a="reabrir">Volver a pendiente</button>` : ""}
      <button class="mini" data-a="borrar">Borrar</button></div>`;
  const up = (x) => F.updateDoc(F.doc(db, "items", it.id), { ...x, actualizadoEn: F.serverTimestamp() }).catch(fallo);
  for (const b of d.querySelectorAll("[data-imp] [data-v]")) b.onclick = () => up({ importancia: Number(b.dataset.v) });
  d.querySelector('[data-a="titulo"]').onchange = (ev) => {
    const titulo = ev.target.value.trim().slice(0, 120);
    if (!titulo) { ev.target.value = it.titulo; return aviso("El título no puede quedar vacío.", true); }
    up({ titulo });
  };
  d.querySelector('[data-a="proyecto"]').onchange = (ev) => up({ proyecto: ev.target.value || null });
  d.querySelector('[data-a="dia"]').onchange = (ev) => up({ dia: ev.target.value || null });
  d.querySelector('[data-a="hora"]').onchange = (ev) => up({ hora: ev.target.value || null });
  engancharDetalle(d, it);
  const re = d.querySelector('[data-a="reabrir"]');
  if (re) re.onclick = () => up({ hecho: false, hechoPor: null });
  d.querySelector('[data-a="borrar"]').onclick = () => {
    if (!confirm(`¿Borrar «${it.titulo}»?`)) return;
    abierto = null;
    F.deleteDoc(F.doc(db, "items", it.id)).catch(fallo);
  };
  return d;
}

/* hoy-2 (17-nov-2026, etapa 5): el widget «Hoy» de Android abre Timón con
   ?solapa=inicio&abrir=it:<id> — la `clave` del renglón de `hoy/{uid}` —, y
   el ítem aparece con su ficha abierta. Una clave que no es de un ítem, o de
   uno que ya no está, abre «Hoy» y nada más. */
export function irAItem(clave) {
  const m = /^it:(.{1,80})$/.exec(String(clave || ""));
  abierto = m ? m[1] : null;
  filtroProy = "";
}

/** Lo que espera una respuesta tuya, de a un renglón por lugar (hoy-9). Cada uno lleva a donde se decide. */
function paraDecidir() {
  const out = [], plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const pts = propuestasPuntos().length, fic = fichasPorRevisar().length, cl = propuestasDeClaude().length;
  if (pts) out.push({ n: pts, ir: "irAAgenda", icono: "⭐", texto: plural(pts, "propuesta de los chicos", "propuestas de los chicos") });
  if (fic) out.push({ n: fic, ir: "irAChicos", icono: "📘", texto: plural(fic, "ficha de la escuela para revisar", "fichas de la escuela para revisar") });
  if (cl) out.push({ n: cl, ir: "irAPizarra", icono: "✨", texto: plural(cl, "cosa que Claude propone", "cosas que Claude propone") });
  return out;
}

export function pintarInicio() {
  const v = $("v-inicio"); v.replaceChildren();

  const cab = document.createElement("div"); cab.className = "hoy-cab";
  const fecha = new Date(E.hoy + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "numeric" });
  cab.innerHTML = `<h2>Hoy</h2><span class="gris">${esc(fecha)}</span>`;
  v.append(cab);

  // El proyecto: un solo filtro, discreto; sólo los que tienen algo pendiente (y el elegido).
  const cs = cuentas().filter((c) => c.nivel === 0);
  if (filtroProy && filtroProy !== "-" && !cuentas().some((c) => c.id === filtroProy)) filtroProy = "";
  const pendientes = todos().filter((i) => !i.hecho);
  const cuantas = (k) => k === "" ? pendientes.length : k === "-" ? pendientes.filter((i) => !i.proyecto).length
    : pendientes.filter((i) => idsDeCuenta(cuentas(), k).has(i.proyecto)).length;
  const opciones = [["", "Todos"], ...cs.map((c) => [c.id, c.nombre]), ["-", "Sin proyecto"]]
    .filter(([k]) => k === "" || k === filtroProy || cuantas(k) > 0);
  if (cs.length && opciones.length > 1) {
    const np = document.createElement("nav");
    np.className = "chips"; np.setAttribute("aria-label", "Proyecto");
    // hoy-5: cada chip lleva el color suave de su proyecto (el fondo al 10 %, un punto); el elegido, neutro y marcado.
    np.innerHTML = opciones.map(([k, t]) => { const c = k && k !== "-" ? colorProy(k) : "";
      return `<button data-proy="${esc(k)}" aria-selected="${filtroProy === k}"${c ? ` class="con-p" style="--p:${c}"` : ""}>${puntoP(c)}${esc(t)}${k !== "" ? ` <small>${cuantas(k)}</small>` : ""}</button>`; }).join("");
    for (const b of np.querySelectorAll("[data-proy]")) b.onclick = () => {
      filtroProy = b.dataset.proy; abierto = null; verTodo = false;
      try { localStorage.setItem("tiempos:proyecto", filtroProy); } catch { /* sin memoria: igual anda */ }
      repintar();
    };
    v.append(np);
  }

  // hoy-9 (12-dic-2026, reforma de Timón): «Para decidir» arriba de todo —lo que espera una respuesta tuya—,
  // con un toque a donde se decide. Sólo aparece si hay algo; nada se copia, se cuenta lo que ya está en cada lugar.
  const dec = paraDecidir();
  if (dec.length) {
    const c = document.createElement("div"); c.className = "tarjeta chica para-decidir";
    c.innerHTML = `<h3>Para decidir <span class="pend">${dec.reduce((t, x) => t + x.n, 0)}</span></h3>` + dec.map((x) => `<button class="fila-decidir" data-ir="${x.ir}"><span>${x.icono} ${esc(x.texto)}</span><span class="gris">›</span></button>`).join("");
    for (const b of c.querySelectorAll("[data-ir]")) b.onclick = () => { const g = ganchos[b.dataset.ir]; if (g) g(); };
    v.append(c);
  }

  // La lista, en el orden de nucleo.js: el foco primero; el resto, plegado.
  const lista = ordenarItems(visibles(), E.hoy);
  const abiertas = lista.filter((i) => !i.hecho), hechas = lista.filter((i) => i.hecho);
  const foco = abiertas.slice(0, FOCO), resto = [...abiertas.slice(FOCO), ...hechas];
  const seccion = (t) => { const h = document.createElement("h3"); h.className = "sec-hoy"; h.textContent = t; return h; };
  if (!lista.length) {
    const p = document.createElement("p"); p.className = "gris";
    p.textContent = "Nada pendiente por acá. Agregá abajo.";
    v.append(p);
  }
  // hoy-5: cada sección en su tarjeta (un tono de superficie, sin bordes).
  const caja = (filas) => { const c = document.createElement("div"); c.className = "caja-hoy"; for (const it of filas) c.append(filaItem(it)); return c; };
  if (foco.length) { v.append(seccion("Foco de hoy")); v.append(caja(foco)); }
  if (resto.length) {
    const ver = document.createElement("button"); ver.type = "button"; ver.className = "link ver-resto";
    ver.textContent = verTodo ? "Ocultar el resto" : `Ver lo que sigue (${resto.length})`;
    ver.onclick = () => { verTodo = !verTodo; repintar(); };
    if (verTodo) { v.append(seccion("Después")); v.append(caja(resto)); }
    v.append(ver);
  }

  // hoy-7 (6-dic-2026): los deseos vivían sólo en Más → Pizarra y no se veían.
  // Un renglón discreto: cuántos hay y, si Claude buscó lugares para conocer,
  // el acceso directo a esa exploración (si hay más de una, a Pizarra).
  v.append(accesoDeseos());

  // Hacer: agregar. Mirando un proyecto nace en él; Mío o Familia lo elige la persona (hoy-5).
  const quien = document.createElement("div");
  quien.className = "segmentado chico"; quien.setAttribute("role", "group"); quien.setAttribute("aria-label", "De quién es lo que agregás");
  quien.innerHTML = [["mio", "Mío"], ["fam", "Familia"]].map(([k, t]) => `<button type="button" data-nuevo="${k}" aria-pressed="${nuevoEsp === k}" aria-selected="${nuevoEsp === k}">${t}</button>`).join("");
  for (const b of quien.querySelectorAll("[data-nuevo]")) b.onclick = () => {
    nuevoEsp = b.dataset.nuevo;
    try { localStorage.setItem("tiempos:nuevo", nuevoEsp); } catch { /* sin memoria: igual anda */ }
    for (const x of quien.querySelectorAll("[data-nuevo]")) { const si = x === b; x.setAttribute("aria-pressed", String(si)); x.setAttribute("aria-selected", String(si)); }
  };
  v.append(quien);
  const form = document.createElement("form");
  form.className = "fila-agregar";
  form.innerHTML = `<input id="inicio-texto" maxlength="120" placeholder="Agregar…" aria-label="Agregar un pendiente" autocomplete="off">
    <button class="boton" aria-label="Agregar">＋</button>`;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const titulo = form.querySelector("input").value.trim().slice(0, 120);
    if (!titulo) return;
    const conProyecto = filtroProy && filtroProy !== "-";
    const it = { tipo: "tarea", espacio: nuevoEsp === "fam" ? "familia" : espacioPersonal(E.yo.uid),
      titulo, importancia: 1, hecho: false, creadoPor: E.yo.uid };
    // hoy-3: lo que se agrega mirando un proyecto nace en ese proyecto.
    if (conProyecto) it.proyecto = filtroProy;
    const e = validarItem(it, E.yo.uid);
    if (e.length) return aviso("No se pudo: " + e[0], true);
    try {
      await F.setDoc(F.doc(db, "items", idNuevo("it")), { ...it, creadoEn: F.serverTimestamp(), actualizadoEn: F.serverTimestamp() });
      form.querySelector("input").value = "";
    } catch (err) { fallo(err); }
  };
  v.append(form);
}

/* hoy-7: «⭐ Deseos (n)» lleva a la lista (Más → Pizarra); «🧭 …» a lo que
   Claude buscó y espera que alguien decida. */
function accesoDeseos() {
  const d = document.createElement("div"); d.className = "acceso-deseos";
  const n = (E.deseos || []).filter((x) => x.estado !== "descartado").length;
  const propuestos = (E.propuestas || []).filter((p) => p.clase === "deseo" && p.estado === "pendiente" && paraMi(p, E.yo.uid));
  const grupos = [...new Set(propuestos.map((p) => (p.datos && p.datos.grupo) || ""))];
  d.innerHTML = `<button type="button" class="link" data-ir-deseos>⭐ Deseos y actividades (${n}) ▸</button>
    ${propuestos.length ? `<button type="button" class="link" data-ir-explorar="${esc(grupos.length === 1 ? grupos[0] : "")}">🧭 Claude buscó ${propuestos.length === 1 ? "un lugar" : propuestos.length + " lugares"} para conocer ▸</button>` : ""}`;
  d.querySelector("[data-ir-deseos]").onclick = () => ganchos.irADeseos && ganchos.irADeseos();
  const x = d.querySelector("[data-ir-explorar]");
  if (x) x.onclick = () => x.dataset.irExplorar ? abrirExploracion(x.dataset.irExplorar) : ganchos.irADeseos && ganchos.irADeseos();
  return d;
}

/* ── Publicar `hoy/{uid}` (la materialización) ───────────────────────────────
   Con un respiro y sólo si cambió: tres tildes seguidos escriben una vez, y
   abrir la app con todo igual no escribe nada. hoy-15 (29-dic-2026: la base se
   quedó sin cupo de lecturas): eso último no era cierto, porque se comparaba con
   lo escrito en ESTA visita, vacío al abrir. Cada apertura escribía una o dos
   veces, y cada escritura despierta a TODOS los teléfonos, que bajan tareas y
   agenda. Ahora se compara con lo GUARDADO (una lectura) antes de escribir, y
   si lo guardado tiene cosas de Casa Verde se la espera hasta 10 s al abrir. El error se calla a propósito
   (el dato de verdad ya quedó en `items`; el documento se rearma al próximo
   cambio o apertura), salvo la primera vez, que avisa. */
let timerHoy = null, ultimoHoy = "", aviseErrorHoy = false, desdeHoy = 0;
export function publicarHoy() {
  if (!E.yo || !E.miembro) return;
  desdeHoy = desdeHoy || Date.now();
  clearTimeout(timerHoy);
  timerHoy = setTimeout(async () => {
    if (!E.yo) return;   // hoy-11: salió de la cuenta en el medio
    // hoy-5: el widget muestra lo mismo que la pantalla: los ítems Y las tareas de siempre (su tilde va a tareas/).
    const doc = materializarHoy([...todos(), ...proximosCV()], E.yo.uid, E.hoy, { cuentas: cuentas(), nombre: E.casa ? undefined : (u) => nombreDe(u).trim().split(/\s+/)[0] });
    const firma = firmaDeHoy(doc);
    if (firma === ultimoHoy) return;
    const uid = E.yo.uid, d = await F.getDoc(F.doc(db, "hoy", uid)).catch(() => null);
    if (!E.yo || E.yo.uid !== uid) return;
    const guardado = d && d.exists() ? firmaDeHoy(d.data()) : "";
    if (firma === guardado) { ultimoHoy = firma; return; }
    if (!hayDia() && guardado.includes('"cv:') && Date.now() - desdeHoy < 10000) return publicarHoy();
    try {
      await F.setDoc(F.doc(db, "hoy", E.yo.uid), { ...doc, actualizadoEn: F.serverTimestamp() });
      ultimoHoy = firma;
    } catch (e) {
      if (!aviseErrorHoy) { aviseErrorHoy = true; aviso("No se pudo armar el documento del widget (hoy/): " + (e.code || e.message) + ". Hay que publicar firestore.rules v25.", true); }
    }
  }, 2000);
}
