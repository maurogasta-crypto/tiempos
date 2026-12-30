// ─────────────────────────────────────────────────────────────────────────────
// casaverde.js — Lo de Casa Verde, adentro de Timón. Sello: casaverde-7 (30-dic-2026: también se encarga otra persona) · casaverde-6 (27-dic-2026: los mismos lugares para anotar, y una carpeta no se marca) · casaverde-5 (27-dic-2026: por lugar, y lo hecho antes de tiempo) · casaverde-4 (26-dic-2026: «Me encargo yo») · casaverde-3 (26-dic-2026: anotar para Casa Verde y cambiar el día desde acá) · casaverde-2 (23-dic-2026: el detalle de cada ítem, armado por Casa Verde) · casaverde-1.
// Mauro: «Timón tiene que coordinar y levantar todas las informaciones de Casa Verde también. Para el caso de los que tenemos la aplicación de
// Timón, la aplicación de Casa Verde es un accesorio, no se tienen que superponer las notificaciones, ya que Timón trae los pendientes».
//
// Tres cosas, todas por su contrato (conector-1.js, grupo `Dia`); el dato vive allá y no se copia:
//   · los PENDIENTES del día (y los pedidos de una persona a otra) son renglones de «Hoy», del widget y de Todas las tareas;
//   · lo que ESPERA a alguien (consultas, cambios de reservas, cuentas por pagar…) se muestra con su enlace;
//   · los AVISOS los da Timón: los deja en `alertas/` siete días por adelante (suenan con la app cerrada) y le dice a Casa Verde hasta qué día.
//     Con eso la app de Casa Verde de esa persona se calla; si nadie abre Timón en una semana, vuelve a avisar ella.
//
// El tilde pasa por una COLA (`familia/casaverde`): marcar hecho allá abre una sesión y cierra un ciclo, y no se deshace. Se anota acá al instante
// y se escribe en Casa Verde a los segundos, así «Deshacer» deshace de verdad, y el widget —que sólo puede escribir en esta base— usa la misma.
// ─────────────────────────────────────────────────────────────────────────────
import { db, F, CV } from "./firebase-init.js";
import { sumarDias, itemsDeCasaVerde, itemsPorLugar, itemDeActividad, alertasDeCasaVerde, cambiosDeAlertas, claveCola } from "./nucleo.js";
import { E, aviso, ganchos, repintar, explicar } from "./estado.js";

const ESPERA = 7000, DIAS = 7;
const doc = () => F.doc(db, "familia", "casaverde");
export const hayDia = () => !!(CV && CV.Dia && E.cv && E.cvTodas);
const enCamino = new Set();   // lo que ya salió de la cola y todavía no volvió de Casa Verde
const cola = () => ({ ...(E.cvCola || {}), ...Object.fromEntries([...enCamino].map((id) => ["c" + id, { id }])) });
const hastaEl = (hasta) => (hayDia() ? itemsDeCasaVerde({ dia: CV.Dia, esEntrada: CV.Core.esLimpiezaEntrada, acts: E.cvTodas, pedidos: E.cvPedidos || [], uid: E.cv.uid, yo: E.yo.uid, hoy: E.hoy, hasta, cola: cola() }) : []);
/** Lo de hoy (y lo atrasado) que nadie contestó. */
export const deCasaVerde = () => hastaEl(E.hoy);
/** Lo de los días que siguen: para el widget, los avisos y la pantalla de Casa Verde. */
export const proximosCV = () => hastaEl(sumarDias(E.hoy, DIAS - 1)).filter((i) => i.dia > E.hoy);
/** Lo que no tiene día, o es para más adelante: sólo lo que se hace (una carpeta con cosas adentro no se tilda). */
export function sueltasCV() {
  if (!hayDia()) return [];
  const van = new Set(Object.values(cola()).map((v) => v && v.id)), conDia = new Set(hastaEl(sumarDias(E.hoy, DIAS - 1)).map((i) => i.cvId)), acts = E.cvActs || [], porId = Object.fromEntries(E.cvTodas.map((a) => [a.id, a]));
  return acts.filter((a) => !a.esCompra && !(a.recurrenciaDias > 0) && !conDia.has(a.id) && !van.has(a.id) && !esCarpetaCV(a.id) && !acts.some((b) => b.parentId === a.id)).map((a) => itemDeActividad({ ...a, dia: a.fechaVencimiento || "" }, porId, CV.Core.esLimpiezaEntrada, CV.Dia, E.cv.uid));
}
/* casaverde-5 (27-dic-2026, Mauro: «desde Timón, Flor quiere poder marcar las tareas desde esa interfaz»): los lugares y lo que se hizo antes de que
   tocara los dice Casa Verde (hoy-core); con un Casa Verde anterior, sale todo junto como antes. */
export function antesCV() {
  if (!hayDia() || !CV.Dia.antesDeTiempo) return [];
  const van = new Set(Object.values(cola()).map((v) => v && v.id)), porId = Object.fromEntries(E.cvTodas.map((a) => [a.id, a]));
  return CV.Dia.antesDeTiempo(E.cvTodas, E.cv.uid, E.hoy).filter((a) => !van.has(a.id)).map((a) => itemDeActividad(a, porId, CV.Core.esLimpiezaEntrada, CV.Dia, E.cv.uid));
}
/** Los renglones agrupados por lugar: [{ id, nombre, items }]. Los pedidos de una persona van primero. */
export const porLugarCV = (items) => (hayDia() ? itemsPorLugar(items, CV.Dia, E.cvTodas, E.cv.uid) : []);
/** Una carpeta con cosas sin terminar no se da por hecha: escondería lo de adentro. */
export const esCarpetaCV = (id) => !!(hayDia() && CV.Dia.tieneAdentro && CV.Dia.tieneAdentro(id, E.cvTodas));
export function itemCV(id) {
  if (!hayDia()) return null;
  return [...hastaEl(sumarDias(E.hoy, DIAS - 1)), ...antesCV(), ...sueltasCV()].find((i) => i.id === id) || null;
}
export const contestadasCV = () => (hayDia() ? CV.Dia.respondidas(E.cvTodas, E.cv.uid, E.hoy).map((a) => ({ id: a.id, titulo: a.titulo, texto: CV.Dia.textoRespuesta(a.respuestaDia) })) : []);
/* casaverde-2 (23-dic-2026): lo que se sabe de cada ítem lo arma Casa Verde (`Detalle` de su contrato) y acá se muestra tal cual, así las dos dicen lo mismo. */
const opcionesCV = () => ({ porId: Object.fromEntries((E.cvTodas || []).map((a) => [a.id, a])), cabanas: E.cvCabanas || {}, nombres: E.cvNombres || {}, hoy: E.hoy });
const actCV = (id) => (E.cvTodas || []).find((a) => a.id === id);
const hayDetalle = () => !!(CV && CV.Detalle);
export const datosCV = (id) => (hayDetalle() ? CV.Detalle.datosDe(actCV(id), opcionesCV()) : []);
export const textoCV = (id) => (hayDetalle() ? CV.Detalle.textoDe(actCV(id)) : String((actCV(id) || {}).detalle || ""));
export const datosCompraCV = (id, t) => { const a = actCV(id); return hayDetalle() && a ? CV.Detalle.datosDeCompra(a, t, CV.Core.itemsDeCompra(a), opcionesCV()) : []; };
export const notaCompraCV = (id, t) => (hayDetalle() ? CV.Detalle.notaDeCompra(actCV(id), t) : "");
export const datosReservaCV = (id) => (hayDetalle() ? CV.Detalle.datosDeReserva((E.cvReservas || []).find((r) => r.id === id), opcionesCV()) : []);
/** Lo que se escribe en la flechita queda en Casa Verde, donde lo ve el equipo. */
export const puedeAnotarCV = () => !!(CV && CV.Core && CV.Core.anotarDetalle);
export const anotarCV = (id, v) => CV.Core.anotarDetalle(id, v);
export const anotarCompraCV = (id, t, v) => CV.Core.anotarCompra(id, t, v);

/* casaverde-3 (26-dic-2026, Mauro: «que las herramientas puedan trabajar integradas porque algunos prefieren sólo Casa Verde pero yo busco que en el
   fondo todo se integre en Timón»): una tarea se anota y se mueve desde acá y vive allá, así la ve el equipo entero, tenga o no tenga Timón. */
export const puedeCrearCV = () => !!(hayDia() && CV.Core.crear);
/** Los lugares de Casa Verde donde puede ir una tarea nueva: las carpetas abiertas, también las de adentro de Mantenimiento (Patio, Piscina…). Primero Mantenimiento,
 *  donde cae lo suelto, y lo suyo; después el resto. Una carpeta que sólo tiene compras no es un lugar. */
export function gruposCV() {
  const acts = E.cvActs || [], M = "proj-mantenimiento", peso = (a) => (a.id === M ? 0 : a.parentId === M ? 1 : 2);
  const carpeta = (a) => { const h = acts.filter((b) => b.parentId === a.id); return h.length ? h.some((b) => !b.esCompra) : a.id.startsWith("proj-") || (!a.parentId && !(CV.Dia && CV.Dia.tieneAdentro)); };
  return acts.filter((a) => !a.esCompra && !a.reservaId && !(Number(a.recurrenciaDias) > 0) && carpeta(a)).sort((a, b) => peso(a) - peso(b) || String(a.titulo).localeCompare(String(b.titulo)))
    .map((a) => ({ id: a.id, nombre: String(a.titulo || "").replace(/\s*casa\s*verde(\s*canas)?\s*/i, " ").replace(/ de\s*$/, "").trim() }));
}
export const crearCV = (x) => { const g = x.parentId || (gruposCV()[0] || {}).id; return CV.Core.crear(E.cv, { ...x, parentId: g, orden: (E.cvTodas || []).filter((a) => a.parentId === g).length }); };
export const puedeMoverCV = (id) => !!(CV && CV.Core && CV.Core.cambiarDia && CV.Core.sePuedeMover(actCV(id)));
export const moverCV = (id, dia) => CV.Core.cambiarDia(id, dia);
/* casaverde-4 (26-dic-2026, Mauro: «que cada uno pueda elegir de qué tareas quiere hacerse cargo… pero cualquiera en cualquier momento puede realizarla o
   puede decir si alguien más la hizo»): queda en la actividad, allá, y lo ve el equipo entero.
   casaverde-7 (30-dic-2026, Mauro: «cualquiera puede asumir cualquier tarea de la casa y decir que se encarga él y otra persona»): también se anota a otro. */
export const puedeEncargarseCV = () => !!(hayDia() && CV.Core.encargarse && CV.Dia.meEncargo);
export const meEncargoCV = (id) => puedeEncargarseCV() && CV.Dia.meEncargo(actCV(id), E.cv.uid);
export const encargarmeCV = (id, si) => CV.Core.encargarse(id, E.cv, si);
export const seEncargaCV = (id, uid) => puedeEncargarseCV() && CV.Dia.meEncargo(actCV(id), uid);
export const encargarCV = (id, persona, si) => CV.Core.encargarse(id, persona, si);
export const seRepiteCV = (id) => Number((actCV(id) || {}).recurrenciaDias) > 0;
/** Lo que Casa Verde espera ESE día (la Semana). Hoy incluye lo atrasado, como en «Hoy». */
export const delDiaCV = (d) => (d < E.hoy ? [] : hastaEl(d).filter((i) => (d === E.hoy ? i.dia <= d : i.dia === d)));

export const puedeEsperarCV = (it) => { const a = (E.cvTodas || []).find((x) => x.id === it.cvId); return !!a && CV.Dia.puedeEsperar(a, E.hoy); };

/* ── Contestar ── */
const claveDe = (it) => claveCola(E.yo.uid, it.pedido ? "pedido:" + it.pedido : it.cvId);
/** `estado`: hecha · no-hace-falta · manana. Vuelve sola a la lista si se deshace antes de que se escriba allá. */
export function responderCV(it, estado, { quien = null, texto = "" } = {}) {
  if (it.control && estado === "hecha") return Promise.reject(new Error("antes hay que contar el inventario, en Casa Verde"));
  const v = { id: it.pedido ? "pedido:" + it.pedido : it.cvId, uid: E.yo.uid, dia: E.hoy, de: it.dia || "", ms: Date.now(), estado, quien, texto: String(texto || "").slice(0, 200) };
  return F.setDoc(doc(), { [claveDe(it)]: v }, { merge: true });
}
export const deshacerCV = (it) => F.setDoc(doc(), { [claveDe(it)]: null }, { merge: true });

let tCola = null, escribiendo = false;
/** Escribe en Casa Verde lo que ya esperó. La saca de la cola en una transacción: con dos teléfonos abiertos, la escribe uno solo. */
export function atenderCola() {
  clearTimeout(tCola);
  if (!hayDia() || escribiendo) return;
  const mias = Object.entries(E.cvCola || {}).filter(([, v]) => v && v.uid === E.yo.uid);
  if (!mias.length) return;
  tCola = setTimeout(escribirCola, Math.max(0, Math.min(...mias.map(([, v]) => (v.ms || 0) + ESPERA - Date.now()))));
}
async function escribirCola() {
  if (!hayDia() || escribiendo) return;
  escribiendo = true;
  let sinRed = false;
  for (const [k, v] of Object.entries(E.cvCola || {})) {
    if (!v || v.uid !== E.yo.uid || (v.ms || 0) + ESPERA > Date.now() + 50) continue;
    let mia = null;
    try { mia = await F.runTransaction(db, async (tx) => { const d = await tx.get(doc()), x = d.exists() ? d.data()[k] : null; if (x) tx.update(doc(), { [k]: F.deleteField() }); return x || null; }); }
    catch { sinRed = true; continue; }   // sin señal queda en la cola: se escribe al volver
    if (!mia) continue;
    enCamino.add(mia.id);
    try {
      if (mia.id.startsWith("pedido:")) await CV.Dia.marcarPedido(mia.id.slice(7), E.cv.uid, "hecho");
      else {
        const a = E.cvTodas.find((x) => x.id === mia.id);
        // Si alguien la contestó antes no se marca de nuevo: la que se repite tiene que seguir en la fecha que se tildó (`de`), no en su próxima vez.
        const sigue = a && !a.hecho && (!(a.recurrenciaDias > 0) || CV.Dia.sinResponder(E.cvTodas, E.cv.uid, sumarDias(E.hoy, 400)).some((x) => x.id === a.id && x.dia === mia.de));
        if (sigue) { const r = await CV.Core.responderDia(mia.id, E.cv, { estado: mia.estado || "hecha", ...(mia.quien ? { quien: mia.quien } : {}), texto: mia.texto || "" }); if (r && r.controlSalida) aviso("Listo. En Casa Verde se abrió el control de salida."); }
      }
    } catch (e) { aviso("No se pudo anotar en Casa Verde: " + explicar(e), true); }
    setTimeout(() => { enCamino.delete(mia.id); alCambiarCV(); }, 2500);   // hasta que Casa Verde conteste con el cambio
  }
  escribiendo = false;
  if (sinRed) tCola = setTimeout(atenderCola, 30000); else atenderCola();
}

/* ── Los avisos: uno solo, el de Timón ── */
const enApp = () => /PizarraApp\//.test(navigator.userAgent);
let tAvisos = null, guardando = false;
export function programarAvisosCV() {
  clearTimeout(tAvisos);
  tAvisos = setTimeout(async () => {
    // Sólo si el teléfono tiene la app de Timón: una página no suena. Desde la computadora se corrigen los que la app ya dejó.
    if (!hayDia() || !E.alertasCV || guardando || !(enApp() || (E.cvTimon && E.cvTimon.hasta >= E.hoy))) return;
    guardando = true;
    try {
      const quiero = alertasDeCasaVerde({ items: hastaEl(sumarDias(E.hoy, DIAS - 1)), recorridos: CV.Dia.agendaPara(E.cvRecorridos || [], E.cv.uid), horas: CV.Dia.HORAS, uid: E.yo.uid, hoy: E.hoy, dias: DIAS });
      const { poner, sacar } = cambiosDeAlertas(quiero, E.alertasCV, E.hoy, new Date().toTimeString().slice(0, 5));
      if (poner.length || sacar.length) {
        const b = F.writeBatch(db);
        for (const { id, ...x } of poner) b.set(F.doc(db, "alertas", id), { ...x, creadoEn: F.serverTimestamp() });
        for (const id of sacar) b.delete(F.doc(db, "alertas", id));
        await b.commit();
      }
      // Recién con los avisos guardados se le dice a Casa Verde que se calle: nunca queda un día sin aviso.
      const hasta = sumarDias(E.hoy, DIAS - 1);
      if (enApp() && (E.cvTimon || {}).hasta !== hasta) await CV.Dia.avisosPorTimon(E.cv.uid, hasta);
    } catch (e) { console.warn("avisos de Casa Verde", e); }
    guardando = false;
  }, 4000);
}

/* ── Lo que espera a alguien ── */
let traido = 0;
export function traerEsperanCV(ya = false) {
  if (!hayDia() || (!ya && Date.now() - traido < 10 * 60000)) return;
  traido = Date.now();
  CV.Dia.pendientes({ uid: E.cv.uid, rol: E.cvPerfil.rol, permisos: E.cvPerfil.permisos }, E.hoy).then((l) => { E.cvEsperan = l; repintar(); }).catch(() => { traido = 0; });
}

/** Cambió algo de Casa Verde: se rearma el widget, los avisos y la cola. */
export function alCambiarCV() {
  if (!E.yo) return;
  atenderCola(); programarAvisosCV(); traerEsperanCV();
  if (ganchos.publicarHoy) ganchos.publicarHoy();
  repintar();
}
/** Lo que se escucha allá con su sesión, además de las actividades y las reservas. */
export function escucharCV() {
  const M = CV.mod, l = (s) => s.docs.map((d) => ({ ...d.data(), id: d.id }));
  M.onSnapshot(M.collection(M.db, "pedidos"), (s) => { E.cvPedidos = l(s); alCambiarCV(); }, () => {});
  M.onSnapshot(M.collection(M.db, "recorridos"), (s) => { E.cvRecorridos = l(s); alCambiarCV(); }, () => {});
}
/** La cola vive en esta base. Tiene que existir: el widget escribe sólo sobre un documento que ya está. */
export function escucharCola() {
  F.onSnapshot(doc(), (d) => {
    if (!d.exists() && !(d.metadata && d.metadata.fromCache)) F.setDoc(doc(), { creadoEn: F.serverTimestamp() }, { merge: true }).catch(() => {});
    E.cvCola = d.exists() ? d.data() : {}; alCambiarCV();
  }, () => {});
}
/** Una tarea de Timón que en realidad es del equipo: se crea allá y acá queda cerrada (no se borra), diciendo a dónde fue. No es un «hecha»: por eso no pasa por `cuerpoHecha`. */
export async function pasarACV(t) {
  const nueva = await crearCV({ titulo: t.titulo, detalle: t.detalle || "", dia: t.limite || "" });
  await F.updateDoc(F.doc(db, "tareas", t.id), { hecho: true, hechoPor: E.yo.uid, pasadaA: "cv:" + nueva, actualizadoEn: F.serverTimestamp() });
}
