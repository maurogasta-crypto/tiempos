// ─────────────────────────────────────────────────────────────────────────────
// puntos.js — Casa de Puntos dentro de Timón (la solapa Chicos). Sello: puntos-5 (26-dic-2026: no arranca en una casa aparte) · puntos-4 (24-dic-2026: crear la cuenta desde Timón) · puntos-3 (23-dic-2026: resumenPuntos se exporta) · puntos-2 (12-dic-2026: propuestasPuntos y decidirPuntos, para Hoy y la Agenda; sesionPuntos y entrarPuntos, para Conexiones) · puntos-1
//
// puntos-1 (1-dic-2026, Mauro: «conectá Timón con Casa de Puntos»). Lo que hacen los chicos HOY en su app de puntos, en vivo:
// los puntos de cada uno, qué marcaron, la tele, si hoy se juega y qué premio alcanzan; las actividades que PROPUSIERON, para
// aprobarlas o no; y un formulario para mandarles una actividad (con puntos si se quiere). Además la agenda de los chicos de
// Timón (`eventos`) pasa sola a Casa de Puntos (`agenda/timon`), armada con `agendaParaPuntos` de nucleo.js.
//
// Todo va por el CONTRATO de Casa de Puntos (`casaDePuntos()` de firebase-init.js → su `conector-1.js`): esta pantalla no
// conoce la forma de su base. Con la cuenta de la casa (Mauro, 1-dic). No se redibuja mientras se escribe adentro de la tarjeta.
// ─────────────────────────────────────────────────────────────────────────────

import { casaDePuntos, CASA_PUNTOS } from "./firebase-init.js";
import { esc, agendaParaPuntos } from "./nucleo.js";
import { E, repintar, aviso } from "./estado.js";

const P = { estado: "nada", api: null, sesion: null, r: null, error: "", dejarEstado: null, dejarDatos: null, ultimaAgenda: "", publicando: false };
const fmt = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace(".", ",");
const sgn = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + fmt(Math.abs(n));
const fmtDia = (iso) => { const d = new Date(iso + "T12:00"); return d.toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" }); };
const escribiendo = () => { const a = document.activeElement; return !!(a && a.closest && a.closest(".puntos-card") && /INPUT|SELECT|TEXTAREA/.test(a.tagName)); };
let pendiente = false;
function pintar() { if (escribiendo()) { pendiente = true; return; } pendiente = false; repintar(); }

function arrancar() {
  if (P.estado !== "nada" || E.casa) return;   // app-65: es de la familia
  P.estado = "cargando";
  casaDePuntos().then((api) => {
    P.api = api;
    P.dejarEstado = api.estado((u, x) => {
      P.sesion = u; P.espera = (x && x.mail) || ""; P.error = "";   // la cuenta está creada y falta que le den permiso: cuando se lo dan, el contrato avisa solo
      if (P.dejarDatos) { P.dejarDatos(); P.dejarDatos = null; }
      if (!u) { P.estado = "sin-sesion"; P.r = null; pintar(); return; }
      P.estado = "conectando";
      P.dejarDatos = api.escuchar((r) => { P.r = r; P.estado = "listo"; P.error = ""; sincronizarAgenda(); pintar(); }, () => E.hoy,
        (e) => { P.error = "Casa de Puntos dijo que no (" + ((e && e.code) || "error") + "). ¿Es la cuenta de la casa?"; pintar(); });
      pintar();
    });
  }).catch((e) => { P.estado = "error"; P.error = e.message; pintar(); });
}

/* La agenda de los chicos de Timón → Casa de Puntos. Sólo si cambió, y de a una escritura por vez. */
function sincronizarAgenda() {
  if (!P.api || !P.r || P.publicando) return;
  const lista = agendaParaPuntos({ eventos: E.eventos, ninos: E.familia.ninos || [], chicosPuntos: P.r.chicos, hoy: E.hoy });
  const nueva = JSON.stringify(lista), actual = JSON.stringify(P.r.agenda || []);
  if (nueva === actual || nueva === P.ultimaAgenda) return;
  P.publicando = true; P.ultimaAgenda = nueva;
  P.api.publicarAgenda(lista).catch((e) => { P.ultimaAgenda = ""; P.error = "No se pudo pasar la agenda a Casa de Puntos (" + ((e && e.code) || "error") + ")."; pintar(); })
    .finally(() => { P.publicando = false; });
}

/* conexiones-1: ¿hay sesión de Casa de Puntos?, y entrar con el mail y la contraseña dados (sin guardarla). */
export const sesionPuntos = () => { arrancar(); return !!P.sesion; };
export async function entrarPuntos(mail, clave) { arrancar(); const api = P.api || await casaDePuntos(); await api.entrar(mail, clave); }
/* conexiones-2 (24-dic-2026): crear la cuenta ahí mismo y elegir otra contraseña; `esperaPuntos` = el mail que aguarda permiso, o "". */
export async function registrarPuntos(mail, clave, nombre) { arrancar(); if (!P.api) await casaDePuntos().then((a) => { P.api = a; }); return P.api.registrar(mail, clave, nombre); }
export async function olvidePuntos(mail) { arrancar(); if (!P.api) await casaDePuntos().then((a) => { P.api = a; }); return P.api.olvide(mail); }
export const esperaPuntos = () => { arrancar(); return P.espera || ""; };

/* hoy-9 / agenda-26: lo que los chicos proponen, para decidirlo desde «Hoy» y la Agenda (la misma api que la tarjeta de Chicos). */
export const propuestasPuntos = () => { arrancar(); return (P.estado === "listo" && P.r && P.r.propuestas) || []; };
/** puntos-3 (el Timón simple): lo de hoy de cada chico, el juego y la tele, tal como lo da el contrato; null si no hay sesión. */
export const resumenPuntos = () => { arrancar(); return P.estado === "listo" ? P.r : null; };
export function decidirPuntos(id, aprobar, pts = 0) {
  if (!P.api) return Promise.reject(new Error("Casa de Puntos no está conectada."));
  return aprobar ? P.api.aprobar(id, pts ? { pts } : {}) : P.api.rechazar(id);
}

export function htmlPuntos() {
  arrancar();
  if (P.r) sincronizarAgenda();   // la agenda de Timón pudo cambiar desde la última vez
  let h = `<div class="tarjeta puntos-card"><h3>⭐ Casa de Puntos <small class="gris">lo de los chicos, en vivo</small></h3>`;
  if (P.error) h += `<p class="aviso">${esc(P.error)}</p>`;
  if (P.estado === "cargando" || P.estado === "conectando") h += `<p class="gris">Conectando con Casa de Puntos…</p>`;
  else if (P.estado === "sin-sesion") {
    if (P.espera) h += `<p class="gris">La cuenta <b>${esc(P.espera)}</b> ya está creada. Falta que Mauro le dé permiso en Casa de Puntos (✏ Editar → Piden entrar); cuando lo haga, esto se conecta solo.</p>`;
    else h += `<p class="gris">Entrá una vez con tu cuenta de Casa de Puntos (o la de la casa). Queda guardada en este dispositivo.</p>
      <div class="pc-form"><input type="email" id="pc-mail" placeholder="Mail" autocomplete="username">
      <input type="password" id="pc-clave" placeholder="Contraseña" autocomplete="current-password">
      <button class="mini on" data-pc="entrar">Entrar a Casa de Puntos</button><button class="mini" data-pc="cuenta">No tengo cuenta, o no me la acepta</button></div>`;
  } else if (P.estado === "listo" && P.r) h += cuerpo(P.r);
  h += `</div>`;
  return h;
}

function cuerpo(r) {
  const nom = (id) => (id === "todos" ? "los dos" : (r.nombres[id] || id));
  const mejor = r.alcanzados[r.alcanzados.length - 1];
  let h = `<p>${r.juego ? `🎮 <b>Hoy se juega</b>${mejor ? ` · ya pueden canjear <b>${esc(mejor.texto)}</b> (en su app, con el código)` : ""}` : `📦 <b>Hoy no se juega</b>: los puntos quedan para mañana`}</p>`;
  const t = r.tele;
  h += `<p>${t.plan.tele ? `📺 Hoy hay tele · elige <b>${esc(nom(t.plan.elige))}</b>` : `🚫 Hoy no hay tele (día ${t.plan.n} de ${t.plan.de})`}${t.registro ? ` · anotado: ${t.registro.visto ? "eligió " + esc(nom(t.registro.eligio)) : "no se vio"}` : ""}</p>`;
  h += r.chicos.map((c) => `<div class="pc-chico"><div><b>${esc(c.nombre)}</b> <span class="pc-saldo${c.saldo < 0 ? " neg" : ""}">${fmt(c.saldo)} ★</span></div>
    <div class="gris">${c.hoy.length ? c.hoy.map((x) => `${esc(x.icono)} ${esc(x.nombre)}${x.veces > 1 ? " ×" + x.veces : ""} <b>${sgn(x.pts)}</b>`).join(" · ") : "Todavía nada hoy"}</div></div>`).join("");
  if (r.propuestas.length) {
    h += `<h4>Propuestas de los chicos</h4>` + r.propuestas.map((a) => `<div class="pc-prop"><span><b>${esc(a.titulo)}</b> <small class="gris">· ${esc(fmtDia(a.dia))}${a.hora ? " " + esc(a.hora) : ""} · ${esc(nom(a.para || "todos"))}</small></span>
      <span class="botones"><input type="text" inputmode="decimal" class="pc-pts" id="pc-pts-${esc(a.id)}" placeholder="pts" aria-label="Puntos si la hacen">
      <button class="mini on" data-pc="aprobar" data-id="${esc(a.id)}">Aprobar</button><button class="mini" data-pc="rechazar" data-id="${esc(a.id)}">No</button></span></div>`).join("");
  }
  const opciones = `<option value="todos">Los dos</option>` + r.chicos.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("");
  h += `<details class="pc-nueva"><summary>＋ Mandarles una actividad (con puntos si querés)</summary><div class="pc-form">
    <input type="text" id="pc-t" maxlength="80" placeholder="Qué (ej: ordenar la biblioteca)">
    <input type="date" id="pc-d" value="${esc(E.hoy)}" min="${esc(E.hoy)}"><input type="time" id="pc-h">
    <select id="pc-p">${opciones}</select><input type="text" inputmode="decimal" id="pc-n" placeholder="Puntos (0 = sin puntos)">
    <button class="mini on" data-pc="crear">Mandar a Casa de Puntos</button></div></details>`;
  if (r.proximas.length) h += `<p class="gris">Próximas que ya ven: ${r.proximas.slice(0, 5).map((a) => esc(fmtDia(a.dia)) + " " + esc(a.titulo) + (a.pts ? " (⭐" + sgn(a.pts) + ")" : "")).join(" · ")}</p>`;
  h += `<p class="gris">📅 La agenda de los chicos de Timón pasa sola a su app: ${r.agenda.length} actividad${r.agenda.length === 1 ? "" : "es"} en los próximos 14 días.
    <a href="${esc(CASA_PUNTOS)}" target="_blank" rel="noopener">Abrir Casa de Puntos</a> · <button class="mini" data-pc="salir">Salir de Casa de Puntos</button></p>`;
  return h;
}

const num = (v) => { const n = parseFloat(String(v || "").replace(",", ".")); return isNaN(n) ? 0 : Math.max(-5, Math.min(10, Math.round(n * 10) / 10)); };

export function engancharPuntos(v) {
  const card = v.querySelector(".puntos-card"); if (!card) return;
  card.addEventListener("focusout", () => setTimeout(() => { if (pendiente && !escribiendo()) pintar(); }, 50));
  card.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-pc]"); if (!b || !P.api) return;
    const q = (id) => card.querySelector("#" + id);
    const accion = b.dataset.pc;
    if (accion === "cuenta") { if (ganchos.irAConexiones) ganchos.irAConexiones(); return; }
    if (accion === "entrar") {
      const mail = (q("pc-mail").value || "").trim(), clave = q("pc-clave").value || "";
      if (!mail || !clave) return aviso("Completá el mail y la contraseña.", true);
      b.disabled = true;
      P.api.entrar(mail, clave).then(() => aviso("Listo: Timón ya ve Casa de Puntos.")).catch((e) => { b.disabled = false; aviso("No se pudo entrar a Casa de Puntos (" + ((e && e.code) || "error") + ").", true); });
    } else if (accion === "salir") {
      P.api.salir();
    } else if (accion === "aprobar") {
      const pts = num((q("pc-pts-" + b.dataset.id) || {}).value);
      P.api.aprobar(b.dataset.id, pts ? { pts } : {}).then(() => aviso("Aprobada: ya la ven en su app.")).catch((e) => aviso("No se pudo aprobar (" + ((e && e.code) || "error") + ").", true));
    } else if (accion === "rechazar") {
      P.api.rechazar(b.dataset.id).then(() => aviso("Listo: queda como «no».")).catch((e) => aviso("No se pudo (" + ((e && e.code) || "error") + ").", true));
    } else if (accion === "crear") {
      const titulo = (q("pc-t").value || "").trim(), dia = q("pc-d").value;
      if (!titulo || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return aviso("Poné qué es y el día.", true);
      b.disabled = true;
      P.api.crearActividad({ titulo, dia, hora: q("pc-h").value || "", para: q("pc-p").value, pts: num(q("pc-n").value) })
        .then(() => { aviso("Mandada: los chicos ya la ven" + (num(q("pc-n").value) ? " y suma ese día" : "") + "."); q("pc-t").value = ""; q("pc-n").value = ""; b.disabled = false; })
        .catch((e) => { b.disabled = false; aviso("No se pudo mandar (" + ((e && e.code) || "error") + ").", true); });
    }
  });
}
