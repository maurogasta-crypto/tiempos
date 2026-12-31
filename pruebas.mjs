// ─────────────────────────────────────────────────────────────────────────────
// pruebas.mjs — El banco de Tiempos. Sin npm y sin red:
//
//   node pruebas.mjs
//
// Cubre las cuentas (`nucleo.js`), que la pantalla y el HTML se entiendan
// (cada id que busca app.js existe), que las reglas no tengan un mail ni un
// UID real, y que el SDK sea la MISMA versión que el de Casa Verde.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { firmaDeHoy, agendaParaPuntos, escuelaComoItems, deseoDePropuesta, exploracion, esGrupoValido, requisitosDe, cercanos, distanciaKm, conReemplazos, lugaresAbiertos, cierreDeBusquedas } from "./nucleo.js";
import { TIPOS, horasDe, sumarPorTipo, cargaDe, repartir, tipoHeredado, arbol,
         quePuedoArrancar, semanaDe, fmtHoras, esc, isoDe, sumarDias, lunesDe, semanaISO,
         grillaDelMes, chicosDelDia, eventosDelDia, COTIDIANAS, progresoDia, alternarEncargado,
         pedir, responderPedido, pedidosPara, metasDeLaSemana, ubicarEnSemana, franjaDe, horaEnFranja, correrFin, HORA_DE_FRANJA, arbolOrganizado, puedeSoltar, conReloj, diasConChicos, proximosPorDia, horaDelAviso, AVISO_ANTES,
         separarEnCurso, estadoBloque, bloquesPorConfirmar, intervalosDe, balanceTiempo, msDeLocal,
         validarMovimiento, disponible, automaticosPendientes, leerSugerencia, datosDeFactura, MEDIOS_PAGO, auditar, CATEGORIAS,
         cotidianasDe, listasDeCompras, recorridoDeCompra, ajusteTrimestral, posiblesFijos, trimestreDe, mesesDelTrimestre, sumarTrimestres, firmaTrimestre, balanceDelMes, firmaBalance, estadoCierre, cuentasDe, cuentaPorNombre, idsDeCuenta, balanceDe, actividadesDeChicos, horasPorCuenta, escudarNombres, devolverNombres, tokenNuevo, documentoCompartido, HORAS_COMPARTIDA, colorHeredado, COLORES_TAREA, idNuevo,
         intervalosDeMarcas, validarMarca, marcasQueSePisan, CLASES_ACTIVIDAD,
         UNIDADES_SALIDA, unidadDe, marcaDeSalida, saldoSalidas, estaCorriendo,
         actividadDePropuesta, paraMi, MODOS_AGENDA, sinDatosPersonales, leerConsultaIA, buscarEnAgenda, fichaDeProyecto, limpiarDictado, leerDias, posiblesDelDia, textoFrecuencia, frecuenciaDeseo,
         enMiPizarra, paraElegirPorCategoria, cuentaDelDia,
         paisDe, lugarNuevo, claveLugar, parecidas,
         CLASES_EXTRACTO, idExtracto, economiaFamiliar, pendientesComoMovs, libroDeNegocio, baseAnual, montoDelMes, estimadoVsReal, cuentaSugerida, faltaParaRegistrar, movimientoDeExtracto, resumenExtractos,
         CADAS, validarConcepto, vence, anualDe, presupuestoAnual, fijosDeMeses, repartoDelMes, sumarMeses, diasDelMes,
         totalesFijos, comoVence, TIPO_CASA_VERDE, nombreDeReserva, nombreDeCabana, movimientosDelDia, pasaFiltroQuien, clavesVisibles, FILTROS_QUIEN,
         TIPOS_ITEM, IMPORTANCIAS, espacioPersonal, esEspacioMio, nombreEspacio, urgenciaItem, PESO_ITEM, puntosItem, ordenarItems, cuandoItem, validarItem, materializarHoy,
         diasDeEvento, textoDiasEvento, leerRepite, proximaVez, textoRepite, cuerpoHecha, cuerpoPendiente, hechaPorAhora, avisoHecha, tareasComoItems, paisDeGasto, serieMensual, globalPorPais, PAISES } from "./nucleo.js";

let pasadas = 0, fallidas = 0;
// Una prueba asíncrona se ESPERA (init-4): hasta ahí devolvía una promesa, se
// contaba como pasada y su falla no la veía nadie.
const esperando = [];
const prueba = (n, f) => {
  const mal = (e) => { fallidas++; console.log("  ✗ " + n + "\n      " + e.message); };
  try {
    const r = f();
    if (r && typeof r.then === "function") { esperando.push(r.then(() => { pasadas++; console.log("  ✓ " + n); }, mal)); return; }
    pasadas++; console.log("  ✓ " + n);
  } catch (e) { mal(e); } };
const titulo = (t) => console.log("\n" + t);
const H = 3600000;

titulo("Las horas");
prueba("una sesión en curso cuenta hasta ahora; una cerrada, lo que dice", () => {
  assert.equal(horasDe({ estado: "en_curso", inicioMs: 0 }, 2 * H), 2);
  assert.equal(horasDe({ estado: "finalizada", horas: 1.5 }), 1.5);
});
prueba("un reloj atrasado no resta trabajo, y basura cuenta cero", () => {
  assert.equal(horasDe({ estado: "en_curso", inicioMs: 5 * H }, 2 * H), 0);
  assert.equal(horasDe({ estado: "finalizada", horas: -3 }), 0);
  assert.equal(horasDe({ horas: "x" }), 0);
});
prueba("se suma por persona y por tipo, y un tipo inventado no entra", () => {
  const t = sumarPorTipo([
    { uid: "m", tipo: "produccion", horas: 3, inicioMs: 1 }, { uid: "m", tipo: "ninos", horas: 1, inicioMs: 1 },
    { uid: "f", tipo: "ninos", horas: 4, inicioMs: 1 }, { uid: "f", tipo: "vacaciones", horas: 9, inicioMs: 1 }]);
  assert.equal(t.m.produccion, 3); assert.equal(t.m.ninos, 1); assert.equal(t.f.ninos, 4);
  assert.equal(Object.values(t.f).reduce((a, b) => a + b), 4);
});
prueba("cuenta en la semana en que EMPEZÓ, aunque termine después", () => {
  const t = sumarPorTipo([{ uid: "m", tipo: "casa", horas: 2, inicioMs: 10 }, { uid: "m", tipo: "casa", horas: 5, inicioMs: 100 }],
    { desdeMs: 0, hastaMs: 50 });
  assert.equal(t.m.casa, 2);
});

titulo("La carga y el reparto (la regla de Mauro)");
prueba("carga = producción + mantenimiento + chicos; casa y personal no", () => {
  assert.equal(cargaDe({ produccion: 2, mantenimiento: 1, ninos: 3, casa: 5, personal: 8 }), 6);
});
prueba("«a cargo de los chicos es equiparable a producir»: el peso es 1", () => {
  assert.equal(TIPOS.ninos.peso, 1);
});
prueba("«yo trabajo y Flor está con los chicos»: costo neutro, mitad y mitad", () => {
  const r = repartir({ BRL: { entro: 1000, mantenimiento: 300, chicos: 100 } }, { m: 40, f: 40 });
  assert.equal(r.BRL.libre, 600); assert.equal(r.BRL.partes.m, 300); assert.equal(r.BRL.partes.f, 300);
});
prueba("quien se va de vacaciones tiene menos carga y le toca menos", () => {
  const r = repartir({ BRL: { entro: 1000, mantenimiento: 400 } }, { m: 10, f: 50 });
  assert.equal(r.BRL.partes.m, 100); assert.equal(r.BRL.partes.f, 500);
});
prueba("cada moneda por separado, nunca sumadas", () => {
  const r = repartir({ BRL: { entro: 100 }, UYU: { entro: 3000 } }, { m: 1, f: 1 });
  assert.deepEqual(Object.keys(r).sort(), ["BRL", "UYU"]);
  assert.equal(r.UYU.partes.m, 1500);
});
prueba("sin carga de nadie, mitad y mitad y se avisa", () => {
  const r = repartir({ BRL: { entro: 100 } }, { m: 0, f: 0 });
  assert.equal(r.BRL.partes.m, 50); assert.equal(r.BRL.sinCarga, true);
});
prueba("si los gastos superan lo que entró, el «libre» es negativo y se reparte igual (se debe)", () => {
  const r = repartir({ BRL: { entro: 100, mantenimiento: 300 } }, { m: 1, f: 3 });
  assert.equal(r.BRL.libre, -200); assert.equal(r.BRL.partes.f, -150);
});

titulo("Las tareas");
const T = [{ id: "a", titulo: "Chicos", tipo: "ninos" }, { id: "b", titulo: "Escuela", parentId: "a", tipo: "produccion" },
           { id: "c", titulo: "Ida", parentId: "b" }, { id: "x", titulo: "huérfana", parentId: "nadie", tipo: "casa" }];
prueba("el tipo lo pone la raíz, aunque la hija diga otra cosa", () => {
  const { porId } = arbol(T);
  assert.equal(tipoHeredado(porId.c, porId), "ninos");
  assert.equal(tipoHeredado(porId.b, porId), "ninos");
});
prueba("una tarea cuyo padre no existe queda como raíz, no desaparece", () => {
  assert.ok(arbol(T).raices.some((r) => r.id === "x"));
});
prueba("un ciclo en el árbol no cuelga la app", () => {
  const { porId } = arbol([{ id: "p", parentId: "q" }, { id: "q", parentId: "p", tipo: "casa" }]);
  tipoHeredado(porId.p, porId);
});

titulo("Un solo cronómetro para las dos bases");
prueba("con algo corriendo en Casa Verde no arranca nada de la familia, y al revés", () => {
  assert.equal(quePuedoArrancar({ titulo: "Limpieza" }, null).puede, false);
  assert.equal(quePuedoArrancar(null, { titulo: "Cena" }).puede, false);
  assert.equal(quePuedoArrancar(null, null).puede, true);
});
prueba("la tarea que corre se reconoce en su fila (■ y recuadro, tiempos:A1)", () => {
  assert.equal(estaCorriendo({ actividadId: "a1" }, null, "cv", "a1"), true);
  assert.equal(estaCorriendo({ actividadId: "a1" }, null, "cv", "a2"), false);
  assert.equal(estaCorriendo(null, { tareaId: "t1" }, "f", "t1"), true);
  assert.equal(estaCorriendo(null, { tareaId: "t1" }, "cv", "t1"), false, "una tarea de la familia no marca una de Casa Verde con el mismo id");
  assert.equal(estaCorriendo(null, { tareaId: undefined }, "f", undefined), false, "sin id no corre nada");
  assert.equal(estaCorriendo(null, null, "f", "t1"), false);
  const app = fs.readFileSync("app.js", "utf8");
  assert.equal((app.match(/estaCorriendo\(E\.enCursoCV, E\.enCursoFam/g) || []).length, 2, "las dos filas (familia y Casa Verde) lo usan");
});
prueba("las boletas se leen con flash-lite y tokens de sobra (tiempos:A10)", () => {
  const plata = fs.readFileSync("plata.js", "utf8");
  assert.match(plata, /const MODELO_BOLETA = "gemini-2\.5-flash-lite";/);
  assert.ok(Number((/const TOKENS_BOLETA = (\d+)/.exec(plata) || [])[1]) >= 1500);
  assert.ok(!/model: "gemini-2\.5-flash"/.test(plata), "el modelo que piensa y corta el JSON no vuelve");
});

titulo("Lo que propone Claude para la agenda (app-12)");
prueba("una propuesta completa se vuelve la misma actividad que se carga a mano", () => {
  const r = actividadDePropuesta({ titulo: "Básquet", dia: "2026-10-08", hi: "15:00", hf: "18:00", tipo: "ninos", modo: "recordar", recordar: true, lugar: "Club" }, "u1");
  assert.equal(r.ok, true);
  assert.equal(r.marca.clase, "chicos"); assert.equal(r.marca.uid, "u1");
  assert.equal(r.marca.desde, "2026-10-08T15:00"); assert.equal(r.marca.hasta, "2026-10-08T18:00");
  assert.equal(r.actividad.origen, "claude"); assert.equal(r.actividad.recordar, true); assert.equal(r.supuesto, false);
});
prueba("lo dictado sin hora de fin: se supone una hora y se dice que se supuso", () => {
  const r = actividadDePropuesta({ titulo: "Dentista", dia: "2026-10-09", hi: "10:30", tipo: "personal" }, "u1");
  assert.equal(r.ok, true); assert.equal(r.supuesto, true); assert.equal(r.marca.hasta, "2026-10-09T11:30");
});
prueba("de noche sin vuelta vale, como a mano", () => {
  const r = actividadDePropuesta({ titulo: "Cena", dia: "2026-10-10", hi: "21:00", tipo: "personal" }, "u1");
  assert.equal(r.ok, true); assert.equal(r.supuesto, false); assert.equal(r.marca.hasta, "2026-10-11T07:00");
});
prueba("lo que falta se dice, y no se inventa", () => {
  const r = actividadDePropuesta({ titulo: "", dia: "jueves", hi: "3 de la tarde", tipo: "otra" }, "u1");
  assert.equal(r.ok, false);
  for (const x of ["qué es", "trabajo, tarea", "el día", "desde qué hora"]) assert.ok(r.motivos.some((m) => m.includes(x)), x);
});
prueba("una imagen que no es https no viaja, y un modo raro cae en «sugerida»", () => {
  const r = actividadDePropuesta({ titulo: "Feria", dia: "2026-10-11", hi: "10:00", hf: "12:00", tipo: "ninos", imagen: "javascript:alert(1)", modo: "otro" }, "u1");
  assert.equal(r.actividad.imagen, ""); assert.equal(r.actividad.modo, "sugerida");
});
prueba("cada tarjeta es de una persona: para = uid o lista", () => {
  assert.equal(paraMi({ datos: { para: "u1" } }, "u1"), true);
  assert.equal(paraMi({ datos: { para: ["u2", "u1"] } }, "u1"), true);
  assert.equal(paraMi({ datos: { para: "u2" } }, "u1"), false);
  assert.equal(paraMi({}, "u1"), false);
});
prueba("aceptar escribe la agenda del que acepta y nada más (propone.js)", () => {
  const src = fs.readFileSync("propone.js", "utf8");
  assert.ok(/F\.doc\(db, "agendas", E\.yo\.uid\)/.test(src));
  assert.ok(!/F\.doc\(db, "agendas", (?!E\.yo\.uid)/.test(src), "nunca la agenda de otro");
  assert.ok(Object.keys(MODOS_AGENDA).includes("recordar") && Object.keys(MODOS_AGENDA).includes("invitar"));
});
prueba("el dictado: el audio no viaja, la imagen se sube al mandar y antes del documento", () => {
  const src = fs.readFileSync("sugerir.js", "utf8");
  // sugerir-12: sin reconocedor propio; se dicta con el micrófono del teclado.
  assert.ok(!/SpeechRecognition/.test(src), "el dictado es el del teclado");
  assert.ok(src.indexOf("CV.CV2.subirImagen(foto") < src.indexOf("await mandarReporte({ texto, esperaba"), "primero la imagen");
  assert.ok(!/MediaRecorder|getUserMedia/.test(src), "no se graba audio");
});


titulo("Un dictado es un plan (app-13)");
prueba("el dictado repetido de Android se limpia; un texto normal queda igual", () => {
  assert.equal(limpiarDictado("el el jueves el jueves el jueves llevo el jueves llevo los el jueves llevo los niños a el jueves llevo los niños a básquetbol"),
    "el jueves llevo los niños a básquetbol");
  assert.equal(limpiarDictado("el jueves llevo los niños a el club y el viernes compro pan"), "el jueves llevo los niños a el club y el viernes compro pan");
  assert.equal(limpiarDictado("comprar comprar leche comprar leche y pan"), "comprar leche y pan");
  assert.equal(limpiarDictado(""), "");
});
prueba("«qué se puede hacer hoy»: lo semanal de ese día y lo de esa fecha, por hora, sin descartados", () => {
  const ds = [{ titulo: "Básquet", dias: [2, 4], hi: "18:00" }, { titulo: "Feria", fecha: "2026-10-06", hi: "10:00" },
    { titulo: "Natación", dias: [2], estado: "descartado" }, { titulo: "Teatro", dias: [2], estado: "agendado" }, { titulo: "Yoga", cuando: "algún día" }];
  assert.deepEqual(posiblesDelDia(ds, "2026-10-06").map((d) => d.titulo), ["Feria", "Básquet", "Teatro"]);   // martes
  assert.deepEqual(posiblesDelDia(ds, "2026-10-07").map((d) => d.titulo), []);
  assert.equal(textoFrecuencia(ds[0]), "cada martes y jueves · 18:00"); assert.equal(textoFrecuencia(ds[1]), "06/10 · 10:00");
  assert.equal(textoFrecuencia(ds[4]), "algún día");
});
prueba("deseos-1: está en el SHELL, sube el flyer al guardar, y las reglas v10 dejan editarlo a los dos sin cambiar el dueño", () => {
  const sw = fs.readFileSync("sw.js", "utf8"), d = fs.readFileSync("deseos.js", "utf8"), r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(sw, /"deseos\.js"/);
  assert.match(d, /async function guardar[\s\S]*subirImagen/); assert.ok(!/onchange[^\n]*subirImagen/.test(d));
  const bloque = r.slice(r.indexOf("match /deseos/"));
  assert.match(bloque, /allow update: if esPersona\(\)\s*&& request\.resource\.data\.uid == resource\.data\.uid/);
  assert.match(bloque, /dias\.size\(\) <= 7/); assert.match(r, /v10: un deseo puede repetirse/);
});
prueba("app-15 / plata-16: la foto que sube la app viaja como &imagen= al GASTO, sólo de nuestra cuenta, y no se vuelve a subir", async () => {
  const n = fs.readFileSync("nucleo.js", "utf8"), p = fs.readFileSync("plata.js", "utf8"), a = fs.readFileSync("app.js", "utf8");
  assert.match(n, /export const imagenNuestra = \(u\) => typeof u === "string" && u\.startsWith\("https:\/\/res\.cloudinary\.com\/dnwfu8ffn\/"\)/);
  const { imagenNuestra } = await import("./nucleo.js");
  assert.equal(imagenNuestra("https://res.cloudinary.com/dnwfu8ffn/image/upload/x.jpg"), true);
  assert.equal(imagenNuestra("https://res.cloudinary.com/otra/x.jpg"), false);
  assert.equal(imagenNuestra(undefined), false);
  assert.match(p, /if \(imagenNuestra\(imagen\)\)[\s\S]{0,200}leerFoto\([\s\S]{0,100}, imagen\)/);
  assert.match(a, /params\.get\("gasto"\)[\s\S]{0,120}params\.get\("imagen"\)[\s\S]{0,80}abrirGasto\(im\)/);
});
prueba("las reglas v9: alertas de su dueño (el agente lee; escribe sólo con permiso, v11), deseos de los dos", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const al = /match \/alertas\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  assert.ok(/allow read: if esAgente\(\) \|\| \(esPersona\(\) && resource\.data\.uid == request\.auth\.uid\)/.test(al));
  // v11: el agente escribe alertas SÓLO con el permiso de su dueño.
  for (const m of al.matchAll(/allow (create|update|delete): if esAgente\(\)([^;]*);/g))
    assert.match(m[2], /agenteEn\(/, "una escritura del agente sin el permiso del dueño: " + m[1]);
  const de = /match \/deseos\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  assert.ok(/allow read: if esPersona\(\) \|\| esAgente\(\)/.test(de));
});

titulo("app-16: la solapa Pizarra y el mes de la agenda (tiempos:V7)");
prueba("mi pizarra es la del teléfono: pizarra.<uid> === true, lo pendiente primero", () => {
  const ts = [{ id: "a", titulo: "Zeta", pizarra: { yo: true } }, { id: "b", titulo: "Alfa", pizarra: { yo: true }, hecho: true },
    { id: "c", titulo: "Beta", pizarra: { otro: true } }, { id: "d", titulo: "Gama", pizarra: { yo: "sí" } }, { id: "e", titulo: "Delta" }];
  assert.deepEqual(enMiPizarra(ts, "yo").map((t) => t.id), ["a", "b"]);
  assert.deepEqual(enMiPizarra(null, "yo"), []);
});
prueba("para elegir: por ámbito heredado, sin lo hecho ni lo personal ajeno, con la ruta", () => {
  const ts = [{ id: "p", titulo: "Casa", tipo: "casa", alcance: "comun" }, { id: "h", titulo: "Pintar", parentId: "p", alcance: "comun" },
    { id: "x", titulo: "Hecha", tipo: "casa", alcance: "comun", hecho: true },
    { id: "m", titulo: "Mía", tipo: "personal", alcance: "personal", duenio: "yo" }, { id: "o", titulo: "De otro", tipo: "personal", alcance: "personal", duenio: "otro" }];
  const g = paraElegirPorCategoria(ts, "yo");
  assert.deepEqual(g.casa.map((t) => t.ruta), ["Casa", "Casa › Pintar"]);
  assert.deepEqual(g.personal.map((t) => t.id), ["m"]);
  assert.ok(!Object.values(g).flat().some((t) => t.id === "x" || t.id === "o"));
});
prueba("el mes de la agenda cuenta actividades, lo agendado con día y lo de los chicos", () => {
  const c = cuentaDelDia("2026-10-08", { "f:1": { dia: "2026-10-08" }, "f:2": { dia: null }, "cv:3": { dia: "2026-10-08" } },
    { a: { dia: "2026-10-08" }, b: { dia: "2026-10-09" } }, [{ titulo: "Básquet" }]);
  assert.deepEqual(c, { acts: 1, ag: 2, chicos: 1 });
});
prueba("la pizarra se escribe con la MISMA forma que la app del teléfono, y tachar es «✔ Hecha»", () => {
  const p = fs.readFileSync("pizarra.js", "utf8");
  assert.match(p, /\["pizarra\." \+ E\.yo\.uid\]: si \? true : F\.deleteField\(\)/);
  // nucleo-51: tachar es «✔ Hecha» por la misma función (cuerpoHecha), que conoce las que se repiten.
  assert.match(p, /hecho \? cuerpoHecha\(t, E\.yo\.uid, E\.hoy\) : cuerpoPendiente\(t, E\.hoy\)/);
  const h = fs.readFileSync("index.html", "utf8");
  // app-44: la barra de abajo es Hoy, Tareas, Agenda; lo demás (Pizarra incluida) va en «Más».
  assert.ok(h.indexOf('data-solapa="inicio"') < h.indexOf('data-solapa="tareas"') && h.indexOf('data-solapa="tareas"') < h.indexOf('data-solapa="agenda"'), "Hoy, Tareas y Agenda, en ese orden");
  assert.ok(h.indexOf('id="mas-panel"') > h.indexOf('data-solapa="agenda"') && h.indexOf('data-solapa="pizarra"') > h.indexOf('id="mas-panel"'), "Pizarra queda en «Más» hasta la semana de prueba");
  for (const id of ["pizarra", "tareas", "hoy", "agenda", "chicos", "plata", "balance", "inicio"]) assert.ok(h.includes(`data-solapa="${id}"`), `la solapa ${id} sigue existiendo: los widgets entran por ?solapa=`);
  assert.ok(!/data-solapa="ahora"/.test(h));
});

titulo("nucleo-15: un plan coherente y sin tareas de más (7-oct)");

titulo("nucleo-16 · agenda-6 · propone-6: «el miércoles» y reprogramar (7-oct)");
prueba("una actividad se cambia de día borrando y volviendo a crear su marca (la regla no deja editarla)", () => {
  const a = fs.readFileSync("agenda.js", "utf8");
  const f = a.slice(a.indexOf("export async function reprogramarActividad"), a.indexOf("const formMover"));
  assert.ok(f.indexOf("deleteDoc(F.doc(db, \"marcas\", id))") < f.indexOf("setDoc(F.doc(db, \"marcas\", id)"));
  assert.match(f, /F\.doc\(db, "agendas", E\.yo\.uid\)/);
});
prueba("las alertas que vienen se ven todas y se editan (día y hora), con avisada en false", () => {
  const p = fs.readFileSync("propone.js", "utf8");
  assert.match(p, /sumarDias\(E\.hoy, 14\)/);
  assert.match(p, /updateDoc\(F\.doc\(db, "alertas", f\.dataset\.alertaForm\), \{ dia: f\.dia\.value, hora: f\.hora\.value, avisada: false \}/);
});

titulo("nucleo-17 · lugares-1: mis lugares y dónde estoy (7-oct)");
prueba("el país sale de la ubicación aproximada: Uruguay por su recuadro, si no Brasil", () => {
  assert.equal(paisDe(-34.78, -55.76), "UY");      // Costa de Oro
  assert.equal(paisDe(-34.9, -56.16), "UY");       // Montevideo
  assert.equal(paisDe(-27.43, -48.46), "BR");      // Florianópolis
  assert.equal(paisDe(NaN, 1), "");
});
prueba("las direcciones viven en agendas/{uid} (sólo su dueño), y la ubicación no se guarda", () => {
  const l = fs.readFileSync("lugares.js", "utf8");
  assert.match(l, /F\.doc\(db, "agendas", E\.yo\.uid\)/);
  assert.ok(!/F\.(collection|doc)\(db, "(?!agendas)/.test(l), "ninguna otra colección");
  assert.ok(!/latitude[^\n]*(setDoc|guardar)/.test(l), "la ubicación no se guarda");
  assert.match(fs.readFileSync("firestore.rules", "utf8"), /match \/agendas\/\{uid\} \{\s*allow read, write: if esPersona\(\) && request\.auth\.uid == uid;/);
});

titulo("v11 · app-18: Claude organiza la agenda de quien lo enciende (8-oct)");
prueba("el permiso es de cada uno, está en SU agenda y lo apaga cuando quiere", () => {
  const l = fs.readFileSync("lugares.js", "utf8");
  assert.match(l, /guardar\(\{ agente: i\.checked \}\)/);
  assert.match(fs.readFileSync("app.js", "utf8"), /E\.agenteAgenda = d\.exists\(\) && d\.data\(\)\.agente === true/);
  assert.match(fs.readFileSync("agenda.js", "utf8"), /pintarAgente\(v\)/);
});
{ const reglas = fs.readFileSync("firestore.rules", "utf8");
prueba("reglas v11: el agente lee y edita una agenda SÓLO si su dueño lo encendió, y no toca el permiso ni los lugares", () => {
  const ag = /match \/agendas\/\{uid\} \{([\s\S]*?)\n    \}/.exec(reglas)[1];
  assert.match(ag, /allow get: if esAgente\(\) && resource\.data\.get\('agente', false\) == true;/);
  assert.ok(!/allow (read|list)[^;]*esAgente/.test(ag.split("match /copias")[0]), "el agente no lista agendas");
  const up = /allow update: if esAgente\(\)([^;]*);/.exec(ag)[1];
  assert.match(up, /request\.resource\.data\.get\('agente', false\) == true/);
  assert.match(up, /affectedKeys\(\)\.hasOnly\(\['actividades', 'items', 'actualizadoEn'\]\)/);
  assert.ok(!/allow (create|delete)[^;]*esAgente/.test(ag.split("match /copias")[0]), "el agente no crea ni borra agendas");
});
prueba("reglas v11: la copia de «antes» de lo privado va a agendas/{uid}/copias, que lee su dueño, y nadie la edita", () => {
  const co = /match \/copias\/\{id\} \{([\s\S]*?)\n      \}/.exec(reglas)[1];
  assert.match(co, /allow read: if \(esPersona\(\) && request\.auth\.uid == uid\) \|\| \(esAgente\(\) && agenteEn\(uid\)\);/);
  assert.match(co, /allow create: if esAgente\(\) && agenteEn\(uid\);/);
  assert.ok(!/allow (update|delete|write)/.test(co));
});
prueba("reglas v11: Claude mueve marcas de la agenda firmando como él, nunca una salida ni una de otro", () => {
  const ma = /match \/marcas\/\{id\} \{([\s\S]*?)\n    \}/.exec(reglas)[1];
  const cr = /allow create: if esAgente\(\)([^;]*);/.exec(ma)[1];
  for (const x of [/marcadoPor == request\.auth\.uid/, /origen == 'agenda'/, /agenteEn\(request\.resource\.data\.uid\)/, /hasOnly/])
    assert.match(cr, x);
  assert.ok(!/neutro/.test(cr), "«salimos juntos» no la pone Claude");
  assert.match(ma, /allow delete: if esAgente\(\) && resource\.data\.origen == 'agenda' && agenteEn\(resource\.data\.uid\);/);
});
}
prueba("lo que movió Claude dice ✨ y por qué; si la persona lo vuelve a mover, el ✨ se va", () => {
  const ag = fs.readFileSync("agenda.js", "utf8");
  assert.match(ag, /claude: a\.claude/, "la pieza de la actividad lleva lo que dijo Claude");
  assert.match(ag, /p\.claude && p\.claude\.porque/, "y la pieza lo muestra con ✨");
  assert.match(ag, /claude: F\.deleteField\(\)/);
});

titulo("nucleo-18 · agenda-8: el ＋ de cada día y «¿ya existe?» (8-oct)");
prueba("«¿ya existe?»: por palabras con sentido, sin acentos ni plurales; lo distinto no aparece", () => {
  const c = [{ titulo: "Dentista Flor" }, { titulo: "Odontólogo" }, { titulo: "Baja del auto" }, { titulo: "Tornillos 5x50" }];
  assert.deepEqual(parecidas("odontologo", c).map((x) => x.titulo), ["Odontólogo"]);
  assert.deepEqual(parecidas("dar de baja el auto", c).map((x) => x.titulo), ["Baja del auto"]);
  assert.deepEqual(parecidas("comprar tornillo 5x50", c).map((x) => x.titulo), ["Tornillos 5x50"]);
  assert.deepEqual(parecidas("pintar la casa", c), []);
  assert.deepEqual(parecidas("de la", c), []);
});
prueba("el ＋ de un día: escribir primero, preguntar si ya existe, y agendar en ESE día", () => {
  const a = fs.readFileSync("agenda.js", "utf8");
  const h = a.slice(a.indexOf("function pintarHoja"), a.indexOf("function pintarMesAgenda"));
  assert.ok(h.indexOf("Escribí la actividad") < h.indexOf("O elegí de lo que ya tenés"), "escribir va primero");
  assert.match(h, /parecidas\(hoja\.texto, candidatas\(\)\)/);
  assert.match(h, /No, agregar una nueva/);
  assert.match(h, /guardarEnAgenda\("f:" \+ r\.id, \{ dia \}\)/);
  assert.match(a, /data-agregar-dia="\$\{d\}"/);
  assert.ok(!/<h2>Para agendar<\/h2>/.test(a), "ya no hay lista fija");
});

titulo("Lo demás");
prueba("la semana empieza el lunes", () => {
  const { desdeMs } = semanaDe(new Date(2026, 8, 30, 15).getTime());   // miércoles 30-sep
  assert.equal(new Date(desdeMs).getDay(), 1);
  assert.equal(new Date(desdeMs).getDate(), 28);
});
prueba("fmtHoras y esc", () => {
  assert.equal(fmtHoras(1.5), "1 h 30");
  assert.equal(esc("<b>"), "&lt;b&gt;");
});

titulo("Las fechas (un día es un texto)");
prueba("sumar días cruza meses y años, y no se corre con el cambio de hora", () => {
  assert.equal(sumarDias("2026-09-30", 1), "2026-10-01");
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  let d = "2026-01-01"; for (let i = 0; i < 365; i++) d = sumarDias(d, 1);
  assert.equal(d, "2027-01-01");
});
prueba("el lunes de un domingo es el de SEIS días antes, no el siguiente", () => {
  assert.equal(lunesDe("2026-10-04"), "2026-09-28");   // domingo
  assert.equal(lunesDe("2026-09-28"), "2026-09-28");   // lunes
  assert.equal(semanaISO("2026-09-28")[6], "2026-10-04");
});
prueba("la grilla del mes son semanas enteras de lunes a domingo", () => {
  const g = grillaDelMes(2026, 9);                        // octubre 2026
  assert.equal(g[0][0], "2026-09-28");
  assert.ok(g.every((s) => s.length === 7));
  assert.ok(g.flat().includes("2026-10-31"));
  assert.equal(isoDe(new Date(2026, 9, 5, 23, 59).getTime()), "2026-10-05");
});

titulo("Con quién están los chicos");
const PATRON = { "1": { m: ["k1"], f: ["k2"] }, "3": { f: ["k1", "k2"] } };
prueba("lo acordado para ese día de la semana", () => {
  assert.deepEqual(chicosDelDia("2026-09-28", PATRON, {}), { m: ["k1"], f: ["k2"] });   // lunes
  assert.deepEqual(chicosDelDia("2026-09-29", PATRON, {}), {});                          // martes: nada
});
prueba("un cambio puntual manda sobre lo acordado, y sólo para quien nombra", () => {
  const r = chicosDelDia("2026-09-28", PATRON, { "2026-09-28": { m: ["k1", "k2"] } });
  assert.deepEqual(r, { m: ["k1", "k2"], f: ["k2"] });
});
prueba("«ese día no los tengo» también es un acuerdo: lista vacía borra a esa persona", () => {
  const r = chicosDelDia("2026-09-28", PATRON, { "2026-09-28": { f: [] } });
  assert.deepEqual(r, { m: ["k1"] });
});
prueba("un campo que no es una persona (la nota) no aparece como persona", () => {
  assert.deepEqual(chicosDelDia("2026-09-29", {}, { "2026-09-29": { nota: "x", m: ["k1"] } }), { m: ["k1"] });
});

titulo("Las actividades de los chicos");
const EVS = [
  { id: "b", titulo: "Básquet", fecha: "2026-09-29", hora: "18:00", semanal: true, excepto: ["2026-10-13"] },
  { id: "p", titulo: "Psicóloga", fecha: "2026-10-01", hora: "10:00" },
  { id: "k", titulo: "Kung fu", fecha: "2026-09-29", hora: "09:00", semanal: true, hasta: "2026-10-06" },
  { id: "roto", titulo: "sin fecha" },
];
prueba("una semanal aparece el mismo día de cada semana desde su fecha", () => {
  assert.deepEqual(eventosDelDia("2026-10-06", EVS).map((e) => e.id), ["k", "b"]);
  assert.deepEqual(eventosDelDia("2026-09-22", EVS), []);            // antes de empezar
  assert.deepEqual(eventosDelDia("2026-10-07", EVS), []);            // otro día de la semana
});
prueba("se ordenan por hora, «este día no» la saca y «hasta» la termina", () => {
  assert.deepEqual(eventosDelDia("2026-10-13", EVS), []);
  assert.deepEqual(eventosDelDia("2026-10-20", EVS).map((e) => e.id), ["b"]);
});
prueba("una de una sola vez, sólo su día; y una sin fecha no rompe nada", () => {
  assert.deepEqual(eventosDelDia("2026-10-01", EVS).map((e) => e.id), ["p"]);
  assert.deepEqual(eventosDelDia("2026-10-08", EVS), []);
});

prueba("nucleo-51: una semanal con `dias` aparece esos días desde su fecha (el fútbol, tres veces por semana)", () => {
  const f = [{ id: "f", titulo: "Fútbol", fecha: "2026-11-23", semanal: true, dias: [1, 3, 5], excepto: ["2026-11-27"] }];
  const en = (d) => eventosDelDia(d, f).length;
  assert.deepEqual(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-30", "2026-12-02", "2026-12-04"].map(en), [1, 0, 1, 0, 0, 1, 1, 1]);
  assert.equal(en("2026-11-20"), 0, "antes de su fecha, no");
  assert.equal(textoDiasEvento(f[0]), "todos los lunes, miércoles y viernes");
  assert.deepEqual(diasDeEvento({ fecha: "2026-11-28", semanal: true }), [6], "sin `dias`, el de su fecha");
  assert.equal(textoDiasEvento({ fecha: "2026-11-28", semanal: true }), "todos los sábados");
  assert.deepEqual(diasDeEvento({ fecha: "2026-11-28", semanal: false, dias: [1] }), [6], "una de una vez no usa `dias`");
  assert.equal(textoDiasEvento({ fecha: "2026-11-28" }), "");
  assert.deepEqual(diasDeEvento({ fecha: "2026-11-23", semanal: true, dias: ["martes", 9, "x"] }), [2], "días raros no rompen");
  // la de siempre (básquet de un día) sigue igual
  assert.deepEqual(eventosDelDia("2026-10-06", EVS).map((e) => e.id), ["k", "b"]);
});

titulo("Las tareas que se repiten (nucleo-51)");
prueba("proximaVez: días, semanas y meses (fin de mes sin saltar al otro)", () => {
  assert.equal(proximaVez({ cada: 1, unidad: "dias" }, "2026-12-31"), "2027-01-01");
  assert.equal(proximaVez({ cada: 2, unidad: "semanas" }, "2026-11-23"), "2026-12-07");
  assert.equal(proximaVez({ cada: 1, unidad: "meses" }, "2026-01-31"), "2026-02-28");
  assert.equal(proximaVez({ cada: 1, unidad: "meses" }, "2028-01-31"), "2028-02-29");
  assert.equal(proximaVez({ cada: 3, unidad: "meses" }, "2026-11-30"), "2027-02-28");
  assert.equal(proximaVez({ cada: 12, unidad: "meses" }, "2026-11-23"), "2027-11-23");
  assert.equal(proximaVez(null, "2026-11-23"), null);
  assert.equal(proximaVez({ cada: 0, unidad: "dias" }, "2026-11-23"), null);
  assert.equal(proximaVez({ cada: 2, unidad: "años" }, "2026-11-23"), null);
  assert.equal(leerRepite({ cada: "3", unidad: "meses" }).cada, 3);
  assert.equal(leerRepite({ cada: 400, unidad: "dias" }), null);
});
prueba("textoRepite habla como Mauro", () => {
  assert.equal(textoRepite({ cada: 1, unidad: "dias" }), "todos los días");
  assert.equal(textoRepite({ cada: 1, unidad: "semanas" }), "todas las semanas");
  assert.equal(textoRepite({ cada: 1, unidad: "meses" }), "todos los meses");
  assert.equal(textoRepite({ cada: 3, unidad: "meses" }), "cada 3 meses");
  assert.equal(textoRepite(null), "");
});
prueba("tildar la que se repite NO la cierra: «Para cuándo» pasa a la próxima vez; la de siempre queda hecha", () => {
  assert.deepEqual(cuerpoHecha({ repite: { cada: 1, unidad: "semanas" }, limite: "2026-11-20" }, "yo", "2026-11-23"),
    { limite: "2026-11-30", ultimaVez: "2026-11-23", hechoPor: "yo" });
  assert.deepEqual(cuerpoHecha({ titulo: "x" }, "yo", "2026-11-23"), { hecho: true, hechoPor: "yo" });
  assert.equal(avisoHecha({ repite: { cada: 1, unidad: "semanas" } }, "2026-11-23"), "Hecha. Vuelve el 30/11.");
  assert.equal(avisoHecha({}, "2026-11-23"), "Hecha.");
  assert.deepEqual(cuerpoPendiente({ repite: { cada: 1, unidad: "meses" } }, "2026-11-23"), { limite: "2026-11-23" });
  assert.deepEqual(cuerpoPendiente({}, "2026-11-23"), { hecho: false });
});
prueba("la pizarra la ve tachada hasta que vuelve; después, pendiente otra vez", () => {
  const t = { repite: { cada: 1, unidad: "semanas" }, limite: "2026-11-30", ultimaVez: "2026-11-23" };
  assert.equal(hechaPorAhora(t, "2026-11-23"), true);
  assert.equal(hechaPorAhora(t, "2026-11-30"), false);
  assert.equal(hechaPorAhora({ ...t, ultimaVez: undefined }, "2026-11-23"), false, "con fecha futura pero nunca hecha: pendiente");
  assert.equal(hechaPorAhora({ hecho: true }, "2026-11-23"), true);
});
prueba("Hoy y el widget: el renglón de una que se repite lleva cuerpoHecha y deshacer la deja como estaba", () => {
  const tareas = [{ id: "m", titulo: "Limpiar filtro", alcance: "comun", tipo: "mantenimiento", repite: { cada: 1, unidad: "meses" }, limite: "2026-11-20", ultimaVez: "2026-10-20" },
    { id: "n", titulo: "Normal", alcance: "comun", tipo: "casa" }];
  const its = tareasComoItems(tareas, [], "yo", "2026-11-23");
  assert.deepEqual(its.find((i) => i.tareaId === "m").repite, { cada: 1, unidad: "meses" });
  const h = materializarHoy(its, "yo", "2026-11-23");
  const m = h.renglones.find((r) => r.accion.doc === "m"), n = h.renglones.find((r) => r.accion.doc === "n");
  assert.deepEqual(m.accion.campos, { limite: "2026-12-23", ultimaVez: "2026-11-23", hechoPor: "yo" });
  assert.deepEqual(m.accion.deshacer, { limite: "2026-11-20", ultimaVez: "2026-10-20", hechoPor: null });
  assert.deepEqual(n.accion.campos, { hecho: true, hechoPor: "yo" }, "la de siempre, igual que antes");
  // Los nombres de campo los acepta el widget (CAMPO_SEGURO de Hoy.kt)
  for (const k of [...Object.keys(m.accion.campos), ...Object.keys(m.accion.deshacer)]) assert.match(k, /^[A-Za-z_][A-Za-z0-9_]{0,60}$/);
  // Ya hecha: vuelve en un mes, fuera de los siete días del widget
  const despues = tareasComoItems([{ ...tareas[0], limite: "2026-12-23", ultimaVez: "2026-11-23" }], [], "yo", "2026-11-23");
  assert.equal(materializarHoy(despues, "yo", "2026-11-23").renglones.length, 0);
});
prueba("todo tilde de una tarea en la web pasa por cuerpoHecha (ninguno escribe `hecho: true` a mano)", () => {
  for (const f of ["app.js", "hoy.js", "pizarra.js"]) {
    const s = fs.readFileSync(new URL("./" + f, import.meta.url), "utf8");
    assert.doesNotMatch(s, /doc\(db, "tareas"[^)]*\), \{ hecho: true/, f);
  }
  assert.match(fs.readFileSync(new URL("./app.js", import.meta.url), "utf8"), /function hechaTarea\(id, por = E\.yo\.uid\)[\s\S]{0,200}cuerpoHecha\(/);
});

titulo("Lo cotidiano");
prueba("la lista de Mauro está entera", () => {
  const ids = COTIDIANAS.map((c) => c.id);
  for (const x of ["desayuno", "almuerzo", "merienda", "cena", "basura", "cuartos", "lavado", "doblado"]) assert.ok(ids.includes(x), x);
});
prueba("una observación sin tilde no cuenta como hecha", () => {
  assert.deepEqual(progresoDia({ desayuno: { hecho: true }, cena: { nota: "sólo fruta" }, almuerzo: { hecho: false, nota: "x" } }),
    { listos: 1, total: COTIDIANAS.length });
  assert.equal(progresoDia(undefined).listos, 0);
});

titulo("Quién se ocupa, y pedirle al otro");
prueba("«me ocupo yo» es un clic que pone o saca, sin tocar al otro", () => {
  assert.deepEqual(alternarEncargado({ encargados: ["f"] }, "m"), ["f", "m"]);
  assert.deepEqual(alternarEncargado({ encargados: ["f", "m"] }, "m"), ["f"]);
  assert.deepEqual(alternarEncargado({}, "m"), ["m"]);
});
prueba("un pedido es de uno al otro, y una tarea personal no se pide", () => {
  assert.throws(() => pedir({ alcance: "comun" }, "m", "m"));
  assert.throws(() => pedir({ alcance: "personal" }, "m", "f"));
  const p = pedir({ alcance: "comun" }, "m", "f", "¿podés?", 5);
  assert.deepEqual(p, { de: "m", a: "f", texto: "¿podés?", estado: "pendiente", enMs: 5 });
});
prueba("aceptar pasa la tarea: queda quien acepta y sale quien la pidió; devolver no cambia nada", () => {
  const t = { encargados: ["m", "x"], pedido: { de: "m", a: "f", estado: "pendiente" } };
  assert.deepEqual(responderPedido(t, "f", true).encargados, ["x", "f"]);
  assert.equal(responderPedido(t, "f", false).pedido.estado, "devuelto");
  assert.deepEqual(responderPedido(t, "f", false).encargados, ["m", "x"]);
});
prueba("sólo contesta el pedido aquel a quien se lo pidieron, y una sola vez", () => {
  const t = { pedido: { de: "m", a: "f", estado: "pendiente" } };
  assert.throws(() => responderPedido(t, "m", true));
  assert.throws(() => responderPedido({ pedido: { ...t.pedido, estado: "aceptado" } }, "f", true));
});
prueba("los pedidos para mí son los pendientes y sin hacer", () => {
  const ts = [{ id: 1, pedido: { a: "f", estado: "pendiente" } }, { id: 2, hecho: true, pedido: { a: "f", estado: "pendiente" } },
              { id: 3, pedido: { a: "f", estado: "aceptado" } }, { id: 4, pedido: { a: "m", estado: "pendiente" } }];
  assert.deepEqual(pedidosPara(ts, "f").map((t) => t.id), [1]);
});

titulo("La pizarra de la semana");
prueba("una meta sin terminar sigue la semana siguiente, marcada como de antes", () => {
  const ts = [{ id: "a", titulo: "A", meta: "2026-09-21" }, { id: "b", titulo: "B", meta: "2026-09-21", hecho: true },
              { id: "c", titulo: "C", meta: "2026-09-28" }, { id: "d", titulo: "D", meta: "2026-10-05" }, { id: "e", titulo: "E" }];
  const m = metasDeLaSemana(ts, "2026-09-28");
  assert.deepEqual(m.map((t) => t.id), ["a", "c"]);
  assert.equal(m[0].deAntes, true); assert.equal(m[1].deAntes, false);
});
prueba("las hechas de la semana quedan, abajo", () => {
  const m = metasDeLaSemana([{ id: "x", titulo: "A", meta: "2026-09-28", hecho: true }, { id: "y", titulo: "Z", meta: "2026-09-28" }], "2026-09-28");
  assert.deepEqual(m.map((t) => t.id), ["y", "x"]);
});

titulo("Mi agenda");
const IT = [{ clave: "f:1", titulo: "Uno" }, { clave: "f:2", titulo: "Dos" }, { clave: "cv:3", titulo: "Tres" },
            { clave: "f:4", titulo: "Hecha", hecho: true }, { clave: "f:5", titulo: "Fuera" }, { clave: "f:6", titulo: "Vieja" }];
prueba("sin día flota en hoy; con día va a su día y franja; lo hecho no aparece", () => {
  const ag = { "f:1": {}, "f:2": { dia: "2026-10-01", franja: "tarde" }, "cv:3": { dia: "2026-09-30", hora: "20:30" }, "f:4": { dia: "2026-09-29" } };
  const { dias } = ubicarEnSemana(IT, ag, "2026-09-29", "2026-09-28");
  assert.equal(dias["2026-09-29"].manana[0].clave, "f:1"); assert.equal(dias["2026-09-29"].manana[0].flota, true);
  assert.equal(dias["2026-10-01"].tarde[0].clave, "f:2");
  assert.equal(dias["2026-09-30"].noche[0].clave, "cv:3");
  assert.equal(Object.values(dias).flatMap((d) => [...d.manana, ...d.tarde, ...d.noche]).length, 3);
});
prueba("lo agendado para una semana anterior no se pierde: aparece como «de antes»", () => {
  const { atrasadas } = ubicarEnSemana(IT, { "f:6": { dia: "2026-09-20" } }, "2026-09-29", "2026-09-28");
  assert.deepEqual(atrasadas.map((x) => x.clave), ["f:6"]);
  const otra = ubicarEnSemana(IT, { "f:6": { dia: "2026-09-20" } }, "2026-09-29", "2026-10-05");
  assert.deepEqual(otra.atrasadas, []);
});
prueba("la franja sale de la hora si no se eligió", () => {
  assert.equal(franjaDe({ hora: "09:00" }), "manana"); assert.equal(franjaDe({ hora: "15:00" }), "tarde");
  assert.equal(franjaDe({ hora: "19:30" }), "noche"); assert.equal(franjaDe({ franja: "noche", hora: "09:00" }), "noche");
  assert.equal(franjaDe({}), "manana"); assert.equal(franjaDe({ franja: "cualquiera" }), "manana");
});

titulo("Los relojes: la tarea es una, los chicos van en paralelo");
prueba("estar con los chicos no ocupa el lugar del reloj de tarea", () => {
  const r = separarEnCurso([{ id: "c", estado: "en_curso", registro: "cuidado" }, { id: "t", estado: "en_curso", registro: "cronometro" },
                            { id: "v", estado: "finalizada" }]);
  assert.equal(r.tarea.id, "t"); assert.equal(r.cuidado.id, "c");
  assert.deepEqual(separarEnCurso([]), { tarea: null, cuidado: null });
});

titulo("El balance del tiempo (la regla del 29-sep)");
const h = (n) => n * 3600000;
const I = (uid, a, b, clase, ninos = 0) => ({ uid, desdeMs: h(a), hastaMs: h(b), clase, ninos });
prueba("semana de trabajo afuera: uno produce, el otro con los dos chicos → neutro, nadie gasta cupo", () => {
  const r = balanceTiempo({ uids: ["m", "f"], totalNinos: 2, intervalos: [I("m", 0, 100, "productivo"), I("f", 0, 100, "chicos", 2)] });
  assert.equal(r.por.m.carga, 100); assert.equal(r.por.f.carga, 100);
  assert.equal(r.por.m.liberado, 0); assert.equal(r.por.f.liberado, 0);
  assert.equal(r.masLiberado, null);
});
prueba("uno con los dos chicos y el otro SIN tarea productiva: al otro se le cuenta tiempo liberado", () => {
  const r = balanceTiempo({ uids: ["m", "f"], totalNinos: 2, intervalos: [I("f", 0, 5, "chicos", 2), I("m", 3, 5, "productivo")] });
  assert.equal(r.por.m.liberado, 3); assert.equal(r.por.m.carga, 2);
  assert.equal(r.masLiberado, "m"); assert.equal(r.diferencia, 3);
});
prueba("con UNO solo de los chicos no libera al otro: tiene que ser con los dos", () => {
  const r = balanceTiempo({ uids: ["m", "f"], totalNinos: 2, intervalos: [I("f", 0, 5, "chicos", 1)] });
  assert.equal(r.por.m.liberado, 0);
});
prueba("estar con los chicos mientras se hace otra cosa ya es carga, y no cuenta doble", () => {
  const r = balanceTiempo({ uids: ["m", "f"], totalNinos: 2, intervalos: [I("m", 0, 4, "chicos", 2), I("m", 1, 3, "productivo")] });
  assert.equal(r.por.m.carga, 4); assert.equal(r.por.m.productivo, 2); assert.equal(r.por.m.conChicos, 4);
});
prueba("el cupo se gasta en algo personal SIN los chicos; con los chicos no se gasta", () => {
  const r = balanceTiempo({ uids: ["m", "f"], totalNinos: 2, intervalos: [I("m", 0, 2, "libre"), I("f", 0, 2, "libre"), I("f", 0, 2, "chicos", 1)] });
  assert.equal(r.por.m.liberado, 2); assert.equal(r.por.f.liberado, 0); assert.equal(r.por.f.carga, 2);
});
prueba("sólo cuenta lo que cae en el rango pedido", () => {
  const r = balanceTiempo({ uids: ["m"], totalNinos: 2, intervalos: [I("m", 0, 10, "productivo")], desdeMs: h(8), hastaMs: h(20) });
  assert.equal(r.por.m.carga, 2);
});
prueba("sin chicos cargados, nadie libera a nadie por estar «con todos»", () => {
  const r = balanceTiempo({ uids: ["m", "f"], totalNinos: 0, intervalos: [I("f", 0, 5, "chicos", 0)] });
  assert.equal(r.por.m.liberado, 0);
});

titulo("Los acuerdos de tiempo (bloques)");
const B = { uid: "m", clase: "productivo", desde: "2026-10-06T08:00", hasta: "2026-10-10T20:00" };
prueba("antes es un acuerdo, durante está en curso, después espera a los dos", () => {
  assert.equal(estadoBloque(B, ["m", "f"], msDeLocal("2026-10-01T10:00")), "acordado");
  assert.equal(estadoBloque(B, ["m", "f"], msDeLocal("2026-10-07T10:00")), "en curso");
  assert.equal(estadoBloque(B, ["m", "f"], msDeLocal("2026-10-11T10:00")), "por confirmar");
  assert.equal(estadoBloque({ ...B, confirmaciones: { m: true } }, ["m", "f"], msDeLocal("2026-10-11T10:00")), "por confirmar");
  assert.equal(estadoBloque({ ...B, confirmaciones: { m: true, f: true } }, ["m", "f"], msDeLocal("2026-10-11T10:00")), "confirmado");
  assert.equal(estadoBloque({ ...B, confirmaciones: { m: true, f: false } }, ["m", "f"], msDeLocal("2026-10-11T10:00")), "no se cumplió");
  assert.equal(estadoBloque({ ...B, hasta: "2026-10-01T00:00" }, ["m"], 0), "mal cargado");
});
prueba("sólo un bloque confirmado entra al balance; a cada uno se le pide el suyo", () => {
  const ahora = msDeLocal("2026-10-11T10:00");
  const ivs = intervalosDe({ bloques: [B, { ...B, uid: "f", clase: "chicos", ninos: ["a", "b"], confirmaciones: { m: true, f: true } }], uids: ["m", "f"], ahoraMs: ahora });
  assert.equal(ivs.length, 1); assert.equal(ivs[0].uid, "f"); assert.equal(ivs[0].ninos, 2);
  assert.equal(bloquesPorConfirmar([B], "f", ["m", "f"], ahora).length, 1);
  assert.equal(bloquesPorConfirmar([{ ...B, confirmaciones: { f: true } }], "f", ["m", "f"], ahora).length, 0);
});
prueba("los relojes se traducen: cuidado → chicos, producción → productivo, personal → libre, casa → nada", () => {
  const ivs = intervalosDe({ ahoraMs: h(10), sesiones: [
    { uid: "m", registro: "cuidado", ninos: ["a", "b"], estado: "en_curso", inicioMs: h(8) },
    { uid: "m", tipo: "produccion", estado: "finalizada", inicioMs: h(1), finMs: h(3) },
    { uid: "m", tipo: "personal", estado: "finalizada", inicioMs: h(4), horas: 1 },
    { uid: "m", tipo: "casa", estado: "finalizada", inicioMs: h(5), horas: 1 }] });
  assert.deepEqual(ivs.map((i) => i.clase), ["chicos", "productivo", "libre"]);
  assert.equal(ivs[0].hastaMs, h(10)); assert.equal(ivs[0].ninos, 2); assert.equal(ivs[2].hastaMs, h(5));
});

titulo("La plata");
prueba("un movimiento sin monto, moneda, fecha o categoría no pasa, y la categoría tiene que ir con el tipo", () => {
  assert.deepEqual(validarMovimiento({ monto: 10, moneda: "BRL", fecha: "2026-09-29", categoria: "comida", tipo: "salio" }), []);
  assert.equal(validarMovimiento({ monto: 0, moneda: "EUR", fecha: "ayer", categoria: "x" }).length, 4);
  assert.equal(validarMovimiento({ monto: 5, moneda: "BRL", fecha: "2026-09-29", categoria: "ingreso", tipo: "salio" }).length, 1);
});
prueba("lo disponible es por moneda, y separa lo de mantenimiento, chicos y personal", () => {
  const d = disponible([
    { monto: 1000, moneda: "BRL", fecha: "2026-09-01", categoria: "ingreso" },
    { monto: 200, moneda: "BRL", fecha: "2026-09-02", categoria: "comida" },
    { monto: 50, moneda: "BRL", fecha: "2026-09-03", categoria: "actividades" },
    { monto: 30, moneda: "BRL", fecha: "2026-09-04", categoria: "personal" },
    { monto: 3000, moneda: "UYU", fecha: "2026-09-04", categoria: "ingreso" },
    { monto: 99, moneda: "EUR", fecha: "2026-09-04", categoria: "comida" },
    { monto: 10, moneda: "BRL", fecha: "2026-08-31", categoria: "comida" }], { desde: "2026-09-01" });
  assert.equal(d.BRL.saldo, 720); assert.equal(d.BRL.mantenimiento, 200); assert.equal(d.BRL.chicos, 50); assert.equal(d.BRL.personal, 30);
  assert.equal(d.UYU.saldo, 3000); assert.equal(d.EUR, undefined);
});
prueba("un pago automático pide confirmación pasado su día, una vez por mes", () => {
  const R = [{ id: "luz", titulo: "Luz", monto: 150, moneda: "BRL", dia: 10, categoria: "casa" }, { id: "net", dia: 30, monto: 1, moneda: "BRL" }];
  assert.deepEqual(automaticosPendientes(R, [], "2026-09-09").map((x) => x.id), []);
  assert.deepEqual(automaticosPendientes(R, [], "2026-09-10").map((x) => x.id), ["luz"]);
  assert.deepEqual(automaticosPendientes(R, [], "2026-09-28").map((x) => x.id), ["luz", "net"]);   // el 30 se pide el 28
  assert.deepEqual(automaticosPendientes(R, [{ automatico: "luz", fecha: "2026-09-10" }], "2026-09-12").map((x) => x.id), []);
  assert.deepEqual(automaticosPendientes([{ ...R[0], activo: false }], [], "2026-09-12"), []);
  assert.deepEqual(automaticosPendientes([{ ...R[0], saltados: ["2026-09"] }], [], "2026-09-12"), []);
});
prueba("lo que lee la IA se toma con desconfianza: lo que no entiende queda vacío", () => {
  const a = leerSugerencia('```json\n{"monto":"R$ 1.234,50","moneda":"brl","fecha":"2026-09-28","comercio":"Mercado","categoria":"comida"}\n```');
  assert.equal(a.monto, 1234.5); assert.equal(a.moneda, "BRL"); assert.equal(a.categoria, "comida");
  const b = leerSugerencia('{"monto":"doce","moneda":"EUR","fecha":"ayer","categoria":"vicios"}');
  assert.deepEqual([b.monto, b.moneda, b.fecha, b.categoria], ["", "", "", ""]);
  assert.equal(leerSugerencia("no pude leer la boleta"), null);
  assert.equal(leerSugerencia('{"monto":"12.50"}').monto, 12.5);
});
prueba("las categorías cubren el reparto: entro, mantenimiento, chicos y personal", () => {
  const r = new Set(Object.values(CATEGORIAS).map((c) => c.reparto));
  for (const x of ["entro", "mantenimiento", "chicos", "personal"]) assert.ok(r.has(x), x);
});

titulo("La auditoría");
prueba("encuentra relojes olvidados, gastos sin boleta, acuerdos sin confirmar y días vacíos", () => {
  const out = auditar({ hoy: "2026-09-29", uids: ["m", "f"], ahoraMs: msDeLocal("2026-10-11T10:00"),
    sesiones: [{ estado: "en_curso", inicioMs: msDeLocal("2026-10-10T08:00"), nombre: "Mauro" }, { estado: "finalizada", horas: 14, nombre: "Flor" },
               { registro: "cuidado", ninos: [], estado: "finalizada", horas: 1 }],
    movs: [{ categoria: "comida", monto: 5, detalle: "" }], bloques: [B], dias: { "2026-09-28": { hechos: { cena: { hecho: true } } } } });
  const temas = out.map((x) => x.tema);
  for (const t of ["relojes", "plata", "acuerdos", "cotidiano", "chicos"]) assert.ok(temas.includes(t), t);
  assert.ok(out.some((x) => /6 sin ninguna/.test(x.texto)));
});
prueba("con todo en orden no inventa nada", () => {
  const dias = {}; for (let i = 1; i <= 7; i++) dias[sumarDias("2026-09-29", -i)] = { hechos: { cena: { hecho: true } } };
  assert.deepEqual(auditar({ hoy: "2026-09-29", dias, movs: [{ categoria: "comida", comprobanteUrl: "x", detalle: "pan" }] }), []);
});

titulo("El globo de sugerencias");
prueba("va al mismo circuito de los sitios: reportes/, en estado nuevo, con tipo", () => {
  const src = fs.readFileSync("sugerir.js", "utf8");
  assert.ok(/F\.collection\(db, "reportes"\)/.test(src));
  assert.ok(/estado: "nuevo"/.test(src));
  assert.ok(/tipo: modo/.test(src));
});
prueba("la nota dice ANTES de mandar que contesta una IA, cuándo y qué viaja", () => {
  const src = fs.readFileSync("sugerir.js", "utf8");
  const nota = /class="gris nota-ia">([\s\S]*?)<\/p>/.exec(src)[1];
  for (const x of ["una IA", "cada mañana", "panel", "hasta un día", "tu nombre"]) assert.ok(nota.includes(x), x);
});
prueba("un pedido tiene urgencia y una falla gravedad, nunca al revés", () => {
  const src = fs.readFileSync("sugerir.js", "utf8");
  assert.ok(/pedido: \{[^}]*campo: "urgencia"/.test(src));
  assert.ok(/falla:  \{[^}]*campo: "gravedad"/.test(src));
});
prueba("el agente puede leer una tarea que no existe: su historial la lee antes de crearla", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  assert.ok(/esAgente\(\) && \(resource == null \|\| resource\.data\.alcance == 'comun'\)/.test(r));
});
prueba("un hijo de algo borrado en Casa Verde no aparece: se mira la rama entera", () => {
  assert.ok(/const borrada = \(a\) =>/.test(fs.readFileSync("app.js", "utf8")));
});
prueba("la regla de reportes exige que el uid sea el de quien escribe", () => {
  const b = /match \/reportes\/\{id\} \{([\s\S]*?)\n    \}/.exec(fs.readFileSync("firestore.rules", "utf8"))[1];
  assert.ok(/request\.resource\.data\.uid == request\.auth\.uid/.test(b));
  assert.ok(/estado == 'nuevo'/.test(b));
  assert.ok(!/allow (update|delete)/.test(b));
});

titulo("La pantalla, el HTML y las reglas");
const html = fs.readFileSync("index.html", "utf8");
const MODULOS = ["app.js", "agenda.js", "familia.js", "estado.js", "plata.js", "balance.js", "sugerir.js", "compras.js", "propone.js", "pizarra.js", "deseos.js", "lugares.js", "explorar.js"];
const app = MODULOS.map((f) => fs.readFileSync(f, "utf8")).join("\n");
const reglas = fs.readFileSync("firestore.rules", "utf8");
prueba("cada id que buscan las vistas existe en index.html", () => {
  const ids = [...app.matchAll(/\$\("([\w-]+)"\)/g)].map((m) => m[1]);
  // Un id puede nacer en el HTML, en una plantilla (id="x") o en un
  // createElement con Object.assign ({ id: "x" }).
  const faltan = [...new Set(ids)].filter((id) => !html.includes(`id="${id}"`) && !app.includes(`id="${id}"`) && !app.includes(`id: "${id}"`));
  assert.deepEqual(faltan, []);
});
prueba("los tipos del HTML, de las reglas y de nucleo.js son los mismos", () => {
  const delHtml = [...html.matchAll(/<option value="(\w+)">/g)].map((m) => m[1]).sort();
  const deReglas = /t in \[([^\]]+)\]/.exec(reglas)[1].match(/'(\w+)'/g).map((x) => x.slice(1, -1)).sort();
  assert.deepEqual(delHtml, Object.keys(TIPOS).sort());
  assert.deepEqual(deReglas, Object.keys(TIPOS).sort());
});
prueba("las reglas no traen un mail ni un UID real: el repositorio es público", () => {
  assert.ok(!/@[\w-]+\.\w/.test(reglas.replace(/\/\/.*$/gm, "")), "hay un mail");
  assert.ok(!/uid == '[A-Za-z0-9]{20,}'/.test(reglas), "hay un UID real");
});
prueba("el SDK es la misma versión que el de Casa Verde (si está al lado)", () => {
  const mio = /firebasejs\/([\d.]+)\//.exec(fs.readFileSync("firebase-init.js", "utf8"))[1];
  const cv = path.join("..", "casaverdecanas", "interno", "firebase-init.js");
  if (!fs.existsSync(cv)) { console.log("      (no está casaverdecanas al lado: no se compara)"); return; }
  assert.equal(mio, /firebasejs\/([\d.]+)\//.exec(fs.readFileSync(cv, "utf8"))[1]);
});
prueba("Casa Verde entra SÓLO por su conector, y sólo con lo que el conector ofrece (init-5)", () => {
  const init = fs.readFileSync("firebase-init.js", "utf8");
  assert.match(init, /export const CONECTOR = "conector-1\.js";/);
  const todos = fs.readdirSync(".").filter((f) => /\.(js|html)$/.test(f)).map((f) => [f, fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")]);
  for (const [f, t] of todos) {
    for (const interno of ["firebase-init.js", "actividades-core.js", "nucleo.js"]) {
      assert.ok(!t.includes("CASA_VERDE + \"" + interno), f + " importa " + interno + " de Casa Verde por adentro");
    }
  }
  assert.ok(!/CV\.mod\.(?:setDoc|updateDoc|addDoc|deleteDoc)|\bM\.(?:setDoc|updateDoc|addDoc|deleteDoc)/.test(fs.readFileSync("casaverde.js", "utf8")), "casaverde.js escribe allá sólo por el contrato");
  const usa = (k) => new Set(todos.flatMap(([, t]) => [...t.matchAll(new RegExp("CV\\." + k + "\\.(\\w+)", "g"))].map((m) => m[1])));
  const usaCore = usa("Core"), usaCV2 = usa("CV2"), usaDia = usa("Dia");
  // y también «const CV2 = CV.CV2; … CV2.algo»
  for (const [, t] of todos) if (/const CV2 = CV(?: && CV)?\.CV2/.test(t)) for (const m of t.matchAll(/\bCV2\.(\w+)/g)) usaCV2.add(m[1]);
  const cv = path.join("..", "casaverdecanas", "interno", "conector-1.js");
  if (!fs.existsSync(cv)) { console.log("      (no está casaverdecanas al lado: no se compara con su OFRECE)"); return; }
  const con = fs.readFileSync(cv, "utf8");
  const ofrece = (k) => JSON.parse(con.match(new RegExp(k + ": Object\\.freeze\\((\\[[^\\]]*\\])"))[1].replace(/'/g, '"'));
  for (const n of usaCore) assert.ok(ofrece("Core").includes(n), "Core." + n + " no está en el conector");
  for (const n of usaDia) assert.ok(ofrece("Dia").includes(n), "Dia." + n + " no está en el conector");
  const usaDet = usa("Detalle"); for (const n of usaDet) assert.ok(ofrece("Detalle").includes(n), "Detalle." + n + " no está en el conector"); assert.ok(usaDet.size >= 5);
  for (const g of ["Core", "CV2", "Dia", "Detalle"]) assert.match(init, new RegExp(`\\b${g}: c\\.${g}\\b`), "firebase-init.js no pasa el grupo " + g);
  assert.ok(usaDia.size >= 6);
  for (const n of usaCV2) assert.ok(ofrece("CV2").includes(n), "CV2." + n + " no está en el conector");
});
prueba("la dirección del servidor no está escrita en ninguna pantalla: va por servidor-1.js de datos (init-6)", () => {
  for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js") && x !== "pruebas.mjs"))
    assert.ok(!/netlify\.app/.test(fs.readFileSync(f, "utf8")), f + " tiene la dirección del servidor escrita");
  assert.match(fs.readFileSync("firebase-init.js", "utf8"), /SERVIDOR_COMUN = "https:\/\/maurogasta-crypto\.github\.io\/datos\/servidor-1\.js"/);
});
prueba("todo lo del SHELL del service worker existe", () => {
  const sw = fs.readFileSync("sw.js", "utf8");
  const shell = JSON.parse(/SHELL = (\[[^\]]+\])/.exec(sw)[1].replace(/'/g, '"'));
  for (const f of shell) if (f !== "./") assert.ok(fs.existsSync(f.split("?")[0]), f);
});
prueba("la app no escribe nada de Casa Verde por su cuenta: sólo por su núcleo, y la agenda de cada uno", () => {
  assert.ok(!/CV\.mod\.(addDoc|setDoc|updateDoc|deleteDoc)/.test(app));
  // La única escritura propia es la agenda (`estado_usuario/{uid}.agenda`),
  // la misma que ordena la agenda de Casa Verde. Nada más.
  const escrituras = [...app.matchAll(/M\.(addDoc|setDoc|updateDoc|deleteDoc)\(([^;]*)/g)];
  assert.equal(escrituras.length, 1, "hay otra escritura directa a Casa Verde");
  assert.ok(/estado_usuario/.test(escrituras[0][2]) && /agenda:/.test(escrituras[0][2]));
});
prueba("cada colección que usa la app tiene su regla (deny por defecto)", () => {
  const usadas = new Set([...app.matchAll(/F\.(?:doc|collection)\(db, "(\w+)"/g)].map((m) => m[1]));
  for (const c of usadas) assert.ok(new RegExp(`match /${c}/`).test(reglas), c);
});
prueba("la lista de los chicos no está escrita en el código: vive en la base", () => {
  // Sin nombrarlos acá: este archivo también es público. Lo que se busca es
  // una lista de chicos escrita a mano, con nombre, en cualquier archivo.
  const todo = app + html + fs.readFileSync("nucleo.js", "utf8");
  assert.ok(!/ninos\s*[:=]\s*\[\s*\{[^\]]*nombre\s*:\s*["'`]/.test(todo));
});
prueba("todos los módulos que carga la app están en el SHELL del service worker", () => {
  const sw = fs.readFileSync("sw.js", "utf8");
  for (const f of MODULOS.concat(["nucleo.js", "firebase-init.js"])) assert.ok(sw.includes(`"${f}`), f);
});

titulo("Lo que pidió Mauro el 30-sep (nucleo-4 · app-8)");
prueba("cada comida tiene su vajilla al lado, y cuenta en el día", () => {
  for (const c of ["desayuno", "almuerzo", "merienda", "cena"]) {
    const v = COTIDIANAS.find((x) => x.junto === c);
    assert.ok(v && v.grupo === "comidas", c);
  }
  assert.equal(progresoDia({ "cena-vajilla": { hecho: true } }).listos, 1);
});
prueba("las cotidianas propias se suman en orden; las rotas o las que pisan una de siempre, no", () => {
  const l = cotidianasDe({ b: { nombre: "Regar", grupo: "casa", orden: 2 }, a: { nombre: "Perro", grupo: "casa", orden: 1 },
    x: { nombre: "", grupo: "casa" }, y: { nombre: "Otra", grupo: "cualquiera" }, cena: { nombre: "Pisada", grupo: "comidas" } });
  assert.deepEqual(l.filter((c) => c.propia).map((c) => c.id), ["a", "b"]);
  assert.equal(l.find((c) => c.id === "cena").nombre, "Cena");
  assert.equal(cotidianasDe(undefined).length, COTIDIANAS.length);
  assert.deepEqual(progresoDia({ a: { hecho: true } }, l), { listos: 1, total: COTIDIANAS.length + 2 });
});
prueba("la lista de compras: lo que falta primero, cuenta lo que falta, ignora lo roto", () => {
  const ls = listasDeCompras({ listas: {
    f: { nombre: "Ferretería", orden: 2, items: { t: { texto: "tornillos", hecho: true }, c: { texto: "cinta", orden: 5 } } },
    s: { nombre: "Súper", orden: 1, items: { v: { texto: "  " }, l: { texto: "leche", orden: 1 }, p: { texto: "pan", orden: 2 } } },
    roto: { items: {} } } });
  assert.deepEqual(ls.map((l) => l.id), ["s", "f"]);
  assert.deepEqual(ls[0].items.map((i) => i.texto), ["leche", "pan"]);
  assert.deepEqual(ls[1].items.map((i) => i.texto), ["cinta", "tornillos"]);
  assert.equal(ls[1].faltan, 1);
  assert.deepEqual(listasDeCompras(undefined), []);
});
prueba("el color del proyecto lo heredan las de adentro, salvo que tengan el suyo; sin ciclos", () => {
  const [rojo, azul] = [COLORES_TAREA[0], COLORES_TAREA[5]];
  const porId = { p: { id: "p", color: rojo }, h: { id: "h", parentId: "p" }, n: { id: "n", parentId: "h", color: azul },
    raro: { id: "raro", color: "javascript:alert(1)" }, c1: { id: "c1", parentId: "c2" }, c2: { id: "c2", parentId: "c1" } };
  assert.equal(colorHeredado(porId.h, porId), rojo);
  assert.equal(colorHeredado(porId.n, porId), azul);
  assert.equal(colorHeredado(porId.raro, porId), null);
  assert.equal(colorHeredado(porId.c1, porId), null);
});
prueba("dos ids nuevos en el mismo milisegundo no chocan", () => {
  assert.notEqual(idNuevo("c", 5), idNuevo("c", 5));
});
prueba("no se pueden agregar chicos desde la app, y ya no hay reloj «Estoy con…» (app-31)", () => {
  const fam = fs.readFileSync("familia.js", "utf8");
  assert.ok(!/data-form-nino/.test(fam));
  assert.ok(!/data-con=/.test(app) && !/registro: "cuidado"/.test(app), "el tiempo con los chicos sale del calendario");
});
prueba("modo súper: pasillos en su orden, lo tildado NO se mueve, sin pasillo al final", () => {
  const [l] = listasDeCompras({ listas: { m: { nombre: "Macro", orden: 1,
    secciones: { s2: { nombre: "Almacén", orden: 2 }, s1: { nombre: "Lácteos", orden: 1 }, vacia: { nombre: "Bebidas", orden: 3 }, rota: { orden: 4 } },
    items: { a: { texto: "Leche", seccion: "s1", orden: 1, hecho: true }, b: { texto: "Huevo", seccion: "s1", orden: 2 },
      c: { texto: "Yerba", seccion: "s2", orden: 1, nota: "la de siempre" }, d: { texto: "Pilas", orden: 9 }, e: { texto: "Té", seccion: "borrada", orden: 3 } } } } });
  assert.deepEqual(l.secciones.map((x) => x.nombre), ["Lácteos", "Almacén", "Bebidas"]);
  const r = recorridoDeCompra(l);
  assert.deepEqual(r.map((g) => g.nombre), ["Lácteos", "Almacén", "Otras cosas"]);
  assert.deepEqual(r[0].items.map((i) => i.texto), ["Leche", "Huevo"]);
  assert.equal(r[1].items[0].nota, "la de siempre");
  assert.deepEqual(r[2].items.map((i) => i.texto), ["Té", "Pilas"]);
  assert.equal(l.faltan, 4);
  const [sin] = listasDeCompras({ listas: { x: { nombre: "Ferretería", items: { a: { texto: "cinta" } } } } });
  assert.deepEqual(sin.secciones, []);
  assert.deepEqual(recorridoDeCompra(sin).map((g) => g.items.length), [1]);
});
prueba("las compras de Casa Verde (compras-7): por lugar, sin las hechas, tildadas por su motor y sin copia", async () => {
  if (!globalThis.document) globalThis.document = { addEventListener() {} };
  const { comprasDeCasaVerde } = await import("./compras.js");
  // El motor de mentira hace lo mismo que Core.itemsDeCompra de Casa Verde (core-3).
  const Core = {
    itemsDeCompra: (it) => { const l = String(it.detalle || "").split("\n").map((x) => x.trim()).filter(Boolean); return l.length ? l : (it.esCompra && it.titulo ? [it.titulo.trim()] : []); },
    compradosDe: (it) => it.comprados || []
  };
  const g = comprasDeCasaVerde([
    { id: "a", esCompra: true, titulo: "bicarbonato" },
    { id: "b", esCompra: true, titulo: "Súper", proveedor: "super", detalle: "Pan\nHarina", comprados: ["Pan"] },
    { id: "c", titulo: "Pintar" },
    { id: "d", esCompra: true, titulo: "placa", proveedor: "casol" },
    { id: "e", esCompra: true, titulo: "ya está", hecho: true }
  ], Core);
  assert.deepEqual(g.map((x) => x.lugar), ["casol", "super", ""], "los lugares en orden; sin definir, al final");
  assert.deepEqual(g[1].acts[0].comprados, [true, false]);
  assert.deepEqual(g[2].acts[0].items, ["bicarbonato"], "una compra con sólo el título es una cosa");
  assert.deepEqual(comprasDeCasaVerde([{ id: "a", esCompra: true, titulo: "x" }], null), [], "sin Casa Verde, nada");
  const c = fs.readFileSync("compras.js", "utf8");
  assert.match(c, /CV\.Core\.tildarCompra\(actId, txt, c\.checked\)/, "se tilda por el motor de Casa Verde");
  assert.doesNotMatch(c, /arrayUnion|arrayRemove|"actividades"/, "Timón no escribe la actividad de Casa Verde por su cuenta");
  assert.match(c, /function comprasDeCasaVerde\(acts = E\.cvActs/, "lee lo que ya escucha: ni una lectura más");
});
prueba("el modo súper destilda sin borrar y pide la pantalla encendida sin depender de ella", () => {
  const c = fs.readFileSync("compras.js", "utf8");
  assert.ok(/\[i\.id, \{ hecho: false \}\]/.test(c));
  assert.ok(/wakeLock/.test(c) && /catch \{ despierta = null; \}/.test(c));
});
prueba("de a dos (compras-3): el enlace abre la lista en modo súper y dice quién tildó", async () => {
  const c = fs.readFileSync("compras.js", "utf8");
  assert.ok(/\?super=\$\{encodeURIComponent\(id\)\}/.test(c));
  assert.ok(/nombreDe\(it\.por\)/.test(c) && /it\.por !== E\.yo\.uid/.test(c));
  assert.ok(/params\.get\("super"\)/.test(app) && /abrirSuper\(/.test(app));
  assert.ok(/history\.replaceState\(null, "", location\.pathname\)/.test(app));
});
prueba("la lista de compras vive en familia/, que ya tiene su regla", () => {
  assert.ok(/F\.doc\(db, "familia", "compras"\)/.test(app));
  assert.ok(/match \/familia\//.test(reglas));
});

titulo("Todos juntos y las salidas en días (nucleo-6)");
const L = (t) => msDeLocal("2026-10-06T" + t);
const M = (uid, clase, d, h, extra = {}) => ({ uid, clase, desde: "2026-10-06T" + d, hasta: "2026-10-06T" + h, ...extra });
const bal = (marcas, sesiones = [], opc = {}) => balanceTiempo({ uids: ["m", "f"], totalNinos: 2,
  intervalos: [...intervalosDe({ sesiones }), ...intervalosDeMarcas(marcas)], ...opc });
const S = (uid, unidad, fecha, extra = {}) => ({ id: uid + unidad + fecha + (extra.franja || ""), ...marcaDeSalida({ uid, unidad, fecha, marcadoPor: uid, ...extra }) });
const U = ["m", "f"];
prueba("«todos juntos» lo marque quien lo marque es ½ y ½, y nadie libera", () => {
  const s = [{ uid: "m", registro: "cuidado", juntos: true, tipo: "ninos", ninos: ["a", "b"], estado: "finalizada", inicioMs: L("10:00"), finMs: L("14:00") }];
  const r = bal([], s);
  assert.equal(r.por.m.carga, 2); assert.equal(r.por.f.carga, 2);
  assert.equal(r.por.m.liberado + r.por.f.liberado, 0);
});
prueba("si los dos marcan «todos juntos» a la vez, no se cuenta dos veces", () => {
  const x = (uid) => ({ uid, registro: "cuidado", juntos: true, estado: "finalizada", inicioMs: L("10:00"), finMs: L("14:00") });
  const r = bal([], [x("m"), x("f")]);
  assert.equal(r.por.m.carga, 2); assert.equal(r.por.f.carga, 2);
});
prueba("una noche vale ½ día, un día entero 1, un rato ¼", () => {
  assert.equal(UNIDADES_SALIDA.noche.vale, 0.5); assert.equal(UNIDADES_SALIDA.dia.vale, 1); assert.equal(UNIDADES_SALIDA.rato.vale, 0.25);
  const n = S("m", "noche", "2026-10-06");
  assert.equal(n.desde, "2026-10-06T20:00"); assert.equal(n.hasta, "2026-10-07T07:00", "la noche no marca la vuelta");
});
prueba("dos noches de uno equiparan un día entero del otro", () => {
  const r = saldoSalidas([S("m", "noche", "2026-10-06"), S("m", "noche", "2026-10-08"), S("f", "dia", "2026-10-10")], U);
  assert.equal(r.por.m.dias, 1); assert.equal(r.por.f.dias, 1); assert.equal(r.aFavor, null);
});
prueba("al que salió menos le queda la diferencia a favor", () => {
  const r = saldoSalidas([S("m", "noche", "2026-10-06"), S("m", "noche", "2026-10-08")], U);
  assert.equal(r.aFavor, "f"); assert.equal(r.diferencia, 1);
});
prueba("la misma noche marcada por los dos vale una vez; día entero y noche del mismo día, 1", () => {
  const a = { ...S("f", "noche", "2026-10-06"), id: "a", marcadoPor: "f" };
  const b = { ...S("f", "noche", "2026-10-06"), id: "b", marcadoPor: "m" };
  const r = saldoSalidas([a, b], U);
  assert.equal(r.por.f.dias, 0.5); assert.equal(r.por.f.salidas[0].marcadas, 2);
  assert.equal(saldoSalidas([S("f", "dia", "2026-10-06"), S("f", "noche", "2026-10-06")], U).por.f.dias, 1);
  assert.equal(saldoSalidas([S("f", "rato", "2026-10-06", { franja: "manana" }), S("f", "noche", "2026-10-06")], U).por.f.dias, 0.75, "un rato a la mañana y la noche son dos cosas");
});
prueba("salir juntos es neutro, aunque uno la haya marcado como propia", () => {
  const r = saldoSalidas([S("*", "noche", "2026-10-06"), S("m", "noche", "2026-10-06")], U);
  assert.equal(r.por.m.dias, 0); assert.equal(r.por.m.salidas[0].motivo, "salieron juntos");
});
prueba("si ese día los chicos no estaban, la salida no acumula", () => {
  const r = saldoSalidas([S("m", "noche", "2026-10-06"), S("m", "noche", "2026-10-07")], U, { conChicos: (d) => d !== "2026-10-06" });
  assert.equal(r.por.m.dias, 0.5);
});
prueba("sólo cuenta lo del período", () => {
  const r = saldoSalidas([S("m", "noche", "2026-09-30"), S("m", "noche", "2026-10-06")], U, { desde: "2026-10-01", hasta: "2026-11-01" });
  assert.equal(r.por.m.dias, 0.5);
});
prueba("de la agenda se deduce: desde las 20 es noche, 10 horas o más es un día, si no un rato", () => {
  assert.equal(unidadDe(M("m", "libre", "21:00", "23:00")), "noche");
  assert.equal(unidadDe({ desde: "2026-10-06T09:00", hasta: "2026-10-06T20:00" }), "dia");
  assert.equal(unidadDe(M("m", "libre", "10:00", "12:00")), "rato");
  assert.equal(unidadDe({ unidad: "dia", desde: "2026-10-06T10:00", hasta: "2026-10-06T11:00" }), "dia", "si vino escrita, manda");
});
prueba("al barrido de horas van el trabajo y los chicos de la agenda; lo libre se cuenta en días", () => {
  const r = bal([M("m", "productivo", "09:00", "17:00"), M("f", "libre", "09:00", "12:00")]);
  assert.equal(r.por.m.carga, 8); assert.equal(r.por.f.liberado, 0);
});
prueba("una marca rota no entra, y se dice por qué", () => {
  assert.deepEqual(validarMarca(M("m", "libre", "10:00", "12:00"), U), []);
  assert.ok(validarMarca(M("x", "libre", "10:00", "12:00"), U).length);
  assert.ok(validarMarca(M("m", "neutro", "10:00", "12:00"), U).length, "neutro es de los dos");
  assert.ok(validarMarca(M("m", "libre", "12:00", "10:00"), U).length);
  assert.ok(validarMarca({ ...M("m", "libre", "10:00", "12:00"), unidad: "semana" }, U).length);
  assert.deepEqual(validarMarca(S("*", "noche", "2026-10-06"), U), []);
});
prueba("avisa antes de guardar si esa persona ya tiene una marca que se pisa", () => {
  const ya = [{ id: "a", ...M("f", "libre", "20:00", "23:00") }, { id: "b", ...M("m", "libre", "20:00", "23:00") }];
  assert.deepEqual(marcasQueSePisan(M("f", "libre", "22:00", "23:30"), ya).map((x) => x.id), ["a"]);
  assert.deepEqual(marcasQueSePisan(M("f", "libre", "23:00", "23:30"), ya), []);
});
prueba("en la agenda la clase es obligatoria y cada una dice qué es para el balance", () => {
  assert.deepEqual(Object.keys(CLASES_ACTIVIDAD).sort(), ["ninos", "personal", "tarea", "trabajo"]);
  for (const c of Object.values(CLASES_ACTIVIDAD)) assert.ok(["productivo", "chicos", "libre"].includes(c.clase));
});
prueba("una marca nunca lleva el título de la actividad: lo garantiza la regla y no lo manda la agenda", () => {
  const bloque = /match \/marcas\/\{id\} \{[\s\S]*?\n    \}/.exec(reglas)[0];
  assert.ok(/hasOnly\(\[[^\]]*\]\)/.test(bloque));
  assert.ok(!/titulo/.test(/hasOnly\(\[[^\]]*\]\)/.exec(bloque)[0]));
  const ag = fs.readFileSync("agenda.js", "utf8");
  const marca = /const marca = \{[^}]*\}/.exec(ag)[0];
  assert.ok(!/titulo/.test(marca), "la marca de la agenda no lleva el título");
});
prueba("en la agenda no se guarda una actividad sin clase", () => {
  const ag = fs.readFileSync("agenda.js", "utf8");
  assert.ok(/if \(!CLASES_ACTIVIDAD\[tipo\]\) return aviso/.test(ag));
  assert.ok(/type="radio" name="tipo"[^>]*required/.test(ag));
});

titulo("nucleo-19 · app-19: las finanzas de la familia (tiempos:V9, 8-oct)");
const LUZ = { nombre: "Luz", categoria: "casa", monto: 3000, moneda: "UYU", cada: 1, mes: 1, pais: "UY" };
const PATENTE = { nombre: "Patente", categoria: "vehiculos", monto: 6000, moneda: "UYU", cada: 3, mes: 1, pais: "UY" };
const SEGURO = { nombre: "Seguro", categoria: "vehiculos", monto: 24000, moneda: "UYU", cada: 12, mes: 3 };
const LOCAL = { nombre: "Alquiler del local", categoria: "negocio_gasto", monto: 1000, moneda: "UYU", cada: 1, mes: 1 };
prueba("un concepto: nombre, de qué gasto, monto (0 = sin estimar), moneda, cada cuánto y desde qué mes", () => {
  assert.deepEqual(validarConcepto(LUZ), []);
  assert.deepEqual(validarConcepto({ ...LUZ, monto: 0 }), []);
  assert.ok(validarConcepto({ ...LUZ, monto: "" }).length);
  assert.ok(validarConcepto({ ...LUZ, categoria: "honorarios" }).length, "un ingreso no es un gasto del año");
  assert.ok(validarConcepto({ ...LUZ, cada: 5 }).length);
  assert.ok(validarConcepto({ ...LUZ, mes: 13 }).length);
  assert.ok(validarConcepto({ ...LUZ, moneda: "EUR" }).length);
  assert.ok(validarConcepto({ ...LUZ, total: -1 }).length);
});
prueba("vence: todos los meses, cada tres desde enero, una vez al año en marzo; y respeta desde/hasta y pausado", () => {
  assert.ok(vence(LUZ, "2026-10"));
  assert.deepEqual(["2026-01", "2026-02", "2026-04", "2026-10", "2026-11"].map((m) => vence(PATENTE, m)), [true, false, true, true, false]);
  assert.deepEqual(["2026-03", "2027-03", "2026-04"].map((m) => vence(SEGURO, m)), [true, true, false]);
  assert.ok(!vence({ ...LUZ, hasta: "2026-09" }, "2026-10"));
  assert.ok(!vence({ ...LUZ, desde: "2026-11" }, "2026-10"));
  assert.ok(!vence({ ...LUZ, activo: false }, "2026-10"));
});
prueba("el año: cada concepto cuesta monto × 12 / cada, y la reserva del mes es el año ÷ 12 SIN el negocio", () => {
  assert.equal(anualDe(LUZ), 36000); assert.equal(anualDe(PATENTE), 24000); assert.equal(anualDe(SEGURO), 24000);
  const p = presupuestoAnual({ a: LUZ, b: PATENTE, c: SEGURO, d: LOCAL, e: { ...LUZ, monto: 0 }, f: { ...LUZ, moneda: "BRL", monto: 100 } });
  assert.equal(p.UYU.total, 96000);
  assert.equal(p.UYU.enLibre, 84000, "los gastos del negocio ya salen de su neto");
  assert.equal(p.UYU.reservaMes, 7000);
  assert.equal(p.UYU.sinEstimar, 1);
  assert.equal(p.BRL.total, 1200, "cada moneda es un sistema aparte");
});
prueba("la planilla: qué se pagó cada mes, qué toca, y cuánto queda de una deuda", () => {
  const ESC = { nombre: "Deuda escuela", categoria: "chicos", monto: 5000, moneda: "UYU", cada: 1, mes: 1, total: 20000 };
  const movs = [{ fijo: "luz", monto: 2900, fecha: "2026-10-05" }, { fijo: "esc", monto: 5000, fecha: "2026-09-10" }, { fijo: "esc", monto: 5000, fecha: "2026-10-10" }];
  const f = fijosDeMeses({ luz: LUZ, esc: ESC, pat: PATENTE }, movs, ["2026-09", "2026-10", "2026-11"]);
  const luz = f.find((x) => x.id === "luz"), esc_ = f.find((x) => x.id === "esc"), pat = f.find((x) => x.id === "pat");
  assert.deepEqual(luz.celdas.map((c) => [c.toca, c.pagado]), [[true, 0], [true, 2900], [true, 0]]);
  assert.deepEqual(pat.celdas.map((c) => c.toca), [false, true, false]);
  assert.deepEqual(esc_.deuda, { total: 20000, queda: 10000 });
});
prueba("sumarMeses y diasDelMes cruzan el año y saben de febrero", () => {
  assert.equal(sumarMeses("2026-12", 1), "2027-01"); assert.equal(sumarMeses("2026-01", -1), "2025-12");
  assert.equal(diasDelMes("2026-02"), 28); assert.equal(diasDelMes("2028-02"), 29); assert.equal(diasDelMes("2026-10"), 31);
});
const MOVS_OCT = [
  { categoria: "honorarios", monto: 50000, moneda: "UYU", fecha: "2026-10-05", uid: "m" },
  { categoria: "honorarios", monto: 30000, moneda: "UYU", fecha: "2026-10-06", uid: "f" },
  { categoria: "negocio", monto: 13000, moneda: "UYU", fecha: "2026-10-30", uid: "m" },
  { categoria: "casa", monto: 2900, moneda: "UYU", fecha: "2026-10-05", uid: "m" },
  { categoria: "personal", monto: 4000, moneda: "UYU", fecha: "2026-10-12", uid: "f" },
  { categoria: "honorarios", monto: 99999, moneda: "UYU", fecha: "2026-09-30", uid: "m" },     // otro mes
];
prueba("el reparto: libre = entró − la reserva del año; mitad y mitad si las salidas están parejas", () => {
  const r = repartoDelMes({ movs: MOVS_OCT, conceptos: { a: LUZ, b: PATENTE, c: SEGURO, d: LOCAL }, mes: "2026-10", uids: ["m", "f"], salidas: { aFavor: null, diferencia: 0 } }).UYU;
  assert.equal(r.entro, 93000); assert.equal(r.reserva, 7000); assert.equal(r.libre, 86000);
  assert.equal(r.porPersona.m.parte, 43000); assert.equal(r.porPersona.f.parte, 43000);
  assert.equal(r.gastoReal, 2900, "lo gastado de verdad se muestra al lado, como control");
});
prueba("lo personal ya lo retiró: se descuenta de SU parte y no de la del otro", () => {
  const r = repartoDelMes({ movs: MOVS_OCT, conceptos: { a: LUZ }, mes: "2026-10", uids: ["m", "f"] }).UYU;
  assert.equal(r.porPersona.f.gastoPersonal, 4000); assert.equal(r.porPersona.f.queda, r.porPersona.f.parte - 4000);
  assert.equal(r.porPersona.m.gastoPersonal, 0);
});
prueba("salidas no equiparadas: quien salió de más le pasa al otro días × (libre ÷ días del mes)", () => {
  const r = repartoDelMes({ movs: MOVS_OCT, conceptos: { a: LUZ, b: PATENTE, c: SEGURO, d: LOCAL }, mes: "2026-10", uids: ["m", "f"], salidas: { aFavor: "f", diferencia: 1.5 } }).UYU;
  assert.equal(r.valorDia, Math.round(86000 / 31 * 100) / 100);
  assert.equal(r.compensa, Math.round(1.5 * r.valorDia * 100) / 100);
  assert.equal(r.aQuien, "f"); assert.equal(r.deQuien, "m");
  assert.equal(Math.round((r.porPersona.f.parte - r.porPersona.m.parte) * 100) / 100, Math.round(2 * r.compensa * 100) / 100);
  assert.equal(Math.round((r.porPersona.f.parte + r.porPersona.m.parte) * 100) / 100, 86000, "no se inventa ni se pierde plata");
});
prueba("la compensación nunca pasa la mitad de quien paga, y sin libre no hay nada que compensar", () => {
  const r = repartoDelMes({ movs: MOVS_OCT, conceptos: {}, mes: "2026-10", uids: ["m", "f"], salidas: { aFavor: "f", diferencia: 40 } }).UYU;
  assert.equal(r.porPersona.m.parte, 0);
  const s = repartoDelMes({ movs: [{ categoria: "casa", monto: 500, moneda: "UYU", fecha: "2026-10-01", uid: "m" }], conceptos: {}, mes: "2026-10", uids: ["m", "f"], salidas: { aFavor: "f", diferencia: 2 } }).UYU;
  assert.ok(s.libre < 0); assert.equal(s.compensa, 0); assert.equal(s.valorDia, 0);
});
prueba("sin gastos del año cargados, la reserva es lo gastado en la casa y los chicos, y se dice", () => {
  const r = repartoDelMes({ movs: MOVS_OCT, conceptos: {}, mes: "2026-10", uids: ["m", "f"] }).UYU;
  assert.equal(r.sinPresupuesto, true); assert.equal(r.reserva, 2900);
});
prueba("las monedas no se mezclan en el reparto", () => {
  const r = repartoDelMes({ movs: [...MOVS_OCT, { categoria: "ingreso", monto: 100, moneda: "BRL", fecha: "2026-10-02", uid: "m" }], conceptos: { a: LUZ }, mes: "2026-10", uids: ["m", "f"] });
  assert.equal(r.BRL.entro, 100); assert.equal(r.UYU.entro, 93000);
});
prueba("toda la noche afuera vale un día; la noche que vuelve sigue valiendo ½", () => {
  assert.equal(UNIDADES_SALIDA.toda.vale, 1); assert.equal(UNIDADES_SALIDA.noche.vale, 0.5);
  const t = marcaDeSalida({ uid: "m", unidad: "toda", fecha: "2026-10-10", marcadoPor: "m" });
  assert.equal(t.desde, "2026-10-10T20:00"); assert.equal(t.hasta, "2026-10-11T12:00"); assert.deepEqual(validarMarca(t, ["m"]), []);
  const r = saldoSalidas([{ ...t, id: "x" }], ["m", "f"]);
  assert.equal(r.por.m.dias, 1);
});
prueba("las categorías nuevas: honorarios y neto del negocio entran; vehículos e impuestos son mantenimiento; el negocio no resta", () => {
  assert.equal(CATEGORIAS.honorarios.tipo, "entro"); assert.equal(CATEGORIAS.negocio.tipo, "entro");
  assert.equal(CATEGORIAS.vehiculos.reparto, "mantenimiento"); assert.equal(CATEGORIAS.impuestos.reparto, "mantenimiento");
  assert.equal(CATEGORIAS.negocio_gasto.reparto, "negocio");
  const d = disponible([{ categoria: "negocio_gasto", monto: 10, moneda: "UYU", fecha: "2026-10-01" }]);
  assert.equal(d.UYU.negocio, 10); assert.equal(d.UYU.mantenimiento, 0);
});
prueba("la pantalla: el presupuesto y los repartos van en familia/ (mapas), el pago de un fijo es un movimiento con `fijo`", () => {
  const fz = fs.readFileSync("finanzas.js", "utf8"), app = fs.readFileSync("app.js", "utf8"), sw = fs.readFileSync("sw.js", "utf8");
  assert.match(fz, /F\.doc\(db, "familia", "presupuesto"\),\s*\{ conceptos: \{ \[id\]: datos \}/);
  assert.match(fz, /F\.doc\(db, "familia", "repartos"\)/);
  assert.match(fz, /fijo: id, automatico: null, comprobanteUrl,\s*origen: comprobanteUrl \? "foto" : "fijo"/);
  assert.ok(!/F\.(collection|doc)\(db, "(?!familia|movimientos)/.test(fz), "finanzas.js no escribe en otra colección");
  assert.match(app, /F\.doc\(db, "familia", "presupuesto"\)/); assert.match(sw, /"finanzas\.js"/);
});
prueba("las reglas de movimientos ya aceptan el pago de un fijo (monto > 0, moneda, categoría, fecha)", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const mv = /match \/movimientos\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  assert.ok(!/hasOnly/.test(mv), "un campo nuevo (`fijo`) no lo rechaza la regla");
  assert.match(r, /match \/familia\/\{doc\} \{\s*allow read, create, update: if esPersona\(\) \|\| esAgente\(\);/);
});

prueba("reglas v12: el buzón de avisos es de su dueño, lo crea sólo el agente con forma fija, y sólo se marca leído", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const b = /match \/avisos\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  assert.match(b, /allow read, delete: if \(esPersona\(\) \|\| tieneCasa\(\)\) && resource\.data\.uid == request\.auth\.uid;/);
  assert.match(b, /affectedKeys\(\)\.hasOnly\(\['leido'\]\)/);
  assert.match(b, /allow create: if esAgente\(\)\s*&& request\.resource\.data\.keys\(\)\.hasOnly\(\['uid', 'sitio', 'tema', 'texto', 'creadoEn', 'leido', 'aparato'\]\)/);
  assert.match(b, /aparato\.split\('\[\|\]'\)\[0\] == request\.resource\.data\.uid/, "v30: el teléfono es de esa misma persona");
  assert.ok(!/allow create: if esPersona/.test(b), "una persona no se crea avisos");
});

titulo("compras-4: la lista compartida sin cuenta (reglas v13)");
prueba("el token: 22 letras url-seguras, al azar, nunca dos iguales", () => {
  const ts = new Set(Array.from({ length: 200 }, () => tokenNuevo()));
  assert.equal(ts.size, 200);
  for (const t of ts) assert.match(t, /^[A-Za-z0-9_-]{22}$/);
  assert.equal(tokenNuevo(() => new Uint8Array(22)), "A".repeat(22));
});
prueba("una lista compartida se lee de su documento, y mientras no llegó se ve vacía (nunca lo viejo)", () => {
  const doc = { listas: { m: { nombre: "Macro", orden: 1, secciones: { s1: { nombre: "Lácteos", orden: 1 } },
    compartida: { token: "T".repeat(22) }, items: { viejo: { texto: "no debería verse" } } } } };
  const [sin] = listasDeCompras(doc);
  assert.deepEqual(sin.items, []);
  assert.deepEqual(sin.compartida, { token: "T".repeat(22), vence: 0, cargada: false });
  const [con] = listasDeCompras(doc, { ["T".repeat(22)]: { vence: { toMillis: () => 1234 },
    items: { a: { texto: "Leche", seccion: "s1", hecho: true, porNombre: "Ana" } } } });
  assert.deepEqual(con.items.map((i) => [i.texto, i.porNombre]), [["Leche", "Ana"]]);
  assert.equal(con.compartida.vence, 1234);
  assert.deepEqual(con.secciones.map((x) => x.nombre), ["Lácteos"]);
  assert.equal(listasDeCompras({ listas: { x: { nombre: "Común", items: {} } } })[0].compartida, null);
});
prueba("al compartir se copia nombre, pasillos y cosas, y vence en 48 h", () => {
  const d = documentoCompartido({ id: "m", nombre: "Macro", secciones: { s: {} }, items: { a: { texto: "x" } } }, "u1", 1000);
  assert.deepEqual(Object.keys(d).sort(), ["creadoPor", "items", "lista", "nombre", "secciones", "venceMs"]);
  assert.equal(d.venceMs, 1000 + 48 * 3600000);
  assert.equal(HORAS_COMPARTIDA, 48);
});
prueba("reglas v13: sin sesión, sólo con el token y antes de que venza; nunca listar; sólo cambiar las cosas", () => {
  const b = /match \/compartidas\/\{token\} \{([\s\S]*?)\n    \}/.exec(reglas)[1];
  assert.match(b, /allow get: if token\.size\(\) >= 20\s*&& \(esPersona\(\) \|\| esAgente\(\) \|\| request\.time < resource\.data\.vence \|\| suLista\(\)\);/);
  assert.match(b, /allow list: if esPersona\(\) \|\| esAgente\(\);/);
  assert.match(b, /allow update: if request\.time < resource\.data\.vence\s*&& request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(\['items', 'actualizadoEn'\]\)/);
  assert.match(b, /duration\.value\(8, 'd'\)/);
  assert.match(b, /allow delete: if esPersona\(\) \|\| suLista\(\);/);
  assert.ok(!/allow (read|write)/.test(b), "nada de read o write en bloque: get y list van separados");
});
prueba("la página pública escribe sólo items y actualizadoEn, y no baja Casa Verde", () => {
  const l = fs.readFileSync("lista.js", "utf8");
  for (const m of l.matchAll(/updateDoc\(ref, \{([^}]*)\}/g))
    for (const k of m[1].match(/\[[^\]]+\]|\b\w+(?=:)/g)) assert.ok(/items|actualizadoEn|^\[k \+/.test(k), "escribe " + k);
  assert.match(l, /const k = "items\." \+ c\.dataset\.item;/);
  assert.match(l, /cargar\(\{ casaVerde: false \}\)/);
  assert.ok(!/setDoc|deleteDoc/.test(l));
  assert.match(fs.readFileSync("lista.html", "utf8"), /<meta name="robots" content="noindex">/);
  assert.ok(!/"lista\.(html|js)/.test(fs.readFileSync("sw.js", "utf8").split("\n").find((x) => x.startsWith("const SHELL"))));
  assert.match(fs.readFileSync("sw.js", "utf8"), /searchParams\.has\("c"\)\) return;/);
});
prueba("Tiempos: mientras está compartida, las cosas se escriben en el documento compartido", () => {
  const c = fs.readFileSync("compras.js", "utf8");
  assert.match(c, /if \(!l\.compartida\) return guardar/);
  assert.ok(!/guardar\(\{ \[lid\]/.test(c), "tildar/sacar no van directo a familia");
  // primero se crea el compartido, después se muda: si falla, no se pierde nada
  assert.ok(c.indexOf("await F.setDoc(refC(token)") < c.indexOf("items: F.deleteField() } }"));
});

titulo("nucleo-22 · sugerir-16: pedirle a la IA cualquier cosa (10-oct)");
const CH = [{ id: "n1", nombre: "Ána" }, { id: "n2", nombre: "Bruno" }];
prueba("lo acordado cada semana es una tabla con una columna por persona (familia-4)", () => {
  const fa = fs.readFileSync("familia.js", "utf8");
  const f = fa.slice(fa.indexOf("function acordado()"), fa.indexOf("function listaNinos()"));
  assert.match(f, /<table class="acordado"><thead><tr><th><\/th>\$\{ps\.map\(\(p\) => `<th>\$\{esc\(p\.nombre\)\}<\/th>`/);
  assert.match(f, /data-patron="\$\{w\}\|\$\{esc\(p\.id\)\}\|\$\{esc\(n\.id\)\}"/);
});

titulo("nucleo-24 · plata-7 · sugerir-18: cuentas y consultas (tiempos:V11, 10-oct)");
const CTAS = cuentasDe({ cuentas: { gf: { nombre: "General Flores", clase: "lugar", orden: 1 }, dgf: { nombre: "Depósito", padre: "gf" },
  sf: { nombre: "Santa Fe", clase: "lugar", orden: 2, tareaId: "tSF" }, dsf: { nombre: "Depósito", padre: "sf" }, hx: { nombre: "Hilux", clase: "vehiculo", orden: 3 },
  rota: { nombre: "Huérfana", padre: "nada" }, vieja: { nombre: "Vieja", baja: true }, raro: { nombre: "X", clase: "nave" } } });
prueba("las cuentas: cada lugar con sus partes abajo; la de baja no se ofrece; padre roto = cuenta propia", () => {
  assert.deepEqual(CTAS.filter((c) => ["gf", "dgf", "sf", "dsf", "hx"].includes(c.id)).map((c) => c.ruta),
    ["General Flores", "General Flores › Depósito", "Santa Fe", "Santa Fe › Depósito", "Hilux"]);
  assert.ok(!CTAS.some((c) => c.id === "vieja"));
  assert.equal(CTAS.find((c) => c.id === "rota").nivel, 0);
  assert.equal(CTAS.find((c) => c.id === "raro").clase, "proyecto");
  assert.deepEqual([...idsDeCuenta(CTAS, "gf")].sort(), ["dgf", "gf"]);
});
prueba("una cuenta se encuentra por lo dicho; si es ambigua, ninguna", () => {
  assert.equal(cuentaPorNombre(CTAS, "general flores"), "gf");
  assert.equal(cuentaPorNombre(CTAS, "el depósito de General Flores"), "dgf");
  assert.equal(cuentaPorNombre(CTAS, "santa fe deposito"), "dsf");
  assert.equal(cuentaPorNombre(CTAS, "la Hilux"), "hx");
  assert.equal(cuentaPorNombre(CTAS, "depósito"), null);
  assert.equal(cuentaPorNombre(CTAS, "pisquito"), null);
});
prueba("el balance: por moneda y categoría, nunca mezcla monedas, y dice lo que falta", () => {
  const movs = [{ monto: 1000, moneda: "UYU", fecha: "2026-09-03", categoria: "materiales", cuenta: "dgf" },
    { monto: 500, moneda: "USD", fecha: "2026-09-10", categoria: "alquileres", cuenta: "gf", comprobanteUrl: "x" },
    { monto: 200, moneda: "UYU", fecha: "2026-11-01", categoria: "jornales", cuenta: "gf" },
    { monto: 9, moneda: "UYU", fecha: "2026-09-01", categoria: "comida" }, { monto: 7, moneda: "ARS", fecha: "2026-09-01", categoria: "materiales", cuenta: "gf" }];
  const b = balanceDe(movs, { cuentas: idsDeCuenta(CTAS, "gf"), desde: "2026-09-01", hasta: "2026-11-30" });
  assert.deepEqual(b.porMoneda.UYU, { entro: 0, salio: 1200, saldo: -1200, porCategoria: { materiales: -1000, jornales: -200 } });
  assert.deepEqual(b.porMoneda.USD, { entro: 500, salio: 0, saldo: 500, porCategoria: { alquileres: 500 } });
  assert.ok(!b.porMoneda.ARS, "una moneda que no está no entra");
  assert.deepEqual(b.faltan, ["2 gasto(s) sin boleta", "sin ningún registro en 2026-10"]);
  assert.equal(balanceDe(movs, { cuentas: new Set(["dgf"]) }).lista.length, 1);
  assert.equal(balanceDe(movs, { categorias: ["comida"] }).lista.length, 1);
});
prueba("las actividades de un chico: las suyas y las de los dos; las de mi agenda con los chicos", () => {
  const n = [{ id: "a", nombre: "A" }, { id: "b", nombre: "B" }];
  const ev = [{ titulo: "Natación", fecha: "2026-10-12", semanal: true, ninos: ["a"] }, { titulo: "Cumple", fecha: "2026-10-13", ninos: [] },
    { titulo: "Fútbol", fecha: "2026-10-14", ninos: ["b"] }, { titulo: "Plaza", fecha: "2026-10-15", ninos: ["a", "b"] }];
  const r = actividadesDeChicos({ eventos: ev, actividades: { x: { dia: "2026-10-13", tipo: "ninos", titulo: "Parque", desde: "2026-10-13T17:00" } },
    ninos: n, desde: "2026-10-12", hasta: "2026-10-19", nino: "a" });
  assert.deepEqual(r.map((x) => [x.dia, x.titulo, x.de]), [["2026-10-12", "Natación", "A"], ["2026-10-13", "Cumple", "los dos"],
    ["2026-10-13", "Parque", "con vos"], ["2026-10-15", "Plaza", "los dos"], ["2026-10-19", "Natación", "A"]]);
});
prueba("las horas por cuenta salen de la tarea raíz de la cuenta", () => {
  const tareas = [{ id: "tSF" }, { id: "t1", parentId: "tSF" }, { id: "t2" }];
  const ses = [{ uid: "u", horas: 2, tareaId: "t1", inicioMs: Date.parse("2026-10-02T12:00") }, { uid: "u", horas: 1, tareaId: "t2", inicioMs: Date.parse("2026-10-02T12:00") },
    { uid: "v", horas: 3, tareaId: "tSF", inicioMs: Date.parse("2026-09-02T12:00") }];
  const h = horasPorCuenta(ses, tareas, CTAS, { desde: "2026-10-01", hasta: "2026-10-31" });
  assert.equal(h.total, 3); assert.deepEqual(h.porCuenta, { sf: 2, "": 1 });
  assert.equal(horasPorCuenta(ses, tareas, CTAS, { cuenta: "sf" }).total, 5);
});

titulo("nucleo-25 · plata-8 · sugerir-19: el cierre del mes y el análisis de Claude");
prueba("el cierre: cerrado si los números son los mismos, «cambio» si algo entró o salió después", () => {
  const movs = [{ monto: 1000, moneda: "UYU", fecha: "2026-09-03", categoria: "materiales", cuenta: "dgf" },
    { monto: 500, moneda: "USD", fecha: "2026-09-10", categoria: "alquileres", cuenta: "gf" }, { monto: 9, moneda: "UYU", fecha: "2026-10-01", categoria: "materiales", cuenta: "gf" }];
  const b = balanceDelMes(movs, CTAS, "gf", "2026-09");
  assert.equal(b.lista.length, 2, "el lugar suma su depósito, sólo ese mes");
  assert.equal(balanceDelMes(movs, CTAS, "dgf", "2026-09").lista.length, 1, "el depósito, solo");
  const g = { firma: firmaBalance(b) };
  assert.equal(estadoCierre(null, b), "abierto");
  assert.equal(estadoCierre(g, b), "cerrado");
  assert.equal(estadoCierre(g, balanceDelMes([...movs, { monto: 1, moneda: "UYU", fecha: "2026-09-20", categoria: "jornales", cuenta: "gf" }], CTAS, "gf", "2026-09")), "cambio");
  assert.equal(estadoCierre(g, balanceDelMes([...movs, { monto: 1, moneda: "UYU", fecha: "2026-11-20", categoria: "jornales", cuenta: "gf" }], CTAS, "gf", "2026-09")), "cerrado", "otro mes no lo toca");
});
prueba("cerrar escribe familia/cierres con la firma; el análisis va a reportes con `analisis` y vuelve como propuesta «analisis»", () => {
  const pl = fs.readFileSync("plata.js", "utf8"), sg = fs.readFileSync("sugerir.js", "utf8"), pr = fs.readFileSync("propone.js", "utf8");
  assert.match(pl, /F\.doc\(db, "familia", "cierres"\), \{ cierres: \{ \[id\]: \{ \[mes\]: \{ firma: firmaBalance\(bal\)/);
  assert.match(sg, /\.\.\.\(c\.analisis \? \{ analisis: c\.analisis \} : \{\}\)/);
  assert.match(pr, /CLASES_PROPONE = \["agenda", "consulta", "analisis", "deseo"\]/);
  assert.match(pr, /decidir\(b\.dataset\.propLeido, "aprobada"\)/);
  assert.match(app, /F\.where\("clase", "==", "analisis"\)/);
  // la regla de propuestas deja leído = aprobada, y la de reportes no limita los campos
  assert.match(reglas, /request\.resource\.data\.estado in \['aprobada', 'descartada'\]/);
});

titulo("nucleo-26 · finanzas-2: el ajuste trimestral (tiempos:V11, 10-oct)");
const CONC = { luz: { nombre: "UTE", monto: 3000, moneda: "UYU", categoria: "casa", cada: 1, mes: 1 },
  pat: { nombre: "Patente Hilux", monto: 9000, moneda: "UYU", categoria: "vehiculos", cada: 6, mes: 11 },
  neg: { nombre: "Contador CV", monto: 400, moneda: "USD", categoria: "negocio_gasto", cada: 1, mes: 1 },
  seg: { nombre: "Seguro", monto: 0, moneda: "USD", categoria: "vehiculos", cada: 12, mes: 3 }, off: { nombre: "Viejo", monto: 99, moneda: "UYU", categoria: "casa", cada: 1, mes: 1, activo: false } };
const MV = [{ monto: 3200, moneda: "UYU", fecha: "2026-10-05", categoria: "casa", fijo: "luz" }, { monto: 3400, moneda: "UYU", fecha: "2026-11-05", categoria: "casa", fijo: "luz" },
  { monto: 50000, moneda: "UYU", fecha: "2026-10-10", categoria: "trabajos" }, { monto: 1500, moneda: "UYU", fecha: "2026-10-12", categoria: "comida", comercio: "Macro" },
  { monto: 1600, moneda: "UYU", fecha: "2026-09-12", categoria: "comida", comercio: "macro" }, { monto: 1700, moneda: "UYU", fecha: "2026-08-12", categoria: "comida", comercio: "Macro " },
  { monto: 7, moneda: "UYU", fecha: "2027-01-02", categoria: "comida", comercio: "Macro" }];
prueba("los trimestres: cuál es, sus meses, y el de antes y el de después", () => {
  assert.equal(trimestreDe("2026-10"), "2026-T4"); assert.equal(trimestreDe("2026-03"), "2026-T1");
  assert.deepEqual(mesesDelTrimestre("2026-T2"), ["2026-04", "2026-05", "2026-06"]);
  assert.equal(sumarTrimestres("2026-T4", 1), "2027-T1"); assert.equal(sumarTrimestres("2026-T1", -1), "2025-T4");
});
prueba("el ajuste: neto, fijos y otros por moneda; costo de funcionamiento = el Año ÷ 4, sin los gastos del negocio", () => {
  const a = ajusteTrimestral({ conceptos: CONC, movs: MV, trimestre: "2026-T4", hoyMes: "2026-12" });
  assert.deepEqual(a.porMoneda.UYU, { entro: 50000, fijos: 6600, variables: 1500, salio: 8100, neto: 41900, costoEstimado: 13500, netoContraCosto: 36500 });
  assert.equal(a.porMoneda.USD.costoEstimado, 0, "el contador del negocio ya sale del neto de Casa Verde");
  const ute = a.conceptos.find((c) => c.id === "luz");
  assert.deepEqual([ute.vencen, ute.pagos, ute.estimado, ute.real, ute.porVez, ute.sugerido], [3, 2, 9000, 6600, 3300, 3300]);
  assert.ok(!a.conceptos.some((c) => c.id === "off"), "lo pausado no cuenta");
  assert.ok(a.faltan.some((f) => /UTE.*2026-12/.test(f)) && a.faltan.some((f) => /Patente Hilux.*2026-11/.test(f)));
  assert.ok(a.faltan.some((f) => /sin monto estimado/.test(f)));
  // lo que todavía no venció no falta
  assert.ok(!ajusteTrimestral({ conceptos: CONC, movs: MV, trimestre: "2026-T4", hoyMes: "2026-11" }).faltan.some((f) => /2026-12/.test(f)));
});
prueba("se repite y no es fijo: 3 meses de los últimos 6, sin mayúsculas ni espacios; lo que ya es concepto no", () => {
  assert.deepEqual(posiblesFijos(MV, CONC, "2026-12").map((x) => [x.nombre, x.meses, x.porMes]), [["Macro", 3, 1600]]);
  assert.deepEqual(posiblesFijos(MV, { ...CONC, m: { nombre: "MACRO" } }, "2026-12"), []);
  assert.deepEqual(posiblesFijos(MV, CONC, "2026-09"), [], "antes de octubre son sólo 2 meses");
});
prueba("la firma del trimestre cambia si cambia un pago o el monto de un fijo", () => {
  const f = (c, m) => firmaTrimestre(ajusteTrimestral({ conceptos: c, movs: m, trimestre: "2026-T4" }));
  const base = f(CONC, MV);
  assert.equal(base, f(CONC, MV));
  assert.notEqual(base, f({ ...CONC, luz: { ...CONC.luz, monto: 3300 } }, MV));
  assert.notEqual(base, f(CONC, [...MV, { monto: 1, moneda: "UYU", fecha: "2026-12-01", categoria: "comida" }]));
});
prueba("la pantalla del trimestre ajusta el Año con la sesión de quien toca, y confirma en familia/cierres", () => {
  const fi = fs.readFileSync("finanzas.js", "utf8"), pl = fs.readFileSync("plata.js", "utf8");
  assert.match(fi, /guardarConcepto\(id, \{ \.\.\.c, monto: Number\(b\.dataset\.monto\)/);
  assert.match(fi, /trimestres: \{ \[trimestre\]: \{ confirmado: \{ \[E\.yo\.uid\]: \{ firma/);
  assert.match(fi, /que: "trimestre"/);
  assert.match(pl, /trimestre: "Trimestre"/);
});

titulo("Los extractos de las cuentas (nucleo-27, reglas v14, tiempos:V12)");
const LX = [
  { id: "a", medio: "prex-mauro", fecha: "2026-07-24", moneda: "UYU", monto: 7478.61, sentido: "salio", desc: "MACROMERCADO", clase: "gasto", categoria: "comida", estado: "pendiente", uid: "m" },
  { id: "b", medio: "prex-mauro", fecha: "2026-07-21", moneda: "UYU", monto: 3238.03, sentido: "salio", desc: "UTE", clase: "gasto", categoria: "casa", cuenta: "santa-fe", estado: "registrado", uid: "m" },
  { id: "c", medio: "prex-mauro", fecha: "2026-07-29", moneda: "USD", monto: 506, sentido: "entro", desc: "CARGA ABITAB", clase: "interno", estado: "pendiente" },
  { id: "d", medio: "prex-mauro", fecha: "2026-09-17", moneda: "UYU", monto: 6000, sentido: "entro", desc: "CARGA", clase: "negocio", estado: "pendiente" },
  { id: "e", medio: "prex-mauro", fecha: "2026-07-21", moneda: "UYU", monto: 14491.28, sentido: "entro", desc: "DLOCAL", clase: "revisar", dudas: ["¿qué cobro es?"], estado: "pendiente" },
  { id: "f", medio: "prex-mauro", fecha: "2026-06-12", moneda: "UYU", monto: 5632, sentido: "entro", desc: "BPS", clase: "entrada", categoria: "ingreso", estado: "pendiente", uid: "m" },
  { id: "g", medio: "btg-flor", fecha: "2026-07-02", moneda: "BRL", monto: 80, sentido: "salio", desc: "X", clase: "gasto", categoria: "comida", estado: "excluido" },
  { id: "h", medio: "prex-mauro", fecha: "2026-07-02", moneda: "UYU", monto: 100, sentido: "salio", desc: "Y", clase: "gasto", categoria: "ingreso", estado: "pendiente" },
];
prueba("el id sale de la línea: mismo extracto, mismo id; dos iguales el mismo día se distinguen por orden", () => {
  const a = idExtracto("Prex Mauro", "2026-07-24", "UYU", 7478.61, "salio");
  assert.equal(a, "prex-mauro-20260724-uyu-747861-s");
  assert.equal(a, idExtracto("prex-mauro", "2026-07-24", "UYU", "7478.61", "salio"));
  assert.notEqual(a, idExtracto("prex-mauro", "2026-07-24", "UYU", 7478.61, "salio", 2));
  assert.notEqual(a, idExtracto("prex-mauro", "2026-07-24", "UYU", 7478.61, "entro"));
});
prueba("sólo se registra un gasto o una entrada pendiente, con la categoría que corresponde", () => {
  assert.deepEqual(faltaParaRegistrar(LX[0]), []);
  assert.deepEqual(faltaParaRegistrar(LX[5]), []);
  assert.ok(faltaParaRegistrar(LX[1]).length, "ya registrado");
  assert.ok(faltaParaRegistrar(LX[2]).length, "una carga no es un gasto");
  assert.ok(faltaParaRegistrar(LX[4]).length, "a revisar no se registra");
  assert.match(faltaParaRegistrar(LX[7]).join(), /categoría de gasto/);
  assert.match(faltaParaRegistrar({ ...LX[0], categoria: "" }).join(), /categoría/);
});
prueba("el movimiento que sale de una línea es válido y dice de qué línea vino", () => {
  const m = movimientoDeExtracto(LX[0], "otro");
  assert.deepEqual(validarMovimiento(m), []);
  assert.equal(m.uid, "m"); assert.equal(m.extracto, "a"); assert.equal(m.origen, "extracto"); assert.equal(m.tipo, "salio");
  assert.equal(movimientoDeExtracto(LX[5]).tipo, "entro");
  assert.equal(movimientoDeExtracto({ ...LX[0], uid: "" }, "yo").uid, "yo");
  assert.ok(!("cuenta" in movimientoDeExtracto(LX[0])));
  assert.equal(movimientoDeExtracto(LX[1]).cuenta, "santa-fe");
});
prueba("el resumen cuenta gastos y entradas por moneda; cargas, señas de Casa Verde y excluidas no; lo dudoso aparte", () => {
  const r = resumenExtractos(LX);
  assert.deepEqual(r.porMedio["prex-mauro"], { UYU: Math.round((5632 - 7478.61 - 3238.03 - 100) * 100) / 100 });
  assert.ok(!r.porMedio["btg-flor"], "la excluida no cuenta");
  assert.equal(r.porCategoria.comida.UYU, -7478.61);
  assert.equal(r.porClase.interno.USD, 506);
  assert.equal(r.porClase.negocio.UYU, 6000);
  assert.equal(r.revisar.length, 1); assert.equal(r.revisar[0].duda, "¿qué cobro es?");
  assert.ok(!r.porCategoria.ingreso || r.porCategoria.ingreso.UYU === 5632 - 100);
});
prueba("para el análisis, lo ya registrado no se cuenta dos veces; y se filtra por fechas y por medio", () => {
  const r = resumenExtractos(LX, { soloPendientes: true });
  assert.ok(!r.porCategoria.casa, "la UTE registrada ya está en los movimientos");
  assert.equal(resumenExtractos(LX, { desde: "2026-07-01", hasta: "2026-07-31" }).porMes["2026-06"], undefined);
  assert.equal(resumenExtractos(LX, { medio: "btg-flor" }).lineas, 0);
  assert.deepEqual(resumenExtractos(LX).meses, ["2026-06", "2026-07", "2026-09"]);
});
prueba("reglas v14: el agente carga y clasifica lo pendiente; lo del banco no se cambia; registra una persona", () => {
  const b = /match \/extractos\/\{id\} \{([\s\S]*?)\n    \}/.exec(reglas)[1];
  assert.match(b, /allow create: if esAgente\(\) && lineaBien\(\) && request\.resource\.data\.estado == 'pendiente'/);
  assert.match(b, /esAgente\(\) && resource\.data\.estado == 'pendiente' && request\.resource\.data\.estado == 'pendiente'/);
  const lista = /hasOnly\(\[([^\]]*)\]\)/.exec(b)[1];
  for (const k of ["monto", "moneda", "fecha", "medio", "sentido", "desc"]) assert.ok(!lista.includes("'" + k + "'"), k + " no se cambia");
  assert.match(b, /\['gasto', 'entrada', 'revisar', 'interno', 'negocio', 'devuelto'\]/);
  assert.deepEqual(Object.keys(CLASES_EXTRACTO).sort(), ["devuelto", "entrada", "gasto", "interno", "negocio", "revisar"]);
});
prueba("registrar escribe el movimiento con id fijo y la línea en el MISMO lote, de a 200", () => {
  const x = fs.readFileSync("extractos.js", "utf8");
  assert.match(x, /const movId = "x-" \+ l\.id/);
  assert.match(x, /b\.set\(F\.doc\(db, "movimientos", movId\)/);
  assert.match(x, /b\.update\(F\.doc\(db, "extractos", l\.id\), \{ estado: "registrado", movId/);
  assert.match(x, /i \+= 200/);
  assert.match(fs.readFileSync("plata.js", "utf8"), /extractos: "Extractos"/);
  assert.match(fs.readFileSync("app.js", "utf8"), /todo\("extractos", "extractos"\)/);
  assert.match(fs.readFileSync("sw.js", "utf8"), /"extractos\.js"/);
});

titulo("La economía centralizada (nucleo-28, tiempos:V13)");
const CU = cuentasDe({ cuentas: { gf: { nombre: "General Flores", clase: "lugar", orden: 1 }, gfd: { nombre: "Depósito", padre: "gf" },
  hx: { nombre: "Hilux", clase: "vehiculo", orden: 2 }, pq: { nombre: "Pisquito", clase: "vehiculo", orden: 3 }, cv: { nombre: "Casa Verde", clase: "lugar", orden: 4 } } });
const NI = [{ id: "k1", nombre: "Chico1" }, { id: "k2", nombre: "Chico2" }], PE = [{ id: "m", nombre: "Mauro" }, { id: "f", nombre: "Flor" }];
const EM = [
  { monto: 1000, moneda: "UYU", fecha: "2026-09-02", categoria: "materiales", cuenta: "gfd" },
  { monto: 500, moneda: "USD", fecha: "2026-09-03", categoria: "alquileres", cuenta: "gf" },
  { monto: 4000, moneda: "UYU", fecha: "2026-09-04", categoria: "combustible", cuenta: "hx" },
  { monto: 300, moneda: "UYU", fecha: "2026-09-05", categoria: "repuestos", cuenta: "pq" },
  { monto: 200, moneda: "UYU", fecha: "2026-09-06", categoria: "actividades", para: "k1" },
  { monto: 100, moneda: "UYU", fecha: "2026-09-06", categoria: "chicos" },
  { monto: 640, moneda: "UYU", fecha: "2026-09-07", categoria: "personal", uid: "m" },
  { monto: 900, moneda: "UYU", fecha: "2026-09-07", categoria: "comida", para: "f" },
  { monto: 2860, moneda: "UYU", fecha: "2026-09-08", categoria: "comida" },
  { monto: 150, moneda: "BRL", fecha: "2026-09-09", categoria: "materiales", cuenta: "cv" },
  { monto: 9999, moneda: "UYU", fecha: "2026-08-31", categoria: "comida" },
];
const ECO = economiaFamiliar({ movs: EM, cuentas: CU, ninos: NI, personas: PE, desde: "2026-09-01", hasta: "2026-09-30" });
const dst = (id) => ECO.destinos.find((d) => d.id === id);
prueba("cada gasto va a UN destino: el proyecto de su cuenta (el depósito suma a General Flores), el chico, la persona o la casa", () => {
  assert.deepEqual(dst("c:gf").porMoneda.UYU, { entro: 0, salio: 1000, neto: -1000, parte: 10 });
  assert.deepEqual(dst("c:gf").porMoneda.USD, { entro: 500, salio: 0, neto: 500, parte: 0 });
  assert.equal(dst("c:hx").porMoneda.UYU.salio, 4000);
  assert.equal(dst("c:pq").porMoneda.UYU.salio, 300);
  assert.equal(dst("n:k1").porMoneda.UYU.salio, 200);
  assert.equal(dst("n:*").porMoneda.UYU.salio, 100, "de chicos sin decir cuál");
  assert.equal(dst("p:m").porMoneda.UYU.salio, 640, "personal de quien pagó");
  assert.equal(dst("p:f").porMoneda.UYU.salio, 900, "para Flor");
  assert.equal(dst("casa").porMoneda.UYU.salio, 2860);
  assert.equal(dst("c:cv").porMoneda.BRL.parte, 100);
});
prueba("las partes de cada moneda suman 100; nada fuera del período; el total es uno solo", () => {
  const partes = ECO.destinos.reduce((a, d) => a + ((d.porMoneda.UYU || {}).parte || 0), 0);
  assert.ok(Math.abs(partes - 100) < 0.5, String(partes));
  assert.deepEqual(ECO.total.UYU, { entro: 0, salio: 10000 });
  assert.equal(ECO.destinos[0].id, "c:hx", "primero lo que más se lleva");
});
prueba("lo de los extractos sin registrar entra si ya tiene categoría, y se marca", () => {
  const p = pendientesComoMovs([{ id: "z", medio: "prex", fecha: "2026-09-10", moneda: "UYU", monto: 50, sentido: "salio", clase: "gasto", categoria: "combustible", cuenta: "hx", estado: "pendiente", uid: "m" },
    { id: "y", medio: "prex", fecha: "2026-09-10", moneda: "UYU", monto: 70, sentido: "salio", clase: "revisar", estado: "pendiente" },
    { id: "w", medio: "prex", fecha: "2026-09-10", moneda: "UYU", monto: 80, sentido: "salio", clase: "gasto", categoria: "comida", estado: "registrado" }]);
  assert.equal(p.length, 1); assert.equal(p[0].id, "x-z");
  const e = economiaFamiliar({ movs: [...EM, ...p], cuentas: CU, ninos: NI, personas: PE, desde: "2026-09-01", hasta: "2026-09-30" });
  assert.equal(e.sinRegistrar, 1); assert.equal(e.destinos.find((d) => d.id === "c:hx").porMoneda.UYU.salio, 4050);
});
prueba("el libro propio de un negocio: por moneda, entró, salió y neto, en el período", () => {
  const l = libroDeNegocio([{ tipo: "entro", moneda: "USD", monto: 390, fecha: "2026-08-14", categoria: "Reservas" },
    { tipo: "salio", moneda: "BRL", monto: 120, fecha: "2026-07-24", categoria: "Honorarios" },
    { tipo: "entro", moneda: "BRL", monto: 1000, fecha: "2026-07-30", categoria: "Reservas" }, { tipo: "x", moneda: "BRL", monto: 5, fecha: "2026-07-30" }],
    { desde: "2026-07-01", hasta: "2026-07-31" });
  assert.deepEqual(l.BRL, { entro: 1000, salio: 120, neto: 880, porCategoria: { Reservas: 1000, Honorarios: -120 } });
  assert.equal(l.USD, undefined);
});
prueba("Plata tiene Proyectos y lee el libro de Casa Verde SÓLO leyendo, con la sesión de Casa Verde", () => {
  const p = fs.readFileSync("proyectos.js", "utf8");
  assert.match(fs.readFileSync("plata.js", "utf8"), /proyectos: "Proyectos"/);
  assert.match(p, /M\.getDocs\(M\.collection\(M\.db, "movimientos"\)\)/);
  assert.ok(!/setDoc|addDoc|updateDoc|deleteDoc/.test(p), "proyectos.js no escribe");
  assert.match(fs.readFileSync("sw.js", "utf8"), /"proyectos\.js"/);
  assert.match(fs.readFileSync("extractos.js", "utf8"), /sel\("para"/);
});

titulo("La base de costo anual (nucleo-29)");
prueba("cada moneda se lleva a 12 meses con SUS meses medidos; un mes con pocas líneas no cuenta; las entradas aparte", () => {
  const M = [];
  for (const mes of ["2026-01", "2026-02", "2026-03"]) for (let i = 0; i < 3; i++) M.push({ monto: 100, moneda: "BRL", fecha: mes + "-1" + i, categoria: "comida" });
  M.push({ monto: 50, moneda: "BRL", fecha: "2025-06-10", categoria: "otros" });   // mes suelto: no es un mes medido
  for (let i = 0; i < 4; i++) M.push({ monto: 1000, moneda: "UYU", fecha: "2026-0" + (i + 1) + "-05", categoria: "casa" }, { monto: 10, moneda: "UYU", fecha: "2026-0" + (i + 1) + "-06", categoria: "casa" }, { monto: 10, moneda: "UYU", fecha: "2026-0" + (i + 1) + "-07", categoria: "comida" });
  M.push({ monto: 5000, moneda: "UYU", fecha: "2026-02-01", categoria: "ingreso" });
  const b = baseAnual(M, { hasta: "2026-05-31" });
  assert.equal(b.BRL.meses, 3); assert.equal(b.BRL.gastado, 900); assert.equal(b.BRL.porMes, 300); assert.equal(b.BRL.anual, 3600);
  assert.equal(b.UYU.meses, 4); assert.equal(b.UYU.anual, 12240); assert.equal(b.UYU.entro, 5000);
  assert.deepEqual(b.UYU.categorias.map((c) => c.categoria), ["casa", "comida"]);
  assert.equal(baseAnual(M, { hasta: "2026-02-28" }).BRL.meses, 2, "la ventana termina donde se pide");
});
prueba("el Año muestra lo que costó vivir un año, de lo registrado y de los extractos", () => {
  const f = fs.readFileSync("finanzas.js", "utf8");
  assert.match(f, /baseAnual\(\[\.\.\.\(E\.movs \|\| \[\]\), \.\.\.pendientesComoMovs\(E\.extractos\)\]/);
});

prueba("un concepto base (una categoría entera, de los extractos) cuenta en el Año pero no va a Fijos ni se reclama sin pago", () => {
  const C = { luz: { nombre: "Luz", categoria: "casa", moneda: "UYU", monto: 1000, cada: 1, mes: 1 },
    b: { nombre: "Súper (base)", categoria: "comida", moneda: "UYU", monto: 4000, cada: 1, mes: 10, base: true } };
  assert.equal(presupuestoAnual(C).UYU.total, 60000);
  assert.deepEqual(fijosDeMeses(C, [], ["2026-10"]).map((x) => x.id), ["luz"]);
  const a = ajusteTrimestral({ conceptos: C, movs: [], trimestre: "2026-T4", hoyMes: "2026-12" });
  assert.ok(!a.faltan.some((f) => /Súper/.test(f)), a.faltan.join());
  assert.ok(a.faltan.some((f) => /Luz/.test(f)));
});

prueba("el Año dice cuál es una estimación y desde cuándo rige", () => {
  const f = fs.readFileSync("finanzas.js", "utf8");
  assert.match(f, /c\.estimado \? " · ≈ estimado, a corregir"/);
  assert.match(f, /c\.desde \? " · desde "/);
});

titulo("La temporada y lo estimado contra lo real (nucleo-31, tiempos:V14)");
prueba("un concepto con temporada vale su monto de temporada en dic–feb y el otro el resto del año", () => {
  const agua = { nombre: "Agua", categoria: "casa", moneda: "BRL", monto: 150, cada: 1, mes: 10, temporada: { meses: [12, 1, 2], monto: 1750 } };
  assert.equal(montoDelMes(agua, 1), 1750); assert.equal(montoDelMes(agua, 6), 150);
  assert.equal(anualDe(agua), 1750 * 3 + 150 * 9);
  assert.equal(anualDe({ ...agua, temporada: null }), 1800);
  const t = ajusteTrimestral({ conceptos: { a: agua }, movs: [], trimestre: "2027-T1", hoyMes: "2027-01" });
  assert.equal(t.conceptos.find((c) => c.id === "a").estimado, 1750 * 2 + 150, "enero y febrero de temporada, marzo no");
});
prueba("estimado contra real: por categoría, lo más grande arriba, sin lo personal, y por proyecto", () => {
  const CU2 = cuentasDe({ cuentas: { sf: { nombre: "Santa Fe", orden: 1 }, hx: { nombre: "Hilux", clase: "vehiculo", orden: 2 } } });
  const C = { luz: { nombre: "Luz", categoria: "casa", moneda: "UYU", monto: 1000, cada: 1, mes: 1, cuenta: "sf" },
    pat: { nombre: "Patente", categoria: "vehiculos", moneda: "UYU", monto: 28000, cada: 12, mes: 1, cuenta: "hx", estimado: true },
    sup: { nombre: "Súper (base)", categoria: "comida", moneda: "UYU", monto: 4000, cada: 1, mes: 10, base: true },
    yo: { nombre: "Gustos", categoria: "personal", moneda: "UYU", monto: 999, cada: 1, mes: 1 } };
  const M = [];
  for (const mes of ["2026-07", "2026-08", "2026-09"]) M.push(
    { monto: 1200, moneda: "UYU", fecha: mes + "-05", categoria: "casa", cuenta: "sf" },
    { monto: 5000, moneda: "UYU", fecha: mes + "-06", categoria: "comida" },
    { monto: 300, moneda: "UYU", fecha: mes + "-07", categoria: "personal" });
  const e = estimadoVsReal({ conceptos: C, movs: M, cuentas: CU2, hasta: "2026-09-30" }).UYU;
  assert.deepEqual(e.filas.map((f) => f.categoria), ["comida", "vehiculos", "casa"], "sin personal, lo grande arriba");
  assert.equal(e.filas[0].estimado, 48000); assert.equal(e.filas[0].real, 60000); assert.equal(e.filas[0].diferencia, 12000);
  assert.equal(e.porVerificar, 2, "la patente estimada y la base del súper");
  const sf = estimadoVsReal({ conceptos: C, movs: M, cuentas: CU2, hasta: "2026-09-30", proyecto: "sf" }).UYU;
  assert.deepEqual(sf.filas.map((f) => [f.categoria, f.estimado, f.real]), [["casa", 12000, 14400]]);
});
prueba("Plata tiene Análisis; usar lo real sólo toca un concepto base y lo deja revisado", () => {
  const x = fs.readFileSync("cifras.js", "utf8");
  assert.match(fs.readFileSync("plata.js", "utf8"), /analisis: "Análisis"/);
  assert.match(x, /const puede = !proyecto && f\.real > 0/);
  assert.match(x, /c\.base && !c\.cuenta/);
  assert.match(x, /estimado: false/);
  assert.match(fs.readFileSync("sw.js", "utf8"), /"cifras\.js"/);
  assert.match(fs.readFileSync("finanzas.js", "utf8"), /temporada: f\.temporada\.value === ""/);
});

titulo("La cuenta que se propone sola (nucleo-32, tiempos:V14)");
const CU3 = cuentasDe({ cuentas: { sf: { nombre: "Santa Fe", orden: 1 }, cv: { nombre: "Casa Verde", pais: "BR", orden: 2 }, hx: { nombre: "Hilux", clase: "vehiculo", orden: 3 } } });
prueba("primero lo ya hecho: el mismo comercio con cuenta, la más usada", () => {
  const movs = [{ comercio: "UTE", cuenta: "sf" }, { comercio: "UTE", cuenta: "sf" }, { comercio: "ute", cuenta: "cv" }, { desc: "ANCAP PIEDRA DEL TORO", cuenta: "hx" }];
  const ute = cuentaSugerida({ comercio: "UTE" }, { movs, cuentas: CU3 });
  assert.equal(ute.cuenta, "sf", "dos a Santa Fe contra uno a Casa Verde"); assert.match(ute.porque, /2 gasto/);
  assert.equal(cuentaSugerida({ comercio: "TA TA 403" }, { movs: [{ comercio: "TA TA 318", cuenta: "sf" }], cuentas: CU3 }), null, "sin palabras que alcancen, no se adivina");
  const r = cuentaSugerida({ comercio: "Ancap Piedra del Toro" }, { movs, cuentas: CU3 });
  assert.equal(r.cuenta, "hx"); assert.match(r.porque, /1 gasto/);
});
prueba("después el Año: un concepto con proyecto que nombra al comercio", () => {
  const conceptos = { l: { nombre: "Luz Casa Verde (Celesc)", cuenta: "cv" }, x: { nombre: "Otra cosa", cuenta: "sf" } };
  const r = cuentaSugerida({ comercio: "CELESC DISTRIBUICAO S.A." }, { conceptos, cuentas: CU3 });
  assert.equal(r.cuenta, "cv"); assert.match(r.porque, /Celesc/);
});
prueba("por último lo que dijo la IA, sólo si la cuenta existe; si no, nada", () => {
  assert.equal(cuentaSugerida({ comercio: "Ferretería X", cuentaIA: "sf" }, { cuentas: CU3 }).cuenta, "sf");
  assert.equal(cuentaSugerida({ comercio: "Ferretería X", cuentaIA: "inventada" }, { cuentas: CU3 }), null);
  assert.equal(leerSugerencia('{"monto":"10","moneda":"UYU","cuenta":"hx"}', new Set(["hx"])).cuenta, "hx");
  assert.equal(leerSugerencia('{"monto":"10","moneda":"UYU","cuenta":"zz"}', new Set(["hx"])).cuenta, "");
});
prueba("la boleta pide la cuenta a la IA con la lista real, y el formulario dice por qué la propuso", () => {
  const p = fs.readFileSync("plata.js", "utf8");
  assert.match(p, /"cuenta": a qué lugar o vehículo va, una de \[\$\{lista\}\]/);
  assert.match(p, /cuentaSugerida\(\{ comercio: form\.datos\.comercio, cuentaIA \}/);
  assert.match(p, /Cuenta propuesta:/);
  assert.match(p, /if \(s && !form\.datos\.cuenta\)/, "no pisa una cuenta ya elegida");
});

// ── nucleo-33: los totales de Fijos y cómo vence cada uno (Florencia, 11-oct) ──
prueba("Fijos: el total mensual y el anual, por moneda, sin los base ni los pausados", () => {
  const C = {
    luz: { nombre: "Luz", moneda: "UYU", cada: 1, mes: 1, monto: 3000, categoria: "servicios" },
    pat: { nombre: "Patente", moneda: "UYU", cada: 12, mes: 3, monto: 24000, categoria: "vehiculo" },
    iptu: { nombre: "IPTU", moneda: "BRL", cada: 12, mes: 2, monto: 2000, categoria: "impuestos" },
    sup: { nombre: "Súper (base)", moneda: "UYU", cada: 1, mes: 1, monto: 50000, base: true, categoria: "comida" },
    viejo: { nombre: "Fiat", moneda: "UYU", cada: 12, mes: 1, monto: 9999, activo: false, categoria: "vehiculo" },
    nuevo: { nombre: "Seguro", moneda: "UYU", cada: 12, mes: 1, monto: 0, categoria: "vehiculo" },
  };
  const t = totalesFijos(C);
  assert.deepEqual(Object.keys(t).sort(), ["BRL", "UYU"], "cada moneda aparte");
  assert.equal(t.UYU.anual, 3000 * 12 + 24000);
  assert.equal(t.UYU.porMes, 5000);
  assert.equal(t.UYU.n, 3); assert.equal(t.UYU.sinEstimar, 1);
  assert.equal(t.BRL.porMes, 166.67);
});
prueba("Fijos: cada concepto dice si es mensual o se prorratea, y cuánto es por mes", () => {
  assert.deepEqual(comoVence({ cada: 1, mes: 1, monto: 3000 }), { mensual: true, texto: "mensual", porMes: 3000, anual: 36000 });
  const p = comoVence({ cada: 12, mes: 3, monto: 24000 });
  assert.equal(p.mensual, false); assert.equal(p.porMes, 2000); assert.match(p.texto, /una vez al año: prorrateado/);
  const tmp = comoVence({ cada: 1, mes: 1, monto: 150, temporada: { meses: [12, 1, 2], monto: 1500 } });
  assert.equal(tmp.mensual, false); assert.equal(tmp.anual, 150 * 9 + 1500 * 3); assert.match(tmp.texto, /temporada/);
  assert.equal(comoVence(null).texto, "");
});

// ── app-29: las sugerencias de Florencia (tiempos:A25 a A28, 11-oct) ──
prueba("A26: el reloj se ve sólo si algo corre, y «Estoy con…» vive en Chicos", () => {
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /\$\("crono"\)\.hidden = !\(E\.enCursoCV \|\| E\.enCursoFam\);/);
  assert.match(a, /\$\("cuidado"\)\.hidden = !E\.cuidado;/, "app-31: sólo uno viejo que quedó corriendo");
});
prueba("A25: la pantalla no se redibuja mientras el foco sigue en el mismo formulario", () => {
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /function esperarSalida\(el\)/);
  assert.match(a, /zona\.contains\(sig\)\) return esperarSalida\(sig\)/, "pasar al Guardar del mismo formulario no redibuja");
});
prueba("A25: el editor de una pieza cambia todo, y lo escrito sobrevive a un redibujado", () => {
  const g = fs.readFileSync("agenda.js", "utf8");
  const f = g.slice(g.indexOf("function editorPieza"), g.indexOf("async function guardarPieza"));
  for (const campo of ["titulo", "dia", "hi", "hf", "lugar", "tipo", "nota"]) assert.match(f, new RegExp(`name="${campo}"`), "falta " + campo);
  assert.match(f, /valorDe\(k, campo, x\)/, "lee del borrador");
  assert.match(g, /export async function reprogramarActividad\(id, \{ dia, hi, hf = "", titulo, lugar, tipo, nota \} = \{\}\)/);
  assert.match(g, /seguirBorrador\(fa, "nueva"\)/, "también la actividad nueva");
  assert.match(g, /seguirBorrador\(f, p\.clave\)/, "y cada pieza abierta");
});
prueba("A27: en Tareas el cuadro para agregar va arriba de todo, y abajo todo por categoría", () => {
  const h = fs.readFileSync("index.html", "utf8");
  assert.ok(h.indexOf('id="t-arriba"') < h.indexOf('id="v-ahora"') && h.indexOf('id="form-tarea"') < h.indexOf('id="v-ahora"'));
  assert.match(h, /id="nueva-dia"/, "se agenda en un día al crearla");
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /function pintarCategorias\(v\)/);
  assert.match(a, /"cat:" \+ TIPO_CASA_VERDE[\s\S]{0,80}clave: "g:cv", padre: cat/, "Casa Verde va adentro de Producción");
  assert.match(a, /\$\{!t\.hecho \? filaAgendar\("f:" \+ t\.id\) : ""\}/, "la tarea se agenda sin salir de la ficha");
  assert.match(a, /\$\{filaAgendar\("cv:" \+ a\.id\)\}/, "y la de Casa Verde también");
  assert.match(a, /data-a="titulo"/, "el título se edita en la ficha");
  assert.equal(TIPO_CASA_VERDE, "produccion");
});
prueba("A28: Fijos muestra los totales, dice cómo vence cada uno, y la foto se sube al guardar", () => {
  const f = fs.readFileSync("finanzas.js", "utf8");
  assert.match(f, /totalesFijos\(E\.conceptos\)/);
  assert.match(f, /comoVence\(f\)/);
  const enviar = f.slice(f.indexOf("fp.onsubmit"));
  assert.match(enviar, /CV\.CV2\.subirImagen\(pago\.archivo, "tiempos"\)/, "se sube al GUARDAR");
  const elegir = f.slice(f.indexOf("[data-foto-fijo]"), f.indexOf("fp.querySelector(\"[data-leer-fijo]\")"));
  assert.doesNotMatch(elegir, /subirImagen/, "nunca al elegirla");
  const pl = fs.readFileSync("plata.js", "utf8");
  assert.match(pl, /export async function leerGasto\(\{ file = null, texto = "" \} = \{\}\)/);
  assert.match(pl, /escudarNombres\(String\(texto \|\| ""\)/, "a la IA no le van los nombres de los chicos");
});

// ── familia-5 y agenda-12 (Mauro, 11-oct) ──
prueba("Chicos: un desplegable abierto sigue abierto después de tildar (se recuerda)", () => {
  const f = fs.readFileSync("familia.js", "utf8");
  assert.match(f, /data-recordar="acordado"\$\{abierto\("acordado"\)\}/);
  assert.match(f, /addEventListener\("toggle"/);
});
prueba("Agenda (agenda-13): las tres clases se ven, se arrastran y se editan IGUAL", () => {
  const g = fs.readFileSync("agenda.js", "utf8");
  const piezas = g.slice(g.indexOf("function piezasDelDia"), g.indexOf("function datosDePieza"));
  for (const c of ['clase: "tarea"', 'clase: "act"', 'clase: "chicos"']) assert.ok(piezas.includes(c), "falta " + c);
  const resumen = g.slice(g.indexOf("function pieza(p)"), g.indexOf("async function sacarPieza"));
  assert.match(resumen, /data-agarre=/, "toda pieza tiene su agarre");
  assert.match(resumen, /data-abrir=/, "toda pieza se abre con un toque");
  assert.match(resumen, /editorPieza\(p\)/, "y abre el MISMO editor");
  assert.doesNotMatch(g, /function pastilla\(|const formMover|data-tocar-ev/, "no quedan las tres formas viejas");
  const soltar = g.slice(g.indexOf("async function soltarEn"));
  assert.match(soltar, /p\.clase === "act"/); assert.match(soltar, /moverEvento\(e, p\.dia, dia, cambios\)/);
  assert.match(g, /se repite todas las semanas\. ¿Moverla sólo el/, "mover una que se repite pregunta: sólo ese día");
});

prueba("arrastrar: la hora se queda si cae en la franja; si no, la de arriba de esa franja", () => {
  assert.equal(horaEnFranja("10:30", "manana"), "10:30");
  assert.equal(horaEnFranja("10:30", "tarde"), HORA_DE_FRANJA.tarde);
  assert.equal(horaEnFranja("15:00", "noche"), "20:00");
  assert.equal(horaEnFranja("", "noche"), "", "sin hora sigue sin hora");
});
prueba("arrastrar: lo que tenía fin conserva lo que duraba, también si cruza la medianoche", () => {
  assert.equal(correrFin("15:00", "16:00", "09:00"), "10:00");
  assert.equal(correrFin("19:00", "20:30", "23:30"), "01:00");
  assert.equal(correrFin("21:00", "", "20:00"), "", "una noche sin vuelta sigue sin vuelta");
});

titulo("nucleo-35: cada uno organiza sus tareas (12-oct)");
const NODOS = [
  { clave: "f:a", padre: "cat:mantenimiento", cat: "cat:mantenimiento" },
  { clave: "f:b", padre: "f:a", cat: "cat:mantenimiento" },
  { clave: "f:c", padre: "cat:casa", cat: "cat:casa" },
  { clave: "g:1", padre: "cat:personal", cat: "cat:personal" },
];
prueba("sin nada guardado, cada cosa va donde va siempre", () => {
  const { padre, hijos } = arbolOrganizado(NODOS, {});
  assert.equal(padre["f:b"], "f:a"); assert.deepEqual(hijos["cat:mantenimiento"], ["f:a"]);
});
prueba("lo que uno ordena manda: una tarea adentro de un grupo propio, y el grupo adentro de un proyecto", () => {
  const { padre, hijos } = arbolOrganizado(NODOS, { "f:c": "g:1", "g:1": "f:a" });
  assert.equal(padre["f:c"], "g:1"); assert.equal(padre["g:1"], "f:a");
  assert.deepEqual(hijos["f:a"], ["f:b", "g:1"]);
});
prueba("un padre que ya no existe se ignora: la tarea vuelve a su lugar, no desaparece", () => {
  assert.equal(arbolOrganizado(NODOS, { "f:c": "g:borrado" }).padre["f:c"], "cat:casa");
  assert.equal(arbolOrganizado([{ clave: "f:x", padre: "f:hecha", cat: "cat:casa" }], {}).padre["f:x"], "cat:casa", "si el padre está hecho, cuelga de su categoría");
});
prueba("un círculo no se arma: nada queda adentro de sí mismo", () => {
  const { padre } = arbolOrganizado(NODOS, { "f:a": "f:b" });
  assert.equal(padre["f:a"], "cat:mantenimiento");
  assert.equal(puedeSoltar("f:a", "f:b", padre), false, "no adentro de su propia hija");
  assert.equal(puedeSoltar("f:a", "f:a", padre), false);
  assert.equal(puedeSoltar("f:c", "f:b", padre), true);
  assert.equal(puedeSoltar("f:b", "cat:personal", padre), true);
});

titulo("app-30: proyectos y tareas, a gusto de cada uno (12-oct)");
prueba("agregar una tarea es un botón que se despliega", () => {
  const h = fs.readFileSync("index.html", "utf8"), a = fs.readFileSync("app.js", "utf8");
  assert.match(h, /<form id="form-tarea"[^>]*\bhidden\b/, "el formulario arranca escondido");
  assert.match(h, /id="abrir-tarea"[^>]*>＋ Tarea</);
  assert.match(h, /id="cerrar-tarea"/);
  assert.match(a, /\$\("form-tarea"\)\.hidden = [^;]*!formTareaAbierto/);
});
prueba("el orden es PERSONAL: va a agendas/{uid} de quien lo toca, nunca a la tarea", () => {
  const a = fs.readFileSync("app.js", "utf8");
  const org = a.slice(a.indexOf("function organizar("), a.indexOf("function filaGrupo("));
  assert.match(org, /F\.doc\(db, "agendas", E\.yo\.uid\)/);
  assert.match(org, /organizar: \{ \[clave\]: valor \}/);
  assert.doesNotMatch(org, /"tareas"/, "ordenar no toca la tarea compartida");
});
prueba("arrastrar no deja soltar algo adentro de sí mismo, y usa el árbol de cada uno", () => {
  const a = fs.readFileSync("app.js", "utf8");
  const arr = a.slice(a.indexOf("function arrastrarOrg("), a.indexOf("function opcionesAdentro("));
  assert.match(arr, /puedeSoltar\(clave, z\.dataset\.destino, orgPadre\)/);
  assert.match(a, /arbolOrganizado\(nodos, E\.organizar \|\| \{\}\)/);
});
prueba("el «Adentro de» se agrupa por categoría, con sangría y los grupos propios", () => {
  const a = fs.readFileSync("app.js", "utf8");
  const op = a.slice(a.indexOf("function opcionesAdentro("), a.indexOf("/* ── TAREAS"));
  assert.match(op, /<optgroup label=/);
  assert.match(op, /📂/); assert.match(op, /📁/);
  assert.match(op, /!n\.grupo\.fijo/, "Casa Verde no se ofrece como padre: sus tareas viven en su base");
  assert.match(a, /sel\.innerHTML = opcionesAdentro\(\)/);
});
prueba("una tarea nueva dentro de un grupo propio no lleva padre: el grupo es sólo de quien la crea", () => {
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /const padreId = grupo \? null : elegido/);
  assert.match(a, /organizar\("f:" \+ r\.id, grupo\)/);
});

titulo("nucleo-36 / app-31: el reloj sólo en lo que se cobra; los chicos, del calendario (12-oct)");
prueba("una tarea lleva reloj si ella o su proyecto lo pide", () => {
  const p = { id: "p", reloj: true }, h = { id: "h", parentId: "p" }, n = { id: "n", parentId: "h" }, s = { id: "s" };
  const porId = { p, h, n, s };
  assert.equal(conReloj(n, porId), true);
  assert.equal(conReloj(s, porId), false);
  assert.equal(conReloj({ id: "x", parentId: "falta" }, porId), false);
});
prueba("los días con los chicos salen del calendario: lo acordado y los cambios de un día", () => {
  // 2026-10-12 es lunes (1). Lo acordado: lunes con A los dos chicos, martes con B uno.
  const patron = { "1": { A: ["n1", "n2"] }, "2": { B: ["n1"] } };
  const turnos = { "2026-10-13": { A: ["n2"] } };           // el martes, además, A tiene a uno
  const d = diasConChicos("2026-10-12", "2026-10-14", patron, turnos, 2);
  assert.deepEqual(d.A, { dias: 2, conTodos: 1 });
  assert.deepEqual(d.B, { dias: 1, conTodos: 0 });
});
prueba("las próximas actividades: una fecha por día, por hora", () => {
  const ev = [{ id: "b", titulo: "Odontólogo", fecha: "2026-10-14", hora: "19:00" }, { id: "a", titulo: "Psicóloga", fecha: "2026-10-14", hora: "16:00" },
    { id: "c", titulo: "Básquet", fecha: "2026-10-13", hora: "18:00", semanal: true }];
  const l = proximosPorDia("2026-10-12", ev, 14);
  assert.deepEqual(l.slice(0, 2).map(([d, es]) => [d, es.map((e) => e.id)]), [["2026-10-13", ["c"]], ["2026-10-14", ["a", "b"]]]);
  assert.equal(l.filter(([d]) => d === "2026-10-14").length, 1, "el 14 aparece una sola vez");
  assert.match(fs.readFileSync("familia.js", "utf8"), /proximosPorDia\(E\.hoy, E\.eventos, 14\)/);
});
prueba("sin reloj la tarea se tilda, y el reloj se marca en la ficha", () => {
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /const reloj = conReloj\(t, porId\)/);
  assert.match(a, /class="tilde"/);
  assert.match(a, /on\("reloj", \(\) => up\(\{ reloj: relojPropio \? null : true \}\)\)/);
});
prueba("el balance cuenta los chicos por el calendario, no por relojes ni bloques", () => {
  const b = fs.readFileSync("balance.js", "utf8");
  assert.match(b, /\.filter\(\(i\) => i\.clase !== "chicos" && i\.clase !== "juntos"\)/);
  assert.match(b, /diasConChicos\(r\.desde/);
});

titulo("app-32: el widget de la agenda abre Tiempos en la Agenda (12-oct)");
prueba("?solapa= abre esa solapa, sólo si existe, y se saca de la dirección", () => {
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /const solapaPedida = params\.get\("solapa"\);\s*if \(solapaPedida && SOLAPAS\.includes\(solapaPedida\)\) \{\s*history\.replaceState/);
  assert.match(a, /const SOLAPAS = \[[^\]]*"agenda"/);
});

titulo("agenda-14 / nucleo-37: un aviso desde el editor de la agenda (12-oct)");
prueba("la hora del aviso: cuánto antes, cruzando la medianoche, y sin hora a las 08:00", () => {
  assert.deepEqual(horaDelAviso("2026-10-14", "15:00", 30), { dia: "2026-10-14", hora: "14:30" });
  assert.deepEqual(horaDelAviso("2026-10-14", "00:20", 30), { dia: "2026-10-13", hora: "23:50" });
  assert.deepEqual(horaDelAviso("2026-10-14", "09:00", 1440), { dia: "2026-10-13", hora: "09:00" });
  assert.deepEqual(horaDelAviso("2026-10-14", "", 10), { dia: "2026-10-14", hora: "08:00" });
  assert.equal(horaDelAviso("", "10:00", 0), null);
  assert.ok(AVISO_ANTES.some(([m]) => m === 0) && AVISO_ANTES.some(([m]) => m === 1440));
});
prueba("el aviso se guarda en alertas/ con la forma que suena la Pizarra, atado a la pieza, y se corre con ella", () => {
  const a = fs.readFileSync("agenda.js", "utf8");
  assert.match(a, /F\.addDoc\(F\.collection\(db, "alertas"\), \{ uid: E\.yo\.uid, \.\.\.camposDeAviso\(tipo\), texto, \.\.\.n, antes, sobre: nueva, \.\.\.deEvento\(nueva\), avisada: false/);
  assert.match(a, /\$\{avisosDePieza\(p, v\)\}/);
  assert.match(a, /horaDelAviso\(dia, hi, a\.antes \?\? 0\)/, "al mover la pieza, sus avisos se corren");
  // agenda-15: también al arrastrar, y una de los chicos que cambia de día lleva su aviso a la clave nueva.
  assert.match(a, /\{ \.\.\.n, avisada: false, sobre: aClave, \.\.\.deEvento\(aClave\) \}/);
  assert.match(a, /return `ev:\$\{r\.id\}\|\$\{aDia\}`;/);
  assert.match(a, /const nueva = await moverEvento\(e, p\.dia, dia, cambios\);\s*if \(nueva\) await correrAvisos\(clave, nueva, dia, hi\);/);
  assert.equal((a.match(/correrAvisos\(clave, clave/g) || []).length, 3, "arrastrar una tarea, una actividad o una de los chicos en su día");
  assert.match(a, /data-aviso-borrar/);
});

titulo("nucleo-62: «💬 Aviso por WhatsApp» (24-dic)");
prueba("se guarda como recordatorio marcado (la regla no conoce otro tipo), y dice qué pasó con el mensaje", async () => {
  const N = await import("./nucleo.js");
  assert.deepEqual(N.camposDeAviso("whatsapp"), { tipo: "recordatorio", whatsapp: true });
  assert.deepEqual(N.camposDeAviso("alarma"), { tipo: "alarma" }); assert.deepEqual(N.camposDeAviso("recordatorio"), { tipo: "recordatorio" });
  assert.equal(N.nombreDeAviso({ tipo: "recordatorio", whatsapp: true }), "💬 Aviso por WhatsApp"); assert.equal(N.nombreDeAviso({ tipo: "alarma" }), "⏰ Alarma");
  const a = { whatsapp: true, dia: "2026-12-26", hora: "15:30" };
  assert.equal(N.estadoWhatsapp(a), ""); assert.equal(N.estadoWhatsapp({ ...a, whatsappEn: "2026-12-26 15:30" }), "salió por WhatsApp");
  assert.equal(N.estadoWhatsapp({ ...a, hora: "18:00", whatsappEn: "2026-12-26 15:30" }), "", "corrida a otra hora, vuelve a salir");
  assert.match(N.estadoWhatsapp({ ...a, whatsappEn: "2026-12-26 15:30", whatsappMal: "en pausa" }), /no salió.*pausa/);
  assert.match(fs.readFileSync("agenda.js", "utf8"), /<option value="whatsapp"/);
  assert.match(fs.readFileSync("propone.js", "utf8"), /data-alerta-wa/);
  assert.match(fs.readFileSync("simple-pantallas.js", "utf8"), /pone\("avisar", "whatsapp"\)[\s\S]*v === "whatsapp" \? \{ tipo: "whatsapp" \}/);
});

titulo("agenda-16 / app-33: el widget abre la pieza tocada (12-oct)");
prueba("?abrir= sólo acepta una clave de pieza, y app.js la pasa a la agenda", async () => {
  const a = fs.readFileSync("agenda.js", "utf8"), ap = fs.readFileSync("app.js", "utf8");
  const m = a.match(/export const CLAVE_PIEZA = (\/.*\/);/);
  assert.ok(m, "CLAVE_PIEZA está");
  const re = eval(m[1]);
  for (const k of ["act:a1", "f:t-9", "cv:abc", "ev:e2|2026-10-14"]) assert.ok(re.test(k), k);
  for (const k of ["ev:e2", "<script>", "act:", "x:1", "f:a b"]) assert.ok(!re.test(k), k);
  assert.match(ap, /if \(solapaPedida === "agenda"\) irAPieza\(params\.get\("abrir"\), params\.get\("dia"\)\)/);
  assert.match(a, /CSS\.escape\(editando\)/);
  // agenda-17: va a la semana de la PIEZA, no a la del aviso (una alarma del día antes).
  assert.match(a, /const dp = editando && diaDePieza\(editando\);\s*if \(dp && lunesDe\(dp\) !== lunes\)/);
  assert.match(a, /if \(clave\.startsWith\("ev:"\)\) return clave\.split\("\|"\)\[1\]/);
});

titulo("agenda-19: al guardar una pieza en otra semana, la vista la sigue (19-oct, Florencia)");
prueba("de domingo a lunes es la semana siguiente, y la agenda va ahí y lo dice", () => {
  // La semana va de lunes a domingo: el lunes que sigue al domingo 18 es el 19, otra semana.
  assert.equal(lunesDe("2026-10-18"), "2026-10-12");
  assert.equal(lunesDe("2026-10-19"), "2026-10-19");
  const a = fs.readFileSync("agenda.js", "utf8");
  const g = a.slice(a.indexOf("async function guardarPieza("), a.indexOf("async function moverEvento("));
  assert.match(g, /const otra = esISO\(dia\) && lunesDe\(dia\) !== lunes;\s*if \(otra\) lunes = lunesDe\(dia\);/);
  assert.match(g, /Pasó a la semana del/);
  // y se cambia la semana ANTES de repintar, no después
  assert.ok(g.indexOf("if (otra) lunes = lunesDe(dia);") < g.lastIndexOf("repintar();"));
});

titulo("agenda-20: al sacar una pieza se van sus avisos (24-oct, revisión)");
prueba("sacar una tarea, una actividad o una de los chicos borra también mis alertas atadas a ella", () => {
  const a = fs.readFileSync("agenda.js", "utf8");
  const g = a.slice(a.indexOf("async function sacarAvisos("), a.indexOf("/* ── El arrastre"));
  assert.match(g, /String\(a\.sobre \|\| ""\)\.startsWith\(`ev:\$\{p\.id\}\|`\)/, "de los chicos, todos sus días");
  assert.match(g, /a\.sobre === p\.clave/);
  assert.match(g, /F\.deleteDoc\(F\.doc\(db, "alertas", id\)\)/);
  assert.equal((g.match(/await sacarAvisos\(p\)/g) || []).length, 3, "las tres clases");
  // la actividad sólo si de verdad se borró (el confirm puede decir que no)
  assert.match(g, /if \(await borrarActividad\(p\.id\)\)/);
  assert.match(a, /try \{ await sacarActividad\(id\); return true; \}/);
  // y la Pizarra desprograma lo que se borró de la base (Alarmas.kt, aCancelar), así que con borrar alcanza
  const pz = "../pizarra/app/src/main/java/com/maurogasta/pizarra/Alarmas.kt";
  if (fs.existsSync(pz)) assert.match(fs.readFileSync(pz, "utf8"), /aCancelar\(antes, enLaBase\)/);
});

titulo("agenda-21: si borro una de los chicos, el aviso del otro dice que la cancelé (24-oct, Mauro)");
prueba("el aviso de una de los chicos nace compartido; al borrarla, el del otro pasa a recordatorio con quién la canceló", () => {
  const a = fs.readFileSync("agenda.js", "utf8"), r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(a, /const deEvento = \(clave\) => \(String\(clave\)\.startsWith\("ev:"\) \? \{ compartida: true, evento:/);
  assert.match(a, /sobre: nueva, \.\.\.deEvento\(nueva\)/, "al crear");
  assert.match(a, /sobre: aClave, \.\.\.deEvento\(aClave\)/, "al moverse a otra clave");
  const g = a.slice(a.indexOf("async function cancelarAvisosDelOtro("), a.indexOf("async function sacarPieza("));
  assert.match(g, /F\.where\("compartida", "==", true\), F\.where\("evento", "==", p\.id\)/);
  assert.match(g, /if \(a\.uid === E\.yo\.uid \|\| a\.cancelada\) continue;/);
  assert.match(g, /canceló toda la actividad/);
  assert.match(g, /\{ texto, tipo: "recordatorio", cancelada: true, canceladaPor: E\.yo\.uid \}/);
  // la regla deja exactamente eso y nada más
  assert.match(r, /allow read: if esPersona\(\) && resource\.data\.compartida == true;/);
  assert.match(r, /affectedKeys\(\)\.hasOnly\(\['texto', 'tipo', 'cancelada', 'canceladaPor'\]\)/);
  assert.match(r, /request\.resource\.data\.tipo == 'recordatorio'/);
  assert.match(r, /v16: los avisos de una actividad de los CHICOS/);
});

titulo("v17: un mensaje puede ir a UN teléfono (pizarra-61, 24-oct)");
prueba("la regla de mensajes acepta `para` (texto corto) y sin él sigue como la v15", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const b = r.slice(r.lastIndexOf("match /mensajes/{id}"), r.indexOf("match /alertas/{id}"));
  assert.match(b, /hasOnly\(\['de', 'nombre', 'dispositivo', 'texto', 'creadoEn', 'para'/);
  assert.match(b, /!\('para' in request\.resource\.data\)/);
  assert.match(b, /para\.size\(\) <= 140/);
  assert.match(r, /v17: un mensaje puede llevar `para`/);
});

titulo("v18: los mensajes de voz del handy (pizarra-62, 24-oct)");
prueba("audios/: lo leen los dos y el agente, lo crea cada uno a su nombre con forma fija y tope, lo borra sólo quien lo mandó", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const a = r.slice(r.indexOf("match /audios/{id}"), r.indexOf("match /alertas/{id}"));
  assert.match(a, /allow read: if esPersona\(\) \|\| esAgente\(\);/);
  assert.ok(!/allow (create|update)[^;]*esAgente/.test(a), "el agente lee, no escribe (v23: borrar sí, el gestor de la charla)");
  assert.match(a, /hasOnly\(\['de', 'datos', 'dur', 'tipo', 'creadoEn'\]\)/);
  assert.match(a, /datos\.size\(\) <= 400000/);
  assert.match(a, /allow delete: if esPersona\(\) && resource\.data\.de == request\.auth\.uid;/);
  const m = r.slice(r.lastIndexOf("match /mensajes/{id}"), r.indexOf("match /audios/{id}"));
  assert.match(m, /'para', 'audio', 'dur'/);
  assert.match(r, /v18: los mensajes de VOZ/);
});

titulo("v19: las llamadas entre Pizarras (pizarra-63, 24-oct)");
prueba("llamadas/: la crea quien llama, la atiende o rechaza el otro, la corta cualquiera; el agente lee", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const b = r.slice(r.indexOf("match /llamadas/{id}"), r.indexOf("match /alertas/{id}"));
  assert.match(b, /allow read: if esPersona\(\) \|\| esAgente\(\);/);
  assert.match(b, /hasOnly\(\['de', 'nombre', 'dispositivo', 'para', 'estado', 'oferta', 'creadoEn'\]\)/);
  assert.match(b, /request\.auth\.uid != resource\.data\.de/);
  assert.match(b, /\['cortada', 'cancelada'\]/);
  assert.ok(!/allow (create|update)[^;]*esAgente/.test(b));
  assert.match(r, /v19: las LLAMADAS entre Pizarras/);
});

titulo("v20: fotos y documentos por la charla (pizarra-64, 24-oct)");
prueba("archivos/: por partes de hasta 700 KB, lo leen los dos y el agente, lo borra quien lo mandó; un instalador no", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const b = r.slice(r.indexOf("match /archivos/{id}"), r.indexOf("match /llamadas/{id}"));
  assert.match(b, /allow read: if esPersona\(\) \|\| esAgente\(\);/);
  assert.match(b, /datos\.size\(\) <= 700000/);
  assert.match(b, /parte < request\.resource\.data\.partes/);
  assert.match(b, /package-archive/);
  assert.match(b, /allow delete: if esPersona\(\) && resource\.data\.de == request\.auth\.uid;/);
  assert.ok(!/allow (create|update)[^;]*esAgente/.test(b));
  const m = r.slice(r.lastIndexOf("match /mensajes/{id}"), r.indexOf("match /audios/{id}"));
  assert.match(m, /'archivo', 'nombreArchivo', 'partes'(, 'handy')?\]/);
  assert.match(r, /v20: FOTOS y DOCUMENTOS por la charla/);
});

titulo("v21: el enlace lejos entre Pizarras (pizarra-71, general:C4, 26-oct)");
prueba("enlace/{par}/cosas: forma fija sin coordenadas, los eventos no se pisan, el vivo y la mira sí, cada uno borra lo suyo", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(r, /v21: el ENLACE LEJOS entre Pizarras/);
  const f = r.slice(r.indexOf("function formaEnlace("), r.indexOf("match /enlace_llave/"));
  assert.match(f, /hasOnly\(\['de', 'dispositivo', 'tipo', 'app', 'titulo', 'texto', 'kmh', 'km', 'rpm', 'marcha', 't', 'creadoEn'\]\)/);
  assert.doesNotMatch(f, /lat|lon|posicion/, "una coordenada no tiene campo");
  assert.match(f, /d\.de == request\.auth\.uid/);
  assert.match(f, /id\.matches\('e-\[0-9\]\+'\) && d\.tipo in \['evento', 'prueba'\]/);
  const b = r.slice(r.indexOf("match /enlace/{par}"), r.indexOf("match /alertas/{id}"));
  assert.match(b, /allow read: if esPersona\(\) \|\| esAgente\(\);/);
  assert.match(b, /par\.size\(\) == 16/);
  assert.match(b, /allow update: if esPersona\(\) && id in \['vivo', 'mira'\]/);
  assert.match(b, /allow delete: if esPersona\(\) && resource\.data\.de == request\.auth\.uid;/);
  assert.ok(!/allow (create|update)[^;]*esAgente/.test(b));
});

titulo("v22: el enlace sin código y el handy por internet (pizarra-75, 28-oct)");
prueba("enlace_llave/familia: la crean los miembros una vez, con forma, y NO la lee el agente", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(r, /v22: el enlace SIN CÓDIGO/);
  const b = r.slice(r.indexOf("match /enlace_llave/{id}"), r.indexOf("match /enlace/{par}"));
  assert.match(b, /allow read: if esPersona\(\) && id == 'familia';/);
  assert.match(b, /hasOnly\(\['codigo', 'creadoPor', 'creadoEn'\]\)/);
  assert.match(b, /codigo\.matches\('\[A-HJ-NP-Z2-9\]\{10\}'\)/);
  assert.doesNotMatch(b, /esAgente/, "el agente no la lee ni la escribe");
  assert.doesNotMatch(b, /allow (update|delete)/, "una vez creada no cambia");
});
prueba("un mensaje de voz puede llevar handy: true, y sólo si tiene audio", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const m = r.slice(r.lastIndexOf("match /mensajes/{id}"), r.indexOf("match /audios/{id}"));
  assert.match(m, /'archivo', 'nombreArchivo', 'partes', 'handy'\]/);
  assert.match(m, /request\.resource\.data\.handy is bool && 'audio' in request\.resource\.data/);
});

titulo("v23: el gestor de la charla (28-oct)");
prueba("el agente BORRA mensajes, audios, archivos, llamadas y lo del enlace; sólo crea MENSAJES (v30) y no cambia ninguno", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(r, /·\s+v(?:2[3-9]|[3-9]\d), \d{1,2}-[a-z]{3}-20\d\d/);
  const bloque = (desde, hasta) => r.slice(r.indexOf(desde), r.indexOf(hasta, r.indexOf(desde) + 1));
  for (const [d, h] of [["\n    match /mensajes/{id}", "match /audios/{id}"], ["match /audios/{id}", "match /archivos/{id}"],
                        ["match /archivos/{id}", "match /llamadas/{id}"], ["match /llamadas/{id}", "function formaEnlace("],
                        ["match /enlace/{par}/cosas/{id}", "match /alertas/{id}"]]) {
    const b = bloque(d, h);
    assert.match(b, /allow delete: if esAgente\(\);/, d);
    assert.doesNotMatch(b, d.endsWith("match /mensajes/{id}") ? /allow [^:]*update[^;]*esAgente/ : /allow (create|update)[^;]*esAgente/, d);
  }
  assert.doesNotMatch(bloque("match /enlace_llave/{id}", "match /enlace/{par}"), /esAgente/, "la llave del enlace sigue sin el agente");
});

prueba("v30: el mensaje de Claude va firmado, con texto y destino, y sin nada que suene solo", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const m = r.slice(r.lastIndexOf("match /mensajes/{id}"), r.indexOf("match /audios/{id}"));
  const c = /allow create: if esAgente\(\)([\s\S]*?);/.exec(m)[1];
  assert.match(c, /hasOnly\(\['de', 'nombre', 'dispositivo', 'texto', 'creadoEn', 'para'\]\)/);
  assert.match(c, /nombre == 'Claude' && request\.resource\.data\.dispositivo == 'Claude'/);
  assert.match(c, /de == request\.auth\.uid/);
  assert.match(c, /creadoEn == request\.time/);
  assert.doesNotMatch(c, /audio|handy|archivo/);
});

titulo("v24: el parte de salud de la comunicación (pizarra-78, 28-oct)");
prueba("salud/: lo escribe sólo su dueño con forma fija y sin contenido; lo leen los dos y el agente, que no lo escribe", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(r, /·\s+v(?:2[4-9]|[3-9]\d), \d{1,2}-[a-z]{3}-20\d\d/);
  const b = r.slice(r.indexOf("match /salud/{id}"), r.indexOf("match /enlace_llave/{id}"));
  assert.match(b, /allow read: if esPersona\(\) \|\| esAgente\(\);/);
  assert.match(b, /id\.matches\(request\.auth\.uid \+ '\[\|\]\.\{1,80\}'\)/);
  assert.match(b, /hasOnly\(\['de', 'dispositivo', 'sello', 'contadores', 'recibidos', 'eventos', 'charlaHasta', 'enlace', 'actualizado'\]\)/);
  assert.doesNotMatch(b, /'texto'|'audio'|'datos'/, "ni texto ni sonido");
  assert.doesNotMatch(b, /allow (create|update)[^;]*esAgente/);
  assert.match(b, /request\.resource\.data\.actualizado == request\.time/);
});

titulo("app-34: el widget de la pizarra abre la tarea tocada (12-oct)");
prueba("?solapa=tareas&abrir=f:<id> abre su ficha, despliega lo que la tapa y sólo acepta una tarea", () => {
  const a = fs.readFileSync("app.js", "utf8");
  assert.match(a, /if \(solapaPedida === "tareas"\) irATarea\(params\.get\("abrir"\)\)/);
  const f = a.slice(a.indexOf("function irATarea("), a.indexOf("function irATarea(") + 1200);
  assert.match(f, /if \(!\/\^f:\[\\w-\]\{1,80\}\$\/\.test/);
  assert.match(f, /E\.abierta = clave;/);
  assert.match(f, /plegado\.delete\(k\)/, "lo que la tapa se despliega");
});

titulo("nucleo-38 / sugerir-20: lo pegado entra entero, con su alarma (13-oct)");
prueba("lo pegado sale sin cédula, teléfono ni mail, y con las fechas y horas intactas", () => {
  // Números inventados: un dato real de una persona no entra a un repositorio público.
  const t = sinDatosPersonales("martes 13 de octubre de 202616:00 · Documento: 12345678 · Tel 099000111 / 099 000 111 · cédula 1.234.567-8 · a.b+c@ejemplo.com · 2026-10-13 16:00 · 12/10/2026 · Serie C · Número 1");
  assert.doesNotMatch(t, /12345678|099000111|000 111|1\.234|ejemplo/);
  assert.match(t, /202616:00/); assert.match(t, /2026-10-13 16:00/); assert.match(t, /12\/10\/2026/); assert.match(t, /Número 1/);
});

titulo("nucleo-40 / sugerir-22: la IA sólo contesta (15-oct)");
prueba("los nombres de los chicos se escudan antes de salir y vuelven a la vuelta; una palabra que los contiene no", () => {
  const t = escudarNombres("llevo a ana y a BRUNO al básquet; la banana y Brunoso no", CH);
  assert.equal(t, "llevo a Chico1 y a Chico2 al básquet; la banana y Brunoso no");
  assert.equal(devolverNombres(t, CH), "llevo a Ána y a Bruno al básquet; la banana y Brunoso no");
  assert.equal(devolverNombres("Chico9 sigue", CH), "Chico9 sigue");
});
prueba("un lugar se anota una vez, sin dirección", () => {
  assert.deepEqual(lugarNuevo({}, "Intendencia de Atlántida"), ["intendencia-de-atlantida", { nombre: "Intendencia de Atlántida", direccion: "" }]);
  assert.equal(lugarNuevo({ "intendencia-de-atlantida": {} }, "INTENDENCIA de atlantida"), null);
  assert.equal(lugarNuevo({}, "  "), null);
  assert.equal(claveLugar("Marindía"), "marindia");
});
prueba("la pregunta se lee con desconfianza: lo que no tiene forma no pasa", () => {
  const c = leerConsultaIA('```json\n{"que":"agenda","buscar":["Odontólogo","dentista","x"],"desde":"","hasta":"","ninos":["Chico2","nadie"],"categorias":["inventada"],"persona":"cualquiera","pregunta":"¿Qué día tengo odontólogo?"}```');
  assert.equal(c.que, "agenda");
  assert.deepEqual(c.buscar, ["odontologo", "dentista"]);
  assert.deepEqual(c.ninos, [1]);
  assert.deepEqual(c.categorias, []);
  assert.equal(c.persona, "");
  assert.equal(leerConsultaIA('{"que":"borrar-todo","desde":"2026-10-20","hasta":"2026-10-01"}').que, "agenda");
  assert.deepEqual([leerConsultaIA('{"desde":"2026-10-20","hasta":"2026-10-01"}').desde, leerConsultaIA('{"desde":"2026-10-20","hasta":"2026-10-01"}').hasta], ["2026-10-01", "2026-10-20"]);
  assert.equal(leerConsultaIA("no entendí"), null);
});
prueba("«¿qué día tengo el odontólogo?»: busca en mi agenda, en lo agendado y en lo de los chicos, meses adelante", () => {
  const actividades = { a: { titulo: "Dentista", dia: "2026-11-20", desde: "2026-11-20T10:00", hasta: "2026-11-20T11:00", lugar: "Atlántida" },
    b: { titulo: "Gimnasio", dia: "2026-10-16", desde: "2026-10-16T18:00" } };
  const piezas = [{ titulo: "Pedir turno al odontólogo", dia: "2026-10-17" }];
  const eventos = [{ id: "e", titulo: "Odontólogo de Bruno", fecha: "2026-10-22", hora: "15:00", ninos: ["n2"] }];
  const r = buscarEnAgenda({ actividades, piezas, eventos, ninos: CH, palabras: ["odontologo", "dentista"], hoy: "2026-10-15" });
  assert.deepEqual(r.map((x) => [x.dia, x.titulo]), [["2026-10-17", "Pedir turno al odontólogo"], ["2026-10-22", "Odontólogo de Bruno"], ["2026-11-20", "Dentista"]]);
  // sin palabras: la semana desde hoy, todo
  const s = buscarEnAgenda({ actividades, piezas, eventos, ninos: CH, palabras: [], hoy: "2026-10-15" });
  assert.deepEqual(s.map((x) => x.titulo), ["Gimnasio", "Pedir turno al odontólogo"]);
  // un período pedido manda, y lo que se repite no sale dos veces
  const t = buscarEnAgenda({ actividades: { c: { titulo: "Básquet", dia: "2026-10-20", desde: "2026-10-20T18:00", tipo: "ninos" } },
    eventos: [{ id: "x", titulo: "Básquet", fecha: "2026-10-20", hora: "18:00" }], ninos: CH, palabras: ["basquet"], desde: "2026-10-19", hasta: "2026-10-25", hoy: "2026-10-15" });
  assert.equal(t.length, 1);
});
prueba("el cuadro de la IA ya no escribe: no hay plan, ni agenda, ni gasto desde ahí", () => {
  const sg = fs.readFileSync("sugerir.js", "utf8");
  for (const x of ["addDoc(F.collection(db, \"movimientos\")", "agendas", "alertas", "deseos", "eventos\")", "leerPlanIA", "Hacer lo marcado"])
    assert.ok(!sg.includes(x), "sugerir.js no tiene que tener " + x);
  assert.match(sg, /escudarNombres\(sinDatosPersonales\(limpiarDictado\(texto\)\), ninos\)/, "la pregunta sale limpia y sin nombres");
  assert.ok(!/familia\.ninos[\s\S]{0,40}prompt/.test(sg));
  const ap = fs.readFileSync("app.js", "utf8");
  assert.match(ap, /get\("dictar"\)[\s\S]{0,120}history\.replaceState[\s\S]{0,200}abrirConsulta\(/, "lo dictado en el teléfono es una pregunta");
  assert.match(fs.readFileSync("deseos.js", "utf8"), /abrirAgregar\(/, "un deseo se agenda con el ＋ de la agenda");
});

titulo("nucleo-41 / plata-15: el gasto rápido con toda la factura (15-oct)");
prueba("de la factura se guarda RUT, número, medio y renglones; lo que no tiene forma, no", () => {
  const a = leerSugerencia('{"monto":"1.250,00","moneda":"UYU","fecha":"2026-10-14","comercio":"Ferretería","categoria":"materiales","rut":"21 123456 0012","numero":"A 12345","medio":"Tarjeta de crédito","renglones":[{"detalle":"Tornillos","monto":"250"},{"detalle":"","monto":5},{"detalle":"Pintura","monto":"1.000,00"}]}');
  assert.deepEqual(a.factura, { rut: "211234560012", numero: "A 12345", medio: "credito", renglones: [{ d: "Tornillos", m: 250 }, { d: "Pintura", m: 1000 }] });
  assert.equal(leerSugerencia('{"monto":"10","medio":"cheque raro"}').factura, null);
  assert.equal(datosDeFactura({ medio: "PIX" }).medio, "pix");
  assert.ok(Object.keys(MEDIOS_PAGO).includes("efectivo"));
});
prueba("la ficha del gasto abre con la foto primero, guarda la factura y se abre con ?gasto=1", () => {
  const pl = fs.readFileSync("plata.js", "utf8"), ap = fs.readFileSync("app.js", "utf8");
  assert.match(pl, /📷 Foto de la factura<input type="file" accept="image\/\*" capture="environment" data-foto hidden>/);
  assert.match(pl, /🖼 Elegir archivo<input type="file" accept="image\/\*" data-foto hidden>/, "los dos inputs, cámara y archivos");
  assert.match(pl, /factura: fac/);
  assert.match(pl, /porDefecto = new Set\(\["moneda", "fecha"\]\)/, "la moneda y la fecha de la factura ganan a las del formulario");
  assert.match(pl, /"rut": el RUT o CNPJ/);
  assert.match(ap, /params\.get\("gasto"\)[\s\S]{0,160}abrirGasto\(im\)/);
});

titulo("nucleo-43 / proyecto-1: la pantalla de un proyecto (15-oct)");
prueba("la ficha junta lo de su cuenta y sus partes: tareas del árbol o que lo nombran, agenda, avisos, plata, documentos y bitácora", () => {
  const cuentasDoc = { cuentas: {
    gf: { nombre: "General Flores", clase: "lugar", pais: "UY", tareaId: "raiz",
      enlaces: { e1: { titulo: "Bosquejo del acuerdo", url: "https://claude.ai/x" }, e2: { titulo: "malo", url: "javascript:alert(1)" } },
      notas: { n1: { texto: "Reunión con el gimnasio", fecha: "2026-10-15T15:00:00Z", uid: "u" }, n2: { texto: "Vino el electricista", fecha: "2026-10-10T10:00:00Z" }, n3: { texto: "" } } },
    dep: { nombre: "Depósito", clase: "lugar", padre: "gf" },
    hx: { nombre: "Hilux", clase: "vehiculo" } } };
  const tareas = [{ id: "raiz", titulo: "General Flores" }, { id: "a", titulo: "Cerrar el muro", parentId: "raiz" },
    { id: "b", titulo: "Pintar el frente", parentId: "a", hecho: true }, { id: "c", titulo: "Llevar caja a General Flores" }, { id: "d", titulo: "Cambiar aceite" }];
  const movs = [{ monto: 1000, moneda: "UYU", fecha: "2026-10-01", categoria: "materiales", cuenta: "dep" },
    { monto: 500, moneda: "UYU", fecha: "2026-09-01", categoria: "materiales", cuenta: "gf" },
    { monto: 300, moneda: "UYU", fecha: "2026-10-01", categoria: "combustible", cuenta: "hx" }];
  const actividades = { r: { titulo: "Reunión con los inquilinos", dia: "2026-10-15", desde: "2026-10-15T12:00", lugar: "General Flores 2073" },
    x: { titulo: "Gimnasio", dia: "2026-10-16", desde: "2026-10-16T18:00" } };
  const alertas = [{ dia: "2026-10-15", hora: "11:00", texto: "Salir para la reunión en General Flores 2073", tipo: "alarma" }, { dia: "2026-10-01", texto: "General Flores viejo" }];
  const f = fichaDeProyecto({ id: "gf", cuentasDoc, tareas, movs, actividades, alertas, hoy: "2026-10-15" });
  assert.deepEqual(f.partes.map((x) => x.id), ["dep"]);
  assert.deepEqual(f.pendientes.map((t) => t.id), ["a", "c"], "la raíz no, la del árbol y la que lo nombra sí");
  assert.deepEqual(f.hechas.map((t) => t.id), ["b"]);
  assert.deepEqual(f.agenda.map((x) => x.titulo), ["Reunión con los inquilinos"], "lo nombra el lugar");
  assert.equal(f.avisos.length, 1, "un aviso pasado no");
  assert.equal(f.movimientos.length, 2, "el depósito suma, la Hilux no");
  assert.equal(f.plata.UYU.salio, 1500);
  assert.deepEqual(f.enlaces.map((e) => e.id), ["e1"], "sólo enlaces https");
  assert.deepEqual(f.notas.map((n) => n.id), ["n1", "n2"], "la más nueva primero, las vacías no");
  assert.equal(fichaDeProyecto({ id: "nada", cuentasDoc, hoy: "2026-10-15" }), null);
});
prueba("la pantalla del proyecto escribe SÓLO enlaces y notas de su cuenta, con merge, y se abre con ?proyecto=", () => {
  const pr = fs.readFileSync("proyecto.js", "utf8"), ap = fs.readFileSync("app.js", "utf8");
  assert.match(pr, /F\.setDoc\(F\.doc\(db, "familia", "cuentas"\), \{ cuentas: \{ \[abierto\]: campos \}[^}]*\}, \{ merge: true \}\)/);
  assert.equal((pr.match(/F\.(setDoc|updateDoc|addDoc|deleteDoc)\(/g) || []).length, 1, "un solo lugar que escribe");
  assert.match(pr, /guardar\(\{ enlaces: \{ \[idNuevo\("e"\)\]/); assert.match(pr, /guardar\(\{ notas: \{ \[idNuevo\("n"\)\]/, "el id lleva su prefijo (sin él salía «undefined…»)");
  assert.match(ap, /params\.get\("proyecto"\)[\s\S]{0,80}esCuentaValida\(proy\)[\s\S]{0,120}abrirProyecto\(proy\)/);
  assert.match(fs.readFileSync("sw.js", "utf8"), /"proyecto\.js"/, "el archivo nuevo está en el SHELL");
});

prueba("cada nombre que un archivo importa de otro existe allá (un import roto deja la app en blanco)", () => {
  const exportsDe = {};
  const nombres = (f) => {
    if (exportsDe[f]) return exportsDe[f];
    const src = fs.readFileSync(f, "utf8"), set = new Set();
    for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function\*?|class)\s+([\w$]+)/g)) set.add(m[1]);
    for (const m of src.matchAll(/export\s+(?:const|let|var)\s+([\w$][\w$\s,]*?)\s*(?:=|;|\/\/|\n)/g)) for (const n of m[1].split(",")) set.add(n.trim());
    for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) for (const x of m[1].split(",")) { const n = x.trim().split(/\s+as\s+/).pop(); if (n) set.add(n); }
    return (exportsDe[f] = set);
  };
  for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js") && x !== "sw.js")) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*"\.\/([\w-]+\.js)(?:\?v=\d+)?"/g)) {
      if (!fs.existsSync(m[2])) continue;
      for (const x of m[1].split(",")) { const n = x.trim().split(/\s+as\s+/)[0]; if (n) assert.ok(nombres(m[2]).has(n), `${f} importa ${n} de ${m[2]}, que no lo exporta`); }
    }
  }
});

titulo("El índice de cambios (indice-1, 30-dic-2026): cada escritura con su marca, y se baja sólo lo que cambió");
{
  const I = await import("./indice.js"), db = {}, lotes = [], F = {
    doc: (r, ...p) => (r === db ? { firestore: db, path: p.join("/") } : { firestore: r.firestore, path: r.path + "/nuevo" }), serverTimestamp: () => "AHORA",
    setDoc: async () => "sola", updateDoc: async () => "sola", deleteDoc: async () => "sola", addDoc: async () => "sola",
    writeBatch: () => { const l = []; return { set: (r, ...x) => l.push(["set", r.path, ...x]), update: (r, ...x) => l.push(["update", r.path, ...x]), delete: (r) => l.push(["delete", r.path]), commit: async () => { lotes.push(l); } }; } };
  const ref = (path, firestore = db) => ({ path, firestore }); let casa = "";
  const G = I.conIndice(F, () => db, () => casa), marcas = () => { const l = lotes.pop(), m = l.at(-1); assert.equal(m[1], "familia/cambios"); assert.deepEqual(m[3], { merge: true }); return [l.length, Object.keys(m[2]).sort()]; };
  await G.setDoc(ref("tareas/a"), { x: 1 }); const m1 = marcas(); await G.updateDoc(ref("hoy/u"), "a", 1); const m2 = marcas(); await G.deleteDoc(ref("eventos/a")); const m3 = marcas();
  const nuevo = await G.addDoc(ref("deseos"), {}); const m4 = marcas();
  const b = G.writeBatch(db); b.set(ref("tareas/1"), {}).update(ref("tareas/2"), {}).delete(ref("agendas/u")); b.set(ref("familia/compras"), {}); await b.commit(); const m5 = marcas();
  const solas = [await G.setDoc(ref("familia/compras"), {}), await G.setDoc(ref("sesiones/a"), {}), await G.addDoc(ref("casas/e/mensajes"), {}), await G.setDoc(ref("casas/e/tareas/x"), {}), await G.setDoc(ref("tareas/x", {}), {})];
  casa = "e"; const enCasa = [await G.updateDoc(ref("avisos/a"), {})]; await G.setDoc(ref("casas/e/tareas/x"), {}); const m6 = marcas();
  prueba("la marca va en la MISMA escritura, una por colección; lo de cada persona, con su uid; lo de otra casa o de otra base no se marca", () => {
    assert.deepEqual([m1, m2, m3, m4], [[2, ["tareas"]], [2, ["hoy_u"]], [2, ["eventos"]], [2, ["deseos"]]]); assert.equal(nuevo.path, "deseos/nuevo");
    assert.deepEqual(m5, [5, ["agendas_u", "tareas"]]); assert.deepEqual(solas, Array(5).fill("sola")); assert.deepEqual(enCasa, ["sola"], "el buzón no es de la casa"); assert.deepEqual(m6, [2, ["tareas"]]); assert.equal(lotes.length, 0);
    assert.equal(I.claveIndice("agendas/u/copias/x"), null);
  });
  prueba("la lista es la misma en el widget del iPad, en la app de Android y en la herramienta de Claude; y una colección con marca se escucha por F.escuchar", () => {
    const de = (t) => JSON.parse("[" + /CON_INDICE\s*=\s*(?:setOf\(|\[|new Set\(\[)([^\])]*)/.exec(t)[1].replace(/\s+/g, " ") + "]");
    assert.deepEqual(de(fs.readFileSync("widget-ipad.js", "utf8")), I.CON_INDICE);
    for (const f of ["../pizarra/app/src/main/java/com/maurogasta/pizarra/Indice.kt", "../datos-taller/herramientas/firestore.mjs"]) if (fs.existsSync(f)) assert.deepEqual(de(fs.readFileSync(f, "utf8")), I.CON_INDICE, f);
    const app = fs.readFileSync("app.js", "utf8"); for (const c of I.CON_INDICE) assert.ok(!new RegExp(`F\\.onSnapshot\\((F\\.query\\()?F\\.collection\\(db, "${c}"`).test(app), c);
    // Lo que escribe por fuera de estas funciones no lleva marca: una transacción sólo toca la cola de Casa Verde, que no está en el índice.
    for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js"))) if (/runTransaction/.test(fs.readFileSync(f, "utf8"))) assert.equal(f, "casaverde.js");
  });
}

titulo("Despertar a las Pizarras (init-4)");
{
  const { envolverEscrituras, queCambio, QUE_DE_COLECCION, fijarServidor } = await import("./firebase-init.js");
  prueba("qué cambió sale de la colección; lo que la Pizarra no muestra no despierta", () => {
    assert.equal(queCambio("tareas/abc"), "tareas");
    assert.equal(queCambio("alertas"), "alertas");
    assert.equal(queCambio("eventos/x"), "agenda");
    assert.equal(queCambio("sesiones/x"), null);
    assert.equal(queCambio("_historial/x"), null);
    assert.equal(queCambio("constructor"), null);
  });
  prueba("los «qué» son los que acepta despertar.mjs de Casa Verde", () => {
    const f = path.join("..", "casaverdecanas", "netlify", "functions", "despertar.mjs");
    if (!fs.existsSync(f)) return;
    const lista = /export const QUE = \[([^\]]*)\]/.exec(fs.readFileSync(f, "utf8"))[1];
    for (const q of new Set(Object.values(QUE_DE_COLECCION))) assert.ok(lista.includes(`"${q}"`), q);
  });
  // Las escrituras envueltas, contra un SDK de mentira y un fetch que anota.
  // init-6: despertar va por servidor-1.js de datos; el banco usa la copia de al lado.
  const comun = path.join("..", "datos", "servidor-1.js");
  if (fs.existsSync(comun)) fijarServidor(await import(new URL("file://" + path.resolve(comun)).href));
  const llamadas = [], db = {}, otraDb = {};
  const fetchViejo = globalThis.fetch;
  globalThis.fetch = async (url, op) => { llamadas.push({ url, cuerpo: JSON.parse(op.body), auth: op.headers.Authorization }); return { ok: true }; };
  const lote = () => ({ set() {}, update() {}, delete() {}, commit: async () => "hecho" });
  const F = { addDoc: async () => "a", setDoc: async () => "s", updateDoc: async () => "u", deleteDoc: async () => "d", writeBatch: lote };
  const user = { isAnonymous: false, getIdToken: async () => "tok" };
  const G = envolverEscrituras(F, () => db, () => ({ currentUser: user }));
  assert.equal(await G.setDoc({ firestore: db, path: "tareas/1" }, {}), "s");
  await G.updateDoc({ firestore: db, path: "tareas/2" }, {});
  await G.addDoc({ firestore: db, path: "alertas" }, {});
  await G.setDoc({ firestore: otraDb, path: "tareas/3" }, {});      // Casa Verde: no
  await G.setDoc({ firestore: db, path: "sesiones/4" }, {});        // no la muestra: no
  const b = G.writeBatch(db); b.set({ firestore: db, path: "eventos/5" }, {}); assert.equal(await b.commit(), "hecho");
  let falla = null; try { await envolverEscrituras({ ...F, setDoc: async () => { throw new Error("denegado"); } }, () => db, () => ({ currentUser: user })).setDoc({ firestore: db, path: "tareas/9" }); } catch (e) { falla = e.message; }
  await new Promise((r) => setTimeout(r, 2300));
  globalThis.fetch = fetchViejo;
  prueba("guardar despierta una vez por «qué», sin contenido, con el token; lo de Casa Verde y lo que falló, no", () => {
    assert.equal(falla, "denegado");
    if (!fs.existsSync(comun)) { console.log("      (no está datos al lado: no se prueba el aviso)"); return; }
    assert.deepEqual(llamadas.map((l) => l.cuerpo.que).sort(), ["agenda", "alertas", "tareas"]);
    for (const l of llamadas) {
      assert.ok(l.url.endsWith("/.netlify/functions/despertar"));
      assert.deepEqual(Object.keys(l.cuerpo).sort(), ["base", "que"]);
      assert.equal(l.cuerpo.base, "tiempos");
      assert.equal(l.auth, "Bearer tok");
    }
  });
  prueba("todas las pantallas escriben por F (las envueltas), ninguna importa el SDK por su cuenta", () => {
    for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js") && x !== "firebase-init.js" && x !== "sw.js"))
      assert.ok(!/firebase-firestore\.js/.test(fs.readFileSync(f, "utf8")), f);
  });
}

prueba("las llegadas y salidas de Casa Verde: sin anuladas, con nombre limpio, cabaña y horas por defecto", () => {
  // Datos inventados: un nombre real de huésped no entra a un repositorio público.
  const cab = { c1: { nombre: { es: "Cabaña 1", pt: "Cabana 1" } }, c2: { nombre: "La del fondo" } };
  const rs = [
    { id: "a", checkIn: "2026-11-02", checkOut: "2026-11-05", cabanaId: "c1", clienteNombre: "Airbnb · HMABC123 Ana", adultos: 2, ninos: 1, estado: "confirmada", llegadaEstimada: "18:30" },
    { id: "b", checkIn: "2026-10-30", checkOut: "2026-11-02", cabanaId: "c2", clienteNombre: "Beto Prueba", adultos: 1, estado: "confirmada", horaSalida: "11:00" },
    { id: "c", checkIn: "2026-11-02", checkOut: "2026-11-04", cabanaId: "c3", clienteNombre: "Anulado", adultos: 2, estado: "anulada" }];
  const m = movimientosDelDia(rs, "2026-11-02", cab);
  assert.deepEqual(m.map((x) => [x.tipo, x.nombre, x.hora]), [["sale", "Beto Prueba", "11:00"], ["entra", "Ana", "14:00"]]);
  assert.equal(m[1].sub, "Cabaña 1 · 3 personas · llega ~18:30");
  assert.equal(m[0].sub, "La del fondo");
  assert.deepEqual(movimientosDelDia(rs, "2026-11-03", cab), []);
  // nucleo-63: quien sigue en el mismo alojamiento con otra reserva no sale ni entra (marcada, o del mismo cliente); si se dice que no, sí.
  const f = { id: "f", checkIn: "2026-11-05", checkOut: "2026-11-08", cabanaId: "c1", clienteNombre: "Ana", adultos: 2, estado: "confirmada" }, dia5 = (x) => movimientosDelDia([rs[0], { ...f, ...x }], "2026-11-05", cab).length;
  assert.deepEqual([dia5({}), dia5({ continuaDe: "a" }), dia5({ continuaDe: "" }), dia5({ continuaDe: "a", cabanaId: "c2" })], [2, 0, 2, 2]);
  assert.deepEqual(movimientosDelDia(null, "2026-11-02"), []);
  assert.equal(nombreDeReserva("Airbnb · HMXYZ9"), "Huésped de Airbnb");
  assert.equal(nombreDeReserva(""), "Sin nombre");
  assert.equal(nombreDeCabana(undefined, "c3"), "c3");
  assert.equal(movimientosDelDia([{ id: "d", checkIn: "2026-11-02", cabanaId: "c3", adultos: 1, horaEntrada: "9:00", llegadaEstimada: "basura" }], "2026-11-02")[0].hora, "09:00");
});

prueba("de quién: lo mío, sin encargado y lo del otro; un proyecto se ve si algo adentro pasa", () => {
  const yo = "U1", otro = "U2";
  const T = (x) => ({ t: { alcance: "comun", encargados: [], ...x } });
  assert.ok(pasaFiltroQuien(T({ encargados: ["U1"] }), "mio", yo, otro));
  assert.ok(pasaFiltroQuien(T({ alcance: "personal", encargados: ["U1"] }), "mio", yo, otro));
  assert.ok(pasaFiltroQuien(T({ pedido: { estado: "pendiente", a: "U1", de: "U2" } }), "mio", yo, otro), "la que me pidieron es mía");
  assert.ok(!pasaFiltroQuien(T({ pedido: { estado: "pendiente", a: "U1", de: "U2" } }), "sin", yo, otro));
  assert.ok(pasaFiltroQuien(T({}), "sin", yo, otro));
  assert.ok(!pasaFiltroQuien(T({ alcance: "personal" }), "sin", yo, otro), "lo personal es de quien lo ve");
  assert.ok(pasaFiltroQuien(T({ encargados: ["U1", "U2"] }), "otro", yo, otro) && pasaFiltroQuien(T({ encargados: ["U1", "U2"] }), "mio", yo, otro));
  assert.ok(!pasaFiltroQuien(T({ encargados: ["U2"] }), "mio", yo, otro));
  assert.ok(!pasaFiltroQuien(T({ encargados: ["U2"] }), "otro", yo, null), "sin otro, nada es del otro");
  assert.ok(pasaFiltroQuien(T({}), "todo", yo, otro) && pasaFiltroQuien(T({}), undefined, yo, otro));
  assert.ok(pasaFiltroQuien({ a: { alcance: "asignados", competencias: ["C1"] } }, "mio", yo, otro, "C1"));
  assert.ok(!pasaFiltroQuien({ a: { alcance: "asignados", competencias: ["C9"] } }, "mio", yo, otro, "C1"));
  assert.ok(pasaFiltroQuien({ a: { alcance: "equipo" } }, "sin", yo, otro, "C1"));
  assert.ok(!pasaFiltroQuien({ a: { alcance: "equipo" } }, "otro", yo, otro, "C1"));
  assert.ok(!pasaFiltroQuien({ grupo: {} }, "mio", yo, otro));
  assert.deepEqual(FILTROS_QUIEN, ["todo", "mio", "sin", "otro"]);
  const padre = { "f:h": "f:p", "f:p": "cat:produccion", "f:x": "cat:casa" };
  const v = clavesVisibles(["f:h", "f:p", "f:x"], padre, (k) => k === "f:h");
  assert.deepEqual([...v].sort(), ["cat:produccion", "f:h", "f:p"]);
  const ciclo = clavesVisibles(["a"], { a: "b", b: "a" }, () => true);
  assert.deepEqual([...ciclo].sort(), ["a", "b"], "un círculo no cuelga");
});

titulo("Los ítems y los espacios (plan «Timón», etapa 4; el prototipo aprobado el 16-nov)");
const HOY = "2026-11-16";
const UNIT = (x) => ({ id: "i1", tipo: "tarea", espacio: "familia", titulo: "Pagar la luz", importancia: 1, hecho: false, creadoPor: "U1", ...x });
prueba("la urgencia sale de la fecha: vencido > hoy > mañana > semana, y sin día flota en hoy", () => {
  assert.equal(urgenciaItem(UNIT({ dia: "2026-11-10" }), HOY), "vencido");
  assert.equal(urgenciaItem(UNIT({ dia: HOY }), HOY), "hoy");
  assert.equal(urgenciaItem(UNIT({}), HOY), "hoy");
  assert.equal(urgenciaItem(UNIT({ dia: "2026-11-17" }), HOY), "manana");
  assert.equal(urgenciaItem(UNIT({ dia: "2026-11-20" }), HOY), "semana");
  assert.equal(urgenciaItem(UNIT({ dia: "2026-12-20" }), HOY), "");
  assert.equal(urgenciaItem(UNIT({ dia: "2026-11-10", hecho: true }), HOY), "");
  assert.ok(PESO_ITEM.urgencia.vencido > PESO_ITEM.urgencia.hoy && PESO_ITEM.urgencia.hoy > PESO_ITEM.urgencia.manana);
});
prueba("el orden: lo hecho al final; vencido antes que hoy; la importancia alta sube; si alguien espera, sube", () => {
  const lista = [UNIT({ id: "hecha", hecho: true }), UNIT({ id: "normal", dia: HOY }),
    UNIT({ id: "vencida", dia: "2026-11-01" }), UNIT({ id: "alta", dia: HOY, importancia: 2 }),
    UNIT({ id: "espera", dia: HOY, espera: true })];
  const ids = ordenarItems(lista, HOY).map((x) => x.id);
  assert.equal(ids[ids.length - 1], "hecha");
  assert.ok(ids.indexOf("vencida") < ids.indexOf("normal"));
  assert.ok(ids.indexOf("alta") < ids.indexOf("normal"));
  assert.ok(ids.indexOf("espera") < ids.indexOf("normal"));
});
prueba("«cuándo»: vencido se dice, la hora se muestra, mañana se dice; hoy sin hora no dice nada", () => {
  assert.equal(cuandoItem(UNIT({ dia: "2026-11-01" }), HOY), "vencido");
  assert.equal(cuandoItem(UNIT({ dia: HOY, hora: "10:00" }), HOY), "10:00");
  assert.equal(cuandoItem(UNIT({ dia: "2026-11-17" }), HOY), "mañana");
  assert.equal(cuandoItem(UNIT({ dia: HOY }), HOY), "");
});
prueba("un espacio es mío si es familia o el personal MÍO; el de otro no", () => {
  assert.ok(esEspacioMio("familia", "U1") && esEspacioMio("p-U1", "U1"));
  assert.ok(!esEspacioMio("p-U2", "U1") && !esEspacioMio("casaverde", "U1"));
  assert.equal(nombreEspacio("familia", "U1"), "Familia");
  assert.equal(nombreEspacio(espacioPersonal("U1"), "U1"), "Mío");
});
prueba("validar: sólo los tipos que ya entraron, título acotado, espacio mío, importancia 0/1/2", () => {
  assert.deepEqual(validarItem(UNIT({}), "U1"), []);
  assert.ok(validarItem(UNIT({ tipo: "cita" }), "U1").length, "cita entra en otra tanda, con su regla");
  assert.ok(validarItem(UNIT({ titulo: "" }), "U1").length);
  assert.ok(validarItem(UNIT({ espacio: "p-U2" }), "U1").length);
  assert.ok(validarItem(UNIT({ importancia: 5 }), "U1").length);
  assert.ok(validarItem(UNIT({ dia: "ayer" }), "U1").length);
  assert.deepEqual(TIPOS_ITEM, ["tarea"]);
  assert.equal(IMPORTANCIAS.length, 3);
});
prueba("materializar hoy/{uid} (regla 3): renglones listos, lo vencido flota en hoy, lo hecho y lo ajeno no entran", () => {
  const doc = materializarHoy([
    UNIT({ id: "a", dia: "2026-11-01", hora: "09:00" }),           // vencida: flota en hoy y dice «vencido»
    UNIT({ id: "b", espacio: "p-U1", dia: HOY, hora: "10:00" }),
    UNIT({ id: "c", espacio: "p-U2", dia: HOY }),                  // de otro: NO entra
    UNIT({ id: "d", hecho: true }),                                // hecha: NO entra
    UNIT({ id: "e", dia: "2026-12-20" }),                          // a más de 7 días: NO entra
  ], "U1", HOY);
  assert.equal(doc.desde, HOY);
  assert.equal(doc.hasta, "2026-11-22");
  assert.deepEqual(doc.renglones.map((r) => r.clave).sort(), ["it:a", "it:b"]);
  const a = doc.renglones.find((r) => r.clave === "it:a");
  assert.equal(a.dia, HOY); assert.equal(a.hora, "vencido"); assert.equal(a.espacio, "fam");
  const b = doc.renglones.find((r) => r.clave === "it:b");
  assert.equal(b.espacio, "mio"); assert.equal(b.hora, "10:00");
  // La acción que viaja en el renglón es EXACTAMENTE lo que el widget escribe
  // al tildar: la Pizarra no conoce la forma de un ítem.
  assert.deepEqual(b.accion, { coleccion: "items", doc: "b", campos: { hecho: true, hechoPor: "U1" },
    deshacer: { hecho: false, hechoPor: null } });
});
prueba("materializar corta en el tope: el documento no crece sin límite", () => {
  const muchos = Array.from({ length: 100 }, (_, i) => UNIT({ id: "x" + i }));
  assert.equal(materializarHoy(muchos, "U1", HOY).renglones.length, 70);
});
prueba("la regla v25 dice lo mismo que el código: los tipos, items y hoy declarados, hoy sólo de su dueño", () => {
  const reglas = fs.readFileSync(path.join(import.meta.dirname, "firestore.rules"), "utf8");
  for (const t of TIPOS_ITEM) assert.ok(reglas.includes(`'${t}'`), `el tipo ${t} está en la regla`);
  assert.ok(/match \/items\/\{id\}/.test(reglas), "items tiene su regla");
  assert.ok(/match \/hoy\/\{uid\}/.test(reglas), "hoy tiene su regla");
  const hoyBloque = reglas.split("match /hoy/{uid}")[1].split("match /")[0];
  assert.ok(!/esAgente/.test(hoyBloque), "hoy/{uid} no nombra al agente: es sólo de su dueño");
  assert.ok(/request\.auth\.uid == uid/.test(hoyBloque));
});
prueba("etapa 5: hoy/ despierta a los teléfonos (con «tareas», que el servidor conoce); items/ no, para no despertar dos veces", async () => {
  const { QUE_DE_COLECCION, queCambio } = await import("./firebase-init.js");
  assert.equal(queCambio("hoy/U1"), "tareas");
  assert.ok(!("items" in QUE_DE_COLECCION));
  const servidor = path.join(import.meta.dirname, "..", "datos", "servidor", "netlify", "functions", "despertar.mjs");
  if (fs.existsSync(servidor)) {
    const lista = fs.readFileSync(servidor, "utf8").match(/export const QUE = \[([^\]]*)\]/)[1];
    for (const q of new Set(Object.values(QUE_DE_COLECCION))) assert.ok(lista.includes(`"${q}"`), `el servidor conoce «${q}»`);
  }
});
prueba("etapa 5: el widget abre Timón en el ítem tocado (?solapa=inicio&abrir=it:<id>)", () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, "app.js"), "utf8");
  assert.match(app, /solapaPedida === "inicio"\) irAItem\(params\.get\("abrir"\)\)/);
  const hoy = fs.readFileSync(path.join(import.meta.dirname, "hoy.js"), "utf8");
  assert.match(hoy, /export function irAItem\(clave\)/);
});
prueba("la pantalla nueva existe y toca el SDK sólo por firebase-init", () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, "index.html"), "utf8");
  assert.ok(html.includes('data-solapa="inicio"') && html.includes('id="v-inicio"'));
  const src = fs.readFileSync(path.join(import.meta.dirname, "hoy.js"), "utf8");
  assert.ok(!/gstatic\.com/.test(src), "hoy.js no importa el SDK por su cuenta");
  const sw = fs.readFileSync(path.join(import.meta.dirname, "sw.js"), "utf8");
  assert.ok(sw.includes('"hoy.js"'), "hoy.js está en el SHELL del sw");
});

titulo("nucleo-48 / hoy-3 / app-44: cada ítem puede ser de un proyecto (19-nov)");
prueba("validar: el proyecto es opcional y es el id de una cuenta, acotado", () => {
  assert.deepEqual(validarItem(UNIT({ proyecto: "c:casa-verde" }), "U1"), []);
  assert.deepEqual(validarItem(UNIT({ proyecto: null }), "U1"), []);
  assert.deepEqual(validarItem(UNIT({ proyecto: "" }), "U1"), []);
  assert.ok(validarItem(UNIT({ proyecto: 7 }), "U1").length);
  assert.ok(validarItem(UNIT({ proyecto: "x".repeat(61) }), "U1").length);
});
prueba("itemsDeProyecto: los de la cuenta y los de sus partes, nada más", async () => {
  const N = await import("./nucleo.js");
  const cuentas = N.cuentasDe({ cuentas: { "c:cv": { nombre: "Casa Verde", clase: "proyecto" }, "c:cv-dep": { nombre: "Depósito", clase: "lugar", padre: "c:cv" },
    "c:yurt": { nombre: "Casa Yurt", clase: "proyecto" } } });
  const items = [UNIT({ id: "a", proyecto: "c:cv" }), UNIT({ id: "b", proyecto: "c:cv-dep" }), UNIT({ id: "c", proyecto: "c:yurt" }), UNIT({ id: "d" })];
  assert.deepEqual(N.itemsDeProyecto(items, cuentas, "c:cv").map((i) => i.id).sort(), ["a", "b"]);
  assert.deepEqual(N.itemsDeProyecto(items, cuentas, "c:yurt").map((i) => i.id), ["c"]);
  assert.deepEqual(N.itemsDeProyecto(items, cuentas, "c:nada"), []);
});
prueba("el renglón de hoy/ lleva el NOMBRE del proyecto (o null) y el orden no cambia", async () => {
  const N = await import("./nucleo.js");
  const cuentas = N.cuentasDe({ cuentas: { "c:cv": { nombre: "Casa Verde", clase: "proyecto" } } });
  const items = [UNIT({ id: "a", proyecto: "c:cv", dia: HOY, hora: "17:00" }), UNIT({ id: "b", dia: HOY })];
  const con = materializarHoy(items, "U1", HOY, { cuentas });
  assert.equal(con.renglones.find((r) => r.clave === "it:a").proyecto, "Casa Verde");
  assert.equal(con.renglones.find((r) => r.clave === "it:b").proyecto, null);
  const sin = materializarHoy(items, "U1", HOY);
  assert.deepEqual(sin.renglones.map((r) => r.clave), con.renglones.map((r) => r.clave), "el proyecto no mueve el orden: lo manda ordenarItems");
  assert.equal(sin.renglones[0].proyecto, null, "sin cuentas, el proyecto va vacío y no rompe");
});
prueba("la regla v26 acepta `proyecto` opcional en items; hoy/ sigue sin nombrar al agente", () => {
  const reglas = fs.readFileSync(path.join(import.meta.dirname, "firestore.rules"), "utf8");
  const items = reglas.split("match /items/{id}")[1].split("match /")[0];
  assert.ok(/'proyecto' in d/.test(items) && /d\.proyecto\.size\(\) <= 60/.test(items), "formaItem valida el proyecto");
  assert.ok(!/esAgente/.test(reglas.split("match /hoy/{uid}")[1].split("match /")[0]));
});
prueba("hoy.js: ficha con «Proyecto», chips de proyecto y el alta que hereda el filtro; la pantalla del proyecto lista lo de Hoy", () => {
  const hoy = fs.readFileSync(path.join(import.meta.dirname, "hoy.js"), "utf8");
  assert.match(hoy, /data-a="proyecto"/);
  assert.match(hoy, /tiempos:proyecto/);
  assert.match(hoy, /it\.proyecto = filtroProy/);
  assert.match(hoy, /materializarHoy\(\[\.\.\.todos\(\), \.\.\.proximosCV\(\)\], E\.yo\.uid, E\.hoy, \{ cuentas: cuentas\(\)/);
  const pr = fs.readFileSync(path.join(import.meta.dirname, "proyecto.js"), "utf8");
  assert.match(pr, /data-p-item/);
  assert.match(pr, /itemsDeProyecto/);
});
prueba("app-44: «Más» abre y cierra, y «Hoy» es la pantalla de arranque", () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, "app.js"), "utf8");
  assert.match(app, /function marcarMas\(\)/);
  assert.match(app, /\$\("btn-mas"\)\.onclick/);
  assert.match(app, /ganchos\.irAItem/);
  assert.match(app, /PizarraApp\\\//, "los ajustes de la app de Android se piden desde «Más», sólo dentro de la app");
  assert.ok(fs.readFileSync(path.join(import.meta.dirname, "index.html"), "utf8").includes('id="mas-ajustes"'));
  const est = fs.readFileSync(path.join(import.meta.dirname, "estado.js"), "utf8");
  assert.match(est, /solapa: "inicio"/);
  const css = fs.readFileSync(path.join(import.meta.dirname, "estilos.css"), "utf8");
  assert.match(css, /--piso: calc\(var\(--sa-b\) \+ 24px \+ var\(--barra\)\)/, "la barra de abajo entra en --piso: nada de números a mano");
  const sw = fs.readFileSync(path.join(import.meta.dirname, "sw.js"), "utf8");
  // app-47: el sw sirve la MISMA versión que pide index.html (sin escribir el número dos veces en el banco).
  const html = fs.readFileSync(path.join(import.meta.dirname, "index.html"), "utf8");
  const vApp = html.match(/app\.js\?v=(\d+)/)[1], vCss = html.match(/estilos\.css\?v=(\d+)/)[1];
  assert.ok(sw.includes(`app.js?v=${vApp}`) && sw.includes(`estilos.css?v=${vCss}`), "el sw sirve la versión nueva");
});

prueba("cupo de la base (29-dic): un «Hoy» igual al guardado no se escribe, y los extractos esperan a que alguien mire la plata", () => {
  const its = [{ id: "a", espacio: "familia", tipo: "tarea", titulo: "Una", dia: "2026-12-29", detalle: undefined }], doc = materializarHoy(its, "yo", "2026-12-29");
  const alReves = (v) => Array.isArray(v) ? v.map(alReves) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, alReves(x)])) : v;
  assert.equal(firmaDeHoy({ actualizadoEn: { seconds: 1 }, ...alReves(doc) }), firmaDeHoy(doc), "ni la hora ni el orden de los campos cuentan");
  assert.notEqual(firmaDeHoy(materializarHoy([{ ...its[0], titulo: "Otra" }], "yo", "2026-12-29")), firmaDeHoy(doc));
  const hoy = fs.readFileSync("hoy.js", "utf8"), app = fs.readFileSync("app.js", "utf8");
  assert.ok(hoy.indexOf('F.getDoc(F.doc(db, "hoy", uid))') > 0 && hoy.indexOf('F.getDoc(F.doc(db, "hoy", uid))') < hoy.indexOf('F.setDoc(F.doc(db, "hoy"'), "primero se mira lo guardado");
  assert.match(app, /get\(\) \{ if \(!lineas\) \{ lineas = \[\]; setTimeout\(\(\) => todo\("extractos", "extractos"\), 0\); \}/);
  assert.equal(app.match(/todo\("extractos"/g).length, 1, "no se escuchan al abrir");
});

titulo("nucleo-49 / hoy-4: «Hoy» muestra también las tareas de siempre, sin copiarlas (20-nov)");
prueba("tareasComoItems: sólo lo que se hace, con su proyecto (por la raíz de la rama o por el nombre), y ordena con el criterio de siempre", async () => {
  const N = await import("./nucleo.js");
  const cuentas = N.cuentasDe({ cuentas: { "c:cv": { nombre: "Casa Verde", clase: "proyecto", tareaId: "r1" }, "c:flores": { nombre: "General Flores", clase: "lugar" } } });
  const T = (o) => ({ alcance: "comun", hecho: false, titulo: "t", ...o });
  const tareas = [
    T({ id: "r1", titulo: "Casa Verde" }),                                        // la raíz del proyecto: carpeta, no entra
    T({ id: "g", titulo: "General", parentId: "r1" }),                              // tiene una abierta adentro: carpeta, no entra
    T({ id: "a", titulo: "Lonas piscina", parentId: "g", meta: "2026-11-16" }),     // hoja de la rama de Casa Verde, meta de esta semana
    T({ id: "b", titulo: "Comprar chapas en general flores", limite: "2026-11-25" }), // por el nombre
    T({ id: "c", titulo: "Algo suelto", hecho: true }),                             // hecha: no entra
    T({ id: "d", titulo: "Privada de otro", alcance: "personal", duenio: "U2" }),   // personal de otro: no entra
    T({ id: "e", titulo: "Privada mía", alcance: "personal", duenio: "U1" }),
    T({ id: "f", titulo: "Sin proyecto" }),
  ];
  const v = N.tareasComoItems(tareas, cuentas, "U1", HOY);
  assert.deepEqual(v.map((i) => i.id).sort(), ["f:a", "f:b", "f:e", "f:f"]);
  const por = Object.fromEntries(v.map((i) => [i.id, i]));
  assert.equal(por["f:a"].proyecto, "c:cv"); assert.equal(por["f:a"].rama, "Casa Verde"); assert.equal(por["f:a"].importancia, 2);
  assert.equal(por["f:b"].proyecto, "c:flores"); assert.equal(por["f:b"].dia, "2026-11-25");
  assert.equal(por["f:e"].espacio, "p-U1"); assert.equal(por["f:f"].proyecto, null);
  assert.ok(v.every((i) => i.origen === "tareas" && validarItem(i, "U1").length === 0), "son ítems válidos: se ordenan como los de siempre");
  assert.equal(ordenarItems(v, HOY)[0].id, "f:a", "la meta de la semana pasa adelante");
  assert.deepEqual(N.tareasComoItems([], cuentas, "U1", HOY), []);
});
prueba("hoy-4 / hoy-5: la lista junta ítems y tareas, tildar escribe donde está cada una, y el widget muestra lo mismo", () => {
  const hoy = fs.readFileSync(path.join(import.meta.dirname, "hoy.js"), "utf8");
  assert.match(hoy, /tareasComoItems\(E\.tareas, cuentas\(\), E\.yo\.uid, E\.hoy\)/);
  assert.match(hoy, /it\.origen === "tareas" \? "tareas" : "items"/);
  assert.match(hoy, /function fichaTarea\(it\)/);
  assert.match(hoy, /materializarHoy\(\[\.\.\.todos\(\), \.\.\.proximosCV\(\)\], E\.yo\.uid, E\.hoy, \{ cuentas: cuentas\(\)/, "hoy-5: hoy/{uid} (el widget) se arma con lo mismo que muestra la pantalla");
  const html = fs.readFileSync(path.join(import.meta.dirname, "index.html"), "utf8");
  assert.ok(html.lastIndexOf("data-salir") > html.indexOf('id="mas-panel"') && html.includes('class="mas-pie"'), "los links y Salir viven en «Más»");
  assert.ok(!/<p class="pie">/.test(html), "ninguna pantalla lleva pie");
});

titulo("app-45: una rama abierta lleva un tono de fondo sutil que la une (20-nov)");
prueba("el tono de la rama: una clase por fila, sin cambiar la estructura; refuerza adentro de otra rama; no pisa a la que corre", () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, "app.js"), "utf8");
  assert.match(app, /function tonoDeRama\(f, prof, color\)/);
  assert.match(app, /tonoDeRama\(f, prof, color\)/, "pintarCategorias lo usa, con el color de la categoría");
  assert.match(app, /bajar\(h, 0, 0, tipo\.color\)/);
  assert.match(app, /tonoDeRama\(f, prof\);/, "listaFamilia también");
  assert.match(app, /enRama \+ \(recorre && hs\.length && !plegado\.has\(k\) \? 1 : 0\)/, "sólo cuenta si es una carpeta desplegada con algo adentro");
  const css = fs.readFileSync(path.join(import.meta.dirname, "estilos.css"), "utf8");
  for (const n of ["", '[data-prof="2"]', '[data-prof="3"]']) assert.ok(css.includes(`.fila-tarea.en-rama${n} {`), "tono " + (n || "1"));
  assert.ok(css.includes(".fila-tarea.corriendo.en-rama"), "la que corre conserva su fondo");
});

titulo("app-46: Tareas simple: la fila es poca cosa y la ficha es una pantalla aparte con lo de adentro (20-nov)");
prueba("la fila de una tarea: círculo, título que abre la ficha, una línea gris y la inicial; sin ⋯, sin flecha, sin agarre", () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, "app.js"), "utf8");
  const fila = app.split("function filaTarea(")[1].split("/* app-29")[0];
  assert.ok(fila.includes('class="txt abrir"') && fila.includes("avataresDe(t)") && fila.includes("subDe(t, cuantos)"));
  assert.ok(!fila.includes('class="mas"') && !fila.includes("flecha(") && !fila.includes("fichaTarea("), "la ficha ya no se despliega dentro de la lista");
  const org = app.split("function organizable(")[1].split("\n}\n")[0];
  assert.ok(org.indexOf("if (!E.ordenando) return;") > -1 && org.indexOf("if (!E.ordenando) return;") < org.indexOf("pas-agarre"), "el agarre y el ↩ sólo al ordenar");
  assert.match(app, /const recorre = !n\.t;/, "una tarea no se despliega en la lista: sólo las carpetas");
  assert.match(app, /TOPE_CATEGORIA = 5/);
});
prueba("la ficha: pantalla aparte, con «Adentro» (en el orden de cada uno), tilde y abrir de cada hija; «Hecha» cierra", () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, "app.js"), "utf8");
  assert.match(app, /function pintarFichaTarea\(\)/);
  assert.match(app, /pintarFichaTarea\(\);\s+\/\/ app-46/, "pintar() la dibuja");
  assert.match(app, /function hijasDe\(t\)/);
  assert.ok(app.includes("arbolOrganizado(nodos, E.organizar || {})"), "lo de adentro respeta el orden y el lugar de cada uno");
  assert.match(app, /data-hija-hecha/); assert.match(app, /data-hija-abrir/);
  const ficha = app.split("function fichaTarea(")[1].split("function listaFamilia(")[0];
  for (const a of ["titulo", "limite", "detalle", "adentro", "hecha", "yo", "meta"]) assert.ok(ficha.includes(`data-a="${a}"`), "sigue el campo " + a);
  assert.equal((ficha.match(/data-a="adentro"/g) || []).length, 1, "un solo «Tarea adentro»");
  assert.ok(ficha.includes("filaAgendar("), "agendar sigue en la ficha");
  const html = fs.readFileSync(path.join(import.meta.dirname, "index.html"), "utf8");
  assert.ok(html.includes('id="ficha-tarea"') && html.includes('class="vistas"'));
  const css = fs.readFileSync(path.join(import.meta.dirname, "estilos.css"), "utf8");
  for (const c of [".pantalla-ficha {", ".adentro {", "#abrir-tarea {", ".segmentado {", ".enc {"]) assert.ok(css.includes(c), c);
});

titulo("nucleo-50 / hoy-5 / app-47 / sugerir-25: colores leves para agrupar, el widget con las tareas y un solo botón redondo (22-nov)");
prueba("el widget: el renglón de una tarea de siempre se tilda en tareas/, el de un ítem en items/", async () => {
  const N = await import("./nucleo.js");
  const tareas = [{ id: "t1", titulo: "Cortar el pasto", alcance: "comun", duenio: "U1", tipo: "casa" }];
  const lista = [UNIT({ id: "i1", dia: HOY }), ...N.tareasComoItems(tareas, [], "U1", HOY)];
  const doc = materializarHoy(lista, "U1", HOY);
  const t = doc.renglones.find((r) => r.clave === "it:f:t1"), i = doc.renglones.find((r) => r.clave === "it:i1");
  assert.deepEqual(t.accion, { coleccion: "tareas", doc: "t1", campos: { hecho: true, hechoPor: "U1" }, deshacer: { hecho: false, hechoPor: null } });
  assert.equal(i.accion.coleccion, "items"); assert.equal(i.accion.doc, "i1");
  assert.ok(/^[A-Za-z0-9_-]+$/.test(t.accion.doc), "el widget sólo acepta ids seguros (NOMBRE_SEGURO de Hoy.kt)");
});
prueba("colorDeProyecto: uno por proyecto en el orden de las cuentas; la parte usa el de su lugar; sin cuenta, nada", async () => {
  const N = await import("./nucleo.js");
  const cs = N.cuentasDe({ cuentas: { "c:a": { nombre: "Casa Verde", orden: 1 }, "c:b": { nombre: "CasaYourte", orden: 2 },
    "c:b-dep": { nombre: "Depósito", clase: "lugar", padre: "c:b" } } });
  assert.equal(N.colorDeProyecto(cs, "c:a"), N.COLORES_PROYECTO[0]);
  assert.equal(N.colorDeProyecto(cs, "c:b"), N.COLORES_PROYECTO[1]);
  assert.equal(N.colorDeProyecto(cs, "c:b-dep"), N.COLORES_PROYECTO[1], "el depósito, el color de su lugar");
  assert.equal(N.colorDeProyecto(cs, "c:nada"), "");
  assert.ok(!N.COLORES_PROYECTO.includes("#d8a657") && !N.COLORES_PROYECTO.includes("#c87f5a"), "ni el dorado de lo mío ni el terracota de familia");
});
prueba("hoy-5: al agregar se elige Mío o Familia, y el chip y el renglón llevan el color de su proyecto", () => {
  const hoy = fs.readFileSync(path.join(import.meta.dirname, "hoy.js"), "utf8");
  assert.match(hoy, /espacio: nuevoEsp === "fam" \? "familia" : espacioPersonal\(E\.yo\.uid\)/);
  assert.match(hoy, /tiempos:nuevo/);
  assert.match(hoy, /class="con-p" style="--p:/);
  assert.ok(!/tiempos:espacio/.test(hoy) && !/puntoDe/.test(hoy), "sin restos del filtro de espacio viejo");
});
prueba("app-47: las categorías son bloques de su color; Hechas y Te pidieron se ven enteras; tocar una tarea rearma hoy/", () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, "app.js"), "utf8");
  assert.match(app, /bloque\.className = "cat-bloque"/);
  const lf = app.slice(app.indexOf("function listaFamilia("), app.indexOf("function listaFamilia(") + 900);
  assert.ok(!/plegado/.test(lf), "listaFamilia no depende de lo plegado: la fila ya no tiene flecha");
  assert.match(app, /E\.tareas = \[\.\.\.comunes, \.\.\.mias\]; publicarHoy\(\);/);
});
prueba("sugerir-25 / estilos-36: el ❓ vive en «Más», el ＋ es el único botón redondo y «Hecha» queda fijo; nada de números para esquivar", () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, "index.html"), "utf8");
  assert.ok(html.indexOf('id="mas-ayuda"') > html.indexOf('id="mas-panel"'), "el ❓ está en «Más»");
  const sug = fs.readFileSync(path.join(import.meta.dirname, "sugerir.js"), "utf8");
  assert.match(sug, /const enMas = \$\("mas-ayuda"\);/);
  const css = fs.readFileSync(path.join(import.meta.dirname, "estilos.css"), "utf8");
  assert.match(css, /#abrir-tarea \{ position:fixed; right:16px; bottom:var\(--piso\);/, "el ＋ en el lugar del respiro, sin sumar píxeles");
  assert.match(css, /\.pantalla-ficha \.botones\.grandes \{ position:sticky; bottom:0;/);
  assert.match(css, /\.cat-bloque \{ background:color-mix\(in srgb, var\(--c, var\(--gris\)\) 9%, var\(--tinta\)\)/);
});

prueba("sugerir-26: las sugerencias y las fallas llevan hasta tres capturas, se suben AL MANDAR y no al elegirlas; preguntar no", () => {
  const sg = fs.readFileSync(path.join(import.meta.dirname, "sugerir.js"), "utf8");
  assert.match(sg, /const MAX_FOTOS = 3;/);
  assert.match(sg, /accept="image\/\*" capture="environment" data-foto-rep/, "la cámara");
  assert.match(sg, /<input type="file" accept="image\/\*" data-foto-rep hidden>/, "y los archivos: DOS inputs");
  assert.match(sg, /if \(!\(CV && CV\.CV2\)\) return "";/, "sin con qué subir, no se ofrece");
  const envio = sg.slice(sg.indexOf("f.onsubmit = async"), sg.indexOf("async function hacerPregunta"));
  assert.ok(envio.indexOf("subirImagen") > envio.indexOf("if (ia) return hacerPregunta") && envio.indexOf("subirImagen") < envio.indexOf("await mandarReporte"), "se sube después de decidir que es un reporte y ANTES de mandarlo");
  assert.match(envio, /No se mandó nada/, "si una no sube, no se manda nada");
  assert.match(sg, /imagen: imagenes\[0\] \|\| "", imagenes,/);
  assert.match(sg, /\.\.\.\(Array\.isArray\(c\.imagenes\) && c\.imagenes\.length \? \{ imagenes: c\.imagenes\.slice\(0, 3\) \} : \{\}\)/);
  assert.equal((sg.match(/subirImagen/g) || []).length, 1, "un solo lugar sube");
  assert.ok(!/data-foto-rep/.test(sg.slice(sg.indexOf("ia ? `<button class=\"boton\""), sg.indexOf("ia ? `<button class=\"boton\"") + 40)), "el botón de Preguntar no lleva capturas");
  // las reglas dejan pasar los campos nuevos: `reportes` sólo exige texto, tipo, estado y uid
  const rg = fs.readFileSync(path.join(import.meta.dirname, "firestore.rules"), "utf8");
  const r = rg.slice(rg.indexOf("match /reportes/{id}"), rg.indexOf("match /reportes/{id}") + 700);
  assert.ok(!/hasOnly|keys\(\)/.test(r), "reportes no limita los campos: no hace falta publicar reglas");
});

prueba("plata-21: «Guardado» no espera al servidor más de 3,5 s: sin señal el gasto queda en el teléfono y se dice", async () => {
  const es = fs.readFileSync(path.join(import.meta.dirname, "estado.js"), "utf8");
  const src = es.slice(es.indexOf("export function confirmarGuardado"), es.indexOf("\n}\n", es.indexOf("export function confirmarGuardado")) + 3).replace("export ", "");
  const avisos = [];
  const confirmarGuardado = new Function("aviso", "explicar", src + "; return confirmarGuardado;")((t, mal) => avisos.push([t, mal]), (e) => e.message);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  // El servidor confirma a tiempo → true, sin avisos.
  assert.equal(await confirmarGuardado(espera(5).then(() => "ok"), 80), true);
  // Sin señal: la promesa no se cumple nunca → a los `plazo` ms dice false (queda en el teléfono), no se queda colgado.
  const t0 = Date.now();
  assert.equal(await confirmarGuardado(new Promise(() => {}), 40), false);
  assert.ok(Date.now() - t0 < 500, "no espera al servidor para siempre");
  // Un error de verdad ANTES del plazo se tira (para que salga «No se pudo: …»).
  await assert.rejects(confirmarGuardado(Promise.reject(new Error("permission-denied")), 80), /permission-denied/);
  assert.equal(avisos.length, 0, "hasta acá nada se avisó solo");
  // Si ya se dijo «en el teléfono» y MÁS TARDE la base dice que no, se avisa en rojo (no se pierde en silencio).
  let rechazar; const lenta = new Promise((_, rej) => { rechazar = rej; });
  assert.equal(await confirmarGuardado(lenta, 20), false);
  rechazar(new Error("permission-denied")); await espera(10);
  assert.equal(avisos.length, 1); assert.match(avisos[0][0], /no pudo subir: permission-denied/); assert.equal(avisos[0][1], true);
  // Y en plata.js: el gasto nuevo se arma con id propio (setDoc), nada espera a addDoc, y el cartel distingue las dos cosas.
  const pl = fs.readFileSync(path.join(import.meta.dirname, "plata.js"), "utf8");
  const f = pl.slice(pl.indexOf("async function guardarFicha"), pl.indexOf("function avisarBoleta"));
  assert.ok(!/await F\.(addDoc|setDoc|updateDoc)/.test(f), "guardarFicha no espera a una escritura suelta");
  assert.match(f, /F\.setDoc\(ref, \{ \.\.\.base/); assert.match(f, /const confirmado = await confirmarGuardado\(todo\);/);
  assert.match(f, /"Guardado\."[\s\S]*"Guardado en el teléfono: se sube sola cuando haya señal\."/);
});

prueba("plata-20: guardar un gasto es de a UNO y trabaja con el formulario que recibió: un segundo toque no rompe el guardado ya hecho", () => {
  const pl = fs.readFileSync(path.join(import.meta.dirname, "plata.js"), "utf8");
  // Sin esto, mientras subía la foto un segundo «Guardar» (o cerrar la ficha) dejaba `form` en null y al volver se leía `form.datos` (1-dic-2026).
  assert.match(pl, /let guardando = false;/);
  assert.match(pl, /const soltarFormulario = \(fm\) => \{ if \(form === fm\) form = null; \};/, "sólo se suelta el formulario que se guardó, no uno que se abrió mientras tanto");
  const g = pl.slice(pl.indexOf("async function guardarMovimiento"), pl.indexOf("async function guardarFicha"));
  assert.match(g, /const fm = form;\s+if \(!fm\) return;/, "sin formulario no hay nada que guardar");
  assert.match(g, /if \(guardando\) return aviso\(/, "un segundo toque no empieza otro guardado");
  assert.match(g, /finally \{ guardando = false; \}/, "y el cerrojo se suelta aunque falle");
  const f = pl.slice(pl.indexOf("async function guardarFicha"), pl.indexOf("function avisarBoleta"));
  assert.match(pl, /async function guardarFicha\(f, form\) \{/, "recibe el formulario: el global puede cambiar durante la subida");
  assert.ok(!/(^|[^.\w])form = null;/m.test(f), "guardarFicha no toca el formulario global");
  assert.match(f, /soltarFormulario\(form\);\s+aviso\(confirmado \?/);
});

prueba("plata-19: un gasto CON FOTO despierta al chat (reporte `pedido` + aviso); sin foto no avisa nada y un fallo del aviso no rompe el guardado", () => {
  const pl = fs.readFileSync(path.join(import.meta.dirname, "plata.js"), "utf8");
  assert.match(pl, /import \{ pedirAnalisis, mandarReporte \} from "\.\/sugerir\.js";/);
  assert.match(pl, /if \(idNuevo && form\.archivo\) todo\.then\(\(\) => avisarBoleta\(idNuevo, d\)\)\.catch\(\(\) => \{\}\);/, "sólo si hay foto, sólo al crear, y cuando el servidor ya tiene el gasto");
  const antes = pl.slice(0, pl.indexOf("avisarBoleta(idNuevo, d)"));
  assert.ok(antes.lastIndexOf("F.setDoc(ref, { ...base") > antes.lastIndexOf("F.updateDoc(F.doc(db, \"movimientos\", form.id)"), "avisa por el movimiento nuevo, no al editar");
  assert.match(pl, /mandarReporte\(\{ texto: textoBoleta\(id, d\), tipo: "pedido", urgencia: "pronto" \}\)\)\.catch\(\(\) => \{\}\)/, "nunca bloquea");
  const r = pl.slice(pl.indexOf("export function textoBoleta"), pl.indexOf("function avisarBoleta"));
  const t = new Function(r.replace("export ", "") + "; return textoBoleta;")();
  const txt = t("abc123", { comercio: "Fort Atacadista", monto: 1294.11, moneda: "BRL" });
  assert.match(txt, /movimiento abc123 · Fort Atacadista · 1294\.11 BRL/);
  assert.ok(txt.length <= 2000 && /PROTOCOLO-PLATA § 9/.test(txt));
  assert.match(reglas, /request\.resource\.data\.tipo in \['pedido', 'falla'\]/, "la regla de reportes ya lo deja: no hace falta publicar reglas");
});

/* ── Casa de Puntos (puntos-1, nucleo-52, init-8; 1-dic-2026) ─────────────────────────────── */
prueba("la agenda de los chicos va a Casa de Puntos con el chico de ALLÁ, buscado por el nombre", () => {
  const ninos = [{ id: "n1", nombre: "Chico1" }, { id: "n2", nombre: "Chico2" }];
  const chicosPuntos = [{ id: "c-uno", nombre: "chico1" }, { id: "c-dos", nombre: "Chico2" }];
  const eventos = [{ id: "e1", titulo: "Dentista", fecha: "2026-12-02", hora: "10:00", ninos: ["n1"] },
    { id: "e2", titulo: "Cumple", fecha: "2026-12-03", ninos: [] }, { id: "e3", titulo: "Plaza", fecha: "2026-12-04", ninos: ["n1", "n2"] },
    { id: "e4", titulo: "Lejos", fecha: "2026-12-30", ninos: ["n2"] }];
  const a = agendaParaPuntos({ eventos, ninos, chicosPuntos, hoy: "2026-12-01" });
  assert.deepEqual(a.map((x) => [x.id, x.dia, x.para]), [["e1|2026-12-02", "2026-12-02", "c-uno"], ["e2|2026-12-03", "2026-12-03", "todos"], ["e3|2026-12-04", "2026-12-04", "todos"]]);
  assert.equal(a[0].hora, "10:00");
  assert.deepEqual(agendaParaPuntos({ eventos, ninos, chicosPuntos: [], hoy: "2026-12-01" }).map((x) => x.para), ["todos", "todos", "todos"]);
});
/* ── La escuela en el día del adulto a cargo (nucleo-55, escuela-6, hoy-8; 7-dic-2026) ───── */
prueba("lo de la escuela le toca a quien tiene al chico ese día según el calendario; sin nadie anotado, a Familia", () => {
  const ninosTimon = [{ id: "n1", nombre: "Chico1" }, { id: "n2", nombre: "Chico2" }];
  const patron = { "1": { yo: ["n1"], otra: ["n2"] }, "2": { otra: ["n1", "n2"] } };          // lunes: cada uno uno; martes: los dos con la otra
  const turnos = { "2026-12-09": { yo: ["n1", "n2"] } };                                         // el miércoles los tengo yo (cambio puntual)
  const r = { programadas: [{ id: "a1", fecha: "2026-12-07", alias: "chico1", titulo: "El reloj", fichaId: "el-reloj", hecha: false },
      { id: "a2", fecha: "2026-12-07", alias: "Chico2", titulo: "La receta", fichaId: "la-receta", hecha: false },
      { id: "a3", fecha: "2026-12-08", alias: "Chico1", titulo: "Semillas", hecha: false }, { id: "a4", fecha: "2026-12-09", alias: "Chico2", titulo: "Eco", hecha: false },
      { id: "a5", fecha: "2026-12-07", alias: "Chico1", titulo: "Ya hecha", hecha: true }, { id: "a6", fecha: "2026-12-10", alias: "Chico1", titulo: "Jueves sin nadie", hecha: false },
      { id: "a7", fecha: "2026-12-30", alias: "Chico1", titulo: "Lejos", hecha: false }],
    porRevisar: [{ id: "t1", fecha: "2026-12-05", alias: "Chico1", titulo: "Viernes" }, { id: "t2", fecha: "2026-12-07", alias: "Chico1", titulo: "Lunes" }] };
  const mio = escuelaComoItems(r, { ninosTimon, patron, turnos, uid: "yo", hoy: "2026-12-07", escuela: "https://x/" });
  assert.deepEqual(mio.map((i) => [i.id, i.espacio, i.dia]), [["es:a1", "p-yo", "2026-12-07"], ["es:a4", "p-yo", "2026-12-09"], ["es:a6", "familia", "2026-12-10"],
    ["esr:t1", "familia", "2026-12-05"], ["esr:t2", "p-yo", "2026-12-07"]]);
  assert.equal(mio[0].enlace, "https://x/guia.html?ficha=el-reloj");
  assert.ok(mio[0].titulo.includes("Acompañar a chico1") && mio[3].titulo.includes("Revisar"));
  const suyo = escuelaComoItems(r, { ninosTimon, patron, turnos, uid: "otra", hoy: "2026-12-07" }).map((i) => i.id);
  assert.deepEqual(suyo, ["es:a2", "es:a3", "es:a6", "esr:t1"]);
  assert.deepEqual(escuelaComoItems(null, { uid: "yo", hoy: "2026-12-07" }), []);
  // en el widget: el tilde sólo lo saca de la lista del día (no escribe en otra colección)
  const h = materializarHoy(mio, "yo", "2026-12-07");
  const ren = h.renglones.find((x) => x.clave === "it:esr:t1");
  assert.deepEqual(ren.accion, { coleccion: "hoy", doc: "yo", campos: { desde: "2026-12-07" }, deshacer: { desde: "2026-12-07" } });
  assert.equal(ren.dia, "2026-12-07");   // lo vencido flota en hoy
});
prueba("Casa de Puntos entra SÓLO por su contrato: puntos.js usa lo que lista su OFRECE, y la dirección está una vez", () => {
  const pt = fs.readFileSync("puntos.js", "utf8");
  const usados = new Set([...pt.matchAll(/P\.api\.(\w+)/g)].map((m) => m[1]));
  assert.ok(usados.size >= 5, "puntos.js no usa el contrato");
  assert.ok(!/firebasejs|getFirestore|collection\(/.test(pt), "puntos.js toca la base por su cuenta");
  for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js") && x !== "firebase-init.js" && x !== "pruebas.mjs" && x !== "widget-ipad.js"))   // el widget del iPad corre afuera de la app: abre la página, nunca el contrato (lo mira su caso)
    assert.ok(!/github\.io\/casapuntos/.test(fs.readFileSync(f, "utf8")), f + " tiene escrita la dirección de Casa de Puntos");
  const cp = path.join("..", "casapuntos", "conector-1.js");
  if (!fs.existsSync(cp)) { console.log("      (no está casapuntos al lado: no se compara con su OFRECE)"); return; }
  const base = JSON.parse(fs.readFileSync(cp, "utf8").match(/base: Object\.freeze\((\[[^\]]*\])/)[1].replace(/'/g, '"'));
  for (const n of usados) assert.ok(base.includes(n), "api." + n + " no está en el OFRECE de Casa de Puntos");
});

prueba("La escuela entra SÓLO por su contrato: escuela.js usa lo que lista su OFRECE, y la dirección está una vez", () => {
  const es = fs.readFileSync("escuela.js", "utf8");
  const usados = new Set([...es.matchAll(/S\.api\.(\w+)/g)].map((m) => m[1]));
  assert.ok(usados.size >= 5, "escuela.js no usa el contrato");
  assert.ok(!/firebasejs|getFirestore|collection\(/.test(es), "escuela.js toca la base por su cuenta");
  for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js") && x !== "firebase-init.js" && x !== "pruebas.mjs" && x !== "widget-ipad.js"))   // el widget del iPad corre afuera de la app: abre la página, nunca el contrato (lo mira su caso)
    assert.ok(!/github\.io\/roli/.test(fs.readFileSync(f, "utf8")), f + " tiene escrita la dirección de la escuela");
  const cr = path.join("..", "roli", "conector-1.js");
  if (!fs.existsSync(cr)) { console.log("      (no está roli al lado: no se compara con su OFRECE)"); return; }
  const base = JSON.parse(fs.readFileSync(cr, "utf8").match(/base: Object\.freeze\((\[[^\]]*\])/)[1].replace(/'/g, '"'));
  for (const n of usados) assert.ok(base.includes(n), "api." + n + " no está en el OFRECE de la escuela");
  assert.ok(/escuela\.js/.test(fs.readFileSync("sw.js", "utf8")), "escuela.js no está en el SHELL");
});

prueba("El panel entra SÓLO por su contrato: desarrollos.js usa lo que lista su OFRECE, y la dirección está una vez", () => {
  const de = fs.readFileSync("desarrollos.js", "utf8"), sp = fs.readFileSync("simple-pantallas.js", "utf8");
  const usados = new Set([...de.matchAll(/S\.api\.(\w+)|\bapi\.(\w+)\(/g)].map((m) => m[1] || m[2]));
  assert.ok(usados.size >= 7, "desarrollos.js no usa el contrato"); assert.ok(!/firebasejs|getFirestore|collection\(|cloudinary/.test(de), "desarrollos.js toca la base por su cuenta");
  for (const f of fs.readdirSync(".").filter((x) => x.endsWith(".js") && x !== "firebase-init.js")) assert.ok(!/datos\/conector-1/.test(fs.readFileSync(f, "utf8").replace(/^\s*(\/\/|\*).*$/gm, "")), f + " tiene escrita la dirección del contrato");
  assert.ok(/"desarrollos\.js"/.test(fs.readFileSync("sw.js", "utf8")), "desarrollos.js no está en el SHELL"); assert.match(fs.readFileSync("conexiones.js", "utf8"), /id: "panel"/);
  // lo que ya conectó se toca y lleva a su pantalla (30-dic: «Ahí no hace nada»), y el toque lo atiende alguien
  const cx = fs.readFileSync("conexiones.js", "utf8"); for (const m of cx.matchAll(/id: "\w+", abre: "(\w+)"/g)) assert.ok(new RegExp(`\\n  ${m[1]}(\\(|: )`).test(sp), "no hay pantalla " + m[1]); assert.equal([...cx.matchAll(/abre: "/g)].length, 4); assert.match(fs.readFileSync("simple.js", "utf8"), /"v-conexiones"\]\) atender/);
  // elegir una imagen son DOS entradas (cámara y archivos) y se sube al mandar
  assert.match(sp, /elegir\("Sacar una foto", true\)[\s\S]*elegir\("Elegir una imagen", false\)/); assert.match(de, /archivos: obs\.fotos/);
  assert.match(fs.readFileSync("simple.js", "utf8"), /params\.get\("observar"\)/);
  const cp = ["../datos-taller", "../datos2", "../datos"].map((d) => path.join(d, "conector-1.js")).find((f) => fs.existsSync(f));
  if (!cp) { console.log("      (no está datos al lado: no se compara con su OFRECE)"); return; }
  const base = JSON.parse(fs.readFileSync(cp, "utf8").match(/base: Object\.freeze\((\[[^\]]*\])/)[1]);
  for (const n of usados) assert.ok(base.includes(n), "api." + n + " no está en el OFRECE del panel");
});
prueba("casaverde-3: una tarea de Casa Verde se anota, se mueve y se pasa por el conector; la de un grupo terminado no aparece", () => {
  const cv = fs.readFileSync("casaverde.js", "utf8"), si = fs.readFileSync("simple.js", "utf8"), ap = fs.readFileSync("app.js", "utf8");
  assert.match(cv, /CV\.Core\.crear\(/); assert.match(cv, /CV\.Core\.cambiarDia\(/); assert.match(cv, /pasadaA: "cv:" \+ nueva/);
  assert.match(si, /an\.cv/); assert.match(ap, /CV\.Dia\.vivas/);
  const pasar = cv.slice(cv.indexOf("export async function pasarACV")); assert.ok(pasar.indexOf("crearCV(") < pasar.indexOf("updateDoc("), "primero existe allá, después se cierra acá");
});

titulo("nucleo-53 · explorar-1: deseos que propone Claude y las exploraciones (6-dic-2026)");
const PX = { id: "p1", clase: "deseo", estado: "pendiente", datos: { titulo: "Instituto Çarakura", lugar: "Ratones", grupo: "comunidades-canasvieiras",
  grupoNombre: "Comunidades cerca", orden: 2, paraQuien: "familia", detalle: "Permacultura", para: ["a", "b"],
  imagenes: ["https://x.org/a.jpg", "http://inseguro.org/b.jpg", "javascript:alert(1)"], enlaces: [{ t: "Sitio", url: "https://x.org" }, { t: "malo", url: "ftp://x" }] } };
prueba("deseoDePropuesta: la forma de la regla v10, con la sesión de quien acepta, y sólo https", () => {
  const d = deseoDePropuesta(PX, "yo");
  assert.equal(d.uid, "yo"); assert.equal(d.estado, "deseo"); assert.equal(d.para, "familia"); assert.equal(d.propuesta, "p1");
  assert.equal(d.grupo, "comunidades-canasvieiras");
  assert.deepEqual(d.imagenes, ["https://x.org/a.jpg"]); assert.equal(d.imagen, "https://x.org/a.jpg");
  assert.deepEqual(d.enlaces, [{ t: "Sitio", url: "https://x.org" }]);
  assert.ok(d.titulo.length <= 120 && !("dias" in d));
  assert.equal(deseoDePropuesta({ datos: { titulo: "  " } }, "yo"), null);
  assert.equal(deseoDePropuesta({ id: "z", datos: { titulo: "x", grupo: "Mal Grupo!" } }, "yo").grupo, undefined);
});
prueba("exploracion: en orden, con el deseo que salió de cada propuesta y en qué está", () => {
  const ps = [PX, { id: "p0", clase: "deseo", estado: "aprobada", resultadoId: "d9", datos: { titulo: "Céu do Patriarca", grupo: "comunidades-canasvieiras", orden: 1 } },
    { id: "p3", clase: "deseo", estado: "descartada", datos: { titulo: "Bosc", grupo: "comunidades-canasvieiras", orden: 3 } },
    { id: "otro", clase: "deseo", estado: "pendiente", datos: { titulo: "Otra cosa", grupo: "otro-grupo" } },
    { id: "ag", clase: "agenda", estado: "pendiente", datos: { titulo: "No", grupo: "comunidades-canasvieiras" } }];
  const x = exploracion(ps, [{ id: "d9", estado: "agendado", propuesta: "p0" }], "comunidades-canasvieiras");
  assert.equal(x.nombre, "Comunidades cerca");
  assert.deepEqual(x.lugares.map((l) => [l.id, l.estado]), [["p0", "agendado"], ["p1", "propuesto"], ["p3", "descartado"]]);
  assert.deepEqual(x.cuenta, { total: 3, enDeseos: 1, propuestos: 1 });
  assert.equal(exploracion(ps, [], "no-existe"), null);
  assert.ok(esGrupoValido("comunidades-canasvieiras") && !esGrupoValido("a/b") && !esGrupoValido(""));
});
prueba("compras-9: «Quitar las realizadas» en las dos listas, y las de Casa Verde sólo por su contrato", () => {
  const sp = fs.readFileSync("simple-pantallas.js", "utf8"), co = fs.readFileSync("compras.js", "utf8");
  assert.match(sp, /hace\("quitarCompradas", l\.id\)/); assert.match(sp, /hace\("quitarCompradasCV"\)/);
  assert.match(sp, /quitarCompradas: \(id\)/); assert.match(sp, /quitarCompradasCV: \(\)/);
  assert.match(co, /CV\.Core\.quitarComprados\(id,/); assert.match(co, /data-limpiar-cv/);
});
prueba("cerrar las búsquedas (nucleo-58): cierra lo de todas las exploraciones, queda lo elegido y no toca un deseo suelto", () => {
  const p = (id, m = {}, d = {}) => ({ id, clase: "deseo", estado: "pendiente", ...m, datos: { titulo: id, grupo: "g-1", ...d } });
  const ps = [p("a"), p("a-v2", {}, { reemplaza: "a", para: [] }), p("b", {}, { grupo: "g-2" }), p("ya", { estado: "aprobada" })];
  const ds = [{ id: "d1", titulo: "Sí", grupo: "g-1", estado: "deseo", claude: "Elegida: es ésta." }, { id: "d2", titulo: "No", grupo: "g-2", estado: "deseo" },
    { id: "d3", titulo: "Suelto", estado: "deseo" }, { id: "d4", titulo: "Viejo", grupo: "g-1", estado: "descartado" }];
  assert.deepEqual(lugaresAbiertos(ps, ds).map((x) => [x.id, x.elegido]), [["d1", true], ["d2", false], ["a", false], ["b", false]]);
  assert.deepEqual(cierreDeBusquedas(ps, ds, ["d1"]), { deseos: ["d2"], propuestas: ["a", "a-v2", "b"] });
  assert.deepEqual(cierreDeBusquedas(ps, ds, ["d1", "a"]), { deseos: ["d2"], propuestas: ["b"] });
});
prueba("explorar: el agente sólo PROPONE; aceptar crea el deseo con mi sesión y cierra la propuesta con los campos de la regla", () => {
  const x = fs.readFileSync("explorar.js", "utf8"), sw = fs.readFileSync("sw.js", "utf8"), a = fs.readFileSync("app.js", "utf8");
  assert.match(x, /deseoDePropuesta\(p, E\.yo\.uid\)/);
  assert.match(x, /\{ estado: "aprobada", decididoPor: E\.yo\.uid, decididoEn: F\.serverTimestamp\(\), resultadoId: ref\.id \}/);
  assert.match(sw, /"explorar\.js"/, "explorar.js va en el SHELL");
  assert.match(a, /params\.get\("explorar"\)/);
  assert.match(a, /F\.where\("clase", "==", "deseo"\)/);
  assert.ok(!/<img[^>]*src="\$\{(?!esc\()/.test(x), "toda dirección de imagen pasa por esc");
});
prueba("hoy-7: Hoy tiene el acceso a los deseos y a lo que Claude buscó (Mauro: «poné el acceso a los deseos en Hoy»)", () => {
  const h = fs.readFileSync("hoy.js", "utf8"), a = fs.readFileSync("app.js", "utf8"), d = fs.readFileSync("deseos.js", "utf8");
  assert.match(h, /v\.append\(accesoDeseos\(\)\)/);
  assert.match(h, /p\.clase === "deseo" && p\.estado === "pendiente" && paraMi\(p, E\.yo\.uid\)/);
  assert.match(a, /ganchos\.irADeseos = \(\) => \{ irA\("pizarra"\)/);
  assert.match(d, /<h2 data-lista-deseos>/, "el salto encuentra el título de la lista");
});
prueba("nucleo-54: lo que pide cada lugar, en orden y sin vacíos", () => {
  assert.deepEqual(requisitosDe({ requisitos: { condiciones: "c", plata: "p", filosofia: "  " } }).map((r) => r.k), ["plata", "condiciones"]);
  assert.deepEqual(requisitosDe({}), []);
});
prueba("nucleo-54: a un colectivo, sus escuelas más cerca (de cualquier exploración, sin lo descartado ni lo de su tipo)", () => {
  const L = (id, tipoLugar, lat, lng, grupo, estado = "pendiente") => ({ id, clase: "deseo", estado, datos: { titulo: id, tipoLugar, coords: { lat, lng }, grupo } });
  const col = L("col", "colectivo", -27.47, -48.46, "g-col");
  const ps = [col, L("esc-cerca", "escuela", -27.471, -48.462, "g-esc"), L("esc-lejos", "escuela", -27.6, -48.5, "g-esc"),
    L("esc-no", "escuela", -27.47, -48.46, "g-esc", "descartada"), L("otro-col", "colectivo", -27.47, -48.46, "g-col"),
    { id: "sin", clase: "deseo", estado: "pendiente", datos: { titulo: "sin coords", tipoLugar: "escuela", grupo: "g-esc" } }];
  const c = cercanos(ps, col);
  assert.deepEqual(c.map((x) => x.id), ["esc-cerca", "esc-lejos"]);
  assert.equal(c[0].grupo, "g-esc");
  assert.ok(c[0].km < 1 && c[1].km > 14 && c[1].km < 16, "en km, con un decimal");
  assert.ok(Math.abs(distanciaKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) - 111.2) < 0.2);
  assert.deepEqual(cercanos(ps, { id: "x", datos: { tipoLugar: "escuela" } }), [], "sin coordenadas no hay cercanos");
});
prueba("conReemplazos: la ficha vieja con los datos de la nueva, su estado y su para; la nueva no se cuenta como decisión", () => {
  const ps = [{ id: "a", clase: "deseo", estado: "aprobada", resultadoId: "d1", datos: { titulo: "viejo", para: ["u"], grupo: "g-1" } },
    { id: "a-v2", clase: "deseo", estado: "pendiente", datos: { titulo: "nuevo", reemplaza: "a", para: [], grupo: "g-1", requisitos: { plata: "gratis" } } },
    { id: "a-v3", clase: "deseo", estado: "pendiente", datos: { titulo: "más nuevo", reemplaza: "a", para: [], grupo: "g-1" } },
    { id: "huerfano", clase: "deseo", estado: "pendiente", datos: { titulo: "x", reemplaza: "no-existe", para: [], grupo: "g-1" } }];
  const r = conReemplazos(ps);
  assert.deepEqual(r.map((p) => [p.id, p.estado, p.datos.titulo]), [["a", "aprobada", "más nuevo"]]);
  assert.deepEqual(r[0].datos.para, ["u"]); assert.ok(!("reemplaza" in r[0].datos));
  const x = exploracion(ps, [{ id: "d1", propuesta: "a", estado: "deseo" }], "g-1");
  assert.deepEqual(x.lugares.map((l) => [l.titulo, l.estado]), [["más nuevo", "deseo"]]);
  assert.ok(!ps.slice(1).some((p) => p.datos.para.length), "una versión no es para nadie: no la cuentan Pizarra, Hoy ni Android");
});
prueba("v27: el agente edita el CONTENIDO de sus fichas de deseos y presenta mejor los deseos; nunca estado, dueño, ni otra clase de propuesta", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  const prop = /match \/propuestas\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  assert.match(prop, /allow update: if esAgente\(\)\s+&& resource\.data\.clase == 'deseo' && resource\.data\.fuente == 'claude'/);
  assert.match(prop, /\.hasOnly\(\['datos', 'resumen', 'actualizadoEn'\]\)/);
  assert.ok(!/allow (create|delete): if esAgente\(\)(?![^;]*estado == 'pendiente')/.test(prop), "el agente sólo crea pendientes y no borra");
  const des = /match \/deseos\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  const campos = /allow update: if esAgente\(\)[\s\S]*?hasOnly\(\[([\s\S]*?)\]\)/.exec(des)[1];
  for (const no of ["'uid'", "'estado'", "'creadoEn'"]) assert.ok(!campos.includes(no), "el agente no toca " + no);
  assert.ok(!/allow (create|delete): if esAgente/.test(des), "el agente no crea ni borra deseos");
});
prueba("v28: comentarios en las fichas — cada uno a su nombre, sólo lo suyo se corrige o borra; la pantalla pide sólo los de la exploración abierta", () => {
  const r = fs.readFileSync("firestore.rules", "utf8"), x = fs.readFileSync("explorar.js", "utf8");
  const c = /match \/comentarios\/\{id\} \{([\s\S]*?)\n    \}/.exec(r)[1];
  assert.match(c, /allow read: if esPersona\(\) \|\| esAgente\(\);/);
  assert.match(c, /request\.resource\.data\.uid == request\.auth\.uid/);
  assert.match(c, /allow delete: if esPersona\(\) && resource\.data\.uid == request\.auth\.uid;/);
  assert.match(x, /F\.where\("grupo", "==", abierto\)/);
  assert.match(x, /\{ uid: E\.yo\.uid, sobre, grupo: abierto, texto, creadoEn: F\.serverTimestamp\(\) \}/);
  assert.match(x, /document\.activeElement\.matches\("textarea, input"\)\) return;/, "no se borra lo que se está escribiendo");
});
prueba("CLASES_PROPONE es la misma que la de la Pizarra (si está al lado)", () => {
  const kt = "../pizarra/app/src/main/java/com/maurogasta/pizarra/Logica.kt";
  if (!fs.existsSync(kt)) { console.log("      (no está pizarra al lado: no se compara)"); return; }
  const deKt = /val CLASES_PROPONE = listOf\(([^)]*)\)/.exec(fs.readFileSync(kt, "utf8"))[1].match(/"(\w+)"/g).map((q) => q.slice(1, -1));
  const deJs = /CLASES_PROPONE = \[([^\]]*)\]/.exec(fs.readFileSync("propone.js", "utf8"))[1].match(/"(\w+)"/g).map((q) => q.slice(1, -1));
  assert.deepEqual(deKt, deJs);
});

/* nucleo-56 (12-dic-2026): el país de un gasto y el global. Mauro: las transferencias a
   Prex o «Prex a Prex ARG» son gastos; lo de Argentina se gastó allá; Brasil cuenta aunque
   sea en otra moneda; cada moneda aparte. */
prueba("paisDeGasto: lo dice el movimiento, el banco, el medio o la moneda; «CARGA» no es Argentina; el dólar suelto no se adivina", () => {
  assert.equal(paisDeGasto({ pais: "BR", moneda: "UYU" }), "BR");
  assert.equal(paisDeGasto({ comercio: "Envío Prex a Prex ARG", medio: "prex-mauro", moneda: "USD" }), "AR");
  assert.equal(paisDeGasto({ comercio: "Hotel en Argentina", moneda: "UYU" }), "AR");
  assert.equal(paisDeGasto({ comercio: "CARGA TRANSFERENCIA BANCARIA", medio: "prex-mauro", moneda: "USD" }), "UY");
  assert.equal(paisDeGasto({ medio: "btg-flor", moneda: "BRL" }), "BR");
  assert.equal(paisDeGasto({ medio: "sistema-viejo", moneda: "BRL" }), "BR");
  assert.equal(paisDeGasto({ moneda: "BRL" }), "BR");
  assert.equal(paisDeGasto({ moneda: "UYU" }), "UY");
  assert.equal(paisDeGasto({ moneda: "USD" }), "");
  assert.deepEqual(Object.keys(PAISES), ["UY", "BR", "AR"]);
});
const GL = [
  ...["2026-08", "2026-09", "2026-10"].flatMap((mes) => [1, 2, 3].map((d) => ({ tipo: "salio", categoria: "comida", monto: 100, moneda: "UYU", fecha: `${mes}-0${d}`, medio: "prex-mauro", comercio: "Super" }))),
  ...["2026-08", "2026-09", "2026-10"].flatMap((mes) => [1, 2, 3].map((d) => ({ tipo: "salio", categoria: "casa", monto: 50, moneda: "BRL", fecha: `${mes}-1${d}`, medio: "btg-flor", comercio: "Mercado" }))),
  { tipo: "salio", categoria: "otros", monto: 300, moneda: "USD", fecha: "2026-09-15", medio: "prex-mauro", comercio: "Envío Prex a Prex ARG" },
  { tipo: "salio", categoria: "otros", monto: 40, moneda: "UYU", fecha: "2026-09-16", medio: "prex-mauro", comercio: "Envío Prex a Prex ARG" },
];
prueba("globalPorPais: cada país y moneda aparte, Argentina cuenta, y los países suman lo que dice el Año", () => {
  const g = globalPorPais(GL, { hasta: "2026-10-31" });
  assert.deepEqual(g.paises.map((p) => p.pais), ["UY", "BR", "AR"]);
  const uy = g.paises[0].monedas, br = g.paises[1].monedas, ar = g.paises[2].monedas;
  assert.equal(uy.UYU.ultimos12, 900); assert.equal(br.BRL.ultimos12, 450); assert.equal(ar.USD.ultimos12, 300); assert.equal(ar.UYU.ultimos12, 40);
  assert.ok(!uy.BRL && !br.UYU, "no se mezclan las monedas");
  // el Año de siempre dice lo mismo que la suma de los países, por moneda
  const base = baseAnual(GL, { hasta: "2026-10-31" });
  for (const mon of Object.keys(base)) assert.equal(Math.round(g.total[mon].anual * 100), Math.round(base[mon].anual * 100), mon);
});
prueba("serieMensual: 12 meses con ceros, por moneda y por país", () => {
  const s = serieMensual(GL, { hasta: "2026-10-31" });
  assert.equal(s.UYU.length, 12); assert.equal(s.UYU[11].mes, "2026-10"); assert.equal(s.UYU[11].salio, 300);
  assert.equal(s.UYU[0].salio, 0);
  assert.equal(serieMensual(GL, { hasta: "2026-10-31", pais: "AR" }).UYU[10].salio, 40);
  assert.deepEqual(serieMensual(GL, {}), {});
});

prueba("nucleo-57: «Suscripciones y herramientas» es un gasto como cualquiera y cuenta en el Año y en el Global", () => {
  assert.equal(CATEGORIAS.suscripciones.tipo, "salio");
  const ms = [1, 2, 3].map((d) => ({ tipo: "salio", categoria: "suscripciones", monto: 20, moneda: "USD", fecha: `2026-10-0${d}`, medio: "prex-mauro", comercio: "Claude" }));
  assert.equal(baseAnual(ms, { hasta: "2026-10-31" }).USD.gastado, 60);
  assert.equal(globalPorPais(ms, { hasta: "2026-10-31" }).total.USD.ultimos12, 60);
});

titulo("Plata → Costo de vida (costo-3, 13-dic-2026)");
const { huellaAjustes, mensajeValido, armarPaquete } = await import("./costo.js");
const CD = await import("./costo-datos.js");
prueba("costo-3: la solapa existe, los archivos están en el cascarón y los sellos de caché subieron", () => {
  const pl = fs.readFileSync("plata.js", "utf8"), sw = fs.readFileSync("sw.js", "utf8");
  assert.match(pl, /costo: "Costo de vida"/);
  assert.match(pl, /sub === "costo" && v\.querySelector\("\.costo-marco"\)/, "con el marco puesto no se redibuja");
  for (const f of ["costo.js", "costo-datos.js", "costo-vida.html"]) assert.ok(sw.includes(`"${f}"`), f + " en SHELL");
  assert.match(sw, /estilos\.css\?v=50/); assert.match(fs.readFileSync("index.html", "utf8"), /estilos\.css\?v=50/);
  assert.match(fs.readFileSync("estilos.css", "utf8"), /\.costo-marco/);
});
prueba("costo-3: el repo es público y NO lleva ninguna cifra, año ni proveedor de la familia (ni en el código ni en la página)", () => {
  const MALOS = /\b20(2[4-9]|3\d)\b|R\$\s?\d|U\$S\s?\d|Celesc|CASAN|\bBTG\b|Prex|Hotmart|SUCIVE|\bUTE\b|\bOSE\b|ANTEL|CASMU|livingcost|globalcostdata/;
  for (const f of ["costo.js", "costo-datos.js", "costo-vida.html"]) {
    const t = fs.readFileSync(f, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l) && !/costo-vida\.html|dic-2026/.test(l)).join("\n");
    const m = MALOS.exec(t.replace(/Débito[s]? [a-zA-Z ]*Brasil/g, ""));
    assert.equal(m, null, f + " trae «" + (m && m[0]) + "»");
  }
});
prueba("costo-3: la página parsea, no trae datos y espera que Timón se los mande (sólo de su ventana padre)", () => {
  const h = fs.readFileSync("costo-vida.html", "utf8");
  const sc = /<script>\n([\s\S]*)<\/script>/.exec(h)[1];
  new vm.Script(sc);   // lanza si no parsea
  assert.match(sc, /window\.__arrancar=function\(D,AJ\)/);
  assert.match(sc, /e\.source!==parent/);
  assert.doesNotMatch(sc, /claude\.use|localStorage\.setItem\('costo-vida-pedidos|fetch\(|XMLHttpRequest|WebSocket|importScripts/, "la página no sale a ningún lado");
  assert.doesNotMatch(h, /<link[^>]+href=|<script[^>]+src=/, "ningún recurso externo");
});
prueba("costo-3: el marco está aislado (sin allow-same-origin) y sólo escucha a SU ventana", () => {
  const c = fs.readFileSync("costo.js", "utf8");
  assert.match(c, /setAttribute\("sandbox", "allow-scripts"\)/);
  assert.equal((c.match(/setAttribute\("sandbox"/g) || []).length, 1, "un solo marco, un solo sandbox");
  assert.doesNotMatch(c.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n"), /allow-same-origin|allow-top-navigation|allow-popups|allow-forms/);
  assert.match(c, /e\.source !== ventana/);
  assert.doesNotMatch(c, /from "https?:\/\//, "ningún SDK ni red acá: toda escritura va por F");
  assert.match(c, /F\.updateDoc\(ref\(\), \{ \.\.\.campos, editadoEn/, "cada edición REEMPLAZA su campo (lo que se borra, se borra)");
  assert.doesNotMatch(c, /innerHTML = `[^`]*\$\{(?!esc\()[a-zA-Z.]+\}/, "nada de la base entra al HTML sin esc()");
});
prueba("costo-3: mensajeValido sólo deja pasar lo de nuestro marco y con la forma esperada", () => {
  const w = {}, otra = {};
  assert.deepEqual(mensajeValido({ source: w, data: { costo: "alto", px: 812.2 } }, w), { tipo: "alto", px: 813 });
  assert.equal(mensajeValido({ source: otra, data: { costo: "alto", px: 800 } }, w), null, "de otra ventana, nada");
  assert.equal(mensajeValido({ source: w, data: { costo: "alto", px: -5 } }, w), null);
  assert.equal(mensajeValido({ source: w, data: { costo: "alto", px: 9e9 } }, w), null);
  assert.deepEqual(mensajeValido({ source: w, data: { costo: "listo" } }, w), { tipo: "listo" });
  assert.equal(mensajeValido({ source: w, data: { costo: "ajustes", ajustes: [1] } }, w), null, "un arreglo no son ajustes");
  assert.equal(mensajeValido({ source: w, data: { costo: "otra" } }, w), null);
  assert.equal(mensajeValido({ source: null, data: { costo: "listo" } }, null), null, "sin marco, nada");
  const a = { infl: 20, pres: { UY: [1, 0] } };
  assert.deepEqual(mensajeValido({ source: w, data: { costo: "ajustes", ajustes: a } }, w), { tipo: "ajustes", ajustes: a });
  assert.equal(huellaAjustes({ a: 1, b: { y: [1, 2], x: 2 } }), huellaAjustes({ b: { x: 2, y: [1, 2] }, a: 1 }));
  assert.notEqual(huellaAjustes({ t: [1, 0] }), huellaAjustes({ t: [0, 1] }), "el orden de una lista sí cuenta");
});
const REG = [
  { rubro: "Luz", desc: "PROV-LUZ" }, { rubro: "Agua", desc: "\\bPROV-AGUA\\b" },
  { rubro: null, cat: ["actividades"] }, { rubro: "Alimentación", cat: ["comida"], desc: "SUPER-X" }, { rubro: "Mala", desc: "(" },
];
prueba("costo-datos: lo gastado sale de los extractos y movimientos vivos, por mes, moneda y rubro (sin mezclar monedas)", () => {
  const ex = [
    { clase: "gasto", fecha: "2026-01-05", monto: 100, moneda: "UYU", desc: "PROV-LUZ 123456", categoria: "casa" },
    { clase: "gasto", fecha: "2026-01-20", monto: 50, moneda: "UYU", desc: "prov-luz otra", categoria: "casa" },
    { clase: "gasto", fecha: "2026-01-21", monto: 7, moneda: "USD", desc: "PROV-LUZ", categoria: "casa" },
    { clase: "gasto", fecha: "2026-02-02", monto: 30, moneda: "BRL", desc: "algo", categoria: "comida" },
    { clase: "gasto", fecha: "2026-02-03", monto: 99, moneda: "BRL", desc: "paseo", categoria: "actividades" },
    { clase: "gasto", fecha: "2026-02-04", monto: 5, moneda: "BRL", desc: "sin regla", categoria: "otros" },
    { clase: "gasto", fecha: "2026-02-04", monto: 8, moneda: "BRL", desc: "PROV-AGUA", categoria: "casa", estado: "excluido" },
    { clase: "revisar", fecha: "2026-02-04", monto: 1, moneda: "BRL", desc: "PROV-AGUA", categoria: "casa" },
    { clase: "entrada", fecha: "2026-02-04", monto: 500, moneda: "BRL", desc: "cobro", categoria: "ingreso" },
    { clase: "gasto", fecha: "2025-12-31", monto: 3, moneda: "UYU", desc: "PROV-LUZ", categoria: "casa" },
  ];
  const mv = [
    { fecha: "2026-01-09", monto: 10, moneda: "UYU", comercio: "SUPER-X", categoria: "comida" },
    { fecha: "2026-01-09", monto: 11, moneda: "UYU", comercio: "SUPER-X", categoria: "comida", extracto: "x1" },
    { fecha: "2026-01-09", monto: 12, moneda: "UYU", comercio: "SUPER-X", categoria: "negocio" },
    { fecha: "2026-01-09", monto: 13, moneda: "UYU", comercio: "SUPER-X", categoria: "comida", cuenta: "casa-verde" },
  ];
  const r = CD.gastosPorRubro({ extractos: ex, movs: mv, reglas: REG, periodo: "2026-01" });
  const get = (mes, mon, rub) => (r.filas.find((f) => f.mes === mes && f.moneda === mon && f.rubro === rub) || {}).valor;
  assert.equal(get("2026-01", "UYU", "Luz"), 150, "la regla no distingue mayúsculas y el año anterior no entra");
  assert.equal(get("2026-01", "USD", "Luz"), 7, "cada moneda aparte");
  assert.equal(get("2026-01", "UYU", "Alimentación"), 23, "el movimiento propio y el que pagó la familia por Casa Verde: no el repetido de un extracto ni el negocio");
  assert.equal(get("2026-02", "BRL", "Alimentación"), 30);
  assert.equal(get("2026-02", "BRL", CD.SIN_CLASIFICAR), 5);
  assert.equal(get("2026-02", "BRL", "Agua"), undefined, "lo excluido a mano y lo «a revisar» no cuentan");
  assert.equal(r.excluidas, 1, "las actividades se excluyen por regla");
  assert.deepEqual(r.reglasMalas, [4], "una regla mal escrita se ignora y se dice cuál");
  assert.equal(r.sinClasificar, 1); assert.equal(r.sinLista[0].desc, "sin regla");
  assert.equal(r.meses.length, 12); assert.equal(r.meses[0], "2026-01"); assert.equal(r.meses[11], "2026-12");
  assert.match(CD.filasComoTexto(r.filas), /2026-01\|UYU\|Alimentación\|23;/);
  const vacio = CD.gastosPorRubro({ extractos: ex, reglas: [], periodo: "2026-01" });
  assert.ok(vacio.filas.every((f) => f.rubro === CD.SIN_CLASIFICAR), "sin reglas todo queda sin clasificar: nada se pierde ni se inventa");
  assert.deepEqual(CD.gastosPorRubro({ extractos: ex, reglas: REG, periodo: "mal" }).filas, [], "un período inválido no calcula");
  assert.deepEqual(CD.mesesDelPeriodo("2025-11").slice(-2), ["2026-09", "2026-10"]);
});
prueba("costo-datos: cada dato editable se muestra como texto y vuelve igual; un renglón mal escrito dice cuál es", () => {
  const doc = {
    periodo: "2026-01", cambio: { fecha: "2026-01-02", txt: "un día", uyu: 40.5, brl: 5.5 },
    reglas: [{ rubro: "Luz", desc: "A|B" }, { rubro: null, cat: ["x", "y"] }, { rubro: "Alim", desc: "C", cat: ["comida"] }, { rubro: "Alim", desc: "R1|R2", reintegro: true }],
    casaVerde: [["BRL", "Luz"], ["BRL", "Agua"]],
    costos: [["UYU", "Luz", 100], ["BRL", "Agua", 0]], cobertura: { UYU: ["2026-01", "2026-03"], BRL: null, USD: null },
    facturas: { "BRL|Luz": [1, null, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, facturasPago: { "BRL|Luz": [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    notas: { "UYU|Luz": "una nota" }, textos: { faltan: "uno\ndos", "porque.Luz": "texto" },
  };
  for (const c of Object.keys(CD.CAMPOS)) {
    const r = CD.deTexto(c, CD.aTexto(c, doc[c]));
    assert.ok(r.ok, c + ": " + r.error);
    assert.deepEqual(JSON.parse(JSON.stringify(r.valor)), doc[c], "ida y vuelta de " + c);
  }
  assert.match(CD.deTexto("casaVerde", "BRL Luz").error, /Renglón 1/);
  assert.match(CD.deTexto("casaVerde", "BRL | Luz\nBRL | Luz").error, /ya está/);
  assert.match(CD.deTexto("reglas", "- (reintegro) => X").error, /reintegro/);
  assert.match(CD.deTexto("reglas", "Alim (reintegro) =>  @ comida").error, /qué buscar/);
  assert.match(CD.deTexto("periodo", "2026-13").error, /AAAA-MM/);
  assert.match(CD.deTexto("cambio", "UYU: 40\nBRL: 0").error, /BRL|cero|Faltan/);
  assert.match(CD.deTexto("reglas", "Luz => (").error, /Renglón 1/);
  assert.match(CD.deTexto("reglas", "Luz").error, /Renglón 1/);
  assert.match(CD.deTexto("costos", "UYU | Luz | x").error, /Renglón 1/);
  assert.match(CD.deTexto("facturas", "BRL|Luz: 1, 2").error, /12 valores/);
  assert.match(CD.deTexto("facturasPago", "BRL|Luz: " + Array(12).fill(2).join(",")).error, /0 o 1/);
  assert.match(CD.deTexto("cobertura", "UYU: enero").error, /AAAA-MM/);
  assert.equal(CD.deTexto("otro", "x").ok, false);
});
prueba("costo-3: el paquete que recibe la página junta lo vivo con lo editable, y sin ajustes la página arranca igual", () => {
  const calc = CD.gastosPorRubro({ extractos: [], reglas: REG, periodo: "2026-01" });
  const p = armarPaquete({ costos: [["UYU", "Luz", 1]], notas: { a: "b" }, ajustes: { infl: 3 } }, calc);
  assert.equal(p.datos.meses.length, 12); assert.equal(p.datos.datos, ""); assert.deepEqual(p.datos.costos, [["UYU", "Luz", 1]]);
  assert.deepEqual(p.ajustes, { infl: 3 }); assert.deepEqual(p.datos.facturas, {});
  assert.equal(armarPaquete({}, calc).ajustes, null);
});
prueba("costo-3: no hace falta publicar reglas: `familia/` ya deja leer y escribir a las personas y al agente", () => {
  const r = fs.readFileSync("firestore.rules", "utf8");
  assert.match(r, /match \/familia\/\{doc\}\s*\{\s*allow read, create, update: if esPersona\(\) \|\| esAgente\(\);/);
});

prueba("costo-3: un reintegro (IVA, crédito directo) baja el rubro sólo si una regla «(reintegro)» lo reclama; una devolución sin regla no toca nada", () => {
  const reglas = [{ rubro: "Alim", cat: ["comida"] }, { rubro: "Cel", desc: "RECARGA" }, { rubro: "Cel", desc: "REDIVA.*RECARGA", reintegro: true }, { rubro: "Alim", desc: "REDIVA|CRED", reintegro: true }];
  const ex = [
    { clase: "gasto", fecha: "2026-03-02", monto: 1000, moneda: "UYU", desc: "COMPRA SUPER", categoria: "comida", sentido: "salio" },
    { clase: "devuelto", fecha: "2026-03-02", monto: 20, moneda: "UYU", desc: "REDIVA SUPER", sentido: "entro" },
    { clase: "devuelto", fecha: "2026-03-05", monto: 100, moneda: "UYU", desc: "CRED DIRECTO SUPER", sentido: "entro" },
    { clase: "gasto", fecha: "2026-03-09", monto: 100, moneda: "UYU", desc: "COMPRA RECARGA", categoria: "casa", sentido: "salio" },
    { clase: "devuelto", fecha: "2026-03-09", monto: 2, moneda: "UYU", desc: "REDIVA RECARGA", sentido: "entro" },
    { clase: "devuelto", fecha: "2026-03-10", monto: 50, moneda: "USD", desc: "Suscripción (devolución)", sentido: "entro" },
    { clase: "devuelto", fecha: "2026-03-11", monto: 50, moneda: "UYU", desc: "REDIVA SUPER", sentido: "salio" },
    { clase: "devuelto", fecha: "2026-03-12", monto: 30, moneda: "UYU", desc: "REDIVA SUPER", sentido: "entro", estado: "excluido" },
  ];
  const r = CD.gastosPorRubro({ extractos: ex, movs: [], reglas, periodo: "2026-01" });
  const get = (rub, mon = "UYU") => (r.filas.find((f) => f.mes === "2026-03" && f.moneda === mon && f.rubro === rub) || {}).valor;
  assert.equal(get("Alim"), 880, "1000 menos 20 y 100, y no los que salen ni los excluidos");
  assert.equal(get("Cel"), 98, "cada reintegro le resta a SU rubro (el de la recarga no baja la comida)");
  assert.equal(r.reintegros, 3);
  assert.equal(r.filas.filter((f) => f.moneda === "USD").length, 0, "una devolución completa sin regla no suma ni resta");
  assert.equal(r.sinClasificar, 0);
  const solo = CD.gastosPorRubro({ extractos: [{ clase: "devuelto", fecha: "2026-03-02", monto: 20, moneda: "UYU", desc: "REDIVA SUPER", sentido: "entro" }], movs: [], reglas, periodo: "2026-01" });
  assert.equal(solo.filas.length, 0, "los reintegros solos no dejan un rubro en negativo");
  const sin = CD.compilarReglas([{ rubro: "A", desc: "x", reintegro: true }, { rubro: "B", desc: "x" }]);
  assert.equal(CD.rubroDe({ desc: "x" }, sin).rubro, "B", "una regla de reintegro nunca clasifica un gasto");
  assert.equal(CD.rubroDeReintegro({ desc: "x" }, sin), "A");
});
prueba("costo-3: lo de Casa Verde que paga la familia cuenta como cualquier otro gasto (criterio del 13-dic-2026) y el listado de fijos de Casa Verde viaja a la página", () => {
  const mv = [{ fecha: "2026-03-09", monto: 40, moneda: "BRL", comercio: "luz-x", categoria: "casa", cuenta: "casa-verde" }, { fecha: "2026-03-09", monto: 99, moneda: "BRL", comercio: "seña", categoria: "negocio", cuenta: "casa-verde" }];
  const r = CD.gastosPorRubro({ extractos: [], movs: mv, reglas: [{ rubro: "Luz", desc: "luz-x" }], periodo: "2026-01" });
  assert.deepEqual(r.filas.map((f) => [f.rubro, f.valor]), [["Luz", 40]], "el gasto fijo cuenta; el neto del negocio no");
  const calc = CD.gastosPorRubro({ extractos: [], reglas: [], periodo: "2026-01" });
  assert.deepEqual(armarPaquete({ casaVerde: [["BRL", "Luz"]] }, calc).datos.casaVerde, [["BRL", "Luz"]]);
  assert.deepEqual(armarPaquete({}, calc).datos.casaVerde, []);
});
prueba("costo-3: el comparativo suma los fijos de Casa Verde en cada escenario, en su línea, y ya no ofrece una versión «sin Casa Verde»", () => {
  const h = fs.readFileSync("costo-vida.html", "utf8");
  assert.doesNotMatch(h, /CV_BR|Sin lo de Casa Verde|sinCV/, "ni el listado en el código ni la versión que los saca");
  assert.match(h, /D\.casaVerde/, "el listado sale de la base");
  assert.match(h, /Fijos de Casa Verde \(se sostienen siempre\)/);
  assert.match(h, /Criterios de esta comparación/);
  assert.match(h, /x\.total=x\.fijos\+x\.cv\+x\.agreg/, "el total de cada escenario incluye Casa Verde");
  assert.match(h, /if\(b==='Fijos'&&esCV\(cur,c\)\)o\.cv\+=v;else o\[b\]\+=v;/, "viviendo allá, Casa Verde no se cuenta dos veces");
});

console.log("\nEl Timón simple (23-dic): otra cara, los mismos datos");
{
  const SN = await import("./simple-nucleo.js"), N59 = await import("./nucleo.js");
  const lee = (f) => fs.readFileSync(path.join(import.meta.dirname, f), "utf8");
  const sj = lee("simple.js"), sp = lee("simple-pantallas.js"), sc = lee("simple.css"), sa = lee("app.js"), si = lee("index.html"), sw2 = lee("sw.js");
  prueba("simple-nucleo: de lo escrito sale la hora, el monto, la moneda y el tema; lo que no se entiende no se inventa", () => {
    { // un renglón por chat, el último que habló primero; sin chats (no es el dueño del panel), sus aplicaciones de siempre
      const pr = (id, url, fecha, e = 0, s = 1) => ({ id, nombre: id, esperan: Array(e).fill({}), sigue: Array(s).fill({}), chat: url ? { url, nombre: "Chat " + url, ultimo: fecha ? { texto: "x", falta: "", fecha } : null } : null });
      const r = SN.porChat([pr("a", "1", "2026-12-01T00:00:00Z", 1), pr("b", "2", "2026-12-30T00:00:00Z"), pr("c", "1", "2026-12-01T00:00:00Z", 2), pr("d", "3"), pr("e", null)]);
      assert.equal(JSON.stringify(r.chats.map((c) => [c.nombre, c.proyectos.length, c.esperan, c.sigue])), JSON.stringify([["Chat 2", 1, 0, 1], ["Chat 1", 2, 3, 2], ["Chat 3", 1, 0, 1]])); assert.equal(r.sueltos.map((p) => p.id).join(), "e");
      assert.equal(SN.comienzo("corto").corto, false); const k = SN.comienzo("palabra ".repeat(60), 50); assert.ok(k.corto && k.t.length <= 51 && /palabra…$/.test(k.t));
    }
    assert.deepEqual({ ...SN.leerConHora("Dentista de Ana, 15:00") }.hora, "15:00");
    assert.equal(SN.leerConHora("Dentista de Ana, 15:00").titulo, "Dentista de Ana");
    assert.ok(!SN.leerConHora("Cambiar la lamparita").hora);
    const g = SN.leerGastoEscrito("850 en la panadería");
    assert.equal(g.monto, 850); assert.ok(!g.moneda, "sin decirla, la moneda la pone la de siempre, no el lector");
    assert.equal(SN.leerGastoEscrito("120 reales feria").moneda, "BRL"); assert.equal(SN.leerGastoEscrito("u$s 40 repuesto").moneda, "USD");
    assert.equal(SN.leerGastoEscrito("1.250,50 súper").monto, 1250.5);
    assert.ok(!SN.leerGastoEscrito("panadería").monto);
    assert.deepEqual(SN.chicosNombrados("Dentista de Ana", [{ id: "a", nombre: "Ana" }, { id: "b", nombre: "Leo" }]), ["a"]);
    assert.deepEqual(SN.chicosNombrados("Comprar bananas", [{ id: "a", nombre: "Ana" }]), [], "la palabra entera, no un pedazo");
  });
  prueba("simple-nucleo: el mes de Plata es de UNA moneda, y las otras no entran", () => {
    const ms = [{ monto: 100, moneda: "UYU", categoria: "comida", fecha: "2026-12-02" }, { monto: 900, moneda: "UYU", categoria: "ingreso", fecha: "2026-12-03" }, { monto: 50, moneda: "BRL", categoria: "comida", fecha: "2026-12-03" }, { monto: 7, moneda: "UYU", categoria: "comida", fecha: "2026-11-03" }];
    const r = SN.mesDePlata(ms, "2026-12", "UYU"); assert.equal(r.salio, 100); assert.equal(r.entro, 900); assert.equal(r.queda, 800);
    assert.equal(SN.mesDePlata(ms, "2026-12", "BRL").salio, 50);
  });
  prueba("simple: es el de todos; un teléfono puede volver al de antes, y entonces no cambia nada", () => {
    assert.match(sj, /let prendido = leer\(CLAVE\) !== "0"/); assert.match(sj, /S\.apagar = \(\) => \{ guardar\(CLAVE, "0"\)/);
    const css2 = lee("estilos.css"); assert.match(css2, /html\.en-app \{ --sa-t:0px; --sa-b:0px; \}/); assert.match(si, /classList\.add\("en-app"\)/);
    assert.ok(!/env\(safe-area-inset-(top|bottom)/.test(sc), "los respiros, por la variable: adentro de Android se contarían dos veces");
    assert.match(sj, /localStorage\.setItem|guardar\(CLAVE, "1"\)/); assert.match(sj, /q\.has\("nuevo"\)/);
    assert.match(sa, /simple\.desvestir\(\); mostrar\("entrar"\)/, "al salir no queda la barra sobre la pantalla de entrar");
    assert.match(si, /id="mas-simple"/); assert.match(sa, /\$\("mas-simple"\)\.onclick = simple\.prender/); assert.match(sp, /Volver al Timón de antes/);
    assert.match(sc, /^#s-cab, #s-cuerpo, #s-barra, #s-hoja \{ display:none; \}/m, "apagado, lo nuevo no se ve");
    assert.match(sa, /if \(simple\.encendido\(\)\) \{ simple\.pintar\(\)/); assert.match(sj, /if \(!prendido\) return;/);
  });
  prueba("simple: cada pantalla de siempre tiene su lugar, y todo destino existe", () => {
    const pant = new Set([...sp.matchAll(/^  (\w+)(?:\(x?\) \{|: \(x?\) =>)/gm)].map((m) => m[1]));
    for (const m of si.matchAll(/data-solapa="(\w+)"/g)) assert.ok(SN.PANTALLA_DE_SOLAPA[m[1]] && pant.has(SN.PANTALLA_DE_SOLAPA[m[1]]), "la solapa " + m[1] + " no tiene pantalla");
    for (const m of sp.matchAll(/irA\("(\w+)"/g)) assert.ok(pant.has(m[1]), "va a «" + m[1] + "», que no existe");
    for (const m of sp.matchAll(/\{ p: "(\w+)", n: "/g)) assert.ok(pant.has(m[1]), "«Todo» ofrece " + m[1]);
    for (const m of sp.matchAll(/S\.ir\("(\w+)"/g)) assert.ok(pant.has(m[1]), m[1]);
    for (const v of ["pizarra", "ahora", "inicio", "hoy", "agenda", "tareas", "chicos", "plata", "balance", "conexiones"]) assert.ok(new RegExp(`"${v}"`).test(sj), v);
  });
  prueba("simple: cada botón tiene quien lo atienda, y lo que se manda también", () => {
    const h = sp.slice(sp.indexOf("export const HACER = {"));
    for (const m of new Set([...sp.matchAll(/hace\("(\w+)"/g)].map((q) => q[1]))) assert.match(h, new RegExp(`(^|[\\s,{])(async )?${m}(:|\\()`, "m"), "nadie atiende «" + m + "»");
    for (const m of new Set([...sp.matchAll(/data-sform="(\w+)"/g)].map((q) => q[1]))) assert.match(sp.slice(sp.indexOf("export const MANDAR")), new RegExp(`\\b${m}:`), m);
  });
  prueba("simple: está en el SHELL, escribe por F, no trae nombres viejos ni de los chicos, y suma sólo dos escuchas acotadas", () => {
    for (const f of ["simple.js", "simple-pantallas.js", "simple-nucleo.js", "simple.css?v=8", "figtree.woff2"]) assert.ok(sw2.includes(`"${f}"`), f);
    assert.match(sw2, /"app\.js\?v=69"/); assert.match(si, /app\.js\?v=69/); assert.match(si, /simple\.css\?v=8/);
    for (const x of [sj, sp]) { assert.ok(!/gstatic/.test(x)); assert.ok(!/["`>][^"`<\n]*\b(Tiempos|Pizarra)\b[^"`<\n]*["`<]/.test(x.replace(/\/\/.*$/gm, "").replace(/PizarraApp|pintarPizarra|irAPizarra|"\.\/pizarra\.js"/g, "")), "un texto nombra la app vieja"); }
    assert.equal((sj.match(/\n  (if \(!E\.casa\) )?oir\(/g) || []).length, 2); assert.match(sj, /F\.limit\(50\)/); assert.match(sj, /F\.limit\(30\)/);
    assert.ok(fs.existsSync("figtree-OFL.txt"), "la licencia de la letra va con la letra");
  });
  prueba("simple-pantallas-4: en Mensajes se ve sólo lo mío, y en la app se abre la charla de verdad", () => {
    const src = fs.readFileSync("simple-pantallas.js", "utf8");
    const esMensajeMio = new Function("return " + src.match(/export const esMensajeMio = (.*);/)[1])();
    assert.equal(esMensajeMio({ de: "b" }, "a"), true, "a todos"); assert.equal(esMensajeMio({ de: "b", para: "a|*" }, "a"), true);
    assert.equal(esMensajeMio({ de: "b", para: "a|15" }, "a"), true); assert.equal(esMensajeMio({ de: "a", para: "b|*" }, "a"), true);
    assert.equal(esMensajeMio({ de: "claude", para: "b|15" }, "a"), false, "lo que Claude le dice a otro"); assert.equal(esMensajeMio({ de: "c", para: "ab|*" }, "a"), false);
    assert.match(src, /\?app=mensajes/);
  });
  prueba("simple-pantallas-2: cada pendiente se marca en el punto y despliega su detalle ahí; las direcciones se tocan y el resto va escapado", () => {
    const e = (x) => String(x).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
    assert.equal(SN.conEnlaces("Ver https://www.ejemplo.com/a/. Listo", e), 'Ver <a href="https://www.ejemplo.com/a/" target="_blank" rel="noopener">ejemplo.com/a</a>. Listo');
    assert.ok(!/<img|<script/.test(SN.conEnlaces("<img src=x onerror=1> <script>", e))); assert.ok(!/href/.test(SN.conEnlaces("javascript:alert(1)", e))); assert.equal(SN.conEnlaces("", e), "");
    const hj = lee("hoy.js"); assert.match(hj, /"familia", "escuela"/); assert.ok(!/window\.open/.test(hj), "el punto marca, no abre otra página");
    assert.match(lee("app.js"), /E\.escuelaDoc = /); assert.ok((sp.match(/plegable\(\{/g) || []).length >= 3, "Hoy y Todas las tareas, con el mismo renglón");
  });
  prueba("simple-pantallas-5: toda lista de cosas tiene la flechita; `fila` queda para ir a otra pantalla o cambiar un ajuste (PROTOCOLO-INTERFAZ § 16)", () => {
    const llamadas = (n) => { const out = []; for (let i = sp.indexOf(n + "({"); i >= 0; i = sp.indexOf(n + "({", i + 1)) { if (/function $/.test(sp.slice(0, i))) continue; let p = 0, j = i + n.length; for (; j < sp.length; j++) { if (sp[j] === "(") p++; if (sp[j] === ")" && !--p) break; } out.push(sp.slice(i, j + 1)); } return out; };
    const filas = llamadas("fila"), pleg = llamadas("plegable");
    for (const f of filas) { assert.ok(!/href:/.test(f), "un renglón que se va afuera sin decir de qué se trata: " + f.slice(0, 90)); assert.ok(!/tildeHTML/.test(f) || /accion: irA\("tarea"/.test(f), "algo que se tilda, sin flechita: " + f.slice(0, 90)); }
    for (const p of pleg) { assert.match(p, /dentro: \(\) =>/, p.slice(0, 90)); assert.match(p, /\bx(:|,)/); }
    for (const k of ['"esp:"', '`p:', '"blo:"', '"de:"', '"ru:"', '`c:', '`cvc:', '`res:', '"dic:"', '"fi:"']) assert.ok(sp.includes(k), "falta la flechita de " + k);
    assert.ok(pleg.length >= 12);
  });
  prueba("simple-pantallas-5: lo que se escribe en la flechita lo guarda su dueño, y lo de Casa Verde queda en Casa Verde", () => {
    const t = sp.slice(sp.indexOf("const TEXTOS = {"), sp.indexOf("function escrito("));
    for (const n of ["anotarCompra(", "anotarCompraCV(", "anotarRutina(", "anotarCV(", "guardarDetalle("]) assert.ok(t.includes(n), n);
    const cv = lee("casaverde.js"); assert.match(cv, /CV\.Core\.anotarDetalle\(id, v\)/); assert.match(cv, /CV\.Detalle\.datosDeCompra/);
    const partir = new Function("return " + sp.match(/const partir = (.*);\n/)[1])();
    assert.deepEqual(partir("cvc:abc|1/2 kg | del grande"), ["abc", "1/2 kg | del grande"]); assert.deepEqual(partir("c:l|i"), ["l", "i"]);
  });
  prueba("nucleo-59: lo de la escuela que ya marcó un adulto no vuelve, y cada renglón sabe de qué ficha es", () => {
    const r = { programadas: [{ id: "2026-12-23_a", fecha: "2026-12-23", alias: "Ana", titulo: "Muros", fichaId: "muros" }], porRevisar: [{ id: "t1", fecha: "2026-12-22", alias: "Ana", titulo: "Mapa", fichaId: "mapa" }] };
    const o = { uid: "u", hoy: "2026-12-23", escuela: "https://e/" }, l = N59.escuelaComoItems(r, o);
    assert.deepEqual(l.map((i) => [i.id, i.fichaId]), [["es:2026-12-23_a", "muros"], ["esr:t1", "mapa"]]);
    assert.deepEqual(N59.escuelaComoItems(r, { ...o, anotado: { "es:2026-12-23_a": { hecho: true }, "esr:t1": { nota: "x" } } }).map((i) => i.id), ["esr:t1"]);
  });
  const DIA = fs.existsSync("../casaverdecanas/interno/hoy-core.js") ? { ...await import("../casaverdecanas/interno/hoy-core.js"), ...await import("../casaverdecanas/interno/recorridos-core.js"), ...await import("../casaverdecanas/interno/pendientes.js") } : null;
  if (DIA) {
    const H = "2026-12-23", act = (id, x) => ({ id, titulo: id, alcance: "equipo", ...x });   // miércoles
    const acts = [act("patio", { recurrenciaDias: 2, fechaInicio: "2026-12-22", parentId: "afuera" }), act("afuera", { titulo: "Afuera" }), act("loft", { reservaId: "r", fase: "entrada", fechaInicio: H }), act("filtros", { recurrenciaDias: 7, fechaInicio: "2026-12-25" }), act("suelta", {})];
    const pedidos = [{ id: "p1", titulo: "Llaves", creadoNombre: "Beto", creadoPor: "b", para: "todos", respuestas: {} }];
    const base = { dia: DIA, esEntrada: (a) => a.fase === "entrada", acts, pedidos, uid: "a", yo: "u", hoy: H };
    prueba("nucleo-60: lo de Casa Verde sale en «Hoy» con lo que toca, lo pedido y lo atrasado; lo contestado en camino no", () => {
      const l = N59.itemsDeCasaVerde(base);
      assert.deepEqual(l.map((i) => [i.id, i.dia, i.rama, !!i.control]), [["cvp:p1", "", "", false], ["cv:patio", "2026-12-22", "Afuera", false], ["cv:loft", H, "Cabañas y huéspedes", true]]);
      assert.match(l[0].titulo, /^Beto te pide: Llaves/);
      const cola = { a: { id: "patio" }, b: { id: "pedido:p1" }, c: null, creadoEn: 1 };
      assert.deepEqual(N59.itemsDeCasaVerde({ ...base, cola, hasta: "2026-12-29" }).map((i) => i.id), ["cv:loft", "cv:filtros"]);
    });
    prueba("nucleo-60: el widget deja el tilde de Casa Verde en la cola con campos que la app de Android acepta; el control y los pedidos no se marcan ahí", () => {
      const r = N59.materializarHoy(N59.itemsDeCasaVerde(base), "u", H).renglones, de = (k) => r.find((x) => x.clave === "it:" + k);
      const a = de("cv:patio").accion, k = Object.keys(a.campos)[0];
      assert.equal(a.coleccion + "/" + a.doc, "familia/casaverde"); assert.match(k, /^[A-Za-z_][A-Za-z0-9_]{0,60}$/); assert.deepEqual(a.campos[k], { id: "patio", uid: "u", dia: H, de: "2026-12-22", estado: "hecha" }); assert.deepEqual(a.deshacer, { [k]: null });
      assert.equal(de("cv:patio").proyecto, "Casa Verde · Afuera"); assert.equal(de("cv:loft").accion.coleccion, "hoy"); assert.equal(de("cvp:p1").accion.coleccion, "hoy");
      assert.match(N59.claveCola("Uid-28.largo", "a-b/c".repeat(20)), /^[A-Za-z_][A-Za-z0-9_]{0,60}$/);
    });
    prueba("nucleo-60: los avisos los da Timón: a la mañana y a la tarde de cada día con algo, los recorridos a su hora, ya marcados para que no vayan por WhatsApp", () => {
      const items = N59.itemsDeCasaVerde({ ...base, hasta: "2026-12-29" }), rec = DIA.agendaPara([{ id: "ronda", titulo: "Ronda", hora: "21:30", dias: [4], para: "todos" }], "a");
      const l = N59.alertasDeCasaVerde({ items, recorridos: rec, horas: DIA.HORAS, uid: "u", hoy: H });
      assert.deepEqual(l.map((a) => a.dia + " " + a.hora), [H + " 09:00", H + " 18:00", "2026-12-24 09:00", "2026-12-24 18:00", "2026-12-24 21:30", "2026-12-25 09:00", "2026-12-25 18:00"]);
      assert.match(l[0].texto, /^Casa Verde hoy: Beto te pide: Llaves, patio, loft/); assert.ok(l.every((a) => a.avisada && a.uid === "u" && a.tipo === "recordatorio" && a.texto.length <= 200));
      const c = N59.cambiosDeAlertas(l, [], H, "10:00"); assert.equal(c.poner.length, 6, "la de las 9 ya pasó");
      const hay = [...l.slice(1), { id: "cv-u-2026-12-22-m", dia: "2026-12-22", hora: "09:00" }, { id: "cv-u-2026-12-26-m", dia: "2026-12-26", hora: "09:00" }];
      assert.deepEqual(N59.cambiosDeAlertas(l, hay, H, "10:00"), { poner: [], sacar: ["cv-u-2026-12-22-m", "cv-u-2026-12-26-m"] });
    });
  }
  if (DIA && DIA.encargados) prueba("nucleo-64: quién se encarga se dice en el renglón y en el widget; lo que tomó otra persona sigue ahí y no suena a la mañana", () => {
    const H = "2026-12-23", acts = [{ id: "a", titulo: "Pasto", fechaVencimiento: H, seEncarga: { b: "Beto" } }, { id: "c", titulo: "Portón", fechaVencimiento: H, seEncarga: { a: "Ana" } }, { id: "d", titulo: "Luz", fechaVencimiento: H }];
    const l = N59.itemsDeCasaVerde({ dia: DIA, esEntrada: () => false, acts, pedidos: [], uid: "a", yo: "u", hoy: H }), de = (id) => l.find((i) => i.cvId === id);
    assert.deepEqual([de("a").quien, de("c").quien, de("d").quien], ["Se encarga Beto", "Te encargás vos", ""]); assert.deepEqual([de("a").turno, de("c").turno, de("d").turno], [2, 0, 1]);
    const r = N59.materializarHoy(l, "u", H).renglones; assert.deepEqual(r.map((x) => x.proyecto).sort(), ["Casa Verde", "Casa Verde · Se encarga Beto", "Casa Verde · Te encargás vos"]); assert.ok(r.every((x) => x.accion.doc === "casaverde"));
    const av = N59.alertasDeCasaVerde({ items: l, uid: "u", hoy: H, dias: 1 }); assert.doesNotMatch(av[0].texto, /Pasto/); assert.match(av[1].texto, /Pasto/);
    assert.equal(N59.alertasDeCasaVerde({ items: [de("a")], uid: "u", hoy: H, dias: 1 }).length, 1);
    const pasa = (a, f) => N59.pasaFiltroQuien({ a: { alcance: "equipo", ...a } }, f, "u", null, "a"); assert.deepEqual([pasa(acts[0], "sin"), pasa(acts[1], "mio"), pasa(acts[2], "sin")], [false, true, true]);
  });
  prueba("nucleo-69: lo que tomé yo va primero y lo que tomó otra persona, al final, sin esconderse; una personal no cuenta", () => {
    const H = "2026-12-30", T = (id, enc, x = {}) => ({ id, titulo: id, alcance: "comun", encargados: enc, limite: H, ...x });
    const l = N59.tareasComoItems([T("a", ["b"]), T("b", []), T("c", ["u"]), T("d", ["u", "b"]), T("e", ["b"], { alcance: "personal", duenio: "u" })], [], "u", H);
    assert.deepEqual(l.map((i) => i.turno), [2, 1, 0, 0, 1]); assert.deepEqual(N59.ordenarItems(l, H).map((i) => i.tareaId), ["c", "d", "b", "e", "a"]); assert.equal(N59.materializarHoy(l, "u", H).renglones.length, 5);
    if (DIA && DIA.esAjena) { const acts = [{ id: "x", titulo: "Pasto", fechaVencimiento: H, seEncarga: { b: "Beto" } }, { id: "y", titulo: "Luz", fechaVencimiento: H, seEncarga: { a: "Ana" } }], it = N59.itemsDeCasaVerde({ dia: DIA, esEntrada: () => false, acts, uid: "a", yo: "u", hoy: H }); assert.deepEqual(N59.itemsPorLugar(it, DIA, acts, "a").map((g) => g.id), ["mias", "ajenas"]); }
    assert.match(lee("simple.css"), /\.s-fila\.ajena/); assert.match(lee("simple-pantallas.js"), /cvEncargar\(j\)/);
  });
  if (DIA && DIA.porLugar) prueba("nucleo-65: lo de Casa Verde va por lugar, en el mismo orden que allá, con lo que hay que hacer en un renglón; una carpeta abierta no se marca y lo hecho antes de tiempo sí", () => {
    const H = "2026-12-27", R = { recurrenciaDias: 7 }, acts = [{ id: "m", titulo: "Mantenimiento" }, { id: "pat", titulo: "Patio", parentId: "m" }, { id: "pis", titulo: "Piscina", parentId: "m" },
      { id: "p1", titulo: "Regar", parentId: "pat", detalle: "Las macetas\nde la entrada", fechaInicio: H, ...R }, { id: "p2", titulo: "Podar", parentId: "pat", fechaVencimiento: H }, { id: "q1", titulo: "Filtro", parentId: "pis", fechaInicio: "2026-12-26", ...R }, { id: "q2", titulo: "Bomba", parentId: "pis", fechaInicio: "2027-01-19", ...R }].map((a) => ({ alcance: "equipo", ...a }));
    const l = N59.itemsDeCasaVerde({ dia: DIA, esEntrada: () => false, acts, pedidos: [{ id: "z", titulo: "Llaves", creadoNombre: "Beto", creadoPor: "b", para: "todos", respuestas: {} }], uid: "a", yo: "u", hoy: H }), gs = N59.itemsPorLugar(l, DIA, acts);
    assert.deepEqual(gs.slice(1).map((g) => [g.nombre, g.items.map((i) => i.cvId)]), DIA.porLugar(DIA.sinResponder(acts, "a", H), acts).map((g) => [g.nombre, g.tareas.map((t) => t.id)]));
    assert.equal(gs[0].nombre, "Te piden"); assert.equal(gs.flatMap((g) => g.items).length, l.length, "no se pierde ninguno");
    const reg = l.find((i) => i.cvId === "p1"); assert.equal(reg.rama, "Patio"); assert.match(reg.linea, /Las macetas/);
    assert.equal(N59.materializarHoy([reg], "u", H).renglones[0].proyecto, "Casa Verde · Patio");
    assert.ok(DIA.tieneAdentro("pat", acts)); assert.ok(!DIA.tieneAdentro("p1", acts)); assert.ok(DIA.antesDeTiempo(acts, "a", H).some((a) => a.id === "q2" && a.dia === "2027-01-19"));
    assert.ok(DIA.sinResponder(acts, "a", N59.sumarDias(H, 400)).some((a) => a.id === "q2" && a.dia === "2027-01-19"), "la cola no la da por contestada");
    const viejo = { ...DIA, porLugar: undefined, enUnaLinea: undefined }, v = N59.itemsDeCasaVerde({ dia: viejo, esEntrada: () => false, acts, pedidos: [], uid: "a", yo: "u", hoy: H }); assert.equal(N59.itemsPorLugar(v, viejo, acts)[0].items.length, v.length, "con un conector viejo, la lista de siempre");
    assert.match(lee("app.js"), /esCarpetaCV\(a\.id\)/); assert.match(lee("casaverde.js"), /sumarDias\(E\.hoy, 400\)/);
  });
  prueba("nucleo-64: las tareas de los dos dicen quién se encarga; una personal no", () => {
    const n = (u) => ({ b: "Caro" })[u] || "";
    assert.deepEqual([["u"], ["b"], ["u", "b"], [], null].map((q) => N59.textoEncargados(q, "u", n)), ["Te encargás vos", "Se encarga Caro", "Se encargan Caro y vos", "", ""]);
    const t = (x) => ({ id: "t", titulo: "Pan", alcance: "comun", encargados: ["b"], ...x }), r = (x) => N59.materializarHoy(N59.tareasComoItems([t(x)], [], "u", "2026-12-23"), "u", "2026-12-23", { nombre: n }).renglones[0].proyecto;
    assert.equal(r({}), "Se encarga Caro"); assert.equal(r({ encargados: [] }), null); assert.equal(r({ alcance: "personal", duenio: "u" }), null);
    const sp = lee("simple-pantallas.js"); assert.match(sp, /\.hechaTarea\(t\.id, u\)/); assert.match(sp, /encargarmeCV\(x\.slice\(6\), si\)/);
  });
  prueba("app-66: se entra con la cuenta de Casa Verde y la invitación se acepta sola, con el nombre y los contactos que puso Mauro", () => {
    const a = lee("app.js"), f = a.slice(a.indexOf("async function aceptarInvitacion"), a.indexOf("/* ── Pedir acceso"));
    assert.match(f, /"invitados", mail/); assert.match(f, /nombre: i\.data\(\)\.nombre, con: i\.data\(\)\.con/); assert.match(a, /cvMal \|\| CV\?\.mod\.auth\.currentUser/);
    const r = lee("firestore.rules"); assert.match(r, /match \/invitados\/\{mail\}/); assert.match(r, /function invitacion\(\)/);
    const i = lee("instalar.html"); assert.match(i, /releases\/download\/ultimo\/Timon\.apk/); assert.doesNotMatch(i, /[Tt]ermux|\w@\w/);
  });
  prueba("casaverde-5: lo de Casa Verde se marca por lugar, con «La hice» a la vista, y también lo que todavía no tocaba", () => {
    const cv = lee("casaverde.js"), sp = lee("simple-pantallas.js");
    assert.match(cv, /itemsPorLugar\(items, CV\.Dia/); assert.match(cv, /\.\.\.antesCV\(\), \.\.\.sueltasCV\(\)\]\.find/); assert.match(cv, /sumarDias\(E\.hoy, 400\)\)\.some/);
    assert.match(sp, /porLugarCV\(hoyCV\)/); assert.match(sp, /boton\("La hice", hace\("tildar", x\)/);
    if (DIA && DIA.porLugar) { const acts = [{ id: "m", titulo: "Piscina" }, { id: "a", titulo: "Bordes", parentId: "m", recurrenciaDias: 1, fechaInicio: "2026-12-27" }, { id: "b", titulo: "Cloro", parentId: "m", recurrenciaDias: 3, fechaInicio: "2026-12-29" }];
      assert.equal(DIA.porLugar(DIA.sinResponder(acts, "u", "2026-12-27"), acts)[0].nombre, "Piscina"); assert.deepEqual(DIA.antesDeTiempo(acts, "u", "2026-12-27").map((x) => x.id), ["b"]); }
  });
  prueba("casaverde-1: primero se guardan los avisos y después se le dice a Casa Verde que se calle; la cola la escribe un solo teléfono", () => {
    const t = lee("casaverde.js"); assert.ok(t.indexOf("await b.commit()") < t.indexOf("CV.Dia.avisosPorTimon")); assert.match(t, /F\.runTransaction/); assert.match(t, /enApp\(\) && \(E\.cvTimon/);
    assert.match(lee("app.js"), /E\.alertas = l\.filter\(\(a\) => a\.origen !== "casaverde"\)/);
  });
  prueba("simple: el tilde pasa por la cuenta de siempre (lo que se repite no se cierra) y la agenda por guardarEnAgenda", () => {
    assert.match(sp, /S\.app\.hechaTarea\(t\.id\)/); assert.ok(!/hecho: true/.test(sp) && !/hecho: true/.test(sj));
    assert.match(sj, /guardarEnAgenda\("f:" \+ r\.id/); assert.ok(!/"agendas"/.test(sp + sj));
  });
  const FBI = await import("./firebase-init.js");
  prueba("la casa aparte (app-65): toda dirección se muda en firebase-init, y nada de la familia queda sin decidir", () => {
    const fi = lee("firebase-init.js"), M = new Function(fi.slice(fi.indexOf("export const FUERA_DE_CASA"), fi.indexOf("\n}", fi.indexOf("export function mudarACasa")) + 2).replace(/export /g, "") + "; return { FUERA_DE_CASA, rutaDeCasa, mudarACasa };")();
    const r = (...p) => M.rutaDeCasa("e", p).join("/");
    assert.equal(r("tareas", "t1"), "casas/e/tareas/t1"); assert.equal(r("hoy", "e"), "casas/e/hoy/e"); assert.equal(r("familia", "compras"), "casas/e/familia/compras"); assert.equal(r("movimientos"), "casas/e/movimientos");
    assert.equal(r("miembros", "e"), "casas/e", "su ficha es la casa"); for (const c of M.FUERA_DE_CASA) assert.equal(r(c, "x"), c + "/x"); assert.equal(M.rutaDeCasa("", ["tareas", "t"]).join("/"), "tareas/t", "la familia sigue igual");
    const F = M.mudarACasa({ doc: (...a) => a, collection: (...a) => a, x: 1 }, () => "db", () => "e"); assert.deepEqual(F.doc("db", "tareas", "t"), ["db", "casas", "e", "tareas", "t"]); assert.deepEqual(F.collection("db", "casas"), ["db", "casas", "e", "casas"], "adentro de una casa no hay otra");
    assert.deepEqual(F.doc({ col: 1 }), [{ col: 1 }], "un documento nuevo de una colección ya mudada no se muda dos veces"); assert.equal(F.x, 1);
    const reglas = lee("firestore.rules"), adentro = reglas.slice(reglas.indexOf("match /casas/{uid}"), reglas.indexOf("// ── Tareas ──"));
    const charla = adentro.slice(adentro.indexOf("match /mensajes/{id}")), resto = adentro.replace(charla, "");
    assert.equal((resto.match(/esPersona/g) || []).length, 2, "la familia ve la ficha (el nombre) y la charla; lo demás de su casa, no"); assert.ok(!/esAgente/.test(charla), "el agente no lee ni escribe esa charla"); assert.match(charla, /allow read: if conversa\(\);/);
    assert.equal(FBI.queCambio("casas/e/tareas/t"), "tareas"); assert.equal(FBI.casaDeRuta("casas/e/mensajes/x"), "e"); assert.equal(FBI.casaDeRuta("tareas/t"), ""); assert.equal(FBI.queCambio("casas/e"), null);
    assert.match(lee("simple.js"), /F\.collection\(db, "casas", c\.uid, "mensajes"\)/); assert.match(sp, /de: yo\(\)[^}]+para: uid \+ "\|\*"/); assert.match(adentro, /allow read, write: if suya\(\) && tieneCasa\(\)/); assert.equal((adentro.match(/esAgente/g) || []).length, 3, "el agente ve la ficha y nada de adentro");
    const permitidas = [...adentro.slice(adentro.indexOf("col in [")).split("]")[0].matchAll(/'(\w+)'/g)].map((m) => m[1]), solo = ["mensajes", "audios", "archivos", "llamadas", "enlace", "salud", "miembros", "casas", ...M.FUERA_DE_CASA];
    for (const f of fs.readdirSync(".").filter((x) => /\.js$/.test(x) && x !== "sw.js")) for (const [, c] of lee(f).matchAll(/F\.(?:doc|collection)\(db, "(\w+)"/g)) assert.ok(permitidas.includes(c) || solo.includes(c), `${f} usa «${c}» y las reglas de una casa aparte no lo contemplan`);
    const ps = [...sp.slice(sp.indexOf("export const PANTALLAS = {")).matchAll(/^  (\w+)(?:\(|: )/gm)].map((m) => m[1]), hasta = ps.indexOf("conexiones"); assert.ok(hasta > 30);
    for (const p of ps.slice(0, hasta + 1)) assert.ok(SN.EN_CASA.includes(p) !== SN.SOLO_FAMILIA.includes(p), `la pantalla «${p}» tiene que estar en EN_CASA o en SOLO_FAMILIA, y en una sola`);
    const g = SN.todoPara([{ nombre: "Los chicos", cosas: [{ p: "mes" }] }, { nombre: "La plata", cosas: [{ p: "cuentas" }, { p: "costo" }, { p: "mei" }] }], true, ["mei"]); assert.deepEqual(g, [{ nombre: "La plata", cosas: [{ p: "cuentas" }] }]);
    for (const f of ["escuela.js", "puntos.js"]) assert.match(lee(f), /function arrancar\(\) \{\n  if \(\w\.estado !== "nada" \|\| E\.casa\) return;/, f);
  });
  prueba("finanzas-8 / compras-8: «Registrar el pago» anda sin Casa Verde, y el enlace al súper espera las listas", () => {
    assert.match(lee("finanzas.js"), /if \(bLeer\) bLeer\.onclick/); assert.match(lee("compras.js"), /enSuper && !lSuper && E\.compras\.listas/);
  });
}

{ // widget-ipad-1 (27-dic-2026, Mauro): el widget del iPad corre acá entero contra un Scriptable de mentira y una base de mentira.
  const fsx = await import("node:fs"), N = await import("./nucleo.js"), codigo = fsx.readFileSync("widget-ipad.js", "utf8"), guia = fsx.readFileSync("ipad.html", "utf8");
  const valor = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(valor) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, valor(x)])) } };
  const d0 = new Date(), iso = (n) => { const d = new Date(d0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, hoy = iso(0);
  const items = [{ id: "a", titulo: "Lo mío", espacio: "p-u1", dia: hoy }, { id: "b", titulo: "Lo de los dos", espacio: "familia", dia: iso(-2) }, { id: "c", titulo: "Lo de mañana", espacio: "p-u1", dia: iso(1) }, { id: "v1", cvId: "v1", titulo: "Limpiar", espacio: "familia", dia: hoy, origen: "casaverde", rama: "Laguna" }];
  function mundo({ casa = false, falla = false, permiso = true } = {}) {
    const M = { pedidos: [], llavero: {}, discos: {}, avisos: [], respuestas: [], widget: null, commits: [] };
    const hoyDoc = { fields: { ...Object.fromEntries(Object.entries(N.materializarHoy(items, "u1", hoy)).map(([k, v]) => [k, valor(v)])), actualizadoEn: { timestampValue: "t1" } } };
    M.hoyDoc = hoyDoc;
    const nodo = (tipo, x = {}) => ({ tipo, hijos: [], ...x, _p(n) { this.hijos.push(n); return n; }, addText(t) { return this._p(nodo("texto", { t })); }, addImage() { return this._p(nodo("imagen")); }, addStack() { return this._p(nodo("pila")); }, addSpacer() { return this._p(nodo("aire")); },
      setAction(n, o) { this.accion = o.id; }, setPadding() {}, centerAlignContent() {}, topAlignContent() {}, layoutVertically() { this.vertical = true; } });
    const G = { config: { runsInWidget: true, widgetFamily: "large" }, args: { queryParameters: {}, widgetParameter: null, widgetAction: null }, Script: { name: () => "Timón", setWidget: (w) => (M.widget = w), complete() {} },
      ListWidget: function () { return nodo("widget"); }, Color: function (h) { this.h = h; }, Size: function (a, b) { this.a = a; this.b = b; }, Font: { systemFont: () => 1, boldSystemFont: () => 1, mediumSystemFont: () => 1 }, SFSymbol: { named: () => ({ applyFont() {}, image: 1 }) }, Safari: { open() {} }, UUID: { string: () => "AAAA-BBBB" },
      FileManager: { local: () => ({ libraryDirectory: () => "/l", joinPath: (a, b) => a + "/" + b, fileExists: (r) => r in M.discos, readString: (r) => M.discos[r], writeString: (r, t) => { M.discos[r] = t; } }) },
      Keychain: { contains: (k) => k in M.llavero, get: (k) => M.llavero[k], set: (k, v) => { M.llavero[k] = v; }, remove: (k) => { delete M.llavero[k]; } },
      Alert: function () { const a = { addAction() {}, addCancelAction() {}, addDestructiveAction() {}, addTextField: () => ({ setEmailAddressKeyboard() {} }), addSecureTextField() {}, presentAlert: async () => { M.avisos.push([a.title, a.message]); const r = M.respuestas.shift() || { n: /^Entrar/.test(a.title) ? -1 : 0 }; a.r = r; return r.n || 0; }, textFieldValue: (i) => (a.r.campos || [])[i] || "" }; return a; },
      Request: function (url) { this.loadString = async () => {
        M.pedidos.push({ url, metodo: this.method, cuerpo: this.body, ref: (this.headers || {}).Referer }); const da = (c, j) => { this.response = { statusCode: c }; return typeof j === "string" ? j : JSON.stringify(j); };
        if (url.endsWith("widget-ipad.js")) return da(200, codigo);
        if (/signInWithPassword/.test(url)) return JSON.parse(this.body).password === "bien" ? da(200, { localId: "u1", idToken: "id", refreshToken: "re" }) : da(400, { error: { message: "INVALID_LOGIN_CREDENTIALS" } });
        if (/securetoken/.test(url)) return da(200, { id_token: "id2", refresh_token: "re2" });
        if (/miembros\/u1$/.test(url)) return !casa && permiso ? da(200, {}) : da(404, {}); if (/casas\/u1$/.test(url)) return casa ? da(200, {}) : da(403, {});
        if (/:commit$/.test(url)) { if (falla) return da(403, { error: { message: "PERMISSION_DENIED" } }); const c = JSON.parse(this.body); M.commits.push(c); for (const w of c.writes) if (w.transform && /\/hoy\//.test(w.transform.document)) { const l = hoyDoc.fields.renglones.arrayValue, t = w.transform.fieldTransforms[0]; if (t.removeAllFromArray) l.values = l.values.filter((v) => JSON.stringify(v) !== JSON.stringify(t.removeAllFromArray.values[0])); else l.values.push(t.appendMissingElements.values[0]); } return da(200, {}); }
        if (/\/hoy\/u1$/.test(url)) return da(200, hoyDoc); return da(404, {}); }; } };
    const modulo = (src) => { const m = { exports: {} }; new Function("module", ...Object.keys(G), src)(m, ...Object.values(G)); return m.exports; };
    G.importModule = (r) => modulo(M.discos[r]);
    const arranque = /const ARRANQUE = `([\s\S]*?)`;/.exec(guia)[1], Asinc = Object.getPrototypeOf(async function () {}).constructor;
    M.correr = (x = {}) => { Object.assign(G.config, { runsInWidget: true, widgetFamily: "large" }, x.config); Object.assign(G.args, { widgetAction: null, widgetParameter: null, queryParameters: {} }, x.args); return new Asinc(...Object.keys(G), arranque)(...Object.values(G)); };
    M.todo = (n = M.widget) => [n, ...n.hijos.flatMap((h) => M.todo(h))]; M.textos = () => M.todo().filter((n) => n.t).map((n) => n.t); M.acciones = () => M.todo().filter((n) => n.accion).map((n) => n.accion);
    M.entrar = async (clave = "bien") => { M.respuestas = [{ n: 0, campos: ["a@b.c", clave] }]; await M.correr({ config: { runsInWidget: false } }); };
    M.modulo = () => modulo(codigo); return M;
  }
  const chequeo = async (nombre, fn) => { try { await fn(); prueba(nombre, () => {}); } catch (e) { prueba(nombre, () => { throw e; }); } };
  await chequeo("widget-ipad: sin sesión invita a entrar; al entrar no guarda la contraseña; muestra lo mismo que «Hoy» y en ese orden", async () => {
    const M = mundo(); await M.correr(); assert.ok(M.textos().some((t) => /Tocá acá para entrar/.test(t))); assert.match(M.widget.url, /^scriptable:\/\/\/run\/Tim%C3%B3n\?que=entrar$/);
    await M.entrar("mal"); assert.match(M.avisos[1][1], /no coinciden/); assert.equal(Object.keys(M.llavero).length, 0);
    M.avisos = []; await M.entrar(); assert.equal(M.avisos.at(-1)[0], "Ya está"); assert.ok(!/bien/.test(JSON.stringify([M.llavero, Object.entries(M.discos).filter(([k]) => /json/.test(k))])), "la contraseña no queda en ningún lado");
    assert.ok(M.pedidos.filter((p) => /googleapis/.test(p.url)).every((p) => p.ref === "https://maurogasta-crypto.github.io/tiempos/"));
    await M.correr(); const esperado = N.materializarHoy(items, "u1", hoy).renglones.filter((r) => r.dia === hoy).map((r) => r.texto); assert.equal(esperado.length, 3);
    assert.deepEqual(M.textos().filter((t) => esperado.includes(t)), esperado); assert.ok(!M.textos().includes("Lo de mañana")); assert.ok(M.textos().includes("Casa Verde · Laguna"));
    await M.correr({ config: { widgetFamily: "extraLarge" } }); assert.ok(M.textos().includes("Mañana") && M.textos().includes("Lo de mañana"));
    await M.correr({ args: { widgetParameter: " Semana " } }); assert.ok(M.textos().includes("Lo de mañana") && !M.textos().includes("Lo mío")); await M.correr({ args: { widgetParameter: "apps" } }); assert.ok(M.textos().includes("El panel"));
    for (const f of ["small", "medium", "extraLargePortrait", null]) await M.correr({ config: { widgetFamily: f } });
  });
  await chequeo("widget-ipad: tildar escribe la acción del renglón tal cual y lo saca de la lista; otro toque lo devuelve; lo de Casa Verde va a la cola", async () => {
    const M = mundo(); await M.entrar(); await M.correr(); assert.ok(M.acciones().includes("si|it:a"));
    const antes = M.pedidos.length; await M.correr({ args: { widgetAction: { id: "si|it:a" } } }); assert.ok(!M.pedidos.slice(antes).some((p) => /widget-ipad/.test(p.url)), "un toque no baja el código");
    const [u, t] = M.commits[0].writes; assert.match(u.update.name, /documents\/items\/a$/); assert.deepEqual(u.update.fields, valor(N.materializarHoy(items, "u1", hoy).renglones.find((r) => r.clave === "it:a").accion.campos).mapValue.fields); assert.deepEqual(u.updateMask.fieldPaths.sort(), Object.keys(u.update.fields).sort()); assert.ok(u.currentDocument.exists);
    assert.match(t.transform.document, /documents\/hoy\/u1$/); { const i = M.commits[0].writes[2].transform; assert.match(i.document, /documents\/familia\/cambios$/); assert.deepEqual(i.fieldTransforms.map((x) => x.fieldPath).sort(), ["hoy_u1", "items"]); } await M.correr(); assert.ok(M.acciones().includes("no|it:a"), "queda tachado, para poder volver atrás");
    await M.correr({ args: { widgetAction: { id: "no|it:a" } } }); assert.ok("appendMissingElements" in M.commits[1].writes[1].transform.fieldTransforms[0]); await M.correr(); assert.ok(M.acciones().includes("si|it:a"));
    await M.correr({ args: { widgetAction: { id: "si|it:v1" } } }); assert.match(M.commits[2].writes[0].update.name, /familia\/casaverde$/);
    M.hoyDoc.fields.actualizadoEn.timestampValue = "t2"; await M.correr(); assert.ok(!M.acciones().some((a) => a.startsWith("no|")), "Timón rearmó: ya lo sabe");
  });
  await chequeo("widget-ipad: si la base dice que no, queda como estaba y lo dice; sin permiso no entra; quien tiene su casa toca sólo la suya", async () => {
    const M = mundo({ falla: true }); await M.entrar(); await M.correr({ args: { widgetAction: { id: "si|it:a" } } }); await M.correr(); assert.ok(M.acciones().includes("si|it:a")); assert.ok(M.textos().some((t) => /^No se guardó/.test(t)));
    const S = mundo({ permiso: false }); await S.entrar(); assert.match(S.avisos[1][1], /no tiene permiso/); assert.equal(Object.keys(S.llavero).length, 0);
    const E = mundo({ casa: true }); await E.entrar(); await E.correr({ args: { widgetAction: { id: "si|it:a" } } }); E.respuestas = [{ n: 0, campos: ["Comprar pan"] }]; await E.correr({ config: { runsInWidget: false }, args: { queryParameters: { que: "anotar" } } });
    assert.ok(E.pedidos.some((p) => /casas\/u1\/hoy\/u1$/.test(p.url)) && !E.pedidos.some((p) => /documents\/hoy\//.test(p.url))); assert.equal(E.commits.length, 3);
    for (const w of E.commits.flatMap((c) => c.writes)) assert.match((w.update || {}).name || w.transform.document, /documents\/casas\/u1\//);
    await E.correr({ args: { widgetParameter: "apps" } }); assert.ok(E.textos().includes("Casa Verde") && !E.textos().includes("El panel"));
    await E.correr(); assert.ok(E.textos().includes("Comprar pan"));
  });
  prueba("widget-ipad: lo que anota el ＋ es una tarea como las del sitio, y la guía dice lo que el widget hace", () => {
    const [a, b] = mundo().modulo().puras.cuerposAnotar("t9", "  Comprar   pan ", "u1", hoy), f = a.writes[0].update.fields; assert.equal(f.titulo.stringValue, "Comprar pan");
    const r = N.materializarHoy(N.tareasComoItems([{ id: "t9", titulo: "Comprar pan", tipo: "personal", alcance: "personal", duenio: "u1", hecho: false, encargados: ["u1"] }], [], "u1", hoy), "u1", hoy).renglones[0], mio = b.writes[0].transform.fieldTransforms[0].appendMissingElements.values[0];
    const claves = (v) => Object.keys(v.mapValue.fields).sort(); assert.deepEqual(claves(mio), claves(valor(r))); assert.equal(mio.mapValue.fields.clave.stringValue, r.clave); assert.deepEqual(mio.mapValue.fields.accion, valor(r.accion));
    const fb = fsx.readFileSync("firebase-init.js", "utf8"); assert.ok(fb.includes(/CLAVE_WEB = "([^"]+)"/.exec(codigo)[1])); assert.match(codigo, /FIN-WIDGET-TIMON/); assert.ok(!/\/conector-\d/.test(codigo), "abre páginas, no entra a otra base"); for (const p of ["semana", "apps"]) assert.ok(guia.includes(`<b>${p}</b>`) && codigo.includes(`que === "${p}"`));
    assert.match(fb, /initializeAuth\(app/, "en Safari `getAuth` se queda esperando a Google"); assert.match(fsx.readFileSync("instalar.html", "utf8"), /maxTouchPoints/); assert.ok(!/\(\?<[!=]/.test(fsx.readFileSync("nucleo.js", "utf8")), "un «mirar atrás» rompe el Safari de un iPad viejo");
  });
}

await Promise.all(esperando);
console.log(`\n  ${pasadas} pasadas, ${fallidas} fallidas\n`);
process.exit(fallidas ? 1 : 0);
