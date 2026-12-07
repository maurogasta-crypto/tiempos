// ─────────────────────────────────────────────────────────────────────────────
// escuela.js — la escuela en casa dentro de Timón (la solapa Chicos). Sello: escuela-2
//
// escuela-1 (7-dic-2026, Mauro: «las próximas propuestas y aprobaciones de fichas tienen que ser desde Timón: todo lo que tenga
// que ver con la coordinación de las actividades de la familia de los niños, agendas, etcétera, tiene que tener su correspondencia
// en Timón»). Las fichas que propone el agente quedan «en revisión»: acá se aprueban (o se archivan) y se programan para un día y
// un chico, que es lo que los chicos ven en Casa de Puntos («📘 La ficha de hoy»).
//
// escuela-2 (7-dic-2026, Mauro): en el mismo lugar se PIDE el armado de una ficha a partir de un contenido o material (con imágenes o documentos adjuntos);
// llega a la corrida diaria, el agente deja la ficha en revisión y vuelve acá con el día y los chicos pedidos: se aprueba y se programa. Todo por el contrato.
//
// Todo va por el CONTRATO de la escuela (`escuelaApi()` de firebase-init.js → su `conector-1.js`, repo `roli`): esta pantalla no
// conoce la forma de esa base. Entra cada persona con SU cuenta de la escuela (admin o adulto), no una común: lo que se hace queda
// con su nombre. No se redibuja mientras se escribe adentro de la tarjeta.
// ─────────────────────────────────────────────────────────────────────────────

import { escuelaApi, ESCUELA_PADRES } from "./firebase-init.js";
import { esc } from "./nucleo.js";
import { E, repintar, aviso } from "./estado.js";

const S = { estado: "nada", api: null, sesion: null, r: null, error: "", dejarEstado: null, dejarDatos: null, form: { tema: "", area: "mat", para: "todos", fecha: "" }, adj: [], mandando: false };
const AREAS = { mat: "Matemática", cie: "Ciencias", len: "Lengua", vid: "Vida diaria" };
const fmtDia = (iso) => new Date(iso + "T12:00").toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
const escribiendo = () => { const a = document.activeElement; return !!(a && a.closest && a.closest(".escuela-card") && /INPUT|SELECT|TEXTAREA/.test(a.tagName)); };
let pendiente = false;
function pintar() { if (escribiendo()) { pendiente = true; return; } pendiente = false; repintar(); }

function arrancar() {
  if (S.estado !== "nada") return;
  S.estado = "cargando";
  escuelaApi().then((api) => {
    S.api = api;
    S.dejarEstado = api.estado((u) => {
      S.sesion = u;
      if (S.dejarDatos) { S.dejarDatos(); S.dejarDatos = null; }
      if (!u) { S.estado = "sin-sesion"; S.r = null; pintar(); return; }
      S.estado = "conectando";
      S.dejarDatos = api.escuchar((r) => { S.r = r; S.estado = "listo"; S.error = ""; pintar(); }, () => E.hoy,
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
    h += `<p class="gris">Entrá una vez con <b>tu cuenta de la escuela</b> (la de padres.html; tiene que ser de administrador o adulto). Queda guardada en este dispositivo y lo que apruebes queda a tu nombre.</p>
      <div class="pc-form"><input type="email" id="es-mail" placeholder="Tu mail de la escuela" autocomplete="username">
      <input type="password" id="es-clave" placeholder="Contraseña" autocomplete="current-password">
      <button class="mini on" data-es="entrar">Entrar a la escuela</button></div>`;
  } else if (S.estado === "listo" && S.r) h += cuerpo(S.r);
  h += `</div>`;
  return h;
}

function cuerpo(r) {
  let h = "";
  if (r.yo && r.yo.rol && !["admin", "adulto"].includes(r.yo.rol)) h += `<p class="aviso">Esta cuenta es «${esc(r.yo.rol)}»: sólo un administrador o un adulto aprueba y programa fichas.</p>`;
  h += r.deHoy.length ? `<p>📘 <b>Hoy</b>: ${r.deHoy.map((a) => `${esc(a.alias)} → ${esc(a.titulo)}`).join(" · ")}</p>` : `<p>📘 <b>Hoy no hay ficha programada.</b></p>`;
  if (r.enRevision.length) {
    h += `<h4>Para revisar <span class="pend">${r.enRevision.length}</span></h4>` + r.enRevision.map((f) => `<div class="pc-prop"><span><b>${esc(f.titulo)}</b> <small class="gris">· ${esc(f.areaNombre)} · ${f.ejercicios7}+${f.ejercicios10} ejercicios${f.roli ? " · con Roli" : ""}${f.por ? " · la armó " + esc(f.por) : ""}</small>${f.sugerida ? `<br><small class="gris">📨 La pedimos${f.sugerida.fecha ? " para el " + esc(fmtDia(f.sugerida.fecha)) : ""}${f.sugerida.para.length ? " · " + esc(f.sugerida.para.map((k) => (r.ninos.find((n) => n.id === k) || { alias: "?" }).alias).join(" y ")) : ""}: «${esc(f.sugerida.pedido.slice(0, 80))}»</small>` : ""}${f.falta.length ? `<br><small class="aviso">Falta: ${esc(f.falta.join(", "))}</small>` : ""}</span>
      <span><button class="mini on" data-es="aprobar" data-id="${esc(f.id)}"${f.falta.length ? " disabled" : ""}>Aprobar</button><button class="mini" data-es="archivar" data-id="${esc(f.id)}">Archivar</button></span></div>`).join("");
  } else h += `<p class="gris">No hay fichas esperando revisión.</p>`;
  if (r.aprobadas.length) {
    const kids = (sel) => `<option value="todos"${sel === "todos" ? " selected" : ""}>Los dos</option>` + r.ninos.map((n) => `<option value="${esc(n.id)}"${sel === n.id ? " selected" : ""}>${esc(n.alias)}</option>`).join("");
    h += `<h4>Programar una ficha aprobada</h4>` + r.aprobadas.map((f) => `<div class="pc-prop"><span><b>${esc(f.titulo)}</b> <small class="gris">· ${esc(f.areaNombre)}</small></span>
      <span class="pc-form"><input type="date" id="es-d-${esc(f.id)}" value="${esc(f.sugerida && f.sugerida.fecha >= r.hoy ? f.sugerida.fecha : r.hoy)}" min="${esc(r.hoy)}"><select id="es-k-${esc(f.id)}">${kids(f.sugerida && f.sugerida.para.length === 1 ? f.sugerida.para[0] : "todos")}</select>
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
    <div class="pc-form"><select id="es-area">${Object.entries(AREAS).map(([k, v]) => `<option value="${k}"${f.area === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select>
      <select id="es-para"><option value="todos"${f.para === "todos" ? " selected" : ""}>Para los dos</option>${r.ninos.map((n) => `<option value="${esc(n.id)}"${f.para === n.id ? " selected" : ""}>Para ${esc(n.alias)}</option>`).join("")}</select>
      <input type="date" id="es-fecha" value="${esc(f.fecha)}" min="${esc(r.hoy)}" title="Día en que querés que aparezca (opcional)"></div>
    <label class="gris">📎 Una imagen o un documento (hasta ${lim.adjuntosMax}; foto de una página, PDF, texto) <input type="file" id="es-arch" multiple accept="image/*,.pdf,.txt,.md,.doc,.docx,.odt"></label>
    <div class="gris" id="es-adj">${S.adj.map((a, i) => `${esc(a.nombre)} <button class="mini" data-es="sacar" data-i="${i}" aria-label="Sacar">✕</button>`).join(" · ")}</div>
    <button class="mini on" data-es="pedir"${S.mandando ? " disabled" : ""}>Pedir la ficha</button>
    <small class="gris">La corrida diaria la arma y la deja <b>en revisión</b> acá arriba: vos la aprobás y se programa para el día elegido.</small></div></details>`;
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
  card.addEventListener("input", guardarForm); card.addEventListener("change", guardarForm);
  const det = card.querySelector("details[data-recordar='es-pedir']"); if (det) det.addEventListener("toggle", () => { S.abierto = det.open; });
  const arch = card.querySelector("#es-arch");
  if (arch) arch.addEventListener("change", async () => { if (!S.api) return; guardarForm(); const t = arch.files ? [...arch.files] : []; arch.value = ""; S.abierto = true; await sumarArchivos(t); pintar(); });
  card.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-es]"); if (!b || !S.api) return;
    const q = (id) => card.querySelector("#" + id), a = b.dataset.es;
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
