// ─────────────────────────────────────────────────────────────────────────────
// desarrollos.js — lo pendiente de cada desarrollo con Claude, dentro de Timón. Sello: desarrollos-3 (31-dic-2026: sin señal no pide entrar de nuevo) · desarrollos-2 (26-dic-2026: no arranca en una casa aparte)
//
// Mauro, 26-dic-2026: «quisiera tener un resumen accesible de lo último que estamos teniendo pendiente en cada desarrollo como las
// pestañas de panel integradas en Timón, pero para los chats con Claude y que traiga directamente a cada chat lo que le corresponde
// cuando se haga una observación en cualquiera de las apps, siempre pudiendo cargar imágenes».
//
// Todo va por el CONTRATO del panel (`panelApi()` de firebase-init.js → `conector-1.js` de `datos`): acá no se conoce la forma de esa
// base ni se toca. Entra cada persona con SU cuenta del panel (Conexiones) y ve sus proyectos. Las pantallas están en
// simple-pantallas.js; esto guarda la sesión, el resumen y el borrador de la observación. Las fotos se suben al MANDAR, no al elegirlas.
// ─────────────────────────────────────────────────────────────────────────────

import { imagenNuestra } from "./nucleo.js";
import { panelApi } from "./firebase-init.js";
import { E, repintar } from "./estado.js";

const S = { estado: "nada", api: null, sesion: null, espera: "", r: null, error: "", dejar: null };
const escribiendo = () => { const a = document.activeElement; return !!(a && a.closest && a.closest("#s-cuerpo .des-ed") && /INPUT|SELECT|TEXTAREA/.test(a.tagName)); };
const pintar = () => { if (!escribiendo()) repintar(); };   // no se redibuja mientras se escribe: el próximo toque ya lo trae

export function arrancarDesarrollos() {
  if (S.estado !== "nada") return;
  S.estado = "cargando";
  panelApi().then((api) => {
    S.api = api;
    api.estado((u, x) => {
      S.sesion = u; S.espera = (x && x.mail) || ""; S.error = "";
      if (S.dejar) { S.dejar(); S.dejar = null; }
      if (!u && x && x.sinSenal) { S.estado = "error"; S.error = "No se pudo leer el panel. Suele ser falta de señal: volvé a abrir Timón cuando haya."; return pintar(); }
      if (!u) { S.estado = "sin-sesion"; S.r = null; return pintar(); }
      S.estado = "conectando"; pintar();
      S.dejar = S.api.escuchar((r) => { S.r = r; S.estado = "listo"; pintar(); }, () => { S.estado = "error"; S.error = "No se pudo leer el panel. Suele ser falta de señal."; pintar(); });
    });
  }).catch((e) => { S.estado = "error"; S.error = e.message; pintar(); setTimeout(() => { S.estado = "nada"; }, 20000); });
}
/** { estado, error, r }: `r` es el resumen del contrato (proyectos, y lo que espera a esta persona). */
export const verDesarrollos = () => { if (!E.casa) arrancarDesarrollos(); return { estado: S.r ? "listo" : S.estado, error: S.error, r: S.r }; };
export const desarrollo = (id) => { const v = verDesarrollos(); return (v.r && v.r.proyectos.find((p) => p.id === id)) || null; };
/** Cuántas respuestas suyas espera Claude; 0 si no está conectado. */
export const esperanRespuesta = () => { const v = verDesarrollos(); return v.r ? v.r.esperan : 0; };

export const sesionDesarrollos = () => { arrancarDesarrollos(); return !!S.sesion; };
export const esperaDesarrollos = () => { arrancarDesarrollos(); return S.espera; };
const conApi = async () => { arrancarDesarrollos(); if (!S.api) S.api = await panelApi(); return S.api; };
export const entrarDesarrollos = async (mail, clave) => { await conApi(); return S.api.entrar(mail, clave); };
export const registrarDesarrollos = async (mail, clave, nombre) => { await conApi(); return S.api.registrar(mail, clave, nombre); };
export const olvideDesarrollos = async (mail) => { await conApi(); return S.api.olvide(mail); };

export const contestar = (id, x) => S.api.responder(id, x);
export const agregarComentario = (id, t) => S.api.comentar(id, t);

/* ── La observación que se está armando ── */
let obs = { proyecto: "", desde: "", texto: "", urgente: false, fotos: [] }, mandando = false;
export const borrador = () => obs;
export const estaMandando = () => mandando;
export const maxFotos = () => ((S.api && S.api.limites) || { imagenes: 3 }).imagenes;
/** `imagenes`: las que ya subió «Compartir» de la app de Android (pizarra-100); sólo de nuestra cuenta, y se usan sin volver a subirlas. */
export function empezarObservacion(proyecto, desde = "", imagenes = [], texto = "") {
  if (proyecto) obs.proyecto = proyecto; obs.desde = desde; if (texto) obs.texto = texto;
  for (const u of imagenes) if (imagenNuestra(u) && obs.fotos.length < maxFotos()) obs.fotos.push({ archivo: u, ver: u });
}
export function sumarFotos(archivos) { for (const a of archivos) if (/^image\//.test(a.type) && obs.fotos.length < maxFotos()) obs.fotos.push({ archivo: a, ver: URL.createObjectURL(a) }); }
export function sacarFoto(i) { const [f] = obs.fotos.splice(i, 1); if (f) URL.revokeObjectURL(f.ver); }
export async function mandarObservacion(texto) {
  if (mandando) return null;
  mandando = true; pintar();
  try {
    const r = await S.api.observar({ proyecto: obs.proyecto, texto, archivos: obs.fotos.map((f) => f.archivo), urgente: obs.urgente, desde: obs.desde });
    obs.fotos.forEach((f) => URL.revokeObjectURL(f.ver)); obs = { proyecto: obs.proyecto, desde: "", texto: "", urgente: false, fotos: [] };
    return r;
  } finally { mandando = false; repintar(); }
}
