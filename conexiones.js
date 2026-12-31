// ─────────────────────────────────────────────────────────────────────────────
// conexiones.js — Más → Conexiones: un solo ingreso a todo. Sello: conexiones-6 (31-dic-2026: lo que ya conectó se toca y se abre) · conexiones-5 (26-dic-2026: una casa aparte sólo conecta Casa Verde) · conexiones-4 (los desarrollos del panel)
//
// Mauro, 12-dic-2026 (tiempos:V24): Florencia usa el mismo mail y la misma
// contraseña en todas las aplicaciones del sitio y no debería entrar a cada
// una por separado: «la interfaz tiene que ser clara y brindar transparencia y
// simplicidad en el acceso a cada una de las partes». Elegido: entrar UNA vez,
// SIN guardar la contraseña (la regla de la app de Android dice que no se
// guarda): al entrar a Timón, y desde acá, se prueba el mismo mail y
// contraseña en lo que falte —Casa Verde, la escuela y Casa de Puntos— y
// queda la sesión de cada parte, que se renueva sola, como hasta hoy.
//
// Cada parte sigue siendo su propia base con su propia cuenta: esto no las
// une, sólo ahorra el tipeo. Una que no acepte la contraseña (la cuenta de la
// casa de Casa de Puntos suele ser otra) lo dice y se entra desde su tarjeta.
//
// conexiones-2 (24-dic-2026, Mauro: «no está quedando registrada en Casa de Puntos, en Escuela… que dé de
// alta al usuario con su clave, agregar un pequeño botón»): lo que falta se resuelve ACÁ. Cada parte que no conecta
// ofrece «Crear mi cuenta» (queda el pedido y un administrador le da permiso; alta.js de `datos`) y «Elegir otra
// contraseña» (le manda el mail de ESA parte). Antes sólo decía «no aceptó esa contraseña» y ahí terminaba.
// La contraseña vive en una variable un instante y no se escribe en ningún lado.
// ─────────────────────────────────────────────────────────────────────────────

import { CV } from "./firebase-init.js";
import { esc } from "./nucleo.js";
import { E, $, aviso, repintar, explicar } from "./estado.js";
import { sesionEscuela, entrarEscuela, registrarEscuela, olvideEscuela, esperaEscuela } from "./escuela.js";
import { sesionDesarrollos, entrarDesarrollos, registrarDesarrollos, olvideDesarrollos, esperaDesarrollos } from "./desarrollos.js";
import { sesionPuntos, entrarPuntos, registrarPuntos, olvidePuntos, esperaPuntos } from "./puntos.js";

/* Casa Verde: el mismo alta.js, con su SDK. Sin permiso todavía no hay nada que mostrar, así que se suelta la sesión y se avisa. */
async function registrarCV(mail, clave, nombre) {
  const M = CV.mod, A = await import("https://maurogasta-crypto.github.io/datos/alta.js");
  const r = await A.registrar(M, { mail, clave, nombre });
  if (r.estado !== "entra" && M.auth.currentUser) await M.signOut(M.auth).catch(() => {});
  return { estado: r.estado, texto: A.decir(r) };
}
const PARTES = [
  { id: "cv", abre: "casaverde", nombre: "Casa Verde", nota: "reservas y cabañas", hay: () => !!(CV && CV.mod.auth.currentUser), posible: () => !!CV, espera: () => "",
    entrar: (m, c) => CV.mod.signInWithEmailAndPassword(CV.mod.auth, m, c).then(() => {}), registrar: registrarCV, olvide: (m) => CV.mod.sendPasswordResetEmail(CV.mod.auth, m) },
  { id: "escuela", abre: "escuela", nombre: "Escuela", nota: "fichas y seguimiento", hay: () => sesionEscuela(), posible: () => true, espera: esperaEscuela, entrar: entrarEscuela, registrar: registrarEscuela, olvide: olvideEscuela },
  { id: "puntos", abre: "puntos", nombre: "Casa de Puntos", nota: "lo de los chicos", hay: () => sesionPuntos(), posible: () => true, espera: esperaPuntos, entrar: entrarPuntos, registrar: registrarPuntos, olvide: olvidePuntos },
  { id: "panel", abre: "desarrollos", nombre: "Desarrollos", nota: "lo último de cada chat con Claude", hay: () => sesionDesarrollos(), posible: () => true, espera: esperaDesarrollos, entrar: entrarDesarrollos, registrar: registrarDesarrollos, olvide: olvideDesarrollos },
];
const dicho = {};   // lo último que contestó cada parte, al lado de su nombre
const hayPartes = () => PARTES.filter((p) => p.posible() && (!E.casa || p.id === "cv"));   // quien tiene su propia casa sólo conecta Casa Verde
export const faltan = () => hayPartes().filter((p) => !p.hay());

const porQue = (e) => { const c = (e && (e.code || e.message)) || "";
  return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? "no aceptó esa contraseña"
    : /network/.test(c) ? "sin señal" : /too-many/.test(c) ? "demasiados intentos, esperá un rato" : "no se pudo (" + String(c).slice(0, 40) + ")"; };

/** Prueba el mismo mail y contraseña en lo que falte. Devuelve { parte: "ok" | motivo }. La contraseña no se guarda. */
export async function conectarResto(mail, clave) {
  const out = {};
  await Promise.all(faltan().filter((p) => !p.espera()).map(async (p) => {
    try { await p.entrar(mail, clave); out[p.id] = "ok"; } catch (e) { out[p.id] = porQue(e); }
  }));
  return out;
}

/* conexiones-3 (Mauro, 24-dic): el registro único vive en la app de Android (CuentasActivity.kt, desde pizarra-95); la dirección la atiende ella. */
const appDesde = (n) => Number((navigator.userAgent.match(/PizarraApp\/pizarra-(\d+)/) || [])[1]) >= n;

export function pintarConexiones() {
  const v = $("v-conexiones");
  const antes = { m: ($("cx-mail") || {}).value, c: ($("cx-clave") || {}).value };   // la pantalla se redibuja sola cuando una parte conecta: no se pierde lo tipeado
  const partes = hayPartes(), falta = partes.filter((p) => !p.hay()), probar = falta.filter((p) => !p.espera());
  const fila = (nombre, nota, clase, estado, abajo = "") => `<div class="fila cx"><span class="txt"><b>${esc(nombre)}</b> <small class="gris">${esc(nota)}</small></span>
      <span class="${clase}">${estado}</span>${abajo}</div>`;
  /* conexiones-6 (Mauro, 30-dic: «Ahí no hace nada»): conectado no es un final; el renglón lleva a esa parte. `data-sir` lo atiende simple.js. */
  const abrir = (nombre, nota, p) => document.body.classList.contains("nuevo") ? `<button class="fila cx cx-abre" data-sir="${p}"><span class="txt"><b>${esc(nombre)}</b> <small class="gris">${esc(nota)}</small></span><span class="ok">Abrir</span></button>` : fila(nombre, nota, "ok", "Conectado");
  v.innerHTML = `<h2>Conexiones</h2>
    <p class="gris">Entrás una vez en cada parte y la sesión queda en este teléfono.</p>
    ${appDesde(95) ? `<p><a class="boton" href="./?app=cuentas">Entrar en todas las apps, una sola vez</a></p>` : ""}
    ${falta.length ? `<form id="form-conexiones" class="tarjeta ficha">
      <label>Mail <input id="cx-mail" type="email" autocomplete="username" required value="${esc((E.yo && E.yo.email) || "")}"></label>
      <label>Contraseña <input id="cx-clave" type="password" autocomplete="current-password" required></label>
      ${probar.length ? `<button class="boton">Conectar ${esc(probar.map((f) => f.nombre).join(", "))}</button>` : ""}
      <p class="gris chica">La contraseña no se guarda.</p></form>` : ""}
    <div class="tarjeta">${abrir("Timón", "tus tareas, agenda y plata", "hoy")}${partes.map((p) => p.hay() ? abrir(p.nombre, p.nota, p.abre)
      : p.espera() ? fila(p.nombre, p.nota, "gris", "Espera permiso", `<p class="gris chica cx-dice">Tu cuenta ya está creada. Cuando un administrador le dé permiso, se conecta sola.</p>`)
      : fila(p.nombre, p.nota, "mal", "Falta entrar", `<p class="chica cx-dice" role="status">${esc(dicho[p.id] || "")}</p>
        <span class="cx-botones"><button class="mini" data-cx="crear" data-p="${p.id}">Crear mi cuenta</button><button class="mini" data-cx="olvide" data-p="${p.id}">Elegir otra contraseña</button></span>`)).join("")}</div>
    ${falta.length ? "" : `<p class="gris">Todo conectado. Tocá una parte para abrirla.</p>`}`;
  if ($("cx-mail") && antes.m) $("cx-mail").value = antes.m;
  if ($("cx-clave") && antes.c) $("cx-clave").value = antes.c;
  const f = $("form-conexiones");
  if (f) f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = f.querySelector(".boton"); if (!b) return; b.disabled = true;
    const r = await conectarResto($("cx-mail").value.trim(), $("cx-clave").value);
    for (const [k, x] of Object.entries(r)) dicho[k] = x === "ok" ? "" : x[0].toUpperCase() + x.slice(1) + ". Si no tenés cuenta acá, creala; si ya tenés, elegí otra contraseña.";
    if (Object.values(r).every((x) => x === "ok")) { $("cx-clave").value = ""; aviso("Listo: todo conectado."); } else aviso("");
    repintar();
  };
  v.onclick = async (ev) => {
    const b = ev.target.closest("[data-cx]"); if (!b) return;
    const p = PARTES.find((x) => x.id === b.dataset.p), mail = $("cx-mail").value.trim(), clave = $("cx-clave").value;
    if (!mail || (b.dataset.cx === "crear" && clave.length < 6)) { dicho[p.id] = mail ? "Escribí arriba la contraseña que querés usar (6 letras o más) y tocá de nuevo." : "Escribí tu mail arriba y tocá de nuevo."; return repintar(); }
    b.disabled = true;
    try {
      if (b.dataset.cx === "olvide") { await p.olvide(mail); dicho[p.id] = "Si ese mail tiene cuenta acá, te llega un correo para elegir la contraseña (mirá también en no deseado). Después volvé y tocá «Conectar»."; }
      else { const r = await p.registrar(mail, clave, (E.miembro && E.miembro.nombre) || ""); dicho[p.id] = r.estado === "otra-clave" ? "Ese mail ya tiene cuenta acá, con otra contraseña. Tocá «Elegir otra contraseña»." : r.texto; }
    } catch (e) { dicho[p.id] = explicar(e); }
    repintar();
  };
}
