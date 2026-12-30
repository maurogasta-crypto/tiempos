// ─────────────────────────────────────────────────────────────────────────────
// indice.js — Qué cambió y cuándo. Sello: indice-1 (30-dic-2026)
//
// Mauro: «debería haber indicador de qué tuvo cambios para bajar solo lo
// modificado… sin perder actualización ni precisión».
//
// UN documento, `familia/cambios` (el de una casa aparte, en su casa), dice
// cuándo cambió por última vez cada colección. Leerlo cuesta UNA lectura; si
// la marca es la misma que la última vez, lo guardado en el aparato sirve y no
// se baja nada.
//   · **El cambio y su marca van en la misma escritura** (`conIndice`): se
//     guardan los dos o ninguno. No hay cambio sin marca.
//   · Marcan todos: esta app, la de Android (`Indice.kt` de `pizarra`), el
//     widget del iPad (`widget-ipad.js`) y Claude (`firestore.mjs` de
//     `datos-taller`). **La lista `CON_INDICE` es la misma en los cuatro**: si
//     cambia acá, cambia allá en la misma tanda (los bancos las comparan).
//   · **Una bajada entera por día**, aunque el índice diga que no hace falta.
//   · `listo: true` en ese documento lo enciende para LEER en esta app. Mientras
//     falte (un teléfono con una versión que no marca) se escucha como siempre,
//     y sacarlo lo apaga en todos lados.
// No necesita reglas nuevas: `familia/` ya la escriben la familia y el agente, y
// en una casa aparte, su dueño.
// ─────────────────────────────────────────────────────────────────────────────

export const CON_INDICE = ["tareas", "items", "eventos", "turnos", "deseos", "propuestas", "alertas", "avisos", "hoy", "agendas",
  "marcas", "bloques", "movimientos", "recurrentes", "extractos", "auditoria"];
/** De cada persona es un solo documento: la marca lleva su uid, así lo mío no hace bajar lo de otro. */
export const POR_PERSONA = ["hoy", "agendas"];
export const DOC_INDICE = ["familia", "cambios"];
export const ENTERO_CADA_MS = 24 * 3600e3;

/** «tareas/abc» → { casa: "", clave: "tareas" }; «casas/u/hoy/u» → { casa: "u", clave: "hoy_u" }; null si no lleva marca. */
export function claveIndice(ruta) {
  let p = String(ruta || "").split("/"), casa = "";
  if (p[0] === "casas" && p.length > 2) { casa = p[1]; p = p.slice(2); }
  if (p.length > 2 || !CON_INDICE.includes(p[0])) return null;
  if (POR_PERSONA.includes(p[0])) return p[1] ? { casa, clave: p[0] + "_" + p[1] } : null;
  return { casa, clave: p[0] };
}

/** Las escrituras del SDK, cada una con su marca adentro. Lo que es de otra casa (la charla) o de otra base no se marca. */
export function conIndice(F, getDb, getCasa = () => "") {
  const clave = (ref) => {
    if (!ref || ref.firestore !== getDb()) return null;
    const k = claveIndice(ref.path); return k && k.casa === (getCasa() || "") ? k.clave : null;
  };
  const marcar = (b, claves) => b.set(F.doc(getDb(), ...DOC_INDICE), Object.fromEntries(claves.map((k) => [k, F.serverTimestamp()])), { merge: true });
  const una = (metodo, sola) => (ref, ...resto) => {
    const k = clave(ref); if (!k) return sola(ref, ...resto);
    const b = F.writeBatch(getDb()); b[metodo](ref, ...resto); marcar(b, [k]); return b.commit();
  };
  return { ...F, setDoc: una("set", F.setDoc), updateDoc: una("update", F.updateDoc), deleteDoc: una("delete", F.deleteDoc),
    addDoc: (col, datos) => {
      const k = clave(col); if (!k) return F.addDoc(col, datos);
      const ref = F.doc(col), b = F.writeBatch(getDb()); b.set(ref, datos); marcar(b, [k]); return b.commit().then(() => ref);
    },
    writeBatch: (...a) => {
      const b = F.writeBatch(...a), claves = new Set(), commit = b.commit.bind(b), set = b.set.bind(b);
      for (const m of ["set", "update", "delete"]) { const o = b[m].bind(b); b[m] = (ref, ...r) => { const k = clave(ref); if (k) claves.add(k); o(ref, ...r); return b; }; }
      b.commit = () => { if (claves.size) marcar({ set }, [...claves]); return commit(); };
      return b;
    } };
}

/* Escuchar una colección gastando sólo si cambió.
     escuchar(consulta, clave, id, alLlegar, alFallar)
   `id` nombra ESA consulta (la misma colección puede tener varias; si depende de una fecha, va en el id).
   Con lo guardado al día se escucha la copia del aparato, que ya trae lo que se
   escribe acá; apenas la marca cambia se pasa a la base y se queda ahí. Ante
   cualquier duda —nunca se bajó, pasó un día, falta un documento en la copia, el
   índice no está encendido— se escucha la base, como siempre. */
export function hacerEscuchar(F, { getDb, getCasa = () => "", getUid = () => "", almacen = null, ahora = Date.now, respiro = 3000 }) {
  let indice = null, oyendo = false; const oyentes = new Set();
  const avisar = () => { for (const o of [...oyentes]) o(); };
  const oirIndice = () => {
    if (oyendo) return; oyendo = true;
    F.onSnapshot(F.doc(getDb(), ...DOC_INDICE), { includeMetadataChanges: true }, (s) => {
      if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;   // sólo lo que confirmó la base
      const x = (s.exists() && s.data()) || {};
      indice = { listo: x.listo === true, marca: (k) => (x[k] && x[k].toMillis ? x[k].toMillis() : 0) }; avisar();
    }, () => { oyendo = false; indice = { listo: false, marca: () => 0 }; avisar(); });
  };
  const leer = (k) => { try { return JSON.parse(almacen.getItem(k)); } catch (e) { return null; } };
  const guardar = (k, v) => { try { almacen.setItem(k, JSON.stringify(v)); } catch (e) { /* sin lugar: se baja entero la próxima */ } };
  return function escuchar(consulta, clave, id, alLlegar, alFallar = () => {}) {
    const lugar = ["timon:indice", getCasa() || "", getUid(), id].join(":");
    const sello = leer(lugar);
    let base = null, copia = null, enCopia = -1, fresca = false, n = 0, reloj = null, fin = false;
    // La marca se anota un respiro después de verla: así lo que la acompañaba ya llegó.
    const sellar = () => {
      if (!indice || !indice.listo || !fresca) return;
      const m = indice.marca(clave); clearTimeout(reloj);
      reloj = setTimeout(() => { if (fresca && !fin) guardar(lugar, { m, n, en: ahora() }); }, respiro);
    };
    const aLaBase = () => {
      if (base || fin) return;
      let primera = true;
      base = F.onSnapshot(consulta, { includeMetadataChanges: true }, (s) => {
        fresca = !s.metadata.fromCache && !s.metadata.hasPendingWrites; n = s.size;
        if (copia) { copia(); copia = null; }
        if (primera || s.docChanges().length) { primera = false; alLlegar(s); }
        sellar();
      }, alFallar);
    };
    const revisar = () => {
      if (base) return sellar();
      if (enCopia < 0) return;                                            // todavía no llegó la copia: ella vuelve a preguntar
      if (!indice.listo || indice.marca(clave) !== sello.m || enCopia !== sello.n) aLaBase();
    };
    if (sello && ahora() - sello.en < ENTERO_CADA_MS && sello.en <= ahora())
      copia = F.onSnapshot(consulta, { source: "cache" }, (s) => { if (base) return; enCopia = s.size; alLlegar(s); if (indice) revisar(); }, aLaBase);
    else aLaBase();
    oyentes.add(revisar); oirIndice();
    return () => { fin = true; clearTimeout(reloj); oyentes.delete(revisar); if (base) base(); if (copia) copia(); };
  };
}
