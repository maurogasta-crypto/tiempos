// ─────────────────────────────────────────────────────────────────────────────
// explorar.js — Una EXPLORACIÓN: lugares que Claude buscó, para conocer y
// visitar, con sus fotos y enlaces, y cuáles ya son deseos. Sello: explorar-4 (23-dic-2026: CERRAR LAS BÚSQUEDAS, de todas las exploraciones en un toque; lo elegido queda). explorar-3 (6-dic-2026: COMENTARIOS de los dos —y de Claude— en cada ficha, `comentarios/`, regla v28). explorar-2 (6-dic-2026: «Qué piden para participar» —lo económico, la filosofía, las condiciones— y lo más cercano del otro tipo: a cada colectivo sus escuelas, a cada escuela sus colectivos)
//
// Mauro, 6-dic-2026, desde Canasvieiras: «colectivos o lugares … donde haya
// cuidado de niños compartido y sea una opción para vivir … una lista visible
// desde nuestro deseo de actividades … armando un proyecto de conocer, visitar
// experiencias así», y después: «con un link para visualizar toda esta
// información guardando el contenido en la base de datos y no en github».
//
// Lo que se guarda vive en la BASE, no en este repositorio: cada lugar es una
// `propuesta` clase «deseo» que crea el agente (es lo único que el agente
// escribe en Tiempos), con un `grupo` que es la exploración. Las imágenes son
// direcciones https de las páginas de cada lugar: no se copian.
//
// Se abre con `?explorar=<grupo>` (el link para tener a mano o mandar), desde
// la tarjeta de «Claude propone» en Pizarra y desde un deseo que salió de acá.
// Es una hoja que tapa la pantalla, como la de un proyecto: «← Volver» la
// cierra. Aceptar un lugar crea el deseo con la sesión de quien acepta
// (`deseoDePropuesta`; la regla v10 dice que un deseo lo crea su dueño).
// ─────────────────────────────────────────────────────────────────────────────

import { db, F } from "./firebase-init.js";
import { esc, exploracion, deseoDePropuesta, esGrupoValido, paraMi, cercanos, conReemplazos, TIPOS_LUGAR, lugaresAbiertos, cierreDeBusquedas } from "./nucleo.js";
import { E, $, aviso, fallo, nombreDe } from "./estado.js";

let abierto = null;                       // el grupo, o null
let irAlLugar = null;                     // explorar-2: el lugar a mostrar al abrir (desde «cerca»)
// explorar-3: los comentarios de la exploración abierta (sólo esa: pocas lecturas).
let comentarios = [], escuchando = null, dejarDeEscuchar = null;
const borradores = {};                    // id de ficha → lo que se está escribiendo
function escucharComentarios() {
  if (escuchando === abierto) return;
  if (dejarDeEscuchar) { dejarDeEscuchar(); dejarDeEscuchar = null; }
  comentarios = []; escuchando = abierto;
  if (!abierto) return;
  dejarDeEscuchar = F.onSnapshot(F.query(F.collection(db, "comentarios"), F.where("grupo", "==", abierto)), (s) => {
    comentarios = s.docs.map((d) => ({ id: d.id, ...d.data() })); pintarExploracion();
  }, () => aviso("No se pudieron traer los comentarios (¿están publicadas las reglas v28?).", true));
}
const cuandoFue = (c) => { const t = c.creadoEn && c.creadoEn.toDate ? c.creadoEn.toDate() : null;
  return t ? t.toLocaleDateString("es", { day: "numeric", month: "short" }) + " " + t.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }) : "recién"; };
const quien = (uid) => { const n = nombreDe(uid); return n && n !== "—" ? n : "✨ Claude"; };
function htmlComentarios(l) {
  const cs = comentarios.filter((c) => c.sobre === l.id)
    .sort((a, b) => ((a.creadoEn && a.creadoEn.seconds) || 9e12) - ((b.creadoEn && b.creadoEn.seconds) || 9e12));
  return `<div class="coment-x"><b>💬 Comentarios${cs.length ? ` (${cs.length})` : ""}</b>
    ${cs.map((c) => `<p class="un-coment"><span class="gris">${esc(quien(c.uid))} · ${esc(cuandoFue(c))}</span>
      ${c.uid === E.yo.uid ? `<button type="button" class="mini nota borrar-com" data-x-borrar-com="${esc(c.id)}" title="Borrar mi comentario">✕</button>` : ""}
      <span class="txt-com">${esc(c.texto)}</span></p>`).join("")}
    <form class="form-com" data-x-com="${esc(l.id)}"><textarea name="texto" rows="2" maxlength="1000" placeholder="Comentar esta ficha…">${esc(borradores[l.id] || "")}</textarea>
      <button class="boton">Comentar</button></form></div>`;
}
const ESTADO = { propuesto: "por decidir", deseo: "⭐ en los deseos", coordinando: "⭐ coordinando", agendado: "📅 agendado",
  aceptado: "aceptado", descartado: "descartado" };

export const linkDe = (grupo) => location.origin + location.pathname + "?explorar=" + encodeURIComponent(grupo);

export function abrirExploracion(grupo, lugar = null) {
  if (!esGrupoValido(grupo)) return;
  abierto = grupo; irAlLugar = lugar; cerrando = false;
  escucharComentarios();
  pintarExploracion();
}

/** Aceptar: el deseo con MI sesión, y la propuesta queda aprobada con su id. */
export async function aceptarDeseo(id) {
  // explorar-2: con los datos de su última versión (conReemplazos), si la hay.
  const p = conReemplazos(E.propDeseos).find((x) => x.id === id) || (E.propuestas || []).find((x) => x.id === id);
  if (!p || p.estado !== "pendiente") return aviso("Esa propuesta ya se decidió.", true);
  const d = deseoDePropuesta(p, E.yo.uid);
  if (!d) return aviso("Esa propuesta no se puede pasar a deseo.", true);
  const ref = await F.addDoc(F.collection(db, "deseos"), { ...d, creadoEn: F.serverTimestamp() });
  await F.updateDoc(F.doc(db, "propuestas", id), { estado: "aprobada", decididoPor: E.yo.uid, decididoEn: F.serverTimestamp(), resultadoId: ref.id });
  aviso("Quedó en los deseos ⭐");
}
export const descartarDeseo = (id) => F.updateDoc(F.doc(db, "propuestas", id),
  { estado: "descartada", decididoPor: E.yo.uid, decididoEn: F.serverTimestamp(), resultadoId: null });

/* explorar-4 (Mauro, 23-dic-2026: «Libera todas las visitas de escuela y lugares para alquiler y
   visitar. La decisión fue…»): cerrar TODAS las búsquedas de una vez. El estado lo decide una
   persona (reglas v10 y v27), por eso es un botón y no algo que haga Claude. La cuenta es
   `cierreDeBusquedas` (nucleo-58): lo elegido viene marcado para quedarse; nada se borra. */
let cerrando = false;
export async function cerrarBusquedas(quedan) {
  const c = cierreDeBusquedas(E.propDeseos, E.deseos, quedan);
  const lote = F.writeBatch(db);
  for (const id of c.propuestas) lote.update(F.doc(db, "propuestas", id), { estado: "descartada", decididoPor: E.yo.uid, decididoEn: F.serverTimestamp(), resultadoId: null });
  for (const id of c.deseos) lote.update(F.doc(db, "deseos", id), { estado: "descartado" });
  await lote.commit();
  return c;
}
function htmlCierre() {
  const l = lugaresAbiertos(E.propDeseos, E.deseos);
  if (!l.length) return "";
  if (!cerrando) return `<p><button class="mini" data-x-cerrar>Cerrar las búsquedas (${l.length})</button></p>`;
  return `<div class="tarjeta" id="cierre-x"><b>Cerrar todas las búsquedas</b>
    <p class="gris">Dejá marcado lo que quieras conservar. El resto sale de Hoy, de los deseos y de las propuestas; no se borra.</p>
    ${l.map((x) => `<label style="display:flex;gap:10px;align-items:center;padding:7px 0"><input type="checkbox" style="width:auto" data-x-queda="${esc(x.id)}"${x.elegido ? " checked" : ""}> ${esc(x.titulo)}</label>`).join("")}
    <div class="botones"><button class="boton" data-x-cerrar-si>Cerrar las demás</button><button class="mini" data-x-cerrar-no>Volver</button></div></div>`;
}

function htmlLugar(l) {
  const mio = l.estado === "propuesto" && paraMi(l.p, E.yo.uid);
  const cerca = cercanos(E.propDeseos, l.p);
  return `<article class="tarjeta ficha lugar-x${l.estado === "descartado" ? " apagado" : ""}" data-lugar="${esc(l.id)}">
    ${l.imagenes.length ? `<div class="galeria-x">${l.imagenes.map((u) =>
      `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>`).join("")}</div>` : ""}
    <h3>${l.tipo ? `<small class="gris">${esc(TIPOS_LUGAR[l.tipo])}</small><br>` : ""}${esc(l.titulo)}</h3>
    <p class="gris">${esc([l.lugar, l.distancia].filter(Boolean).join(" · "))} · <b>${esc(ESTADO[l.estado] || l.estado)}</b></p>
    ${l.detalle ? `<p>${esc(l.detalle)}</p>` : ""}
    ${l.requisitos.length ? `<div class="pide-x"><b>Qué piden para participar</b>${l.requisitos.map((r) =>
      `<p><span class="gris">${esc(r.t)}:</span> ${esc(r.texto)}</p>`).join("")}</div>` : ""}
    ${cerca.length ? `<div class="cerca-x"><b>${l.tipo === "colectivo" ? "🏫 Escuelas más cerca" : "🏡 Colectivos más cerca"}</b>
      ${cerca.map((c) => `<button type="button" class="link" data-x-ir="${esc(c.grupo)}|${esc(c.id)}">${esc(c.titulo)} · ${String(c.km).replace(".", ",")} km ▸</button>`).join("")}
      <small class="gris">en línea recta</small></div>` : ""}
    ${l.texto ? `<details><summary>Más</summary><div class="explicacion">${esc(l.texto)}</div></details>` : ""}
    ${l.enlaces.length ? `<p class="enlaces-x">${l.enlaces.map((e) => `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.t)} ↗</a>`).join(" ")}</p>` : ""}
    ${htmlComentarios(l)}
    ${mio ? `<div class="botones"><button class="boton" data-x-si="${esc(l.id)}">⭐ A nuestros deseos</button>
      <button class="mini" data-x-no="${esc(l.id)}">Ahora no</button></div>` : ""}
  </article>`;
}

/** La llama `pintar()` de app.js: se repinta con los datos nuevos. */
export function pintarExploracion() {
  let h = $("hoja-explorar");
  if (!abierto) { if (h) h.remove(); escucharComentarios(); return; }
  // explorar-3: mientras alguien escribe un comentario no se repinta (se le borraría).
  if (h && h.contains(document.activeElement) && document.activeElement.matches("textarea, input")) return;
  if (h && cerrando && h.querySelector("#cierre-x")) return;   // explorar-4: no se desmarca lo que está eligiendo
  const x = exploracion(E.propDeseos, E.deseos, abierto);
  if (!h) { h = Object.assign(document.createElement("div"), { id: "hoja-explorar", className: "hoja pantalla" }); document.body.append(h); }
  const arriba = h.querySelector(".hoja-caja") ? h.querySelector(".hoja-caja").scrollTop : 0;
  h.innerHTML = `<div class="hoja-caja explorar-caja">
    <div class="hoja-cab"><button class="link" data-x-volver>← Volver</button>
      <button class="mini" data-x-link>🔗 Copiar el link</button></div>
    ${!x ? `<p class="gris">${E.propDeseos ? "No encontré esa exploración." : "Cargando…"}</p>` : `
    <h1 class="proyecto-titulo">🧭 ${esc(x.nombre)}</h1>
    <p class="gris">${x.cuenta.total} lugares · ${x.cuenta.enDeseos} en los deseos · ${x.cuenta.propuestos} por decidir</p>
    ${x.intro ? `<div class="explicacion">${esc(x.intro)}</div>` : ""}
    ${htmlCierre()}
    ${x.lugares.map(htmlLugar).join("")}
    <p class="gris">Lo buscó Claude en internet: confirmen con cada lugar antes de ir. Lo que ya es un deseo se edita y se agenda en Pizarra → Deseos.</p>`}
  </div>`;
  h.querySelector(".hoja-caja").scrollTop = arriba;
  if (irAlLugar) {   // explorar-2: desde «cerca», se abre mostrando ese lugar
    const t = h.querySelector(`[data-lugar="${CSS.escape(irAlLugar)}"]`);
    if (t) { t.scrollIntoView({ block: "start" }); irAlLugar = null; }
  }
  for (const b of h.querySelectorAll("[data-x-ir]")) b.onclick = () => { const [g, id] = b.dataset.xIr.split("|"); abrirExploracion(g, id); };
  h.querySelector("[data-x-volver]").onclick = () => { abierto = null; pintarExploracion(); };
  h.querySelector("[data-x-link]").onclick = () => {
    const l = linkDe(abierto);
    (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => aviso("Link copiado."), () => prompt("El link:", l));
  };
  const toque = (sel, f) => { const b = h.querySelector(sel); if (b) b.onclick = () => f(b); };
  toque("[data-x-cerrar]", () => { cerrando = true; pintarExploracion(); });
  toque("[data-x-cerrar-no]", () => { cerrando = false; pintarExploracion(); });
  toque("[data-x-cerrar-si]", async (b) => {
    const quedan = [...h.querySelectorAll("[data-x-queda]")].filter((i) => i.checked).map((i) => i.dataset.xQueda);
    b.disabled = true;
    try { await cerrarBusquedas(quedan); cerrando = false; abierto = null; pintarExploracion(); aviso("Búsquedas cerradas."); }
    catch (e) { b.disabled = false; fallo(e); }
  });
  for (const f of h.querySelectorAll("[data-x-com]")) {
    const sobre = f.dataset.xCom, t = f.querySelector("textarea");
    t.oninput = () => { borradores[sobre] = t.value; };
    t.onblur = () => setTimeout(pintarExploracion, 400);   // lo que llegó mientras escribía (después del toque en «Comentar»)
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const texto = t.value.trim().slice(0, 1000);
      if (!texto) return;
      try {
        await F.addDoc(F.collection(db, "comentarios"), { uid: E.yo.uid, sobre, grupo: abierto, texto, creadoEn: F.serverTimestamp() });
        delete borradores[sobre]; t.value = ""; t.blur();
      } catch (e) { fallo(e); }
    };
  }
  for (const b of h.querySelectorAll("[data-x-borrar-com]")) b.onclick = () => {
    if (confirm("¿Borrar tu comentario?")) F.deleteDoc(F.doc(db, "comentarios", b.dataset.xBorrarCom)).catch(fallo);
  };
  for (const b of h.querySelectorAll("[data-x-si]")) b.onclick = () => { b.disabled = true; aceptarDeseo(b.dataset.xSi).catch(fallo); };
  for (const b of h.querySelectorAll("[data-x-no]")) b.onclick = () => descartarDeseo(b.dataset.xNo).catch(fallo);
}
