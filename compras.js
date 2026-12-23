// ─────────────────────────────────────────────────────────────────────────────
// compras.js — La lista de compras de la casa. Sello: compras-10 (23-dic-2026: una nota y «Sacarla de la lista» en cada cosa) · compras-9 (23-dic-2026: «Quitar las realizadas», también las de Casa Verde) · compras-8 (23-dic-2026: agregar y tildar se exportan; el enlace al modo súper espera a que lleguen las listas) · compras-7 (18-nov: las de Casa Verde)
//
// Pedido de Mauro, 30-sep-2026, desde el globo 💡: «Falta la lista de compras.
// En categorías editables —súper, ferretería, o alimentos, materiales—;
// dentro de esas listas, al entrar se despliega la lista con checkbox.»
//
// Vive en `familia/compras` (mapas, no listas: cada tilde toca una sola
// clave y dos teléfonos no se pisan; ver `listasDeCompras` en nucleo.js). Es
// de los dos, como todo lo de `familia/`, y por eso no hizo falta una regla
// nueva. Qué lista está desplegada es cosa de ESTE teléfono.
//
// compras-2 (9-oct-2026). Mauro: «quiero que mi lista de compras se visualice
// como ésta cuando vaya al súper». El MODO SÚPER muestra una sola lista, por
// pasillos en el orden en que se camina el local, con tildes grandes, y lo
// tildado se tacha y se queda en su lugar (`recorridoDeCompra`). Mientras está
// abierto la pantalla no se apaga, si el teléfono lo deja. Al terminar,
// «Destildar todo» deja la lista lista para la próxima vez.
//
// compras-3 (9-oct-2026). Mauro: «un link para compartir en tiempo real, para
// hacer las compras junto con una persona y ver lo que consiguió la otra».
// La lista ya era en vivo (los dos escuchan `familia/compras`); faltaba
// VERLO: lo que tildó el otro dice quién («✓ Flor») y se ilumina un momento
// al llegar. Y el enlace: «🔗 Compartir» manda `?super=<lista>`, que abre
// Tiempos directo en esta lista en modo súper (app-21). Lo abre quien es
// miembro de Tiempos: la lista es de la familia, no pública.
//
// compras-4 (9-oct-2026). Mauro: «un enlace sólo para esa lista, sin cuenta».
// «🔗 Compartir» MUDA la lista a `compartidas/{token}` por 48 horas y manda
// `lista.html?c=<token>`: quien lo abre ve sólo esa lista, tilda y agrega,
// con su nombre. En `familia/compras` queda el puntero, y mientras dura las
// cosas se leen y se escriben allá (`escribirLista`): un solo lugar, no dos
// copias. «Cerrar el enlace» las trae de vuelta y borra el documento. La
// regla (v13) deja leer sin sesión sólo con el token y antes de que venza, y
// cambiar sólo las cosas: ni el vencimiento, ni el nombre, ni quién la abrió.
//
// compras-7 (18-nov-2026). Mauro: «en Timón no logro ver las compras que se
// registraron en Casa Verde». Las de Casa Verde son actividades con «Es una
// compra» (una cosa por línea; sin líneas, el título). Se muestran acá en su
// propia tarjeta, POR LUGAR, leídas de lo que Timón ya escucha de Casa Verde
// (`E.cvActs`: ni una lectura más) y tildadas por su motor
// (`CV.Core.tildarCompra`, conector-1): es el mismo dato que ve el equipo
// allá —si Flor tilda la cinta acá, Esteban no la compra de nuevo—. Timón no
// guarda copia (regla 2 de ARQUITECTURA: un negocio se muestra por su contrato).
// ─────────────────────────────────────────────────────────────────────────────

import { db, F, CV, CASA_VERDE } from "./firebase-init.js";
import { esc, listasDeCompras, recorridoDeCompra, idNuevo, LISTAS_DE_ENTRADA, tokenNuevo, documentoCompartido, HORAS_COMPARTIDA } from "./nucleo.js";
import { E, repintar, fallo, nombreDe } from "./estado.js";

const abiertas = new Set(["cv"]);   // compras-7: la de Casa Verde, abierta de entrada
let enSuper = null;          // la lista abierta en modo súper, en ESTE teléfono
let despierta = null;        // el pedido de pantalla encendida
let vistos = null;           // lo tildado en la pintada anterior, para iluminar lo nuevo

/** Abre una lista en modo súper (lo usa app.js con ?super=). */
export function abrirSuper(id) { enSuper = id; vistos = null; mantenerDespierta(true); }

async function mantenerDespierta(si) {
  try {
    if (si && !despierta && navigator.wakeLock) despierta = await navigator.wakeLock.request("screen");
    if (!si && despierta) { await despierta.release(); despierta = null; }
  } catch { despierta = null; }   // sin permiso o sin soporte: la lista anda igual
}
// El sistema suelta el pedido cuando la app pasa a segundo plano: al volver,
// si seguía en el súper, se vuelve a pedir.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && enSuper) { despierta = null; mantenerDespierta(true); }
});

const guardar = (listas) =>
  F.setDoc(F.doc(db, "familia", "compras"), { listas, actualizadoEn: F.serverTimestamp() }, { merge: true }).catch(fallo);

/* ── Las compartidas sin cuenta ── */
const refC = (token) => F.doc(db, "compartidas", token);
const oidos = new Map();     // token → dejar de escuchar

/** Escucha cada `compartidas/{token}` que nombra una lista, y suelta las que ya no. */
export function escucharCompartidas() {
  const tokens = new Set(Object.values((E.compras && E.compras.listas) || {})
    .map((l) => l && l.compartida && l.compartida.token).filter((t) => typeof t === "string" && t));
  for (const [t, soltar] of oidos) if (!tokens.has(t)) { soltar(); oidos.delete(t); delete E.compartidas[t]; }
  for (const t of tokens) if (!oidos.has(t))
    oidos.set(t, F.onSnapshot(refC(t), (d) => { E.compartidas[t] = d.exists() ? d.data() : null; repintar(); },
      (e) => { E.compartidas[t] = null; fallo(e); }));
}

/* Escribe en la lista: si está compartida, las cosas van al documento
   compartido; el nombre, a los dos. */
function escribirLista(l, cambios) {
  if (!l.compartida) return guardar({ [l.id]: cambios });
  const { nombre, ...resto } = cambios;
  const ps = [F.setDoc(refC(l.compartida.token), { ...resto, ...(nombre ? { nombre } : {}), actualizadoEn: F.serverTimestamp() }, { merge: true })];
  if (nombre) ps.push(guardar({ [l.id]: { nombre } }));
  return Promise.all(ps).catch(fallo);
}

const enlaceLista = (token) => new URL("lista.html?c=" + token, location.href).href;
const hasta = (ms) => new Date(ms).toLocaleString("es-UY", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) + " h";

async function compartir(l, b) {
  let token = l.compartida && l.compartida.token;
  if (!token) {
    if (!confirm(`Se crea un enlace para «${l.nombre}» que se abre SIN cuenta, durante ${HORAS_COMPARTIDA} horas: quien lo tenga ve esta lista, tilda y agrega cosas. Nada más de Timón. ¿Seguimos?`)) return;
    token = tokenNuevo();
    const { venceMs, ...d } = documentoCompartido({ ...E.compras.listas[l.id], id: l.id }, E.yo.uid, Date.now());
    try {
      await F.setDoc(refC(token), { ...d, vence: F.Timestamp.fromMillis(venceMs), creadoEn: F.serverTimestamp(), actualizadoEn: F.serverTimestamp() });
    } catch (e) {
      alert("No se pudo crear el enlace" + (e && e.code === "permission-denied" ? ": falta publicar las reglas v13 de Timón." : ". Probá de nuevo."));
      return;
    }
    // Recién con el documento creado, la lista se muda: si esto fallara, las
    // cosas siguen en familia/compras y no se pierde nada.
    await F.setDoc(F.doc(db, "familia", "compras"), { listas: { [l.id]: { compartida: { token, desde: Date.now(), por: E.yo.uid }, items: F.deleteField() } },
      actualizadoEn: F.serverTimestamp() }, { merge: true }).catch(fallo);
  }
  const url = enlaceLista(token);
  try {
    if (navigator.share) { await navigator.share({ title: `🛒 ${l.nombre}`, text: `Hagamos las compras juntos: ${l.nombre}`, url }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); b.textContent = "✓ Enlace copiado"; }
  catch { prompt("Copiá el enlace:", url); }
}

/* Cerrar el enlace: las cosas vuelven a familia/compras y el documento se borra. */
async function cerrarEnlace(l) {
  const fuera = E.compartidas[l.compartida.token];
  if (!fuera) { alert("Todavía no llegó la lista compartida: esperá un momento."); return; }
  if (!confirm("¿Cerrar el enlace? Quien lo tenga deja de ver la lista. Lo tildado queda.")) return;
  try {
    await F.setDoc(F.doc(db, "familia", "compras"), { listas: { [l.id]: { items: fuera.items || {}, compartida: F.deleteField() } },
      actualizadoEn: F.serverTimestamp() }, { merge: true });
    await F.deleteDoc(refC(l.compartida.token));
  } catch (e) { fallo(e); }
}

function nuevaLista(nombre) {
  const id = idNuevo("l");
  abiertas.add(id);
  guardar({ [id]: { nombre: nombre.slice(0, 40), orden: Date.now(), items: {} } });
  return id;
}
/* compras-8 (23-dic-2026, el Timón simple): agregar y tildar, con la misma escritura que la pantalla de siempre. */
export const misListas = () => listasDeCompras(E.compras, E.compartidas);
export function agregarCompra(listaId, texto, seccion = "") {
  const it = { texto: texto.slice(0, 80), hecho: false, por: E.yo.uid, de: E.yo.uid, orden: Date.now(), ...(seccion ? { seccion } : {}) }, k = idNuevo("i");
  if (!listaId) { const id = idNuevo("l"); return guardar({ [id]: { nombre: "Súper", orden: Date.now(), items: { [k]: it } } }); }
  return escribirLista(misListas().find((l) => l.id === listaId) || { id: listaId }, { items: { [k]: it } });
}
// En una compartida va también el nombre: quien la abrió sin cuenta no puede leer `miembros/` para saber quién es el uid.
export function tildarCompra(listaId, itemId, hecho) {
  const l = misListas().find((x) => x.id === listaId) || { id: listaId };
  return escribirLista(l, { items: { [itemId]: { hecho, por: E.yo.uid, porNombre: l.compartida ? nombreDe(E.yo.uid) : F.deleteField() } } });
}
const notaCV = (a, t) => (CV && CV.Detalle ? CV.Detalle.notaDeCompra((E.cvTodas || []).find((x) => x.id === a.id), t) : "");
/* compras-10 (23-dic-2026): lo que se despliega en la flechita de cada cosa: una nota (marca, medida, para qué) y sacarla de la lista. */
const itemDe = (listaId, itemId) => { const l = misListas().find((x) => x.id === listaId); return l && l.items.some((i) => i.id === itemId) ? l : null; };
export function anotarCompra(listaId, itemId, nota) {
  const l = itemDe(listaId, itemId), v = String(nota || "").trim().slice(0, 300); if (!l) return Promise.resolve();
  return escribirLista(l, { items: { [itemId]: { nota: v || F.deleteField() } } });
}
export function sacarCompra(listaId, itemId) { const l = itemDe(listaId, itemId); return l ? escribirLista(l, { items: { [itemId]: F.deleteField() } }) : Promise.resolve(); }
/** «Quitar las realizadas» (Mauro, 23-dic): saca de la lista lo ya comprado; lo que falta queda igual. */
export function quitarCompradas(listaId) {
  const l = misListas().find((x) => x.id === listaId), ya = l ? l.items.filter((i) => i.hecho) : [];
  return ya.length ? escribirLista(l, { items: Object.fromEntries(ya.map((i) => [i.id, F.deleteField()])) }) : Promise.resolve();
}
/** Lo mismo en las de Casa Verde, por su contrato: allá queda anotado lo que se compró. */
export async function quitarCompradasCV() {
  if (!CV.Core.quitarComprados) throw new Error("Casa Verde se está actualizando. Cerrá Timón, volvé a abrirlo y probá de nuevo.");
  const ids = comprasDeCasaVerde().flatMap((g) => g.acts).filter((a) => a.comprados.some(Boolean)).map((a) => a.id);
  for (const id of ids) await CV.Core.quitarComprados(id, { uid: E.cv.uid });
}
export const enSuperAhora = () => enSuper;

function pintarSuper(l) {
  const grupos = recorridoDeCompra(l);
  const conPasillos = l.secciones.length > 0;
  let h = `<div class="super">
    <div class="super-cab"><button class="mini" data-salir-super>← Listas</button>
      <div><b>🛒 ${esc(l.nombre)}</b><small class="gris">${l.faltan ? `faltan ${l.faltan} de ${l.items.length}` : l.items.length ? "¡todo en el carrito!" : "vacía"}</small></div>
      <button class="mini" data-compartir="${esc(l.id)}">🔗 Compartir</button></div>
    ${l.compartida ? `<p class="compartida">🔗 Se abre sin cuenta${l.compartida.vence ? (l.compartida.vence > Date.now() ? ` hasta el ${esc(hasta(l.compartida.vence))}` : " — <b>venció</b>") : ""}
      <button class="mini" data-renovar="${esc(l.id)}">+${HORAS_COMPARTIDA} h</button>
      <button class="mini" data-cerrar-enlace="${esc(l.id)}">Cerrar el enlace</button></p>` : ""}`;
  // Lo que acaba de tildar OTRO se ilumina; en la primera pintada, nada.
  const ahora = new Set(l.items.filter((i) => i.hecho).map((i) => i.id));
  const deOtro = (it) => it.por ? it.por !== E.yo.uid : !!it.porNombre;
  const nuevo = (it) => vistos && it.hecho && !vistos.has(it.id) && deOtro(it);
  for (const g of grupos) {
    if (conPasillos) h += `<h3 class="pasillo">${esc(g.nombre)}</h3>`;
    h += g.items.map((it) => `<label class="item-super${it.hecho ? " hecho" : ""}${nuevo(it) ? " recien" : ""}">
        <input type="checkbox" data-item="${esc(l.id)}|${esc(it.id)}"${it.hecho ? " checked" : ""}>
        <span><span class="t">${esc(it.texto)}</span>${it.nota ? `<small class="t">${esc(it.nota)}</small>` : ""}${it.hecho && deOtro(it)
          ? `<small class="quien">✓ ${esc(it.por ? nombreDe(it.por) : it.porNombre)}</small>` : ""}</span></label>`).join("");
  }
  vistos = ahora;
  if (l.compartida && !l.compartida.cargada) h += `<p class="gris">Trayendo la lista compartida…</p>`;
  else if (!l.items.length) h += `<p class="gris">La lista está vacía: agregá cosas desde «← Listas».</p>`;
  h += `<div class="botones">${l.items.some((i) => i.hecho) ? `<button class="mini" data-destildar="${esc(l.id)}">↺ Destildar todo</button>
      <button class="mini" data-limpiar="${esc(l.id)}">Quitar las realizadas</button>` : ""}</div></div>`;
  return h;
}

/** La dirección que abre esta lista en modo súper, en Tiempos. */
export const enlaceSuper = (id, base = location.origin + location.pathname) => `${base}?super=${encodeURIComponent(id)}`;

export function pintarCompras(v) {
  const listas = listasDeCompras(E.compras, E.compartidas);
  const lSuper = enSuper && listas.find((l) => l.id === enSuper);
  if (enSuper && !lSuper && E.compras.listas) { enSuper = null; mantenerDespierta(false); }
  let h = "";
  if (lSuper) h = pintarSuper(lSuper);
  else {
  if (!listas.length) h += `<p class="gris">Todavía no hay listas. Empezá por una de éstas o creá la tuya abajo:</p>
    <div class="botones">${LISTAS_DE_ENTRADA.map((n) => `<button class="mini" data-lista-base="${esc(n)}">＋ ${esc(n)}</button>`).join("")}</div>`;
  h += pintarCasaVerde();
  for (const l of listas) {
    const ab = abiertas.has(l.id);
    h += `<div class="tarjeta compra">
      <div class="fila"><button class="flecha" data-abrir-lista="${esc(l.id)}" aria-expanded="${ab}">${ab ? "▾" : "▸"}</button>
        <span class="txt" data-abrir-lista="${esc(l.id)}"><b>${esc(l.nombre)}</b>
          <small class="gris">${l.faltan ? `${l.faltan} por comprar` : l.items.length ? "todo comprado" : "vacía"}${l.compartida ? " · 🔗 compartida" : ""}</small></span></div>
      ${ab ? `<button class="super-boton" data-super="${esc(l.id)}">🛒 Ir al súper con esta lista</button>
        ${l.items.map((it) => `<div class="item-compra${it.hecho ? " hecho" : ""}">
          <label class="check"><input type="checkbox" data-item="${esc(l.id)}|${esc(it.id)}"${it.hecho ? " checked" : ""}> ${esc(it.texto)}${it.nota ? ` <small class="gris">· ${esc(it.nota)}</small>` : ""}</label>
          <button class="mini nota" data-sacar="${esc(l.id)}|${esc(it.id)}" title="Sacar">✕</button></div>`).join("")}
        <form class="dos" data-nuevo-item="${esc(l.id)}"><input name="texto" maxlength="80" placeholder="＋ Agregar a ${esc(l.nombre)}" required>${l.secciones.length
          ? `<select name="seccion" aria-label="Pasillo">${l.secciones.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join("")}<option value="">Otras cosas</option></select>` : ""}<button class="mini">Agregar</button></form>
        <div class="botones">${l.items.some((i) => i.hecho) ? `<button class="mini" data-limpiar="${esc(l.id)}">Quitar las realizadas</button>` : ""}
          <button class="mini" data-renombrar="${esc(l.id)}">Cambiar el nombre</button>
          <button class="mini" data-borrar-lista="${esc(l.id)}">Borrar la lista</button></div>` : ""}
    </div>`;
  }
  h += `<form class="dos" data-nueva-lista><input name="nombre" maxlength="40" placeholder="Lista nueva: súper, ferretería, materiales…" required><button class="mini">Crear</button></form>`;
  }
  v.innerHTML = h;

  const todos = (sel, fn) => { for (const el of v.querySelectorAll(sel)) fn(el); };
  const lista = (id) => listas.find((l) => l.id === id);
  todos("[data-lista-base]", (b) => b.onclick = () => nuevaLista(b.dataset.listaBase));
  todos("[data-nueva-lista]", (f) => f.onsubmit = (ev) => {
    ev.preventDefault();
    const n = f.nombre.value.trim(); if (n) nuevaLista(n);
  });
  todos("[data-abrir-lista]", (b) => b.onclick = () => {
    const id = b.dataset.abrirLista;
    abiertas.has(id) ? abiertas.delete(id) : abiertas.add(id);
    repintar();
  });
  todos("[data-super]", (b) => b.onclick = () => { abrirSuper(b.dataset.super); repintar(); scrollTo(0, 0); });
  todos("[data-salir-super]", (b) => b.onclick = () => { enSuper = null; vistos = null; mantenerDespierta(false); repintar(); });
  todos("[data-compartir]", (b) => b.onclick = () => { const l = lista(b.dataset.compartir); if (l) compartir(l, b); });
  todos("[data-renovar]", (b) => b.onclick = () => {
    const l = lista(b.dataset.renovar); if (!l || !l.compartida) return;
    F.setDoc(refC(l.compartida.token), { vence: F.Timestamp.fromMillis(Date.now() + HORAS_COMPARTIDA * 3600000) }, { merge: true }).catch(fallo);
  });
  todos("[data-cerrar-enlace]", (b) => b.onclick = () => { const l = lista(b.dataset.cerrarEnlace); if (l && l.compartida) cerrarEnlace(l); });
  todos("[data-destildar]", (b) => b.onclick = () => {
    const l = lista(b.dataset.destildar); if (!l) return;
    escribirLista(l, { items: Object.fromEntries(l.items.filter((i) => i.hecho).map((i) => [i.id, { hecho: false }])) });
  });
  todos("[data-item]", (c) => c.onchange = () => {
    const [lid, iid] = c.dataset.item.split("|");
    tildarCompra(lid, iid, c.checked);
  });
  todos("[data-cv-compra]", (c) => c.onchange = () => {
    const [actId, i] = c.dataset.cvCompra.split("|");
    const a = comprasDeCasaVerde().flatMap((g) => g.acts).find((x) => x.id === actId);
    const txt = a && a.items[Number(i)];
    if (!txt) return;
    CV.Core.tildarCompra(actId, txt, c.checked).catch(fallo);
  });
  todos("[data-nuevo-item]", (f) => f.onsubmit = (ev) => {
    ev.preventDefault();
    const t = f.texto.value.trim(); if (!t) return;
    agregarCompra(f.dataset.nuevoItem, t, (f.seccion && f.seccion.value) || "");
  });
  todos("[data-sacar]", (b) => b.onclick = () => {
    const [lid, iid] = b.dataset.sacar.split("|");
    escribirLista(lista(lid) || { id: lid }, { items: { [iid]: F.deleteField() } });
  });
  todos("[data-limpiar]", (b) => b.onclick = () => {
    quitarCompradas(b.dataset.limpiar);
  });
  todos("[data-limpiar-cv]", (b) => b.onclick = () => { b.disabled = true; quitarCompradasCV().catch((e) => { b.disabled = false; fallo(e); }); });
  todos("[data-renombrar]", (b) => b.onclick = () => {
    const l = lista(b.dataset.renombrar); if (!l) return;
    const n = prompt("Nombre de la lista", l.nombre);
    if (n && n.trim()) escribirLista(l, { nombre: n.trim().slice(0, 40) });
  });
  todos("[data-borrar-lista]", (b) => b.onclick = () => {
    const l = lista(b.dataset.borrarLista); if (!l) return;
    if (!confirm(`¿Borrar la lista «${l.nombre}» con todo lo que tiene?`)) return;
    abiertas.delete(l.id);
    if (l.compartida) F.deleteDoc(refC(l.compartida.token)).catch(fallo);
    guardar({ [l.id]: F.deleteField() });
  });
}

/* ── Las compras de Casa Verde (compras-7) ────────────────────────────────────
   Agrupadas por lugar, como en la vista de Compras de allá: «voy a la
   ferretería, ¿qué había que comprar?». Los lugares con nombre primero y en
   orden; «sin definir dónde» al final. */
export function comprasDeCasaVerde(acts = E.cvActs, Core = CV && CV.Core) {
  if (!Core || !Core.itemsDeCompra || !Array.isArray(acts)) return [];
  const grupos = {};
  for (const a of acts) {
    if (!a || !a.esCompra || a.hecho) continue;
    const items = Core.itemsDeCompra(a);
    if (!items.length) continue;
    const cp = new Set(Core.compradosDe(a));
    const lugar = String(a.proveedor || "").trim();
    (grupos[lugar] = grupos[lugar] || []).push({ id: a.id, titulo: a.titulo || "", items, comprados: items.map((t) => cp.has(t)) });
  }
  const lugares = Object.keys(grupos).filter((l) => l).sort((x, y) => x.localeCompare(y));
  if (grupos[""]) lugares.push("");
  return lugares.map((lugar) => ({ lugar, acts: grupos[lugar].map((a) => ({ ...a, lugar })) }));
}

function pintarCasaVerde() {
  if (!E.cv) return "";
  const grupos = comprasDeCasaVerde();
  const todas = grupos.flatMap((g) => g.acts);
  const faltan = todas.reduce((n, a) => n + a.comprados.filter((x) => !x).length, 0);
  const ab = abiertas.has("cv");
  let h = `<div class="tarjeta compra cv">
    <div class="fila"><button class="flecha" data-abrir-lista="cv" aria-expanded="${ab}">${ab ? "▾" : "▸"}</button>
      <span class="txt" data-abrir-lista="cv"><b>🏡 Casa Verde</b>
        <small class="gris">${faltan ? `${faltan} por comprar` : todas.length ? "todo comprado" : "nada para comprar"} · lo ve todo el equipo</small></span></div>`;
  if (ab) {
    for (const g of grupos) {
      h += `<div class="cv-lugar"><small class="gris">📍 ${g.lugar ? esc(g.lugar) : "Sin definir dónde"}</small>`;
      for (const a of g.acts) {
        const sola = a.items.length === 1 && a.items[0] === a.titulo.trim();
        h += a.items.map((t, i) => `<div class="item-compra${a.comprados[i] ? " hecho" : ""}">
          <label class="check"><input type="checkbox" data-cv-compra="${esc(a.id)}|${i}"${a.comprados[i] ? " checked" : ""}> ${esc(t)}${!sola && i === 0 ? ` <small class="gris">· ${esc(a.titulo)}</small>` : ""}${notaCV(a, t) ? ` <small class="gris">· ${esc(notaCV(a, t))}</small>` : ""}</label>
          <a class="mini nota" href="${esc(CASA_VERDE + "actividades.html?a=" + encodeURIComponent(a.id))}" target="_blank" rel="noopener" title="Abrir en Casa Verde">↗</a></div>`).join("");
      }
      h += `</div>`;
    }
    if (todas.some((a) => a.comprados.some(Boolean))) h += `<div class="botones"><button class="mini" data-limpiar-cv>Quitar las realizadas</button></div>`;
    h += `<small class="gris">Se cargan en Casa Verde (Actividades → «Es una compra»). Lo que tildás acá queda tildado allá.</small>`;
  }
  return h + `</div>`;
}

