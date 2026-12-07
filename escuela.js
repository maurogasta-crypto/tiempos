// ─────────────────────────────────────────────────────────────────────────────
// escuela.js — la escuela en casa dentro de Timón (la solapa Chicos). Sello: escuela-1
//
// escuela-1 (7-dic-2026, Mauro: «las próximas propuestas y aprobaciones de fichas tienen que ser desde Timón: todo lo que tenga
// que ver con la coordinación de las actividades de la familia de los niños, agendas, etcétera, tiene que tener su correspondencia
// en Timón»). Las fichas que propone el agente quedan «en revisión»: acá se aprueban (o se archivan) y se programan para un día y
// un chico, que es lo que los chicos ven en Casa de Puntos («📘 La ficha de hoy»).
//
// Todo va por el CONTRATO de la escuela (`escuelaApi()` de firebase-init.js → su `conector-1.js`, repo `roli`): esta pantalla no
// conoce la forma de esa base. Entra cada persona con SU cuenta de la escuela (admin o adulto), no una común: lo que se hace queda
// con su nombre. No se redibuja mientras se escribe adentro de la tarjeta.
// ─────────────────────────────────────────────────────────────────────────────

import { escuelaApi, ESCUELA_PADRES } from "./firebase-init.js";
import { esc } from "./nucleo.js";
import { E, repintar, aviso } from "./estado.js";

const S = { estado: "nada", api: null, sesion: null, r: null, error: "", dejarEstado: null, dejarDatos: null };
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
    h += `<h4>Para revisar <span class="pend">${r.enRevision.length}</span></h4>` + r.enRevision.map((f) => `<div class="pc-prop"><span><b>${esc(f.titulo)}</b> <small class="gris">· ${esc(f.areaNombre)} · ${f.ejercicios7}+${f.ejercicios10} ejercicios${f.roli ? " · con Roli" : ""}${f.por ? " · la armó " + esc(f.por) : ""}</small>${f.falta.length ? `<br><small class="aviso">Falta: ${esc(f.falta.join(", "))}</small>` : ""}</span>
      <span><button class="mini on" data-es="aprobar" data-id="${esc(f.id)}"${f.falta.length ? " disabled" : ""}>Aprobar</button><button class="mini" data-es="archivar" data-id="${esc(f.id)}">Archivar</button></span></div>`).join("");
  } else h += `<p class="gris">No hay fichas esperando revisión.</p>`;
  if (r.aprobadas.length) {
    const kids = `<option value="todos">Los dos</option>` + r.ninos.map((n) => `<option value="${esc(n.id)}">${esc(n.alias)}</option>`).join("");
    h += `<h4>Programar una ficha aprobada</h4>` + r.aprobadas.map((f) => `<div class="pc-prop"><span><b>${esc(f.titulo)}</b> <small class="gris">· ${esc(f.areaNombre)}</small></span>
      <span class="pc-form"><input type="date" id="es-d-${esc(f.id)}" value="${esc(r.hoy)}" min="${esc(r.hoy)}"><select id="es-k-${esc(f.id)}">${kids}</select>
      <button class="mini on" data-es="programar" data-id="${esc(f.id)}">Programar</button></span></div>`).join("");
  }
  if (r.programadas.length) h += `<h4>Ya programadas</h4><p class="gris">${r.programadas.slice(0, 12).map((a) => `${esc(fmtDia(a.fecha))} · ${esc(a.alias)} → ${esc(a.titulo)} <button class="mini" data-es="quitar" data-fecha="${esc(a.fecha)}" data-kid="${esc(a.kidId)}" aria-label="Quitar">✕</button>`).join("<br>")}</p>`;
  h += `<p class="gris"><a href="${esc(ESCUELA_PADRES)}" target="_blank" rel="noopener">Abrir la escuela completa</a> (programa, objetivos, importar, evolución) · <button class="mini" data-es="salir">Salir de la escuela</button></p>`;
  return h;
}

const falla = (e) => aviso("No se pudo (" + (((e && e.code) || (e && e.message)) || "error") + ").", true);

export function engancharEscuela(v) {
  const card = v.querySelector(".escuela-card"); if (!card) return;
  card.addEventListener("focusout", () => setTimeout(() => { if (pendiente && !escribiendo()) pintar(); }, 50));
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
