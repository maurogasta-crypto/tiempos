// ─────────────────────────────────────────────────────────────────────────────
// nucleo.js — Las cuentas de «tiempos», sin Firebase ni pantalla.
// Sello: nucleo-69 (30-dic-2026: lo que tomé yo va primero y lo que tomó otra persona, al final) · nucleo-68 (29-dic-2026: `firmaDeHoy`, para no volver a guardar un «Hoy» igual) · nucleo-67 (27-dic-2026: sin «mirar atrás» en una expresión, que un Safari viejo no abre) · nucleo-66 (27-dic-2026: lo que alguien te pide en Casa Verde también suena) · nucleo-65 (27-dic-2026: lo de Casa Verde, por lugar) · nucleo-64 (26-dic-2026: quién se encarga de cada tarea) · nucleo-63 (26-dic-2026: `continuacionDe`, quien sigue con otra reserva no entra ni sale) · nucleo-62 (24-dic-2026: «💬 Aviso por WhatsApp») · nucleo-61 (23-dic-2026: `de` en las compras, `reservaId` en lo de Casa Verde) · nucleo-60 (23-dic-2026: Casa Verde adentro de «Hoy», del widget y de los avisos) · nucleo-59 (23-dic-2026: escuelaComoItems con lo ya marcado en Timón y la ficha de cada uno) · nucleo-58 (23-dic-2026: cierreDeBusquedas —cerrar de un toque todas las exploraciones—). nucleo-57 (12-dic-2026: la categoría «Suscripciones y herramientas»). nucleo-56 (12-dic-2026: el país de un gasto —paisDeGasto: Uruguay, Brasil y Argentina, sin tocar las reglas—, el gasto mes por mes —serieMensual— y el costo por país y moneda —globalPorPais—, para la solapa «Global» de Plata). nucleo-55 (7-dic-2026: escuelaComoItems —lo de la escuela en el día del adulto que tiene a los chicos según el calendario, en «Hoy» y en el widget—). nucleo-54 (6-dic-2026: conReemplazos —una ficha se completa con otra propuesta que la reemplaza—, lo que PIDE cada lugar para participar —requisitosDe— y lo más cercano del otro tipo —cercanos—, en las exploraciones). nucleo-53 (6-dic-2026: deseos que PROPONE Claude —propuestas clase «deseo»— y la pantalla de una exploración, deseoDePropuesta y exploracion). nucleo-52 (1-dic-2026: agendaParaPuntos, la agenda de los chicos para Casa de Puntos). nucleo-51 (23-nov-2026: TAREAS QUE SE REPITEN —`repite`, proximaVez, cuerpoHecha: al tildarla, «Para cuándo» pasa a la próxima vez— y actividades de los chicos en VARIOS días de la semana —`dias`, diasDeEvento—). nucleo-50 (22-nov-2026: el widget «Hoy» también trae las tareas de siempre —su tilde va a `tareas/`—, y cada proyecto tiene su color suave, colorDeProyecto). nucleo-49 (20-nov-2026: tareasComoItems, «Hoy» muestra también las tareas de siempre sin copiarlas). nucleo-48 (19-nov-2026, ítems con proyecto: `proyecto` = id de una cuenta de Plata → Cuentas; itemsDeProyecto; el renglón de hoy/ lo nombra)
//
// Todo lo que decide algo vive acá, en funciones puras, para que el banco
// (`pruebas.mjs`) las corra con `node` a secas. La pantalla sólo las llama.
//
// ── LA REGLA, en palabras de Mauro (29-sep-2026) ─────────────────────────────
// «Hay que poder tener un control general de tiempo ocupado en producción o
// mantenimiento, eso es lo que nos involucra en el acceso al recurso. Luego un
// control del tiempo que pasamos cada uno haciéndonos cargo de los niños.
// Puede haber momentos compartidos. Todo eso tiene que registrarse para, al
// momento de repartir dinero, saber quién tiene menos tiempo liberado para
// actividades personales. Si yo paso mi tiempo trabajando y Florencia pasa
// con los niños, el costo de nuestra vida es neutro. Si quiero salir de
// vacaciones sólo tengo que haber generado un dinero extra del de
// mantenimiento para disponer personalmente; si no, obligo a la otra persona
// a generar y cuidar de la familia sin haber dejado un saldo favorable.»
//
// Traducido a cuentas:
//   carga de cada uno = producción + mantenimiento + chicos
//   (un rato con los chicos compartido cuenta para los DOS: ninguno está libre)
//
// nucleo-2 contaba a los chicos por la mitad; nucleo-3 lo corrige con sus
// palabras del 29-sep: «si declara estar a cargo de los chicos se cuenta
// como equiparable a producir… aunque haya estado haciendo otras cosas, ya
// estuvo produciendo». La cuenta fina del tiempo está en `balanceTiempo`,
// más abajo.
//   libre = lo que entró − gastos de mantenimiento − gastos de los chicos
//   a cada uno le toca libre × su carga / la suma de las cargas
//
// **Todavía NO se muestra en pantalla.** Está escrita y probada para que
// Mauro y Florencia la discutan con números; la pantalla del reparto viene
// después de que la acuerden.
// ─────────────────────────────────────────────────────────────────────────────

/* Los tipos de tiempo. `carga: true` es lo que cuenta para el reparto. */
export const TIPOS = {
  produccion:    { nombre: "Producción",    carga: true,  peso: 1,   color: "#d8a657" },
  mantenimiento: { nombre: "Mantenimiento", carga: true,  peso: 1,   color: "#7fb4bf" },
  ninos:         { nombre: "Chicos",        carga: true,  peso: 1,   color: "#c89bd8" },
  casa:          { nombre: "Casa y comida", carga: false, peso: 0,   color: "#8fbf7f" },
  personal:      { nombre: "Personal",      carga: false, peso: 0,   color: "#a8a49c" },
};
export const TIPO_CASA_VERDE = "produccion";

/* «Casa y comida» no está en la carga todavía, a propósito: Mauro nombró
   producción, mantenimiento y chicos. Si deciden sumarla, es cambiar un
   `false` por `true` acá, y el banco lo dice. */

export const esTipo = (t) => Object.prototype.hasOwnProperty.call(TIPOS, t);

/* Horas de una sesión, con el reloj de ahora si sigue corriendo. Nunca
   negativas: un reloj de teléfono atrasado no puede restar trabajo. */
export function horasDe(s, ahoraMs = Date.now()) {
  if (!s) return 0;
  if (s.estado === "en_curso" && Number.isFinite(s.inicioMs))
    return Math.max(0, (ahoraMs - s.inicioMs) / 3600000);
  const h = Number(s.horas);
  return Number.isFinite(h) && h > 0 ? h : 0;
}

/* Suma horas por persona y por tipo, en un rango [desdeMs, hastaMs).
   Una sesión cuenta en el rango si EMPEZÓ adentro: partirla a medianoche
   haría que un turno de noche apareciera en dos semanas. */
export function sumarPorTipo(sesiones, { desdeMs = -Infinity, hastaMs = Infinity, ahoraMs = Date.now() } = {}) {
  const out = {};
  for (const s of sesiones || []) {
    if (!s || !s.uid || !esTipo(s.tipo)) continue;
    if (!(s.inicioMs >= desdeMs && s.inicioMs < hastaMs)) continue;
    out[s.uid] = out[s.uid] || Object.fromEntries(Object.keys(TIPOS).map((t) => [t, 0]));
    out[s.uid][s.tipo] += horasDe(s, ahoraMs);
  }
  return out;
}

export const cargaDe = (porTipo) =>
  Object.entries(porTipo || {}).reduce((t, [k, h]) => t + (TIPOS[k] && TIPOS[k].carga ? h * TIPOS[k].peso : 0), 0);

/* El reparto de la plata libre, POR MONEDA — nunca se suman entre sí.
   `montos` = { BRL: {entro, mantenimiento, chicos}, UYU: {...} }
   `cargas` = { uidA: horas, uidB: horas }
   Devuelve { BRL: { libre, partes: {uidA, uidB} } }.
   Sin carga de nadie, no hay con qué repartir: mitad y mitad, y se avisa. */
export function repartir(montos, cargas) {
  const uids = Object.keys(cargas || {});
  const total = uids.reduce((t, u) => t + Math.max(0, cargas[u] || 0), 0);
  const out = {};
  for (const [moneda, m] of Object.entries(montos || {})) {
    const libre = (m.entro || 0) - (m.mantenimiento || 0) - (m.chicos || 0);
    const partes = {};
    for (const u of uids)
      partes[u] = total > 0 ? libre * Math.max(0, cargas[u] || 0) / total : libre / (uids.length || 1);
    out[moneda] = { libre, partes, sinCarga: total === 0 };
  }
  return out;
}

/* ── Las tareas ──────────────────────────────────────────────────────────────
   Un árbol, como en Casa Verde. El TIPO lo pone la raíz y lo heredan las
   hijas: una tarea no puede ser «chicos» si cuelga de «mantenimiento». */
export function tipoHeredado(tarea, porId) {
  let t = tarea, vueltas = 0;
  while (t && t.parentId && porId[t.parentId] && vueltas++ < 30) t = porId[t.parentId];
  return t && esTipo(t.tipo) ? t.tipo : "personal";
}

/* nucleo-36 (12-oct-2026, Mauro: «el reloj es sólo para las actividades
   monetarizadas, como la limpieza de la cabaña u otra que se indique, para
   poder repartir el dinero si trabaja más de una persona»). Una tarea de la
   familia lleva reloj si ella o algo de lo que cuelga lo pide (`reloj: true`):
   se marca una vez en el proyecto y vale para lo de adentro. Las de Casa
   Verde siempre lo llevan. */
export function conReloj(tarea, porId = {}) {
  let t = tarea, vueltas = 0;
  while (t && vueltas++ < 30) {
    if (t.reloj === true) return true;
    t = t.parentId ? porId[t.parentId] : null;
  }
  return false;
}

export function arbol(tareas) {
  const porId = Object.fromEntries((tareas || []).map((t) => [t.id, t]));
  const hijos = {};
  for (const t of tareas || []) {
    const p = t.parentId && porId[t.parentId] ? t.parentId : "";
    (hijos[p] = hijos[p] || []).push(t);
  }
  const orden = (a, b) => (a.orden ?? 0) - (b.orden ?? 0) || String(a.titulo).localeCompare(String(b.titulo));
  for (const k of Object.keys(hijos)) hijos[k].sort(orden);
  return { raices: hijos[""] || [], hijos, porId };
}

/* ── Un solo cronómetro ──────────────────────────────────────────────────────
   Pedido de Mauro: «usar sólo el cronómetro de nuestra app para actuar en
   Casa Verde». Hay dos bases y UN reloj por persona: el que esté corriendo
   —en cualquiera de las dos— bloquea arrancar otro. Casa Verde ya lo exige
   dentro de su base; esto lo extiende a las dos. */
export function quePuedoArrancar(enCursoCasaVerde, enCursoFamilia) {
  if (enCursoCasaVerde) return { puede: false, motivo: `Ya está corriendo «${enCursoCasaVerde.titulo || "una tarea"}» de Casa Verde. Frenala primero.` };
  if (enCursoFamilia) return { puede: false, motivo: `Ya está corriendo «${enCursoFamilia.titulo || "una tarea"}». Frenala primero.` };
  return { puede: true };
}

/* ¿Es ésta la tarea que está corriendo? (nucleo-7, tiempos:A1). Mauro, 1-oct:
   «es difícil identificar que inició, el botón del play no cambia». La fila
   que corre muestra ■ y queda recuadrada; las demás siguen con ▶. Casa Verde
   guarda la actividad en `actividadId`, la familia la tarea en `tareaId`. */
export function estaCorriendo(enCursoCasaVerde, enCursoFamilia, origen, id) {
  if (!id) return false;
  if (origen === "cv") return !!enCursoCasaVerde && enCursoCasaVerde.actividadId === id;
  if (origen === "f") return !!enCursoFamilia && enCursoFamilia.tareaId === id;
  return false;
}

/* Semana de lunes a domingo, en hora local. */
export function semanaDe(fechaMs = Date.now()) {
  const d = new Date(fechaMs);
  const dia = (d.getDay() + 6) % 7;             // lunes = 0
  const desde = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dia).getTime();
  return { desdeMs: desde, hastaMs: desde + 7 * 86400000 };
}

export const fmtHoras = (h) => {
  const m = Math.round((h || 0) * 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
};

export const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ═══════════════════════════════════════════════════════════════════════════
   nucleo-2 — la agenda, los chicos, lo cotidiano y la pizarra (29-sep-2026)
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── Fechas como texto «AAAA-MM-DD», en hora local ───────────────────────────
   Como en la agenda de Casa Verde: un día es un texto, no un instante. Así un
   día no cambia según el huso de quien lo mire. */
const dos = (n) => String(n).padStart(2, "0");
export const isoDe = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };
const fechaDe = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d, 12); };
export const sumarDias = (iso, n) => { const d = fechaDe(iso); d.setDate(d.getDate() + n); return isoDe(d.getTime()); };
export const diaSemana = (iso) => fechaDe(iso).getDay();          // 0 = domingo
export const lunesDe = (iso) => { const w = diaSemana(iso); return sumarDias(iso, w === 0 ? -6 : 1 - w); };
export const semanaISO = (lunes) => Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
export const esISO = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);

/* El mes como grilla de semanas enteras, de lunes a domingo: los días de
   afuera del mes se dibujan apagados, pero están (una semana partida no se lee). */
export function grillaDelMes(anio, mes0) {
  const primero = isoDe(new Date(anio, mes0, 1, 12).getTime());
  const ultimo = isoDe(new Date(anio, mes0 + 1, 0, 12).getTime());
  const out = [];
  for (let l = lunesDe(primero); l <= ultimo; l = sumarDias(l, 7)) out.push(semanaISO(l));
  return out;
}

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
                      "septiembre", "octubre", "noviembre", "diciembre"];

/* ── Con quién están los chicos cada día ─────────────────────────────────────
   Dos fuentes, y la de la fecha manda sobre la de la semana:
   · `patron`  — lo acordado para cada día de la semana: { "1": { uid: ["k1"] } }
   · `turnos`  — un día puntual que se cambió: { "2026-10-02": { uid: [...] } }
   Si el día puntual nombra a una persona, esa persona se toma de ahí aunque
   la lista esté vacía («ese día no los tengo» también es un acuerdo). */
export function chicosDelDia(iso, patron, turnos) {
  const base = (patron && patron[String(diaSemana(iso))]) || {};
  const cambio = (turnos && turnos[iso]) || {};
  const out = {};
  for (const uid of new Set([...Object.keys(base), ...Object.keys(cambio)])) {
    if (uid === "nota") continue;
    const lista = Object.prototype.hasOwnProperty.call(cambio, uid) ? cambio[uid] : base[uid];
    if (Array.isArray(lista) && lista.length) out[uid] = [...new Set(lista)];
  }
  return out;
}

/* nucleo-36 (12-oct-2026, Mauro: «el tiempo que cada uno pasa con los chicos
   se calcula en función de lo que se marca en el calendario de los chicos, no
   poniendo un reloj»). Días de `desde` (incluido) a `hasta` (sin incluir) en
   que cada uno tiene al menos un chico según el calendario, y cuántos de esos
   con todos. */
export function diasConChicos(desde, hasta, patron, turnos, totalNinos = 0) {
  const por = {};
  for (let d = desde, n = 0; d < hasta && n < 400; d = sumarDias(d, 1), n++) {
    for (const [uid, ns] of Object.entries(chicosDelDia(d, patron, turnos))) {
      const x = por[uid] || (por[uid] = { dias: 0, conTodos: 0 });
      x.dias++;
      if (totalNinos && ns.length >= totalNinos) x.conTodos++;
    }
  }
  return por;
}

/* La lista de las próximas: UN renglón de fecha por día, con sus actividades
   por hora (12-oct: antes cada actividad repetía su fecha). */
export function proximosPorDia(hoy, eventos, dias = 14) {
  const out = [];
  for (let i = 0; i < dias; i++) {
    const iso = sumarDias(hoy, i), del = eventosDelDia(iso, eventos);
    if (del.length) out.push([iso, del]);
  }
  return out;
}

/* nucleo-37 (12-oct-2026, Mauro: «la posibilidad de agregar una alarma desde
   esa ventana»): un aviso de una pieza de la agenda se guarda con CUÁNTO ANTES
   (`antes`, en minutos), así al mover la pieza el aviso se corre con ella.
   Sin hora de la pieza, a las 08:00 de ese día. Puede caer el día anterior. */
export const AVISO_ANTES = [[0, "a la hora"], [10, "10 min antes"], [30, "30 min antes"], [60, "1 h antes"], [120, "2 h antes"], [1440, "el día antes"]];
export function horaDelAviso(dia, hi, antes = 0) {
  if (!esISO(dia)) return null;
  if (!/^\d{2}:\d{2}$/.test(String(hi || ""))) return { dia, hora: "08:00" };
  const [h, m] = hi.split(":").map(Number);
  let min = h * 60 + m - (Number(antes) || 0), d = dia;
  while (min < 0) { min += 1440; d = sumarDias(d, -1); }
  return { dia: d, hora: `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}` };
}

/* nucleo-62 (24-dic-2026, Mauro: «avisos concretos e importantes con la categoría aviso por WhatsApp»): las tres clases de
   aviso. «whatsapp» se guarda como un recordatorio con `whatsapp: true` (la regla sólo conoce recordatorio y alarma): suena
   igual y, a su hora, el teléfono lo manda al WhatsApp de su dueño (`WhatsappPropio.kt` de `pizarra`, que anota `whatsappEn`
   = «día hora» y `whatsappMal`). Si la alerta se corre a otra hora, `whatsappEn` ya no coincide y vuelve a salir. */
export const camposDeAviso = (clase) => (clase === "whatsapp" ? { tipo: "recordatorio", whatsapp: true } : { tipo: clase === "alarma" ? "alarma" : "recordatorio" });
export const iconoDeAviso = (a) => (a.tipo === "alarma" ? "⏰" : "🔔") + (a.whatsapp === true ? "💬" : "");
export const nombreDeAviso = (a) => (a.tipo === "alarma" ? (a.whatsapp === true ? "⏰💬 Alarma y WhatsApp" : "⏰ Alarma") : a.whatsapp === true ? "💬 Aviso por WhatsApp" : "🔔 Recordatorio");
/** Qué pasó con el WhatsApp, o "" si todavía no salió. */
export function estadoWhatsapp(a) {
  if (a.whatsapp !== true || !a.whatsappEn || a.whatsappEn !== `${a.dia} ${a.hora}`) return "";
  return a.whatsappMal ? "no salió por WhatsApp: " + a.whatsappMal : "salió por WhatsApp";
}

/* ── Las actividades con los chicos: las ven LOS DOS, siempre ────────────────
   Un evento es de una fecha, o se repite cada semana desde su fecha (básquet
   los martes). `excepto` son las fechas en que no hubo.
   nucleo-51 (23-nov-2026, Mauro: el fútbol es «tres veces por semana»): una
   semanal puede llevar `dias` (0 = domingo … 6 = sábado, como Date.getDay):
   se repite esos días desde su fecha. Sin `dias`, el día de su fecha, como
   siempre. Lo lee también `eventoEnDia` de AgendaLogica.kt de la Pizarra. */
export function diasDeEvento(e) {
  if (!e || !esISO(e.fecha)) return [];
  const d = e.semanal && Array.isArray(e.dias) ? leerDias(e.dias) : [];
  return d.length ? d : [diaSemana(e.fecha)];
}
export function eventosDelDia(iso, eventos) {
  return (eventos || []).filter((e) => {
    if (!e || !esISO(e.fecha)) return false;
    if (Array.isArray(e.excepto) && e.excepto.includes(iso)) return false;
    if (!e.semanal) return e.fecha === iso;
    if (iso < e.fecha || (esISO(e.hasta) && iso > e.hasta)) return false;
    return diasDeEvento(e).includes(diaSemana(iso));
  }).sort((a, b) => String(a.hora || "99").localeCompare(String(b.hora || "99")));
}
/* «todos los lunes, miércoles y viernes» (de lunes a domingo, como se lee una semana). */
const PLURAL_DIA = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];
export function textoDiasEvento(e) {
  if (!e || !e.semanal) return "";
  const ds = diasDeEvento(e).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  if (ds.length === 7) return "todos los días";
  const ns = ds.map((i) => PLURAL_DIA[i]);
  return ns.length ? "todos los " + (ns.length > 1 ? ns.slice(0, -1).join(", ") + " y " + ns[ns.length - 1] : ns[0]) : "";
}

/* ── Las tareas que se repiten (nucleo-51, 23-nov-2026) ─────────────────────
   Mauro: «hay tareas como las de mantenimiento que son con repetición… no
   encontré dónde marcar una repetición». Una tarea lleva `repite`
   {cada: 1…365, unidad: "dias"|"semanas"|"meses"}. Al tildarla NO queda
   hecha: «Para cuándo» (`limite`) pasa a la próxima vez, contada desde el día
   en que se hizo (como las de Casa Verde: «Vuelve el …»), y queda anotado
   quién y cuándo (`hechoPor`, `ultimaVez`). Así Tareas, «Hoy», el widget
   «Hoy» (que escribe la acción del renglón tal cual) y la agenda la muestran
   sola en su próximo día, sin que nada la reabra. La misma cuenta está en
   `proximaVez` / `cuerpoTachar` de Logica.kt de la Pizarra (tareas fijadas). */
export const UNIDADES_REPITE = { dias: ["día", "días"], semanas: ["semana", "semanas"], meses: ["mes", "meses"] };
export function leerRepite(r) {
  if (!r || typeof r !== "object") return null;
  const cada = Number(r.cada);
  if (!Number.isInteger(cada) || cada < 1 || cada > 365 || !(r.unidad in UNIDADES_REPITE)) return null;
  return { cada, unidad: r.unidad };
}
/* La próxima vez desde `desde`. Un mes más del 31 de enero es el 28 (o 29) de febrero, no marzo. */
export function proximaVez(repite, desde) {
  const r = leerRepite(repite);
  if (!r || !esISO(desde)) return null;
  if (r.unidad === "dias") return sumarDias(desde, r.cada);
  if (r.unidad === "semanas") return sumarDias(desde, 7 * r.cada);
  const [a, m, d] = desde.split("-").map(Number);
  const total = (m - 1) + r.cada, anio = a + Math.floor(total / 12), mes0 = total % 12;
  const ultimo = new Date(anio, mes0 + 1, 0, 12).getDate();
  return `${anio}-${dos(mes0 + 1)}-${dos(Math.min(d, ultimo))}`;
}
/* «todas las semanas», «cada 3 meses», «todos los días». */
export function textoRepite(repite) {
  const r = leerRepite(repite); if (!r) return "";
  const [uno, varios] = UNIDADES_REPITE[r.unidad];
  if (r.cada === 1) return (r.unidad === "semanas" ? "todas las " : "todos los ") + varios;
  return `cada ${r.cada} ${varios}`;
}
/* Lo que se escribe al tildar una tarea (sin `actualizadoEn`, que pone quien escribe):
   la de siempre queda hecha; la que se repite vuelve sola. */
export function cuerpoHecha(t, uid, hoy) {
  const prox = proximaVez(t && t.repite, hoy);
  return prox ? { limite: prox, ultimaVez: hoy, hechoPor: uid } : { hecho: true, hechoPor: uid };
}
/* Volver a pendiente: la que se repite vuelve HOY (no se sabe la fecha de antes); la de siempre se reabre. */
export function cuerpoPendiente(t, hoy) {
  return leerRepite(t && t.repite) ? { limite: hoy } : { hecho: false };
}
/* Para la pizarra (web y widget de tareas fijadas, `paraLaPizarra` de Logica.kt): la que se repite y ya
   se hizo se ve tachada hasta el día en que vuelve. */
export const hechaPorAhora = (t, hoy) => !!(t && (t.hecho || (leerRepite(t.repite) && esISO(t.ultimaVez) && esISO(t.limite) && t.limite > hoy)));
/* El aviso de después: «Hecha. Vuelve el 30/11.» */
export function avisoHecha(t, hoy) {
  const prox = proximaVez(t && t.repite, hoy);
  return prox ? `Hecha. Vuelve el ${prox.slice(8)}/${prox.slice(5, 7)}.` : "Hecha.";
}

/* ── Lo cotidiano: se tilda, no se cronometra ────────────────────────────────
   La lista es la de Mauro, del 29-sep. Un tilde dice quién y cuándo, y puede
   llevar una observación. */
export const COTIDIANAS = [
  { id: "desayuno", nombre: "Desayuno", grupo: "comidas" },
  { id: "almuerzo", nombre: "Almuerzo", grupo: "comidas" },
  { id: "merienda", nombre: "Merienda", grupo: "comidas" },
  { id: "cena",     nombre: "Cena",     grupo: "comidas" },
  // nucleo-4 (30-sep, pedido de Mauro): «al lado de cada comida, la lavada de
  // vajilla». Es otra tarea —la puede hacer otro— y se dibuja en el mismo
  // renglón que su comida (`junto`).
  { id: "desayuno-vajilla", nombre: "Vajilla", grupo: "comidas", junto: "desayuno" },
  { id: "almuerzo-vajilla", nombre: "Vajilla", grupo: "comidas", junto: "almuerzo" },
  { id: "merienda-vajilla", nombre: "Vajilla", grupo: "comidas", junto: "merienda" },
  { id: "cena-vajilla",     nombre: "Vajilla", grupo: "comidas", junto: "cena" },
  { id: "basura",   nombre: "Sacar la basura",    grupo: "casa" },
  { id: "cuartos",  nombre: "Limpieza de cuartos", grupo: "casa" },
  { id: "lavado",   nombre: "Lavado de ropa",      grupo: "casa" },
  { id: "doblado",  nombre: "Doblado y guardado",  grupo: "casa" },
];
export function progresoDia(hechos, lista = COTIDIANAS) {
  const h = hechos || {};
  const listos = lista.filter((c) => h[c.id] && h[c.id].hecho === true).length;
  return { listos, total: lista.length };
}

/* ── Quién se ocupa, y pedirle al otro ───────────────────────────────────────
   Una tarea común está en la lista de los dos. «Me ocupo yo» es un clic que
   pone o saca a uno de `encargados`; pedírsela al otro deja un `pedido` que el
   otro acepta (pasa a ser el encargado, y quien la pidió deja de serlo: «que
   se ocupe de algo que yo no puedo») o devuelve. Nadie queda encargado de
   algo sin haberlo dicho él. */
export function alternarEncargado(tarea, uid) {
  const ya = Array.isArray(tarea.encargados) ? tarea.encargados : [];
  return ya.includes(uid) ? ya.filter((x) => x !== uid) : [...ya, uid];
}
export function pedir(tarea, de, a, texto = "", ahoraMs = Date.now()) {
  if (!de || !a || de === a) throw new Error("Un pedido es de uno al otro.");
  if (tarea.alcance === "personal") throw new Error("Una tarea que ve sólo uno no se le puede pedir al otro.");
  return { de, a, texto: String(texto).slice(0, 200), estado: "pendiente", enMs: ahoraMs };
}
export function responderPedido(tarea, uid, acepta) {
  const p = tarea.pedido;
  if (!p || p.estado !== "pendiente") throw new Error("No hay un pedido esperando.");
  if (p.a !== uid) throw new Error("Ese pedido no es para vos.");
  const encargados = Array.isArray(tarea.encargados) ? tarea.encargados : [];
  return acepta
    ? { pedido: { ...p, estado: "aceptado" }, encargados: [...new Set([...encargados.filter((x) => x !== p.de), uid])] }
    : { pedido: { ...p, estado: "devuelto" }, encargados };
}
export const pedidosPara = (tareas, uid) =>
  (tareas || []).filter((t) => !t.hecho && t.pedido && t.pedido.estado === "pendiente" && t.pedido.a === uid);

/* ── La pizarra: las metas de la semana ──────────────────────────────────────
   Una meta es una tarea común marcada para una semana (`meta` = su lunes). Si
   no se terminó, sigue en la pizarra la semana siguiente, marcada como que
   viene de antes: una meta no se evapora al cambiar de semana. */
export function metasDeLaSemana(tareas, lunes) {
  return (tareas || []).filter((t) => esISO(t.meta) && (t.meta === lunes || (t.meta < lunes && !t.hecho)))
    .map((t) => ({ ...t, deAntes: t.meta < lunes }))
    .sort((a, b) => Number(!!a.hecho) - Number(!!b.hecho) || String(a.titulo).localeCompare(String(b.titulo)));
}

/* ── Mi agenda: cada uno ordena su semana ────────────────────────────────────
   `agenda` = { clave: { dia, franja, hora } }. Estar en el mapa es «está en
   mi agenda». Sin día FLOTA en hoy —como en Casa Verde—, hasta que se le da
   uno o se saca: no se le guarda «hoy», que en tres días sería un atraso que
   nadie eligió. Lo hecho se va de la semana. */
export const FRANJAS = ["manana", "tarde", "noche"];
export function franjaDe(m) {
  if (m && FRANJAS.includes(m.franja)) return m.franja;
  const h = m && m.hora;
  if (!h) return "manana";
  return h >= "19:00" ? "noche" : h >= "13:00" ? "tarde" : "manana";
}
/* ── Cada uno ORGANIZA sus tareas (nucleo-35, 12-oct-2026) ───────────────────
   Mauro: «una edición de proyectos y tareas más intuitiva y dinámica, con la
   misma lógica de arrastrar y soltar… organizar en proyectos y dentro otros
   subgrupos… cada usuario debe poder organizar las tareas como le resulta más
   cómodo». Y eligió que el orden sea DE CADA UNO: las tareas son las mismas
   para los dos, pero dónde cuelga cada una en la lista es personal
   (`agendas/{uid}.organizar`, clave → clave del padre, y `grupos`, carpetas
   propias). Sin nada guardado, cada cosa va donde va siempre (`padre` del
   nodo). Una clave de padre que no existe, o que haría un círculo, se ignora:
   nada puede quedar adentro de sí mismo, y nada se pierde de vista. */
const esCat = (k) => typeof k === "string" && k.startsWith("cat:");
export function arbolOrganizado(nodos, organizar = {}) {
  const existe = new Set((nodos || []).map((n) => n.clave));
  const valido = (k) => esCat(k) || existe.has(k);
  const padre = {};
  for (const n of nodos || []) {
    const def = valido(n.padre) && n.padre !== n.clave ? n.padre : (n.cat || "cat:personal");
    const o = (organizar || {})[n.clave];
    padre[n.clave] = o && o !== n.clave && valido(o) ? o : def;
  }
  // Un círculo (A dentro de B dentro de A) vuelve cada uno a su lugar de siempre.
  for (const n of nodos || []) {
    const vistos = new Set([n.clave]);
    for (let p = padre[n.clave], k = 0; p && !esCat(p) && k < 1000; p = padre[p], k++) {
      if (vistos.has(p)) { padre[n.clave] = valido(n.padre) && n.padre !== n.clave ? n.padre : (n.cat || "cat:personal"); break; }
      vistos.add(p);
    }
  }
  const hijos = {};
  for (const n of nodos || []) (hijos[padre[n.clave]] = hijos[padre[n.clave]] || []).push(n.clave);
  return { padre, hijos };
}
/** ¿Se puede soltar `clave` adentro de `destino`? No en sí misma ni en algo
 *  que cuelga de ella. */
export function puedeSoltar(clave, destino, padre) {
  if (!destino || clave === destino) return false;
  for (let p = destino, k = 0; p && !esCat(p) && k < 1000; p = (padre || {})[p], k++) if (p === clave) return false;
  return true;
}

/* ── Arrastrar cualquier cosa de la agenda (nucleo-34, 12-oct-2026) ──────────
   Mauro: «todos los elementos de la agenda deberían poder arrastrarse y
   moverse como el primero». Soltar en otra franja deja la hora si cae ahí y,
   si no, la de arriba de esa franja; lo que tenía hora de fin conserva lo que
   duraba. Sin hora, sigue sin hora. */
export const HORA_DE_FRANJA = { manana: "09:00", tarde: "15:00", noche: "20:00" };
export function horaEnFranja(hora, franja) {
  if (!hora) return "";
  return franjaDe({ hora }) === franja ? hora : (HORA_DE_FRANJA[franja] || hora);
}
const aMin = (h) => Number(String(h).slice(0, 2)) * 60 + Number(String(h).slice(3, 5));
const deMin = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
/** La hora de fin, corrida lo mismo que el comienzo. Un fin vacío sigue vacío. */
export function correrFin(desde, hasta, nuevoDesde) {
  if (!hasta || !desde || !nuevoDesde) return hasta || "";
  return deMin(aMin(hasta) + aMin(nuevoDesde) - aMin(desde));
}

export function ubicarEnSemana(items, agenda, hoy, lunes) {
  const dias = semanaISO(lunes);
  const out = Object.fromEntries(dias.map((d) => [d, { manana: [], tarde: [], noche: [] }]));
  const atrasadas = [];
  for (const it of items || []) {
    const m = (agenda || {})[it.clave];
    if (!m || it.hecho) continue;
    const flota = !esISO(m.dia);
    const dia = flota ? hoy : m.dia;
    const x = { ...it, dia, hora: m.hora || "", franja: franjaDe(m), flota };
    if (out[dia]) out[dia][x.franja].push(x);
    else if (dia < hoy && dia < lunes && lunes <= hoy) atrasadas.push(x);
  }
  for (const d of dias) for (const f of FRANJAS)
    out[d][f].sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99") || String(a.titulo).localeCompare(String(b.titulo)));
  return { dias: out, atrasadas };
}

/* ── Los relojes en curso: el de tarea es UNO, el de los chicos va aparte ────
   Estar con los chicos corre EN PARALELO a una tarea («en paralelo a eso está
   la dedicación a los niños»): no bloquea el cronómetro, ni él a ella. */
export function separarEnCurso(sesiones) {
  const vivas = (sesiones || []).filter((s) => s && s.estado === "en_curso");
  return { tarea: vivas.find((s) => s.registro !== "cuidado") || null,
           cuidado: vivas.find((s) => s.registro === "cuidado") || null };
}

/* ═══════════════════════════════════════════════════════════════════════════
   nucleo-3 — el balance del tiempo, la plata y la auditoría (29-sep-2026)
   ═══════════════════════════════════════════════════════════════════════════

   ── LA REGLA DEL TIEMPO, en palabras de Mauro ──────────────────────────────
   «Si declara estar a cargo de los chicos se cuenta como equiparable a
   producir. […] Cuando gasto el cupo es cuando figuro en una tarea personal
   sin los niños. […] El sistema tiene que marcar ese tiempo en el que pasa
   uno sólo de los dos a cargo de los dos niños: eso libera el tiempo del
   otro, siempre que el que está sin los niños no esté en una tarea
   productiva. Por ejemplo una semana de trabajo en desplazamiento: todo ese
   tiempo es repartido en partes iguales. Se genera recurso y otro se ocupa
   integralmente de los niños.»

   Traducido, minuto a minuto y para cada uno:
     · CARGA      = está con los chicos, O en algo productivo (una vez, no
                    dos: estar con los chicos mientras trabaja ya es carga).
     · LIBERADO   = no está con los chicos, no está produciendo, y además
                    (a) está en algo personal, o
                    (b) el OTRO está solo con TODOS los chicos.
                    Es el cupo que se gasta.
   El saldo es quién gastó más cupo que el otro.

   Las fuentes son los RELOJES (lo medido) y los BLOQUES de la agenda (lo
   declarado: «semana de trabajo afuera», «me quedo con los dos»). Un bloque
   cuenta recién cuando los dos confirman que se cumplió: un acuerdo a futuro
   es una promesa, no un hecho. */

export const CLASES_BLOQUE = {
  productivo: { nombre: "Trabajo / producción", color: "#d8a657" },
  chicos:     { nombre: "A cargo de los chicos", color: "#c89bd8" },
  libre:      { nombre: "Tiempo personal, sin los chicos", color: "#a8a49c" },
};

/* «2026-10-06T08:00» (hora local) → milisegundos. */
export const msDeLocal = (t) => { const d = new Date(String(t)); return Number.isFinite(d.getTime()) ? d.getTime() : NaN; };

/* En qué está un bloque. Pasado su fin, espera que lo confirmen los dos; si
   alguno dice que no se cumplió, no cuenta. */
export function estadoBloque(b, uids, ahoraMs = Date.now()) {
  const c = (b && b.confirmaciones) || {};
  if (Object.values(c).some((v) => v === false)) return "no se cumplió";
  const desde = msDeLocal(b.desde), hasta = msDeLocal(b.hasta);
  if (!(hasta > desde)) return "mal cargado";
  if (ahoraMs < desde) return "acordado";
  if (ahoraMs < hasta) return "en curso";
  return (uids || []).every((u) => c[u] === true) ? "confirmado" : "por confirmar";
}
export const bloquesPorConfirmar = (bloques, uid, uids, ahoraMs = Date.now()) =>
  (bloques || []).filter((b) => estadoBloque(b, uids, ahoraMs) === "por confirmar" && (b.confirmaciones || {})[uid] !== true);

/* Los relojes y los bloques confirmados, como intervalos de una sola forma. */
export function intervalosDe({ sesiones = [], bloques = [], uids = [], ahoraMs = Date.now() } = {}) {
  const out = [];
  for (const s of sesiones) {
    if (!s || !s.uid || !Number.isFinite(s.inicioMs)) continue;
    const fin = s.estado === "en_curso" ? ahoraMs
      : Number.isFinite(s.finMs) ? s.finMs : s.inicioMs + horasDe(s) * 3600000;
    if (!(fin > s.inicioMs)) continue;
    // nucleo-5: «todos juntos» es de los DOS, se marque desde donde se marque.
    if (s.registro === "cuidado" && s.juntos === true) {
      out.push({ uid: "*", desdeMs: s.inicioMs, hastaMs: fin, clase: "juntos", ninos: 0 });
      continue;
    }
    const clase = s.registro === "cuidado" || s.tipo === "ninos" ? "chicos"
      : s.tipo === "produccion" || s.tipo === "mantenimiento" ? "productivo"
      : s.tipo === "personal" ? "libre" : null;
    if (!clase) continue;                       // «casa y comida»: ni carga ni cupo
    out.push({ uid: s.uid, desdeMs: s.inicioMs, hastaMs: fin, clase,
               ninos: clase === "chicos" ? (Array.isArray(s.ninos) ? s.ninos.length : 1) : 0 });
  }
  for (const b of bloques) {
    if (estadoBloque(b, uids, ahoraMs) !== "confirmado" || !CLASES_BLOQUE[b.clase]) continue;
    out.push({ uid: b.uid, desdeMs: msDeLocal(b.desde), hastaMs: msDeLocal(b.hasta), clase: b.clase,
               ninos: b.clase === "chicos" ? (Array.isArray(b.ninos) ? b.ninos.length : 0) : 0 });
  }
  return out;
}

/* El barrido: se corta el tiempo en tramos donde nada cambia, y en cada
   tramo se mira qué hace cada uno. */
export function balanceTiempo({ uids = [], intervalos = [], totalNinos = 0, desdeMs = -Infinity, hastaMs = Infinity } = {}) {
  const cero = () => ({ carga: 0, productivo: 0, conChicos: 0, liberado: 0, juntos: 0 });
  const por = Object.fromEntries(uids.map((u) => [u, cero()]));
  // «*» es de los dos: «todos juntos» y «salimos juntos» (nucleo-5).
  const ivs = intervalos.filter((i) => por[i.uid] || i.uid === "*")
    .map((i) => ({ ...i, desdeMs: Math.max(i.desdeMs, desdeMs), hastaMs: Math.min(i.hastaMs, hastaMs) }))
    .filter((i) => i.hastaMs > i.desdeMs);
  const cortes = [...new Set(ivs.flatMap((i) => [i.desdeMs, i.hastaMs]))].sort((a, b) => a - b);
  for (let k = 0; k + 1 < cortes.length; k++) {
    const a = cortes[k], b = cortes[k + 1], h = (b - a) / 3600000;
    const vivos = ivs.filter((i) => i.desdeMs <= a && i.hastaMs >= b);
    if (!vivos.length) continue;
    // «Cuando cualquiera marca todos juntos, se toma como ½ y ½»: los dos
    // cargan la mitad y nadie libera. Aunque los dos lo marquen, es UN tramo.
    if (vivos.some((i) => i.clase === "juntos")) {
      for (const u of uids) { por[u].carga += h / 2; por[u].conChicos += h / 2; por[u].juntos += h; }
      continue;
    }

    const est = Object.fromEntries(uids.map((u) => {
      const mios = vivos.filter((i) => i.uid === u);
      const ninos = Math.max(0, ...mios.filter((i) => i.clase === "chicos").map((i) => i.ninos || 1));
      return [u, { chicos: mios.some((i) => i.clase === "chicos"), ninos,
                   prod: mios.some((i) => i.clase === "productivo"), libre: mios.some((i) => i.clase === "libre") }];
    }));
    for (const u of uids) {
      const e = est[u];
      const otros = uids.filter((x) => x !== u);
      // «Uno solo a cargo de los dos niños»: el otro tiene a TODOS, y yo no tengo a ninguno.
      const otroConTodos = totalNinos > 0 && otros.some((o) => est[o].chicos && est[o].ninos >= totalNinos);
      if (e.chicos) por[u].conChicos += h;
      if (e.prod) por[u].productivo += h;
      if (e.chicos || e.prod) por[u].carga += h;
      else if (e.libre || otroConTodos) por[u].liberado += h;
    }
  }
  const [x, y] = uids;
  const dif = x && y ? por[x].liberado - por[y].liberado : 0;
  return { por, masLiberado: Math.abs(dif) < 1e-9 ? null : dif > 0 ? x : y, diferencia: Math.abs(dif) };
}

/* ── La plata ────────────────────────────────────────────────────────────────
   Cada moneda es un sistema aparte: nunca se suman entre sí. La categoría
   dice a qué cuenta del reparto va: lo de mantenimiento y lo de los chicos
   se descuenta ANTES de repartir el libre (ver `repartir`). */
export const MONEDAS = ["BRL", "UYU", "USD"];
export const CATEGORIAS = {
  ingreso:       { nombre: "Ingreso",                 tipo: "entro", reparto: "entro" },
  // nucleo-19 (tiempos:V9, 8-oct): de dónde entra la plata de la familia.
  // Mauro: «mis honorarios + los de Flor + el dinero neto registrado luego
  // de pagar todos los gastos». El neto de un negocio llega YA descontados
  // sus gastos: por eso «Gastos del negocio» no resta en el reparto.
  honorarios:    { nombre: "Honorarios",              tipo: "entro", reparto: "entro" },
  negocio:       { nombre: "Neto de un negocio (Casa Verde, remate)", tipo: "entro", reparto: "entro" },
  comida:        { nombre: "Comida y supermercado",   tipo: "salio", reparto: "mantenimiento" },
  casa:          { nombre: "Casa y servicios",        tipo: "salio", reparto: "mantenimiento" },
  transporte:    { nombre: "Transporte",              tipo: "salio", reparto: "mantenimiento" },
  salud:         { nombre: "Salud",                   tipo: "salio", reparto: "mantenimiento" },
  chicos:        { nombre: "Chicos (escuela, ropa…)", tipo: "salio", reparto: "chicos" },
  actividades:   { nombre: "Actividades de los chicos", tipo: "salio", reparto: "chicos" },
  personal:      { nombre: "Personal",                tipo: "salio", reparto: "personal" },
  otros:         { nombre: "Otros",                   tipo: "salio", reparto: "mantenimiento" },
  vehiculos:     { nombre: "Vehículos (patente, seguro, arreglos)", tipo: "salio", reparto: "mantenimiento" },
  impuestos:     { nombre: "Impuestos y tasas",       tipo: "salio", reparto: "mantenimiento" },
  negocio_gasto: { nombre: "Gastos del negocio",      tipo: "salio", reparto: "negocio" },
  // nucleo-24 (10-oct-2026, tiempos:V11): lo de las obras, los lugares y los
  // vehículos. Mauro: «los costos de todas las infraestructuras tienen que
  // salir del presupuesto general», y «todos los cobros entran a la
  // administración general de la familia». Por eso son categorías comunes.
  materiales:    { nombre: "Materiales",              tipo: "salio", reparto: "mantenimiento" },
  jornales:      { nombre: "Jornales y mano de obra", tipo: "salio", reparto: "mantenimiento" },
  combustible:   { nombre: "Combustible",             tipo: "salio", reparto: "mantenimiento" },
  repuestos:     { nombre: "Repuestos y taller",      tipo: "salio", reparto: "mantenimiento" },
  herramientas:  { nombre: "Herramientas",            tipo: "salio", reparto: "mantenimiento" },
  alquileres:    { nombre: "Alquileres y subarriendos", tipo: "entro", reparto: "entro" },
  trabajos:      { nombre: "Cobro por un trabajo",    tipo: "entro", reparto: "entro" },
  // nucleo-57 (12-dic-2026, tiempos:V24): lo que dicen las capturas de la tarjeta —Claude, Google One, Apple,
  // dominios—. Las reglas de Firestore no validan el nombre de una categoría: no hay que publicar nada.
  suscripciones: { nombre: "Suscripciones y herramientas", tipo: "salio", reparto: "mantenimiento" },
};

export function validarMovimiento(m) {
  const e = [];
  if (!m || !(Number(m.monto) > 0)) e.push("el monto tiene que ser un número mayor que cero");
  if (!m || !MONEDAS.includes(m.moneda)) e.push("falta la moneda");
  if (!m || !esISO(m.fecha)) e.push("falta la fecha");
  if (!m || !CATEGORIAS[m.categoria]) e.push("falta la categoría");
  else if (m.tipo && CATEGORIAS[m.categoria].tipo !== m.tipo) e.push("la categoría no corresponde a " + (m.tipo === "entro" ? "una entrada" : "un gasto"));
  return e;
}

/* Lo disponible: lo que entró menos lo que salió, por moneda. */
export function disponible(movs, { desde = "", hasta = "9999" } = {}) {
  const out = {};
  for (const m of movs || []) {
    if (!m || !MONEDAS.includes(m.moneda) || !(Number(m.monto) > 0) || !esISO(m.fecha)) continue;
    if (m.fecha < desde || m.fecha > hasta) continue;
    const c = CATEGORIAS[m.categoria]; if (!c) continue;
    const o = (out[m.moneda] = out[m.moneda] || { entro: 0, salio: 0, saldo: 0, mantenimiento: 0, chicos: 0, personal: 0, negocio: 0 });
    const v = Number(m.monto);
    if (c.tipo === "entro") { o.entro += v; o.saldo += v; }
    else { o.salio += v; o.saldo -= v; o[c.reparto] += v; }
  }
  return out;
}

/* Los pagos automáticos: cada mes, pasado su día, piden que se confirmen.
   No se registran solos: el monto de una factura cambia, y un gasto que
   nadie miró es un número inventado. */
export function automaticosPendientes(recurrentes, movs, hoy) {
  const out = [];
  const mes = hoy.slice(0, 7), dia = Number(hoy.slice(8));
  for (const r of recurrentes || []) {
    if (!r || r.activo === false || !(Number(r.dia) >= 1)) continue;
    if (esISO(r.desde) && r.desde.slice(0, 7) > mes) continue;
    if (dia < Math.min(28, Number(r.dia))) continue;
    if (Array.isArray(r.saltados) && r.saltados.includes(mes)) continue;   // «este mes no hubo»
    const ya = (movs || []).some((m) => m.automatico === r.id && String(m.fecha || "").slice(0, 7) === mes);
    if (!ya) out.push({ ...r, mes, fecha: `${mes}-${String(Math.min(28, Number(r.dia))).padStart(2, "0")}` });
  }
  return out;
}

/* Lo que devuelve la IA al leer una boleta: texto que DEBERÍA ser JSON. Se
   lee con desconfianza: lo que no se entiende queda vacío para que lo
   complete una persona, nunca inventado. */
export function leerSugerencia(texto, cuentasValidas = null) {
  let j = null;
  const t = String(texto || "").replace(/```(?:json)?/gi, "");
  const i = t.indexOf("{"), k = t.lastIndexOf("}");
  if (i !== -1 && k > i) { try { j = JSON.parse(t.slice(i, k + 1)); } catch { j = null; } }
  if (!j || typeof j !== "object") return null;
  const num = Number(String(j.monto ?? "").replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  const moneda = String(j.moneda || "").toUpperCase().replace("R$", "BRL").replace("$U", "UYU").replace("U$S", "USD");
  return {
    monto: num > 0 ? Math.round(num * 100) / 100 : "",
    moneda: MONEDAS.includes(moneda) ? moneda : "",
    fecha: esISO(j.fecha) ? j.fecha : "",
    comercio: String(j.comercio || "").slice(0, 80),
    categoria: CATEGORIAS[j.categoria] ? j.categoria : "",
    detalle: String(j.detalle || "").slice(0, 300),
    // nucleo-32: la cuenta que propone la IA, sólo si es una que existe.
    cuenta: cuentasValidas && cuentasValidas.has(String(j.cuenta || "")) ? String(j.cuenta) : "",
    // nucleo-41: todo lo demás que trae la factura (ver `datosDeFactura`).
    factura: datosDeFactura(j),
  };
}

/* ── Lo que trae una factura (nucleo-41, 15-oct-2026) ───────────────────────
   Mauro: «usaremos la foto de la IA para que recupere toda la información
   posible de la factura». Además del total: el RUT o CNPJ del comercio, el
   número del comprobante, cómo se pagó y los renglones. Sirven para
   reconocer después el mismo gasto en un estado de cuenta o en otra app sin
   cargarlo dos veces. Lo que no tiene forma queda afuera; un objeto vacío es
   null, para no guardar un campo que no dice nada. */
/** Una imagen que ya está en NUESTRA cuenta de Cloudinary (la subió la app del
    teléfono): sólo ésas se bajan. Otra dirección no se toca. */
export const imagenNuestra = (u) => typeof u === "string" && u.startsWith("https://res.cloudinary.com/dnwfu8ffn/");
export const MEDIOS_PAGO = { efectivo: "Efectivo", debito: "Débito", credito: "Crédito", transferencia: "Transferencia", pix: "PIX" };
export function datosDeFactura(j) {
  if (!j || typeof j !== "object") return null;
  const txt = (x, n) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const num = (x) => { const v = Number(String(x ?? "").replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return v > 0 ? Math.round(v * 100) / 100 : null; };
  const medio = plano(j.medio).replace(/[^a-z]/g, "");
  const f = {
    rut: txt(j.rut, 30).replace(/[^\d./-]/g, ""),
    numero: txt(j.numero, 40),
    medio: MEDIOS_PAGO[medio] ? medio : medio.startsWith("tarjetadecredito") ? "credito" : medio.startsWith("tarjetadedebito") ? "debito" : "",
    renglones: (Array.isArray(j.renglones) ? j.renglones : []).slice(0, 40)
      .map((r) => ({ d: txt(r && (r.detalle ?? r.d), 80), m: num(r && (r.monto ?? r.m)) })).filter((r) => r.d),
  };
  if (!f.renglones.length) delete f.renglones;
  for (const k of Object.keys(f)) if (f[k] === "") delete f[k];
  return Object.keys(f).length ? f : null;
}

/* ── La auditoría ────────────────────────────────────────────────────────────
   Lo que se puede revisar solo, sin opinar: relojes olvidados, huecos,
   gastos sin boleta, acuerdos sin confirmar. Cada punto dice qué pasa y qué
   hacer. Las observaciones con criterio las escribe el agente aparte. */
export function auditar({ sesiones = [], movs = [], bloques = [], dias = {}, uids = [], hoy, ahoraMs = Date.now() } = {}) {
  const out = [];
  const H = 3600000;
  for (const s of sesiones) {
    if (s.estado === "en_curso" && ahoraMs - s.inicioMs > 12 * H)
      out.push({ nivel: "ojo", tema: "relojes", texto: `Un reloj de ${s.nombre || "alguien"} lleva ${Math.round((ahoraMs - s.inicioMs) / H)} h corriendo: ¿quedó olvidado?` });
    else if (s.estado !== "en_curso" && horasDe(s) > 10)
      out.push({ nivel: "ojo", tema: "relojes", texto: `${s.nombre || "Alguien"} registró ${fmtHoras(horasDe(s))} de corrido${s.tareaTitulo ? " en «" + s.tareaTitulo + "»" : ""}: revisar si fue así.` });
  }
  const sinBoleta = movs.filter((m) => CATEGORIAS[m.categoria] && CATEGORIAS[m.categoria].tipo === "salio" && !m.comprobanteUrl && !m.automatico);
  if (sinBoleta.length) out.push({ nivel: "info", tema: "plata", texto: `${sinBoleta.length} gasto(s) sin foto de la boleta.` });
  const sinDetalle = movs.filter((m) => !String(m.detalle || m.comercio || "").trim());
  if (sinDetalle.length) out.push({ nivel: "info", tema: "plata", texto: `${sinDetalle.length} movimiento(s) sin detalle ni comercio: dentro de un mes no se va a saber qué fueron.` });
  const porConf = (bloques || []).filter((b) => estadoBloque(b, uids, ahoraMs) === "por confirmar");
  if (porConf.length) out.push({ nivel: "ojo", tema: "acuerdos", texto: `${porConf.length} acuerdo(s) de tiempo esperando confirmación: hasta que los dos confirmen, no cuentan.` });
  if (hoy) {
    let vacios = 0;
    for (let i = 1; i <= 7; i++) { const d = sumarDias(hoy, -i); if (!progresoDia((dias[d] || {}).hechos).listos) vacios++; }
    if (vacios) out.push({ nivel: "info", tema: "cotidiano", texto: `En los últimos 7 días, ${vacios} sin ninguna tarea cotidiana tildada.` });
  }
  const cuidadoSinChicos = sesiones.filter((s) => s.registro === "cuidado" && !(Array.isArray(s.ninos) && s.ninos.length));
  if (cuidadoSinChicos.length) out.push({ nivel: "ojo", tema: "chicos", texto: `${cuidadoSinChicos.length} registro(s) con los chicos sin decir con cuál.` });
  return out;
}

/* ═══════════════════════════════════════════════════════════════════════════
   nucleo-4 — lo que pidió Mauro desde el globo 💡 (30-sep-2026)
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── Cotidianas agregadas por ellos ──────────────────────────────────────────
   «De las tareas cotidianas a tildar, tiene que estar la opción de agregar una
   nueva.» Las de siempre están en el código; las agregadas viven en
   `familia/config.cotidianasExtra` como MAPA ({id: {nombre, grupo, orden}}) y
   no como lista, para que dos teléfonos que agregan a la vez no se pisen. */
export const GRUPOS_COTIDIANOS = ["comidas", "casa"];
export function cotidianasDe(extra) {
  const suma = Object.entries(extra || {})
    .filter(([id, c]) => c && typeof c.nombre === "string" && c.nombre.trim() && GRUPOS_COTIDIANOS.includes(c.grupo)
      && !COTIDIANAS.some((b) => b.id === id))
    .sort((a, b) => (a[1].orden || 0) - (b[1].orden || 0))
    .map(([id, c]) => ({ id, nombre: c.nombre.trim().slice(0, 60), grupo: c.grupo, propia: true }));
  return [...COTIDIANAS, ...suma];
}
export const idNuevo = (prefijo, ahoraMs = Date.now()) =>
  prefijo + ahoraMs.toString(36) + Math.random().toString(36).slice(2, 6);

/* ── La lista de compras ─────────────────────────────────────────────────────
   «Falta la lista de compras. En categorías editables —súper, ferretería, o
   alimentos, materiales—; al entrar se despliega la lista con checkbox.»
   Vive en `familia/compras`: { listas: { id: { nombre, orden, items: { id:
   { texto, hecho, por, orden } } } } }. Mapas y no listas por lo mismo de
   arriba: cada tilde toca una sola clave.
   Desde nucleo-20 (9-oct-2026, «quiero que mi lista se visualice como ésta
   cuando vaya al súper») una lista puede tener PASILLOS: `secciones: { sid:
   { nombre, orden } }`, y cada cosa su `seccion` y una `nota` chica («para la
   torta»). Son opcionales: una lista sin pasillos se ve como siempre. */
export const LISTAS_DE_ENTRADA = ["Súper", "Verdulería", "Farmacia", "Ferretería"];
/* nucleo-21 (compras-4): una lista COMPARTIDA SIN CUENTA vive mientras tanto
   en `compartidas/{token}` (la única colección que se lee sin sesión, y sólo
   por su token); en `familia/compras` queda el puntero `compartida: {token}`.
   `compartidas` son esos documentos ya leídos, por token: si está, las cosas y
   los pasillos salen de ahí. Mientras no llegó, la lista se ve vacía, nunca
   con lo de antes. */
const msDe = (v) => (v && typeof v.toMillis === "function") ? v.toMillis() : Number(v) || 0;
export function listasDeCompras(doc, compartidas = {}) {
  return Object.entries((doc && doc.listas) || {})
    .filter(([, l]) => l && typeof l.nombre === "string")
    .map(([id, l0]) => {
      const token = l0.compartida && typeof l0.compartida.token === "string" ? l0.compartida.token : "";
      const fuera = token ? (compartidas[token] || null) : null;
      const l = token ? { ...l0, items: (fuera && fuera.items) || {}, secciones: (fuera && fuera.secciones) || l0.secciones } : l0;
      const items = Object.entries(l.items || {})
        .filter(([, it]) => it && typeof it.texto === "string" && it.texto.trim())
        .map(([iid, it]) => ({ id: iid, texto: it.texto, hecho: it.hecho === true, por: it.por || "", orden: it.orden || 0,
          porNombre: typeof it.porNombre === "string" ? it.porNombre.slice(0, 30) : "",
          seccion: typeof it.seccion === "string" ? it.seccion : "", nota: typeof it.nota === "string" ? it.nota : "", de: typeof it.de === "string" ? it.de : "" }))
        .sort((a, b) => Number(a.hecho) - Number(b.hecho) || a.orden - b.orden || a.texto.localeCompare(b.texto));
      const secciones = Object.entries(l.secciones || {})
        .filter(([, x]) => x && typeof x.nombre === "string" && x.nombre.trim())
        .map(([sid, x]) => ({ id: sid, nombre: x.nombre, orden: x.orden || 0 }))
        .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre));
      return { id, nombre: l.nombre, orden: l.orden || 0, items, secciones, faltan: items.filter((i) => !i.hecho).length,
        compartida: token ? { token, vence: msDe(fuera && fuera.vence), cargada: !!fuera } : null };
    })
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre));
}

/* La lista en el ORDEN DEL RECORRIDO, para el modo súper: un grupo por
   pasillo, en su orden, y lo que no tiene pasillo (o tiene uno que ya no
   existe) al final, en «Otras cosas». Acá lo tildado NO baja al final: en el
   súper uno camina la lista de arriba abajo, y si las cosas se movieran al
   tocarlas se perdería el lugar. Los pasillos vacíos no se muestran. */
export function recorridoDeCompra(lista) {
  const ids = new Set((lista.secciones || []).map((x) => x.id));
  const porOrden = (a, b) => a.orden - b.orden || a.texto.localeCompare(b.texto);
  const grupos = (lista.secciones || []).map((x) => ({ id: x.id, nombre: x.nombre,
    items: lista.items.filter((i) => i.seccion === x.id).sort(porOrden) }));
  grupos.push({ id: "", nombre: "Otras cosas", items: lista.items.filter((i) => !ids.has(i.seccion)).sort(porOrden) });
  return grupos.filter((g) => g.items.length);
}

/* El token de una lista compartida: 22 letras al azar de 64 posibles (132
   bits). ES la llave: quien no lo tiene no puede leer el documento, y la
   regla no deja LISTAR la colección sin sesión. */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export function tokenNuevo(azar = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  return Array.from(azar(22), (x) => B64[x & 63]).join("");
}
export const HORAS_COMPARTIDA = 48;

/* Lo que se copia al compartir: nombre, pasillos y cosas, tal cual. */
export function documentoCompartido(l0, uid, ahoraMs) {
  return { nombre: String(l0.nombre || "").slice(0, 40), lista: l0.id || "", secciones: l0.secciones || {}, items: l0.items || {},
    creadoPor: uid, venceMs: ahoraMs + HORAS_COMPARTIDA * 3600000 };
}

/* ── Colores de las tareas ───────────────────────────────────────────────────
   «Y elegirle colores.» Un proyecto lleva su color y lo que tiene adentro lo
   hereda, salvo que tenga uno propio; sin color, el de su ámbito. */
export const COLORES_TAREA = ["#e57373", "#f0a35e", "#e3c34f", "#7fbf7f", "#5fb3b3", "#6c9bd8", "#a987d8", "#d88fb5", "#8d8d8d"];
export function colorHeredado(t, porId) {
  const vistos = new Set();
  for (let x = t; x && !vistos.has(x.id); x = x.parentId ? porId[x.parentId] : null) {
    vistos.add(x.id);
    if (COLORES_TAREA.includes(x.color)) return x.color;
  }
  return null;
}

/* ═══════════════════════════════════════════════════════════════════════════
   nucleo-5 — las MARCAS de tiempo: la agenda y las salidas (30-sep-2026)
   ═══════════════════════════════════════════════════════════════════════════
   En palabras de Mauro: «Hay que ir descontando además las liberaciones de
   tiempo… uno de los dos puede tener salidas semanales y el otro no. Eso no
   cuenta como un día completo, pero sí como una fracción, y una salida
   nocturna cuenta más que una actividad en la agenda. No tengo por qué ver
   las actividades particulares de la agenda del otro, pero cualquiera puede
   marcar y el sistema hace el balance. La salida juntos es neutra. Yo puedo
   avisar la salida del otro aunque el otro no la haya marcado. Hay que
   controlar que no se duplique el tiempo por doble marcación.»

   Una MARCA (`marcas/{id}`) es lo único que el balance necesita saber de un
   rato: DE QUIÉN es, QUÉ clase es y DE CUÁNDO A CUÁNDO. Nunca el título: la
   actividad de la agenda sigue en la agenda de cada uno, que el otro no ve.
     · la pone la agenda al cargar una actividad (con su clase, obligatoria);
     · o la pone cualquiera en Balance: «salió Florencia», «salimos juntos».
   La doble marcación no suma: el barrido mira, en cada tramo, SI alguien
   está libre, no cuántas marcas lo dicen. Dos marcas del mismo rato valen
   una; dos que se pisan a medias valen la unión. */
export const CLASES_ACTIVIDAD = {
  trabajo:  { nombre: "Trabajo",              clase: "productivo" },
  tarea:    { nombre: "Tarea",                clase: "productivo" },
  personal: { nombre: "Personal, sin los chicos", clase: "libre" },
  ninos:    { nombre: "Con los chicos",       clase: "chicos" },
};
export const CLASES_MARCA = ["productivo", "chicos", "libre", "neutro"];

/* ── Las SALIDAS se cuentan en DÍAS (nucleo-6, 30-sep-2026) ─────────────────
   Mauro, el mismo día: «La noche es una actividad luego de las 8. Implica
   que el otro se hace cargo de la cena con los niños, de acomodar la casa y
   de acostarlos: cuenta como la mitad del día. Puede volver a la hora que
   quiera, no tiene por qué marcar retorno. […] Si salgo y el otro se queda
   con los niños, eso se tiene que acumular: aunque no sea en dinero, es en
   salidas. Si uno sale dos noches en la semana, el otro podría salir un día
   entero y tendría las salidas equiparadas.»
   Entonces una salida no se mide en horas sino en FRACCIONES DE DÍA:
     · día entero                     = 1
     · noche (desde las 20, sin vuelta) = ½
     · un rato de mañana o de tarde    = ¼
   y el balance de salidas es cuántos días salió cada uno: al que salió
   menos le queda esa diferencia a favor. */
export const UNIDADES_SALIDA = {
  dia:   { nombre: "Día entero",                 vale: 1 },
  // nucleo-19 (8-oct): «si la salida es de toda la noche se cuenta el día».
  // No reemplaza a la noche de ½ (salir a la noche y volver): es quedarse
  // afuera hasta el otro día.
  toda:  { nombre: "Toda la noche (no vuelve a dormir)", vale: 1 },
  noche: { nombre: "Noche (desde las 20)",       vale: 0.5 },
  rato:  { nombre: "Un rato de mañana o de tarde", vale: 0.25 },
};
export const HORA_NOCHE = "20:00";
/* Qué fracción es una marca libre. La trae escrita si se cargó como salida;
   si viene de la agenda, se deduce: empieza de las 20 en adelante → noche;
   dura 10 horas o más → día entero; si no, un rato. */
export function unidadDe(m) {
  if (m && UNIDADES_SALIDA[m.unidad]) return m.unidad;
  const hora = String((m && m.desde) || "").slice(11, 16);
  if (hora >= HORA_NOCHE) return "noche";
  if (msDeLocal(m.hasta) - msDeLocal(m.desde) >= 10 * 3600000) return "dia";
  return "rato";
}
/* Las horas de cada salida, para ver si dos marcas son la misma: la noche
   corre hasta las 7 del día siguiente (no se marca la vuelta). */
export function marcaDeSalida({ uid, unidad, fecha, franja = "tarde", marcadoPor, nota = "" }) {
  const man = sumarDias(fecha, 1);
  const [desde, hasta] = unidad === "dia" ? [`${fecha}T07:00`, `${man}T07:00`]
    : unidad === "toda" ? [`${fecha}T${HORA_NOCHE}`, `${man}T12:00`]
    : unidad === "noche" ? [`${fecha}T${HORA_NOCHE}`, `${man}T07:00`]
    : franja === "manana" ? [`${fecha}T07:00`, `${fecha}T13:00`] : [`${fecha}T13:00`, `${fecha}T${HORA_NOCHE}`];
  return { uid, clase: uid === "*" ? "neutro" : "libre", unidad, desde, hasta, origen: "salida", marcadoPor, nota: String(nota).slice(0, 120) };
}

/* El saldo de salidas de un período. Reglas, cada una con su por qué:
   · Dos marcas de la misma persona que se pisan son UNA salida y vale la
     mayor (una noche marcada por los dos vale ½; día entero + noche, 1).
   · Una salida pisada por una «salimos juntos» no cuenta: es neutra.
   · Sólo acumula si ese día los chicos estaban con la familia (`conChicos`
     dice si sí; sin esa función, cuenta siempre). Si no estaban, nadie se
     quedó a cargo y no hay nada que devolver. */
export function saldoSalidas(marcas, uids, { desde = "", hasta = "9999", conChicos = null } = {}) {
  const libres = (marcas || []).filter((m) => m && m.clase === "libre" && uids.includes(m.uid)
    && msDeLocal(m.hasta) > msDeLocal(m.desde) && String(m.desde).slice(0, 10) >= desde && String(m.desde).slice(0, 10) < hasta);
  const juntas = (marcas || []).filter((m) => m && m.clase === "neutro");
  const pisa = (a, b) => msDeLocal(a.desde) < msDeLocal(b.hasta) && msDeLocal(a.hasta) > msDeLocal(b.desde);
  const por = Object.fromEntries(uids.map((u) => [u, { dias: 0, salidas: [] }]));
  for (const u of uids) {
    const mias = libres.filter((m) => m.uid === u).sort((a, b) => msDeLocal(a.desde) - msDeLocal(b.desde));
    const grupos = [];
    for (const m of mias) {
      const g = grupos.find((x) => x.some((y) => pisa(y, m)));
      g ? g.push(m) : grupos.push([m]);
    }
    for (const g of grupos) {
      const fecha = String(g[0].desde).slice(0, 10);
      const unidad = g.map(unidadDe).sort((a, b) => UNIDADES_SALIDA[b].vale - UNIDADES_SALIDA[a].vale)[0];
      let vale = UNIDADES_SALIDA[unidad].vale, motivo = "";
      if (juntas.some((j) => g.some((m) => pisa(j, m)))) { vale = 0; motivo = "salieron juntos"; }
      else if (conChicos && !conChicos(fecha)) { vale = 0; motivo = "ese día no estaban los chicos"; }
      por[u].dias += vale;
      por[u].salidas.push({ fecha, unidad, vale, motivo, marcas: g.map((m) => m.id || null), marcadas: g.length });
    }
  }
  const [x, y] = uids;
  const dif = x && y ? por[x].dias - por[y].dias : 0;
  return { por, aFavor: Math.abs(dif) < 1e-9 ? null : dif > 0 ? y : x, diferencia: Math.abs(dif) };
}

/* Una marca válida, o por qué no. */
export function validarMarca(m, uids = []) {
  const e = [];
  if (!m || !CLASES_MARCA.includes(m.clase)) e.push("falta qué fue");
  if (!m || !(m.uid === "*" || uids.includes(m.uid))) e.push("falta de quién");
  if (m && m.clase === "neutro" && m.uid !== "*") e.push("una salida juntos es de los dos");
  if (m && m.unidad !== undefined && !UNIDADES_SALIDA[m.unidad]) e.push("no se sabe si fue un día, una noche o un rato");
  if (!m || !(msDeLocal(m.hasta) > msDeLocal(m.desde))) e.push("el final tiene que ser después del principio");
  else if (msDeLocal(m.hasta) - msDeLocal(m.desde) > 3 * 86400000) e.push("una marca no pasa de tres días: para más, un acuerdo");
  return e;
}

/* Las marcas como intervalos del barrido. */
export function intervalosDeMarcas(marcas) {
  // nucleo-6: las libres y las «juntos» se cuentan en DÍAS (`saldoSalidas`),
  // no en horas: al barrido van sólo el trabajo y los chicos de la agenda.
  return (marcas || []).filter((m) => m && (m.clase === "productivo" || m.clase === "chicos") && msDeLocal(m.hasta) > msDeLocal(m.desde))
    .map((m) => ({ uid: m.clase === "neutro" ? "*" : m.uid, desdeMs: msDeLocal(m.desde), hastaMs: msDeLocal(m.hasta),
                   clase: m.clase, ninos: 0, marca: m.id || null }));
}

/* ¿Ya hay una marca de esa persona que se pisa con ésta? Para avisar ANTES
   de guardar («Florencia ya la marcó»), aunque guardarla igual no duplique. */
export function marcasQueSePisan(nueva, marcas) {
  const d = msDeLocal(nueva.desde), h = msDeLocal(nueva.hasta);
  const quien = nueva.clase === "neutro" ? "*" : nueva.uid;
  return (marcas || []).filter((m) => m && m.id !== nueva.id
    && (m.clase === "neutro" ? "*" : m.uid) === quien
    && msDeLocal(m.desde) < h && msDeLocal(m.hasta) > d);
}

/* ── Lo que propone Claude para la agenda (nucleo-8, 5-oct-2026) ─────────────
   Pedido de Mauro: dictar o mandar la captura de un flyer, que Claude lo
   interprete y que a cada uno le aparezca una tarjeta para ACEPTAR. Nada entra
   a la agenda de nadie sin ese toque: la agenda es de cada uno y la escribe su
   dueño, como siempre. Esto convierte la propuesta en la misma actividad que
   se carga a mano (agenda.js, guardarActividad), con las mismas reglas:
   clase obligatoria, y sin «hasta» sólo lo que empieza de noche — salvo que
   acá, como lo dictado suele no traer hora de fin, se supone una hora y se
   dice que se supuso. */
export const MODOS_AGENDA = {
  recordar: "para recordar",
  invitar:  "invitación",
  sugerida: "sugerida",
};
const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const sumarHora = (hhmm, min) => {
  const [h, m] = hhmm.split(":").map(Number); const t = h * 60 + m + min;
  return { hora: `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, pasa: t >= 1440 };
};
export const paraMi = (p, uid) => {
  const para = p && p.datos && p.datos.para;
  return Array.isArray(para) ? para.includes(uid) : para === uid;
};
export function actividadDePropuesta(d, uid) {
  const x = d || {};
  const motivos = [];
  const titulo = String(x.titulo || "").trim().slice(0, 120);
  const tipo = CLASES_ACTIVIDAD[x.tipo] ? x.tipo : null;
  if (!titulo) motivos.push("falta qué es");
  if (!tipo) motivos.push("falta si es trabajo, tarea, personal o con los chicos");
  if (!esISO(x.dia)) motivos.push("falta el día");
  if (!HORA_RE.test(String(x.hi || ""))) motivos.push("falta desde qué hora");
  if (motivos.length) return { ok: false, motivos };
  let hf = HORA_RE.test(String(x.hf || "")) ? x.hf : "";
  let supuesto = false;
  if (!hf && x.hi < HORA_NOCHE) { hf = sumarHora(x.hi, 60).hora; supuesto = true; }
  const desde = `${x.dia}T${x.hi}`;
  const hasta = !hf ? `${sumarDias(x.dia, 1)}T07:00` : `${hf <= x.hi ? sumarDias(x.dia, 1) : x.dia}T${hf}`;
  const marca = { uid, clase: CLASES_ACTIVIDAD[tipo].clase, desde, hasta, origen: "agenda", marcadoPor: uid };
  const mal = validarMarca(marca, [uid]);
  if (mal.length) return { ok: false, motivos: mal };
  const actividad = { titulo, dia: x.dia, desde, hasta, tipo, hf: hf || "",
    origen: "claude", modo: MODOS_AGENDA[x.modo] ? x.modo : "sugerida", recordar: !!x.recordar,
    lugar: String(x.lugar || "").slice(0, 120), imagen: /^https:\/\//.test(String(x.imagen || "")) ? String(x.imagen).slice(0, 400) : "" };
  const nota = String(x.nota || "").trim().slice(0, 300);
  if (nota) actividad.nota = nota;                         // nucleo-38
  return { ok: true, actividad, marca, supuesto };
}

/* El pedido a la IA que EDITABA la agenda (nucleo-9 a nucleo-39) se sacó el
   15-oct-2026. Mauro: «quiero que sea para hacer una consulta… no fue bueno
   editando». Lo que se agrega va por la ficha de cada cosa; la IA sólo
   contesta (ver las CONSULTAS, más abajo). */
export const PARA_DESEO = ["yo", "chicos", "familia"];
const sinAcento = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/* ── Las CUENTAS: lugares, vehículos y sus partes (nucleo-24, tiempos:V11) ────
   Mauro, 10-oct-2026: «hay que poder tener un control de los gastos de cada
   lugar y/o vehículo y/o persona… se hace un balance a pedido por cualquiera
   de los conceptos». Viven en `familia/cuentas` (mapa id → {nombre, clase,
   pais, padre, tareaId, orden}), como todo lo de la casa: sin regla nueva. Un
   depósito es una cuenta con `padre`: se mira sola o sumada a su lugar. Las
   PERSONAS no son cuentas: son el `uid` de quien pagó y el `para` de un
   movimiento (una persona o un chico). La plata no se separa: todo es de la
   administración de la familia; la cuenta sólo dice A QUÉ fue. */
export const CLASES_CUENTA = { lugar: "Lugar", vehiculo: "Vehículo", proyecto: "Proyecto" };
export function cuentasDe(doc) {
  const todas = Object.entries((doc && doc.cuentas) || {})
    .filter(([, c]) => c && typeof c.nombre === "string" && c.nombre.trim() && !c.baja)
    .map(([id, c]) => ({ id, nombre: c.nombre, clase: CLASES_CUENTA[c.clase] ? c.clase : "proyecto", pais: c.pais || "",
      padre: typeof c.padre === "string" ? c.padre : "", tareaId: c.tareaId || "", orden: c.orden || 0 }));
  const ids = new Set(todas.map((c) => c.id));
  for (const c of todas) if (!ids.has(c.padre) || c.padre === c.id) c.padre = "";
  const raices = todas.filter((c) => !c.padre).sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre));
  const out = [];
  for (const r of raices) {
    out.push({ ...r, nivel: 0, ruta: r.nombre });
    for (const h of todas.filter((c) => c.padre === r.id).sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre)))
      out.push({ ...h, nivel: 1, ruta: `${r.nombre} › ${h.nombre}` });
  }
  return out;
}
/* nucleo-50 (22-nov-2026, Mauro: «colores leves para agrupar»): cada proyecto —una cuenta de primer nivel
   de Plata → Cuentas— tiene un color, en el ORDEN de las cuentas; una parte (el depósito) usa el de su
   lugar. Pocos colores, apagados, que se distinguen también por la luz; ninguno es el dorado de «lo mío»
   ni el terracota de «familia» (los puntos de Hoy y del widget). La pantalla los usa al 10 % de fondo. */
export const COLORES_PROYECTO = ["#8fbf7f", "#7fa6dc", "#c89bd8", "#7fb4bf", "#d88fb5", "#b9b46e"];
export function colorDeProyecto(cuentas, id) {
  const cs = cuentas || [];
  const c = cs.find((x) => x.id === id);
  if (!c) return "";
  const raiz = c.padre ? (cs.find((x) => x.id === c.padre) || c) : c;
  const i = cs.filter((x) => x.nivel === 0).findIndex((x) => x.id === raiz.id);
  return i < 0 ? "" : COLORES_PROYECTO[i % COLORES_PROYECTO.length];
}
/** Una cuenta y sus partes (el depósito suma a su lugar). */
export const idsDeCuenta = (cuentas, id) => new Set([id, ...(cuentas || []).filter((c) => c.padre === id).map((c) => c.id)]);
/** nucleo-49 (20-nov-2026): «Hoy» muestra TAMBIÉN las tareas de siempre (`tareas/`), sin copiarlas:
    es la vista previa de la mudanza al criterio unificado. Entra cada tarea ABIERTA que no tiene nada
    abierto adentro (la que de verdad se hace; lo que contiene otras es una carpeta) y que es común o es
    mía. El proyecto sale como en `fichaDeProyecto`: la cuenta que tiene a la RAÍZ de la rama como
    `tareaId`, o la que se nombra en el título. El orden lo sigue poniendo `ordenarItems`: el día es
    «Para cuándo» (`limite`) y la importancia es la meta de la semana (`meta`). No escribe nada. */
/** De una tarea de los dos: 0 la tomé yo, 1 está libre, 2 la tomó otra persona. Una personal siempre es 1. */
export const turnoDeTarea = (t, uid) => (t.alcance === "personal" || !(t.encargados || []).length ? 1 : t.encargados.includes(uid) ? 0 : 2);
export function tareasComoItems(tareas, cuentas, uid, hoy) {
  const lista = (tareas || []).filter((t) => t && t.id);
  const porId = Object.fromEntries(lista.map((t) => [t.id, t]));
  const conHijaAbierta = new Set(lista.filter((t) => !t.hecho && t.parentId).map((t) => t.parentId));
  const raizDe = (t) => { let x = t, n = 0; while (x && x.parentId && porId[x.parentId] && n++ < 30) x = porId[x.parentId]; return x; };
  const lunes = lunesDe(hoy);
  const raices = new Map((cuentas || []).filter((c) => c.tareaId).map((c) => [c.tareaId, c]));
  const nombres = (cuentas || []).filter((c) => plano(c.nombre).length >= 3).map((c) => [plano(c.nombre), c]);
  return lista
    .filter((t) => !t.hecho && !conHijaAbierta.has(t.id) && !raices.has(t.id) && (t.alcance !== "personal" || t.duenio === uid))
    .map((t) => {
      const raiz = raizDe(t) || t;
      let c = raices.get(raiz.id) || null;
      if (!c) { const p = plano(t.titulo); const h = nombres.find(([n]) => p.includes(n)); c = h ? h[1] : null; }
      return { id: "f:" + t.id, tipo: "tarea", origen: "tareas", tareaId: t.id,
        titulo: String(t.titulo || "").slice(0, 120),
        espacio: t.alcance === "personal" ? "p-" + uid : "familia",
        importancia: t.meta && t.meta <= lunes ? 2 : 1,
        dia: esISO(t.limite) ? t.limite : null, hora: null, hecho: false,
        proyecto: c ? c.id : null, rama: raiz.id !== t.id ? String(raiz.titulo || "") : "",
        // nucleo-51: la que se repite vuelve sola (cuerpoHecha); para deshacer, cómo estaba.
        repite: leerRepite(t.repite), ultimaVez: esISO(t.ultimaVez) ? t.ultimaVez : null,
        encargados: t.alcance === "personal" || !Array.isArray(t.encargados) ? [] : t.encargados, turno: turnoDeTarea(t, uid) };
    });
}
/** nucleo-48: los ítems de un proyecto (y de sus partes, como el depósito de un lugar).
    Es lo que muestra la pantalla del proyecto y lo que pide cada sitio: una sola consulta. */
export const itemsDeProyecto = (items, cuentas, id) => {
  const ids = idsDeCuenta(cuentas, id);
  return (items || []).filter((i) => i && ids.has(i.proyecto));
};

/* La cuenta que se nombró, sin mayúsculas ni tildes, también por la ruta
   («depósito de general flores»). Si dos se parecen igual, ninguna. */
export function cuentaPorNombre(cuentas, nombre) {
  const n = plano(nombre); if (!n) return null;
  const exacta = (cuentas || []).filter((c) => plano(c.nombre) === n || plano(c.ruta) === n);
  if (exacta.length) return exacta.length === 1 ? exacta[0].id : ((exacta.find((c) => plano(c.ruta) === n) || {}).id || null);
  // Todas las palabras de la ruta están en lo dicho: gana la más específica
  // («depósito de general flores» es el depósito, no el lugar).
  const palabras = (t) => plano(t).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 1);
  const dichas = new Set(palabras(n));
  const ok = (cuentas || []).map((c) => ({ c, w: palabras(c.ruta) })).filter((x) => x.w.length && x.w.every((w) => dichas.has(w)))
    .sort((a, b) => b.w.length - a.w.length);
  if (ok.length && (ok.length === 1 || ok[0].w.length > ok[1].w.length)) return ok[0].c.id;
  const parte = (cuentas || []).filter((c) => plano(c.ruta).includes(n));
  return parte.length === 1 ? parte[0].id : null;
}

/* ── Las CONSULTAS (nucleo-24): las cuentas las hace el código ────────────────
   La IA entiende qué se pregunta; los números salen de acá, nunca de ella. Por
   moneda, siempre: reales, pesos y dólares no se suman. */
const enRango = (iso, desde, hasta) => esISO(iso) && (!desde || iso >= desde) && (!hasta || iso <= hasta);

/** Gastos y entradas que cumplen el filtro, con los totales por moneda y categoría, y lo que falta. */
export function balanceDe(movs, { cuentas = null, desde = "", hasta = "", categorias = [], para = "", uid = "" } = {}) {
  const lista = (movs || []).filter((m) => m && Number(m.monto) > 0 && MONEDAS.includes(m.moneda) && CATEGORIAS[m.categoria]
    && enRango(m.fecha, desde, hasta)
    && (!cuentas || cuentas.has(m.cuenta))
    && (!categorias.length || categorias.includes(m.categoria))
    && (!para || m.para === para)
    && (!uid || m.uid === uid))
    .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  const porMoneda = {};
  for (const m of lista) {
    const c = CATEGORIAS[m.categoria], v = Number(m.monto);
    const o = (porMoneda[m.moneda] = porMoneda[m.moneda] || { entro: 0, salio: 0, saldo: 0, porCategoria: {} });
    if (c.tipo === "entro") { o.entro += v; o.saldo += v; } else { o.salio += v; o.saldo -= v; }
    o.porCategoria[m.categoria] = (o.porCategoria[m.categoria] || 0) + (c.tipo === "entro" ? v : -v);
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  for (const o of Object.values(porMoneda)) {
    o.entro = r2(o.entro); o.salio = r2(o.salio); o.saldo = r2(o.saldo);
    for (const k of Object.keys(o.porCategoria)) o.porCategoria[k] = r2(o.porCategoria[k]);
  }
  // Lo que falta, dicho: gastos sin boleta y meses del período sin nada.
  const faltan = [];
  const sinBoleta = lista.filter((m) => CATEGORIAS[m.categoria].tipo === "salio" && !m.comprobanteUrl).length;
  if (sinBoleta) faltan.push(`${sinBoleta} gasto(s) sin boleta`);
  if (desde && hasta && lista.length) {
    const meses = new Set(lista.map((m) => m.fecha.slice(0, 7)));
    const vacios = [];
    for (let m = desde.slice(0, 7); m <= hasta.slice(0, 7) && vacios.length < 24; m = sumarMeses(m, 1)) if (!meses.has(m)) vacios.push(m);
    if (vacios.length) faltan.push(`sin ningún registro en ${vacios.join(", ")}`);
  }
  return { lista, porMoneda, faltan };
}

/** Las actividades de los chicos en un período: las suyas (de un chico, o de
 *  los dos si no se nombró a uno) y las de MI agenda marcadas «con los chicos». */
export function actividadesDeChicos({ eventos = [], actividades = {}, ninos = [], desde, hasta, nino = "" }) {
  const out = [];
  const nombreDe = (id) => ((ninos || []).find((n) => n.id === id) || {}).nombre || "";
  for (let d = desde; d && d <= hasta && out.length < 400; d = sumarDias(d, 1)) {
    for (const e of eventosDelDia(d, eventos)) {
      const de = (e.ninos || []).length ? e.ninos : (ninos || []).map((n) => n.id);
      if (nino && !de.includes(nino)) continue;
      out.push({ dia: d, hora: e.hora || "", horaFin: e.horaFin || "", titulo: e.titulo || "", origen: "chicos",
        de: de.length >= (ninos || []).length ? "los dos" : de.map(nombreDe).filter(Boolean).join(" y ") });
    }
    for (const a of Object.values(actividades || {})) {
      if (!a || a.dia !== d || a.tipo !== "ninos") continue;
      out.push({ dia: d, hora: String(a.desde || "").slice(11, 16), horaFin: a.hf || "", titulo: a.titulo || "", origen: "agenda", de: "con vos" });
    }
  }
  return out.sort((a, b) => a.dia.localeCompare(b.dia) || a.hora.localeCompare(b.hora));
}

/** Horas registradas en el reloj, por persona y por cuenta (por la tarea de la cuenta). */
export function horasPorCuenta(sesiones, tareas, cuentas, { desde = "", hasta = "", cuenta = "", uid = "" } = {}) {
  const porId = Object.fromEntries((tareas || []).map((t) => [t.id, t]));
  const raizDe = (id) => { let t = porId[id], n = 0; while (t && t.parentId && porId[t.parentId] && n++ < 30) t = porId[t.parentId]; return t ? t.id : ""; };
  const cuentaDeTarea = {};
  for (const c of cuentas || []) if (c.tareaId) cuentaDeTarea[c.tareaId] = c.id;
  const ids = cuenta ? idsDeCuenta(cuentas, cuenta) : null;
  const out = { total: 0, porPersona: {}, porCuenta: {}, n: 0 };
  for (const s of sesiones || []) {
    const h = Number(s.horas); if (!(h > 0)) continue;
    const dia = s.inicioMs ? isoDe(s.inicioMs) : String(s.dia || "");
    if (!enRango(dia, desde, hasta) || (uid && s.uid !== uid)) continue;
    const c = cuentaDeTarea[raizDe(s.tareaId)] || "";
    if (ids && !ids.has(c)) continue;
    out.total += h; out.n++;
    out.porPersona[s.uid] = (out.porPersona[s.uid] || 0) + h;
    out.porCuenta[c] = (out.porCuenta[c] || 0) + h;
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  out.total = r2(out.total);
  for (const k of Object.keys(out.porPersona)) out.porPersona[k] = r2(out.porPersona[k]);
  for (const k of Object.keys(out.porCuenta)) out.porCuenta[k] = r2(out.porCuenta[k]);
  return out;
}

/* ── El CIERRE de cada cuenta, por mes (nucleo-25, tiempos:V11) ─────────────
   Mauro: «debe cerrar un balance económico cada proyecto». Cerrar un mes
   guarda lo que dio —por moneda— y una FIRMA de esos números; si después
   entra o sale algo de ese mes, la firma ya no coincide y el cierre pide
   volver a cerrarse. Vive en `familia/cierres` (cierres.<cuenta>.<AAAA-MM>),
   como los repartos: sin regla nueva. La cuenta suma sus partes. */
export function balanceDelMes(movs, cuentas, cuentaId, mes) {
  const c = (cuentas || []).find((x) => x.id === cuentaId);
  const ids = c && c.nivel ? new Set([cuentaId]) : idsDeCuenta(cuentas, cuentaId);
  return balanceDe(movs, { cuentas: ids, desde: mes + "-01", hasta: mes + "-31" });
}
export const firmaBalance = (b) => JSON.stringify(Object.keys(b.porMoneda || {}).sort().map((m) => {
  const o = b.porMoneda[m];
  return [m, o.entro, o.salio, Object.keys(o.porCategoria).sort().map((k) => [k, o.porCategoria[k]])];
})) + "|" + (b.lista || []).length;
/** "abierto" (sin cerrar), "cerrado" (coincide) o "cambio" (se movió después). */
export function estadoCierre(guardado, actual) {
  if (!guardado || !guardado.firma) return "abierto";
  return guardado.firma === firmaBalance(actual) ? "cerrado" : "cambio";
}

export const CONSULTAS = { chicos: "las actividades de los chicos", agenda: "tu agenda", gastos: "gastos y entradas", balance: "un balance", horas: "horas registradas" };

/* ── Preguntarle a la IA (nucleo-40, 15-oct-2026) ───────────────────────────
   Mauro: «el pedido a la IA quiero que sea para hacer una consulta, como por
   ejemplo qué día tengo odontólogo… no fue bueno editando». La IA sólo
   ENTIENDE la pregunta y devuelve qué buscar; la respuesta la arma el código
   con lo que ve la sesión, igual que las cuentas de plata. Nada se escribe. */
const QUE_CONSULTA = Object.keys(CONSULTAS);
export function leerConsultaIA(texto) {
  let j = null;
  const t = String(texto || "").replace(/```(?:json)?/gi, "");
  try { j = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return null; }
  if (!j || typeof j !== "object") return null;
  const fecha = (x) => esISO(x) ? x : "";
  const que = QUE_CONSULTA.includes(j.que) ? j.que : "agenda";
  const buscar = [...new Set((Array.isArray(j.buscar) ? j.buscar : [j.buscar])
    .map((x) => plano(x)).filter((x) => x.length >= 3))].slice(0, 8);
  let desde = fecha(j.desde), hasta = fecha(j.hasta);
  if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
  return { tipo: "consulta", que, buscar, desde, hasta,
    ninos: (Array.isArray(j.ninos) ? j.ninos : []).map((x) => /^\s*chico\s*(\d{1,2})\s*$/i.exec(String(x))).filter(Boolean).map((m) => Number(m[1]) - 1),
    cuenta: String(j.cuenta || "").slice(0, 60),
    categorias: (Array.isArray(j.categorias) ? j.categorias : []).filter((c) => CATEGORIAS[c]).slice(0, 12),
    persona: ["yo", "otro"].includes(j.persona) ? j.persona : "",
    pregunta: String(j.pregunta || "").trim().slice(0, 200) };
}

/* ── La FICHA DE UN PROYECTO (nucleo-43, 15-oct-2026) ───────────────────────
   Mauro: «una interfaz para los proyectos como el de General Flores, donde se
   pueda visualizar toda la información que se va acumulando, en una pantalla
   por proyecto». Un proyecto es una CUENTA de `familia/cuentas` (con sus
   partes, como el depósito) y junta lo que ya existe en Tiempos, sin copiarlo:
   · las tareas de su árbol (la raíz es `tareaId` de la cuenta) y las que lo
     nombran en el título;
   · lo que la agenda y los chicos tienen que lo nombra, de un mes atrás a
     seis adelante, y los avisos que lo nombran;
   · la plata: los movimientos y las líneas de extracto de esa cuenta, con lo
     de los últimos doce meses por moneda;
   · lo que se le anota a la cuenta misma: `enlaces` (documentos) y `notas`
     (la bitácora: charlas, trabajos, compromisos), MAPAS en `familia/cuentas`
     para que dos teléfonos no se pisen. Sin colección ni regla nuevas. */
export function fichaDeProyecto({ id, cuentasDoc = {}, tareas = [], movs = [], actividades = {}, piezas = [], eventos = [], ninos = [], alertas = [], hoy }) {
  const cuentas = cuentasDe(cuentasDoc);
  const c = cuentas.find((x) => x.id === id);
  if (!c) return null;
  const crudo = ((cuentasDoc && cuentasDoc.cuentas) || {})[id] || {};
  const ids = idsDeCuenta(cuentas, id);
  const nombre = plano(c.nombre);
  const nombra = (t) => nombre.length >= 3 && plano(t).includes(nombre);
  const porId = Object.fromEntries((tareas || []).map((t) => [t.id, t]));
  const raizDe = (t) => { let x = t, n = 0; while (x && x.parentId && porId[x.parentId] && n++ < 30) x = porId[x.parentId]; return x; };
  const suyas = (tareas || []).filter((t) => t && t.id !== c.tareaId && ((c.tareaId && (raizDe(t) || {}).id === c.tareaId) || nombra(t.titulo)));
  const deLaCuenta = (movs || []).filter((m) => m && ids.has(m.cuenta)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const lista = (m) => Object.entries(m && typeof m === "object" ? m : {}).map(([k, v]) => ({ id: k, ...(v || {}) }));
  return {
    cuenta: c,
    partes: cuentas.filter((x) => x.padre === id),
    pendientes: suyas.filter((t) => !t.hecho).sort((a, b) => String(a.titulo).localeCompare(String(b.titulo))),
    hechas: suyas.filter((t) => t.hecho).slice(0, 30),
    agenda: buscarEnAgenda({ actividades, piezas, eventos, ninos, palabras: nombre.length >= 3 ? [c.nombre] : [], desde: sumarDias(hoy, -30), hasta: sumarDias(hoy, 180), hoy }),
    avisos: (alertas || []).filter((a) => a && esISO(a.dia) && a.dia >= hoy && nombra(`${a.texto || ""} ${a.lugar || ""}`))
      .sort((a, b) => `${a.dia}${a.hora}`.localeCompare(`${b.dia}${b.hora}`)),
    movimientos: deLaCuenta.slice(0, 40),
    plata: balanceDe(deLaCuenta, { desde: sumarDias(hoy, -365) }).porMoneda,
    enlaces: lista(crudo.enlaces).filter((e) => /^https:\/\//.test(String(e.url || ""))).sort((a, b) => String(a.titulo).localeCompare(String(b.titulo))),
    notas: lista(crudo.notas).filter((n) => n.texto).sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || ""))),
  };
}

/** Lo que cae en el período y nombra alguna de las palabras: mi agenda (actividades
 *  y tareas con día) y las de los chicos. Sin palabras, todo el período. Sin
 *  período y con palabras, de dos meses atrás a seis adelante: «¿qué día tengo
 *  el odontólogo?» no dice cuándo. Una misma cosa no sale dos veces. */
export function buscarEnAgenda({ actividades = {}, piezas = [], eventos = [], ninos = [], palabras = [], desde = "", hasta = "", hoy, nino = "" }) {
  const d0 = desde || (palabras.length ? sumarDias(hoy, -60) : hoy);
  const d1 = hasta || (palabras.length ? sumarDias(hoy, 180) : sumarDias(d0, 6));
  const raiz = (w) => w.length > 4 ? w.replace(/(es|s)$/, "") : w;
  const ps = palabras.map((w) => raiz(plano(w)));
  const nombra = (x) => !ps.length || ps.some((w) => plano(`${x.titulo} ${x.lugar || ""} ${x.nota || ""}`).includes(w));
  const out = [];
  for (const a of Object.values(actividades || {})) {
    if (!a || !esISO(a.dia) || a.dia < d0 || a.dia > d1) continue;
    out.push({ dia: a.dia, hora: String(a.desde || "").slice(11, 16), horaFin: a.hf || String(a.hasta || "").slice(11, 16),
      titulo: a.titulo || "", lugar: a.lugar || "", nota: a.nota || "", de: a.tipo === "ninos" ? "con los chicos" : "" });
  }
  for (const p of piezas || []) if (p && esISO(p.dia) && p.dia >= d0 && p.dia <= d1)
    out.push({ dia: p.dia, hora: p.hora || "", horaFin: p.hasta || "", titulo: p.titulo || "", lugar: p.lugar || "", nota: p.nota || "", de: "tarea" });
  for (const e of actividadesDeChicos({ eventos, actividades: {}, ninos, desde: d0, hasta: d1, nino }))
    out.push({ ...e, de: e.de === "los dos" ? "los chicos" : e.de });
  const vistos = new Set();
  return out.filter(nombra).filter((x) => {
    const k = `${x.dia}|${x.hora}|${plano(x.titulo)}`;
    if (vistos.has(k)) return false;
    vistos.add(k); return true;
  }).sort((a, b) => a.dia.localeCompare(b.dia) || a.hora.localeCompare(b.hora)).slice(0, 60);
}

/* ── Los nombres de los chicos no viajan a la IA (nucleo-22) ─────────────────
   Con las actividades de los chicos, la IA necesita saber de quién es cada
   una, y lo dictado los nombra. Antes de mandar, cada nombre pasa a «Chico1»,
   «Chico2» (en el orden de familia/config), y lo que vuelve se traduce de
   vuelta. Los nombres no entran al código: salen de la base, como siempre. */
const LETRAS = { a: "aáàâä", e: "eéèêë", i: "iíìîï", o: "oóòôö", u: "uúùûü", n: "nñ" };
const patronNombre = (n) => [...sinAcento(n)].map((c) => LETRAS[c] ? `[${LETRAS[c]}]` : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("");
export function escudarNombres(texto, ninos) {
  let t = String(texto || "");
  (ninos || []).forEach((n, i) => {
    const nom = String((n && n.nombre) || "").trim();
    if (nom.length < 2) return;
    t = t.replace(new RegExp(`(^|[^\\p{L}])${patronNombre(nom)}(?![\\p{L}])`, "giu"), `$1Chico${i + 1}`);
  });
  return t;
}
export function devolverNombres(texto, ninos) {
  return String(texto || "").replace(/\bChico(\d{1,2})\b/g, (m, k) => ((ninos || [])[Number(k) - 1] || {}).nombre || m);
}
/* ── Los deseos con frecuencia (nucleo-12, 5-oct-2026) ──────────────────────
   «Cuando lo que se guarda es un flyer de una actividad semanal, que quede
   registrado que es algo con frecuencia, y cuando yo quiera saber qué se
   puede hacer hoy ya tenga esa información, además de las especiales con una
   fecha exclusiva» (Mauro). Un deseo lleva `dias` (0 = domingo … 6 = sábado,
   como Date.getDay) si se repite cada semana, o `fecha` si es una vez; las
   dos cosas no: si vienen las dos, gana la fecha, que es más precisa. */
const NOMBRES_DIA = { domingo: 0, dom: 0, lunes: 1, lun: 1, martes: 2, mar: 2, miercoles: 3, mie: 3, jueves: 4, jue: 4,
  viernes: 5, vie: 5, sabado: 6, sab: 6 };
export function leerDias(x) {
  const out = new Set();
  for (const d of Array.isArray(x) ? x : String(x || "").split(/[,\sy]+/)) {
    if (Number.isInteger(d) && d >= 0 && d <= 6) { out.add(d); continue; }
    // «sábados» → «sabado»; «lunes» ya termina en s y está tal cual.
    const t = String(d).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const m = t in NOMBRES_DIA ? NOMBRES_DIA[t] : NOMBRES_DIA[t.replace(/s$/, "")];
    if (m !== undefined) out.add(m);
  }
  return [...out].sort((a, b) => a - b);
}
export function frecuenciaDeseo(a) {
  const hora = (h) => HORA_RE.test(String(h || "")) ? h : "";
  const fecha = esISO(a && a.fecha) ? a.fecha : "";
  return { dias: fecha ? [] : leerDias(a && a.dias), fecha, hi: hora(a && a.hi), hf: hora(a && a.hf) };
}
/* Lo que se puede hacer ese día: los deseos que caen ese día de la semana o
   en esa fecha, de los dos, salvo los descartados; por hora. */
export function posiblesDelDia(deseos, iso) {
  const w = diaSemana(iso);
  return (deseos || [])
    .filter((d) => d && d.estado !== "descartado" && (d.fecha ? d.fecha === iso : Array.isArray(d.dias) && d.dias.includes(w)))
    .sort((a, b) => String(a.hi || "99").localeCompare(String(b.hi || "99")) || String(a.titulo).localeCompare(String(b.titulo)));
}
/* «martes y jueves · 18:00–19:00», «sáb 12/10 · 15:00», o lo que dijo `cuando`. */
export function textoFrecuencia(d) {
  const h = d.hi ? d.hi + (d.hf ? "–" + d.hf : "") : "";
  let q = "";
  if (d.fecha) q = d.fecha.slice(8) + "/" + d.fecha.slice(5, 7);
  else if (Array.isArray(d.dias) && d.dias.length) {
    const ns = d.dias.map((i) => DIAS[i]);
    q = d.dias.length === 7 ? "todos los días" : "cada " + (ns.length > 1 ? ns.slice(0, -1).join(", ") + " y " + ns[ns.length - 1] : ns[0]);
  }
  return [q, h].filter(Boolean).join(" · ") || d.cuando || "";
}

const plano = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/* nucleo-38: lo que se pega a la IA puede ser una confirmación entera, con
   la cédula, el teléfono y el mail de quien reservó (el 13-oct, una de una
   oficina). Nada de eso hace falta para agendar, y no tiene por qué salir:
   se cambia por «[dato]» antes de mandarlo. Una fecha o una hora no se
   tocan. */
export function sinDatosPersonales(texto) {
  return String(texto || "")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[dato]")
    .replace(/\b\d{1,2}\.\d{3}\.\d{3}-?\d\b/g, "[dato]")
    .replace(/(^|[^\d-])(\+?\d[\d ]{6,}\d)(?![\d-])/g, (t, a, m) => m.replace(/\D/g, "").length >= 7 ? a + "[dato]" : t);
}

/* El dictado del teléfono, en Android, a veces repite lo que va entendiendo:
   «el el jueves el jueves llevo el jueves llevo los niños…» (captura de
   Mauro, 5-oct-2026). Se parte en tramos que empiezan con la misma palabra y
   se tira cada tramo que es el comienzo del siguiente. Un texto sin
   repeticiones queda igual. */
export function limpiarDictado(texto) {
  const pal = String(texto || "").trim().split(/\s+/).filter(Boolean);
  if (pal.length < 3) return pal.join(" ");
  const tramos = [];
  for (const w of pal) {
    const ult = tramos[tramos.length - 1];
    if (!ult || plano(w) === plano(ult[0])) tramos.push([w]); else ult.push(w);
  }
  const esComienzo = (x, y) => x.length <= y.length && x.every((w, i) => plano(w) === plano(y[i]));
  const quedan = tramos.filter((t, i) => !(i + 1 < tramos.length && esComienzo(t, tramos[i + 1])));
  return quedan.flat().join(" ");
}

/* ── La pizarra del teléfono y el mes de la agenda (nucleo-14, app-16) ──────
   tiempos:V7, 7-oct-2026. Lo usan pizarra.js y agenda.js; vive acá para que
   el banco lo pruebe sin pantalla. */
/** Lo que está en MI pizarra (la del widget), pendiente primero. */
export const enMiPizarra = (tareas, uid) => (tareas || [])
  .filter((t) => t && t.pizarra && t.pizarra[uid] === true)
  .sort((a, b) => Number(!!a.hecho) - Number(!!b.hecho) || String(a.titulo).localeCompare(String(b.titulo)));

/** Lo que se puede poner: lo que veo, sin hacer, agrupado por ámbito (el tipo heredado). */
export function paraElegirPorCategoria(tareas, uid) {
  const { porId } = arbol(tareas || []);
  const grupos = {};
  for (const t of tareas || []) {
    if (!t || t.hecho) continue;
    if (t.alcance === "personal" && t.duenio !== uid) continue;
    const k = tipoHeredado(t, porId);
    (grupos[k] = grupos[k] || []).push({ ...t, ruta: rutaDe(t, porId) });
  }
  for (const k of Object.keys(grupos)) grupos[k].sort((a, b) => a.ruta.localeCompare(b.ruta));
  return grupos;
}
export const rutaDe = (t, porId) => { const r = []; let x = t, n = 0; while (x && n++ < 8) { r.unshift(x.titulo || ""); x = x.parentId ? porId[x.parentId] : null; } return r.join(" › "); };


/** Cuántas cosas tiene un día de MI agenda: actividades, lo agendado con día
 *  y las actividades de los chicos. Para el mes, que sólo cuenta. */
export function cuentaDelDia(d, agenda, actividades, eventos) {
  const acts = Object.values(actividades || {}).filter((a) => a && a.dia === d).length;
  const ag = Object.values(agenda || {}).filter((m) => m && m.dia === d).length;
  return { acts, ag, chicos: eventos.length };
}


/* ── Mis lugares (nucleo-17, 7-oct-2026, tiempos:V7) ───────────────────────
   Mauro: «la app debería tener acceso a mi ubicación: si estoy en Uruguay mi
   casa es una, si estoy en Florianópolis es otra; y que se guarde una lista de
   direcciones de los lugares de las actividades». Las direcciones viven en
   `agendas/{uid}` (sólo su dueño: ni el otro ni el agente las leen) y NUNCA en
   el código, que es público. Para el viaje se le pasan a la IA del plan. */

/** En qué país está, con la ubicación aproximada: Uruguay por su recuadro; si no, Brasil. */
export function paisDe(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return "";
  return lat >= -35.1 && lat <= -30.08 && lon >= -58.5 && lon <= -53.08 ? "UY" : "BR";
}
export const PAISES_CASA = { UY: "Uruguay", BR: "Brasil" };

/** La clave de un lugar: su nombre sin acentos ni mayúsculas, para no anotarlo dos veces. */
export const claveLugar = (nombre) => String(nombre || "").toLowerCase().normalize("NFD")
  .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

/** Si el lugar no está en la lista, la entrada nueva (sin dirección todavía); si está, null. */
export function lugarNuevo(lugares, nombre) {
  const n = String(nombre || "").trim().slice(0, 80), k = claveLugar(n);
  if (!k || (lugares || {})[k]) return null;
  return [k, { nombre: n, direccion: "" }];
}

/* ── ¿Ya existe? (nucleo-18, 8-oct-2026, tiempos:V7) ───────────────────────
   Mauro: «cuando le doy a agregar, revisar que esa tarea no existe ya en mi
   lista; si existe, me pregunta si es la misma o si agrega una nueva». Se
   compara por palabras con sentido (sin acentos, sin «el», «de», «para»…):
   las que comparten la mayoría de las palabras de la más corta se ofrecen. */
const VACIAS = new Set(["el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "a", "al", "en", "y", "o", "para", "por", "con", "que", "se", "mi", "mis", "su", "sus", "lo"]);
export const palabrasDe = (t) => sinAcentoN(t).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 1 && !VACIAS.has(w))
  .map((w) => w.length > 4 ? w.replace(/(es|s)$/, "") : w);
function sinAcentoN(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
/** Las candidatas parecidas a `titulo`, la más parecida primero (hasta 4). */
export function parecidas(titulo, candidatas) {
  const a = new Set(palabrasDe(titulo));
  if (!a.size) return [];
  return (candidatas || []).map((c) => {
    const b = new Set(palabrasDe(c.titulo));
    if (!b.size) return null;
    let comunes = 0; for (const w of a) if (b.has(w)) comunes++;
    const p = comunes / Math.min(a.size, b.size);
    return p >= 0.6 ? { ...c, p } : null;
  }).filter(Boolean).sort((x, y) => y.p - x.p).slice(0, 4);
}

/* ── Las finanzas de la familia (nucleo-19, 8-oct-2026, tiempos:V9) ──────────
   Mauro: «un control de gastos, para identificar el dinero que se ocupa en el
   mantenimiento y en gastos personales… cruzando los tiempos de cada uno se
   divide el sobrante… si uno produce y el otro se ocupa de los niños ese día,
   el dinero es mitad y mitad del neto. Si uno sale y el otro no, la salida a
   favor… si a fin de mes no se regulan las salidas, se resuelve en la división
   de dinero». Y: «hay que establecer un estimativo de gastos anuales para
   saber el prorrateo de la temporada y lo que sería dinero libre».

   EL AÑO (presupuesto): cada gasto que se repite —la luz, la patente, la
   cuota de la escuela— es un CONCEPTO con su monto por vez y cada cuántos
   meses vence. Vive en `familia/presupuesto` (un mapa, para que dos teléfonos
   no se pisen). Lo que cuesta el año, dividido 12, es la RESERVA del mes: lo
   que hay que apartar todos los meses aunque ese mes no venza nada. Así un
   negocio de temporada no parece rico en enero y pobre en junio.

   EL REPARTO del mes, por moneda (nunca se suman monedas):
     libre    = lo que entró − la reserva del mes
     a cada uno, la mitad (producir y estar con los chicos pesan igual)
     el valor de un día = libre ÷ los días del mes
     las salidas no equiparadas: quien salió de más le pasa al otro
       (días de diferencia × valor del día), nunca más que su mitad
     y lo que cada uno gastó en lo PERSONAL ya lo retiró: se descuenta de su parte. */
export const CADAS = { 1: "todos los meses", 2: "cada dos meses", 3: "cada tres meses", 6: "cada seis meses", 12: "una vez al año" };
export const PAISES = { UY: "Uruguay", BR: "Brasil", AR: "Argentina" };
const mesNum = (mes) => Number(String(mes).slice(0, 4)) * 12 + Number(String(mes).slice(5, 7)) - 1;
export const esMes = (x) => typeof x === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
export const sumarMeses = (mes, n) => { const t = mesNum(mes) + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, "0")}`; };
export const diasDelMes = (mes) => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();

/* Un concepto bien formado, o por qué no. El monto 0 vale: «todavía sin estimar». */
export function validarConcepto(c) {
  const e = [];
  if (!c || !String(c.nombre || "").trim()) e.push("falta el nombre");
  if (!c || !(Number(c.monto) >= 0) || c.monto === "" || c.monto === null) e.push("el monto va en números (0 si todavía no sabés)");
  if (!c || !MONEDAS.includes(c.moneda)) e.push("falta la moneda");
  if (!c || !CATEGORIAS[c.categoria] || CATEGORIAS[c.categoria].tipo !== "salio") e.push("falta de qué es el gasto");
  if (!c || !CADAS[c.cada]) e.push("falta cada cuánto vence");
  if (!c || !(Number(c.mes) >= 1 && Number(c.mes) <= 12)) e.push("falta en qué mes vence");
  if (c && c.total != null && c.total !== "" && !(Number(c.total) > 0)) e.push("el total de una deuda va en números");
  return e;
}

/* ¿Vence este concepto en ese mes? `mes` (1-12) es un mes en que vence;
   desde ahí, cada `cada` meses. `desde`/`hasta` (AAAA-MM) lo acotan. */
export function vence(c, mes) {
  if (!c || c.activo === false || !CADAS[c.cada] || !esMes(mes)) return false;
  if (esMes(c.desde) && mes < c.desde) return false;
  if (esMes(c.hasta) && mes > c.hasta) return false;
  const m = Number(mes.slice(5, 7));
  return (((m - Number(c.mes)) % c.cada) + c.cada) % c.cada === 0;
}

/* Lo que cuesta un concepto en un año. */
/* nucleo-31 (11-oct-2026): un concepto puede tener TEMPORADA — Mauro: «el
   agua de Casan anda en unos 150 por mes fuera de temporada y llega a 1.500 a
   2.000 en temporada; la luz, 800 en temporada y 150 fuera». `temporada` =
   { meses: [12, 1, 2], monto }: en esos meses vale ese monto; el resto, `monto`. */
export const TEMPORADA = [12, 1, 2];
export const montoDelMes = (c, mesNro) => {
  const t = c && c.temporada;
  const enTemp = t && Number(t.monto) >= 0 && (Array.isArray(t.meses) && t.meses.length ? t.meses : TEMPORADA).map(Number).includes(Number(mesNro));
  return Number(enTemp ? t.monto : (c && c.monto) || 0);
};
export const anualDe = (c) => {
  if (!c || c.activo === false || !CADAS[c.cada]) return 0;
  if (!c.temporada) return Number(c.monto || 0) * 12 / c.cada;
  let t = 0;
  for (let m = 1; m <= 12; m++) if ((((m - Number(c.mes || 1)) % c.cada) + c.cada) % c.cada === 0) t += montoDelMes(c, m);
  return Math.round(t * 100) / 100;
};

/* El presupuesto del año, por moneda: total, lo que cuenta para el libre
   (todo menos los gastos del negocio, que ya vienen descontados de su neto),
   por categoría, y cuántos conceptos faltan estimar. */
export function presupuestoAnual(conceptos) {
  const out = {};
  for (const [, c] of Object.entries(conceptos || {})) {
    if (!c || c.activo === false || !MONEDAS.includes(c.moneda) || !CATEGORIAS[c.categoria]) continue;
    const o = (out[c.moneda] = out[c.moneda] || { total: 0, enLibre: 0, porCategoria: {}, sinEstimar: 0 });
    const a = anualDe(c);
    o.total += a;
    if (CATEGORIAS[c.categoria].reparto !== "negocio") o.enLibre += a;
    o.porCategoria[c.categoria] = (o.porCategoria[c.categoria] || 0) + a;
    if (!(Number(c.monto) > 0)) o.sinEstimar++;
  }
  for (const o of Object.values(out)) { o.total = redondo(o.total); o.enLibre = redondo(o.enLibre); o.reservaMes = redondo(o.enLibre / 12); }
  return out;
}
const redondo = (n) => Math.round(n * 100) / 100;

/* ── Los TOTALES de Fijos y cómo vence cada uno (nucleo-33, 11-oct-2026) ─────
   Florencia, desde el globo 💡: «en Fijos quiero el total mensual y el total
   anual sumados… y una descripción de los valores que son anuales con su
   prorrateo mensual estimado y los que son mensuales». Los mismos conceptos
   que la planilla (activos y no `base`), POR MONEDA: pesos, reales y dólares
   no se suman nunca. «Por mes» es el año ÷ 12, o sea lo que hay que apartar. */
export function totalesFijos(conceptos) {
  const out = {};
  for (const [, c] of Object.entries(conceptos || {})) {
    if (!c || c.activo === false || c.base || !MONEDAS.includes(c.moneda)) continue;
    const o = (out[c.moneda] = out[c.moneda] || { anual: 0, porMes: 0, n: 0, sinEstimar: 0 });
    o.anual += anualDe(c); o.n++;
    if (!(Number(c.monto) > 0)) o.sinEstimar++;
  }
  for (const o of Object.values(out)) { o.anual = redondo(o.anual); o.porMes = redondo(o.anual / 12); }
  return out;
}
/** Cómo vence un concepto, para decirlo en una línea: si es mensual (lo que se
 *  paga es lo que cuesta cada mes) o si se prorratea (se paga de a una vez y
 *  por mes hay que apartar el año ÷ 12). */
export function comoVence(c) {
  if (!c || !CADAS[c.cada]) return { mensual: false, texto: "", porMes: 0, anual: 0 };
  const anual = anualDe(c), porMes = redondo(anual / 12);
  const mensual = Number(c.cada) === 1 && !c.temporada;
  const texto = mensual ? "mensual"
    : Number(c.cada) === 1 ? "mensual, distinto en temporada (dic–feb): prorrateado"
    : `${CADAS[c.cada]}: prorrateado`;
  return { mensual, texto, porMes, anual };
}

/* La grilla de la planilla: cada concepto, qué pasa en cada mes. */
/* nucleo-30 (11-oct-2026): un concepto `base: true` es lo que cuesta una
   CATEGORÍA entera (el súper, el combustible), sacado de los extractos —
   no una boleta que se paga. Cuenta en el Año y en el costo de funcionamiento,
   pero no va a la planilla de Fijos ni se reclama como «sin pago». */
export function fijosDeMeses(conceptos, movs, meses) {
  return Object.entries(conceptos || {}).filter(([, c]) => c && c.activo !== false && !c.base)
    .sort((a, b) => String(a[1].pais || "").localeCompare(String(b[1].pais || "")) || String(a[1].nombre).localeCompare(String(b[1].nombre)))
    .map(([id, c]) => {
      const pagos = (movs || []).filter((m) => m && m.fijo === id && Number(m.monto) > 0);
      const celdas = meses.map((mes) => {
        const pagado = redondo(pagos.filter((m) => String(m.fecha || "").slice(0, 7) === mes).reduce((t, m) => t + Number(m.monto), 0));
        return { mes, toca: vence(c, mes), pagado };
      });
      const deuda = Number(c.total) > 0 ? { total: Number(c.total), queda: redondo(Math.max(0, Number(c.total) - pagos.reduce((t, m) => t + Number(m.monto), 0))) } : null;
      return { id, ...c, celdas, deuda };
    });
}

/* ── El AJUSTE TRIMESTRAL (nucleo-26, 10-oct-2026, tiempos:V11) ────────────
   Mauro: «resumir un neto de todos los ingresos descontando todos los gastos
   fijos que se declaren… haciendo ajustes trimestrales además de los balances,
   identificando los gastos que son fijos para tener un costo estimado de
   funcionamiento». Por trimestre y por moneda: lo que entró, lo que salió en
   fijos (pagos de un concepto del Año) y en lo demás, y el neto; el COSTO DE
   FUNCIONAMIENTO estimado (lo del Año ÷ 4) contra lo que entró; y, concepto
   por concepto, lo estimado contra lo pagado, para corregir el monto. Además,
   los gastos que se repiten mes a mes y todavía no son un concepto. */
export const trimestreDe = (mes) => `${String(mes).slice(0, 4)}-T${Math.floor((Number(String(mes).slice(5, 7)) - 1) / 3) + 1}`;
export const esTrimestre = (t) => typeof t === "string" && /^\d{4}-T[1-4]$/.test(t);
export const mesesDelTrimestre = (t) => {
  const y = t.slice(0, 4), q = Number(t.slice(-1));
  return [1, 2, 3].map((i) => `${y}-${String((q - 1) * 3 + i).padStart(2, "0")}`);
};
export const sumarTrimestres = (t, n) => {
  const k = Number(t.slice(0, 4)) * 4 + Number(t.slice(-1)) - 1 + n;
  return `${Math.floor(k / 4)}-T${(k % 4) + 1}`;
};

export function ajusteTrimestral({ conceptos = {}, movs = [], trimestre, hoyMes = "9999-12" }) {
  const meses = mesesDelTrimestre(trimestre), desde = meses[0] + "-01", hasta = meses[2] + "-31";
  const delTrim = (movs || []).filter((m) => m && Number(m.monto) > 0 && MONEDAS.includes(m.moneda) && CATEGORIAS[m.categoria]
    && String(m.fecha || "") >= desde && String(m.fecha || "") <= hasta);
  const pres = presupuestoAnual(conceptos);
  const porMoneda = {};
  const o = (mon) => (porMoneda[mon] = porMoneda[mon] || { entro: 0, fijos: 0, variables: 0, salio: 0, neto: 0, costoEstimado: 0, netoContraCosto: 0 });
  for (const m of delTrim) {
    const x = o(m.moneda), v = Number(m.monto);
    if (CATEGORIAS[m.categoria].tipo === "entro") x.entro += v;
    else { x.salio += v; if (m.fijo && conceptos[m.fijo]) x.fijos += v; else x.variables += v; }
  }
  for (const [mon, p] of Object.entries(pres)) o(mon).costoEstimado = p.enLibre / 4;
  for (const x of Object.values(porMoneda)) {
    for (const k of Object.keys(x)) x[k] = redondo(x[k]);
    x.neto = redondo(x.entro - x.salio);
    x.netoContraCosto = redondo(x.entro - x.costoEstimado);
  }
  // Concepto por concepto: lo estimado y lo pagado en el trimestre.
  const conceptosT = [];
  const faltan = [];
  for (const [id, c] of Object.entries(conceptos || {})) {
    if (!c || c.activo === false || !MONEDAS.includes(c.moneda) || c.base) continue;
    const vencen = meses.filter((mes) => vence(c, mes));
    const pagos = delTrim.filter((m) => m.fijo === id);
    if (!vencen.length && !pagos.length) continue;
    const estimado = redondo(vencen.reduce((t, mes) => t + montoDelMes(c, Number(mes.slice(5, 7))), 0));
    const real = redondo(pagos.reduce((t, m) => t + Number(m.monto), 0));
    const porVez = pagos.length ? redondo(real / pagos.length) : 0;
    const sinPagar = vencen.filter((mes) => mes <= hoyMes && !pagos.some((m) => String(m.fecha).slice(0, 7) === mes));
    if (sinPagar.length) faltan.push(`«${c.nombre}» sin pago registrado en ${sinPagar.join(", ")}`);
    conceptosT.push({ id, nombre: c.nombre, moneda: c.moneda, categoria: c.categoria, cada: c.cada, monto: Number(c.monto || 0),
      vencen: vencen.length, pagos: pagos.length, estimado, real, diferencia: redondo(real - estimado), porVez,
      sugerido: pagos.length && Math.abs(porVez - Number(c.monto || 0)) >= 0.01 ? porVez : null });
  }
  conceptosT.sort((a, b) => Math.abs(b.diferencia) - Math.abs(a.diferencia) || a.nombre.localeCompare(b.nombre));
  for (const [mon, p] of Object.entries(pres)) if (p.sinEstimar) faltan.push(`${p.sinEstimar} gasto(s) del Año en ${mon} sin monto estimado`);
  if (!Object.keys(pres).length) faltan.push("todavía no hay gastos del Año: sin ellos no hay costo de funcionamiento");
  return { trimestre, meses, porMoneda, conceptos: conceptosT, faltan };
}

/* Los gastos que se repiten (en 3 meses distintos o más de los últimos 6) y
   no son pagos de un concepto: candidatos a sumar al Año. Se agrupan por
   moneda, categoría y comercio (o detalle). */
export function posiblesFijos(movs, conceptos, hastaMes, meses = 6) {
  const desdeMes = sumarMeses(hastaMes, -(meses - 1));
  const yaHay = new Set(Object.values(conceptos || {}).filter(Boolean).map((c) => plano(c.nombre)));
  const g = {};
  for (const m of movs || []) {
    if (!m || m.fijo || !(Number(m.monto) > 0) || !MONEDAS.includes(m.moneda) || (CATEGORIAS[m.categoria] || {}).tipo !== "salio") continue;
    const mes = String(m.fecha || "").slice(0, 7);
    if (!esMes(mes) || mes < desdeMes || mes > hastaMes) continue;
    const quien = plano(m.comercio || m.detalle || "");
    if (!quien) continue;
    const k = [m.moneda, m.categoria, quien].join("|");
    const x = (g[k] = g[k] || { nombre: m.comercio || m.detalle, moneda: m.moneda, categoria: m.categoria, meses: new Set(), total: 0, n: 0 });
    x.meses.add(mes); x.total += Number(m.monto); x.n++;
  }
  return Object.values(g).filter((x) => x.meses.size >= 3 && !yaHay.has(plano(x.nombre)))
    .map((x) => ({ nombre: x.nombre, moneda: x.moneda, categoria: x.categoria, meses: x.meses.size, porMes: redondo(x.total / x.meses.size) }))
    .sort((a, b) => b.meses - a.meses || b.porMes - a.porMes);
}
/* La firma del trimestre, para confirmarlo los dos (como el reparto). */
export const firmaTrimestre = (aj) => JSON.stringify(Object.keys(aj.porMoneda).sort().map((m) => [m, aj.porMoneda[m]]))
  + "|" + aj.conceptos.map((c) => c.id + ":" + c.monto + ":" + c.real).join(",");

/* El reparto de UN mes. `salidas` es lo que devuelve `saldoSalidas` para ese
   mes; `uids`, los dos. Devuelve, por moneda, todos los pasos de la cuenta:
   la pantalla los muestra, porque un número sin su cuenta no se discute. */
export function repartoDelMes({ movs = [], conceptos = {}, mes, uids = [], salidas = null } = {}) {
  const desde = mes + "-01", hasta = mes + "-31";
  const real = disponible(movs, { desde, hasta });
  const pres = presupuestoAnual(conceptos);
  const dias = diasDelMes(mes);
  const personal = {};
  for (const m of movs || []) {
    if (!m || String(m.fecha || "").slice(0, 7) !== mes || (CATEGORIAS[m.categoria] || {}).reparto !== "personal" || !(Number(m.monto) > 0)) continue;
    const k = m.moneda + "|" + m.uid;
    personal[k] = (personal[k] || 0) + Number(m.monto);
  }
  const out = {};
  for (const mon of new Set([...Object.keys(real), ...Object.keys(pres)])) {
    const r = real[mon] || { entro: 0, mantenimiento: 0, chicos: 0, personal: 0 };
    const p = pres[mon];
    const sinPresupuesto = !p || !(p.reservaMes > 0);
    // Sin presupuesto, la reserva es lo que de verdad se gastó en la casa y
    // los chicos ese mes: es lo único que se sabe.
    const reserva = sinPresupuesto ? redondo(r.mantenimiento + r.chicos) : p.reservaMes;
    const libre = redondo(r.entro - reserva);
    const valorDia = libre > 0 ? redondo(libre / dias) : 0;
    const mitad = libre / (uids.length || 1);
    const partes = Object.fromEntries(uids.map((u) => [u, mitad]));
    let compensa = 0, deQuien = null, aQuien = null;
    if (libre > 0 && salidas && salidas.aFavor && salidas.diferencia > 0 && uids.length === 2) {
      aQuien = salidas.aFavor; deQuien = uids.find((u) => u !== aQuien);
      compensa = redondo(Math.min(salidas.diferencia * valorDia, mitad));
      partes[aQuien] += compensa; partes[deQuien] -= compensa;
    }
    const porPersona = {};
    for (const u of uids) {
      const gastoPersonal = redondo(personal[mon + "|" + u] || 0);
      porPersona[u] = { parte: redondo(partes[u]), gastoPersonal, queda: redondo(partes[u] - gastoPersonal) };
    }
    out[mon] = { entro: redondo(r.entro), reserva, sinPresupuesto, gastoReal: redondo(r.mantenimiento + r.chicos),
                 libre, dias, valorDia, compensa, deQuien, aQuien, diferenciaDias: salidas ? salidas.diferencia || 0 : 0, porPersona };
  }
  return out;
}

/* ── Los EXTRACTOS de las cuentas (nucleo-27, 10-oct-2026, tiempos:V12) ───────
   Mauro: «vamos integrando esta información para tener datos estadísticos…
   dejar un registro vivo y unificado. Cuando se haga un análisis de gastos
   habrá que incluir esta información».

   Un extracto es lo que dice el BANCO (Prex de Mauro, BTG de cada uno…), línea
   por línea, tal como vino: `extractos/{id}`. No es todavía un movimiento: el
   agente lo carga y lo clasifica, y una persona lo REGISTRA —de a muchos—, que
   es lo que escribe el movimiento con su sesión. El agente sigue sin escribir
   plata.

   El id sale de la línea misma (`idExtracto`): cargar dos veces el mismo
   extracto, o dos capturas que se pisan, no duplica nada.

   Cada línea tiene una CLASE, porque no todo lo que sale de una cuenta es un
   gasto de la familia:
   · gasto / entrada — lo que se registra;
   · interno — plata propia que se mueve: cargas, cambios de moneda,
     transferencias entre cuentas de uno;
   · negocio — ya está en el libro de Casa Verde (una seña que entró a Prex):
     contarla acá sería contarla dos veces;
   · devuelto — una compra que el comercio devolvió: neto cero;
   · revisar — no se sabe todavía; se cuenta aparte y se pregunta. */
export const CLASES_EXTRACTO = {
  gasto:    { nombre: "Gasto",               cuenta: true },
  entrada:  { nombre: "Entrada",             cuenta: true },
  revisar:  { nombre: "A revisar",           cuenta: false },
  interno:  { nombre: "Movimiento propio",   cuenta: false },
  negocio:  { nombre: "Ya en Casa Verde",    cuenta: false },
  devuelto: { nombre: "Compra devuelta",     cuenta: false },
};

/** El nombre del documento: medio, día, monto en centavos, sentido y orden. */
export function idExtracto(medio, fecha, moneda, monto, sentido, n = 1) {
  const med = String(medio || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${med}-${String(fecha).replace(/-/g, "")}-${String(moneda).toLowerCase()}-${Math.round(Number(monto) * 100)}-${sentido === "entro" ? "e" : "s"}${n > 1 ? "-" + n : ""}`;
}

/** ¿Esta línea está lista para registrarse? Devuelve lo que le falta. */
export function faltaParaRegistrar(l) {
  const e = [];
  if (!l || l.estado !== "pendiente") return ["ya se decidió"];
  if (l.clase !== "gasto" && l.clase !== "entrada") return ["no es un gasto ni una entrada"];
  const c = CATEGORIAS[l.categoria];
  if (!c) e.push("la categoría");
  else if (c.tipo !== (l.clase === "entrada" ? "entro" : "salio")) e.push("una categoría de " + (l.clase === "entrada" ? "entrada" : "gasto"));
  if (!(Number(l.monto) > 0) || !MONEDAS.includes(l.moneda) || !esISO(l.fecha)) e.push("monto, moneda o fecha");
  return e;
}

/** El movimiento que escribe la persona al registrar una línea. */
export function movimientoDeExtracto(l, quien) {
  const m = {
    tipo: l.clase === "entrada" ? "entro" : "salio",
    monto: Number(l.monto), moneda: l.moneda, fecha: l.fecha, categoria: l.categoria,
    comercio: String(l.desc || "").slice(0, 80),
    detalle: String(l.nota || "").slice(0, 300),
    uid: l.uid || quien, origen: "extracto", extracto: l.id, medio: l.medio || "",
  };
  if (l.cuenta) m.cuenta = l.cuenta;
  if (l.para) m.para = l.para;
  return m;
}

/** Los números de los extractos, por medio, clase, categoría y moneda. Sin
    convertir. `soloPendientes` deja afuera lo ya registrado: eso ya está en
    los movimientos, y el análisis lo contaría dos veces. */
export function resumenExtractos(lineas, { desde = "", hasta = "", medio = "", soloPendientes = false } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const out = { lineas: 0, porMedio: {}, porClase: {}, porCategoria: {}, porMes: {}, revisar: [], meses: [] };
  const sum = (o, k, mon, v) => { o[k] = o[k] || {}; o[k][mon] = r2((o[k][mon] || 0) + v); };
  const meses = new Set();
  for (const l of lineas || []) {
    if (!l || !(Number(l.monto) > 0) || !esISO(l.fecha) || !enRango(l.fecha, desde, hasta)) continue;
    if (medio && l.medio !== medio) continue;
    if (l.estado === "excluido" || (soloPendientes && l.estado === "registrado")) continue;
    const v = Number(l.monto), clase = CLASES_EXTRACTO[l.clase] ? l.clase : "revisar";
    out.lineas++; meses.add(l.fecha.slice(0, 7));
    sum(out.porClase, clase, l.moneda, v);
    if (clase === "revisar") { if (out.revisar.length < 60) out.revisar.push({ fecha: l.fecha, desc: l.desc, monto: v, moneda: l.moneda, sentido: l.sentido, duda: (l.dudas || [])[0] || "" }); continue; }
    if (!CLASES_EXTRACTO[clase].cuenta) continue;
    const signo = clase === "entrada" ? 1 : -1;
    sum(out.porMedio, l.medio || "?", l.moneda, signo * v);
    sum(out.porCategoria, CATEGORIAS[l.categoria] ? l.categoria : "sin categoría", l.moneda, signo * v);
    sum(out.porMes, l.fecha.slice(0, 7), l.moneda, signo * v);
  }
  out.meses = [...meses].sort();
  return out;
}

/* ── La ECONOMÍA CENTRALIZADA (nucleo-28, 10-oct-2026, tiempos:V13) ──────────
   Mauro: «quiero que la economía esté centralizada para poder, de un solo
   lugar, saber cómo se están derivando los gastos… diferenciar si ese gasto
   es en el mantenimiento de Casa Verde, del auto, del triciclo, de la
   actividad de los niños, en salidas para uno o para el otro… como la plata
   es toda una y viene a un solo lugar, que es la familia… analizar el
   funcionamiento de cada proyecto y su viabilidad: cuántos recursos se le
   dedican y si es rentable».

   Toda la plata es UNA. Cada movimiento va a UN destino, y se decide así:
   · tiene `cuenta` → el proyecto raíz de esa cuenta (el depósito de General
     Flores es General Flores; la Hilux es la Hilux);
   · si no, es de un chico (`para` = un chico, o categoría de chicos) → ese
     chico, o «los chicos» si no dice cuál;
   · si no, es personal de alguien (`para` = una persona, o categoría
     personal con quien pagó) → esa persona;
   · si no → «la casa», el funcionamiento de la familia.
   De cada destino: lo que se le dedicó (salió), lo que dejó (entró), el neto
   y su PARTE de todo lo que salió de la familia — por moneda, sin convertir.
   Lo que dice un extracto y todavía no se registró también cuenta (si ya
   tiene categoría), marcado, para que la vista esté viva desde el día uno. */
export function pendientesComoMovs(extractos) {
  return (extractos || []).filter((l) => !faltaParaRegistrar(l).length)
    .map((l) => ({ ...movimientoDeExtracto(l, l.uid), id: "x-" + l.id, sinRegistrar: true }));
}

export function economiaFamiliar({ movs = [], cuentas = [], ninos = [], personas = [], desde = "", hasta = "" } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const raiz = {};
  for (const c of cuentas) raiz[c.id] = c.nivel ? c.padre : c.id;
  const nombreCuenta = Object.fromEntries(cuentas.map((c) => [c.id, c.nombre]));
  const esNino = new Set(ninos.map((n) => n.id)), esPersona = new Set(personas.map((p) => p.id));
  const DE_CHICOS = new Set(["chicos", "actividades"]);
  const destinos = {};
  const de = (id, nombre, clase) => (destinos[id] = destinos[id] || { id, nombre, clase, porMoneda: {}, porCategoria: {}, n: 0, sinRegistrar: 0 });
  const total = {};
  let sinRegistrar = 0;
  for (const m of movs) {
    const c = m && CATEGORIAS[m.categoria];
    if (!c || !(Number(m.monto) > 0) || !MONEDAS.includes(m.moneda) || !enRango(m.fecha, desde, hasta)) continue;
    let d;
    if (m.cuenta && raiz[m.cuenta]) { const id = raiz[m.cuenta], cu = cuentas.find((x) => x.id === id); d = de("c:" + id, nombreCuenta[id], cu ? cu.clase : "proyecto"); }
    else if (esNino.has(m.para)) d = de("n:" + m.para, (ninos.find((n) => n.id === m.para) || {}).nombre || "un chico", "chico");
    else if (DE_CHICOS.has(m.categoria)) d = de("n:*", "Los chicos", "chico");
    else if (esPersona.has(m.para) || (m.categoria === "personal" && esPersona.has(m.uid))) {
      const u = esPersona.has(m.para) ? m.para : m.uid; d = de("p:" + u, (personas.find((p) => p.id === u) || {}).nombre || "alguien", "persona");
    } else d = de("casa", "La casa (funcionamiento)", "casa");
    const v = Number(m.monto), lado = c.tipo === "entro" ? "entro" : "salio";
    const o = (d.porMoneda[m.moneda] = d.porMoneda[m.moneda] || { entro: 0, salio: 0 });
    o[lado] = r2(o[lado] + v);
    const t = (total[m.moneda] = total[m.moneda] || { entro: 0, salio: 0 });
    t[lado] = r2(t[lado] + v);
    d.porCategoria[m.categoria] = d.porCategoria[m.categoria] || {};
    d.porCategoria[m.categoria][m.moneda] = r2((d.porCategoria[m.categoria][m.moneda] || 0) + (lado === "entro" ? v : -v));
    d.n++; if (m.sinRegistrar) { d.sinRegistrar++; sinRegistrar++; }
  }
  const lista = Object.values(destinos);
  for (const d of lista) for (const [mon, o] of Object.entries(d.porMoneda)) {
    o.neto = r2(o.entro - o.salio);
    o.parte = total[mon].salio > 0 ? Math.round((o.salio / total[mon].salio) * 1000) / 10 : 0;
  }
  // Primero lo que más se lleva (en la moneda donde más se gastó), después el resto.
  const monMayor = Object.entries(total).sort((a, b) => b[1].salio - a[1].salio).map(([m]) => m)[0];
  lista.sort((a, b) => ((b.porMoneda[monMayor] || {}).salio || 0) - ((a.porMoneda[monMayor] || {}).salio || 0) || a.nombre.localeCompare(b.nombre));
  return { total, destinos: lista, sinRegistrar };
}

/** El libro propio de un negocio (Casa Verde): lo que entró y salió, por moneda.
    Va aparte del de la familia: su plata se mueve en su base y su neto llega
    a la familia como «neto de un negocio». Sirve para ver si es rentable. */
export function libroDeNegocio(movs, { desde = "", hasta = "" } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const out = {};
  for (const m of movs || []) {
    if (!m || !(Number(m.monto) > 0) || !MONEDAS.includes(m.moneda) || !esISO(m.fecha) || !enRango(m.fecha, desde, hasta)) continue;
    if (m.tipo !== "entro" && m.tipo !== "salio") continue;
    const o = (out[m.moneda] = out[m.moneda] || { entro: 0, salio: 0, neto: 0, porCategoria: {} });
    o[m.tipo] = r2(o[m.tipo] + Number(m.monto));
    o.neto = r2(o.entro - o.salio);
    const k = String(m.categoria || "otros");
    o.porCategoria[k] = r2((o.porCategoria[k] || 0) + (m.tipo === "entro" ? 1 : -1) * Number(m.monto));
  }
  return out;
}

/* ── La BASE DE COSTO ANUAL (nucleo-29, 11-oct-2026, tiempos:V12) ────────────
   Mauro: «todos esos gastos son nuestros… aunque no estén bien diferenciados
   sirven para cifrar nuestro presupuesto anual… una base de costo anual…
   no quiero hacer un trabajo manual».

   Lo que de verdad costó vivir un año, sacado de lo que hay —movimientos y
   líneas de extractos, registradas o no—, por moneda y categoría, sin
   convertir. Como cada cuenta cubre meses distintos (Prex un año, BTG cinco
   meses), cada moneda se lleva a 12 meses con SUS meses: los que tienen al
   menos `minLineas` gastos en esa moneda. Un mes con dos movimientos sueltos
   no es un mes medido, y contarlo bajaría el promedio. */
export function baseAnual(movs, { hasta = "", meses = 12, minLineas = 3, medidos = null } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const fin = esISO(hasta) ? hasta.slice(0, 7) : "9999-12";
  const ini = fin === "9999-12" ? "0000-01" : sumarMeses(fin, -(meses - 1));
  const porMes = {}, out = {};
  const dentro = (movs || []).filter((m) => m && CATEGORIAS[m.categoria] && Number(m.monto) > 0 && MONEDAS.includes(m.moneda)
    && esISO(m.fecha) && m.fecha.slice(0, 7) >= ini && m.fecha.slice(0, 7) <= fin);
  for (const m of dentro) if (CATEGORIAS[m.categoria].tipo === "salio") {
    const k = m.moneda + "|" + m.fecha.slice(0, 7); porMes[k] = (porMes[k] || 0) + 1;
  }
  // `medidos` (moneda → meses) deja medir un PEDAZO de los datos —un proyecto—
  // con los meses de todos: un lugar con dos boletas por mes no tiene meses
  // «medidos» propios, pero esos meses sí se midieron.
  const medido = (mon, mes) => medidos ? (medidos[mon] || []).includes(mes) : (porMes[mon + "|" + mes] || 0) >= minLineas;
  for (const m of dentro) {
    const o = (out[m.moneda] = out[m.moneda] || { meses: 0, desde: "", hasta: "", gastado: 0, entro: 0, porCategoria: {} });
    if (CATEGORIAS[m.categoria].tipo === "entro") { o.entro = r2(o.entro + Number(m.monto)); continue; }
    if (!medido(m.moneda, m.fecha.slice(0, 7))) continue;
    o.gastado = r2(o.gastado + Number(m.monto));
    o.porCategoria[m.categoria] = r2((o.porCategoria[m.categoria] || 0) + Number(m.monto));
  }
  for (const [mon, o] of Object.entries(out)) {
    const ms = medidos ? [...(medidos[mon] || [])].filter((x) => x >= ini && x <= fin).sort()
      : Object.entries(porMes).filter(([k, n]) => k.startsWith(mon + "|") && n >= minLineas).map(([k]) => k.slice(4)).sort();
    o.meses = ms.length; o.desde = ms[0] || ""; o.hasta = ms[ms.length - 1] || "";
    o.porMes = o.meses ? r2(o.gastado / o.meses) : 0;
    o.anual = r2(o.porMes * 12);
    o.categorias = Object.entries(o.porCategoria).map(([k, v]) => ({ categoria: k, total: v, porMes: r2(v / (o.meses || 1)), anual: r2((v / (o.meses || 1)) * 12) }))
      .sort((a, b) => b.total - a.total);
    if (!o.meses && !o.entro) delete out[mon];
  }
  return out;
}

/* ── GLOBAL por país (nucleo-56, 12-dic-2026, tiempos:V24) ────────────────────
   Mauro: «tiene que haber una pestaña que haga un global de gastos y de costos
   contemplando los costos de Uruguay y los costos de Brasil y los costos de los
   gastos realizados también en Argentina para el caso de los viajes… por más
   que sea en otra moneda». Y: «las transferencias dentro de Prex, a Prex y a
   Prexar, son gastos… lo de Prexar se gastó en Argentina: esa plata no volvió».

   El país de un gasto NO es un dato nuevo (así no hace falta tocar las reglas):
   se deduce, en este orden, de
     1. `pais` si el movimiento lo trae (UY, BR o AR);
     2. lo que dijo el banco: «… ARG» / «Argentina» → Argentina;
     3. el medio: Prex → Uruguay, BTG y el sistema viejo → Brasil;
     4. la moneda: reales → Brasil, pesos uruguayos → Uruguay;
     5. dólares sin medio: no se adivina («sin país»).
   Cada moneda es un sistema aparte: nada se convierte ni se suma entre monedas. */
const ES_ARG = /(^|[^a-z])arg([^a-z]|$)|argentin/i;
export function paisDeGasto(m) {
  if (!m) return "";
  if (PAISES[m.pais]) return m.pais;
  if (ES_ARG.test(String(m.comercio || m.desc || ""))) return "AR";
  const medio = String(m.medio || "").toLowerCase();
  if (medio.startsWith("prex")) return "UY";
  if (medio.startsWith("btg") || medio.startsWith("sistema")) return "BR";
  if (m.moneda === "BRL") return "BR";
  if (m.moneda === "UYU") return "UY";
  return "";
}

/** El gasto de cada mes (los últimos `meses` hasta `hasta`), por moneda, sin convertir.
    `pais` acota a uno ("" = todos). */
export function serieMensual(movs, { hasta = "", meses = 12, pais = "" } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const fin = esISO(hasta) ? hasta.slice(0, 7) : "";
  if (!fin) return {};
  const lista = Array.from({ length: meses }, (_, i) => sumarMeses(fin, i - (meses - 1)));
  const out = {};
  for (const m of movs || []) {
    if (!m || !CATEGORIAS[m.categoria] || !(Number(m.monto) > 0) || !MONEDAS.includes(m.moneda) || !esISO(m.fecha)) continue;
    if (pais && paisDeGasto(m) !== pais) continue;
    const mes = m.fecha.slice(0, 7);
    if (mes < lista[0] || mes > fin) continue;
    const o = (out[m.moneda] = out[m.moneda] || Object.fromEntries(lista.map((x) => [x, { mes: x, entro: 0, salio: 0 }])));
    const lado = CATEGORIAS[m.categoria].tipo === "entro" ? "entro" : "salio";
    o[mes][lado] = r2(o[mes][lado] + Number(m.monto));
  }
  return Object.fromEntries(Object.entries(out).map(([mon, o]) => [mon, lista.map((x) => o[x])]));
}

/** El costo por país y moneda: lo que cuesta al año (con los meses medidos de
    CADA moneda, igual que `baseAnual`, así los países suman el total del Año),
    lo gastado en los últimos 12 meses y sus categorías. Un país sin gastos no sale. */
export function globalPorPais(movs, { hasta = "" } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const todos = (movs || []).filter((m) => m && CATEGORIAS[m.categoria] && Number(m.monto) > 0 && MONEDAS.includes(m.moneda) && esISO(m.fecha));
  const medidos = medidosDe(todos, hasta);
  const porPais = {};
  for (const m of todos) (porPais[paisDeGasto(m) || "?"] = porPais[paisDeGasto(m) || "?"] || []).push(m);
  const paises = Object.entries(porPais).map(([pais, ms]) => {
    const base = baseAnual(ms, { hasta, medidos });
    const serie = serieMensual(ms, { hasta });
    const monedas = {};
    // Una moneda con gasto real en los 12 meses sale aunque no tenga meses «medidos»
    // (un viaje con dos compras): el costo real nunca se pierde; sólo el ritmo anual queda en cero.
    for (const mon of new Set([...Object.keys(base), ...Object.keys(serie)])) {
      const b = base[mon] || { anual: 0, porMes: 0, meses: 0, desde: "", hasta: "", categorias: [] }, meses = serie[mon] || [];
      monedas[mon] = { anual: b.anual, porMes: b.porMes, meses: b.meses, desde: b.desde, hasta: b.hasta,
        ultimos12: r2(meses.reduce((t, x) => t + x.salio, 0)), categorias: b.categorias, serie: meses };
    }
    return { pais, nombre: PAISES[pais] || "Sin país", monedas };
  }).filter((p) => Object.values(p.monedas).some((o) => o.anual || o.ultimos12))
    .sort((a, b) => (a.pais === "?") - (b.pais === "?") || Object.keys(PAISES).indexOf(a.pais) - Object.keys(PAISES).indexOf(b.pais));
  const total = {};
  for (const p of paises) for (const [mon, o] of Object.entries(p.monedas)) {
    const t = (total[mon] = total[mon] || { anual: 0, ultimos12: 0 });
    t.anual = r2(t.anual + o.anual); t.ultimos12 = r2(t.ultimos12 + o.ultimos12);
  }
  return { paises, total };
}

/* ── ESTIMADO contra REAL (nucleo-31, 11-oct-2026, tiempos:V14) ──────────────
   Mauro: «todos los gastos deberán ser ordenados para ir depurando estos
   gastos estimativos anuales y corregir el costo anual total y particular
   por cada proyecto… tener esa visualización que permita el análisis de
   cifras y gastos».

   Por moneda y categoría: lo que dice el Año (sus conceptos) contra lo que
   dicen los datos (movimientos, boletas con foto y extractos, llevados a 12
   meses con baseAnual). `proyecto` acota a un destino: el id de una cuenta
   raíz, o "casa" para lo que no tiene cuenta. Lo personal no va: el Año es
   lo que cuesta funcionar. Ordenado por lo que más pesa, para depurar
   primero lo grande. */
export function estimadoVsReal({ conceptos = {}, movs = [], cuentas = [], hasta = "", proyecto = "" } = {}) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const raiz = {};
  for (const c of cuentas) raiz[c.id] = c.nivel ? c.padre : c.id;
  const de = (cuenta) => (cuenta && raiz[cuenta]) || "casa";
  const fuera = (cat) => !CATEGORIAS[cat] || CATEGORIAS[cat].tipo !== "salio" || cat === "personal";
  const out = {};
  const fila = (mon, cat) => {
    const o = (out[mon] = out[mon] || { estimado: 0, real: 0, meses: 0, filas: {} });
    return (o.filas[cat] = o.filas[cat] || { categoria: cat, estimado: 0, real: 0, conceptos: [] });
  };
  for (const [id, c] of Object.entries(conceptos || {})) {
    if (!c || c.activo === false || !MONEDAS.includes(c.moneda) || fuera(c.categoria)) continue;
    if (proyecto && de(c.cuenta) !== proyecto) continue;
    const f = fila(c.moneda, c.categoria), a = anualDe(c);
    f.estimado = r2(f.estimado + a);
    f.conceptos.push({ id, nombre: c.nombre, anual: r2(a), estimado: !!c.estimado || !!c.base || !(Number(c.monto) > 0), base: !!c.base, cuenta: c.cuenta || "" });
  }
  // Los meses medidos salen de TODOS los datos; después se mide sólo lo propio.
  const propios = (movs || []).filter((m) => m && !fuera(m.categoria) && (!proyecto || de(m.cuenta) === proyecto));
  const base = baseAnual(propios, { hasta, medidos: medidosDe(movs, hasta) });
  for (const [mon, b] of Object.entries(base)) {
    for (const c of b.categorias) fila(mon, c.categoria).real = c.anual;
    out[mon].meses = b.meses; out[mon].desde = b.desde; out[mon].hasta = b.hasta;
  }
  for (const o of Object.values(out)) {
    const filas = Object.values(o.filas);
    for (const f of filas) f.diferencia = r2(f.real - f.estimado);
    o.estimado = r2(filas.reduce((t, f) => t + f.estimado, 0));
    o.real = r2(filas.reduce((t, f) => t + f.real, 0));
    o.filas = filas.sort((a, b) => Math.max(b.estimado, b.real) - Math.max(a.estimado, a.real));
    o.porVerificar = filas.reduce((t, f) => t + f.conceptos.filter((c) => c.estimado).length, 0);
  }
  return out;
}

/** Los meses medidos de cada moneda (los que tienen al menos `minLineas` gastos), de todos los datos. */
export function medidosDe(movs, hasta = "", minLineas = 3) {
  const c = {};
  for (const m of movs || []) if (m && CATEGORIAS[m.categoria] && CATEGORIAS[m.categoria].tipo === "salio" && Number(m.monto) > 0 && esISO(m.fecha) && (!hasta || m.fecha <= hasta))
    c[m.moneda + "|" + m.fecha.slice(0, 7)] = (c[m.moneda + "|" + m.fecha.slice(0, 7)] || 0) + 1;
  const out = {};
  for (const [k, n] of Object.entries(c)) if (n >= minLineas) (out[k.slice(0, 3)] = out[k.slice(0, 3)] || []).push(k.slice(4));
  return out;
}

/* ── La CUENTA que se propone sola (nucleo-32, 11-oct-2026, tiempos:V14) ──────
   Mauro: «que la IA proponga la cuenta sola». Al leer una boleta se propone
   a qué proyecto va, en este orden —de lo más seguro a lo menos—:
   1. lo que ya se hizo: el mismo comercio en movimientos y extractos que ya
      tienen cuenta (la más usada);
   2. un concepto del Año con proyecto cuyo nombre nombra ese comercio
      («Luz Casa Verde (Celesc)» → Celesc va a Casa Verde);
   3. lo que dijo la IA al leer la foto.
   Es una PROPUESTA: llena el campo si está vacío y dice por qué. */
const planoC = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const VACIAS_C = new Set(["sucursal", "super", "supermercado", "merpago", "handy", "ltda", "sociedad", "comercio", "servicos", "servicios", "pix", "enviado", "recebido", "para", "del", "los", "las", "sur", "san", "uno"]);
const palabrasC = (t) => planoC(t).split(" ").filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !VACIAS_C.has(w));
export function cuentaSugerida({ comercio = "", cuentaIA = "" } = {}, { conceptos = {}, movs = [], cuentas = [] } = {}) {
  const ids = new Set(cuentas.map((c) => c.id));
  const nombre = (id) => (cuentas.find((c) => c.id === id) || {}).ruta || id;
  const clave = palabrasC(comercio)[0] || "";
  if (clave) {
    const cuenta = {};
    for (const m of movs || []) if (m && ids.has(m.cuenta) && palabrasC(m.comercio || m.desc || "")[0] === clave) cuenta[m.cuenta] = (cuenta[m.cuenta] || 0) + 1;
    const [mejor, n] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0] || [];
    if (mejor) return { cuenta: mejor, porque: `${n} gasto(s) anteriores de «${comercio}» fueron a ${nombre(mejor)}` };
  }
  const ws = palabrasC(comercio);
  if (ws.length) for (const [, c] of Object.entries(conceptos || {})) {
    if (!c || !ids.has(c.cuenta)) continue;
    const nom = new Set(palabrasC(c.nombre));
    if (ws.some((w) => nom.has(w))) return { cuenta: c.cuenta, porque: `el concepto «${c.nombre}» del Año es de ${nombre(c.cuenta)}` };
  }
  if (ids.has(cuentaIA)) return { cuenta: cuentaIA, porque: "la IA lo dedujo de la boleta" };
  return null;
}

/* ── Las LLEGADAS y SALIDAS de Casa Verde en la agenda (nucleo-44, 29-oct-2026,
   tiempos:V17, el «Hub» que propuso Gemini y evaluó Claude). Las reservas se
   LEEN de Casa Verde con la sesión de allá (`reservas/`, quien tiene ficha
   activa) y no se copian: en la agenda son piezas de sólo lectura que llevan a
   la reserva. Una anulada no aparece. Lo que se muestra es lo que hace falta
   para organizarse —quién, qué cabaña, a qué hora, cuántos—, no la plata. */

/** El nombre de una reserva de Airbnb sin el código (`nombreVisible` de reservas.html de Casa Verde). */
export function nombreDeReserva(t) {
  const s = String(t || "").trim();
  const m = /^Airbnb\s*·\s*(HM[A-Z0-9]+)\s*(.*)$/i.exec(s);
  return m ? (m[2].trim() || "Huésped de Airbnb") : (s || "Sin nombre");
}

/** El nombre de una cabaña: en Casa Verde es { es, pt, en } o un texto. */
export function nombreDeCabana(c, id) {
  const n = c && c.nombre;
  if (n && typeof n === "object") return String(n.es || n.pt || n.en || id || "");
  return String(n || id || "");
}

const HORA_OK = (h) => (/^\d{1,2}:\d{2}$/.test(String(h || "")) ? String(h).padStart(5, "0") : "");

/** De qué reserva es continuación ésta (la misma gente, en el mismo alojamiento, con otra reserva pegada), o null. LA MISMA CUENTA que
    `anteriorDe` de interno/continuidad-core.js de Casa Verde: marcada (`continuaDe`), o del mismo acuerdo o cliente si nadie dijo nada. */
export function continuacionDe(r, todas) {
  const viva = (x) => !!x && (x.estado === "confirmada" || x.estado === "finalizada");
  if (!viva(r) || r.continuaDe === "") return null;
  const p = (todas || []).find((x) => viva(x) && x.id !== r.id && x.cabanaId === r.cabanaId && x.checkOut === r.checkIn);
  if (!p) return null;
  if (r.continuaDe) return p.id === r.continuaDe ? p : null;
  return (p.grupoId && p.grupoId === r.grupoId) || (p.clienteId && p.clienteId === r.clienteId) ? p : null;
}

/** Quién entra y quién sale ese día, de las reservas confirmadas. Quien sigue con otra reserva no entra ni sale. */
export function movimientosDelDia(reservas, dia, cabanas = {}) {
  const out = [];
  for (const r of reservas || []) {
    if (!r || r.estado === "anulada" || r.estado === "cancelada") continue;
    const cab = nombreDeCabana(cabanas[r.cabanaId], r.cabanaId);
    const nombre = nombreDeReserva(r.clienteNombre);
    if (r.checkIn === dia && !continuacionDe(r, reservas)) {
      const n = (Number(r.adultos) || 0) + (Number(r.ninos) || 0) + (Number(r.bebes) || 0);
      const llega = HORA_OK(r.llegadaEstimada);
      out.push({ id: r.id, tipo: "entra", nombre, cabana: cab, hora: HORA_OK(r.horaEntrada) || "14:00",
        sub: [cab, n ? `${n} ${n === 1 ? "persona" : "personas"}` : "", llega ? `llega ~${llega}` : ""].filter(Boolean).join(" · ") });
    }
    if (r.checkOut === dia && !(reservas || []).some((x) => x && x.checkIn === dia && x.id !== r.id && continuacionDe(x, reservas)?.id === r.id)) {
      out.push({ id: r.id, tipo: "sale", nombre, cabana: cab, hora: HORA_OK(r.horaSalida) || "10:00", sub: cab });
    }
  }
  return out.sort((a, b) => a.hora.localeCompare(b.hora) || a.nombre.localeCompare(b.nombre));
}

/* ── DE QUIÉN es cada tarea (nucleo-45, 29-oct-2026, tiempos:V18). «Asignado a»
   ya existía: es `encargados` («Me ocupo yo», «Pedírsela a…»). Lo que faltaba
   era poder mirar sólo una parte. El filtro es de la PANTALLA, no se guarda en
   la base: no cambia ninguna tarea ni lo que ve el otro. */
export const FILTROS_QUIEN = ["todo", "mio", "sin", "otro"];

/** ¿Pasa el filtro? `n` es un nodo de la lista: `{ t }` (familia) o `{ a }` (Casa Verde). */
export function pasaFiltroQuien(n, filtro, yo, otro, cvYo) {
  if (!filtro || filtro === "todo") return true;
  if (n.t) {
    const t = n.t, enc = Array.isArray(t.encargados) ? t.encargados : [];
    const pedidaAMi = !!(t.pedido && t.pedido.estado === "pendiente" && t.pedido.a === yo);
    if (filtro === "mio") return t.alcance === "personal" || enc.includes(yo) || pedidaAMi;
    if (filtro === "sin") return t.alcance !== "personal" && !enc.length && !pedidaAMi;
    if (filtro === "otro") return !!otro && t.alcance !== "personal" && enc.includes(otro);
    return true;
  }
  if (n.a) {
    // Casa Verde: «asignados» con su lista de `competencias`; «equipo» es de nadie en particular.
    const a = n.a, comp = Array.isArray(a.competencias) ? a.competencias : [];
    const toma = Object.keys(a.seEncarga || {}).filter((u) => a.seEncarga[u]);
    if (toma.length && filtro === "sin") return false;
    if (filtro === "mio") return a.alcance === "personal" || (!!cvYo && toma.includes(cvYo)) || (a.alcance === "asignados" && !!cvYo && comp.includes(cvYo));
    if (filtro === "sin") return a.alcance === "equipo" || (a.alcance === "asignados" && !comp.length);
    return false;                                  // «lo del otro»: su uid de Casa Verde no se conoce acá
  }
  return false;                                    // un grupo pasa sólo si algo adentro pasa
}

/** Las claves que se ven: las que pasan y, para no dejarlas sueltas, todo lo que las contiene. */
export function clavesVisibles(claves, padre, pasa) {
  const ver = new Set();
  for (const k of claves) {
    if (!pasa(k)) continue;
    for (let x = k, n = 0; x && !ver.has(x) && n < 100; x = padre[x], n++) ver.add(x);
  }
  return ver;
}

/* ═══════════════════════════════════════════════════════════════════════════
   nucleo-46 — los ÍTEMS y los ESPACIOS (plan «Timón», etapa 4; 16-nov-2026)
   ═══════════════════════════════════════════════════════════════════════════

   La forma y el orden son los del prototipo de «Hoy» que Mauro aprobó el
   16-nov (ARQUITECTURA.md de `datos`, etapa 3): un ÍTEM es una sola forma
   para tarea, cita, compra, pedido y pregunta; un ESPACIO es con quién se
   comparte. Se migra DE A UN TIPO POR VEZ (etapa 4): hoy entra sólo
   `tarea`, en paralelo con `tareas/` de siempre (regla 8: nada se apaga
   hasta que lo nuevo se usó una semana).

   Los ESPACIOS de esta tanda son dos y son IMPLÍCITOS (sin colección):
   `familia` (lo ven los dos) y `p-<uid>` (lo ve su dueño). La colección
   `espacios/` con miembros nace recién con el primer espacio de negocio o
   un tercer miembro (etapa 8; regla 7: el molde se hace con el segundo
   cliente real, no antes): hasta entonces sería un documento que nadie lee,
   y la regla de la base puede decidir la pertenencia mirando el id. */

export const TIPOS_ITEM = ["tarea"];   // etapa 4: de a un tipo por vez; sumar un tipo es otra tanda (acá y en la regla)
export const IMPORTANCIAS = [[2, "Alta"], [1, "Normal"], [0, "Baja"]];
export const espacioPersonal = (uid) => "p-" + uid;
export const esEspacioMio = (e, uid) => e === "familia" || e === espacioPersonal(uid);
export const nombreEspacio = (e, uid) => (e === "familia" ? "Familia" : e === espacioPersonal(uid) ? "Mío" : String(e || ""));

/* La urgencia sale de la FECHA, la importancia la pone la persona (el ↕ del
   prototipo). Un ítem sin día flota en hoy, como en la agenda: no se le
   guarda «hoy», que en tres días sería un atraso que nadie eligió. */
export function urgenciaItem(it, hoy) {
  if (!it || it.hecho) return "";
  if (!esISO(it.dia)) return "hoy";
  if (it.dia < hoy) return "vencido";
  if (it.dia === hoy) return "hoy";
  if (it.dia === sumarDias(hoy, 1)) return "manana";
  if (it.dia <= sumarDias(hoy, 7)) return "semana";
  return "";
}
export const PESO_ITEM = { importancia: [1, 3, 6], urgencia: { vencido: 12, hoy: 9, manana: 6, semana: 3 }, espera: 4, mia: 4 };
export function puntosItem(it, hoy) {
  const imp = PESO_ITEM.importancia[it.importancia == null ? 1 : it.importancia] ?? PESO_ITEM.importancia[1];
  return imp + (PESO_ITEM.urgencia[urgenciaItem(it, hoy)] || 0) + (it.espera ? PESO_ITEM.espera : 0) + (it.turno === 0 ? PESO_ITEM.mia : 0);
}
export function ordenarItems(items, hoy) {
  return (items || []).slice().sort((x, y) =>
    // nucleo-69 (30-dic-2026, Mauro): lo que ya tomó otra persona va al final, sin esconderse.
    (Number(!!x.hecho) - Number(!!y.hecho)) || (Number(x.turno === 2) - Number(y.turno === 2)) || (puntosItem(y, hoy) - puntosItem(x, hoy))
    || String(x.hora || "99").localeCompare(String(y.hora || "99"))
    || String(x.titulo || "").localeCompare(String(y.titulo || "")));
}
/* Lo que se muestra al lado del título: «vencido», la hora, o «mañana». */
export function cuandoItem(it, hoy) {
  const u = urgenciaItem(it, hoy);
  if (u === "vencido") return "vencido";
  if (/^\d{2}:\d{2}$/.test(String(it.hora || ""))) return it.hora;
  return u === "manana" ? "mañana" : "";
}
export function validarItem(it, uid) {
  const e = [];
  if (!it || !TIPOS_ITEM.includes(it.tipo)) e.push("el tipo no es uno de los que ya entraron (" + TIPOS_ITEM.join(", ") + ")");
  if (!it || typeof it.titulo !== "string" || !it.titulo.trim() || it.titulo.length > 120) e.push("falta el título (hasta 120)");
  if (!it || !esEspacioMio(it.espacio, uid)) e.push("el espacio no es tuyo (familia o p-<uid>)");
  if (!it || ![0, 1, 2].includes(it.importancia)) e.push("la importancia es 0, 1 o 2");
  if (it && it.dia != null && it.dia !== "" && !esISO(it.dia)) e.push("el día es AAAA-MM-DD o nada");
  if (it && it.hora != null && it.hora !== "" && !/^\d{2}:\d{2}$/.test(it.hora)) e.push("la hora es HH:MM o nada");
  // nucleo-48: el proyecto es el id de una cuenta (Plata → Cuentas), no un catálogo aparte.
  if (it && it.proyecto != null && it.proyecto !== "" && !(typeof it.proyecto === "string" && it.proyecto.length <= 60)) e.push("el proyecto es el id de una cuenta (hasta 60) o nada");
  return e;
}

/* ── La materialización de `hoy/{uid}` (regla 3 de ARQUITECTURA.md, 15-nov) ──
   Timón deja ARMADO en la base lo de los próximos siete días de esta
   persona: cada renglón con su texto, su espacio, su hora, la clave que
   abre Timón ahí y LA ACCIÓN exacta que se escribe al tildarlo. El widget
   «Hoy» de Timón en Android (etapa 5) sólo pinta y elige el día comparando fechas:
   no conoce la forma de un ítem ni ordena nada. Lo vencido flota en hoy.
   El documento lo escribe la sesión del dueño y lo lee sólo él (la regla
   lo exige; está en `selladas` de firestore.mjs de datos). */
/** «Te encargás vos», «Se encarga Caro», «Se encargan Caro y vos» o "". `nombre`: uid → nombre corto. */
export function textoEncargados(uids, uid, nombre = () => "") {
  const l = uids || [], n = [...l.filter((u) => u !== uid).map(nombre).filter(Boolean), ...(l.includes(uid) ? ["vos"] : [])];
  if (!n.length) return "";
  if (n.length === 1) return n[0] === "vos" ? "Te encargás vos" : "Se encarga " + n[0];
  return "Se encargan " + n.slice(0, -1).join(", ") + " y " + n[n.length - 1];
}
/** Lo que dice un documento de `hoy/`, sin la hora en que se guardó y sin importar el orden de los campos (la base los devuelve
    ordenados): dos firmas iguales son el mismo «Hoy» y no hace falta escribirlo. */
export function firmaDeHoy(doc) {
  const orden = (v) => Array.isArray(v) ? v.map(orden)
    : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => [k, orden(v[k])])) : v;
  const { actualizadoEn, ...x } = doc || {};
  return JSON.stringify(orden(x));
}
export function materializarHoy(items, uid, hoy, { dias = 7, tope = 70, cuentas = [], nombre = () => "" } = {}) {
  const hasta = sumarDias(hoy, dias - 1);
  const visibles = (items || [])
    .filter((i) => i && !i.hecho && esEspacioMio(i.espacio, uid))
    .map((i) => ({ ...i, diaVisto: esISO(i.dia) ? (i.dia < hoy ? hoy : i.dia) : hoy }))
    .filter((i) => i.diaVisto <= hasta);
  return {
    desde: hoy, hasta,
    renglones: ordenarItems(visibles, hoy).slice(0, tope).map((i) => ({
      dia: i.diaVisto,
      texto: String(i.titulo || "").slice(0, 160),
      espacio: i.espacio === "familia" ? "fam" : "mio",
      // nucleo-48: el NOMBRE del proyecto, ya resuelto: el widget sólo lo pinta.
      // nucleo-64: y quién se encarga, si alguien se anotó.
      proyecto: [i.origen === "casaverde" ? ["Casa Verde", i.rama].filter(Boolean).join(" · ") : ((cuentas || []).find((c) => c.id === i.proyecto) || {}).nombre, i.quien || textoEncargados(i.encargados, uid, nombre)].filter(Boolean).join(" · ") || null,
      hora: cuandoItem(i, hoy) || null,
      clave: "it:" + i.id,
      // nucleo-47 (etapa 5): y cómo DESHACERLO, por si fue un dedo de más. El
      // widget escribe una u otra tal cual: no sabe qué es un ítem.
      // nucleo-50: una tarea de siempre (tareasComoItems) se tilda en `tareas/`, con la misma forma que
      // «✔ Hecha» de Tareas: así la app y el widget muestran lo mismo y el widget sigue sin saber qué es.
      // nucleo-51: la que se repite no queda hecha: «Para cuándo» pasa a la próxima vez (cuerpoHecha),
      // y deshacer la deja como estaba.
      accion: i.origen === "tareas" && i.repite
        ? { coleccion: "tareas", doc: String(i.tareaId), campos: cuerpoHecha(i, uid, hoy), deshacer: { limite: esISO(i.dia) ? i.dia : null, ultimaVez: i.ultimaVez || null, hechoPor: null } }
        // nucleo-55: lo de la escuela no se escribe acá ni allá desde el widget: el tilde sólo lo saca de la lista del día
        // (reescribe `desde` de hoy/{uid} con el mismo valor y la transformación del widget quita el renglón; al rearmar vuelve si sigue pendiente).
        // nucleo-60: el widget no puede escribir en la base de Casa Verde: deja el tilde en la cola y Timón lo pasa al abrirse. Los pedidos y la
        // limpieza que pide contar el inventario se contestan adentro: el tilde sólo los saca de la lista del día, como lo de la escuela.
        : i.origen === "casaverde" && i.cvId && !i.control
        ? { coleccion: "familia", doc: "casaverde", campos: { [claveCola(uid, i.cvId)]: { id: i.cvId, uid: String(uid), dia: hoy, de: i.dia || "", estado: "hecha" } }, deshacer: { [claveCola(uid, i.cvId)]: null } }
        : i.origen === "escuela" || i.origen === "casaverde"
        ? { coleccion: "hoy", doc: String(uid), campos: { desde: hoy }, deshacer: { desde: hoy } }
        : i.origen === "tareas"
        ? { coleccion: "tareas", doc: String(i.tareaId), campos: { hecho: true, hechoPor: uid }, deshacer: { hecho: false, hechoPor: null } }
        : { coleccion: "items", doc: String(i.id), campos: { hecho: true, hechoPor: uid }, deshacer: { hecho: false, hechoPor: null } },
    })),
  };
}

/** nucleo-52 (1-dic-2026, Mauro: «las actividades que se cargan en Timón para los niños tienen que llevarse a la interfaz de ellos»).
 *  La agenda de los chicos de los próximos `dias`, armada para Casa de Puntos (`agenda/timon` de su base, por su conector): un renglón
 *  por actividad y día. `para` es el id del chico EN Casa de Puntos, que se busca por el NOMBRE (las dos bases tienen ids distintos y
 *  los nombres no van al código); si son los dos, o no se reconoce, va «todos». */
export function agendaParaPuntos({ eventos = [], ninos = [], chicosPuntos = [], hoy, dias = 14 }) {
  const norm = (s) => String(s || "").trim().toLowerCase();
  const enPuntos = Object.fromEntries((chicosPuntos || []).map((c) => [norm(c.nombre), c.id]));
  const nombreTimon = Object.fromEntries((ninos || []).map((n) => [n.id, n.nombre]));
  const out = [];
  for (let i = 0; i < dias && hoy; i++) {
    const d = sumarDias(hoy, i);
    for (const e of eventosDelDia(d, eventos)) {
      const ids = [...new Set((e.ninos || []).map((id) => enPuntos[norm(nombreTimon[id])]).filter(Boolean))];
      out.push({ id: String(e.id) + "|" + d, titulo: String(e.titulo || "").slice(0, 80), dia: d, hora: e.hora || "", horaFin: e.horaFin || "",
        para: ids.length === 1 && (e.ninos || []).length === 1 ? ids[0] : "todos" });
    }
  }
  return out.slice(0, 200);
}

/* ── Deseos que PROPONE Claude y las EXPLORACIONES (nucleo-53, 6-dic-2026) ───
   Mauro, 6-dic-2026, desde Canasvieiras: buscar colectivos y lugares con
   crianza compartida para «armar un proyecto de conocer, visitar experiencias
   así», en la lista de deseos, «con un link para visualizar toda esta
   información guardando el contenido en la base de datos y no en github».
   Un deseo lo crea su dueño (regla v10), así que Claude lo PROPONE: una
   `propuesta` clase «deseo» con todo en `datos` (qué, dónde, texto, enlaces,
   imágenes —direcciones https, no se copian—) y un `grupo`, que es la
   exploración. Aceptarla crea el deseo con la sesión de quien acepta
   (`deseoDePropuesta`). La pantalla `?explorar=<grupo>` junta las propuestas
   de ese grupo —pendientes, aceptadas o no— con el deseo que salió de cada una
   (`exploracion`). Sin regla nueva: propuestas y deseos ya existían. */
export const esGrupoValido = (g) => typeof g === "string" && /^[a-z0-9-]{3,60}$/.test(g);
export const esHttps = (u) => typeof u === "string" && u.length <= 500 && /^https:\/\/[^\s"'<>]+$/.test(u);
const corto = (t, n) => String(t == null ? "" : t).trim().slice(0, n);
export function imagenesDe(d) {
  return (Array.isArray(d && d.imagenes) ? d.imagenes : []).filter(esHttps).slice(0, 6);
}
export function enlacesDe(d) {
  return (Array.isArray(d && d.enlaces) ? d.enlaces : []).filter((e) => e && esHttps(e.url))
    .map((e) => ({ t: corto(e.t, 80) || "Enlace", url: e.url })).slice(0, 8);
}
/** Lo que se escribe en `deseos/` al aceptar: la forma de la regla v10, con la
    sesión de quien acepta. null si la propuesta no sirve. */
export function deseoDePropuesta(p, uid) {
  const d = (p && p.datos) || {};
  const titulo = corto(d.titulo, 120);
  if (!titulo || !uid) return null;
  const imagenes = imagenesDe(d);
  return { uid, titulo, lugar: corto(d.lugar, 120), para: PARA_DESEO.includes(d.paraQuien) ? d.paraQuien : "familia",
    detalle: corto(d.detalle, 400), cuando: corto(d.cuando, 120), imagen: imagenes[0] || "", imagenes,
    enlaces: enlacesDe(d), estado: "deseo", propuesta: String(p.id || ""), ...(esGrupoValido(d.grupo) ? { grupo: d.grupo } : {}) };
}
/** Una exploración: sus lugares en orden, cada uno con el deseo que salió de
    él (si alguien lo aceptó) y en qué está. */
export function exploracion(propuestas, deseos, grupo) {
  const ps = conReemplazos(propuestas).filter((p) => p.clase === "deseo" && p.datos && p.datos.grupo === grupo)
    .sort((a, b) => (Number(a.datos.orden) || 99) - (Number(b.datos.orden) || 99) || corto(a.datos.titulo, 120).localeCompare(corto(b.datos.titulo, 120)));
  if (!ps.length) return null;
  const cab = ps.find((p) => p.datos.grupoNombre) || ps[0];
  const lugares = ps.map((p) => {
    const deseo = (deseos || []).find((x) => x.propuesta === p.id || (p.resultadoId && x.id === p.resultadoId)) || null;
    const estado = deseo ? (deseo.estado || "deseo") : p.estado === "pendiente" ? "propuesto" : p.estado === "descartada" ? "descartado" : "aceptado";
    return { id: p.id, p, deseo, estado, grupo, tipo: tipoLugarDe(p.datos), coords: coordsDe(p.datos), requisitos: requisitosDe(p.datos),
      titulo: corto(p.datos.titulo, 120), lugar: corto(p.datos.lugar, 120),
      distancia: corto(p.datos.distancia, 80), detalle: corto(p.datos.detalle, 400), texto: corto(p.datos.texto, 2000),
      imagenes: imagenesDe(p.datos), enlaces: enlacesDe(p.datos) };
  });
  return { grupo, nombre: corto(cab.datos.grupoNombre, 120) || grupo, intro: corto(cab.datos.grupoIntro, 1500), lugares,
    cuenta: { total: lugares.length, enDeseos: lugares.filter((l) => l.deseo && l.estado !== "descartado").length,
      propuestos: lugares.filter((l) => l.estado === "propuesto").length } };
}

/* ── Cerrar las búsquedas (nucleo-58, 23-dic-2026) ───────────────────────────
   Todo lo que sigue abierto en CUALQUIER exploración: propuestas sin decidir y
   deseos que salieron de una. «Elegido» es el deseo cuya nota de Claude empieza
   con «Elegida/o», o lo que ya tiene fecha acordada. */
export function lugaresAbiertos(propuestas, deseos) {
  const ds = (deseos || []).filter((d) => d && esGrupoValido(d.grupo) && d.estado !== "descartado")
    .map((d) => ({ id: d.id, titulo: corto(d.titulo, 120), elegido: d.estado === "agendado" || /^elegid[ao]/i.test(String(d.claude || "")) }));
  const ps = conReemplazos(propuestas || []).filter((p) => p.clase === "deseo" && p.estado === "pendiente" && p.datos && esGrupoValido(p.datos.grupo)
      && !(deseos || []).some((d) => d.propuesta === p.id))
    .map((p) => ({ id: p.id, titulo: corto(p.datos.titulo, 120), elegido: false }));
  return [...ds, ...ps];
}
export function cierreDeBusquedas(propuestas, deseos, quedan = []) {
  const q = new Set(quedan), abiertos = lugaresAbiertos(propuestas, deseos).filter((x) => !q.has(x.id));
  const cierra = new Set(abiertos.map((x) => x.id));
  // Con la ficha se cierran también las versiones que la completaban (nadie las decide aparte).
  return { deseos: (deseos || []).filter((d) => cierra.has(d.id)).map((d) => d.id),
    propuestas: (propuestas || []).filter((p) => p.clase === "deseo" && p.estado === "pendiente" && p.datos && esGrupoValido(p.datos.grupo)
      && !q.has(p.id) && !q.has(p.datos.reemplaza)).map((p) => p.id) };
}

/* ── Qué PIDE cada lugar y qué tiene CERCA (nucleo-54, 6-dic-2026) ────────────
   Mauro: «buscá en cada ficha … lo que se requiere para participar, en caso
   económico, o filosófico, o condiciones requeridas, tanto para colectivos como
   escuelas … y combinar los lugares con las escuelas más próximas a cada uno».
   En `datos` de la propuesta: `requisitos` {plata, filosofia, condiciones}
   (texto), `tipoLugar` («colectivo» | «escuela») y `coords` {lat, lng} DEL
   LUGAR —un sitio público, nunca la casa de una persona—. La distancia es en
   línea recta: sirve para ordenar, no para saber cuánto se tarda. */
export const TIPOS_LUGAR = { colectivo: "🏡 Colectivo", escuela: "🏫 Escuela" };
export const tipoLugarDe = (d) => (d && TIPOS_LUGAR[d.tipoLugar] ? d.tipoLugar : "");
export function coordsDe(d) {
  const c = d && d.coords, lat = Number(c && c.lat), lng = Number(c && c.lng);
  return c && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
export const REQUISITOS = [["plata", "💰 Lo económico"], ["filosofia", "🧭 La filosofía"], ["condiciones", "📋 Las condiciones"]];
export function requisitosDe(d) {
  const r = (d && d.requisitos) || {};
  return REQUISITOS.map(([k, t]) => ({ k, t, texto: corto(r[k], 600) })).filter((x) => x.texto);
}
export function distanciaKm(a, b) {
  const rad = (g) => g * Math.PI / 180, R = 6371;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** Lo más cercano del OTRO tipo (a un colectivo, sus escuelas; a una escuela,
    sus colectivos), de todas las exploraciones, sin lo descartado. */
export function cercanos(propuestas, p, n = 3) {
  const d = (p && p.datos) || {}, desde = coordsDe(d), tipo = tipoLugarDe(d);
  if (!desde || !tipo) return [];
  return conReemplazos(propuestas).filter((q) => q.clase === "deseo" && q.id !== p.id && q.estado !== "descartada" && q.datos
      && tipoLugarDe(q.datos) && tipoLugarDe(q.datos) !== tipo && coordsDe(q.datos) && esGrupoValido(q.datos.grupo))
    .map((q) => ({ id: q.id, grupo: q.datos.grupo, titulo: corto(q.datos.titulo, 120), km: Math.round(distanciaKm(desde, coordsDe(q.datos)) * 10) / 10 }))
    .sort((a, b) => a.km - b.km).slice(0, n);
}

/* La regla deja al agente CREAR propuestas, nunca cambiarlas (ni las ya
   decididas): para completar una ficha, crea otra con `datos.reemplaza` = el
   id de la vieja y `datos.para` vacío (así no es una decisión de nadie: no la
   cuentan Pizarra, Hoy ni la app de Android). Se muestra la vieja —su estado,
   su deseo, para quién— con los datos de la nueva; si hay varias, la de id
   mayor. Una que reemplaza a algo que no existe se ignora. */
export function conReemplazos(propuestas) {
  const ps = propuestas || [];
  const ids = new Set(ps.map((p) => p.id)), ultima = {};
  for (const p of ps) {
    const r = p && p.datos && p.datos.reemplaza;
    if (r && (!ultima[r] || String(p.id) > String(ultima[r].id))) ultima[r] = p;
  }
  return ps.filter((p) => !(p && p.datos && p.datos.reemplaza))
    .map((p) => { if (!ultima[p.id] || !ids.has(p.id)) return p;
      const { reemplaza, ...nuevos } = ultima[p.id].datos;
      return { ...p, datos: { ...nuevos, para: (p.datos || {}).para } }; });
}

/* ── La escuela en el día del adulto A CARGO (nucleo-55, 7-dic-2026) ──────────
   Mauro: «Timón es el eje que concentra toda la administración… hay un calendario en el que cada uno dice cuándo se encarga de los niños,
   y ahí va a tener que traer para cada padre las tareas que le corresponden por el día que le toca, en recordatorios, en su agenda, en su
   pizarra… las tareas que tiene pendientes para hacer con los niños… y todo esto se sincroniza con la agenda de los niños en la APK».
   Lo de la escuela NO se copia a esta base: llega por el contrato de la escuela (`resumen` de su conector, 1.6) y se vuelve ítems de sólo
   lectura, como `tareasComoItems`. Quién lo ve lo decide el calendario de los chicos (`chicosDelDia`: lo acordado y los cambios puntuales):
   · una ficha programada y todavía no hecha → «Acompañar a <chico> con «<ficha>»», el día que está programada, a quien tiene a ese chico ese día;
   · lo que el chico entregó y ningún adulto observó todavía → «Revisar lo que entregó <chico>», a quien lo tenía el día que lo hizo (si quedó
     sin revisar, flota en hoy, como todo lo vencido);
   · si ese día nadie tiene a ese chico en el calendario, va a «Familia» (lo ven los dos): mejor que lo vean dos que ninguno.
   El chico de la escuela se busca por el NOMBRE (los ids de las dos bases no coinciden y los nombres no van al código), como agendaParaPuntos.
   El tilde no escribe en la escuela (eso lo hace el chico al entregar y el adulto al revisar): en la app abre la guía o la revisión; en el
   widget sólo lo saca de la lista del día (`accion` sobre `hoy/{uid}` mismo, ver materializarHoy). */
// nucleo-59: `anotado` = familia/escuela.anotado ({ "<id del ítem>": { hecho, por, dia, nota } }): lo que un adulto ya marcó acá como hecho no vuelve a salir.
export function escuelaComoItems(r, { ninosTimon = [], patron = {}, turnos = {}, uid, hoy, dias = 7, escuela = "", anotado = {} } = {}) {
  const yaEsta = (id) => !!(anotado && anotado[id] && anotado[id].hecho);
  if (!r || !uid || !esISO(hoy)) return [];
  const norm = (s) => String(s || "").trim().toLowerCase();
  const idTimon = Object.fromEntries((ninosTimon || []).map((n) => [norm(n.nombre), n.id]));
  const hasta = sumarDias(hoy, dias - 1);
  const destino = (fecha, alias) => {
    const kid = idTimon[norm(alias)];
    const con = kid ? Object.entries(chicosDelDia(fecha, patron, turnos)).filter(([, ns]) => ns.includes(kid)).map(([u]) => u) : [];
    if (!con.length) return "familia";
    return con.includes(uid) ? "p-" + uid : null;
  };
  const out = [];
  for (const a of r.programadas || []) {
    if (a.hecha || yaEsta("es:" + a.id) || !esISO(a.fecha) || a.fecha < hoy || a.fecha > hasta) continue;
    const espacio = destino(a.fecha, a.alias); if (!espacio) continue;
    out.push({ id: "es:" + a.id, tipo: "tarea", origen: "escuela", titulo: `📘 Acompañar a ${a.alias} con «${a.titulo}»`.slice(0, 120), espacio, importancia: 1, dia: a.fecha, hora: null, hecho: false,
      proyecto: null, fichaId: a.fichaId || "", enlace: a.fichaId && escuela ? escuela + "guia.html?ficha=" + encodeURIComponent(a.fichaId) : escuela ? escuela + "padres.html" : "" });
  }
  for (const t of r.porRevisar || []) {
    if (yaEsta("esr:" + t.id) || !esISO(t.fecha) || t.fecha > hoy) continue;
    const espacio = destino(t.fecha, t.alias); if (!espacio) continue;
    out.push({ id: "esr:" + t.id, tipo: "tarea", origen: "escuela", titulo: `📘 Revisar lo que entregó ${t.alias}: «${t.titulo}»`.slice(0, 120), espacio, importancia: 1, dia: t.fecha, hora: null, hecho: false,
      proyecto: null, fichaId: t.fichaId || "", enlace: escuela ? escuela + "padres.html" : "" });
  }
  return out;
}

/* ── Casa Verde adentro de Timón (nucleo-60, 23-dic-2026) ────────────────────
   Mauro: «Timón tiene que coordinar y levantar todas las informaciones de Casa Verde también. Para el caso de los que tenemos la aplicación
   de Timón, la aplicación de Casa Verde es un accesorio, no se tienen que superponer las notificaciones». Qué toca cada día lo dice Casa
   Verde (`Dia.sinResponder` de su contrato); acá sólo se le da la forma de un renglón de «Hoy» y de un recordatorio del teléfono. */
/** Dónde espera, en `familia/casaverde`, un tilde que todavía no se escribió en Casa Verde (el widget sólo puede escribir en esta base). */
export const claveCola = (uid, id) => `t_${String(uid).slice(0, 8)}_${String(id).slice(0, 40)}`.replace(/[^A-Za-z0-9_]/g, "_");
/** Una actividad de Casa Verde como renglón. `control`: la limpieza de una entrada, que antes pide contar el inventario allá. */
export function itemDeActividad(a, porId = {}, esEntrada = () => false, dia = null, uid = "") {
  // nucleo-65 (27-dic-2026): `rama` es el LUGAR («Patio y casa», «Piscina»), con la misma cuenta que «Tareas de hoy» de Casa Verde, y no la ruta entera de carpetas.
  const l = dia && dia.porLugar ? dia.porLugar([a], Object.values(porId))[0] : null, ruta = [];
  if (!l) for (let p = porId[a.parentId], n = 0; p && n < 6; p = porId[p.parentId], n++) ruta.unshift(p.titulo);
  return { id: "cv:" + a.id, tipo: "tarea", origen: "casaverde", cvId: a.id, espacio: "familia", importancia: 1, hecho: false, titulo: String(a.titulo || "Sin título"),
    dia: a.dia || "", hora: a.hora || "", rama: l ? (l.id === "otras" ? "" : l.nombre) : ruta.join(" › "), linea: dia && dia.enUnaLinea ? dia.enUnaLinea(a) : "", detalle: a.detalle || "", ubicacion: a.ubicacion || "", reservaId: a.reservaId || "", control: !!esEntrada(a) && !a.controlEntradaHecho,
    // nucleo-64: de qué se encarga cada uno lo dice Casa Verde (hoy-core). turno: 0 mía, 1 libre, 2 la tomó otra persona. No cierra nada: cualquiera la hace o la contesta.
    ...(dia && dia.textoEncargados ? { quien: dia.textoEncargados(a, uid), turno: dia.turnoDe(a, uid) } : { quien: "", turno: 1 }) };
}
/** Lo de Casa Verde hasta `hasta`: lo que espera respuesta y lo que alguien del equipo me pidió. Lo ya contestado acá y en camino no sale. */
export function itemsDeCasaVerde({ dia, esEntrada, acts = [], pedidos = [], uid, hoy, hasta, cola = {}, yo = "" }) {
  const van = new Set(Object.values(cola || {}).map((v) => v && v.id).filter(Boolean)), porId = Object.fromEntries(acts.map((a) => [a.id, a]));
  return [
    ...dia.pendientesMios(pedidos, uid, hoy).filter((p) => !van.has("pedido:" + p.id)).map((p) => ({ id: "cvp:" + p.id, tipo: "tarea", origen: "casaverde", pedido: p.id, espacio: "p-" + yo, importancia: 2, hecho: false,
      titulo: `${p.creadoNombre || "Casa Verde"} te pide: ${p.titulo || ""}`, dia: esISO(p.vence) ? p.vence : "", hora: "", rama: "", detalle: p.texto || "", ruta: p.ruta || "" })),
    ...dia.sinResponder(acts, uid, hasta || hoy).filter((a) => !van.has(a.id)).map((a) => itemDeActividad(a, porId, esEntrada, dia, uid)),
  ];
}
/** Los renglones de Casa Verde agrupados como en su «Tareas de hoy»: [{ id, nombre, items }]. Lo que pide una persona va primero.
    Con `uid` (nucleo-69), después lo que tomó esa persona y al final lo que ya tomaron los demás. */
export function itemsPorLugar(items = [], dia, acts = [], uid = "") {
  const l = items.filter((i) => !i.pedido), ped = items.filter((i) => i.pedido);
  if (!dia || !dia.porLugar) return items.length ? [{ id: "todo", nombre: "", items }] : [];
  const deId = new Map(l.map((i) => [i.cvId, i])), porId = new Map(acts.map((a) => [a.id, a]));
  return [...(ped.length ? [{ id: "pedidos", nombre: "Te piden", items: ped }] : []),
    ...dia.porLugar(l.map((i) => porId.get(i.cvId)).filter(Boolean), acts, uid).map((g) => ({ id: g.id, nombre: g.nombre, items: g.tareas.map((t) => deId.get(t.id)) }))];
}
/** Los recordatorios que Timón deja programados en el teléfono: a la mañana qué hay, a la tarde qué quedó, y los recorridos a su hora.
 *  Siete días por adelante, así suenan aunque no se abra. Lo que alguien me pidió va en los de hoy y mañana (nucleo-66): con Timón, la app de Casa Verde no avisa nada. `avisada` nace en true: la ronda no los manda además por WhatsApp. */
export function alertasDeCasaVerde({ items = [], recorridos = [], horas = [[9, 0], [18, 0]], uid, hoy, dias = 7 }) {
  const out = [], hhmm = (h, m) => String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0"), suyos = items.filter((i) => !i.pedido && i.dia), pedidos = items.filter((i) => i.pedido);
  const poner = (d, k, hora, texto) => out.push({ id: `cv-${uid}-${d}-${k}`, uid, tipo: "recordatorio", origen: "casaverde", dia: d, hora, texto: texto.slice(0, 200), avisada: true });
  for (let n = 0; n < dias; n++) {
    const d = sumarDias(hoy, n), l = [...(n < 2 ? pedidos.filter((i) => !i.dia || i.dia >= d) : []), ...suyos.filter((i) => (n ? i.dia === d : i.dia <= hoy))], lm = l.filter((i) => i.turno !== 2);
    const cuales = (q) => { const t = q.map((i) => i.titulo.trim()); return t.length > 4 ? t.slice(0, 4).join(", ") + ` y ${t.length - 4} más` : t.join(", "); };
    if (lm.length) poner(d, "m", hhmm(...horas[0]), "Casa Verde hoy: " + cuales(lm));   // lo que ya tomó otra persona no suena a la mañana; a la tarde sí, si nadie lo contestó
    if (l.length) { poner(d, "t", hhmm(...horas[1]), "Casa Verde, ¿quedó algo sin contestar? " + cuales(l)); }
    const sem = new Date(d + "T12:00:00Z").getUTCDay() || 7;
    for (const r of recorridos) if (!(r.dias || []).length || r.dias.includes(sem)) poner(d, "r" + r.id, hhmm(r.h, r.m), `Casa Verde: ${r.titulo}${r.texto ? ". " + r.texto : ""}`);
  }
  return out;
}
/** Qué hay que escribir y qué borrar para que en `alertas/` queden ésas. Lo de hoy que ya pasó de hora no se toca. */
export function cambiosDeAlertas(quiero, hay, hoy, hora) {
  const paso = (a) => a.dia < hoy || (a.dia === hoy && a.hora <= hora), ya = Object.fromEntries((hay || []).map((a) => [a.id, a])), ids = new Set(quiero.map((a) => a.id));
  return { poner: quiero.filter((a) => !paso(a) && !(ya[a.id] && ya[a.id].texto === a.texto && ya[a.id].hora === a.hora)),
    sacar: (hay || []).filter((a) => a.dia < hoy || (!ids.has(a.id) && !paso(a))).map((a) => a.id) };
}
