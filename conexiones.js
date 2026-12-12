// ─────────────────────────────────────────────────────────────────────────────
// conexiones.js — Más → Conexiones: un solo ingreso a todo. Sello: conexiones-1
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
// La contraseña vive en una variable un instante y no se escribe en ningún lado.
// ─────────────────────────────────────────────────────────────────────────────

import { CV } from "./firebase-init.js";
import { esc } from "./nucleo.js";
import { E, $, aviso, repintar } from "./estado.js";
import { sesionEscuela, entrarEscuela } from "./escuela.js";
import { sesionPuntos, entrarPuntos } from "./puntos.js";

const PARTES = [
  { id: "cv", nombre: "Casa Verde", nota: "reservas y cabañas",
    hay: () => !!(CV && CV.mod.auth.currentUser), entrar: (m, c) => CV.mod.signInWithEmailAndPassword(CV.mod.auth, m, c).then(() => {}), posible: () => !!CV },
  { id: "escuela", nombre: "Escuela", nota: "fichas y seguimiento", hay: () => sesionEscuela(), entrar: entrarEscuela, posible: () => true },
  { id: "puntos", nombre: "Casa de Puntos", nota: "lo de los chicos", hay: () => sesionPuntos(), entrar: entrarPuntos, posible: () => true },
];
const hayPartes = () => PARTES.filter((p) => p.posible());
export const faltan = () => hayPartes().filter((p) => !p.hay());

const porQue = (e) => { const c = (e && (e.code || e.message)) || "";
  return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? "no aceptó esa contraseña"
    : /network/.test(c) ? "sin señal" : /too-many/.test(c) ? "demasiados intentos, esperá un rato" : "no se pudo (" + String(c).slice(0, 40) + ")"; };

/** Prueba el mismo mail y contraseña en lo que falte. Devuelve { parte: "ok" | motivo }. La contraseña no se guarda. */
export async function conectarResto(mail, clave) {
  const out = {};
  await Promise.all(faltan().map(async (p) => {
    try { await p.entrar(mail, clave); out[p.id] = "ok"; } catch (e) { out[p.id] = porQue(e); }
  }));
  return out;
}

export function pintarConexiones() {
  const v = $("v-conexiones");
  const filas = [{ nombre: "Timón", nota: "tus tareas, agenda y plata", ok: true }, ...hayPartes().map((p) => ({ nombre: p.nombre, nota: p.nota, ok: p.hay(), id: p.id }))];
  const falta = filas.filter((f) => !f.ok);
  v.innerHTML = `<h2>Conexiones</h2>
    <p class="gris">Timón se conecta a cada parte del sitio con tu mail. Entrás una vez y la sesión queda; acá ves qué está conectado.</p>
    <div class="tarjeta">${filas.map((f) => `<div class="fila"><span class="txt"><b>${esc(f.nombre)}</b> <small class="gris">${esc(f.nota)}</small></span>
      <span class="${f.ok ? "ok" : "mal"}">${f.ok ? "Conectado" : "Falta entrar"}</span></div>`).join("")}</div>
    ${falta.length ? `<form id="form-conexiones" class="tarjeta ficha"><h3>Conectar lo que falta</h3>
      <label>Mail <input id="cx-mail" type="email" autocomplete="username" required value="${esc((E.yo && E.yo.email) || "")}"></label>
      <label>Contraseña <input id="cx-clave" type="password" autocomplete="current-password" required></label>
      <button class="boton">Conectar ${esc(falta.map((f) => f.nombre).join(", "))}</button>
      <p class="gris chica">Prueba el mismo mail y contraseña en cada parte que falte. <b>La contraseña no se guarda</b>: se usa una vez y queda la sesión de cada parte.</p>
      <p id="cx-res" class="chica"></p></form>` : `<p class="gris">Todo conectado.</p>`}`;
  const f = $("form-conexiones");
  if (f) f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = f.querySelector("button"); b.disabled = true;
    const r = await conectarResto($("cx-mail").value.trim(), $("cx-clave").value);
    $("cx-clave").value = "";
    const nombre = Object.fromEntries(PARTES.map((p) => [p.id, p.nombre]));
    const malas = Object.entries(r).filter(([, x]) => x !== "ok");
    aviso(malas.length ? "" : "Listo: todo conectado.");
    repintar();
    if (malas.length) { const el = $("cx-res"); if (el) el.innerHTML = malas.map(([k, x]) => `${esc(nombre[k])}: ${esc(x)}`).join("<br>") + `<br><span class="gris">Esa parte se entra desde su propia pantalla.</span>`; }
  };
}
