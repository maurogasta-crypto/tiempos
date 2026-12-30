// ─────────────────────────────────────────────────────────────────────────────
// widget-ipad.js — Los widgets de Timón para el iPad y el iPhone, adentro de Scriptable. Sello: widget-ipad-2 (30-dic-2026: cada escritura lleva su marca, `conMarcas`) · widget-ipad-1 (27-dic-2026)
//
// Mauro, 27-dic-2026: «algo parecido a los widgets que hay, con todas las explicaciones, pero que funcione también para el iPad».
// La guía para ponerlo es `ipad.html`. Scriptable (gratis, App Store) guarda sólo un arranque de pocos renglones, que baja ESTE archivo:
// un arreglo acá llega solo a cada aparato. No lo usa la app web y no está en el SHELL.
//
//   · Es el widget «Hoy» de Android (`Hoy.kt` de `pizarra`) con las mismas reglas: LEE UN SOLO DOCUMENTO, `hoy/{uid}`, que arma Timón
//     (`materializarHoy` de nucleo.js); no ordena ni decide nada; tildar escribe la acción que viaja en el renglón, tal cual, y lo saca de la lista.
//     Si cambia la forma del renglón, cambian los tres.
//   · La contraseña se usa una vez y no se guarda: queda la llave de la sesión, en el llavero del aparato. Salir la borra.
//   · Quien tiene su casa aparte ve y escribe SÓLO la suya (`casas/{uid}/…`), como en toda la app.
//   · No avisa ni suena: los avisos los da un solo lado, el teléfono (PROTOCOLO-AVISOS).
//   · Uso: una lectura cada 20 minutos o más, cuando el sistema lo redibuja (~70 por día y por widget; el cupo es de 50.000).
// ─────────────────────────────────────────────────────────────────────────────

const VERSION = "widget-ipad-2";
const TIMON = "https://maurogasta-crypto.github.io/tiempos/";
const PROYECTO = "tiempos-71d42", CLAVE_WEB = "AIzaSyAjf8dxZMljfPDRcbyrUIkP0p_y0lNoCyI";   // la clave web identifica la base; no da permisos (firebase-init.js)
const DOCS = `projects/${PROYECTO}/databases/(default)/documents`, FS = "https://firestore.googleapis.com/v1/";
const C = { fondo: "#0B1C21", texto: "#F2F2F2", gris: "#A9BFC4", hecho: "#7FD1B4", mio: "#D8A657", fam: "#C87F5A", mal: "#FF9B7A", caja: "#1B353D" };
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

// ── Cuentas puras (las prueba pruebas.mjs) ──────────────────────────────────
const dos = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const texto = (f, k) => (f && f[k] && f[k].stringValue) || "";
const mapa = (f, k) => (f && f[k] && f[k].mapValue && f[k].mapValue.fields) || null;
const NOMBRE = /^[A-Za-z0-9_-]{1,100}$/, CAMPO = /^[A-Za-z_][A-Za-z0-9_]{0,60}$/;

function renglon(v) {
  const f = v && v.mapValue && v.mapValue.fields; if (!f) return null;
  const a = mapa(f, "accion"), r = { dia: texto(f, "dia"), texto: texto(f, "texto"), espacio: texto(f, "espacio"), proyecto: texto(f, "proyecto"), hora: texto(f, "hora"), clave: texto(f, "clave"),
    coleccion: texto(a, "coleccion"), doc: texto(a, "doc"), campos: mapa(a, "campos"), deshacer: mapa(a, "deshacer"), crudo: v };
  return r.clave && r.texto ? r : null;
}
/** El documento `hoy/{uid}` como lo devuelve la base; null si todavía no se armó. */
function leerDoc(j) {
  const f = j && j.fields; if (!f) return null;
  const l = (f.renglones && f.renglones.arrayValue && f.renglones.arrayValue.values) || [];
  return { desde: texto(f, "desde"), armado: (f.actualizadoEn && f.actualizadoEn.timestampValue) || "", renglones: l.map(renglon).filter(Boolean) };
}
/** Lo de hoy (y lo de antes, si el documento quedó de ayer), con lo tildado acá tachado en su lugar o al final. */
function filasDeHoy(doc, tildados, hoy) {
  const l = ((doc && doc.renglones) || []).filter((r) => r.dia && r.dia <= hoy), en = new Set(l.map((r) => r.clave));
  return [...l.map((r) => ({ ...r, hecho: !!tildados[r.clave] })), ...Object.values(tildados).map(renglon).filter((r) => r && !en.has(r.clave)).map((r) => ({ ...r, hecho: true }))];
}
/** Los días que vienen: título del día y sus renglones, hasta `lugar` líneas. No corta un día en el título. */
function proximos(doc, hoy, lugar) {
  const sal = []; let dia = "";
  for (const r of ((doc && doc.renglones) || []).filter((x) => x.dia > hoy).sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0))) {
    if (r.dia !== dia) { if (sal.length + 2 > lugar) break; dia = r.dia; sal.push({ titulo: nombreDia(dia, hoy) }); }
    if (sal.length >= lugar) break;
    sal.push({ r });
  }
  return sal;
}
function nombreDia(d, hoy) {
  const f = new Date(d + "T12:00:00"), h = new Date(hoy + "T12:00:00"), n = Math.round((f - h) / 864e5);
  return n === 1 ? "Mañana" : `${DIAS[f.getDay()][0].toUpperCase()}${DIAS[f.getDay()].slice(1)} ${f.getDate()}`;
}
/** indice-1 (30-dic-2026): qué colecciones toca una escritura, con su hora, en `familia/cambios` y en la MISMA escritura. La lista es `CON_INDICE` de indice.js. */
const CON_INDICE = ["tareas", "items", "eventos", "turnos", "deseos", "propuestas", "alertas", "avisos", "hoy", "agendas", "marcas", "bloques", "movimientos", "recurrentes", "extractos", "auditoria"];
function conMarcas(cuerpo, casa = "") {
  const base = `${DOCS}/${casa ? `casas/${casa}/` : ""}`, claves = new Set();
  for (const w of cuerpo.writes) {
    const n = (w.update && w.update.name) || (w.transform && w.transform.document) || w.delete || "", p = n.startsWith(base) ? n.slice(base.length).split("/") : [];
    if (p.length === 2 && CON_INDICE.includes(p[0])) claves.add(/^(hoy|agendas)$/.test(p[0]) ? p[0] + "_" + p[1] : p[0]);
  }
  if (!claves.size) return cuerpo;
  const nombre = (k) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : "`" + k + "`");
  return { ...cuerpo, writes: [...cuerpo.writes, { transform: { document: base + "familia/cambios", fieldTransforms: [...claves].map((k) => ({ fieldPath: nombre(k), setToServerValue: "REQUEST_TIME" })) } }] };
}
/** Un toque, en UNA escritura: la acción del renglón y el renglón fuera (o de vuelta) de `hoy/`. null si no trae qué escribir. */
function cuerpoTildar(r, tildar, uid, casa = "") {
  const campos = tildar ? r.campos : r.deshacer, m = Object.keys(campos || {});
  if (!m.length || !m.every((k) => CAMPO.test(k)) || ![r.coleccion, r.doc, uid].every((x) => NOMBRE.test(x))) return null;
  const base = `${DOCS}/${casa ? `casas/${casa}/` : ""}`;
  return { writes: [
    { update: { name: `${base}${r.coleccion}/${r.doc}`, fields: campos }, updateMask: { fieldPaths: m }, currentDocument: { exists: true } },
    { transform: { document: `${base}hoy/${uid}`, fieldTransforms: [{ fieldPath: "renglones", [tildar ? "removeAllFromArray" : "appendMissingElements"]: { values: [r.crudo] } }] }, currentDocument: { exists: true } },
  ] };
}
/** «＋»: la misma tarea que crea el «＋» de Android (`cuerpoNuevaTarea` y `renglonDeTareaNueva`). Dos escrituras: la segunda puede fallar si `hoy/` no existe. */
function cuerposAnotar(id, titulo, uid, hoy, casa = "") {
  const s = (v) => ({ stringValue: v }), b = (v) => ({ booleanValue: v }), nulo = { nullValue: null }, m = (fields) => ({ mapValue: { fields } });
  const t = String(titulo).trim().replace(/\s+/g, " ").slice(0, 120), base = `${DOCS}/${casa ? `casas/${casa}/` : ""}`;
  const fields = { titulo: s(t), tipo: s("personal"), alcance: s("personal"), duenio: s(uid), parentId: nulo, meta: nulo, hecho: b(false), encargados: { arrayValue: { values: [s(uid)] } }, detalle: s(""), origen: s("pizarra"), pizarra: m({ [uid]: b(true) }) };
  const ren = m({ dia: s(hoy), texto: s(t), espacio: s("mio"), proyecto: nulo, hora: nulo, clave: s("it:f:" + id),
    accion: m({ coleccion: s("tareas"), doc: s(id), campos: m({ hecho: b(true), hechoPor: s(uid) }), deshacer: m({ hecho: b(false), hechoPor: nulo }) }) });
  return [
    { writes: [{ update: { name: `${base}tareas/${id}`, fields }, updateTransforms: [{ fieldPath: "creadoEn", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } }] },
    { writes: [{ transform: { document: `${base}hoy/${uid}`, fieldTransforms: [{ fieldPath: "renglones", appendMissingElements: { values: [ren] } }] }, currentDocument: { exists: true } }] },
  ];
}

// ── La sesión y lo guardado en este aparato ─────────────────────────────────
const LLAVE = "timon.sesion";
const archivo = () => { const fm = FileManager.local(); return [fm, fm.joinPath(fm.libraryDirectory(), "timon-widget.json")]; };
const leerCache = () => { try { const [fm, r] = archivo(); return fm.fileExists(r) ? JSON.parse(fm.readString(r)) : {}; } catch (e) { return {}; } };
const guardarCache = (c) => { try { const [fm, r] = archivo(); fm.writeString(r, JSON.stringify(c)); } catch (e) { /* con el aparato bloqueado puede no dejar: la próxima vez */ } };
const sesion = () => { try { return Keychain.contains(LLAVE) ? JSON.parse(Keychain.get(LLAVE)) : null; } catch (e) { return null; } };
const guardarSesion = (s) => Keychain.set(LLAVE, JSON.stringify(s));
function salir() { try { if (Keychain.contains(LLAVE)) Keychain.remove(LLAVE); } catch (e) { /* ya no estaba */ } guardarCache({}); }

async function pedir(url, { metodo = "POST", cuerpo = null, tipo = "application/json", token = "" } = {}) {
  const r = new Request(url); r.method = metodo; r.timeoutInterval = 12;
  r.headers = { Referer: TIMON, ...(cuerpo ? { "Content-Type": tipo } : {}), ...(token ? { Authorization: "Bearer " + token } : {}) };
  if (cuerpo) r.body = cuerpo;
  let t; try { t = await r.loadString(); } catch (e) { throw Object.assign(new Error("Sin conexión"), { red: true }); }
  let j = {}; try { j = JSON.parse(t); } catch (e) { /* una respuesta vacía */ }
  const cod = r.response && r.response.statusCode;
  if (cod >= 200 && cod < 300) return j;
  throw Object.assign(new Error("La base contestó " + cod), { cod, motivo: String((j.error && j.error.message) || "") });
}
async function token(s) {
  if (s.id && s.vence > Date.now()) return s.id;
  try {
    const j = await pedir(`https://securetoken.googleapis.com/v1/token?key=${CLAVE_WEB}`, { cuerpo: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refresh)}`, tipo: "application/x-www-form-urlencoded" });
    s.id = j.id_token; s.refresh = j.refresh_token || s.refresh; s.vence = Date.now() + 50 * 60e3; guardarSesion(s); return s.id;
  } catch (e) {
    if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.motivo || "")) { salir(); throw new Error("Hay que entrar de nuevo"); }
    throw e;
  }
}
const existe = async (ruta, t) => { try { await pedir(`${FS}${DOCS}/${ruta}`, { metodo: "GET", token: t }); return true; } catch (e) { if (e.cod === 404 || e.cod === 403) return false; throw e; } };
async function entrar(mail, clave) {
  let j;
  try { j = await pedir(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${CLAVE_WEB}`, { cuerpo: JSON.stringify({ email: mail.trim(), password: clave, returnSecureToken: true }) }); }
  catch (e) {
    if (e.red) throw new Error("No hay conexión. Probá de nuevo.");
    if (/TOO_MANY/.test(e.motivo)) throw new Error("Demasiados intentos. Esperá unos minutos.");
    throw new Error("El mail o la contraseña no coinciden con los de Timón. Si nunca entraste a Timón, abrilo primero en Safari.");
  }
  const suya = !(await existe("miembros/" + j.localId, j.idToken));
  if (suya && !(await existe("casas/" + j.localId, j.idToken))) throw new Error("Tu cuenta todavía no tiene permiso. Abrí Timón en Safari y pedilo ahí.");
  salir(); const s = { uid: j.localId, casa: suya ? j.localId : "", refresh: j.refreshToken, id: j.idToken, vence: Date.now() + 50 * 60e3 };
  guardarSesion(s); return s;
}
async function traer(s, c) {
  try {
    const t = await token(s); let j = null;
    try { j = await pedir(`${FS}${DOCS}/${s.casa ? `casas/${s.casa}/` : ""}hoy/${s.uid}`, { metodo: "GET", token: t }); } catch (e) { if (e.cod !== 404) throw e; }
    const d = leerDoc(j); c.doc = j; c.casa = s.casa; c.estado = ""; c.al = Date.now();
    if (d && d.armado !== c.armado) { c.tildados = {}; c.armado = d.armado; }   // Timón rearmó: lo tildado acá ya lo sabe
  } catch (e) { c.estado = e.message; }
  guardarCache(c); return c;
}
const escribir = async (s, cuerpo) => pedir(`${FS}${DOCS}:commit`, { cuerpo: JSON.stringify(conMarcas(cuerpo, s.casa)), token: await token(s) });

/** El toque en un círculo. Si la base dice que no, el renglón queda como estaba y se dice. */
async function tildar(id) {
  const s = sesion(); if (!s) return;
  const c = leerCache(), tildados = c.tildados || {}, hacer = id.slice(0, 3) === "si|", clave = id.slice(3), d = leerDoc(c.doc);
  const r = tildados[clave] ? renglon(tildados[clave]) : d && d.renglones.find((x) => x.clave === clave), cuerpo = r && cuerpoTildar(r, hacer, s.uid, s.casa);
  if (!cuerpo) { c.fallo = { t: "Eso se marca en Timón", al: Date.now() }; return guardarCache(c); }
  try {
    await escribir(s, cuerpo);
    if (hacer) tildados[clave] = r.crudo; else delete tildados[clave];
    c.tildados = tildados; if (d) c.armado = d.armado; await traer(s, c);
  } catch (e) { c.fallo = { t: "No se guardó: " + e.message, al: Date.now() }; guardarCache(c); }   // el sistema redibuja enseguida: se sigue viendo un rato
}

// ── El dibujo ───────────────────────────────────────────────────────────────
const color = (h) => new Color(h);
const correrCon = (que) => `scriptable:///run/${encodeURIComponent(Script.name())}?que=${que}`;
const urlItem = (clave) => `${TIMON}?solapa=inicio&abrir=${encodeURIComponent(clave)}`;
function letra(pila, t, { tam = 14, c = C.texto, fuerte = false } = {}) {
  const x = pila.addText(t); x.font = fuerte ? Font.boldSystemFont(tam) : Font.systemFont(tam); x.textColor = color(c); x.lineLimit = 1; return x;
}
function simbolo(pila, nombre, c, lado) {
  const s = SFSymbol.named(nombre); s.applyFont(Font.mediumSystemFont(lado)); const i = pila.addImage(s.image); i.imageSize = new Size(lado, lado); i.tintColor = color(c); return i;
}
function cabeza(w, titulo, chico, estado) {
  const h = w.addStack(); h.centerAlignContent(); h.spacing = 14;
  const t = h.addStack(); if (!chico) t.url = TIMON; letra(t, titulo, { tam: 16, fuerte: true });
  if (estado) letra(h, estado, { tam: 11, c: C.mal });
  h.addSpacer();
  if (!chico) {
    const mas = h.addStack(); mas.url = correrCon("anotar"); simbolo(mas, "plus.circle.fill", C.hecho, 22);
    const g = h.addStack(); g.url = TIMON + "?gasto=1"; simbolo(g, "dollarsign.circle", C.gris, 22);
  }
}
function fila(pila, r, { chico, dosLineas }) {
  const f = pila.addStack(); f.centerAlignContent(); f.spacing = 8;
  const o = f.addStack(); o.size = new Size(26, 26); o.centerAlignContent();
  simbolo(o, r.hecho ? "checkmark.circle.fill" : "circle", r.hecho ? C.hecho : r.espacio === "fam" ? C.fam : C.mio, 20);
  if (o.setAction) o.setAction(r.hecho ? "Volver a pendiente" : "Hecha", { id: (r.hecho ? "no|" : "si|") + r.clave });
  const t = f.addStack(); if (!chico) t.url = urlItem(r.clave);
  const abajo = [r.hora, r.proyecto].filter(Boolean).join(" · "), cAbajo = r.hora === "vencido" ? C.mal : C.gris;
  if (dosLineas && abajo) { t.layoutVertically(); letra(t, r.texto, { c: r.hecho ? C.gris : C.texto }); letra(t, abajo, { tam: 11, c: cAbajo }); f.addSpacer(); return; }
  letra(t, r.texto, { tam: chico ? 13 : 14, c: r.hecho ? C.gris : C.texto }); f.addSpacer();
  if (!chico && r.hora) letra(f, r.hora, { tam: 12, c: cAbajo });
}
function listaHoy(pila, doc, c, hoy, lugar, op) {
  const filas = filasDeHoy(doc, c.tildados || {}, hoy), pend = filas.filter((f) => !f.hecho), ver = [...pend, ...filas.filter((f) => f.hecho)].slice(0, lugar);
  if (!ver.length) letra(pila, doc ? "Nada para hoy." : "Abrí Timón una vez para que arme tu día.", { c: C.gris }).lineLimit = 3;
  for (const r of ver) fila(pila, r, op);
  return Math.max(0, pend.length - lugar);
}
function listaProximos(pila, doc, hoy, lugar) {
  const l = proximos(doc, hoy, lugar); if (!l.length) letra(pila, "Nada anotado en los próximos días.", { c: C.gris });
  for (const x of l) {
    if (x.titulo) { letra(pila, x.titulo, { tam: 12, c: C.hecho, fuerte: true }); continue; }
    const f = pila.addStack(); f.url = urlItem(x.r.clave); f.spacing = 8; f.centerAlignContent();
    letra(f, x.r.texto); f.addSpacer(); if (x.r.hora) letra(f, x.r.hora, { tam: 12, c: C.gris });
  }
}
const APPS = [["Timón", TIMON, "checklist"], ["Casa Verde", "https://casaverdecanas.com.br/interno/", "house"], ["Puntos", "https://maurogasta-crypto.github.io/casapuntos/", "star"],
  ["Escuela", "https://maurogasta-crypto.github.io/roli/padres.html", "book"], ["Remate", "https://rematetaller.github.io/remate/interno/", "hammer"],
  ["CasaYourte", "https://casayourte.com/admin.html", "tent"], ["El panel", "https://maurogasta-crypto.github.io/datos/", "square.grid.2x2"]];
/** Quien tiene su casa aparte ve sólo lo que usa. */
const appsDe = (casa) => (casa ? APPS.slice(0, 2) : APPS);
function widgetApps(w, casa, porFila) {
  letra(w, "Mis apps", { tam: 16, fuerte: true }); w.addSpacer(8); const l = appsDe(casa);
  for (let i = 0; i < l.length; i += porFila) {
    const f = w.addStack(); f.spacing = 8;
    for (const [n, u, s] of l.slice(i, i + porFila)) { const b = f.addStack(); b.url = u; b.centerAlignContent(); b.spacing = 6; b.backgroundColor = color(C.caja); b.cornerRadius = 10; b.setPadding(8, 10, 8, 10); simbolo(b, s, C.hecho, 16); letra(b, n, { tam: 13 }); }
    f.addSpacer(); w.addSpacer(8);
  }
  w.addSpacer();
}
/** `que`: "hoy" (de fábrica), "semana" o "apps", lo que se escribe en «Parameter» del widget. */
function dibujar(familia, que, c, conSesion, ahora = new Date()) {
  const w = new ListWidget(), chico = familia === "small", grande = /large/i.test(familia || ""), ancho = familia === "extraLarge", hoy = iso(ahora);
  w.backgroundColor = color(C.fondo); w.setPadding(12, 14, 10, 14); w.refreshAfterDate = new Date(ahora.getTime() + 20 * 60e3);
  if (!conSesion && !c.doc) {
    letra(w, "Timón", { tam: 18, fuerte: true }); w.addSpacer(6); letra(w, "Tocá acá para entrar con tu cuenta.", { c: C.gris }).lineLimit = 3; w.addSpacer(); w.url = correrCon("entrar"); return w;
  }
  if (que === "apps" && !chico) { widgetApps(w, c.casa, ancho ? 6 : 3); return w; }
  if (chico) w.url = TIMON;
  const doc = leerDoc(c.doc), viejo = c.al && ahora.getTime() - c.al > 3 * 3600e3 ? "sin actualizar" : "", estado = (c.fallo && ahora.getTime() - c.fallo.al < 120e3 && c.fallo.t) || c.estado || viejo;
  if (que === "semana" && !ancho) { cabeza(w, "Próximos días", chico, estado); w.addSpacer(6); listaProximos(w, doc, hoy, grande ? 11 : chico ? 5 : 4); w.addSpacer(); return w; }
  const titulo = `${DIAS[ahora.getDay()][0].toUpperCase()}${DIAS[ahora.getDay()].slice(1)} ${ahora.getDate()}`;
  cabeza(w, titulo, chico, estado); w.addSpacer(6);
  let faltan;
  if (ancho) {
    const dos_ = w.addStack(); dos_.spacing = 24; dos_.topAlignContent();
    const a = dos_.addStack(); a.layoutVertically(); a.spacing = 4; faltan = listaHoy(a, doc, c, hoy, 7, { dosLineas: true });
    const b = dos_.addStack(); b.layoutVertically(); b.spacing = 5; listaProximos(b, doc, hoy, 11);
  } else faltan = listaHoy(w, doc, c, hoy, familia === "extraLargePortrait" ? 14 : grande ? 7 : 3, { chico, dosLineas: grande });
  if (faltan) letra(w, `y ${faltan} más`, { tam: 11, c: C.gris });
  w.addSpacer(); return w;
}

// ── Adentro de Scriptable ───────────────────────────────────────────────────
async function decir(titulo, mensaje = "") { const a = new Alert(); a.title = titulo; a.message = mensaje; a.addAction("Listo"); await a.presentAlert(); }
async function pantallaEntrar() {
  let mail = "";
  for (;;) {
    const a = new Alert(); a.title = "Entrar a Timón"; a.message = "El mail y la contraseña de siempre. La contraseña no se guarda.";
    a.addTextField("Mail", mail).setEmailAddressKeyboard(); a.addSecureTextField("Contraseña"); a.addAction("Entrar"); a.addCancelAction("Cancelar");
    if ((await a.presentAlert()) === -1) return null;
    mail = a.textFieldValue(0);
    try { const s = await entrar(mail, a.textFieldValue(1)); await traer(s, {}); return s; } catch (e) { await decir("No se pudo entrar", e.message); }
  }
}
async function pantallaAnotar(s) {
  const a = new Alert(); a.title = "Anotar en Timón"; a.message = "Queda en tus tareas y en «Hoy»."; a.addTextField("Qué hay que hacer"); a.addAction("Guardar"); a.addCancelAction("Cancelar");
  if ((await a.presentAlert()) === -1 || !a.textFieldValue(0).trim()) return;
  try {
    const id = UUID.string().replace(/-/g, "").slice(0, 20), [tarea, enHoy] = cuerposAnotar(id, a.textFieldValue(0), s.uid, iso(new Date()), s.casa);
    await escribir(s, tarea); try { await escribir(s, enHoy); } catch (e) { /* si `hoy/` no existe, lo arma Timón al abrirse */ }
    await traer(s, leerCache()); await decir("Guardado", "El widget lo muestra en un rato, cuando se actualice.");
  } catch (e) { await decir("No se guardó", e.message); }
}
async function enLaApp() {
  const que = (args.queryParameters || {}).que || "";
  let s = sesion(); const nueva = !s; if (!s) { s = await pantallaEntrar(); if (!s) return; }
  if (nueva) { await decir("Ya está", "Ahora poné el widget en la pantalla de inicio."); return; }
  if (que === "anotar") return pantallaAnotar(s);
  const a = new Alert(); a.title = "Timón"; for (const x of ["Anotar algo", "Ver cómo queda", "Abrir Timón"]) a.addAction(x); a.addDestructiveAction("Salir de mi cuenta"); a.addCancelAction("Cerrar");
  const n = await a.presentAlert();
  if (n === 0) return pantallaAnotar(s);
  if (n === 1) return dibujar("large", "hoy", await traer(s, leerCache()), true).presentLarge();
  if (n === 2) return Safari.open(TIMON);
  if (n === 3) { salir(); return decir("Saliste", "El widget ya no muestra nada tuyo."); }
}
async function correr() {
  if (!config.runsInWidget) { await enLaApp(); return Script.complete(); }
  if (args.widgetAction && args.widgetAction.id) await tildar(String(args.widgetAction.id));
  const s = sesion(); let c = leerCache(); if (s && !args.widgetAction) c = await traer(s, c);
  Script.setWidget(dibujar(config.widgetFamily, String(args.widgetParameter || "hoy").trim().toLowerCase(), c, !!sesion()));
  Script.complete();
}

module.exports = { VERSION, correr, puras: { renglon, leerDoc, filasDeHoy, proximos, cuerpoTildar, cuerposAnotar, appsDe } };
// FIN-WIDGET-TIMON (el arranque no guarda un archivo que haya bajado cortado)
