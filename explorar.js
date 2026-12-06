// ─────────────────────────────────────────────────────────────────────────────
// explorar.js — Una EXPLORACIÓN: lugares que Claude buscó, para conocer y
// visitar, con sus fotos y enlaces, y cuáles ya son deseos. Sello: explorar-1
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
import { esc, exploracion, deseoDePropuesta, esGrupoValido, paraMi } from "./nucleo.js";
import { E, $, aviso, fallo } from "./estado.js";

let abierto = null;                       // el grupo, o null
const ESTADO = { propuesto: "por decidir", deseo: "⭐ en los deseos", coordinando: "⭐ coordinando", agendado: "📅 agendado",
  aceptado: "aceptado", descartado: "descartado" };

export const linkDe = (grupo) => location.origin + location.pathname + "?explorar=" + encodeURIComponent(grupo);

export function abrirExploracion(grupo) {
  if (!esGrupoValido(grupo)) return;
  abierto = grupo;
  pintarExploracion();
}

/** Aceptar: el deseo con MI sesión, y la propuesta queda aprobada con su id. */
export async function aceptarDeseo(id) {
  const p = [...(E.propDeseos || []), ...(E.propuestas || [])].find((x) => x.id === id);
  if (!p || p.estado !== "pendiente") return aviso("Esa propuesta ya se decidió.", true);
  const d = deseoDePropuesta(p, E.yo.uid);
  if (!d) return aviso("Esa propuesta no se puede pasar a deseo.", true);
  const ref = await F.addDoc(F.collection(db, "deseos"), { ...d, creadoEn: F.serverTimestamp() });
  await F.updateDoc(F.doc(db, "propuestas", id), { estado: "aprobada", decididoPor: E.yo.uid, decididoEn: F.serverTimestamp(), resultadoId: ref.id });
  aviso("Quedó en los deseos ⭐");
}
export const descartarDeseo = (id) => F.updateDoc(F.doc(db, "propuestas", id),
  { estado: "descartada", decididoPor: E.yo.uid, decididoEn: F.serverTimestamp(), resultadoId: null });

function htmlLugar(l) {
  const mio = l.estado === "propuesto" && paraMi(l.p, E.yo.uid);
  return `<article class="tarjeta ficha lugar-x${l.estado === "descartado" ? " apagado" : ""}">
    ${l.imagenes.length ? `<div class="galeria-x">${l.imagenes.map((u) =>
      `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>`).join("")}</div>` : ""}
    <h3>${esc(l.titulo)}</h3>
    <p class="gris">${esc([l.lugar, l.distancia].filter(Boolean).join(" · "))} · <b>${esc(ESTADO[l.estado] || l.estado)}</b></p>
    ${l.detalle ? `<p>${esc(l.detalle)}</p>` : ""}
    ${l.texto ? `<details><summary>Más</summary><div class="explicacion">${esc(l.texto)}</div></details>` : ""}
    ${l.enlaces.length ? `<p class="enlaces-x">${l.enlaces.map((e) => `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.t)} ↗</a>`).join(" ")}</p>` : ""}
    ${mio ? `<div class="botones"><button class="boton" data-x-si="${esc(l.id)}">⭐ A nuestros deseos</button>
      <button class="mini" data-x-no="${esc(l.id)}">Ahora no</button></div>` : ""}
  </article>`;
}

/** La llama `pintar()` de app.js: se repinta con los datos nuevos. */
export function pintarExploracion() {
  let h = $("hoja-explorar");
  if (!abierto) { if (h) h.remove(); return; }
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
    ${x.lugares.map(htmlLugar).join("")}
    <p class="gris">Lo buscó Claude en internet: confirmen con cada lugar antes de ir. Lo que ya es un deseo se edita y se agenda en Pizarra → Deseos.</p>`}
  </div>`;
  h.querySelector(".hoja-caja").scrollTop = arriba;
  h.querySelector("[data-x-volver]").onclick = () => { abierto = null; pintarExploracion(); };
  h.querySelector("[data-x-link]").onclick = () => {
    const l = linkDe(abierto);
    (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => aviso("Link copiado."), () => prompt("El link:", l));
  };
  for (const b of h.querySelectorAll("[data-x-si]")) b.onclick = () => { b.disabled = true; aceptarDeseo(b.dataset.xSi).catch(fallo); };
  for (const b of h.querySelectorAll("[data-x-no]")) b.onclick = () => descartarDeseo(b.dataset.xNo).catch(fallo);
}
