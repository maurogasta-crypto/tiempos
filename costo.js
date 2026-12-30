// ─────────────────────────────────────────────────
// costo.js — Plata → Más → Costo de vida: lo que cuesta vivir en Uruguay, en Brasil o repartido. Sello: costo-3
//
// Mauro, 13-dic-2026: «Pásame este artefacto como una pestaña para el análisis en Timón»; y después: «el tablero
// debería traer los datos que están en la base de datos… todo quedaría guardado y no sería público, nadie tendría
// acceso si no estuviera logueado» y «las modificaciones y ediciones tienen que tener un correspondiente en la base
// de datos que yo vaya actualizando y que quede con persistencia».
//
// ── QUÉ VIVE DÓNDE ──────────────────────────────────────────────────────────
// · EL REPO (público) lleva sólo CÓDIGO: este archivo, `costo-datos.js` (la cuenta) y `costo-vida.html` (la página del
//   tablero, sin una cifra ni un proveedor). La página no trae ningún dato: espera que Timón se los mande, y Timón
//   sólo los tiene después de iniciar sesión. Sin sesión, nadie ve nada.
// · LO GASTADO sale en vivo de `extractos` y `movimientos` (lo mismo que ya escucha Plata): cada vez que se abre la
//   solapa se recalcula, y si después entran extractos nuevos aparece «Actualizar». No hay foto.
// · TODO LO QUE SE EDITA tiene su campo en `familia/costo-vida` (ver CAMPOS de costo-datos.js): el año analizado, el
//   cambio del día, las reglas de clasificación, los presupuestos de referencia, los meses bien cargados, las
//   facturas, las notas y los textos; y los ajustes de la proyección (qué gastos cuentan, promedios, fijos que se
//   agregan), que se guardan solos al tocarlos. Se editan acá abajo, en «Datos del tablero», y se guardan con
//   `updateDoc` por `F` (reemplaza el campo entero: lo que se borra, se borra). Persisten y valen para los dos.
// · EL MARCO es un iframe con `sandbox="allow-scripts"` y SIN `allow-same-origin`: la página corre con origen opaco, no
//   ve la sesión, ni Firebase, ni el almacenamiento de Timón. Habla sólo por mensajes y cada lado comprueba `e.source`.
// · Cada moneda sigue siendo un sistema aparte; el único lugar que convierte es el comparativo en dólares, con el
//   cambio oficial que Mauro carga (campo `cambio`).
//
// Uso de la base: lo que ya escucha Plata (nada nuevo) + una lectura de `familia/costo-vida` (unos 15 KB) al abrir la
// solapa + una escritura por cambio de ajustes o de dato. Para 10 personas: decenas al día contra 50 000 y 20 000.
// Sin colección nueva ni reglas que publicar (`familia/` ya deja a las personas y al agente).
// ─────────────────────────────────────────────────

import { db, F } from "./firebase-init.js";
import { esc, CATEGORIAS } from "./nucleo.js";
import { E, fallo, aviso } from "./estado.js";
import { gastosPorRubro, filasComoTexto, coberturaPorMedio, aTexto, deTexto, CAMPOS } from "./costo-datos.js";

const DOC = ["familia", "costo-vida"];
let marco = null;          // el iframe vigente (uno solo)
let listo = false;         // la página dijo que ya escucha
let paquete = null;        // { datos, ajustes } lo que se le manda al marco
let doc = null;            // el documento de la base, tal como está
let ultimoGuardado = "";   // huella de los ajustes ya escritos, para no repetir
let huellaVista = "";      // huella de lo que se usó para calcular
let caja = null;
let editorAbierto = false, campoSel = "periodo";   // el editor no se cierra ni cambia de campo al volver a armar

/** Una huella estable (el orden de las claves no cuenta). */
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

/** Lo que se calcula con lo que hay hoy en la base: movimientos de salida de la familia y todos los extractos. */
function calcular() {
  const movs = (E.movs || []).filter((m) => m && CATEGORIAS[m.categoria] && CATEGORIAS[m.categoria].tipo === "salio");
  return gastosPorRubro({ extractos: E.extractos || [], movs, reglas: doc.reglas, periodo: doc.periodo });
}
const huellaDeLoVivo = () => `${(E.extractos || []).length}|${(E.movs || []).length}|${(E.extractos || []).filter((x) => x.clase === "gasto").length}`;

/** El paquete que recibe la página: lo gastado en vivo + lo editable de la base. */
export function armarPaquete(d, calculo) {
  return {
    datos: {
      meses: calculo.meses, datos: filasComoTexto(calculo.filas),
      costos: d.costos || [], notas: d.notas || {}, cobertura: d.cobertura || { UYU: null, BRL: null, USD: null },
      facturas: d.facturas || {}, facturasPago: d.facturasPago || {}, cambio: d.cambio || {}, textos: d.textos || {}, casaVerde: d.casaVerde || [],
    },
    ajustes: d.ajustes && typeof d.ajustes === "object" ? d.ajustes : null,
  };
}

function enviar() {
  if (!marco || !listo || !paquete) return;
  try { marco.contentWindow.postMessage({ costo: "datos", datos: paquete.datos, ajustes: paquete.ajustes }, "*"); } catch (e) { /* el marco ya no está */ }
}

const ref = () => F.doc(db, ...DOC);
const escribir = (campos) => F.updateDoc(ref(), { ...campos, editadoEn: F.serverTimestamp() })
  .catch((e) => (e && e.code === "not-found" ? F.setDoc(ref(), { ...campos, editadoEn: F.serverTimestamp() }, { merge: true }) : Promise.reject(e)));

let escuchando = false;
function escuchar() {
  if (escuchando) return;
  escuchando = true;
  window.addEventListener("message", (e) => {
    if (!marco) return;
    const m = mensajeValido(e, marco.contentWindow);
    if (!m) return;
    if (m.tipo === "alto") { marco.style.height = m.px + "px"; return; }
    if (m.tipo === "listo") { listo = true; enviar(); return; }
    // m.tipo === "ajustes": lo que la persona tocó dentro del tablero queda guardado en la base
    const h = huellaAjustes(m.ajustes);
    if (h === ultimoGuardado) return;
    ultimoGuardado = h;
    if (doc) doc.ajustes = m.ajustes;
    escribir({ ajustes: m.ajustes }).catch((err) => { ultimoGuardado = ""; fallo(err); });
  });
}

/** Cuántos días hace que hay datos de cada medio (para que se vea hasta dónde llega lo vivo). */
function textoCobertura() {
  const c = coberturaPorMedio(E.extractos || []);
  const l = Object.entries(c).sort().map(([m, o]) => `${esc(m)} hasta ${esc(o.hasta)}`);
  return l.length ? l.join(" · ") : "sin extractos cargados";
}

function pintarEstado(calculo) {
  const est = caja.querySelector(".costo-estado");
  if (!est) return;
  const partes = [`Datos en vivo de la base (${esc(calculo.meses[0] || "—")} a ${esc(calculo.meses[11] || "—")}). Extractos: ${textoCobertura()}.`];
  if (calculo.sinClasificar) partes.push(`${calculo.sinClasificar} línea(s) sin clasificar: se las puede clasificar en «Cómo se clasifica cada gasto».`);
  if (calculo.reglasMalas.length) partes.push(`Hay ${calculo.reglasMalas.length} regla(s) mal escritas que se ignoran.`);
  est.innerHTML = partes.join(" ");
}

function pintarEditor() {
  const cont = caja.querySelector(".costo-editor");
  const sin = doc._calculo && doc._calculo.sinLista && doc._calculo.sinLista.length
    ? `<details class="costo-sin"><summary>Lo que quedó sin clasificar (lo más grande primero)</summary><ul>${doc._calculo.sinLista.map((s) => `<li>${esc(s.desc)} · ${esc(s.moneda)} ${Math.round(s.total).toLocaleString("es")} (${s.n})</li>`).join("")}</ul></details>` : "";
  cont.innerHTML = `<details${editorAbierto ? " open" : ""}><summary>Datos del tablero (se guardan en la base)</summary>
    <p class="gris">Todo lo que muestra el tablero y no sale de los extractos está acá y se puede corregir. Al guardar, queda en la base para los dos y el tablero se vuelve a armar.</p>
    <label class="costo-campo">Qué editar <select class="costo-sel">${Object.entries(CAMPOS).map(([k, n]) => `<option value="${k}"${k === campoSel ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
    <textarea class="costo-txt" rows="10" spellcheck="false" aria-label="Texto del dato"></textarea>
    <p class="costo-ayuda gris"></p><p class="costo-mal" role="alert"></p>
    <div class="costo-botones"><button class="mini costo-guardar">Guardar</button><button class="mini costo-deshacer">Volver a lo guardado</button></div>
    ${sin}</details>`;
  const sel = cont.querySelector(".costo-sel"), txt = cont.querySelector(".costo-txt"), mal = cont.querySelector(".costo-mal"), ayuda = cont.querySelector(".costo-ayuda");
  const AYUDA = {
    periodo: "AAAA-MM del primer mes; el tablero toma 12 meses seguidos.",
    cambio: "Cuatro renglones: fecha, texto, UYU (pesos por dólar) y BRL (reales por dólar). El tablero lo usa en «Usar el cambio oficial»; si ya escribiste uno propio ahí, queda el tuyo.",
    reglas: "Un renglón por regla, la primera que calza gana: «Rubro => texto a buscar @ categorías de Timón». Con «-» como rubro se excluye; «Rubro (reintegro) => texto» hace que una devolución parcial (IVA, crédito directo, cashback) le reste a ese rubro. Lo que nadie reclama queda en «Otros sin clasificar».",
    costos: "«UYU | Luz | 14000» por renglón: presupuesto anual de referencia (0 si no hay).",
    cobertura: "«UYU: AAAA-MM, AAAA-MM» o «USD: -»: los meses bien cargados de cada moneda.",
    casaVerde: "«BRL | Luz» por renglón: los rubros fijos de Casa Verde. Se cuentan SIEMPRE, vivas en el país que vivas, y el comparativo los muestra en su propia línea.",
    facturas: "«BRL|Luz: 12 valores» (uno por mes del año analizado; «-» si no hay factura).",
    facturasPago: "«BRL|Luz: 12 valores de 0 o 1»: 1 si el pago de esa factura ya está en los extractos.",
    notas: "«UYU|Luz: texto» por renglón: la nota de cada gasto.",
    textos: "«clave: texto» por renglón; un salto de línea se escribe \\n. Las claves «porque.Rubro» son el «por qué» de cada rubro.",
  };
  cont.querySelector("details").addEventListener("toggle", (e) => { editorAbierto = e.target.open; });
  const cargar = () => { campoSel = sel.value; txt.value = aTexto(sel.value, doc[sel.value]); ayuda.textContent = AYUDA[sel.value] || ""; mal.textContent = ""; };
  sel.addEventListener("change", cargar);
  cont.querySelector(".costo-deshacer").addEventListener("click", cargar);
  cont.querySelector(".costo-guardar").addEventListener("click", async () => {
    const r = deTexto(sel.value, txt.value);
    if (!r.ok) { mal.textContent = r.error; return; }
    mal.textContent = "";
    try {
      await escribir({ [sel.value]: r.valor });
      doc[sel.value] = r.valor;
      aviso("Guardado en la base.");
      armar();   // el tablero se vuelve a armar con lo nuevo
    } catch (e) { fallo(e); }
  });
  cargar();
}

/** Calcula, crea el marco y espera su «listo» para mandarle todo. Se llama al abrir y al «Actualizar». */
function armar() {
  const calculo = calcular();
  doc._calculo = calculo;
  huellaVista = huellaDeLoVivo();
  paquete = armarPaquete(doc, calculo);
  ultimoGuardado = huellaAjustes(paquete.ajustes);
  pintarEstado(calculo);
  pintarEditor();
  const viejo = caja.querySelector(".costo-marco");
  if (viejo) viejo.remove();
  const nuevo = caja.querySelector(".costo-nuevos"); if (nuevo) nuevo.hidden = true;
  const f = document.createElement("iframe");
  f.className = "costo-marco";
  f.title = "Costo de vida de la familia";
  f.setAttribute("sandbox", "allow-scripts");
  f.setAttribute("referrerpolicy", "no-referrer");
  marco = f; listo = false;
  f.src = "costo-vida.html";
  caja.querySelector(".costo-lugar").appendChild(f);
}

/** Si entraron o cambiaron extractos o movimientos después de armar el tablero, lo avisa (no lo rearma solo). */
export function costoCambio() {
  if (!caja || !caja.isConnected || !marco || !huellaVista) return;
  const b = caja.querySelector(".costo-nuevos");
  if (b) b.hidden = huellaDeLoVivo() === huellaVista;
}

/** Pinta la pestaña dentro de `v` (debajo de lo que ya haya). Si ya hay un marco puesto, no se lo toca. */
export function pintarCosto(v) {
  escuchar();
  if (v.querySelector(".costo-marco")) return;
  caja = document.createElement("div");
  caja.className = "costo-caja";
  caja.innerHTML = `<p class="gris costo-estado">Trayendo el tablero…</p>
    <p class="costo-nuevos" hidden>Hay extractos o movimientos nuevos. <button class="mini costo-act">Actualizar</button></p>
    <div class="costo-lugar"></div><div class="costo-editor"></div>`;
  v.appendChild(caja);
  marco = null; listo = false; doc = null; huellaVista = "";
  const mia = caja;
  F.getDoc(ref()).then((snap) => {
    if (!mia.isConnected) return;                 // se fue a otra solapa mientras bajaba
    doc = snap.exists() ? snap.data() : null;
    if (!doc || !doc.reglas || !doc.periodo) {
      mia.querySelector(".costo-estado").textContent = "Todavía no hay datos de configuración del tablero en la base (familia/costo-vida): pedíselos a Claude en el chat.";
      return;
    }
    mia.querySelector(".costo-act").addEventListener("click", armar);
    // app-68: los extractos empiezan a leerse al entrar a la plata: se los espera (hasta 8 s) para no armar el tablero sin ellos.
    const tope = Date.now() + 8000;
    const cuandoEsten = () => {
      if (!mia.isConnected) return;
      if (!(E.extractos || []).length && !E.extractosListos && Date.now() < tope) return void setTimeout(cuandoEsten, 150);
      armar();
    };
    cuandoEsten();
  }).catch((e) => {
    if (mia.isConnected) mia.querySelector(".costo-estado").textContent = "No se pudo traer el tablero.";
    fallo(e);
  });
}
