// ─────────────────────────────────────────────────
// costo.js — Plata → Más → Costo de vida: lo que cuesta vivir en Uruguay, en Brasil o repartido. Sello: costo-1
//
// Mauro, 13-dic-2026: «Pásame este artefacto como una pestaña para el análisis en Timón».
// El tablero (gastos reales por mes, proyección con meses promediados y gastos fijos, y el comparativo
// en dólares con el cambio oficial del día) se armó como una página aparte; acá se muestra sin copiarlo.
//
// ── QUÉ VIVE DÓNDE ──────────────────────────────────────────────────────────
// · ESTE ARCHIVO (repo público) NO lleva ningún dato ni ninguna cifra de la familia: sólo abre un marco y
//   hace de puente. El tablero entero —página, gastos por mes, facturas, notas— es `familia/costo-vida.html`
//   en la base, la misma que ya guarda la plata. Las reglas ya dejan a las personas y al agente tocar `familia/`:
//   no hay colección nueva ni reglas que publicar.
// · EL MARCO es un iframe con `sandbox="allow-scripts"` y SIN `allow-same-origin`: la página corre con origen
//   opaco, no ve la sesión, ni Firebase, ni el almacenamiento de Timón. Habla sólo por mensajes, y cada lado
//   comprueba de quién viene (`e.source`).
// · LOS AJUSTES (qué gastos tildó, promedios, gastos fijos que agregó, el cambio) se guardan en
//   `familia/costo-vida.ajustes` con `F.setDoc(..., {merge: true})`; sólo esos, nunca el html.
// · LA FOTO DE LOS DATOS es del agente: la ronda la rehace (`firestore.mjs tiempos fusionar familia costo-vida`)
//   cuando se cargan extractos nuevos. Es un DERIVADO fechado, no una cuenta en vivo: el aviso de arriba lo
//   dice con su fecha. Lo que el tablero calcula con los ajustes (proyección, comparativo) sí es al instante.
// · Cada moneda sigue siendo un sistema aparte; el único lugar que convierte es el comparativo en dólares,
//   con el cambio oficial que la propia página trae fechado.
//
// Uso de la base: una lectura al abrir la pestaña (la página pesa unos 170 KB) y una escritura por cambio de
// ajustes, con un respiro de 0,8 s dentro del marco. Para 10 personas: decenas de lecturas y escrituras al día
// contra 50 000 y 20 000.
// ─────────────────────────────────────────────────

import { db, F } from "./firebase-init.js";
import { esc } from "./nucleo.js";
import { fallo } from "./estado.js";

const DOC = ["familia", "costo-vida"];
let marco = null;          // el iframe vigente (uno solo)
let listo = false;         // la página dijo que ya escucha
let ajustes = null;        // los últimos ajustes conocidos
let ultimoGuardado = "";   // huella de lo ya escrito, para no repetir

/** Una huella estable de los ajustes (el orden de las claves no cuenta). */
export function huellaAjustes(a) {
  const orden = (x) => Array.isArray(x) ? x.map(orden)
    : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, orden(x[k])])) : x;
  return JSON.stringify(orden(a || {}));
}

/** Los mensajes que valen: sólo los de NUESTRO marco, con la forma que esperamos. */
export function mensajeValido(e, ventana) {
  const d = e && e.data;
  if (!ventana || !e || e.source !== ventana) return null;
  if (!d || typeof d !== "object" || typeof d.costo !== "string") return null;
  if (d.costo === "alto") return Number.isFinite(d.px) && d.px > 0 && d.px < 200000 ? { tipo: "alto", px: Math.ceil(d.px) } : null;
  if (d.costo === "listo") return { tipo: "listo" };
  if (d.costo === "ajustes") return d.ajustes && typeof d.ajustes === "object" && !Array.isArray(d.ajustes) ? { tipo: "ajustes", ajustes: d.ajustes } : null;
  return null;
}

function enviarAjustes() {
  if (!marco || !listo || !ajustes) return;
  try { marco.contentWindow.postMessage({ costo: "ajustes", ajustes }, "*"); } catch (e) { /* el marco ya no está */ }
}

let escuchando = false;
function escuchar() {
  if (escuchando) return;
  escuchando = true;
  window.addEventListener("message", (e) => {
    if (!marco) return;
    const m = mensajeValido(e, marco.contentWindow);
    if (!m) return;
    if (m.tipo === "alto") { marco.style.height = m.px + "px"; return; }
    if (m.tipo === "listo") { listo = true; enviarAjustes(); return; }
    // m.tipo === "ajustes": lo que la persona cambió dentro del tablero
    const h = huellaAjustes(m.ajustes);
    if (h === ultimoGuardado) return;
    ajustes = m.ajustes;
    ultimoGuardado = h;
    F.setDoc(F.doc(db, ...DOC), { ajustes: m.ajustes, ajustesEn: F.serverTimestamp() }, { merge: true })
      .catch((err) => { ultimoGuardado = ""; fallo(err); });
  });
}

/** Pinta la pestaña dentro de `v` (debajo de lo que ya haya). Si ya hay un marco puesto, no se lo toca. */
export function pintarCosto(v) {
  escuchar();
  if (v.querySelector(".costo-marco")) return;
  const caja = document.createElement("div");
  caja.className = "costo-caja";
  caja.innerHTML = `<p class="gris costo-estado">Trayendo el tablero…</p>`;
  v.appendChild(caja);
  marco = null; listo = false;
  F.getDoc(F.doc(db, ...DOC)).then((snap) => {
    if (!caja.isConnected) return;               // se fue a otra solapa mientras bajaba
    const d = snap.exists() ? snap.data() : null;
    if (!d || typeof d.html !== "string" || d.html.length < 1000) {
      caja.innerHTML = `<p class="gris">Todavía no hay un tablero cargado acá. Lo arma Claude con los extractos y lo deja en la base: pedíselo en el chat.</p>`;
      return;
    }
    ajustes = d.ajustes && typeof d.ajustes === "object" ? d.ajustes : {};
    ultimoGuardado = huellaAjustes(ajustes);
    const fecha = d.fotoDe ? `Foto de los datos: <b>${esc(String(d.fotoDe).slice(0, 40))}</b>. ` : "";
    caja.innerHTML = `<p class="gris costo-nota">${fecha}Los gastos reales son una foto fechada que rehace Claude cuando se cargan extractos; lo que cambies acá (qué gastos cuentan, promedios, gastos fijos, el cambio) queda guardado para los dos.</p>`;
    const f = document.createElement("iframe");
    f.className = "costo-marco";
    f.title = "Costo de vida de la familia";
    f.setAttribute("sandbox", "allow-scripts");
    f.setAttribute("referrerpolicy", "no-referrer");
    f.srcdoc = d.html;
    marco = f;
    caja.appendChild(f);
  }).catch((e) => {
    if (caja.isConnected) caja.innerHTML = `<p class="gris">No se pudo traer el tablero.</p>`;
    fallo(e);
  });
}
