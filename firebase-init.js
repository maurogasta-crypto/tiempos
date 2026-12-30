// ─────────────────────────────────────────────────────────────────────────────
// firebase-init.js — El único contacto con Firebase. Dos bases, un SDK.
// Sello: init-15 (30-dic-2026: `miSesion`, para el servidor del ecosistema) · init-14 (30-dic-2026: el índice de cambios, `indice.js`: cada escritura lleva su marca y `F.escuchar` baja sólo lo que cambió) · init-13 (27-dic-2026: en el iPad ya no queda esperando) · init-12 (26-dic-2026: `invitados/`, fuera de toda casa) · init-11 (26-dic-2026: la casa aparte, `casas/{uid}`, su charla y su propio despertar, y lo del MEI de Casa Verde) · init-10 (el contrato del panel, `panelApi`) · init-9 (23-dic-2026: el grupo `Detalle` del conector de Casa Verde) · init-8
//
// ── LAS DOS BASES ────────────────────────────────────────────────────────────
// · `tiempos-71d42` — la de la familia: tareas, sesiones y (después) el
//   reparto. La ven sólo Mauro, Florencia y el agente.
// · `casaverde-20` — la de Casa Verde, **a través de su propio código**: se
//   importa su CONECTOR (`conector-1.js`, init-5), que entrega su base, su
//   motor de actividades y lo justo de su núcleo. Así arrancar, frenar, cerrar el ciclo y repartir honorarios son
//   EXACTAMENTE lo que hace el panel de Casa Verde, y si ese código cambia,
//   esta app lo toma sola. Copiarlo acá sería el error de siempre: dos copias
//   que divergen en silencio.
//
// ── EL MISMO SDK ─────────────────────────────────────────────────────────────
// La versión tiene que ser la MISMA que la de Casa Verde: un módulo se
// identifica por su dirección, así que con la misma dirección el navegador
// baja el SDK una sola vez y las dos bases comparten las mismas funciones.
// Con otra, andaría igual pero con dos SDK enteros en memoria. `pruebas.mjs`
// compara las dos versiones.
//
// ── DIFERIDO, como en todo el ecosistema ─────────────────────────────────────
// Nada se importa en forma estática: si gstatic.com o el sitio de Casa Verde
// no contestan, la pantalla lo dice en vez de quedar en blanco. Y si Casa
// Verde no baja, la parte de la familia anda igual.
// ─────────────────────────────────────────────────────────────────────────────

import { conIndice, hacerEscuchar } from "./indice.js";

export const SDK = "https://www.gstatic.com/firebasejs/12.16.0/";
export const CASA_VERDE = "https://casaverdecanas.com.br/interno/";
export const CONECTOR = "conector-1.js";   // el contrato de Casa Verde que usa esta app
// init-8 (1-dic-2026, Mauro: «conectá Timón con Casa de Puntos»): Casa de Puntos, la app de los chicos, entra también por SU
// contrato (`conector-1.js` de maurogasta-crypto/casapuntos), con la cuenta de la casa y este mismo SDK. Diferido: si no baja,
// la solapa Chicos anda igual y la tarjeta dice por qué.
export const CASA_PUNTOS = "https://maurogasta-crypto.github.io/casapuntos/";
// init-9 (7-dic-2026, Mauro: «las aprobaciones de fichas tienen que ser desde Timón»): la escuela en casa (repo `roli`, base aparte) entra por SU
// contrato (`conector-1.js` de maurogasta-crypto/roli), con este mismo SDK y la cuenta de CADA persona (admin o adulto). Diferido, como Casa de Puntos.
export const ESCUELA = "https://maurogasta-crypto.github.io/roli/";
export const ESCUELA_PADRES = ESCUELA + "padres.html";
let promEscuela = null;
export function escuelaApi() {
  if (!promEscuela) promEscuela = import(ESCUELA + "conector-1.js").then((m) => m.cargar({ sdk: SDK }))
    .catch(() => { promEscuela = null; throw new Error("No se pudo cargar la escuela. Suele ser falta de señal."); });
  return promEscuela;
}
// init-10 (26-dic-2026): el panel, por su contrato (`conector-1.js` de `datos`) y con la cuenta de cada persona: lo pendiente de cada desarrollo.
export const PANEL = "https://maurogasta-crypto.github.io/datos/";
let promPanel = null;
export function panelApi() {
  if (!promPanel) promPanel = import(PANEL + "conector-1.js").then((m) => m.cargar({ sdk: SDK }))
    .catch(() => { promPanel = null; throw new Error("No se pudieron cargar los desarrollos. Suele ser falta de señal."); });
  return promPanel;
}
export const CONECTOR_PUNTOS = "conector-1.js";
let promPuntos = null;
export function casaDePuntos() {
  if (!promPuntos) promPuntos = import(CASA_PUNTOS + CONECTOR_PUNTOS).then((m) => m.cargar({ sdk: SDK }))
    .catch(() => { promPuntos = null; throw new Error("No se pudo cargar Casa de Puntos. Suele ser falta de señal."); });
  return promPuntos;
}
// init-6 (8-nov-2026, plan «Timón»): el servidor del ecosistema (la IA,
// despertar, avisar a Claude) se llama por la pieza común de `datos`, que
// tiene la dirección UNA vez. Se pide diferido, recién cuando se usa.
export const SERVIDOR_COMUN = "https://maurogasta-crypto.github.io/datos/servidor-1.js";
let promServidor = null;
export function servidor() {
  if (!promServidor) promServidor = import(SERVIDOR_COMUN).catch((e) => { promServidor = null; throw new Error("No se pudo cargar el servidor del ecosistema. Suele ser falta de señal."); });
  return promServidor;
}
/** La sesión de quien usa la app, para pedirle algo a la IA (`token` de `preguntarIA`): desde el 10-ene-2027 el servidor no contesta sin una cuenta. Nunca tira. */
export async function miSesion() { try { return auth && auth.currentUser ? await auth.currentUser.getIdToken() : ""; } catch { return ""; } }
/** Sólo para el banco: node no baja módulos por https, así que le pasa la copia de al lado. */
export function fijarServidor(m) { promServidor = Promise.resolve(m); }

/* Público por diseño: identifica al proyecto, NO da permisos. Eso lo hacen
   las reglas de `firestore.rules`. */
const CONFIG = {
  apiKey: "AIzaSyAjf8dxZMljfPDRcbyrUIkP0p_y0lNoCyI",
  authDomain: "tiempos-71d42.firebaseapp.com",
  projectId: "tiempos-71d42",
  storageBucket: "tiempos-71d42.firebasestorage.app",
  messagingSenderId: "1054515278200",
  appId: "1:1054515278200:web:3f2f75bc3b252fb343d88d",
};

/* Enlaces vivos: `undefined` hasta que `cargar()` los rellena. */
export let db, auth, F;          // F: las funciones del SDK (doc, query, …)
export let CV = null;            // { mod, Core, CV2 } de Casa Verde, o null si no bajó
export let errorCasaVerde = "";

/* ── LA CASA APARTE (init-11, 26-dic-2026) ───────────────────────────────────
   Mauro, para Esteban: «tareas propias suyas en su agenda… sus cuentas, su
   dinero… que no se cruce con lo de la casa de Flor y de Mauro». Quien no es de
   la familia usa este mismo Timón con todo lo suyo en `casas/{su uid}/…`. La
   mudanza se hace ACÁ, donde se arma cada dirección: ninguna pantalla la conoce
   ni puede olvidarse de hacerla. Lo que lo garantiza son las reglas (v31): no es
   miembro, y la familia tampoco lee lo suyo. */
let casa = "";
export const fijarCasa = (uid) => { casa = uid || ""; };
/** Lo que no es de la casa: los pedidos de acceso, el buzón y los reportes (los ve Claude) y la lista que se comparte por un enlace. */
export const FUERA_DE_CASA = ["solicitudes", "avisos", "reportes", "compartidas", "invitados"];
/** «tareas/abc» → «casas/<uid>/tareas/abc». La ficha de `miembros` de quien tiene su casa es la casa misma. */
export function rutaDeCasa(uid, partes) {
  const [col, ...resto] = partes;
  if (!uid || FUERA_DE_CASA.includes(col)) return partes;
  if (col === "miembros" && resto.length) return ["casas", ...resto];
  return ["casas", uid, col, ...resto];
}
export function mudarACasa(F, getDb, getCasa) {
  const con = (fn) => (ref, ...p) => (p.length && ref === getDb() ? fn(ref, ...rutaDeCasa(getCasa(), p)) : fn(ref, ...p));
  return { ...F, doc: con(F.doc), collection: con(F.collection) };
}

let promesa = null;

// init-3: la página de una lista compartida (lista.html, compras-4) la abre
// gente sin cuenta: pide `{ casaVerde: false }` y no baja el código de Casa
// Verde, que no le sirve de nada.
export function cargar({ casaVerde = true } = {}) {
  if (promesa) return promesa;
  promesa = (async () => {
    let a, au, fs;
    try {
      [a, au, fs] = await Promise.all([
        import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"),
        import(SDK + "firebase-firestore.js")]);
    } catch (e) {
      promesa = null;
      const err = new Error("No se pudo cargar Firebase. Suele ser falta de señal.");
      err.codigo = "sdk-no-baja";
      throw err;
    }
    // Nombre propio: la app SIN nombre es la de Casa Verde, que la arma su
    // propio firebase-init al importarlo.
    const app = a.getApps().find((x) => x.name === "tiempos") || a.initializeApp(CONFIG, "tiempos");
    try {
      db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({
        tabManager: fs.persistentMultipleTabManager() }) });
    } catch { db = fs.getFirestore(app); }
    /* init-13 (27-dic-2026, Mauro: «Timón en el iPad»). `getAuth` trae la ventanita de Google, que acá no se usa, y en Safari ESPERA a que baje de
       apis.google.com antes de decir si hay sesión: si no baja, queda en «Cargando» para siempre (le pasó al panel, panel-62). La sesión vive donde siempre. */
    try { auth = au.initializeAuth(app, { persistence: [au.indexedDBLocalPersistence, au.browserLocalPersistence, au.browserSessionPersistence] }); } catch { auth = au.getAuth(app); }
    F = envolverEscrituras(conIndice(mudarACasa({ ...fs, ...au }, () => db, () => casa), () => db, () => casa), () => db, () => auth);
    F.escuchar = hacerEscuchar(F, { getDb: () => db, getCasa: () => casa, getUid: () => (auth.currentUser && auth.currentUser.uid) || "",
      almacen: typeof localStorage === "undefined" ? null : localStorage });
    if (!casaVerde) return true;

    try {
      // init-5 (8-nov-2026, plan «Timón»): Casa Verde entra por UNA puerta,
      // su conector con número (`conector-1.js`), y no por sus archivos de
      // adentro. Lo que se puede usar está en su `OFRECE`; el banco falla si
      // esta app usa otra cosa. Si el núcleo no baja, CV2 viene null y
      // Tiempos anda igual: sólo no hay fotos ni lectura automática.
      const { cargar: cargarCasaVerde } = await import(CASA_VERDE + CONECTOR);
      const c = await cargarCasaVerde();
      CV = { mod: c.mod, Core: c.Core, CV2: c.CV2, Dia: c.Dia || null, Detalle: c.Detalle || null, Mei: c.Mei || null, Paginas: c.Paginas || null };   // Dia (23-dic-2026): lo del día; falta si todavía bajó el conector anterior
    } catch (e) {
      CV = null;
      errorCasaVerde = "No se pudo cargar Casa Verde: " + (e && e.message || e);
    }
    return true;
  })();
  return promesa;
}

// ── DESPERTAR A LAS PIZARRAS (init-4, 24-oct-2026, general:C1 fase 2) ────────
// Mauro: «una conexión en tiempo real entre todos los integrantes». Cada vez
// que esta app guarda algo que muestra la Pizarra, se le pide a `despertar`
// del Netlify de Casa Verde que mande un aviso SIN contenido al tema de
// Tiempos: las Pizarras se ponen al día solas, con su sesión. Se hace ACÁ, en
// las cuatro funciones de escritura, y no en cada pantalla: así ninguna
// escritura nueva se olvida. Sólo las de ESTA base (no las de Casa Verde) y
// sólo las colecciones que la Pizarra lee. Nunca bloquea ni falla: si no
// llega, la Pizarra lo trae a los 10 minutos.
// init-7 (17-nov-2026, plan «Timón» etapa 5): `hoy/{uid}` también despierta —es
// lo que pinta el widget «Hoy»— con el «qué» de las tareas, el único que el
// servidor conoce para esto. `items/` NO: cada cambio de mis ítems rearma
// `hoy/` a los 2 s, y despertar por los dos sería despertar dos veces.
export const QUE_DE_COLECCION = {
  tareas: "tareas", alertas: "alertas", agendas: "agenda", eventos: "agenda",
  deseos: "agenda", mensajes: "mensajes", avisos: "avisos", propuestas: "todo",
  hoy: "tareas",
};
/** Qué cambió, según la dirección de lo escrito (`tareas/abc` → «tareas»); null si la Pizarra no lo muestra. */
export function queCambio(ruta) {
  const p = String(ruta || "").split("/"), c = p[0] === "casas" ? p[2] : p[0];
  return Object.prototype.hasOwnProperty.call(QUE_DE_COLECCION, c) ? QUE_DE_COLECCION[c] : null;
}
const pendientes = new Map();
/** De qué casa aparte es una dirección («casas/<uid>/…»); "" si es de la familia. */
export const casaDeRuta = (ruta) => { const p = String(ruta || "").split("/"); return p[0] === "casas" && p.length > 2 ? p[1] : ""; };
function despertarLuego(que, getAuth, suCasa = "") {
  // Tres cosas guardadas seguidas despiertan una vez. Los teléfonos de una casa aparte tienen su propio despertar.
  const k = que + "|" + suCasa;
  clearTimeout(pendientes.get(k));
  pendientes.set(k, setTimeout(async () => {
    pendientes.delete(k);
    try {
      const u = getAuth() && getAuth().currentUser;
      if (!u || u.isAnonymous) return;
      const t = await u.getIdToken();
      const S = await servidor();
      await S.despertar({ base: "tiempos", que, token: t, ...(suCasa ? { casa: suCasa } : {}) });
    } catch (e) { /* silencio a propósito: lo guardado ya quedó */ }
  }, 2000));
}
export function envolverEscrituras(F, getDb, getAuth) {
  const avisar = (ref) => {
    try {
      if (!ref || ref.firestore !== getDb()) return;
      const que = queCambio(ref.path);
      if (que) despertarLuego(que, getAuth, casaDeRuta(ref.path));
    } catch (e) { /* nunca rompe una escritura */ }
  };
  const tras = (fn) => (ref, ...resto) => fn(ref, ...resto).then((r) => { avisar(ref); return r; });
  const G = { ...F, addDoc: tras(F.addDoc), setDoc: tras(F.setDoc), updateDoc: tras(F.updateDoc), deleteDoc: tras(F.deleteDoc) };
  G.writeBatch = (...a) => {
    const b = F.writeBatch(...a), refs = [];
    for (const m of ["set", "update", "delete"]) { const o = b[m].bind(b); b[m] = (ref, ...r) => { refs.push(ref); o(ref, ...r); return b; }; }
    const commit = b.commit.bind(b);
    b.commit = () => commit().then((r) => { refs.forEach(avisar); return r; });
    return b;
  };
  return G;
}
