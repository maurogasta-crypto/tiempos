// ─────────────────────────────────────────────────────────────────────────────
// simple-nucleo.js — Las cuentas del Timón simple, sin pantalla ni base.
// Sello: simple-nucleo-4 (31-dic-2026: porChat y comienzo) · simple-nucleo-3 (26-dic-2026: EN_CASA, SOLO_FAMILIA y todoPara) · simple-nucleo-2 (23-dic-2026). Mauro: «Timón no es muy atractivo ni claro aún, trae muchas
//   herramientas y es compleja de comprender» → la maqueta «Timón más simple» → «Hazlo en la app, desarrolla la
//   app completa, simplificada de Timón, con todas las propuestas que has mostrado en la maqueta».
// Acá vive lo que se puede probar solo (pruebas.mjs): cómo se lee lo que se anota, qué es lo próximo, el mes de
// la plata, los turnos de los chicos dichos en palabras, las tareas por tema y el buscador. `simple.js` dibuja.
// Las reglas de siempre siguen en `nucleo.js`: esto las usa, no las copia.
// ─────────────────────────────────────────────────────────────────────────────
import { CATEGORIAS, MONEDAS, MESES, DIAS, sumarDias, arbol, tipoHeredado, TIPOS, leerRepite, textoRepite, pasaFiltroQuien } from "./nucleo.js";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const sinTildes = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Un texto escrito por una persona, con sus direcciones (http/https) que se tocan. Todo lo demás va escapado. */
export function conEnlaces(texto, esc) {
  return String(texto || "").split(/(https?:\/\/[^\s<>"']+)/).map((p, i) => {
    if (i % 2 === 0) return esc(p);
    const fin = (p.match(/[.,;:!?)\]]+$/) || [""])[0], url = p.slice(0, p.length - fin.length);
    return `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>${esc(fin)}`;
  }).join("");
}
export const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;

/* ── Los días, en palabras ── */
export function diaEnPalabras(iso, hoy) {
  if (!ISO.test(String(iso || ""))) return "";
  if (iso === hoy) return "Hoy";
  if (iso === sumarDias(hoy, 1)) return "Mañana";
  if (iso === sumarDias(hoy, -1)) return "Ayer";
  const d = new Date(iso + "T12:00"), n = Number(iso.slice(8));
  if (iso > hoy && iso <= sumarDias(hoy, 6)) return `${mayus(DIAS[d.getDay()])} ${n}`;
  return `${n} de ${MESES[d.getMonth()].toLowerCase()}${iso.slice(0, 4) === hoy.slice(0, 4) ? "" : " de " + iso.slice(0, 4)}`;
}
export function tituloDeSemana(dias) {
  const a = dias[0], b = dias[dias.length - 1], m = (x) => MESES[Number(x.slice(5, 7)) - 1].toLowerCase(), n = (x) => Number(x.slice(8));
  return a.slice(0, 7) === b.slice(0, 7) ? `Del ${n(a)} al ${n(b)} de ${m(b)}` : `Del ${n(a)} de ${m(a)} al ${n(b)} de ${m(b)}`;
}

/* ── ＋ Anotar: leer lo escrito ── */
/** «Dentista de Ana, 15:00» → { titulo: "Dentista de Ana", hora: "15:00" }. Sólo una hora clara; si no, sin hora. */
export function leerConHora(texto) {
  const t = String(texto || "").trim();
  const m = t.match(/(?:^|[\s,])(?:a\s+las?\s+)?([01]?\d|2[0-3])[:.]([0-5]\d)(?:\s*(?:hs?|horas?))?(?=$|[\s,.;])/i)
    || t.match(/(?:^|[\s,])a\s+las?\s+([01]?\d|2[0-3])()(?:\s*(?:hs?|horas?))?(?=$|[\s,.;])/i)
    || t.match(/(?:^|[\s,])([01]?\d|2[0-3])()\s*(?:hs|horas|h)(?=$|[\s,.;])/i);
  if (!m) return { titulo: t, hora: "" };
  const titulo = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").replace(/^[\s,.;]+|[\s,.;]+$/g, "").trim();
  return { titulo: titulo || t, hora: `${m[1].padStart(2, "0")}:${m[2] || "00"}` };
}
const PALABRA_MONEDA = [["UYU", /\b(pesos?|uyu)\b|\$u/i], ["BRL", /\b(reales?|brl)\b|r\$/i], ["USD", /\b(dolares?|dólares?|usd)\b|u\$s|us\$/i]];
/** «850 en la panadería» → { monto: 850, moneda: "", que: "Panadería" }. La moneda sale vacía si no la dice: no se adivina. */
export function leerGastoEscrito(texto) {
  const t = String(texto || "").trim();
  const m = t.match(/\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?/);
  if (!m) return { monto: 0, moneda: "", que: mayus(t) };
  let n = m[0].replace(/\s/g, "");
  n = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(n) ? n.replace(/\./g, "").replace(",", ".") : n.replace(",", ".");
  const moneda = (PALABRA_MONEDA.find(([, re]) => re.test(t)) || [""])[0];
  let que = t.slice(0, m.index) + " " + t.slice(m.index + m[0].length);
  que = que.replace(/u\$s|us\$|r\$|\$u|\$/gi, " ").replace(/\b(pesos?|reales?|d[oó]lares?|uyu|brl|usd)\b/gi, " ").replace(/\s+/g, " ").trim();
  for (let i = 0; i < 3; i++) que = que.replace(/^(de|en|el|la|los|las|un|una|por|para|al|del)\s+/i, "").replace(/\s+(de|en|por|a)$/i, "");
  return { monto: Math.round(Number(n) * 100) / 100, moneda, que: mayus(que.replace(/^[\s,.;:]+|[\s,.;:]+$/g, "")) };
}
const PISTAS = [["comida", /panader|super|almacen|verdul|carnic|feria|comida|pizza|restaur|cafe|merienda|mercado|helad/], ["combustible", /nafta|gasoil|combust|estacion de serv/],
  ["transporte", /uber|taxi|omnibus|bus|peaje|estacionam|boleto|pasaje/], ["salud", /farmacia|medic|dentist|remedio|psicolog|mutualista|doctor/],
  ["actividades", /natacion|futbol|danza|clase|deporte|kung|basquet/], ["chicos", /escuela|cuaderno|utiles|juguete|panal|ropa de los/],
  ["casa", /luz|agua|internet|gas\b|alquiler|limpieza|telefono|ute|ose|antel|celesc/], ["repuestos", /taller|service|repuesto|cubierta|aceite/],
  ["materiales", /ferreter|pintura|madera|material|barraca/], ["impuestos", /impuesto|patente|contribucion|darf|tasa/], ["suscripciones", /netflix|spotify|google|apple|suscrip/]];
/** La categoría que se PROPONE: la de la última vez que se gastó en lo mismo; si no, una pista en las palabras; si no, ninguna. */
export function categoriaProbable(que, movs) {
  const q = sinTildes(que); if (q.length < 3) return "";
  const clave = q.split(/\s+/).filter((w) => w.length > 2)[0] || q;
  const antes = (movs || []).filter((m) => m && CATEGORIAS[m.categoria] && CATEGORIAS[m.categoria].tipo === "salio" && sinTildes(m.comercio || m.detalle).includes(clave))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))[0];
  if (antes) return antes.categoria;
  const p = PISTAS.find(([, re]) => re.test(q));
  return p && CATEGORIAS[p[0]] ? p[0] : "";
}
/** La moneda que se propone al anotar: la que más se usó en los últimos gastos de esa persona. */
export function monedaHabitual(movs, uid) {
  const ult = (movs || []).filter((m) => m && MONEDAS.includes(m.moneda) && (!uid || m.creadoPor === uid || m.uid === uid)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 10);
  const n = {}; for (const m of ult) n[m.moneda] = (n[m.moneda] || 0) + 1;
  return (Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ["UYU"])[0];
}

/* ── Lo próximo de hoy ── */
/** De las piezas del día (con hora), la que viene: la primera que no terminó. Sin hora no es «lo próximo». */
export function loProximo(piezas, ahora) {
  const fin = (p) => (/^\d{2}:\d{2}$/.test(p.hasta || "") && p.hasta > p.hora ? p.hasta : p.hora);
  return (piezas || []).filter((p) => /^\d{2}:\d{2}$/.test(p.hora || "") && fin(p) >= ahora).sort((a, b) => a.hora.localeCompare(b.hora))[0] || null;
}

/* ── Los chicos: con quién, dicho en tramos ── */
/** { iso: { uid: [chicos] } } → tramos seguidos con la misma gente: [{ desde, hasta, uids }]. */
export function tramosDe(dias, conQuien) {
  const out = [];
  for (const d of dias) {
    const uids = Object.entries(conQuien(d) || {}).filter(([, ns]) => ns && ns.length).map(([u]) => u).sort(), k = uids.join("+"), u = out[out.length - 1];
    if (u && u.k === k) u.hasta = d; else out.push({ k, uids, desde: d, hasta: d });
  }
  return out;
}
/** «Hasta el viernes 25», «Sábado 26», «Del 28 al 31». */
export function textoTramo(t, hoy) {
  const n = (x) => Number(x.slice(8)), w = (x) => DIAS[new Date(x + "T12:00").getDay()];
  if (t.desde === t.hasta) return t.desde === hoy ? "Hoy" : `${mayus(w(t.desde))} ${n(t.desde)}`;
  if (t.desde === hoy) return `Hasta el ${w(t.hasta)} ${n(t.hasta)}`;
  return `${mayus(w(t.desde))} ${n(t.desde)} a ${w(t.hasta)} ${n(t.hasta)}`;
}

/* ── La plata del mes ── */
export const SIGNO = { UYU: "$ ", BRL: "R$ ", USD: "US$ " };
export const NOMBRE_MONEDA = { UYU: "Pesos", BRL: "Reales", USD: "Dólares" };
export const plata = (n, moneda) => (SIGNO[moneda] || "") + Math.round(Math.abs(Number(n) || 0)).toLocaleString("es-UY").replace(/\u00a0/g, ".");
/** El nombre corto de una categoría, para una lista: «Comida», «Vehículos». */
export const temaCorto = (k) => ((CATEGORIAS[k] || {}).nombre || k).replace(/\s*\(.*$/, "").replace(/ y (supermercado|servicios|tasas|taller|herramientas|mano de obra|subarriendos)$/, "").replace(/^Actividades de los chicos$/, "Actividades");
/** El mes de UNA moneda (nunca se suman dos): lo que entró, lo que salió, lo que queda y en qué se fue. */
export function mesDePlata(movs, mes, moneda) {
  let entro = 0, salio = 0; const cat = {};
  for (const m of movs || []) {
    const c = m && CATEGORIAS[m.categoria], v = m && Number(m.monto);
    if (!c || !(v > 0) || m.moneda !== moneda || String(m.fecha || "").slice(0, 7) !== mes) continue;
    if (c.tipo === "entro") entro += v; else { salio += v; cat[m.categoria] = (cat[m.categoria] || 0) + v; }
  }
  const orden = Object.entries(cat).sort((a, b) => b[1] - a[1]), max = orden.length ? orden[0][1] : 1;
  return { entro, salio, queda: entro - salio, rotulo: entro >= salio ? "Quedan" : "Salieron de lo guardado",
    ancho: entro || salio ? Math.min(100, Math.round(salio / Math.max(entro, salio) * 100)) : 0,
    temas: orden.map(([k, v]) => ({ k, nombre: temaCorto(k), monto: v, ancho: Math.max(2, Math.round(v / max * 100)) })) };
}
export const monedasDe = (movs, mes) => MONEDAS.filter((x) => (movs || []).some((m) => m && m.moneda === x && String(m.fecha || "").slice(0, 7) === mes && CATEGORIAS[m.categoria]));
/** El promedio por mes de una serie de 12: sólo meses CERRADOS (el que corre no) y con gasto. */
export function promedioPorMes(serie, hoy) {
  const cerrados = (serie || []).filter((x) => x.mes < hoy.slice(0, 7) && x.salio > 0);
  return cerrados.length ? { promedio: cerrados.reduce((t, x) => t + x.salio, 0) / cerrados.length, meses: cerrados.length } : { promedio: 0, meses: 0 };
}

/* ── Las tareas, por tema ── */
export const TEMAS = { casa: "Casa", ninos: "Chicos", mantenimiento: "Mantenimiento", produccion: "Trabajo", personal: "Lo mío" };
/** Las que se HACEN (sin otra abierta adentro), agrupadas; vencidas primero, después por fecha, sin fecha al final. */
export function tareasPorTema(tareas, { filtro = "todo", yo, otro, hoy, buscar = "" } = {}) {
  const { porId } = arbol(tareas || []), conHija = new Set((tareas || []).filter((t) => !t.hecho && t.parentId).map((t) => t.parentId)), q = sinTildes(buscar), g = {};
  for (const t of tareas || []) {
    if (t.hecho || conHija.has(t.id) || (t.alcance === "personal" && t.duenio !== yo) || !pasaFiltroQuien({ t }, filtro, yo, otro)) continue;
    const padre = t.parentId && porId[t.parentId] ? porId[t.parentId].titulo : "";
    if (q && !sinTildes(t.titulo + " " + padre).includes(q)) continue;
    (g[tipoHeredado(t, porId)] = g[tipoHeredado(t, porId)] || []).push({ t, padre, vencida: ISO.test(t.limite || "") && t.limite < hoy });
  }
  return Object.keys(TEMAS).filter((k) => g[k] && TIPOS[k]).map((k) => ({ k, nombre: TEMAS[k], tareas: g[k].sort((a, b) =>
    String(a.t.limite || "9999").localeCompare(String(b.t.limite || "9999")) || String(a.t.titulo).localeCompare(String(b.t.titulo))) }));
}
/** «Se venció ayer», «Hoy · cada semana», «Sin fecha». */
export function subDeTarea(t, hoy, padre = "") {
  const con = ISO.test(t.limite || ""), rep = leerRepite(t.repite);
  const cuando = !con ? "" : t.limite < hoy ? "Se venció " + (t.limite === sumarDias(hoy, -1) ? "ayer" : "el " + diaEnPalabras(t.limite, hoy).toLowerCase()) : diaEnPalabras(t.limite, hoy);
  return { texto: [cuando || (rep ? "" : "Sin fecha"), rep ? textoRepite(rep) : "", padre].filter(Boolean).join(" · "), mal: con && t.limite < hoy };
}

/* ── El buscador de «Todo» ── */
export function filtrarTodo(grupos, texto) {
  const q = sinTildes(texto);
  return grupos.map((g) => ({ ...g, cosas: g.cosas.filter((c) => !q || q.split(/\s+/).every((w) => sinTildes([g.nombre, c.n, c.d, c.tambien].join(" ")).includes(w))) })).filter((g) => g.cosas.length);
}

/* ── De la pantalla de siempre a la nueva ── */
/** ¿De qué chicos habla lo escrito? Se busca por el nombre que está en la base (ninguno vive en el código). */
export const chicosNombrados = (texto, ninos) => { const w = sinTildes(texto).split(/[^a-z0-9ñ]+/); return (ninos || []).filter((n) => n && n.nombre && w.includes(sinTildes(n.nombre).split(/\s+/)[0])).map((n) => n.id); };
/* La casa aparte (app-65, 26-dic-2026): el mismo Timón para alguien que no es de la familia. Estas son las pantallas que tiene; las demás son de la
   familia (los chicos, la escuela, los acuerdos, la charla, los bancos que carga Claude). Una pantalla nueva entra en una de las dos listas: el banco lo exige. */
export const EN_CASA = ["hoy", "semana", "plata", "todo", "tareas", "tarea", "item", "ordenar", "pieza", "actividad", "agenda", "compras", "listas", "rutinas", "cotidianas", "ideas", "recordatorios",
  "movimientos", "resumenmes", "fijos", "presupuesto", "cuentas", "editarcuentas", "proyectos", "anio", "casaverde", "mei", "mensajes", "preguntar", "telefono", "conexiones", "decidir"];
export const SOLO_FAMILIA = ["mes", "chicos", "loacordado", "escuela", "puntos", "acuerdos", "horas", "bancos", "reparto", "global", "costo", "trimestre", "analisis", "propuestas", "lugares", "desarrollos", "desarrollo", "observar", "widget"];
/** Los grupos de «Todo» para quien está mirando: en una casa aparte, sólo sus pantallas; `sacar`, las que no le tocan (el MEI sin permiso). */
export const todoPara = (grupos, casa, sacar = []) => grupos.map((g) => ({ ...g, cosas: g.cosas.filter((c) => (!casa || EN_CASA.includes(c.p)) && !sacar.includes(c.p)).map((c) => (casa && c.casa ? { ...c, ...c.casa } : c)) })).filter((g) => g.cosas.length);
/** Un renglón por CHAT, no por aplicación (el de Timón trabaja varias): lo último que dijo y lo pendiente de todas las suyas. El que habló último, primero.
 *  Quien no es dueño del panel no recibe los chats: `sueltos` trae sus aplicaciones, como siempre. */
export function porChat(proyectos) {
  const m = new Map(), sueltos = [];
  for (const p of proyectos || []) {
    if (!p.chat) { sueltos.push(p); continue; }
    const c = m.get(p.chat.url) || m.set(p.chat.url, { url: p.chat.url, nombre: p.chat.nombre || p.nombre, ultimo: p.chat.ultimo || null, proyectos: [], esperan: 0, sigue: 0 }).get(p.chat.url);
    c.proyectos.push(p); c.esperan += p.esperan.length; c.sigue += p.sigue.length;
  }
  const f = (c) => (c.ultimo && c.ultimo.fecha) || "";
  return { chats: [...m.values()].sort((a, b) => f(b).localeCompare(f(a)) || a.nombre.localeCompare(b.nombre, "es")), sueltos };
}
/** El comienzo de un texto largo, cortado en una palabra; `corto` dice si quedó algo afuera. */
export function comienzo(texto, n = 200) {
  const t = String(texto || "").trim(); if (t.length <= n + 40) return { t, corto: false };
  const c = t.slice(0, n), i = c.lastIndexOf(" "); return { t: c.slice(0, i > n / 2 ? i : n).trimEnd() + "…", corto: true };
}
export const PANTALLA_DE_SOLAPA = { inicio: "hoy", agenda: "semana", tareas: "tareas", pizarra: "decidir", hoy: "rutinas", chicos: "chicos", plata: "plata", balance: "horas", conexiones: "conexiones" };
export const TIPO_AL_ANOTAR = { plata: "Gasto", movimientos: "Gasto", cuentas: "Gasto", fijos: "Gasto", anio: "Gasto", compras: "Compra", semana: "Actividad", chicos: "Actividad", mes: "Actividad" };
