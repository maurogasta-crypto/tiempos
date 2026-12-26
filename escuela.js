// ─────────────────────────────────────────────────────────────────────────────
// escuela.js — la escuela en casa dentro de Timón (la solapa Chicos). Sello: escuela-11 (26-dic-2026: no arranca en una casa aparte) · escuela-10 (24-dic-2026: crear la cuenta desde Timón) · escuela-9 (23-dic-2026: fichaParaVer) · escuela-8 (12-dic-2026: fichasPorRevisar, sesionEscuela y entrarEscuela). escuela-7 (7-dic-2026: las áreas de la escuela salen del contrato, conector-1.7, con «Música y arte»); escuela-6
//
// escuela-1 (7-dic-2026, Mauro: «las próximas propuestas y aprobaciones de fichas tienen que ser desde Timón: todo lo que tenga
// que ver con la coordinación de las actividades de la familia de los niños, agendas, etcétera, tiene que tener su correspondencia
// en Timón»). Las fichas que propone el agente quedan «en revisión»: acá se aprueban (o se archivan) y se programan para un día y
// un chico, que es lo que los chicos ven en Casa de Puntos («📘 La ficha de hoy»).
//
// escuela-2 (7-dic-2026, Mauro): en el mismo lugar se PIDE el armado de una ficha a partir de un contenido o material (con imágenes o documentos adjuntos);
// llega a la corrida diaria, el agente deja la ficha en revisión y vuelve acá con el día y los chicos pedidos: se aprueba y se programa. Todo por el contrato.
//
// escuela-3 (7-dic-2026, Mauro: «poder editar las fichas también desde Timón… un html con las imágenes, etapas, fotos, descripciones y pasos… el link al documento completo
// para que el adulto acompañe a los niños»): «✏️ Editar» abre la ficha entera (título, ejercicios, clave) y su GUÍA completa (intro, materiales, seguridad, etapas con pasos y
// fotos). Todo se guarda en la base de la escuela; el documento es `guia.html?ficha=<id>` (plantilla vacía, sin indexar: se arma después de entrar). El borrador vive acá y no se pierde al redibujar.
//
// escuela-4 (7-dic-2026, Mauro: «la misma ficha tendrá dos contenidos: el que se muestra a los niños y los fundamentos pedagógicos y orientaciones para el padre, ligados al programa y a los
// objetivos de cada ficha»): el editor suma «🎓 Fundamentos para el adulto» (enfoque, cómo se liga al programa, cómo trabaja cada objetivo de la ficha, orientaciones, qué mirar). Sólo adultos.
//
// escuela-6 (7-dic-2026, Mauro: «Timón es el eje… cada uno dice cuándo se encarga de los niños, y ahí va a tener que traer para cada padre las tareas que le corresponden por el día que le toca»):
// lo de la escuela del día (acompañar una ficha, revisar una entrega) va a «Hoy» y al widget DEL ADULTO QUE TIENE A ESE CHICO según el calendario (`escuelaComoItems` de nucleo.js).
//
// escuela-5 (7-dic-2026, Mauro: guía en tiempo real para el chico y el padre; cuántas veces se registró): el editor muestra el USO de la ficha (`usoDeFicha`: programada y registrada, por chico).
//
// Todo va por el CONTRATO de la escuela (`escuelaApi()` de firebase-init.js → su `conector-1.js`, repo `roli`): esta pantalla no
// conoce la forma de esa base. Entra cada persona con SU cuenta de la escuela (admin o adulto), no una común: lo que se hace queda
// con su nombre. No se redibuja mientras se escribe adentro de la tarjeta.
// ─────────────────────────────────────────────────────────────────────────────

import { escuelaApi, ESCUELA_PADRES, ESCUELA } from "./firebase-init.js";
import { esc } from "./nucleo.js";
import { E, repintar, aviso, ganchos } from "./estado.js";

const S = { estado: "nada", api: null, sesion: null, r: null, error: "", dejarEstado: null, dejarDatos: null, form: { tema: "", area: "mat", para: "todos", fecha: "" }, adj: [], mandando: false, ed: null };
const ESCUELA_GUIA = ESCUELA + "guia.html?ficha=";
const AREAS = { mat: "Matemática", cie: "Ciencias", len: "Lengua", vid: "Vida diaria", art: "Música y arte" };   // sólo si el contrato es anterior a la 1.7: las áreas salen de `api.areas`
const fmtDia = (iso) => new Date(iso + "T12:00").toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
const escribiendo = () => { const a = document.activeElement; return !!(a && a.closest && a.closest(".escuela-card") && /INPUT|SELECT|TEXTAREA/.test(a.tagName)); };
let pendiente = false;
function pintar() { if (escribiendo()) { pendiente = true; return; } pendiente = false; repintar(); }

/* escuela-6: «Hoy» (y el widget) también la necesitan, aunque nadie abra la solapa Chicos: se arranca al armar el día.
   Sin sesión de la escuela en este dispositivo no trae nada y no molesta: la tarjeta de Chicos es la que pide entrar. */
export const resumenEscuela = () => (S.estado === "listo" ? S.r : null);
export function arrancarEscuela() { arrancar(); }
/* conexiones-1: ¿hay sesión de la escuela?, y entrar con el mail y la contraseña de siempre (sin guardarla). */
/* hoy-9: las fichas que esperan revisión, para «Para decidir» de Hoy. */
export const fichasPorRevisar = () => { arrancar(); return (S.estado === "listo" && S.r && S.r.enRevision) || []; };
/* escuela-9 (23-dic-2026): lo que trae una ficha, para desplegarla en «Hoy» sin salir de Timón. Se pide al abrir el renglón, una vez por ficha y por visita
   (son la ficha, su guía con las fotos, los fundamentos y los objetivos: unas decenas de lecturas). Devuelve { estado: "cargando" | "lista" | "error", ficha, guia, fundamentos, imagenes }. */
const vistas = new Map();
export function fichaParaVer(id) {
  arrancar();
  if (!id || !S.api) return { estado: id ? "cargando" : "error" };
  if (!vistas.has(id)) {
    vistas.set(id, { estado: "cargando" });
    S.api.abrirFicha(id).then((r) => vistas.set(id, { ...r, estado: "lista" })).catch(() => { vistas.set(id, { estado: "error" }); setTimeout(() => vistas.delete(id), 15000); }).then(pintar);
  }
  return vistas.get(id);
}
export const sesionEscuela = () => { arrancar(); return !!S.sesion; };
export async function entrarEscuela(mail, clave) { arrancar(); const api = S.api || await escuelaApi(); await api.entrar(mail, clave); }
/* conexiones-2 (24-dic-2026): crear la cuenta ahí mismo y elegir otra contraseña; `esperaEscuela` = el mail que aguarda permiso, o "". */
export async function registrarEscuela(mail, clave, nombre) { arrancar(); if (!S.api) await escuelaApi().then((a) => { S.api = a; }); return S.api.registrar(mail, clave, nombre); }
export async function olvideEscuela(mail) { arrancar(); if (!S.api) await escuelaApi().then((a) => { S.api = a; }); return S.api.olvide(mail); }
export const esperaEscuela = () => { arrancar(); return S.espera || ""; };
function arrancar() {
  if (S.estado !== "nada" || E.casa) return;   // app-65: es de la familia
  S.estado = "cargando";
  escuelaApi().then((api) => {
    S.api = api;
    S.dejarEstado = api.estado((u, x) => {
      S.sesion = u; S.espera = (x && x.mail) || ""; S.error = "";   // la cuenta está creada y falta que le den permiso: cuando se lo dan, el contrato avisa solo
      if (S.dejarDatos) { S.dejarDatos(); S.dejarDatos = null; }
      if (!u) { S.estado = "sin-sesion"; S.r = null; pintar(); return; }
      S.estado = "conectando";
      S.dejarDatos = api.escuchar((r) => { S.r = r; S.estado = "listo"; S.error = ""; if (ganchos.alCambiarEscuela) ganchos.alCambiarEscuela(); pintar(); }, () => E.hoy,
        (e) => { S.error = "La escuela dijo que no (" + ((e && e.code) || "error") + "). ¿Es una cuenta de adulto o administrador?"; pintar(); });
      pintar();
    });
  }).catch((e) => { S.estado = "error"; S.error = e.message; pintar(); });
}

export function htmlEscuela() {
  arrancar();
  let h = `<div class="tarjeta escuela-card"><h3>📘 Escuela <small class="gris">las fichas que ven los chicos</small></h3>`;
  if (S.error) h += `<p class="aviso">${esc(S.error)}</p>`;
  if (S.estado === "cargando" || S.estado === "conectando") h += `<p class="gris">Conectando con la escuela…</p>`;
  else if (S.estado === "sin-sesion") {
    if (S.espera) h += `<p class="gris">Tu cuenta <b>${esc(S.espera)}</b> ya está creada. Falta que un administrador le dé permiso en la escuela (Chicos y accesos → Piden entrar); cuando lo haga, esto se conecta solo.</p>`;
    else h += `<p class="gris">Entrá una vez con <b>tu cuenta de la escuela</b> (la de padres.html; tiene que ser de administrador o adulto). Queda guardada en este dispositivo y lo que apruebes queda a tu nombre.</p>
      <div class="pc-form"><input type="email" id="es-mail" placeholder="Tu mail de la escuela" autocomplete="username">
      <input type="password" id="es-clave" placeholder="Contraseña" autocomplete="current-password">
      <button class="mini on" data-es="entrar">Entrar a la escuela</button><button class="mini" data-es="cuenta">No tengo cuenta, o no me la acepta</button></div>`;
  } else if (S.estado === "listo" && S.r) h += cuerpo(S.r);
  h += `</div>`;
  return h;
}

function cuerpo(r) {
  let h = "";
  if (r.yo && r.yo.rol && !["admin", "adulto"].includes(r.yo.rol)) h += `<p class="aviso">Esta cuenta es «${esc(r.yo.rol)}»: sólo un administrador o un adulto aprueba y programa fichas.</p>`;
  h += r.deHoy.length ? `<p>📘 <b>Hoy</b>: ${r.deHoy.map((a) => `${esc(a.alias)} → ${esc(a.titulo)}`).join(" · ")}</p>` : `<p>📘 <b>Hoy no hay ficha programada.</b></p>`;
  if (S.ed) h += htmlEditor();
  if (r.enRevision.length) {
    h += `<h4>Para revisar <span class="pend">${r.enRevision.length}</span></h4>` + r.enRevision.map((f) => `<div class="pc-prop"><span><b>${esc(f.titulo)}</b> <small class="gris">· ${esc(f.areaNombre)} · ${f.ejercicios7}+${f.ejercicios10} ejercicios${f.roli ? " · con Roli" : ""}${f.por ? " · la armó " + esc(f.por) : ""}</small>${f.sugerida ? `<br><small class="gris">📨 La pedimos${f.sugerida.fecha ? " para el " + esc(fmtDia(f.sugerida.fecha)) : ""}${f.sugerida.para.length ? " · " + esc(f.sugerida.para.map((k) => (r.ninos.find((n) => n.id === k) || { alias: "?" }).alias).join(" y ")) : ""}: «${esc(f.sugerida.pedido.slice(0, 80))}»</small>` : ""}${f.falta.length ? `<br><small class="aviso">Falta: ${esc(f.falta.join(", "))}</small>` : ""}</span>
      <span><button class="mini" data-es="editar" data-id="${esc(f.id)}">✏️ Editar</button><button class="mini on" data-es="aprobar" data-id="${esc(f.id)}"${f.falta.length ? " disabled" : ""}>Aprobar</button><button class="mini" data-es="archivar" data-id="${esc(f.id)}">Archivar</button></span></div>`).join("");
  } else h += `<p class="gris">No hay fichas esperando revisión.</p>`;
  if (r.aprobadas.length) {
    const kids = (sel) => `<option value="todos"${sel === "todos" ? " selected" : ""}>Los dos</option>` + r.ninos.map((n) => `<option value="${esc(n.id)}"${sel === n.id ? " selected" : ""}>${esc(n.alias)}</option>`).join("");
    h += `<h4>Programar una ficha aprobada</h4>` + r.aprobadas.map((f) => `<div class="pc-prop"><span><b>${esc(f.titulo)}</b> <small class="gris">· ${esc(f.areaNombre)}</small></span>
      <span class="pc-form"><button class="mini" data-es="editar" data-id="${esc(f.id)}">✏️ Editar</button><input type="date" id="es-d-${esc(f.id)}" value="${esc(f.sugerida && f.sugerida.fecha >= r.hoy ? f.sugerida.fecha : r.hoy)}" min="${esc(r.hoy)}"><select id="es-k-${esc(f.id)}">${kids(f.sugerida && f.sugerida.para.length === 1 ? f.sugerida.para[0] : "todos")}</select>
      <button class="mini on" data-es="programar" data-id="${esc(f.id)}">Programar</button></span></div>`).join("");
  }
  h += formPedido(r);
  if (r.pedidos.length) h += `<h4>Lo que pedimos</h4>` + r.pedidos.map((p) => `<div class="pc-prop"><span>${esc(p.tema.slice(0, 120))} <small class="gris">· ${esc(p.areaNombre)} · ${esc(p.para.join(" y "))}${p.fecha ? " · " + esc(fmtDia(p.fecha)) : ""}${p.adjuntos ? " · 📎" + p.adjuntos : ""} · <b>${esc(p.estadoNombre)}</b>${p.estado === "lista" ? " (arriba, en «Para revisar»)" : p.estado === "pedida" ? " (la arma la corrida diaria)" : ""}${p.nota && p.estado === "descartada" ? " · " + esc(p.nota) : ""}</small></span>
      ${p.estado === "pedida" ? `<button class="mini" data-es="descartar" data-id="${esc(p.id)}">Descartar</button>` : ""}</div>`).join("");
  if (r.programadas.length) h += `<h4>Ya programadas</h4><p class="gris">${r.programadas.slice(0, 12).map((a) => `${esc(fmtDia(a.fecha))} · ${esc(a.alias)} → ${esc(a.titulo)} <button class="mini" data-es="quitar" data-fecha="${esc(a.fecha)}" data-kid="${esc(a.kidId)}" aria-label="Quitar">✕</button>`).join("<br>")}</p>`;
  h += `<p class="gris"><a href="${esc(ESCUELA_PADRES)}" target="_blank" rel="noopener">Abrir la escuela completa</a> (programa, objetivos, importar, evolución) · <button class="mini" data-es="salir">Salir de la escuela</button></p>`;
  return h;
}

function formPedido(r) {
  const f = S.form, lim = S.api && S.api.limites ? S.api.limites : { adjuntosMax: 4 };
  return `<details class="pc-nueva" data-recordar="es-pedir"${S.abierto ? " open" : ""}><summary>＋ Pedir una ficha nueva (con un contenido o material)</summary><div class="pc-form" style="flex-direction:column;align-items:stretch">
    <textarea id="es-tema" rows="4" maxlength="600" placeholder="¿Sobre qué es? Pegá el contenido, el tema o lo que quieren trabajar (ej.: fracciones con la receta de la torta; el ciclo del agua)">${esc(f.tema)}</textarea>
    <div class="pc-form"><select id="es-area">${Object.entries((S.api && S.api.areas) || AREAS).map(([k, v]) => `<option value="${k}"${f.area === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select>
      <select id="es-para"><option value="todos"${f.para === "todos" ? " selected" : ""}>Para los dos</option>${r.ninos.map((n) => `<option value="${esc(n.id)}"${f.para === n.id ? " selected" : ""}>Para ${esc(n.alias)}</option>`).join("")}</select>
      <input type="date" id="es-fecha" value="${esc(f.fecha)}" min="${esc(r.hoy)}" title="Día en que querés que aparezca (opcional)"></div>
    <label class="gris">📎 Una imagen o un documento (hasta ${lim.adjuntosMax}; foto de una página, PDF, texto) <input type="file" id="es-arch" multiple accept="image/*,.pdf,.txt,.md,.doc,.docx,.odt"></label>
    <div class="gris" id="es-adj">${S.adj.map((a, i) => `${esc(a.nombre)} <button class="mini" data-es="sacar" data-i="${i}" aria-label="Sacar">✕</button>`).join(" · ")}</div>
    <button class="mini on" data-es="pedir"${S.mandando ? " disabled" : ""}>Pedir la ficha</button>
    <small class="gris">La corrida diaria la arma y la deja <b>en revisión</b> acá arriba: vos la aprobás y se programa para el día elegido.</small></div></details>`;
}

// ── El editor de la ficha y su guía ──
const lineas = (a) => (a || []).join("\n"), deLineas = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
function htmlEditor() {
  const e = S.ed, L = S.api.limitesGuia || {};
  if (e.cargando) return `<div class="pc-prop"><span class="gris">Abriendo la ficha…</span></div>`;
  const f = e.ficha, g = e.guia;
  const etapa = (t, i) => `<fieldset class="es-etapa"><legend>Etapa ${i + 1}</legend>
    <input type="text" data-eg="e.titulo" data-i="${i}" maxlength="${L.titulo || 100}" placeholder="Título de la etapa" value="${esc(t.titulo)}">
    <textarea data-eg="e.texto" data-i="${i}" rows="3" maxlength="${L.texto || 1500}" placeholder="Qué se hace y por qué">${esc(t.texto)}</textarea>
    <textarea data-eg="e.pasos" data-i="${i}" rows="4" placeholder="Los pasos, uno por renglón">${esc(lineas(t.pasos))}</textarea>
    <input type="text" data-eg="e.aviso" data-i="${i}" maxlength="${L.aviso || 300}" placeholder="Aviso o cuidado (opcional)" value="${esc(t.aviso)}">
    ${t.imagenes.map((im, j) => { const d = e.fotos[im.id]; return `<div class="es-foto">${d ? `<img src="${esc(d)}" alt="" style="max-width:120px;max-height:90px;border-radius:6px">` : "🖼️"}
      <input type="text" data-eg="e.pie" data-i="${i}" data-j="${j}" maxlength="${L.pie || 200}" placeholder="Pie de la foto" value="${esc(im.pie)}"><button class="mini" data-es="ed-sacarfoto" data-i="${i}" data-j="${j}" aria-label="Sacar la foto">✕</button></div>`; }).join("")}
    <span class="pc-form">${t.imagenes.length < (L.imagenesPorEtapa || 4) ? `<label class="mini">＋ Foto <input type="file" accept="image/*" data-es-foto="${i}" hidden></label>` : ""}
      <button class="mini" data-es="ed-arriba" data-i="${i}"${i ? "" : " disabled"} aria-label="Subir">↑</button><button class="mini" data-es="ed-abajo" data-i="${i}"${i < g.etapas.length - 1 ? "" : " disabled"} aria-label="Bajar">↓</button><button class="mini" data-es="ed-quitaretapa" data-i="${i}">Quitar etapa</button></span></fieldset>`;
  return `<div class="pc-prop es-editor" style="display:block"><h4>✏️ Editando: ${esc(f.titulo)}</h4>
    ${e.uso ? `<p class="gris">📊 Programada ${e.uso.programadas} vez/veces · registrada ${e.uso.registros}${Object.entries(e.uso.porChico).map(([k, v]) => ` · ${esc(k)}: ${v.programadas} prog. / ${v.registros} reg.${v.ultima ? " (última " + esc(v.ultima) + ")" : ""}`).join("")}</p>` : ""}
    <p class="gris"><a href="${esc(ESCUELA_GUIA + encodeURIComponent(e.id))}" target="_blank" rel="noopener">📖 Abrir la guía completa</a> (el mismo documento que ven los chicos en su app, más los fundamentos que sólo ves vos; se actualiza en vivo con lo que guardes acá)</p>
    <b>La ficha</b>
    <input type="text" data-ef="titulo" maxlength="120" value="${esc(f.titulo)}" placeholder="Título">
    <label class="gris">Ejercicios de 7 años (uno por renglón)<textarea data-ef="q7" rows="6">${esc(lineas(f.q7))}</textarea></label>
    <label class="gris">Ejercicios de 10 años (uno por renglón)<textarea data-ef="q10" rows="6">${esc(lineas(f.q10))}</textarea></label>
    <label class="gris">Clave de respuestas (sólo la ven los adultos)<textarea data-ef="clave" rows="4">${esc(f.clave)}</textarea></label>
    <label class="gris">Aviso / fuente<input type="text" data-ef="aviso" maxlength="200" value="${esc(f.aviso || "")}"></label>
    <b>🎓 Fundamentos para el adulto</b> <small class="gris">(no lo ven los chicos; ligados al programa y a los objetivos de la ficha)</small>
    <textarea data-ep="enfoque" rows="4" maxlength="${(S.api.limitesFundamentos || {}).enfoque || 1500}" placeholder="Por qué se propone esta ficha: el argumento pedagógico">${esc(e.fund.enfoque)}</textarea>
    <textarea data-ep="programa" rows="3" maxlength="${(S.api.limitesFundamentos || {}).programa || 1000}" placeholder="Cómo se liga al programa general (secciones, regla 70/30, educación democrática…)">${esc(e.fund.programa)}</textarea>
    ${e.objetivos.map((o) => `<label class="gris"><b>${esc(o.codigo)}</b> · ${esc(o.texto)}<textarea data-ep="como" data-c="${esc(o.codigo)}" rows="2" maxlength="${(S.api.limitesFundamentos || {}).como || 400}" placeholder="Cómo trabaja la ficha este objetivo">${esc((e.fund.objetivos.find((x) => x.codigo === o.codigo) || {}).como || "")}</textarea></label>`).join("")}
    <label class="gris">Orientaciones para acompañar (una por renglón)<textarea data-ep="orientaciones" rows="5">${esc(lineas(e.fund.orientaciones))}</textarea></label>
    <label class="gris">Qué mirar para saber si se logró (uno por renglón)<textarea data-ep="observar" rows="3">${esc(lineas(e.fund.observar))}</textarea></label>
    <b>La guía para el adulto</b>
    <textarea data-eg="intro" rows="3" maxlength="${L.intro || 800}" placeholder="Presentación: de qué se trata y cómo acompañar">${esc(g.intro)}</textarea>
    <label class="gris">Materiales (uno por renglón)<textarea data-eg="materiales" rows="3">${esc(lineas(g.materiales))}</textarea></label>
    <label class="gris">Seguridad (uno por renglón)<textarea data-eg="seguridad" rows="3">${esc(lineas(g.seguridad))}</textarea></label>
    ${g.etapas.map(etapa).join("")}
    <span class="pc-form"><button class="mini" data-es="ed-masetapa"${g.etapas.length >= (L.etapas || 16) ? " disabled" : ""}>＋ Etapa</button>
    <button class="mini on" data-es="ed-guardar"${e.guardando ? " disabled" : ""}>Guardar</button><button class="mini" data-es="ed-cerrar">Cerrar</button></span>
    <small class="gris">Los cambios en la ficha suben su versión; la anterior queda guardada. Sin nombres de los chicos. Nada de esto es público: la guía se lee después de entrar.</small></div>`;
}
function leerEditor(card) {
  const e = S.ed; if (!e || e.cargando) return;
  for (const n of card.querySelectorAll(".es-editor [data-ef]")) { const k = n.dataset.ef; e.ficha[k] = k === "q7" || k === "q10" ? deLineas(n.value) : n.value; }
  for (const n of card.querySelectorAll(".es-editor [data-ep]")) {
    const k = n.dataset.ep;
    if (k === "enfoque" || k === "programa") e.fund[k] = n.value; else if (k === "orientaciones" || k === "observar") e.fund[k] = deLineas(n.value);
    else { const c = n.dataset.c, v = n.value, ex = e.fund.objetivos.find((x) => x.codigo === c); if (ex) ex.como = v; else e.fund.objetivos.push({ codigo: c, como: v }); }
  }
  for (const n of card.querySelectorAll(".es-editor [data-eg]")) {
    const k = n.dataset.eg, i = Number(n.dataset.i), j = Number(n.dataset.j);
    if (k === "intro") e.guia.intro = n.value; else if (k === "materiales" || k === "seguridad") e.guia[k] = deLineas(n.value);
    else if (k === "e.pasos") e.guia.etapas[i].pasos = deLineas(n.value);
    else if (k === "e.pie") e.guia.etapas[i].imagenes[j].pie = n.value;
    else e.guia.etapas[i][k.slice(2)] = n.value;
  }
}
async function abrirEditor(id) {
  S.ed = { id, cargando: true, fotos: {}, ficha: null, guia: null, fund: null, objetivos: [] };
  pintar();
  try {
    const r = await S.api.abrirFicha(id), g = r.guia || {}, uso = await S.api.usoDeFicha(id).catch(() => null);
    S.ed = { id, cargando: false, guardando: false, ficha: { titulo: r.ficha.titulo, q7: [...r.ficha.q7], q10: [...r.ficha.q10], clave: r.ficha.clave || "", aviso: r.ficha.aviso || "" },
      guia: { intro: g.intro || "", materiales: [...(g.materiales || [])], seguridad: [...(g.seguridad || [])], etapas: (g.etapas || []).map((t) => ({ titulo: t.titulo, texto: t.texto || "", pasos: [...(t.pasos || [])], aviso: t.aviso || "", imagenes: (t.imagenes || []).map((m) => ({ id: m.id, pie: m.pie || "" })) })) },
      uso, objetivos: r.objetivos || [], fund: { enfoque: (r.fundamentos || {}).enfoque || "", programa: (r.fundamentos || {}).programa || "", objetivos: ((r.fundamentos || {}).objetivos || []).map((x) => ({ ...x })), orientaciones: [...((r.fundamentos || {}).orientaciones || [])], observar: [...((r.fundamentos || {}).observar || [])] },
      fotos: Object.fromEntries(r.imagenes.map((m) => [m.id, m.datos])) };
  } catch (e) { S.ed = null; falla(e); }
  pintar();
}
async function guardarEditor() {
  const e = S.ed; e.guardando = true; pintar();
  try {
    const hayGuia = e.guia.etapas.length || e.guia.intro.trim() || e.guia.materiales.length || e.guia.seguridad.length;
    const hayFund = e.fund.enfoque.trim() || e.fund.orientaciones.length || e.fund.programa.trim() || e.fund.observar.length;
    const v = await S.api.guardarFicha(e.id, e.ficha);
    if (hayFund) await S.api.guardarFundamentos(e.id, { ...e.fund, objetivos: e.fund.objetivos.filter((x) => x.como.trim() || e.objetivos.some((o) => o.codigo === x.codigo)) });
    if (hayGuia) await S.api.guardarGuia(e.id, e.guia);
    aviso("Guardado" + (hayGuia || hayFund ? " (" + ["ficha", hayFund ? "fundamentos" : "", hayGuia ? "guía" : ""].filter(Boolean).join(", ") + ")" : "") + " · versión " + v + ".");
  } catch (er) { aviso("No se guardó: " + (((er && er.message) || (er && er.code)) || "error"), true); }
  if (S.ed) S.ed.guardando = false; pintar();
}
async function fotoEtapa(i, file) {
  const e = S.ed, L = S.api.limitesGuia;
  try {
    const datos = await reducirImagen(file, { imagenLado: L.imagenLado, imagenMax: L.imagenMax }), id = await S.api.subirImagen(e.id, { nombre: file.name, datos });
    e.fotos[id] = datos; e.guia.etapas[i].imagenes.push({ id, pie: "" });
  } catch (er) { aviso((er && er.message) || "No se pudo subir la foto.", true); }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  pintar();
}

const leerArchivo = (file) => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = () => no(new Error("No se pudo leer el archivo.")); fr.readAsDataURL(file); });
async function reducirImagen(file, lim) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("No se pudo abrir la imagen.")); i.src = url; });
    for (const lado of [lim.imagenLado, 860, 720, 600]) for (const q of [0.7, 0.6, 0.5, 0.42, 0.35]) {
      const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL("image/jpeg", q); if (d.length <= lim.imagenMax) return d;
    }
    throw new Error("La imagen no se pudo reducir lo suficiente.");
  } finally { URL.revokeObjectURL(url); }
}
async function sumarArchivos(files) {
  const lim = S.api.limites;
  for (const f of files) {
    if (S.adj.length >= lim.adjuntosMax) { aviso("Hasta " + lim.adjuntosMax + " archivos por pedido.", true); break; }
    try {
      const esImg = /^image\//.test(f.type), datos = esImg ? await reducirImagen(f, lim) : await leerArchivo(f);
      if (!esImg && datos.length > lim.archivoMax) { aviso("«" + f.name + "» es muy grande (hasta unos " + Math.round(lim.archivoMax * 0.72 / 1000) + " KB). Mandá una foto de las páginas que sirven.", true); continue; }
      S.adj.push({ nombre: f.name, tipo: esImg ? "image/jpeg" : (f.type || "application/octet-stream"), datos });
    } catch (e) { aviso(e.message, true); }
  }
}

const falla = (e) => aviso("No se pudo (" + (((e && e.code) || (e && e.message)) || "error") + ").", true);

export function engancharEscuela(v) {
  const card = v.querySelector(".escuela-card"); if (!card) return;
  card.addEventListener("focusout", () => setTimeout(() => { if (pendiente && !escribiendo()) pintar(); }, 50));
  const guardarForm = () => { const q = (id) => card.querySelector("#" + id); if (!q("es-tema")) return; S.form = { tema: q("es-tema").value, area: q("es-area").value, para: q("es-para").value, fecha: q("es-fecha").value }; };
  card.addEventListener("input", () => { guardarForm(); leerEditor(card); }); card.addEventListener("change", (ev) => {
    guardarForm(); leerEditor(card);
    const f = ev.target.closest && ev.target.closest("[data-es-foto]"); if (f && f.files && f.files[0] && S.ed) { const t = f.files[0], i = Number(f.dataset.esFoto); f.value = ""; fotoEtapa(i, t); }
  });
  const det = card.querySelector("details[data-recordar='es-pedir']"); if (det) det.addEventListener("toggle", () => { S.abierto = det.open; });
  const arch = card.querySelector("#es-arch");
  if (arch) arch.addEventListener("change", async () => { if (!S.api) return; guardarForm(); const t = arch.files ? [...arch.files] : []; arch.value = ""; S.abierto = true; await sumarArchivos(t); pintar(); });
  card.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-es]"); if (!b || !S.api) return;
    const q = (id) => card.querySelector("#" + id), a = b.dataset.es;
    if (a === "editar") { abrirEditor(b.dataset.id); return; }
    if (a.startsWith("ed-") && S.ed) {
      leerEditor(card); const e = S.ed, i = Number(b.dataset.i), j = Number(b.dataset.j), et = e.guia.etapas;
      if (a === "ed-cerrar") S.ed = null;
      else if (a === "ed-guardar") { guardarEditor(); return; }
      else if (a === "ed-masetapa") et.push({ titulo: "", texto: "", pasos: [], aviso: "", imagenes: [] });
      else if (a === "ed-quitaretapa") et.splice(i, 1);
      else if (a === "ed-arriba" && i > 0) [et[i - 1], et[i]] = [et[i], et[i - 1]];
      else if (a === "ed-abajo" && i < et.length - 1) [et[i + 1], et[i]] = [et[i], et[i + 1]];
      else if (a === "ed-sacarfoto") et[i].imagenes.splice(j, 1);
      pintar(); return;
    }
    if (a === "cuenta") { if (ganchos.irAConexiones) ganchos.irAConexiones(); return; }
    if (a === "entrar") {
      const mail = (q("es-mail").value || "").trim(), clave = q("es-clave").value || "";
      if (!mail || !clave) return aviso("Completá tu mail y tu contraseña de la escuela.", true);
      b.disabled = true;
      S.api.entrar(mail, clave).then(() => aviso("Listo: Timón ya ve la escuela.")).catch((e) => { b.disabled = false; aviso("No se pudo entrar a la escuela (" + ((e && e.code) || "error") + ").", true); });
    } else if (a === "salir") S.api.salir();
    else if (a === "aprobar") { b.disabled = true; S.api.aprobar(b.dataset.id).then(() => aviso("Aprobada: ya se puede programar.")).catch((e) => { b.disabled = false; falla(e); }); }
    else if (a === "archivar") { b.disabled = true; S.api.archivar(b.dataset.id).then(() => aviso("Archivada.")).catch((e) => { b.disabled = false; falla(e); }); }
    else if (a === "sacar") { S.adj.splice(Number(b.dataset.i), 1); S.abierto = true; pintar(); }
    else if (a === "descartar") { b.disabled = true; S.api.descartarPedido(b.dataset.id).then(() => aviso("Pedido descartado.")).catch((e) => { b.disabled = false; falla(e); }); }
    else if (a === "pedir") {
      guardarForm(); const f = S.form;
      if (!f.tema.trim()) return aviso("Contá sobre qué es la ficha (el contenido o el material).", true);
      const para = f.para === "todos" ? (S.r ? S.r.ninos.map((n) => n.id) : []) : [f.para];
      S.mandando = true; b.disabled = true;
      S.api.pedirFicha({ tema: f.tema, area: f.area, para, fecha: f.fecha, adjuntos: S.adj })
        .then(() => { S.form = { tema: "", area: f.area, para: f.para, fecha: "" }; S.adj = []; S.abierto = false; aviso("Pedida: la corrida diaria la arma y vuelve acá para aprobar."); })
        .catch((e) => aviso("No se pudo pedir (" + (((e && e.code) || (e && e.message)) || "error") + ").", true))
        .finally(() => { S.mandando = false; pintar(); });
    }
    else if (a === "quitar") S.api.quitar(b.dataset.fecha, b.dataset.kid).then(() => aviso("Quitada.")).catch(falla);
    else if (a === "programar") {
      const id = b.dataset.id, fecha = (q("es-d-" + id) || {}).value, quien = (q("es-k-" + id) || {}).value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || "")) return aviso("Elegí el día.", true);
      const ids = quien === "todos" ? (S.r ? S.r.ninos.map((n) => n.id) : []) : [quien];
      b.disabled = true;
      Promise.all(ids.map((k) => S.api.programar(id, fecha, k))).then(() => { b.disabled = false; aviso("Programada: los chicos la ven en Casa de Puntos ese día."); }).catch((e) => { b.disabled = false; falla(e); });
    }
  });
}
