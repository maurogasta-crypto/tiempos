// ─────────────────────────────────────────────────────────────────────────────
// simple-pantallas.js — Las pantallas del Timón simple. Sello: simple-pantallas-15 (31-dic-2026: Desarrollos muestra lo último de cada chat y lo abre) · simple-pantallas-14 (30-dic-2026: lo que ya tomó otra persona, al final y más suave; se puede anotar a otro) · simple-pantallas-13 (29-dic-2026: «Este teléfono» lleva a dar permiso en cada app) · simple-pantallas-12 (27-dic-2026: «Este teléfono» lleva a la guía del iPad) · simple-pantallas-11 (27-dic-2026: cada tarea de Casa Verde dice qué hay que hacer, y «Todas las tareas» también va por lugar) · simple-pantallas-10 (27-dic-2026: lo de Casa Verde se marca por lugar) · simple-pantallas-9 (26-dic-2026: cada uno elige de qué se encarga) · simple-pantallas-8 (26-dic-2026: la casa aparte, el MEI y las pantallas de Casa Verde) · simple-pantallas-7 (26-dic-2026: Desarrollos, y lo de Casa Verde se anota, se mueve y se ve en la semana).
// Cada pantalla es una función que devuelve lo que se ve: { titulo, sub, cuerpo } (dibujada acá), { montar(v) } (la dibuja otro
// módulo adentro) o { clasica: "plata", pintar() } (la pantalla de siempre, con la cabecera y los colores nuevos). Nada se copió:
// las cuentas son de nucleo.js y simple-nucleo.js, y cada escritura es la del módulo dueño (hoy, agenda, plata, compras, familia…).
// Los botones no se enganchan uno por uno: `data-sir` va a una pantalla y `data-sdo` hace algo (HACER), y los atiende simple.js.
// ─────────────────────────────────────────────────────────────────────────────
import { db, F, CV, CASA_VERDE, ESCUELA_PADRES } from "./firebase-init.js";
import { esc, DIAS, MESES, TIPOS, CATEGORIAS, lunesDe, sumarDias, semanaISO, arbol, tipoHeredado, conReloj, leerRepite, textoRepite, pedir, responderPedido, pedidosPara, alternarEncargado,
  ordenarItems, chicosDelDia, eventosDelDia, movimientosDelDia, cotidianasDe, automaticosPendientes, bloquesPorConfirmar, estadoBloque, actividadDePropuesta, diasConChicos, posiblesDelDia, textoFrecuencia,
  cuentasDe, idsDeCuenta, fijosDeMeses, serieMensual, pendientesComoMovs, tareasComoItems, nombreDeAviso, estadoWhatsapp, esISO, textoEncargados, turnoDeTarea } from "./nucleo.js";
import { E, $, aviso, repintar, nombreDe, otro, personas, ninoPorId, fallo } from "./estado.js";
import { todos, irAItem, tildar, reabrir, detalleDe, guardarDetalle } from "./hoy.js";
import { semanaDeAgenda, datosDePieza, montarPieza, piezaAbierta, abrirPieza, acuerdosDelDia, avisosDe, avisarmeDe, guardarEnAgenda, agendaUnida, diaDePieza, pintarAgenda, montarActividad, actividadAbierta, abrirActividad } from "./agenda.js";
import { pintarHoy, pintarChicos, hechosDelDia, tildarRutina, anotarRutina, agregarRutina, verParteChicos } from "./familia.js";
import { pintarPlata, verPlata, abrirMovimiento, propuestasDePlata, aprobarGasto, aprobarOtra, descartarPropuesta, pagarAutomatico, saltarAutomatico } from "./plata.js";
import { pintarBalance, abrirFichaBalance, salidasDelMes, fmtDias } from "./balance.js";
import { pintarConexiones, faltan } from "./conexiones.js";
import { pintarCompras, abrirSuper, enSuperAhora, misListas, agregarCompra, tildarCompra, anotarCompra, sacarCompra, quitarCompradas, quitarCompradasCV, comprasDeCasaVerde } from "./compras.js";
import { abrirConsulta, abrirHoja } from "./sugerir.js";
import { pintarPizarra } from "./pizarra.js";
import { mias, tarjetasPropone, decidir as decidirPropuesta, aceptarAgenda, responder, alertasYDeseos } from "./propone.js";
import { abrirExploracion, aceptarDeseo, descartarDeseo } from "./explorar.js";
import { pintarDeseos, htmlPosibles, enganchar as engancharDeseos } from "./deseos.js";
import { pintarAgente, pintarLugares } from "./lugares.js";
import { abrirProyecto } from "./proyecto.js";
import { esCarpetaCV, deCasaVerde, antesCV, porLugarCV, proximosCV, sueltasCV, itemCV, contestadasCV, responderCV, deshacerCV, puedeEsperarCV, datosCV, textoCV, datosCompraCV, notaCompraCV, datosReservaCV, puedeAnotarCV, anotarCV, anotarCompraCV, puedeCrearCV, pasarACV, gruposCV, puedeMoverCV, moverCV, seRepiteCV, delDiaCV, puedeEncargarseCV, meEncargoCV, encargarmeCV, seEncargaCV, encargarCV } from "./casaverde.js";
import { htmlPuntos, engancharPuntos, resumenPuntos, propuestasPuntos, decidirPuntos } from "./puntos.js";
import { htmlEscuela, engancharEscuela, fichasPorRevisar, fichaParaVer } from "./escuela.js";
import { verDesarrollos, desarrollo, esperanRespuesta, contestar, agregarComentario, borrador, estaMandando, maxFotos, empezarObservacion, sumarFotos, sacarFoto, mandarObservacion } from "./desarrollos.js";
import { diaEnPalabras, tituloDeSemana, loProximo, tramosDe, textoTramo, plata, NOMBRE_MONEDA, temaCorto, mesDePlata, monedasDe, monedaHabitual, promedioPorMes, tareasPorTema, subDeTarea, filtrarTodo, TEMAS, cuantas, conEnlaces, sinTildes, EN_CASA, todoPara, porChat, comienzo } from "./simple-nucleo.js";

/** Lo que pone simple.js: ir, volver, app (los relojes y la tarea hecha, de app.js), anotar. */
export const S = { ir() {}, volver() {}, app: {}, aqui: () => ({ p: "hoy", x: {} }) };

/* ── Piezas chicas ── */
export const IC = { hoy: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z", semana: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", plata: "M3 7h18v11H3zM12 15.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6.5 10.5v4M17.5 10.5v4",
  todo: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", mas: "M12 5v14M5 12h14", campana: "M6 10a6 6 0 0 1 12 0v4l2 3H4l2-3zM10 20h4", volver: "M15 5l-7 7 7 7", derecha: "M9 5l7 7-7 7", tilde: "M5 12.5l4.5 4.5L19 7.5", cerrar: "M6 6l12 12M18 6L6 18",
  chicos: "M8.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M4 20v-4a4.5 4.5 0 0 1 9 0v4M17 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4M16 15a4 4 0 0 1 4 4v1", compras: "M4 9h16l-1.5 11h-13zM8 9l4-6 4 6", casa: "M3 20h18M5 20V10l7-6 7 6v10M10 20v-6h4v6", ideas: "M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0v1H8z" };
export const ico = (n, c = "") => `<svg class="s-i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const attr = (n, x) => (x === undefined || x === null ? "" : ` ${n}="${esc(typeof x === "string" ? x : JSON.stringify(x))}"`);
const irA = (p, x) => ` data-sir="${p}"${attr("data-sx", x)}`;
const hace = (d, x) => ` data-sdo="${d}"${attr("data-sx", x)}`;
const caja = (h2, dentro) => (dentro ? `<section class="s-caja">${h2 ? `<h2>${esc(h2)}</h2>` : ""}${dentro}</section>` : "");
const nota = (t) => `<p class="s-nota">${esc(t)}</p>`;
const boton = (t, accion, clase = "") => `<button class="s-b ${clase}"${accion}>${esc(t)}</button>`;
const chip = (t, on, accion) => `<button class="s-chip" aria-pressed="${!!on}"${accion}>${esc(t)}</button>`;
/** Un renglón: hora o tilde a la izquierda, el texto (que abre algo) y algo a la derecha. */
function fila({ t, sub = "", mal = false, accion = "", href = "", izq = "", der = "", hecha = false }) {
  const adentro = `<span>${esc(t)}</span>${sub ? `<small${mal ? ' class="mal"' : ""}>${esc(sub)}</small>` : ""}`;
  const cuerpo = href ? `<a class="t" href="${esc(href)}" target="_blank" rel="noopener">${adentro}</a>` : accion ? `<button class="t"${accion}>${adentro}</button>` : `<div class="t">${adentro}</div>`;
  return `<div class="s-fila${hecha ? " hecha" : ""}">${izq}${cuerpo}${der || (accion || href ? ico("derecha", "va") : "")}</div>`;
}
const tildeHTML = (accion, hecho, que) => `<button class="s-tilde" aria-pressed="${!!hecho}" aria-label="${hecho ? "Volver a pendiente" : "Hecho"}: ${esc(que)}"${accion}><i>${ico("tilde")}</i></button>`;
/** Un enlace a una pantalla que esta persona no tiene (una casa aparte, el MEI sin permiso) no se dibuja. */
export const tiene = (p) => (!E.casa || EN_CASA.includes(p)) && (p !== "mei" || !!(CV && CV.Mei && E.cv && CV.Mei.puede(E.cvPerfil || {})));
const link = (t, accion) => { const p = (/data-sir="([a-z]+)"/.exec(accion) || [])[1]; return p && !tiene(p) ? "" : `<button class="s-mas-link"${accion}><span>${esc(t)}</span>${ico("derecha")}</button>`; };
const afuera = (t, href) => `<a class="s-mas-link" href="${esc(href)}" target="_blank" rel="noopener"><span>${esc(t)}</span>${ico("derecha")}</a>`;
const yo = () => E.yo.uid;
const primerNombre = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const corto = (uid) => primerNombre(nombreDe(uid));
const ahora = () => new Date().toTimeString().slice(0, 5);
const mesLargo = (m) => { const t = MESES[Number(m.slice(5)) - 1]; return t.charAt(0).toUpperCase() + t.slice(1) + (m.slice(0, 4) === E.hoy.slice(0, 4) ? "" : " " + m.slice(0, 4)); };
const moverMes = (m, n) => { const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const gastos = () => [...(E.movs || []), ...pendientesComoMovs(E.extractos)];
const tareaDe = (id) => (E.tareas || []).find((t) => t.id === id);
const cambiarTarea = (id, x) => F.updateDoc(F.doc(db, "tareas", id), { ...x, actualizadoEn: F.serverTimestamp() });
const dias14 = () => Array.from({ length: 14 }, (_, i) => sumarDias(E.hoy, i));
const conQuien = (d) => chicosDelDia(d, E.familia.patron, E.turnos);
const ideas = () => (E.deseos || []).filter((d) => d.estado !== "descartado");

/* ── Lo que espera un sí o un no, de todas partes, en una sola forma ── */
export function decisiones() {
  const u = yo(), out = [], poner = (x) => out.push(x);
  for (const t of pedidosPara(E.tareas, u)) poner({ id: "ped:" + t.id, k: `Te lo pide ${corto(t.pedido.de)}`, q: t.titulo, d: t.pedido.texto || "",
    si: ["Me ocupo", () => cambiarTarea(t.id, responderPedido(t, u, true))], no: ["No puedo", () => cambiarTarea(t.id, responderPedido(t, u, false))] });
  for (const b of bloquesPorConfirmar(E.bloques, u, personas().map((p) => p.id), Date.now())) { const conf = (v) => F.updateDoc(F.doc(db, "bloques", b.id), { ["confirmaciones." + u]: v, actualizadoEn: F.serverTimestamp() });
    poner({ id: "blo:" + b.id, k: "¿Se cumplió lo que acordaron?", q: b.titulo || ({ productivo: `${corto(b.uid)} trabaja`, chicos: `${corto(b.uid)} con los chicos`, libre: `Tiempo de ${corto(b.uid)}` })[b.clase] || "Un acuerdo",
      d: `${corto(b.uid)}, desde ${diaEnPalabras(String(b.desde).slice(0, 10), E.hoy).toLowerCase().replace(/^(?!hoy|ayer|mañana)/, "el ")}`, si: ["Sí, se cumplió", () => conf(true)], no: ["No", () => conf(false)] }); }
  for (const a of propuestasPuntos()) poner({ id: "pts:" + a.id, k: "Lo proponen los chicos", q: a.titulo, d: [a.para, a.dia && diaEnPalabras(a.dia, E.hoy), a.hora].filter(Boolean).join(", "),
    si: ["Sí", () => decidirPuntos(a.id, true, 0)], no: ["No", () => decidirPuntos(a.id, false, 0)], ver: ["Darle puntos", "puntos"] });
  for (const r of automaticosPendientes(E.recurrentes, E.movs, E.hoy)) poner({ id: "aut:" + r.id, k: "Pago de este mes", q: `¿Se pagó ${r.titulo || "esto"}?`, d: `${plata(r.monto, r.moneda)}, vence el ${Number(r.fecha.slice(8))}`,
    si: ["Sí, se pagó", () => pagarAutomatico(r)], no: ["Este mes no", () => saltarAutomatico(r.id)], ver: ["Fue otro monto", "movimientos"] });
  for (const p of propuestasDePlata()) { const d = p.datos || {};
    if (p.clase === "gasto") poner({ id: "pro:" + p.id, k: (CATEGORIAS[d.categoria] || {}).tipo === "entro" ? "Una entrada para anotar" : "Un gasto para anotar", q: `${plata(d.monto, d.moneda)} · ${d.comercio || d.detalle || temaCorto(d.categoria)}`,
      d: [CATEGORIAS[d.categoria] ? temaCorto(d.categoria) : "Falta el tema", d.fecha && diaEnPalabras(d.fecha, E.hoy), (p.dudas || []).length ? "Hay dudas: " + p.dudas.join(", ") : ""].filter(Boolean).join(" · "),
      si: ["Anotarlo", () => aprobarGasto(p.id).then((m) => { if (m) { S.ir("movimientos"); throw new Error("le falta algo (" + m + "): completalo acá"); } })], no: ["No", () => descartarPropuesta(p.id)], ver: ["Cambiar algo", "movimientos"] });
    else poner({ id: "pro:" + p.id, k: p.clase === "evento" ? "Una actividad de los chicos" : "Una tarea", q: d.titulo || "(sin nombre)", d: [d.fecha && diaEnPalabras(d.fecha, E.hoy), d.hora, d.detalle].filter(Boolean).join(" · "),
      si: ["Sí", () => aprobarOtra(p.id)], no: ["No", () => descartarPropuesta(p.id)] }); }
  const grupos = new Set();
  for (const p of mias()) { const d = p.datos || {};
    if (p.clase === "agenda") { const lista = actividadDePropuesta(d, u).ok && !(p.dudas || []).length;
      poner({ id: "cla:" + p.id, k: "Claude propone agendar", q: d.titulo || "Algo para tu agenda", d: [d.dia && diaEnPalabras(d.dia, E.hoy), d.hi, d.lugar, lista ? "" : "Falta completar algo"].filter(Boolean).join(" · "),
        si: lista ? ["Agendar", () => aceptarAgenda(p.id, {})] : ["Completar", () => S.ir("propuestas")], no: ["No", () => decidirPropuesta(p.id, "descartada")], ver: lista ? ["Cambiar algo", "propuestas"] : null }); }
    else if (p.clase === "consulta") poner({ id: "cla:" + p.id, k: "Claude pregunta", q: d.pregunta || "", d: d.sugerencia || "", responde: (t) => responder(p.id, t), no: ["Ahora no", () => decidirPropuesta(p.id, "descartada")] });
    else if (p.clase === "analisis") poner({ id: "cla:" + p.id, k: "Claude analizó", q: p.resumen || "Un análisis", d: p.texto || "", largo: true, si: ["Ya lo leí", () => decidirPropuesta(p.id, "aprobada")] });
    else if (p.clase === "deseo" && d.grupo) { if (!grupos.has(d.grupo)) { grupos.add(d.grupo); const g = mias().filter((x) => x.datos && x.datos.grupo === d.grupo);
      poner({ id: "gru:" + d.grupo, k: "Lugares para conocer", q: (g.find((x) => x.datos.grupoNombre) || p).datos.grupoNombre || d.titulo || "Un paseo", d: cuantas(g.length, "lugar", "lugares") + " para mirar", si: ["Verlos", () => abrirExploracion(d.grupo)] }); } }
    else if (p.clase === "deseo") poner({ id: "cla:" + p.id, k: "Una idea", q: d.titulo || "", d: d.detalle || "", si: ["Guardarla", () => aceptarDeseo(p.id)], no: ["No", () => descartarDeseo(p.id)] }); }
  const fic = fichasPorRevisar().length;
  if (fic) poner({ id: "esc", k: "La escuela", q: cuantas(fic, "ficha para revisar", "fichas para revisar"), d: "Se leen antes de dárselas a los chicos.", si: ["Revisar", () => S.ir("escuela")] });
  return out;
}
const decision = (x) => `<div class="s-dec"><div class="k">${esc(x.k)}</div><div class="q">${esc(x.q)}</div>${x.d ? `<p>${esc(x.largo ? x.d : String(x.d).slice(0, 180))}</p>` : ""}
  ${x.responde ? `<form class="s-agrega s-ed" data-sform="responder"${attr("data-sx", x.id)}><input class="s-campo" name="t" maxlength="600" aria-label="Tu respuesta" placeholder="Tu respuesta"><button class="s-b">Responder</button></form>` : ""}
  <div class="s-botones">${x.si ? boton(x.si[0], hace("si", x.id)) : ""}${x.no ? boton(x.no[0], hace("no", x.id), "s") : ""}</div>${x.ver ? link(x.ver[0], irA(x.ver[1])) : ""}</div>`;
export const cuantasSinLeer = () => (E.sAvisos || []).filter((a) => !a.leido).length + mensajesNuevos().length;
const visto = () => { try { return Number(localStorage.getItem("tiempos:mensajes-vistos")) || 0; } catch { return 0; } };
const msDe = (x) => (x && x.toMillis ? x.toMillis() : 0);
/* simple-pantallas-4 (Mauro, 23-dic-2026: «es muy complicado entender lo que sucede»): acá se ve sólo lo mío: lo que mandé, lo que es para mí y lo de todos.
   Lo que Claude le escribe a otro, o lo que otro se pasa entre sus teléfonos, no aparece. Misma cuenta que `claveDeMensaje` de Conversaciones.kt (pizarra). */
export const esMensajeMio = (m, y) => !m.para || m.de === y || String(m.para).startsWith(y + "|");
/** Todo lo que me escriben: la charla de la familia y, aparte, la de cada persona con su casa (app-65). */
const todosLosMensajes = () => [...(E.sMensajes || []), ...Object.values(E.sDeCasa || {}).flat()];
/** Con quién se habla por ese canal: quien tiene su casa habla con quienes dice su ficha (`con`); la familia, con cada persona que la tiene. */
export const contactosDeCasa = () => (E.casa ? Object.entries((E.miembro && E.miembro.con) || {}).map(([uid, nombre]) => ({ uid, nombre: String(nombre) })) : E.sConCasa || []).filter((c) => c.uid && c.nombre);
const charlaCon = (uid) => (E.casa ? E.sMensajes || [] : (E.sDeCasa || {})[uid] || []).filter((m) => (m.de === yo() ? String(m.para).startsWith(uid + "|") : m.de === uid && esMensajeMio(m, yo())));
const mandarA = (uid, texto) => F.addDoc(E.casa ? F.collection(db, "mensajes") : F.collection(db, "casas", uid, "mensajes"),
  { de: yo(), nombre: String(E.miembro.nombre || "Timón").slice(0, 40), dispositivo: "Timón", texto: String(texto).slice(0, 2000), para: uid + "|*", creadoEn: F.serverTimestamp() });
const mensajesNuevos = () => todosLosMensajes().filter((m) => m.de !== yo() && msDe(m.creadoEn) > visto() && esMensajeMio(m, yo()));

/* ── Lo que corre ── */
function reloj() {
  const s = E.enCursoCV || E.enCursoFam;
  return (s ? `<section class="s-reloj"><b>${esc(s.titulo)}</b><div id="reloj-tiempo" class="reloj">0:00:00</div><div class="s-botones">${boton("Parar", hace("parar"))}${(E.enCursoCV && !esCarpetaCV(s.actividadId)) || s.tareaId ? boton("Parar y terminé", hace("terminar"), "s") : ""}</div></section>` : "")
    + (E.cuidado ? `<section class="s-reloj"><b>Con los chicos</b><div id="reloj-chicos" class="reloj">0:00:00</div><div class="s-botones">${boton("Terminé", hace("finCuidado"))}</div></section>` : "");
}
/* ── De qué se encarga cada uno (simple-pantallas-9, Mauro, 26-dic-2026: «que cada uno pueda elegir de qué tareas quiere hacerse cargo y de esa forma se vaya
   ordenando la delegación de tareas pero cualquiera en cualquier momento puede realizarla o puede decir si alguien más la hizo») ──
   Se dice en el renglón y se elige con un toque. Es un aviso, no un permiso: el punto y las respuestas siguen abiertos a todos. */
const deLosDos = (t) => !!t && !E.casa && t.alcance !== "personal";
const quienTarea = (t) => (deLosDos(t) ? textoEncargados(t.encargados, yo(), corto) : "");
const botonEncargo = (x, mia) => boton(mia ? "Ya no me encargo" : "Me encargo yo", hace("encargarme", { x, si: !mia }), "s");
const porTurno = (l) => l.slice().sort((a, b) => (a.turno ?? 1) - (b.turno ?? 1));   // lo mío, lo libre y lo que ya tomó otra persona
const esDe = (i, f) => { if (f === "todo") return true; if (i.origen !== "casaverde" || i.pedido) return f === (i.espacio === "familia" ? "sin" : "mio");
  return f === "mio" ? i.turno === 0 : f === "sin" ? i.turno === 1 : !!otro() && i.quien.includes(corto(otro().id)); };
/** En la pantalla de Casa Verde lo libre se toma desde el mismo renglón. */
const filaParaElegir = (it) => filaItemSimple(it, true);
/** Debajo del nombre del lugar no se repite el lugar. El botón con palabras es «La hice», que es a lo que se viene; «Me encargo yo» está en la flecha. */
const filaEnLugar = (it) => filaItemSimple(it.dia > E.hoy ? it : { ...it, rama: "", explica: it.linea }, "marcar");
/** El mismo orden, dentro de una lista más larga. */
const listaPorLugar = (items) => porLugarCV(items).map((g) => (g.nombre ? `<h3 class="s-lugar">${esc(g.nombre)}</h3>` : "") + g.items.map((i) => filaEnLugar(i)).join("")).join("");
/* ── Un renglón de tarea, de «Hoy» o de la lista ── */
const filaItem = (it) => filaItemSimple(it);
function filaItemSimple(it, elegir) {
  const t = it.origen === "tareas" ? tareaDe(it.tareaId) : null, esc8 = it.origen === "escuela";
  const s = t ? subDeTarea(t, E.hoy, "") : { texto: it.dia ? diaEnPalabras(it.dia, E.hoy) : "", mal: it.dia && it.dia < E.hoy };
  const sub = [it.hora ? "A las " + it.hora : "", s.texto === "Hoy" || s.texto === "Sin fecha" ? "" : s.texto, t ? quienTarea(t) : it.quien, it.rama || ""].filter(Boolean).join(" · ");
  const x = esc8 ? "e:" + it.id : t ? "f:" + t.id : "it:" + it.id;
  return plegable({ x, ajena: (t && deLosDos(t) ? turnoDeTarea(t, yo()) : it.turno) === 2, t: String(it.titulo).replace(/^📘 /, ""), sub, linea: abierta === x ? "" : it.explica, mal: s.mal, hecha: false, izq: tildeHTML(hace("tildar", x), it.hecho, it.titulo), der: elegir === "marcar" ? (it.control || abierta === x ? "" : boton("La hice", hace("tildar", x), "s")) : elegir && it.cvId && it.turno === 1 && abierta !== x && puedeEncargarseCV() ? boton("Me encargo", hace("encargarme", { x, si: true }), "s") : "", dentro: () => pliegue(x, it) });
}
/* simple-pantallas-2 (Mauro, 23-dic-2026: «marcar en el punto realizado y en la flechita la ampliación, el despliegue debajo de todo lo que traiga esa actividad, y si no trae
   nada, el lugar disponible para escribir algo»): el punto marca hecha; el texto y la flecha abren el detalle AHÍ, debajo. Uno abierto por vez.
   simple-pantallas-5 (Mauro, 23-dic: «es una necesidad general… un protocolo para todas las actividades y tareas»): TODA lista de cosas usa este renglón
   (tareas, compras, agenda, rutinas, acuerdos, Casa Verde). `fila` queda para lo que no es una cosa: ir a otra pantalla o cambiar un ajuste.
   `x` es la clave del renglón y dice de dónde sale el texto que se escribe (`TEXTOS`); `dentro`, lo que se despliega. */
let abierta = "", editando = false;
const deClave = (x) => (/^it:cvp?:/.test(x) ? itemCV(x.slice(3)) : x.startsWith("f:") ? { origen: "tareas", id: x, tareaId: x.slice(2) } : todos().find((i) => (i.origen === "escuela" ? "e:" : "it:") + i.id === x));
function plegable({ x, t, sub = "", linea = "", mal = false, hecha = false, izq = "", der = "", ajena = false, dentro }) {
  const si = abierta === x, repite = si && TEXTOS[x.split(":")[0]] && sub === textoDe(x), a = ` aria-expanded="${si}"${hace("desplegar", x)}`;
  return `<div class="s-fila${si ? " abierta" : ""}${hecha ? " hecha" : ""}${ajena && !si ? " ajena" : ""}">${izq}<button class="t"${a}><span>${esc(t)}</span>${sub && !repite ? `<small${mal ? ' class="mal"' : ""}>${esc(sub)}</small>` : ""}${linea ? `<small class="s-linea">${esc(linea)}</small>` : ""}</button>${der}<button class="s-flecha"${a} aria-label="${si ? "Cerrar" : "Ver"} el detalle: ${esc(t)}">${ico("derecha")}</button></div>${si ? `<div class="s-pliegue${izq ? "" : " suelto"}">${dentro()}</div>` : ""}`;
}
const datos = (l) => (l || []).map((d) => dato(d.k, d.v)).join("");
const dato = (k, v) => (v ? `<p class="s-dato"><span>${esc(k)}</span> ${esc(v)}</p>` : "");
const lista = (h, xs, orden) => ((xs || []).length ? `<h3>${esc(h)}</h3><${orden ? "ol" : "ul"}>${xs.map((q) => `<li>${conEnlaces(q, esc)}</li>`).join("")}</${orden ? "ol" : "ul"}>` : "");
/** Dónde vive el texto que se escribe en un renglón, según su clave: [leerlo, guardarlo]. Cada uno se escribe con la función de su dueño. */
const partir = (x) => { const [a, ...b] = x.slice(x.indexOf(":") + 1).split("|"); return [a, b.join("|")]; };
const TEXTOS = {
  "c": [(x) => { const [l, i] = partir(x); return ((misListas().find((q) => q.id === l) || { items: [] }).items.find((q) => q.id === i) || {}).nota; }, (x, v) => anotarCompra(...partir(x), v)],
  "cvc": [(x) => notaCompraCV(...partir(x)), (x, v) => anotarCompraCV(...partir(x), v)],
  "ru": [(x) => (hechosDelDia()[partir(x)[0]] || {}).nota, (x, v) => anotarRutina(partir(x)[0], v)],
};
const deCV = (x) => /^it:cv:/.test(x);
function textoDe(x) { const q = TEXTOS[x.split(":")[0]]; if (q) return String(q[0](x) || ""); if (deCV(x)) return textoCV(x.slice(6)); const it = deClave(x); return it ? detalleDe(it) : ""; }
function guardarTexto(x, v) { const q = TEXTOS[x.split(":")[0]]; if (v.trim() === textoDe(x)) return null; if (q) return q[1](x, v); if (deCV(x)) return anotarCV(x.slice(6), v); const it = deClave(x); return it && guardarDetalle(it, v); }
/** Lo escrito (o el lugar para escribirlo). Se guarda al salir del cuadro, y con el botón. */
function escrito(x, que, largo = 2000) {
  const v = textoDe(x);
  if (v && !editando) return `<div class="s-texto">${conEnlaces(v, esc)}</div><div class="s-botones">${boton("Cambiar el texto", hace("editarDetalle", x), "s")}</div>`;
  return `<div class="s-ed"><label class="s-et">${esc(que)}<textarea class="s-campo" rows="3" maxlength="${largo}" data-scampo="anotado" data-sid="${esc(x)}" placeholder="Escribí lo que haga falta saber">${esc(v)}</textarea></label><div class="s-botones">${boton("Guardar", hace("guardarDetalle", x), "s")}</div></div>`;
}
/** Primero lo que se sabe; el lugar para escribir va arriba sólo si ya hay algo escrito. */
const conTexto = (x, que, sabe, largo) => (textoDe(x) ? escrito(x, que, largo) + sabe : sabe + escrito(x, que, largo));
/** Una tarea sin nada adentro puede pasar a Casa Verde: se crea allá y recién después se cierra acá (no se borra: guarda sus horas y a dónde fue). */
const sePasa = (t) => puedeCrearCV() && !t.hecho && !leerRepite(t.repite) && !(E.tareas || []).some((q) => q.parentId === t.id) && !cuentasDe(E.cuentasDoc).some((c) => c.tareaId === t.id);
function pliegue(x, it) {
  if (it.origen === "casaverde") return deCasaVerdeHTML(x, it);
  if (it.origen === "escuela") return deEscuela(it) + escrito(x, "Tus notas");
  if (it.origen === "tareas") {
    const t = tareaDe(it.tareaId); if (!t) return "";
    const { porId, hijos } = arbol(E.tareas), rep = leerRepite(t.repite), padre = porId[t.parentId], ped = t.pedido && t.pedido.estado === "pendiente" ? t.pedido : null, adentro = (hijos[t.id] || []).filter((q) => !q.hecho);
    if (eligeQuien === x) return `<h3>¿Quién la hizo?</h3><div class="s-chips">${personas().filter((p) => p.id !== yo()).map((p) => chip(corto(p.id), false, hace("laHizo", { x, u: p.id }))).join("")}</div><div class="s-botones">${boton("Volver", hace("cvElegir", x), "s")}</div>`;
    const reparto = deLosDos(t) && !t.hecho ? `<div class="s-botones">${botonEncargo(x, (t.encargados || []).includes(yo()))}${otro() ? boton("La hizo otra persona", hace("cvElegir", x), "s") : ""}</div>` : "";
    return reparto + (ped && ped.texto ? dato(`${corto(ped.de)} pide:`, ped.texto) : "") + conTexto(x, "Detalle", dato("Para", t.limite ? diaEnPalabras(t.limite, E.hoy) : "") + dato("Se repite", rep ? textoRepite(rep) : "") + dato("Quién:", (t.encargados || []).map((u) => (u === yo() ? "vos" : corto(u))).join(" y ")) + dato("Es parte de", padre ? padre.titulo : "")
      + avisosDe("f:" + t.id).map((a) => dato("Te avisa", `${diaEnPalabras(a.dia, E.hoy)}, ${a.hora}`)).join(""))
      + adentro.map((q) => fila({ t: q.titulo, izq: tildeHTML(hace("tildar", "f:" + q.id), false, q.titulo), accion: irA("tarea", { id: q.id }) })).join("") + link("Cambiar el día, quién y más", irA("tarea", { id: t.id })) + (sePasa(t) ? link("Pasarla a Casa Verde", hace("pasarCV", t.id)) : "");
  }
  return conTexto(x, "Detalle", dato("Para", it.dia ? diaEnPalabras(it.dia, E.hoy) + (it.hora ? ", " + it.hora : "") : "") + dato("Proyecto", (cuentasDe(E.cuentasDoc).find((c) => c.id === it.proyecto) || {}).nombre) + dato("Anotada por", it.creadoPor ? (it.creadoPor === yo() ? "vos" : corto(it.creadoPor)) : "")) + link("Cambiar el día, el nombre y más", irA("item", { c: "it:" + it.id }));
}
/* simple-pantallas-3: lo de Casa Verde se contesta acá, con las mismas respuestas que allá (Core.responderDia, por casaverde.js). */
let eligeQuien = "", eligeDia = "", eligeEncargo = "";
const notasCV = {};
const enCV = (it) => CASA_VERDE + (it.pedido ? it.ruta || "recorridos.html?ver=pedidos" : "actividades.html?a=" + encodeURIComponent(it.cvId));
function deCasaVerdeHTML(x, it) {
  const texto = it.detalle && (it.pedido || !puedeAnotarCV()) ? `<div class="s-texto">${conEnlaces(it.detalle, esc)}</div>` : "", abrir = afuera(it.control ? "Contar el inventario" : "Abrir en Casa Verde", enCV(it));
  if (it.pedido) return texto + dato("Para", it.dia ? diaEnPalabras(it.dia, E.hoy) : "") + abrir;
  const sabe = (it.control ? `<p>Es la limpieza de una entrada: antes de darla por hecha se cuenta el inventario.</p>` : "") + datos(it.reservaId ? datosReservaCV(it.reservaId) : []) + datos(datosCV(it.cvId)), todo = texto + (puedeAnotarCV() ? conTexto(x, "Detalle", sabe) : sabe);
  if (eligeQuien === x) return `<h3>¿Quién la hizo?</h3><div class="s-chips">${(E.cvEquipo || []).filter((q) => q.uid !== E.cv.uid).map((q) => chip(q.nombre, false, hace("cvQuien", { x, ...q }))).join("")}</div><div class="s-botones">${boton("Volver", hace("cvElegir", x), "s")}</div>`;
  if (eligeDia === x) { const p = (t, d) => chip(t, it.dia === d, hace("cvMover", { x, d })); return `<h3>¿Para cuándo?</h3><div class="s-chips">${p("Hoy", E.hoy)}${p("Mañana", sumarDias(E.hoy, 1))}${p("En una semana", sumarDias(E.hoy, 7))}${seRepiteCV(it.cvId) || !it.dia ? "" : p("Sin día", "")}</div>
    <div class="s-ed"><label class="s-et">Otro día<input class="s-campo" type="date" min="${E.hoy}" data-scampo="cvDia" data-sid="${esc(x)}" value="${esc(it.dia >= E.hoy ? it.dia : "")}"></label></div><div class="s-botones">${boton("Volver", hace("cvElegirDia", x), "s")}</div>`; }
  const resp = (e, t) => boton(t, hace("cvResponder", { x, e }), "s"), corre = E.enCursoCV && E.enCursoCV.actividadId === it.cvId;
  const elegir = eligeEncargo === x ? `<h3>¿Quién se encarga? Podés marcar a más de uno.</h3><div class="s-chips">${(E.cvEquipo || []).map((q) => chip(q.uid === E.cv.uid ? "Yo" : q.nombre, seEncargaCV(it.cvId, q.uid), hace("cvEncargar", { x, u: q.uid }))).join("")}</div>` : "";
  return (puedeEncargarseCV() ? `<div class="s-botones">${botonEncargo(x, meEncargoCV(it.cvId))}${boton(eligeEncargo === x ? "Listo" : "Se encarga otra persona", hace("cvElegirEncargo", x), "s")}</div>${elegir}` : "") + todo + `<div class="s-ed"><label class="s-et">Comentario<input class="s-campo" maxlength="200" data-scampo="cvNota" data-sid="${esc(x)}" value="${esc(notasCV[x] || "")}" placeholder="Si hace falta"></label></div>
    <div class="s-botones">${it.control ? "" : resp("hecha", "La hice yo") + boton("La hizo otra persona", hace("cvElegir", x), "s")}${resp("no-hace-falta", "No hace falta")}${it.dia && it.dia <= E.hoy && puedeEsperarCV(it) ? resp("manana", "Queda para mañana") : ""}</div>
    <div class="s-botones">${corre ? boton("Parar el reloj", hace("parar"), "s") : boton("Empezar con reloj", hace("empezarCV", it.cvId), "s")}${puedeMoverCV(it.cvId) ? boton("Cambiar el día", hace("cvElegirDia", x), "s") : ""}${contactosDeCasa().map((c) => boton("Avisarle a " + primerNombre(c.nombre), hace("avisarle", { x, u: c.uid }), "s")).join("")}</div>` + abrir;
}
/** Contestar: se va de la lista ya, y por unos segundos se puede deshacer (recién después se escribe en Casa Verde). */
function contestarCV(x, estado, quien) {
  const it = itemCV(x.slice(3)); if (!it) return;
  if (it.control && estado === "hecha") { if (abierta !== x) HACER.desplegar(x); return aviso("Antes hay que contar el inventario. Se abre desde acá."); }
  const p = responderCV(it, estado, { quien, texto: notasCV[x] }); delete notasCV[x]; eligeQuien = ""; if (abierta === x) abierta = "";
  S.conDeshacer(estado === "hecha" ? (quien ? `La hizo ${quien.nombre}` : "Hecha") : estado === "manana" ? "Queda para mañana" : "No hace falta", () => deshacerCV(it));
  repintar(); return p;
}
const esperanCV = () => (E.cvEsperan || []).map((q) => plegable({ x: "esp:" + q.id, t: q.titulo, sub: q.detalle, mal: q.urgente && !!q.detalle && /^Venció/.test(q.detalle),
  dentro: () => ((q.lista || []).length ? `<ul>${q.lista.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : "") + afuera("Resolverlo en Casa Verde", CASA_VERDE + q.href) })).join("");
/** Un pago fijo: de qué es, cuánto se calcula y las últimas veces que se pagó. */
function deFijo(f) {
  const ps = (E.movs || []).filter((m) => m && m.fijo === f.id && Number(m.monto) > 0).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 4);
  return (f.nota ? `<div class="s-texto">${conEnlaces(f.nota, esc)}</div>` : "") + dato("Se calcula en", f.monto > 0 ? plata(f.monto, f.moneda) : "") + (f.deuda ? dato("Queda por pagar", plata(f.deuda.queda, f.moneda)) : "")
    + (ps.length ? lista("Los últimos pagos", ps.map((m) => `${diaEnPalabras(m.fecha, E.hoy)}: ${plata(m.monto, m.moneda)}`)) : nota("Todavía no hay ningún pago anotado.")) + link("Cambiarlo", irA("presupuesto"));
}
const deActividadCV = (id) => { const t = textoCV(id); return (t ? `<div class="s-texto">${conEnlaces(t, esc)}</div>` : "") + datos(datosCV(id)) + afuera("Abrir en Casa Verde", enCV({ cvId: id })); };
/** Una cosa de las listas de la casa. */
const deCompra = (l, i) => conTexto(`c:${l.id}|${i.id}`, "Marca, cantidad o para qué es", dato("Dónde está:", (l.secciones.find((s) => s.id === i.seccion) || {}).nombre)
  + dato("La anotó", [i.de && (i.de === yo() ? "vos" : corto(i.de)), i.orden > 1e12 && diaEnPalabras(isoLocal(i.orden), E.hoy).toLowerCase()].filter(Boolean).join(", ")) + (i.hecho ? dato("La compró", i.por ? (i.por === yo() ? "vos" : corto(i.por)) : i.porNombre) : ""), 300)
  + `<div class="s-botones">${boton("Sacarla de la lista", hace("sacarCompra", l.id + "|" + i.id), "s")}</div>`;
const isoLocal = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/* Lo que trae la ficha de la escuela: la guía entera, para acompañar sin salir de acá. Las fotos son las de la guía (sólo imágenes incrustadas). */
function deEscuela(it) {
  const revisar = it.id.startsWith("esr:"), r = it.fichaId ? fichaParaVer(it.fichaId) : { estado: "nada" }, g = r.guia || {}, fu = r.fundamentos || {};
  const foto = (im) => { const f = (r.imagenes || []).find((q) => q.id === im.id); return f && /^data:image\/(png|jpe?g|webp|gif);/.test(f.datos || "") ? `<figure><img src="${esc(f.datos)}" alt="${esc(im.pie || f.nombre || "")}">${im.pie ? `<figcaption>${esc(im.pie)}</figcaption>` : ""}</figure>` : ""; };
  let h = revisar ? `<p>Miren juntos lo que entregó. La observación se escribe en Revisión.</p>` : "";
  if (r.estado === "cargando") h += nota("Trayendo la guía…"); else if (r.estado === "error") h += nota("No se pudo traer la guía. Se puede abrir con el botón.");
  if (r.estado === "lista") {
    if (!r.guia) h += nota("Esta ficha todavía no tiene una guía escrita.");
    if (g.intro) h += `<div class="s-texto">${conEnlaces(g.intro, esc)}</div>`;
    h += lista("Materiales", g.materiales) + lista("Cuidados", g.seguridad);
    if ((g.etapas || []).length) h += `<h3>Paso a paso</h3>` + g.etapas.map((e, i) => `<details><summary>${i + 1}. ${esc(e.titulo)}</summary>${e.texto ? `<div class="s-texto">${conEnlaces(e.texto, esc)}</div>` : ""}${lista("", e.pasos, true).replace("<h3></h3>", "")}${e.aviso ? `<p><b>Atención:</b> ${esc(e.aviso)}</p>` : ""}${(e.imagenes || []).map(foto).join("")}</details>`).join("");
    if (fu.enfoque || (fu.orientaciones || []).length || (fu.observar || []).length) h += `<details><summary>Para vos, que acompañás</summary>${fu.enfoque ? `<div class="s-texto">${esc(fu.enfoque)}</div>` : ""}${lista("Cómo acompañar", fu.orientaciones)}${lista("Qué mirar", fu.observar)}</details>`;
  }
  return h + `<div class="s-botones"><a class="s-b s" href="${esc(it.enlace || ESCUELA_PADRES)}" target="_blank" rel="noopener">${revisar ? "Ir a Revisión" : "Abrir la guía"}</a></div>`;
}

const loDeLosChicos = () => {
  const t = tramosDe(dias14(), conQuien)[0], o = otro();
  if (!t || !t.uids.length) return "Mirá con quién están";
  const hasta = t.hasta === t.desde ? "hoy" : t.hasta >= sumarDias(E.hoy, 13) ? "estos días" : "hasta el " + DIAS[new Date(t.hasta + "T12:00").getDay()];
  return t.uids.length > 1 ? "Uno con cada uno " + hasta : t.uids[0] === yo() ? "Con vos " + hasta : `Con ${corto(t.uids[0] || (o && o.id))} ${hasta}`;
};
const loDeCompras = () => { const n = misListas().reduce((a, l) => a + l.faltan, 0) + comprasDeCasaVerde().flatMap((g) => g.acts).reduce((a, x) => a + x.comprados.filter((c) => !c).length, 0); return n ? (n === 1 ? "Falta 1 cosa" : `Faltan ${n} cosas`) : "Está todo"; };
const loDeCasaVerde = () => {
  for (const d of dias14()) { const m = movimientosDelDia(E.cvReservas, d, E.cvCabanas || {})[0]; if (m) return `${m.tipo === "entra" ? "Llega" : "Sale"} ${(/^(familia|grupo)\b/i.test(m.nombre || "") ? m.nombre : primerNombre(m.nombre)) || "alguien"} ${d === E.hoy ? "hoy" : d === sumarDias(E.hoy, 1) ? "mañana" : "el " + diaEnPalabras(d, E.hoy).toLowerCase()}`; }
  const n = CV && CV.Dia ? deCasaVerde().length : (E.cvActs || []).length; return n ? cuantas(n, "cosa para hacer", "cosas para hacer") : "Sin llegadas en estos días";
};
/* Lo del MEI, escuchado una vez por visita: el año y sus depósitos (unas decenas de lecturas la primera vez; después, sólo lo que cambia). */
const mei = { anio: "", r: null, cfg: null, depositos: [], error: "" };
function verMei() {
  const a = E.hoy.slice(0, 4);
  if (mei.anio !== a) { if (mei.dejar) mei.dejar(); Object.assign(mei, { anio: a, r: null, error: "" });
    mei.dejar = CV.Mei.escuchar(a, E.hoy, (x) => { Object.assign(mei, x, { error: "" }); repintar(); }, () => { mei.error = "No se pudo leer el MEI de Casa Verde."; repintar(); }); }
  return mei;
}
const loDelMei = () => { const m = verMei(); return !m.r ? "Lo que entró este año" : m.r.restante >= 0 ? `Te quedan ${plata(m.r.restante, "BRL")}` : "Pasaste el límite"; };
/** Las demás pantallas de Casa Verde que le tocan a esta persona, por su permiso: la lista la da Casa Verde (`Paginas.para`) y se abren allá. */
function paginasCV() {
  const gs = CV && CV.Paginas ? CV.Paginas.para(E.cvPerfil || {}) : [];
  return gs.length ? gs.map((g) => caja(g.nombre, g.paginas.map((q) => afuera(q.nombre, CASA_VERDE + q.href)).join(""))).join("") : caja("", afuera("Abrir la app de Casa Verde", CASA_VERDE));
}
const loDeIdeas = () => { const n = mias().filter((p) => p.clase === "deseo").length; return n ? cuantas(n, "para decidir", "para decidir") : cuantas(ideas().length, "guardada", "guardadas"); };

/* ── La semana que se está mirando ── */
const sem = { d: "" };
export const verDia = () => sem.d;
function tiraDias(dias, elegido, clase, accion) {
  return `<div class="s-dias" role="group" aria-label="Días">${dias.map((d) => `<button class="s-dia ${clase(d)}${d === E.hoy ? " hoy" : ""}" aria-pressed="${d === elegido}" aria-label="${esc(diaEnPalabras(d, E.hoy))}"${accion(d)}><span>${"DLMMJVS"[new Date(d + "T12:00").getDay()]}</span><b>${Number(d.slice(8))}</b><i></i></button>`).join("")}</div>`;
}
function filaPieza(p, d) {
  const izq = p.hora ? `<span class="hh">${esc(p.hora)}</span>` : p.clase === "tarea" && p.clave.startsWith("f:") ? tildeHTML(hace("tildar", p.clave), false, p.titulo) : `<span class="hh"></span>`;
  const sub = [p.hora && p.hasta ? "hasta las " + p.hasta : "", p.sub].filter(Boolean).join(" · ");
  return plegable({ x: `p:${p.clave}|${d}`, t: p.titulo, sub, izq, dentro: () => dePieza(p, d) });
}
const abrirReserva = (id) => afuera("Abrir la reserva", CASA_VERDE + "reservas.html?r=" + encodeURIComponent(id));
/** Lo de una pieza de la agenda. Una tarea trae SU detalle (el mismo que en Hoy), y además dónde y la nota que se le puso en la agenda. */
function dePieza(p, d) {
  if (p.clase === "reserva") return datos(datosReservaCV(p.id)) + abrirReserva(p.id);
  if (p.clase === "escuela") return deEscuela(p);
  const q = datosDePieza(p), cv = p.clave.startsWith("cv:") ? itemCV(p.clave) : null, esTarea = p.clase === "tarea";
  const suyo = cv ? deCasaVerdeHTML("it:" + p.clave, cv) : p.clave.startsWith("cv:") ? datos(datosCV(p.clave.slice(3))) : p.clave.startsWith("f:") ? pliegue(p.clave, { origen: "tareas", tareaId: p.clave.slice(2) }) : "";
  return (q.nota ? `<div class="s-texto">${conEnlaces(q.nota, esc)}</div>` : "") + dato("Dónde:", q.lugar) + (esTarea ? "" : dato("Cuándo:", [diaEnPalabras(d, E.hoy), q.hi && (q.hf ? `de ${q.hi} a ${q.hf}` : `a las ${q.hi}`)].filter(Boolean).join(", ")))
    + dato("Chicos:", (q.ninos || []).map((n) => (ninoPorId(n) || {}).nombre).filter(Boolean).join(" y ")) + dato("Van", (q.quienes || []).map((u) => (u === yo() ? "vos" : corto(u))).join(" y ")) + dato("Se repite", q.semanal ? "todas las semanas" : "")
    + (p.claude && p.claude.porque ? dato("Claude la puso porque", p.claude.porque) : "") + (esTarea ? "" : avisosDe(p.clave).map((a) => dato("Te avisa", `${diaEnPalabras(a.dia, E.hoy)}, ${a.hora}`)).join(""))
    + suyo + link(esTarea ? "Cambiar el día y la hora en la agenda" : "Cambiarla, avisarme o sacarla", irA("pieza", { c: p.clave, d }));
}
const CLASE_BLOQUE = { productivo: "trabaja", chicos: "con los chicos", libre: "tiempo personal" };
/** Un acuerdo de tiempo entre los dos. */
function filaBloque(b, sub) {
  const dh = (t) => `${diaEnPalabras(String(t).slice(0, 10), E.hoy).toLowerCase()}, ${String(t).slice(11, 16)}`;
  return plegable({ x: "blo:" + b.id, t: b.titulo || `${corto(b.uid)}: ${CLASE_BLOQUE[b.clase] || ""}`, sub, dentro: () => dato("Es de", `${b.uid === yo() ? "vos" : corto(b.uid)}, ${CLASE_BLOQUE[b.clase] || ""}`) + dato("Empieza", dh(b.desde)) + dato("Termina", dh(b.hasta))
    + dato("Chicos:", (b.ninos || []).map((n) => (ninoPorId(n) || {}).nombre).filter(Boolean).join(" y ")) + dato("Cómo está:", estadoBloque(b, personas().map((p) => p.id), Date.now())) + dato("Lo anotó", b.creadoPor ? (b.creadoPor === yo() ? "vos" : corto(b.creadoPor)) : "") + link("Cambiarlo o borrarlo", irA("horas")) });
}

const plt = { mon: "", mes: "" };
let filtroTareas = "todo", buscaTareas = "", buscaTodo = "", listaCompra = "", diaChicos = "";
export const compraElegida = () => (misListas().find((l) => l.id === listaCompra) || misListas()[0] || {}).id || "";

function clasicaPlata(k, titulo, sub, extra = {}) { return { titulo, sub, clasica: "plata", sinNav: true, pintar: () => { verPlata(k); pintarPlata(); }, ...extra }; }

export const TODO = [
  { nombre: "Los chicos", cosas: [{ p: "mes", n: "Calendario", d: "Con quién están cada día" }, { p: "chicos", n: "Los chicos hoy", d: "Con quién, qué tienen y sus puntos", tambien: "actividades" }, { p: "escuela", n: "Escuela", d: "Fichas para hacer y revisar", tambien: "deberes" }, { p: "puntos", n: "Puntos", d: "Lo que ganaron y lo que proponen", tambien: "juego tele" }, { p: "acuerdos", n: "Acuerdos", d: "Lo que decidimos entre los dos", tambien: "salidas balance" }] },
  { nombre: "La casa", cosas: [{ p: "compras", n: "Compras", d: "La lista del súper", tambien: "supermercado lista" }, { p: "rutinas", n: "Rutinas", d: "Comidas, basura, ropa", tambien: "cotidianas" }, { p: "tareas", n: "Todas las tareas", d: "Ordenadas por tema", tambien: "pendientes" }, { p: "ideas", n: "Ideas y paseos", d: "Lo que nos gustaría hacer", casa: { d: "Lo que te gustaría hacer" }, tambien: "deseos salidas" }, { p: "recordatorios", n: "Recordatorios", d: "Las alarmas y los avisos que pusiste", tambien: "alarma" }] },
  { nombre: "La plata", cosas: [{ p: "movimientos", n: "Gastos y entradas", d: "Uno por uno, con su boleta", tambien: "movimientos disponible" }, { p: "anio", n: "El año", d: "Mes por mes, costo de vida", casa: { d: "Mes por mes" }, tambien: "presupuesto global pais trimestre analisis" }, { p: "cuentas", n: "Cuentas y proyectos", d: "A qué fue cada gasto", tambien: "lugares vehiculos" }, { p: "fijos", n: "Pagos fijos", d: "Lo que vence cada mes", tambien: "luz agua internet" }, { p: "bancos", n: "Bancos", d: "Lo que dicen los extractos", tambien: "prex btg oca extractos" }, { p: "reparto", n: "Reparto", d: "Cuánto pone cada uno", tambien: "cierre" }] },
  { nombre: "Trabajo", cosas: [{ p: "casaverde", n: "Casa Verde", d: "Llegadas, salidas y tareas", tambien: "reservas cabanas huespedes" }, { p: "mei", n: "MEI", d: "Lo que entró este año y cuánto queda", tambien: "impuestos depositos limite esteban airbnb" }, { p: "horas", n: "Horas", d: "Lo que trabajó cada uno", tambien: "balance reloj" }, { p: "desarrollos", n: "Desarrollos", d: "Lo último de cada chat con Claude, y el enlace", tambien: "panel chats claude observacion falla apps pendientes" }] },
  { nombre: "La app", cosas: [{ p: "mensajes", n: "Mensajes y avisos", d: "Entre ustedes y Claude", casa: { n: "Mensajes y avisos", d: "Lo que se dicen y lo que hay para contarte" }, tambien: "charla" }, { p: "preguntar", n: "Preguntar o avisar una falla", d: "Te contesta con lo que hay anotado", casa: { n: "Avisar algo", d: "Una falla o una idea para mejorar" }, tambien: "ayuda ia sugerencia" }, { p: "telefono", n: "Este teléfono", d: "De día o de noche, widgets y ajustes", tambien: "salir configuracion timon de antes" }, { p: "conexiones", n: "Conexiones", d: "Casa Verde, escuela, puntos y desarrollos", casa: { d: "Tu cuenta de Casa Verde" }, tambien: "contrasena entrar" }] },
];

/* ═══ Las pantallas ═══ */
export const PANTALLAS = {
  hoy() {
    const sd = semanaDeAgenda(lunesDe(E.hoy)), prox = loProximo(sd.dias[E.hoy], ahora());
    let h = "";
    if (prox) h += `<button class="s-prox"${irA(prox.clase === "reserva" || prox.clase === "escuela" ? "semana" : "pieza", prox.clase === "reserva" || prox.clase === "escuela" ? { d: E.hoy } : { c: prox.clave, d: E.hoy })}><span class="h">${esc(prox.hora)}</span><span><b>${esc(prox.titulo)}</b><small>${esc(prox.sub || "Lo próximo de hoy")}</small></span></button>`;
    else {
      const d = Array.from({ length: 7 }, (_, i) => sumarDias(E.hoy, i + 1)).find((x) => (x <= sumarDias(lunesDe(E.hoy), 6) ? sd : semanaDeAgenda(lunesDe(x))).dias[x].some((p) => p.hora));
      const p = d && (d <= sumarDias(lunesDe(E.hoy), 6) ? sd : semanaDeAgenda(lunesDe(d))).dias[d].find((q) => q.hora);
      h += `<button class="s-prox"${irA("semana", { d: d || E.hoy })}><span class="h pal">${p ? esc(diaEnPalabras(d, E.hoy)) : "Libre"}</span><span><b>${p ? esc(p.titulo) : "Hoy no hay nada con hora"}</b><small>${p ? "A las " + esc(p.hora) : "Tocá para ver la semana"}</small></span></button>`;
    }
    h += reloj();
    const todas = todos().filter((i) => !i.hecho), pend = ordenarItems(todas.filter((i) => i.origen !== "casaverde"), E.hoy), casa = porTurno(ordenarItems(todas.filter((i) => i.origen === "casaverde"), E.hoy)), rec = E.sHechas || [];
    h += caja("Para hacer", (pend.length ? pend.slice(0, 5).map(filaItem).join("") : nota("No queda nada para hacer hoy.")) + link(todas.length > 5 ? `Ver todas las tareas (${todas.length})` : "Ver todas las tareas", irA("tareas")));
    const esperan = E.cvEsperan || [];
    if (casa.length || esperan.length) h += caja("Casa Verde", casa.slice(0, 5).map(filaItem).join("") + esperanCV() + link(casa.length ? `Marcar lo de Casa Verde, por lugar (${casa.length})` : "Ver todo lo de Casa Verde", irA("casaverde")));
    const dec = decisiones();
    if (dec.length) h += caja("Para decidir", decision(dec[0]) + (dec.length > 1 ? link(`Hay ${dec.length - 1} más para decidir`, irA("decidir")) : ""));
    const nd = esperanRespuesta(); if (nd) h += caja("", link(`Desarrollos: ${nd === 1 ? "1 espera" : nd + " esperan"} tu respuesta`, irA("desarrollos")));
    const pieza = (p, cl, i, n, d) => `<button class="s-pieza ${cl}"${irA(p)}>${ico(i)}<b>${n}</b><small>${esc(d)}</small></button>`;
    const primera = !E.casa ? pieza("chicos", "chicos", "chicos", "Chicos", loDeLosChicos()) : tiene("mei") ? pieza("mei", "chicos", "plata", "MEI", loDelMei()) : pieza("plata", "chicos", "plata", "Plata", "Tus gastos y entradas");
    h += `<div class="s-mosaico">${primera}${pieza("compras", "compras", "compras", "Compras", loDeCompras())}${E.cv ? pieza("casaverde", "casa", "casa", "Casa Verde", loDeCasaVerde()) : pieza("rutinas", "casa", "casa", "Rutinas", "Comidas, basura, ropa")}${pieza("ideas", "ideas", "ideas", "Ideas", loDeIdeas())}</div>`;
    const f = faltan(); if (f.length) h += caja("", link(`Falta conectar ${f.map((x) => x.nombre).join(" y ")}`, irA("conexiones")));
    const d = new Date(E.hoy + "T12:00"), n = cuantasSinLeer();
    return { clase: "hoy", titulo: `Hola, ${primerNombre(E.miembro.nombre) || "vos"}`, sub: `${DIAS[d.getDay()].charAt(0).toUpperCase() + DIAS[d.getDay()].slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}`, cuerpo: h,
      extra: `<button class="s-campana" aria-label="Mensajes y avisos${n ? ", " + cuantas(n, "nuevo", "nuevos") : ""}"${irA("mensajes")}>${ico("campana")}${n ? `<b>${n > 9 ? "9+" : n}</b>` : ""}</button>` };
  },

  semana(x) {
    if (x.d && esISO(x.d)) { sem.d = x.d; delete x.d; } if (!sem.d) sem.d = E.hoy;
    const l = lunesDe(sem.d), dias = semanaISO(l), s = semanaDeAgenda(l), ps = s.dias[sem.d], ch = conQuien(sem.d), ac = acuerdosDelDia(sem.d);
    const d = new Date(sem.d + "T12:00"), quien = Object.entries(ch).filter(([, n]) => n.length).map(([u, n]) => `${n.map((i) => (ninoPorId(i) || {}).nombre).filter(Boolean).join(" y ")} ${u === yo() ? "con vos" : "con " + corto(u)}`).join(", ");
    let h = `<div class="s-paso"><button aria-label="Semana anterior"${hace("dia", sumarDias(sem.d, -7))}>${ico("volver")}</button><span>${lunesDe(E.hoy) === l ? "Esta semana" : ""}</span><button aria-label="Semana siguiente"${hace("dia", sumarDias(sem.d, 7))}>${ico("derecha")}</button></div>`;
    h += tiraDias(dias, sem.d, (q) => (s.dias[q].length || delDiaCV(q).length ? "con" : ""), (q) => hace("dia", q));
    h += `<h2 class="s-tit">${DIAS[d.getDay()].charAt(0).toUpperCase() + DIAS[d.getDay()].slice(1)} ${d.getDate()}${sem.d === E.hoy ? ", hoy" : ""}</h2>`;
    h += caja("", (quien ? nota(quien) : "") + ac.map((b) => filaBloque(b, "Acordado entre los dos")).join("")
      + (ps.length ? ps.map((p) => filaPieza(p, sem.d)).join("") : nota("Día libre. No hay nada anotado.")) + `<div class="s-botones">${boton("Anotar algo ese día", hace("anotar", { tipo: "Actividad", dia: sem.d }), "s")}</div>`);
    const enAgenda = new Set(ps.map((p) => p.clave)), cvd = delDiaCV(sem.d).filter((i) => !enAgenda.has(i.id)); if (cvd.length) h += caja("Casa Verde ese día", cvd.map(filaItem).join(""));
    const pos = posiblesDelDia(E.deseos, sem.d); if (pos.length) h += caja("Ese día también se puede", pos.map((q) => plegable({ x: "de:" + q.id, t: q.titulo, sub: [q.hi, q.lugar].filter(Boolean).join(" · "), dentro: () => (q.detalle ? `<div class="s-texto">${conEnlaces(q.detalle, esc)}</div>` : "") + dato("Dónde:", q.lugar) + dato("Cuándo:", textoFrecuencia(q)) + link("Verla en Ideas y paseos", irA("ideas")) })).join(""));
    if (s.atrasadas.length) h += caja("Quedaron de antes", s.atrasadas.map((p) => filaPieza(p, E.hoy)).join(""));
    h += caja("", link("Ver el mes", irA("mes")) + link("La semana entera, para mover cosas", irA("agenda")) + link("Mis lugares y lo que ordena Claude", irA("lugares")));
    return { titulo: "Semana", sub: tituloDeSemana(dias), cuerpo: h };
  },
  pieza(x) {
    const suyo = diaDePieza(x.c), d = esISO(suyo) ? suyo : esISO(x.d) ? x.d : E.hoy, s = semanaDeAgenda(lunesDe(d)), p = [...Object.values(s.dias).flat(), ...s.atrasadas].find((q) => q.clave === x.c);
    if (x.ya && piezaAbierta() !== x.c) return { salir: true };
    if (p && !x.ya) { abrirPieza(x.c); x.ya = true; }
    const t = p && p.clase === "tarea" && x.c.startsWith("f:");
    return { titulo: p ? p.titulo : "Un momento", sub: p ? [diaEnPalabras(p.dia || d, E.hoy), p.hora].filter(Boolean).join(", ") : "", montar(v) {
      if (!p) { v.innerHTML = caja("", nota("Buscándolo. Si ya se sacó de la agenda, no aparece.")); return; }
      v.innerHTML = `<section class="s-caja" data-m></section>${t ? caja("", link("Ver la tarea", irA("tarea", { id: x.c.slice(2) }))) : ""}`; montarPieza(v.querySelector("[data-m]"), p); } };
  },
  actividad: (x) => { if (!actividadAbierta()) return { salir: true }; return { titulo: "Actividad", sub: "Se anota en tu agenda", montar: (v) => { v.innerHTML = `<div data-m></div>`; montarActividad(v.querySelector("[data-m]")); } }; },
  agenda: () => ({ titulo: "La semana entera", sub: "Arrastrá del ⠿ para mover", clasica: "agenda", pintar: pintarAgenda }),
  lugares: () => ({ titulo: "Mis lugares", sub: "Y lo que puede ordenar Claude", montar: (v) => { v.innerHTML = ""; pintarAgente(v); pintarLugares(v); } }),

  plata() {
    const ms = gastos(), mes = plt.mes || (plt.mes = E.hoy.slice(0, 7)), hay = monedasDe(ms, mes);
    if (!plt.mon) plt.mon = hay.includes(monedaHabitual(E.movs, yo())) ? monedaHabitual(E.movs, yo()) : hay[0] || "UYU";
    const r = mesDePlata(ms, mes, plt.mon), dec = propuestasDePlata().length + automaticosPendientes(E.recurrentes, E.movs, E.hoy).length;
    let h = `<div class="s-paso"><button aria-label="Mes anterior"${hace("mes", -1)}>${ico("volver")}</button><span>${esc(mesLargo(mes))}</span><button aria-label="Mes siguiente"${hace("mes", 1)}>${ico("derecha")}</button></div>`;
    h += `<div class="s-chips">${["UYU", "BRL", "USD"].map((m) => chip(NOMBRE_MONEDA[m], plt.mon === m, hace("moneda", m))).join("")}</div>`;
    h += caja("", r.entro || r.salio ? `<h2>${r.rotulo}</h2><div class="s-num">${plata(r.queda, plt.mon)}</div><div class="s-via" role="img" aria-label="Se gastó ${plata(r.salio, plt.mon)} y entró ${plata(r.entro, plt.mon)}"><i style="width:${r.ancho}%"></i></div><div class="s-dosl"><span>Se gastó ${plata(r.salio, plt.mon)}</span><span>Entró ${plata(r.entro, plt.mon)}</span></div>` : nota(`Nada en ${NOMBRE_MONEDA[plt.mon].toLowerCase()} este mes.`));
    if (dec) h += caja("", link(cuantas(dec, "cosa de plata para decidir", "cosas de plata para decidir"), irA("decidir")));
    if (r.temas.length) h += caja("En qué se fue", r.temas.map((t) => `<div class="s-tema"><div><span>${esc(t.nombre)}</span><b>${plata(t.monto, plt.mon)}</b></div><div class="s-via"><i style="width:${t.ancho}%"></i></div></div>`).join(""));
    h += caja("", ["movimientos", "cuentas", "fijos", "anio", "bancos", "reparto"].filter(tiene).map((p) => { const c = TODO[2].cosas.find((q) => q.p === p); return fila({ t: c.n, sub: c.d, accion: irA(p) }); }).join(""));
    if (E.casa && tiene("mei")) h += caja("Tu MEI", link("Cuánto entró y cuánto te queda", irA("mei")));
    return { titulo: "Plata", sub: "Cada moneda va por su lado", cuerpo: h };
  },
  movimientos: () => clasicaPlata("dia", "Gastos y entradas", "Uno por uno, con su boleta", { pintar: pintarPlata }),
  resumenmes: () => clasicaPlata("mes", "El mes, con detalle", "Por moneda y por tema"),
  fijos: () => { const m = E.hoy.slice(0, 7), fs = fijosDeMeses(E.conceptos, E.movs, [m]), falta = fs.filter((f) => f.celdas[0].toca && !(f.celdas[0].pagado > 0)), ya = fs.filter((f) => f.celdas[0].pagado > 0);
    return clasicaPlata("fijos", "Pagos fijos", falta.length ? cuantas(falta.length, "falta este mes", "faltan este mes") : "Este mes está todo pago", { antes: (falta.length ? caja("Faltan", falta.map((f) => plegable({ x: "fi:" + f.id, t: f.nombre, sub: f.monto > 0 ? plata(f.monto, f.moneda) : "Sin monto estimado", dentro: () => deFijo(f), der: boton("Pagar", hace("pagarFijo", f.id + "|" + m), "s") })).join("")) : "")
      + (ya.length ? caja("Pagados", ya.map((f) => plegable({ x: "fi:" + f.id, t: f.nombre, dentro: () => deFijo(f), der: `<span class="der">${plata(f.celdas[0].pagado, f.moneda)}</span>` })).join("")) : "") + `<h2 class="s-tit">Mes por mes</h2>`, despues: caja("", link("Sumar un pago fijo", irA("presupuesto"))) }); },
  presupuesto: () => clasicaPlata("anio", "Lo previsto del año", "Los pagos fijos y cuánto se calcula"),
  bancos: () => clasicaPlata("extractos", "Bancos", "Lo que dicen los extractos"),
  reparto: () => clasicaPlata("reparto", "Reparto", "Cuánto pone cada uno"),
  global: () => clasicaPlata("global", "Por país", "Uruguay, Brasil y Argentina"),
  costo: () => clasicaPlata("costo", "Costo de vida", "Cuánto cuesta vivir en cada lugar"),
  trimestre: () => clasicaPlata("trimestre", "Cierre por trimestre", "Las cuentas de tres meses"),
  analisis: () => clasicaPlata("analisis", "Análisis", "Los números, mirados de cerca"),
  editarcuentas: () => clasicaPlata("cuentas", "Editar las cuentas", "Lugares, vehículos y proyectos"),
  proyectos: () => clasicaPlata("proyectos", "Proyectos, mes a mes", "Lo que se gastó en cada uno"),
  anio() {
    const serie = serieMensual(gastos(), { hasta: E.hoy }), ms = ["UYU", "BRL", "USD"].filter((m) => (serie[m] || []).some((x) => x.salio > 0));
    const mon = ms.includes(plt.mon) ? plt.mon : ms[0], s = serie[mon] || [], max = Math.max(1, ...s.map((x) => x.salio)), pr = promedioPorMes(s, E.hoy);
    let h = `<div class="s-chips">${ms.map((m) => chip(NOMBRE_MONEDA[m], mon === m, hace("moneda", m))).join("")}</div>`;
    h += mon ? caja("Gasto promedio por mes", `<div class="s-num">${plata(pr.promedio, mon)}</div>${nota(pr.meses ? `Medido en ${cuantas(pr.meses, "mes cerrado", "meses cerrados")}. El mes que corre no cuenta.` : "Todavía no hay un mes cerrado.")}`)
      + caja("Mes por mes", `<div class="s-meses" role="img" aria-label="Gasto de los últimos doce meses">${s.map((x) => `<div class="${x.mes === E.hoy.slice(0, 7) ? "abierto" : ""}" title="${esc(mesLargo(x.mes))}: ${plata(x.salio, mon)}"><i style="height:${(x.salio / max * 100).toFixed(1)}%"></i>${MESES[Number(x.mes.slice(5)) - 1].charAt(0).toUpperCase()}</div>`).join("")}</div>`
        + `<details><summary class="s-nota">Ver los números</summary>${s.slice().reverse().filter((x) => x.salio || x.entro).map((x) => fila({ t: mesLargo(x.mes), sub: x.entro ? "Entró " + plata(x.entro, mon) : "", der: `<span class="der">${plata(x.salio, mon)}</span>` })).join("")}</details>`) : caja("", nota("Todavía no hay gastos cargados."));
    h += caja("Mirarlo de otra forma", link("Costo de vida en cada lugar", irA("costo")) + link("Por país", irA("global")) + link("El mes, por tema", irA("resumenmes")) + link("Lo previsto del año", irA("presupuesto")) + link("Análisis", irA("analisis")) + link("Cierre por trimestre", irA("trimestre")));
    return { titulo: "El año", sub: "Los últimos doce meses", cuerpo: h };
  },
  cuentas() {
    const cs = cuentasDe(E.cuentasDoc), mes = E.hoy.slice(0, 7), ms = gastos().filter((m) => m.cuenta && String(m.fecha || "").slice(0, 7) === mes && (CATEGORIAS[m.categoria] || {}).tipo === "salio");
    const its = [...tareasComoItems(E.tareas, cs, yo(), E.hoy), ...(E.items || [])].filter((i) => !i.hecho), falta = (id) => { const ids = idsDeCuenta(cs, id); return its.filter((i) => ids.has(i.proyecto)).length; };
    const gasto = (id) => { const ids = idsDeCuenta(cs, id), g = {}; for (const m of ms) if (ids.has(m.cuenta)) g[m.moneda] = (g[m.moneda] || 0) + Number(m.monto); return Object.entries(g).map(([k, v]) => plata(v, k)).join(" y "); };
    const h = caja("", cs.filter((c) => c.nivel === 0).map((c) => ({ c, g: gasto(c.id), n: falta(c.id) })).sort((a, b) => Number(!!b.g) - Number(!!a.g) || b.n - a.n)
      .map(({ c, g, n }) => fila({ t: c.nombre, sub: [n ? cuantas(n, "cosa para hacer", "cosas para hacer") : "", g ? `${g} este mes` : ""].filter(Boolean).join(" · ") || "Sin movimiento este mes", accion: hace("proyecto", c.id) })).join("") || nota("Todavía no hay cuentas."))
      + caja("", link("Proyectos, mes a mes", irA("proyectos")) + link("Sumar o editar una cuenta", irA("editarcuentas")));
    return { titulo: "Cuentas y proyectos", sub: "A qué fue cada gasto", cuerpo: h };
  },

  todo() {
    const gs = filtrarTodo(todoPara(TODO, E.casa, tiene("mei") ? [] : ["mei"]), buscaTodo);
    return { titulo: "Todo", sub: "Cada cosa en su lugar", cuerpo: `<div class="s-ed"><input class="s-campo s-busca" type="search" data-sbusca="todo" value="${esc(buscaTodo)}" placeholder="Buscar" aria-label="Buscar una pantalla"></div>`
      + (gs.map((g) => caja(g.nombre, g.cosas.map((c) => fila({ t: c.n, sub: c.d, accion: irA(c.p) })).join(""))).join("") || caja("", nota("No hay nada con ese nombre.") + link("Preguntarlo", irA("preguntar")))) };
  },
  decidir() { const ds = decisiones(); return { titulo: "Para decidir", sub: ds.length ? (ds.length === 1 ? "Queda 1" : `Quedan ${ds.length}`) : "", cuerpo: ds.length ? caja("", ds.map(decision).join("")) : caja("", nota("No queda nada para decidir.")) }; },
  propuestas: () => ({ titulo: "Lo que propone Claude", sub: "Se puede cambiar antes de aceptar", montar: (v) => { v.innerHTML = ""; tarjetasPropone(v); if (!v.children.length) v.innerHTML = caja("", nota("No hay propuestas esperando.")); } }),
  mensajes() {
    const av = (E.sAvisos || []).slice().sort((a, b) => msDe(b.creadoEn) - msDe(a.creadoEn)), nuevos = new Set(mensajesNuevos().map((m) => m.id)), o = otro();
    const cuando = (x) => { const ms = msDe(x); if (!ms) return "recién"; const d = new Date(ms), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; return `${diaEnPalabras(iso, E.hoy)}, ${d.toTimeString().slice(0, 5)}`; };
    const enApp = Number((navigator.userAgent.match(/PizarraApp\/pizarra-(\d+)/) || [])[1]) >= (E.casa ? 101 : 94);   // antes, la app no sabe abrirla
    const globos = (l) => (l.length ? l.map((m) => `<div class="s-msj${nuevos.has(m.id) ? " nuevo" : ""}"><div class="k">${esc(m.de === yo() ? "Vos" : primerNombre(m.nombre) || corto(m.de))} · ${esc(cuando(m.creadoEn))}</div><p>${esc(m.audio ? "Mensaje de voz: se escucha en los mensajes de la app" : m.archivo ? "Archivo: " + (m.nombreArchivo || "") : m.texto || "")}</p></div>`).join("") : nota("Todavía no hay mensajes."));
    const enOrden = (l) => l.slice().sort((a, b) => (msDe(a.creadoEn) || 9e15) - (msDe(b.creadoEn) || 9e15)).slice(-20);
    const verlos = () => { const u = Math.max(0, ...todosLosMensajes().map((m) => msDe(m.creadoEn))); if (u > visto()) try { localStorage.setItem("tiempos:mensajes-vistos", String(u)); } catch { /* sin memoria: igual anda */ } };
    const conCadaUno = () => contactosDeCasa().map((c) => caja(primerNombre(c.nombre), globos(enOrden(charlaCon(c.uid)))
      + `<form class="s-agrega s-ed" data-sform="charlaCon"${attr("data-sx", c.uid)}><input class="s-campo" name="t" maxlength="2000" aria-label="Escribir un mensaje" placeholder="Escribirle a ${esc(primerNombre(c.nombre))}"><button class="s-b">Mandar</button></form>`)).join("");
    const ms = enOrden((E.sMensajes || []).filter((m) => esMensajeMio(m, yo())));
    let h = enApp ? caja("", link("Abrir los mensajes", hace("charla")) + (E.casa ? "" : nota("Con voz, fotos y documentos."))) : "";
    h += av.length ? caja("Avisos nuevos", av.map((a) => `<div class="s-msj nuevo"><div class="k">${esc(cuando(a.creadoEn))}</div><p>${esc(a.texto || "")}</p><div class="s-botones">${boton("Ya lo vi", hace("leido", a.id), "s")}</div></div>`).join("")) : "";
    if (E.casa) { h += conCadaUno(); return { titulo: "Mensajes y avisos", sub: "", cuerpo: h ? h + nota("Lo que escribís acá lo ven quienes figuran arriba. Nada más de tu Timón se comparte.") : caja("", nota("No hay avisos nuevos.")), alEntrar: verlos }; }
    const nd = esperanRespuesta(); h += caja("Con Claude", link(nd ? `Desarrollos: ${nd === 1 ? "1 espera" : nd + " esperan"} tu respuesta` : "Lo pendiente de cada desarrollo", irA("desarrollos")) + link("Mandar una observación", irA("observar", { desde: "mensajes" })));
    h += conCadaUno();
    h += caja(contactosDeCasa().length ? "Entre ustedes" : "La charla", globos(ms)
      + `<form class="s-agrega s-ed" data-sform="mensaje"><input class="s-campo" name="t" maxlength="2000" aria-label="Escribir un mensaje" placeholder="Escribirle a ${esc(o ? corto(o.id) : "la familia")}"><button class="s-b">Mandar</button></form>`);
    h += nota("Claude lee la charla de ustedes para ayudar a coordinar." + (contactosDeCasa().length ? " La de " + contactosDeCasa().map((c) => primerNombre(c.nombre)).join(" y ") + ", no." : ""));
    return { titulo: "Mensajes y avisos", sub: "Entre ustedes y Claude", cuerpo: h, alEntrar: verlos };
  },
  desarrollos() {
    const v = verDesarrollos(), sub = "Lo último de cada chat con Claude";
    if (!v.r) return { titulo: "Desarrollos", sub, cuerpo: v.estado === "sin-sesion" ? caja("", nota("Este teléfono todavía no entró a los desarrollos.") + link("Conectar", irA("conexiones"))) : caja("", nota(v.error || "Un momento.")) };
    const { chats, sueltos } = porChat(v.r.proyectos), cuando = (iso) => { const d = new Date(iso); if (!iso || Number.isNaN(+d)) return ""; return `${diaEnPalabras(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, E.hoy)}, ${d.toTimeString().slice(0, 5)}`; };
    const chatHTML = (c) => {
      const u = c.ultimo, k = u && comienzo(u.texto), varios = c.proyectos.filter((p) => p.esperan.length || p.sigue.length);
      return caja(c.nombre, (u ? `<p class="s-nota">${esc(cuando(u.fecha))}</p>${u.falta ? `<p class="des-ult"><b>Te toca a vos:</b> ${conEnlaces(u.falta, esc)}</p>` : ""}`
        + (k.corto ? `<details class="des-mas"><summary>${esc(k.t)} <span>Leer todo</span></summary><p class="des-ult">${conEnlaces(u.texto, esc)}</p></details>` : `<p class="des-ult">${conEnlaces(u.texto, esc)}</p>`) : nota("Todavía no dejó su último mensaje."))
        + `<div class="s-botones"><a class="s-b gr" href="${esc(c.url)}" target="_blank" rel="noopener">Abrir el chat</a></div>`
        + varios.map((p) => link(`${c.proyectos.length > 1 ? p.nombre + ": " : ""}${cuantas(p.esperan.length + p.sigue.length, "pendiente", "pendientes")}${p.esperan.length ? ` · ${cuantas(p.esperan.length, "espera", "esperan")} tu respuesta` : ""}`, irA("desarrollo", { id: p.id }))).join(""));
    };
    const con = sueltos.filter((p) => p.esperan.length || p.sigue.length), sin = sueltos.filter((p) => !con.includes(p));
    const ren = (p) => fila({ t: p.nombre, sub: [p.esperan.length && (p.esperan.length === 1 ? "1 espera tu respuesta" : `${p.esperan.length} esperan tu respuesta`), p.sigue.length && cuantas(p.sigue.length, "en camino", "en camino"), p.fecha && "Lo último, " + diaCorrido(p.fecha)].filter(Boolean).join(" · ") || "Nada pendiente", accion: irA("desarrollo", { id: p.id }) });
    return { titulo: "Desarrollos", sub: v.r.esperan ? (v.r.esperan === 1 ? "1 espera tu respuesta" : `${v.r.esperan} esperan tu respuesta`) : sub,
      cuerpo: caja("", `<div class="s-botones">${boton("Mandar una observación", irA("observar", {}), "gr")}</div>` + nota("De cualquier aplicación, con fotos. Le llega al chat que la trabaja.")) + chats.map(chatHTML).join("") + caja(chats.length ? "Sin chat propio" : "", con.map(ren).join("") || (chats.length ? "" : nota("No hay nada pendiente."))) + caja("Sin nada pendiente", sin.map(ren).join("")) };
  },
  desarrollo(x) {
    const p = desarrollo(x.id); if (!p) return { titulo: "Desarrollo", cuerpo: caja("", nota(verDesarrollos().r ? "No está entre tus desarrollos." : "Un momento.")) };
    const ren = (i) => plegable({ x: "des:" + i.id, t: i.titulo, sub: [i.prioridad === "alta" && "Importante", i.fecha && diaCorrido(i.fecha)].filter(Boolean).join(" · "), dentro: () => deDesarrollo(i, p.chat) }), todas = x.vdes || p.sigue.length <= 8;
    return { titulo: p.nombre, sub: p.esperan.length ? (p.esperan.length === 1 ? "1 espera tu respuesta" : `${p.esperan.length} esperan tu respuesta`) : "Nada espera tu respuesta",
      cuerpo: caja("", `<div class="s-botones">${boton("Mandar una observación", irA("observar", { id: p.id }), "gr")}</div>` + (p.chat ? afuera("Abrir su chat con Claude", p.chat.url) : ""))
        + caja("Esperan tu respuesta", p.esperan.map(ren).join("")) + caja("En camino", (todas ? p.sigue : p.sigue.slice(0, 8)).map(ren).join("") + (todas ? "" : link(`Ver los ${p.sigue.length}`, hace("verTema", "des")))) };
  },
  observar(x) {
    const v = verDesarrollos(), b = borrador(), titulo = "Mandar una observación";
    if (!v.r) return { titulo, sub: "", cuerpo: v.estado === "sin-sesion" ? caja("", nota("Para mandarla hace falta entrar una vez.") + link("Conectar", irA("conexiones"))) : caja("", nota(v.error || "Un momento.")) };
    if (!x.puesto) { x.puesto = 1; empezarObservacion(x.id || "", x.desde || "", x.imagenes, x.texto); }
    const ps = v.r.proyectos.slice().sort((a, c) => a.nombre.localeCompare(c.nombre, "es")), lleno = b.fotos.length >= maxFotos(), elegir = (t, camara) => `<label class="s-b s">${t}<input type="file" accept="image/*"${camara ? ' capture="environment"' : " multiple"} data-scampo="obsFoto" hidden></label>`;
    return { titulo, sub: "Va al chat que trabaja esa aplicación", cuerpo: caja("", `<form class="s-ed des-ed" data-sform="observar">
      <label class="s-nota" for="obs-de">¿De qué es?</label><select id="obs-de" class="s-campo" data-scampo="obsDe"><option value="">Elegir</option>${ps.map((p) => `<option value="${esc(p.id)}"${p.id === b.proyecto ? " selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select>
      <label class="s-nota" for="obs-t">¿Qué viste o qué querés?</label><textarea id="obs-t" class="s-campo" name="t" rows="5" maxlength="1500" placeholder="En la pantalla de reservas…">${esc(b.texto)}</textarea>
      ${b.fotos.length ? `<div class="s-fotos">${b.fotos.map((f, i) => `<span><img src="${esc(f.ver)}" alt="Foto ${i + 1}"><button type="button" aria-label="Sacar la foto ${i + 1}"${hace("obsSacar", i)}>${ico("cerrar")}</button></span>`).join("")}</div>` : ""}
      ${lleno ? "" : `<div class="s-botones">${elegir("Sacar una foto", true)}${elegir("Elegir una imagen", false)}</div>`}
      <div class="s-chips">${`<button type="button" class="s-chip" aria-pressed="${b.urgente}"${hace("obsUrgente")}>No me deja trabajar</button>`}</div>
      <div class="s-botones"><button class="s-b gr"${estaMandando() ? " disabled" : ""}>${estaMandando() ? "Mandando" : "Mandar"}</button></div></form>`) };
  },
  recordatorios: () => ({ titulo: "Recordatorios", sub: "Lo que te va a avisar el teléfono", montar(v) { v.innerHTML = ""; const c = document.createElement("div"); alertasYDeseos(c, { soloAlertas: true }); if (c.children.length) v.append(c); else v.innerHTML = caja("", nota("No hay avisos en las próximas dos semanas. Se ponen desde una tarea o una actividad.")); if ((E.alertasCV || []).some((a) => a.dia >= E.hoy)) v.insertAdjacentHTML("beforeend", caja("", nota("De Casa Verde te avisa solo, a las 9 y a las 18, los días que hay algo.") + link("Ver lo de Casa Verde", irA("casaverde")))); } }),

  tarea(x) {
    const t = tareaDe(x.id); if (!t) return (E.tareas || []).length ? { salir: true } : { titulo: "Un momento", cuerpo: caja("", nota("Buscándola.")) };
    E.solapa = "tareas";
    const { porId, hijos } = arbol(E.tareas), padre = porId[t.parentId], o = otro(), rep = leerRepite(t.repite), hoy = E.hoy, man = sumarDias(hoy, 1), enc = t.encargados || [], mia = t.alcance === "personal", adentro = (hijos[t.id] || []).filter((q) => !q.hecho), av = avisosDe("f:" + t.id), cob = conReloj(t, porId);
    const pone = (k, v) => hace("tarea", { id: t.id, k, v }), otroDia = t.limite && t.limite !== hoy && t.limite !== man, k = rep ? rep.cada + rep.unidad : "", corre = E.enCursoFam && E.enCursoFam.tareaId === t.id, ped = t.pedido && t.pedido.estado === "pendiente";
    let h = `<div class="s-botones">${t.hecho ? boton("Volver a pendiente", pone("reabrir"), "s gr") : boton(rep ? "Hecha por ahora" : "Hecha", pone("hecha"), "gr")}</div>`;
    h += caja("Cuándo", `<div class="s-chips">${chip("Hoy", t.limite === hoy, pone("limite", hoy))}${chip("Mañana", t.limite === man, pone("limite", man))}${chip("Sin fecha", !t.limite, pone("limite", ""))}</div><div class="s-ed"><label class="s-et">${otroDia ? "Es el " + esc(diaEnPalabras(t.limite, hoy).toLowerCase()) : "Otro día"}<input class="s-campo" type="date" data-scampo="limite" data-sid="${esc(t.id)}" value="${otroDia ? esc(t.limite) : ""}"></label></div>`);
    h += caja("Quién", mia ? nota("Es sólo tuya: no la ve nadie más.") : `<div class="s-chips">${chip("Yo", enc.includes(yo()), pone("quien", "yo"))}${o ? chip(corto(o.id), enc.includes(o.id) || (ped && t.pedido.a === o.id), pone("quien", "otro")) : ""}${chip("Cualquiera", !enc.length && !ped, pone("quien", ""))}</div>${ped ? nota(t.pedido.a === yo() ? `Te la pidió ${corto(t.pedido.de)}.` : `Se la pediste a ${corto(t.pedido.a)}: falta que diga que sí.`) : ""}`);
    h += caja("Se repite", `<div class="s-chips">${chip("No", !rep, pone("repite", ""))}${chip("Cada semana", k === "1semanas", pone("repite", "1:semanas"))}${chip("Cada mes", k === "1meses", pone("repite", "1:meses"))}${rep && k !== "1semanas" && k !== "1meses" ? chip(textoRepite(rep), true, "") : ""}</div>`);
    if (adentro.length) h += caja("Adentro", adentro.map((q) => { const s = subDeTarea(q, hoy), k = "f:" + q.id; return plegable({ x: k, t: q.titulo, sub: s.texto, mal: s.mal, izq: tildeHTML(hace("tildar", k), false, q.titulo), dentro: () => pliegue(k, { origen: "tareas", tareaId: q.id }) }); }).join(""));
    h += caja("Detalle", `<div class="s-ed"><textarea class="s-campo" rows="3" maxlength="2000" data-scampo="detalle" data-sid="${esc(t.id)}" aria-label="Detalle" placeholder="Lo que haga falta saber para hacerla">${esc(t.detalle || "")}</textarea></div><p></p>`);
    h += caja("Más", (av.length ? av.map((a) => fila({ t: nombreDeAviso(a), sub: `${diaEnPalabras(a.dia, hoy)}, ${a.hora}${estadoWhatsapp(a) ? " · " + estadoWhatsapp(a) : ""}`, der: boton("Sacar", hace("sacarAviso", a.id), "s") })).join("") : fila({ t: "Avisarme", sub: t.limite && t.limite >= hoy ? "Ese día a las 8" : "Primero ponele un día", der: t.limite && t.limite >= hoy ? boton("Avisarme", pone("avisar"), "s") + boton("💬 Por WhatsApp", pone("avisar", "whatsapp"), "s") : " " }))
      + (t.parentId ? fila({ t: "Es parte de", sub: padre ? padre.titulo : "", accion: padre ? irA("tarea", { id: padre.id }) : "" }) : `<div class="s-ed"><label class="s-et">Tema<select class="s-campo" data-scampo="tipo" data-sid="${esc(t.id)}">${Object.entries(TEMAS).filter(([q]) => !E.casa || q !== "ninos").map(([q, n]) => `<option value="${q}"${tipoHeredado(t, porId) === q ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>`)
      + (cob ? fila({ t: "Contar el tiempo", sub: "Se cobra por horas", der: corre ? boton("Parar", hace("parar"), "s") : boton("Empezar", pone("empezar"), "s") }) : fila({ t: "Contar el tiempo", sub: "Sólo para lo que se cobra", der: boton("Activar", pone("reloj"), "s") }))
      + link("Todas las opciones", hace("fichaEntera", t.id)));
    if (t.duenio === yo() && !(hijos[t.id] || []).length) h += `<div class="s-botones">${boton("Borrar la tarea", pone("borrar"), "x")}</div>`;
    return { titulo: t.titulo, sub: subDeTarea(t, hoy, padre ? padre.titulo : "").texto, cuerpo: h, overlayTarea: true };
  },
  tareas(x) {
    const o = otro(); if (E.casa) filtroTareas = "todo"; const sueltas = ordenarItems(todos().filter((i) => !i.hecho && i.origen !== "tareas" && esDe(i, filtroTareas) && sinTildes(i.titulo).includes(sinTildes(buscaTareas))), E.hoy), gs = tareasPorTema(E.tareas, { filtro: filtroTareas, yo: yo(), otro: o && o.id, hoy: E.hoy, buscar: buscaTareas }), n = sueltas.length + gs.reduce((a, g) => a + g.tareas.length, 0), hechas = (E.tareas || []).filter((t) => t.hecho).length;
    let h = `<div class="s-ed"><input class="s-campo s-busca" type="search" data-sbusca="tareas" value="${esc(buscaTareas)}" placeholder="Buscar una tarea" aria-label="Buscar una tarea"></div>${E.casa ? "" : `<div class="s-chips">${[["todo", "Todas"], ["mio", "Mías"], ...(o ? [["otro", "De " + corto(o.id)]] : []), ["sin", "Sin dueño"]].map(([k, t]) => chip(t, filtroTareas === k, hace("filtro", k))).join("")}</div>`}`;
    // Lo anotado en «Hoy» y lo de la escuela no son `tareas/`: van primero, para que «Ver todas» muestre las mismas que cuenta.
    h += reloj() + caja("Anotadas en Hoy", sueltas.filter((i) => i.origen !== "casaverde").map(filaItem).join("")) + caja("Casa Verde", listaPorLugar(porTurno(sueltas.filter((i) => i.origen === "casaverde")))) + (gs.map((g) => { const todas = x["v" + g.k] || buscaTareas, deTurno = (q) => (deLosDos(q.t) ? turnoDeTarea(q.t, yo()) : 1), l = g.tareas.slice().sort((a, b) => deTurno(a) - deTurno(b)), ver = todas ? l : l.slice(0, 5);
      return caja(g.nombre, ver.map(({ t, padre }) => { const s = subDeTarea(t, E.hoy, padre); const k = "f:" + t.id; return plegable({ x: k, ajena: deLosDos(t) && turnoDeTarea(t, yo()) === 2, t: t.titulo, sub: [quienTarea(t), s.texto].filter(Boolean).join(" · "), mal: s.mal, izq: tildeHTML(hace("tildar", k), false, t.titulo), dentro: () => pliegue(k, { origen: "tareas", tareaId: t.id }) }); }).join("") + (ver.length < g.tareas.length ? link(`Ver las ${g.tareas.length}`, hace("verTema", g.k)) : "")); }).join("") || (sueltas.length ? "" : caja("", nota("No hay tareas acá."))));
    h += caja("", (E.cv ? link("Todo lo de Casa Verde", irA("casaverde")) : "") + link("Cuentas y proyectos", irA("cuentas")) + link(`Ordenar, agrupar y ver las hechas${hechas ? ` (${hechas})` : ""}`, irA("ordenar")));
    return { titulo: "Todas las tareas", sub: cuantas(n, "para hacer", "para hacer"), cuerpo: h };
  },
  ordenar: () => ({ titulo: "Ordenar las tareas", sub: "Grupos, metas de la semana y hechas", clasica: ["ahora", "tareas"], tambien: ["t-arriba"], solapa: "tareas", pintar: () => { if (E.vistaTareas === "compras") E.vistaTareas = "todas"; S.app.pintarAhora(); S.app.pintarTareas(); } }),
  item: (x) => ({ titulo: "En Hoy", sub: "", clasica: "inicio", pintar: () => { if (!x.ya) { x.ya = true; irAItem(x.c); } S.app.pintarInicio(); } }),
  rutinas() {
    const h0 = hechosDelDia(), cs = cotidianasDe(E.familia.cotidianasExtra), g = (k, n) => { const l = cs.filter((c) => c.grupo === k); return caja(n, l.map((c) => { const q = h0[c.id] || {}; const de = c.junto && cs.find((o) => o.id === c.junto); return plegable({ x: "ru:" + c.id, t: de ? `${c.nombre} (${de.nombre.toLowerCase()})` : c.nombre, sub: q.hecho ? [q.nombre, q.hora].filter(Boolean).join(", ") : q.nota || "", hecha: q.hecho, izq: tildeHTML(hace("rutina", c.id), q.hecho, c.nombre),
      dentro: () => escrito("ru:" + c.id, "Cómo fue hoy", 300) + dato("La hizo", q.hecho ? [q.nombre, q.hora].filter(Boolean).join(", ") : "") + (de ? dato("Va junto con", de.nombre.toLowerCase()) : "") + link("Otros días", irA("cotidianas")) }); }).join("")
      + `<form class="s-agrega s-ed" data-sform="rutina"${attr("data-sx", k)}><input class="s-campo" name="t" maxlength="60" aria-label="Agregar una rutina" placeholder="Agregar una rutina"><button class="s-b s">Agregar</button></form>`); };
    if (E.diaVisto !== E.hoy) { E.diaVisto = E.hoy; S.app.escucharDia(); }
    return { titulo: "Rutinas", sub: `${cs.filter((c) => (h0[c.id] || {}).hecho).length} de ${cs.length} hechas hoy`, cuerpo: g("comidas", "Comidas") + g("casa", "La casa") + caja("", link("Otros días y observaciones", irA("cotidianas"))) };
  },
  cotidianas: () => ({ titulo: "Rutinas, día por día", sub: "Con observaciones", clasica: "hoy", pintar: pintarHoy }),
  ideas: () => { const ds = decisiones().filter((d) => d.id.startsWith("gru:") || d.k === "Una idea"); return { titulo: "Ideas y paseos", sub: "Lo que nos gustaría hacer", montar(v) { v.innerHTML = (ds.length ? caja("Para decidir", ds.map(decision).join("")) : "") + `<div data-m></div>`; const c = v.querySelector("[data-m]"); c.innerHTML = htmlPosibles(E.hoy, "Hoy se puede"); engancharDeseos(c); pintarDeseos(c); } }; },
  preguntar: () => (E.casa ? { titulo: "Avisar algo", sub: "Una falla o una idea para mejorar", cuerpo: caja("", link("Algo anda mal", hace("hoja", "falla")) + link("Una sugerencia", hace("hoja", "pedido"))) } : { titulo: "Preguntar", sub: "Te contesta con lo que hay anotado", cuerpo: caja("", `<form class="s-ed" data-sform="preguntar"><label class="s-et">Tu pregunta<textarea class="s-campo" name="t" rows="3" maxlength="2000" placeholder="¿Qué tienen los chicos el jueves?"></textarea></label><div class="s-botones"><button class="s-b">Preguntar</button></div></form>`)
    + caja("Probá con", ["¿Qué tengo mañana?", "¿Cuánto gastamos en el súper este mes?", "¿Con quién están los chicos el sábado?"].map((t) => fila({ t, accion: hace("preguntar", t) })).join("")) + caja("La app", link("Algo anda mal", hace("hoja", "falla")) + link("Una sugerencia", hace("hoja", "pedido"))) }),

  chicos() {
    if (!diaChicos || diaChicos < E.hoy) diaChicos = E.hoy;
    const ds = dias14().slice(0, 7), tr = tramosDe(dias14(), conQuien).slice(0, 4), evs = eventosDelDia(diaChicos, E.eventos), r = resumenPuntos(), o = otro();
    const cl = (d) => { const c = conQuien(d), m = (c[yo()] || []).length, q = Object.entries(c).some(([u, n]) => u !== yo() && n.length); return (m && q ? "dos" : m ? "vos" : q ? "otro" : "") + (eventosDelDia(d, E.eventos).length ? " con" : ""); };
    let h = tiraDias(ds, "", cl, (d) => hace("diaChicos", d)) + `<div class="s-ref"><span><i class="vos"></i>Con vos</span>${o ? `<span><i class="otro"></i>Con ${esc(corto(o.id))}</span>` : ""}</div>`;
    h += caja("Con quién están", tr.map((t) => fila({ t: textoTramo(t, E.hoy), der: `<span class="der">${t.uids.length ? esc(t.uids.map((u) => (u === yo() ? "Con vos" : "Con " + corto(u))).join(" y ").replace(" y Con", " y con")) : "Sin anotar"}</span>` })).join("") + link("Cambiar un día", irA("mes")));
    h += caja(diaEnPalabras(diaChicos, E.hoy), (evs.length ? evs.map((e) => filaPieza({ clase: "chicos", clave: `ev:${e.id}|${diaChicos}`, id: e.id, dia: diaChicos, titulo: e.titulo, hora: e.hora || "", sub: [(e.ninos || []).map((n) => (ninoPorId(n) || {}).nombre).filter(Boolean).join(" y "), e.lugar].filter(Boolean).join(" · ") }, diaChicos)).join("") : nota("No tienen nada anotado.")) + `<div class="s-botones">${boton("Anotar una actividad", hace("anotar", { tipo: "Actividad", dia: diaChicos, chicos: true }), "s")}</div>`);
    if (r && (r.chicos || []).length) h += caja("Puntos", r.chicos.map((c) => fila({ t: c.nombre, sub: (c.hoy || []).length ? "Hoy: " + c.hoy.map((q) => q.nombre).join(", ") : "Hoy todavía nada", accion: irA("puntos"), der: `<span class="der">${esc(String(c.saldo).replace(".", ","))}</span>` })).join(""));
    h += caja("", link("Escuela", irA("escuela")) + link("Puntos", irA("puntos")) + link("Acuerdos", irA("acuerdos")));
    return { titulo: "Los chicos", sub: loDeLosChicos(), cuerpo: h };
  },
  mes: () => ({ titulo: "Calendario", sub: "Con quién están cada día. Tocá un día para cambiarlo", clasica: "chicos", pintar: () => { verParteChicos("calendario"); pintarChicos(); } }),
  loacordado: () => ({ titulo: "La semana acordada", sub: "Qué días le tocan a cada uno", clasica: "chicos", pintar: () => { verParteChicos("acuerdos"); pintarChicos(); } }),
  escuela: () => ({ titulo: "Escuela", sub: "Fichas para hacer y revisar", montar(v) { v.innerHTML = htmlEscuela(); engancharEscuela(v); v.insertAdjacentHTML("beforeend", caja("", afuera("Abrir la sala de padres", ESCUELA_PADRES))); } }),
  puntos: () => ({ titulo: "Puntos", sub: "Lo que ganaron y lo que proponen", montar(v) { v.innerHTML = htmlPuntos(); engancharPuntos(v); } }),
  acuerdos() {
    const uids = personas().map((p) => p.id), conf = decisiones().filter((d) => d.id.startsWith("blo:")), l = lunesDe(E.hoy), bs = (E.bloques || []).filter((b) => String(b.hasta) >= l).sort((a, b) => String(a.desde).localeCompare(String(b.desde))).slice(0, 10);
    const m = E.hoy.slice(0, 7), dc = diasConChicos(m + "-01", moverMes(m, 1) + "-01", E.familia.patron, E.turnos, (E.familia.ninos || []).length), sa = salidasDelMes(m);
    let h = conf.length ? caja("¿Se cumplió?", conf.map(decision).join("")) : "";
    h += caja("Lo que viene", (bs.length ? bs.map((b) => filaBloque(b, `${corto(b.uid)}, del ${diaEnPalabras(String(b.desde).slice(0, 10), E.hoy).toLowerCase()} al ${diaEnPalabras(String(b.hasta).slice(0, 10), E.hoy).toLowerCase()} · ${estadoBloque(b, uids, Date.now())}`)).join("") : nota("No hay acuerdos por delante.")) + `<div class="s-botones">${boton("Proponer un acuerdo", hace("balance", "acuerdo"))}${boton("Anotar una salida", hace("balance", "salida"), "s")}</div>`);
    h += caja(mesLargo(m), personas().map((p) => fila({ t: primerNombre(p.nombre), sub: `${cuantas((dc[p.id] || {}).dias || 0, "día", "días")} con los chicos`, der: `<span class="der">${esc(fmtDias((sa.por[p.id] || {}).dias || 0))} de salida</span>` })).join("") + nota(sa.aFavor ? `${corto(sa.aFavor)} tiene ${fmtDias(sa.diferencia)} de salida a favor.` : "Las salidas están parejas."));
    return { titulo: "Acuerdos", sub: "Lo que decidimos entre los dos", cuerpo: h + caja("", link("La semana acordada con los chicos", irA("loacordado")) + link("Todo, con detalle", irA("horas"))) };
  },
  horas: () => ({ titulo: "Horas", sub: "Lo que trabajó cada uno", clasica: "balance", pintar: pintarBalance }),
  compras(x) {
    if (enSuperAhora()) return { titulo: "En el súper", sub: "Tocá lo que ya está en el carro", montar: pintarCompras };
    const ls = misListas(), l = ls.find((q) => q.id === compraElegida()), cv = comprasDeCasaVerde().flatMap((g) => g.acts);
    let h = ls.length > 1 ? `<div class="s-chips">${ls.map((q) => chip(q.nombre + (q.faltan ? ` (${q.faltan})` : ""), l && q.id === l.id, hace("lista", q.id))).join("")}</div>` : "";
    const its = l ? l.items : [], pend = its.filter((i) => !i.hecho), ya = its.filter((i) => i.hecho), ren = (i) => plegable({ x: `c:${l.id}|${i.id}`, t: i.texto, sub: i.nota, hecha: i.hecho, izq: tildeHTML(hace("compra", l.id + "|" + i.id), i.hecho, i.texto), dentro: () => deCompra(l, i) });
    h += caja("", (pend.length ? pend.map(ren).join("") : nota("Está todo.")) + `<form class="s-agrega s-ed" data-sform="compra"><input class="s-campo" name="t" maxlength="200" aria-label="Qué falta" placeholder="¿Qué falta?" autocomplete="off"><button class="s-b">Agregar</button></form>`);
    if (l && pend.length) h += `<div class="s-botones">${boton("Estoy en el súper", hace("super", l.id), "gr")}</div>`;
    if (ya.length) h += caja("Ya comprado", ya.slice(0, 12).map(ren).join("")) + `<div class="s-botones">${boton("Quitar las realizadas", hace("quitarCompradas", l.id))}</div>`;
    if (cv.length) {   // lo que falta, primero
      const de = cv.flatMap((a) => a.items.map((t, i) => ({ a, t, ya: a.comprados[i] }))), hay = de.some((q) => q.ya);
      h += caja("De Casa Verde", [...de.filter((q) => !q.ya), ...de.filter((q) => q.ya)].map(({ a, t, ya: si }) => { const x = `cvc:${a.id}|${t}`; return plegable({ x, t, sub: notaCompraCV(a.id, t) || [a.titulo.trim() !== t && a.titulo, a.lugar].filter(Boolean).join(" · "), hecha: si, izq: tildeHTML(hace("compraCV", { a: a.id, t, si: !si }), si, t),
        dentro: () => (puedeAnotarCV() ? conTexto(x, "Marca, medida o para qué es", datos(datosCompraCV(a.id, t))) : datos(datosCompraCV(a.id, t))) + afuera("Abrir en Casa Verde", CASA_VERDE + "actividades.html?a=" + encodeURIComponent(a.id)) }); }).join(""))
        + (hay ? `<div class="s-botones">${boton("Quitar las realizadas", hace("quitarCompradasCV"))}</div>` : "");
    }
    return { titulo: "Compras", sub: l ? `${l.nombre}: ${l.faltan ? (l.faltan === 1 ? "falta 1" : "faltan " + l.faltan) : "está todo"}` : "", cuerpo: h + caja("", link("Otras listas, secciones y compartir", irA("listas"))) };
  },
  listas: () => ({ titulo: "Listas de compras", sub: "Secciones, compartir y listas nuevas", montar: pintarCompras }),
  casaverde(x) {
    const hoyCV = porTurno(ordenarItems(deCasaVerde(), E.hoy)), prox = proximosCV(), dichas = contestadasCV(), sueltas = CV && CV.Dia ? sueltasCV().sort((a, b) => (a.dia || "9").localeCompare(b.dia || "9") || a.titulo.localeCompare(b.titulo)) : [];
    const movs = dias14().flatMap((d) => movimientosDelDia(E.cvReservas, d, E.cvCabanas || {}).map((m) => ({ ...m, d }))).slice(0, 8), as = (E.cvActs || []).filter((a) => !(E.cvActs || []).some((b) => b.parentId === a.id)), mio = as.filter((a) => S.app.esMiaCV(a)), ver = mio.length ? mio : as;
    if (!E.cv) return { titulo: "Casa Verde", sub: "", cuerpo: caja("", nota("Este teléfono no está conectado a Casa Verde.") + link("Conectar", irA("conexiones"))) };
    let h = reloj() + caja("Llegadas y salidas", movs.length ? movs.map((m) => plegable({ x: `res:${m.id}|${m.tipo}`, t: `${m.tipo === "entra" ? "Llega" : "Sale"} ${m.nombre}`, sub: [diaEnPalabras(m.d, E.hoy), m.hora, m.cabana].filter(Boolean).join(" · "), dentro: () => datos(datosReservaCV(m.id)) + abrirReserva(m.id) })).join("") : nota("Nadie en las próximas dos semanas."));
    if (CV && CV.Dia) {   // con el conector de hoy: todo se contesta acá
      const mas = x && x.mas, antes = antesCV(), ya = new Set(antes.map((i) => i.id));
      h = reloj() + caja("Para hoy", nota(hoyCV.length ? `${hoyCV.length === 1 ? "Falta marcar 1" : "Faltan marcar " + hoyCV.length}. Tocá «La hice» en lo que ya hiciste. Con la flecha contestás otra cosa.` : "No queda nada sin contestar."))
        + porLugarCV(hoyCV).map((g) => caja(g.nombre, g.items.map((i) => filaEnLugar(i)).join(""))).join("")
        + caja("¿Hiciste algo que todavía no tocaba?", antes.map((i) => filaEnLugar(i)).join("")) + caja("", (puedeCrearCV() ? `<div class="s-botones">${boton("Anotar una tarea para Casa Verde", hace("anotar", { tipo: "Tarea", donde: "cv" }), "s")}</div>` : "")) + caja("Esperan a alguien", esperanCV())
        + h.replace(reloj(), "") + caja("Los próximos días", prox.filter((i) => !ya.has(i.id)).map(filaParaElegir).join(""))
        + caja("Sin apuro", (mas ? sueltas : sueltas.slice(0, 8)).map(filaParaElegir).join("") + (!mas && sueltas.length > 8 ? link(`Ver las ${sueltas.length}`, hace("masCV")) : ""))
        + caja("Contestadas hoy", dichas.map((q) => plegable({ x: "dic:" + q.id, t: q.titulo, sub: q.texto, dentro: () => deActividadCV(q.id) })).join(""));
    } else h += caja(mio.length ? "Para hacer vos" : "Para hacer", ver.slice(0, 12).map((a) => { const c = E.enCursoCV && E.enCursoCV.actividadId === a.id; return plegable({ x: "acv:" + a.id, t: a.titulo || a.nombre || "Tarea", sub: a.ubicacion || "", dentro: () => deActividadCV(a.id), der: c ? boton("Parar", hace("parar"), "s") : boton("Empezar", hace("empezarCV", a.id), "s") }); }).join("") || nota("No hay tareas abiertas."));
    return { titulo: "Casa Verde", sub: loDeCasaVerde(), cuerpo: h + caja("", ((E.cvTimon || {}).hasta >= E.hoy ? nota("Los avisos de Casa Verde te llegan por Timón, a las 9 y a las 18, los días que hay algo.") : "") + link("El MEI", irA("mei")) + link("Todas las de Casa Verde", irA("ordenar")) + link("Horas", irA("horas"))) + paginasCV() };
  },
  /* mei (app-65, 26-dic-2026, Mauro: «un accesorio que se vincula con Casa Verde, que es la del MEI»): se LEE de Casa Verde por su contrato, con la cuenta
     de cada persona, y la cuenta la hace Casa Verde (mei-core). Se corrige allá: acá se mira. No es plata de esta casa: no suma en Plata. */
  mei() {
    if (!tiene("mei")) return { titulo: "MEI", sub: "", cuerpo: caja("", nota(E.cv ? "Tu cuenta de Casa Verde no tiene permiso para ver el MEI." : "Este teléfono no está conectado a Casa Verde.") + (E.cv ? "" : link("Conectar", irA("conexiones")))) };
    const m = verMei(), anio = E.hoy.slice(0, 4); if (!m.r) return { titulo: "MEI", sub: anio, cuerpo: caja("", nota(m.error || "Un momento.")) };
    const r = m.r, p = (n) => plata(n, "BRL"), ancho = Math.min(100, Math.round(r.pct * 100)), mal = !["ok", "atencion"].includes(r.nivel);
    const deps = m.depositos.slice().sort((a, b) => b.fecha.localeCompare(a.fecha)), cam = deps.filter((d) => d.estado === "esperado"), ya = deps.filter((d) => d.estado !== "esperado");
    const ren = (d) => plegable({ x: "mei:" + d.id, t: `${CV.Mei.ORIGENES[d.origen] || "Depósito"}, ${p(d.monto)}`, sub: diaEnPalabras(d.fecha, E.hoy), dentro: () => dato("Nota:", d.nota) + dato("Lo cargó", primerNombre(d.creadoNombre)) + afuera("Corregirlo en Casa Verde", CASA_VERDE + "mei.html") });
    const h = caja(r.restante >= 0 ? "Te queda para este año" : "Te pasaste del límite por", `<div class="s-num">${p(Math.abs(r.restante))}</div><div class="s-via" role="img" aria-label="Va el ${ancho} por ciento del límite"><i style="width:${ancho}%"></i></div><div class="s-dosl"><span>Va ${p(r.acumulado)}</span><span>Límite ${p(r.limite)}</span></div>`
        + `<p class="s-nota${mal ? " mal" : ""}">${esc(CV.Mei.NIVELES[r.nivel])}${r.porMes ? `. Podés recibir hasta ${p(r.porMes)} ${r.mesesQueQuedan > 1 ? "por mes" : "en lo que queda del año"}` : ""}.</p>`)
      + caja("De dónde sale", fila({ t: "Depósitos recibidos", sub: cuantas(r.cantidad, "depósito", "depósitos"), der: `<span class="der">${p(r.recibido)}</span>` }) + fila({ t: "Lo que declaraste aparte", der: `<span class="der">${p(r.declarado)}</span>` }) + (r.enCamino ? fila({ t: "En camino", sub: "Todavía no suma", der: `<span class="der">${p(r.enCamino)}</span>` }) : ""))
      + caja("En camino", cam.map(ren).join("")) + caja("Depósitos", ya.slice(0, 12).map(ren).join("") || nota("Todavía no hay depósitos este año."))
      + caja("", afuera("Anotar un depósito o lo que declarás", CASA_VERDE + "mei.html"));
    return { titulo: "MEI", sub: `Desde el ${Number(m.cfg.contarDesde.slice(8))} de ${MESES[Number(m.cfg.contarDesde.slice(5, 7)) - 1]} de ${m.cfg.contarDesde.slice(0, 4)}`, cuerpo: h };
  },
  telefono() {
    const app = /PizarraApp\//.test(navigator.userAgent), n = S.noche(), f = faltan();
    return { titulo: "Este teléfono", sub: f.length ? `Falta conectar ${f.map((x) => x.nombre).join(" y ")}` : "Funciona todo", cuerpo: (f.length ? caja("", link("Conectar lo que falta", irA("conexiones"))) : "")
      + caja("Pantalla", `<div class="s-chips">${[["dia", "De día"], ["noche", "De noche"], ["auto", "Como el teléfono"]].map(([k, t]) => chip(t, n === k, hace("noche", k))).join("")}</div>`)
      + caja("", (app ? link("Permisos, widgets y sonidos", hace("ajustes")) : afuera("Timón en Android", "https://maurogasta-crypto.github.io/datos/pizarra.html") + afuera("Timón en iPad y iPhone, con widget", "ipad.html")) + link("Tareas del widget", irA("widget")) + link("Conexiones", irA("conexiones")) + (E.casa ? "" : afuera("Dar permiso a quien pide entrar", "https://maurogasta-crypto.github.io/datos/permisos.html")) + afuera("Avisos de Claude por WhatsApp", CASA_VERDE + "avisos.html"))
      + (E.casa ? "" : caja("El Timón de antes", nota("Es el mismo Timón, con los mismos datos. Podés ir y volver cuando quieras; sólo cambia en este teléfono.") + `<div class="s-botones">${boton("Volver al Timón de antes", hace("antes"), "s")}</div>`))
      + caja("", nota(`${nombreDe(yo())}, ${E.yo.email || ""}`) + `<div class="s-botones">${boton("Salir de la cuenta", hace("salir"), "x")}</div>`) };
  },
  widget: () => ({ titulo: "Tareas del widget", sub: "Las que se ven en la pantalla del teléfono", clasica: "pizarra", pintar: () => pintarPizarra(S.irASolapa) }),
  conexiones: () => ({ titulo: "Conexiones", sub: "Se entra una vez y queda", clasica: "conexiones", pintar: pintarConexiones }),
};

/** Lo que se ve al abrir un pendiente de un desarrollo: de qué se trata, la pregunta con sus opciones, lo último y dónde escribir. */
const diaCorrido = (d) => diaEnPalabras(d, E.hoy).toLowerCase().replace(/^(?!hoy|ayer|mañana)/, "el ");
function deDesarrollo(i, chat) {
  const txt = (t) => (t ? `<div class="s-texto">${conEnlaces(t, esc)}</div>` : ""), yaDicho = i.comentarios.some((c) => c.texto.trim() === i.ultimo.texto);
  return (i.pregunta && i.espera ? `<h3>La pregunta</h3>${txt(i.pregunta)}` : "")
    + (i.opciones.length ? `<div class="s-botones des-op">${i.opciones.map((o, n) => boton(o.t, hace("desOpcion", { id: i.id, n }), "s")).join("")}</div>` : "")
    + (i.texto ? (i.pregunta && i.espera ? `<details><summary>De qué se trata</summary>${txt(i.texto)}</details>` : txt(i.texto)) : "")
    + (i.pregunta && !i.espera ? `<details><summary>Lo que se preguntó</summary>${txt(i.pregunta)}${i.respuesta ? `<h3>La respuesta</h3>${txt(i.respuesta)}` : ""}</details>` : "")
    + (i.imagenes.length ? `<div class="s-fotos">${i.imagenes.map((u, n) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Imagen ${n + 1}" loading="lazy"></a>`).join("")}</div>` : "")
    + (i.plan ? `<details><summary>El plan</summary>${txt(i.plan)}</details>` : "")
    + i.comentarios.map((c) => `<p class="s-dato"><span>${esc(c.nombre)}${c.fecha ? ", " + esc(diaCorrido(c.fecha)) : ""}</span></p>${txt(c.texto)}`).join("")
    + (i.ultimo.texto && !yaDicho ? dato("Lo último, " + diaCorrido(i.ultimo.fecha) + ":", i.ultimo.texto.slice(0, 400)) : "")
    + `<form class="s-agrega s-ed des-ed" data-sform="${i.espera ? "desResponder" : "desComentar"}"${attr("data-sx", i.id)}><textarea class="s-campo" name="t" rows="2" maxlength="3000" aria-label="${i.espera ? "Tu respuesta" : "Agregar algo"}" placeholder="${i.espera ? "Tu respuesta" : "Agregar algo"}"></textarea><button class="s-b">Mandar</button></form>`
    + (chat && !i.espera ? link("Hablarlo ahora en su chat", hace("desLlevar", i.id)) : "");
}
const pendienteDe = (id) => { for (const p of (verDesarrollos().r || { proyectos: [] }).proyectos) for (const i of [...p.esperan, ...p.sigue]) if (i.id === id) return i; return null; };

/* ═══ Lo que hacen los botones ═══ */
const decide = (cual) => (id, b) => { const x = decisiones().find((q) => q.id === id); if (!x || !x[cual]) return; b.disabled = true; return Promise.resolve(x[cual][1]()).then(() => repintar()).catch((e) => { b.disabled = false; fallo(e); }); };
export const HACER = {
  /** Un trabajo de Casa Verde, mandado por la charla: le suena en el teléfono y lleva lo que se escribió en «Comentario». */
  avisarle(q, b) {
    const { x, u } = JSON.parse(q), it = itemCV(x.slice(3)), c = contactosDeCasa().find((p) => p.uid === u); if (!it || !c) return;
    b.disabled = true;
    return mandarA(u, `Casa Verde: ${it.titulo}${it.dia ? ". Para " + diaEnPalabras(it.dia, E.hoy).toLowerCase() : ""}${it.hora ? ", " + it.hora : ""}.${notasCV[x] ? " " + notasCV[x] : ""}`).then(() => aviso(`Le avisaste a ${primerNombre(c.nombre)}.`)).catch((e) => { b.disabled = false; aviso("No se pudo: " + (e.message || e), true); });
  },
  si: decide("si"), no: decide("no"),
  tildar(c) {
    if (/^it:cv:/.test(c)) return contestarCV(c, "hecha");
    const it = c.startsWith("f:") ? null : todos().find((i) => (i.origen === "escuela" ? "e:" : "it:") + i.id === c);
    if (it) { const p = tildar(it); S.conDeshacer("Hecha", () => reabrir(it)); return p; }   // se dice ya: sin señal, la base contesta después
    const t = tareaDe(c.slice(2)); if (!t) return;
    return S.app.hechaTarea(t.id).then((m) => (leerRepite(t.repite) ? aviso(m) : S.conDeshacer("Hecha", () => cambiarTarea(t.id, { hecho: false, hechoPor: null }))));
  },
  desplegar(x) {
    abierta = abierta === x ? "" : x; editando = false; eligeQuien = ""; eligeDia = ""; eligeEncargo = ""; repintar();
    const b = document.querySelector(`#s-cuerpo .s-flecha[data-sx="${CSS.escape(x)}"]`); if (b) b.focus({ preventScroll: true });   // el renglón se redibujó: quien usa teclado no pierde el lugar
  },
  encargarme(j) {
    const { x, si } = JSON.parse(j), listo = () => aviso(si ? "Te encargás vos. Los demás lo ven." : "Quedó libre.");
    if (deCV(x)) return encargarmeCV(x.slice(6), si).then(listo);
    const t = tareaDe(x.slice(2)); if (!t || (t.encargados || []).includes(yo()) === si) return;
    return cambiarTarea(t.id, { encargados: alternarEncargado(t, yo()) }).then(listo);
  },
  cvElegirEncargo(x) { eligeEncargo = eligeEncargo === x ? "" : x; repintar(); },
  cvEncargar(j) {
    const { x, u } = JSON.parse(j), p = (E.cvEquipo || []).find((q) => q.uid === u), si = !seEncargaCV(x.slice(6), u); if (!p) return;
    return encargarCV(x.slice(6), p, si).then(() => aviso(u === E.cv.uid ? (si ? "Te encargás vos. Los demás lo ven." : "Ya no te encargás.") : `${p.nombre} ${si ? "se encarga. Los demás lo ven." : "ya no se encarga."}`));
  },
  laHizo(j) {
    const { x, u } = JSON.parse(j), t = tareaDe(x.slice(2)); if (!t) return; eligeQuien = "";
    return S.app.hechaTarea(t.id, u).then((m) => (leerRepite(t.repite) ? aviso(m) : S.conDeshacer(`La hizo ${corto(u)}`, () => cambiarTarea(t.id, { hecho: false, hechoPor: null }))));
  },
  cvElegir(x) { eligeQuien = eligeQuien === x ? "" : x; repintar(); },
  cvElegirDia(x) { eligeDia = eligeDia === x ? "" : x; repintar(); },
  cvMover(j) {
    const { x, d } = JSON.parse(j), it = itemCV(x.slice(3)); if (!it) return; const era = it.dia; if (era === d) { eligeDia = ""; return repintar(); }
    return moverCV(it.cvId, d).then(() => { eligeDia = ""; repintar(); S.conDeshacer(d ? `Queda para ${diaEnPalabras(d, E.hoy).toLowerCase().replace(/^(?!hoy|mañana)/, "el ")}` : "Queda sin día", () => (seRepiteCV(it.cvId) && !era ? null : moverCV(it.cvId, era))); });
  },
  async pasarCV(id) {
    const t = tareaDe(id); if (!t || !confirm(`¿Pasar «${t.titulo}» a Casa Verde? La va a ver todo el equipo.`)) return;
    await pasarACV(t);
    abierta = ""; aviso("Listo: ahora está en Casa Verde, en " + ((gruposCV()[0] || {}).nombre || "sus tareas") + ".");
  },
  cvQuien(j) { const q = JSON.parse(j); return contestarCV(q.x, "hecha", { uid: q.uid, nombre: q.nombre }); },
  cvResponder(j) { const q = JSON.parse(j); return contestarCV(q.x, q.e); },
  desOpcion(j, b) { const { id, n } = JSON.parse(j), i = pendienteDe(id), o = i && i.opciones[n]; if (!o) return; b.disabled = true; return contestar(id, { opcion: o.t }).then(() => aviso("Respondido. Sigue Claude.")).catch((e) => { b.disabled = false; throw e; }); },
  /* Se copia de qué hablar y se abre el chat que lo trabaja: se pega y se manda. Es lo más rápido, y ahí lo pide la persona misma. */
  async desLlevar(id) {
    const i = pendienteDe(id), p = i && (verDesarrollos().r.proyectos.find((q) => q.chat && [...q.esperan, ...q.sigue].includes(i))); if (!p) return;
    await navigator.clipboard.writeText(`Mirá ${i.id} en el panel: «${i.titulo}»${i.imagenes.length ? " (tiene imágenes)" : ""}. Contestame ahí y acá.`).catch(() => {});
    aviso("Copiado: pegalo en el chat."); window.open(p.chat.url, "_blank", "noopener");
  },
  obsSacar(n) { sacarFoto(Number(n)); repintar(); }, obsUrgente() { borrador().urgente = !borrador().urgente; repintar(); },
  masCV() { S.aqui().x.mas = 1; repintar(); },
  editarDetalle() { editando = true; repintar(); const t = document.querySelector("#s-cuerpo .s-pliegue textarea"); if (t) t.focus(); },
  guardarDetalle(x, b) {
    const t = b.closest(".s-ed").querySelector("textarea"), hay = textoDe(x);
    if (!t.value.trim() && !hay) return aviso("Escribí algo primero.", true);
    if (document.activeElement === t) t.blur();   // al salir del cuadro se guarda (`anotado`)
    editando = false; aviso("Guardado."); setTimeout(repintar, 150);
  },
  parar: () => (E.enCursoCV ? S.app.frenarCV(false) : S.app.frenarFamilia(false)), terminar: () => (E.enCursoCV ? S.app.frenarCV(true) : S.app.frenarFamilia(true)), finCuidado: () => S.app.terminarCuidado(),
  empezarCV: (id) => S.app.arrancarCV((E.cvActs || []).find((a) => a.id === id)),
  dia: (d) => { sem.d = d; repintar(); }, diaChicos: (d) => { diaChicos = d; repintar(); },
  mes: (n) => { plt.mes = moverMes(plt.mes || E.hoy.slice(0, 7), Number(n)); repintar(); }, moneda: (m) => { plt.mon = m; repintar(); },
  filtro: (k) => { filtroTareas = k; repintar(); }, verTema: (k) => { S.aqui().x["v" + k] = true; repintar(); }, lista: (id) => { listaCompra = id; repintar(); },
  anotar: (x) => S.anotar(typeof x === "string" ? JSON.parse(x) : x), proyecto: (id) => abrirProyecto(id), preguntar: (t) => abrirConsulta(t), hoja: (m) => abrirHoja(m),
  leido: (id) => F.updateDoc(F.doc(db, "avisos", id), { leido: true }), sacarAviso: (id) => F.deleteDoc(F.doc(db, "alertas", id)).then(() => aviso("Aviso sacado.")),
  rutina: (id) => tildarRutina(id, !(hechosDelDia()[id] || {}).hecho),
  compra(x) { const [l, i] = x.split("|"), it = (misListas().find((q) => q.id === l) || { items: [] }).items.find((q) => q.id === i); if (it) return tildarCompra(l, i, !it.hecho); },
  sacarCompra: (x) => { abierta = ""; return Promise.resolve(sacarCompra(...x.split("|"))).then(() => aviso("Sacada de la lista.")); },
  compraCV: (x) => { const d = JSON.parse(x); return CV.Core.tildarCompra(d.a, d.t, d.si); },
  quitarCompradas: (id) => quitarCompradas(id), quitarCompradasCV: () => quitarCompradasCV().then(() => aviso("Quitadas de la lista.")),
  super: (id) => { abrirSuper(id); repintar(); }, balance: (c) => { abrirFichaBalance(c); S.ir("horas"); }, ajustes: () => { location.href = location.pathname + "?app=ajustes"; }, charla: () => { location.href = location.pathname + "?app=mensajes"; },
  pagarFijo: (k) => { const b = document.querySelector(`#v-plata [data-pagar="${CSS.escape(k)}"]`); if (b) { b.click(); setTimeout(() => { const f = $("form-fijo"); if (f) f.scrollIntoView({ block: "center" }); }, 60); } },
  fichaEntera: (id) => { E.solapa = "tareas"; E.abierta = "f:" + id; repintar(); },
  noche: (k) => S.ponerNoche(k), antes: () => S.apagar(), salir: () => { if (confirm("¿Salir de la cuenta en este teléfono?")) document.querySelector("#app [data-salir]").click(); },
  async tarea(x) {
    const { id, k, v } = JSON.parse(x), t = tareaDe(id), o = otro(); if (!t) return;
    if (k === "hecha") return S.app.hechaTarea(id).then((m) => { aviso(m); if (!leerRepite(t.repite)) S.volver(); });
    if (k === "reabrir") return cambiarTarea(id, { hecho: false });
    if (k === "limite") { await cambiarTarea(id, { limite: v || null }); const a = agendaUnida()["f:" + id]; if (a && a.dia && v) await guardarEnAgenda("f:" + id, { dia: v }); return; }
    if (k === "repite") { const [cada, unidad] = v.split(":"); return cambiarTarea(id, { repite: v ? leerRepite({ cada: Number(cada), unidad }) : null }); }
    if (k === "quien") {
      if (v === "yo") return cambiarTarea(id, { encargados: alternarEncargado(t, yo()) });
      if (v === "otro") { if ((t.encargados || []).includes(o.id)) return aviso(`Ya se ocupa ${corto(o.id)}.`); await cambiarTarea(id, { pedido: pedir(t, yo(), o.id, "") }); return aviso(`Se la pediste a ${corto(o.id)}.`); }
      return cambiarTarea(id, { encargados: [], pedido: null });
    }
    if (k === "avisar") return avisarmeDe("f:" + id, { dia: t.limite, hora: "", antes: 0, titulo: t.titulo, ...(v === "whatsapp" ? { tipo: "whatsapp" } : {}) }).then((m) => m && aviso(m));
    if (k === "empezar") return S.app.arrancarFamilia(t); if (k === "reloj") return cambiarTarea(id, { reloj: true });
    if (k === "borrar" && confirm(`¿Borrar «${t.titulo}»? Las horas ya registradas quedan.`)) { S.volver(); return F.deleteDoc(F.doc(db, "tareas", id)); }
  },
};
/* Los formularios de un renglón: { nombre: (texto, x) } */
export const MANDAR = {
  responder: (t, id) => { const d = decisiones().find((q) => q.id === id); return d && d.responde(t); },
  mensaje: (t) => F.addDoc(F.collection(db, "mensajes"), { de: yo(), nombre: String(E.miembro.nombre || "").slice(0, 40), dispositivo: "Timón", texto: t.slice(0, 2000), creadoEn: F.serverTimestamp() }),
  charlaCon: (t, uid) => mandarA(uid, t),
  rutina: (t, g) => agregarRutina(t, g), preguntar: (t) => abrirConsulta(t),
  compra: (t) => comprar(t),
  desResponder: (t, id) => contestar(id, { texto: t }).then(() => { aviso("Respondido. Sigue Claude."); repintar(); }), desComentar: (t, id) => agregarComentario(id, t).then(() => { aviso("Agregado."); repintar(); }),
  observar: async (t) => {
    const p = borrador().proyecto; if (!p || !desarrollo(p)) throw new Error("Falta elegir de qué es.");
    const r = await mandarObservacion(t); if (r) { aviso("Mandada. La respuesta aparece en este mismo lugar."); S.ir("desarrollo", { id: p }); }
  },
};
/** «Huevos, pan y leche» → tres cosas. Van de a una para que cada escritura toque sólo la suya. */
export async function comprar(t) { let l = compraElegida(); const ts = t.split(/\s*[,;\n]\s*|\s+y\s+(?=\S+$)/).map((q) => q.trim()).filter(Boolean); for (const q of l ? ts : [ts.join(", ")]) await agregarCompra(l, q.charAt(0).toUpperCase() + q.slice(1)); return ts.length; }
export const CAMPOS = {
  obsDe: (_, v) => { borrador().proyecto = v; }, obsFoto: (_, v, el) => { sumarFotos([...el.files]); if (document.activeElement) document.activeElement.blur(); repintar(); },
  cvDia: (x, v) => (esISO(v) ? HACER.cvMover(JSON.stringify({ x, d: v })) : null),
  cvNota: (x, v) => { notasCV[x] = v; },
  anotado: (x, v) => guardarTexto(x, v),
  limite: (id, v) => cambiarTarea(id, { limite: v || null }), detalle: (id, v) => cambiarTarea(id, { detalle: v.slice(0, 2000) }), tipo: (id, v) => (TIPOS[v] ? cambiarTarea(id, { tipo: v }) : null),
};
export const BUSCAR = { todo: (t) => { buscaTodo = t; }, tareas: (t) => { buscaTareas = t; } };
