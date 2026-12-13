# Timón (repo `tiempos`)

> Desde el 17-nov-2026 todo lo que se ve dice **Timón**, también la app de Android (repo `pizarra`, que se llamaba «Pizarra»). Los nombres internos (`tiempos`, `tiempos-71d42`, la dirección) no cambian: el porqué, en § 1 de `ARQUITECTURA.md` de `datos`. Lo que abajo dice «Tiempos» o «la Pizarra» como app es historia: hoy es Timón.

Un solo cronómetro para Mauro y Florencia: lo de la familia y lo de Casa Verde.
App instalable, sin build, servida tal cual por GitHub Pages.

| | |
|---|---|
| App | https://maurogasta-crypto.github.io/tiempos/ |
| Base | Firebase `tiempos-71d42` (la de la familia) · y `casaverde-20` por el código de Casa Verde |
| Publicación | `.github/workflows/pages.yml` — Settings → Pages → Source: **GitHub Actions** |
| Banco | `node pruebas.mjs` (140 casos, sin npm, sin red) |

## Capturas de pantalla en una sugerencia o una falla (sugerir-26, 2-dic-2026)

Pedido de Flor y Mauro: el lugar para cargar imágenes en los pedidos y las fallas. En «❓ → Sugerencia» y «Algo anda mal» hay **hasta
tres capturas o fotos** (dos botones: la cámara y los archivos; miniaturas con ✕). **Se suben al mandar**, a nuestro Cloudinary
(`CV.CV2.subirImagen`, carpeta `tiempos`); si una no sube, no se manda nada y el texto queda. El reporte lleva `imagen` (la primera) e
`imagenes` (todas), que ya cabían en las reglas de `reportes/` (no hace falta publicarlas). «Preguntar» no tiene: la IA sólo contesta.
Las miniaturas se sueltan al cerrar la hoja.

## Casa de Puntos en la solapa Chicos (puntos-1, 1-dic-2026)

Arriba de **Chicos** está la tarjeta **⭐ Casa de Puntos**, la app de puntos de los chicos: se entra una vez con la **cuenta de la casa** y muestra en vivo los puntos de cada uno, lo que marcaron hoy, si hoy se juega y qué premio alcanzan, y la tele del día. Ahí se **aprueban** (con puntos, si se quiere) o no las actividades que proponen los chicos, y se les **manda** una actividad para un día. Las actividades de los chicos de la agenda de Timón **pasan solas** a su app (los próximos 14 días). Todo por el contrato de Casa de Puntos (`conector-1.js` de `casapuntos`), nunca tocando su base directo.

## «Hoy»: los ítems y los espacios (app-42, plan «Timón» etapa 4, 16-nov-2026)

**Desde app-42 la primera solapa es «Hoy»** (`hoy.js`), la pantalla del
prototipo que Mauro aprobó el 16-nov: **los ítems de todos mis espacios en una
lista** — tildás, agregás, y tocando el texto se abre el detalle (importancia,
día, hora). El orden lo pone `ordenarItems` de `nucleo.js`: la **fecha** pone
la urgencia (vencido > hoy > mañana), la **persona** la importancia (alta /
normal / baja), y lo hecho va al final, tachado. Lo que no tiene día **flota
en hoy**.

- **Un ítem** (`items/`) es la forma única hacia la que migran tarea, cita,
  compra, pedido y pregunta, **de a un tipo por vez**: por ahora entra sólo
  `tarea`, **en paralelo con la solapa Tareas de siempre** (regla 8 de
  `ARQUITECTURA.md` de `datos`: nada se apaga hasta que lo nuevo se usó una
  semana). Sumar un tipo es sumar su valor en `TIPOS_ITEM` de `nucleo.js` **y**
  en la regla v25, en la misma tanda (el banco lo compara).
- **Los espacios de esta etapa son dos e implícitos**: `familia` (lo ven y lo
  tocan los dos) y `p-<uid>` (sólo su dueño). La regla decide por el id, sin
  leer nada. La colección `espacios/` con miembros nace recién con el primer
  espacio de negocio (etapa 8) o un tercer miembro (regla 7: el molde se hace
  con el segundo cliente real, no antes).
- **`hoy/{uid}` es la materialización** (regla 3): cada vez que cambian mis
  ítems, la app deja ARMADO el documento con los próximos 7 días —cada renglón
  con su texto, espacio, hora, la clave `it:<id>` y **la acción exacta que
  escribe el tilde** y la que lo deshace (nucleo-47)—, con un respiro de 2 s y
  sólo si cambió. **El widget «Hoy» de Android (etapa 5, pizarra-84)** sólo lo
  pinta y elige el día; al tildar escribe esa acción tal cual y saca el renglón
  de `hoy/` en el mismo commit, y el texto abre esta app en el ítem
  (`?solapa=inicio&abrir=it:<id>`, app-43). Escribir `hoy/` despierta a los
  teléfonos con «tareas» (init-7); `items/` no, para no despertar dos veces. Lo escribe y lo lee **sólo su
  dueño** (está en `selladas` de `firestore.mjs` de `datos`, como `agendas`).
- **Lo cotidiano se llama ahora «Cotidianas»** (misma pantalla; conserva el id
  `hoy` para los enlaces `?solapa=` de Timón en Android).
- **Costo contra el cupo** (§ 13 de `PROTOCOLO-DESARROLLO`): dos escuchas
  nuevas por sesión (familia y `p-<uid>`); con la lista vacía no gastan nada, y
  con N ítems vivos cada cambio baja lo que cambió (caché persistente). El
  documento `hoy/{uid}` es ≤ 1 escritura por tanda de cambios y 1 lectura por
  refresco del widget. Para 10 personas con uso diario queda muy por debajo
  del plan Spark (50 K lecturas / 20 K escrituras por día).

### Timón simplificado y colores leves (nucleo-49/50 · hoy-4/5 · app-46/47 · estilos-33 a 36 · sugerir-25, 20 y 22-nov-2026)

Mauro: «usabilidad más rápida e intuitiva, minimalista y estéticamente atractiva, con colores leves para agrupar». Vino en
`timon-hoy-simplificado.zip` (app-46, hoy-4, nucleo-49) y se aplicó con los arreglos de la revisión (app-47, hoy-5, nucleo-50),
después de que Mauro viera la maqueta.

- **Hoy**: un título con la fecha, chips de proyecto (sólo los que tienen algo pendiente, con cuántos) y **«Foco de hoy»**: las 5
  primeras en una tarjeta; el resto, con «Ver lo que sigue». Junta los ítems **y las tareas de siempre** (`tareasComoItems`, sin
  copiarlas: las que se hacen, con su proyecto). Cada proyecto tiene **su color suave** (`colorDeProyecto`): fondo al 10 % en el
  chip y un punto en la línea gris del renglón; Familia, el terracota de siempre. **Al agregar se elige Mío o Familia.**
- **El widget «Hoy» muestra lo mismo**: `hoy/{uid}` se arma con ítems y tareas; el renglón de una tarea lleva
  `accion.coleccion: "tareas"` (el widget no cambió: escribe lo que el renglón dice).
- **Tareas**: cada categoría es un **bloque** con un fondo muy leve de su color; cada renglón, círculo + título + línea gris
  («4 adentro · ★ meta · te la pidieron · 📅») y la inicial de quién se ocupa. Cada categoría muestra 5 y «Ver las N restantes».
  Un solo filtro de quién (control segmentado) y «Ordenar» como modo (ahí aparecen ⠿, ↩ y «＋ Grupo propio»).
- **La ficha de una tarea es una pantalla aparte** («‹ volver al padre»), con quién, cuándo, «Adentro · N» con el tono de su
  categoría, el detalle, «Más opciones» (ámbito, color, borrar) y **«✔ Hecha» fijo abajo**.
- **Un solo botón redondo**: el ＋ de Tareas. El ❓ (preguntar, sugerir o avisar una falla) vive en «Más», junto a los enlaces y Salir.
- Costo contra el cupo: ninguna lectura nueva (las tareas ya se escuchaban); `hoy/` se reescribe también cuando cambia una tarea,
  con el mismo respiro de 2 s y sólo si cambió.

### El proyecto de un ítem y la barra de abajo (nucleo-48 · hoy-3 · app-44, 19-nov-2026)

- **Cada ítem puede ser de un proyecto** (`proyecto` en `items/`, regla **v26**: texto de hasta 60 o nada). **El proyecto es una
  CUENTA de Plata → Cuentas** —la misma de `?proyecto=<cuenta>`—: **no hay un catálogo nuevo**. Se elige en la ficha del ítem
  («Proyecto»), se muestra en la línea gris, y arriba de la lista hay chips para filtrar (el filtro es de esta pantalla y de este
  teléfono, `tiempos:proyecto`). **Lo que se agrega mirando un proyecto nace en él.** `itemsDeProyecto(items, cuentas, id)` de
  `nucleo.js` devuelve los del proyecto y los de sus partes (el depósito suma a su lugar): es lo que muestra la pantalla del
  proyecto (proyecto-2, «En Hoy») y lo que pedirá cada sitio —el cliente todavía no existe—.
- **`hoy/{uid}` lleva el NOMBRE del proyecto** en cada renglón (`materializarHoy(..., { cuentas })`), ya resuelto: el widget de
  Android sólo lo pinta («Casa Verde · 17:00», pizarra-85) y el orden no cambia. **Si cambia la forma del renglón, cambia `Hoy.kt` de
  `pizarra` en la misma tanda.**
- **La barra de abajo** trae Hoy, Tareas y Agenda; **«Más»** abre Pizarra, Cotidianas, Chicos, Plata, Balance y, **sólo dentro de la
  app de Android** (user agent `PizarraApp/…`), «Ajustes de la app», que pide `?app=ajustes` y la app atrapa (`desviar()` de
  `TiemposActivity`; sale el ⚙ flotante, que tapaba la barra). **Los ids de solapa no cambian**: los widgets siguen entrando por
  `?solapa=`. **El alto de la barra entra en `--piso`** (`--barra`): el contenido y el ❓ la esquivan sin números a mano. **«Hoy»
  es la pantalla de arranque** (antes, Pizarra). **Publicar primero el sitio y después la app** (si no, sin acceso a los ajustes un rato).
- **No incluido** (a decidir): la sección «Foco de hoy»; encargado, meta de la semana, «a mi agenda» y reloj en la ficha de Hoy
  (esos campos están en `tareas/`, no en `items/`); apagar Tareas y la Pizarra (la regla 8 pide una semana de uso de Hoy, desde el
  23-nov); que los otros sitios lean sus ítems.
- **Costo contra el cupo:** nada nuevo se lee ni se escribe; el campo `proyecto` va en el mismo documento del ítem.

## Exploraciones: lugares que busca Claude, para conocer (nucleo-53, explorar-1, app-49, 6-dic-2026)

- **Pedido de Mauro** (6-dic-2026, desde Canasvieiras): buscar colectivos y lugares con espacio abierto y crianza compartida, «en una
  lista visible desde nuestro deseo de actividades», y «un link para visualizar toda esta información guardando el contenido en la base
  de datos y no en github», con imágenes.
- **Claude PROPONE deseos**: una `propuesta` clase **«deseo»** (`CLASES_PROPONE`, propone-9) con todo en `datos`: `titulo`, `lugar`,
  `distancia`, `detalle`, `texto`, `enlaces` [{t, url}], `imagenes` (direcciones **https** de las páginas de cada lugar: no se copian),
  `paraQuien`, `para` (uids) y el **`grupo`** (la exploración, con `grupoNombre`, `grupoIntro` y `orden`). El agente sólo crea
  propuestas (regla de siempre): **sin regla nueva**.
- **Aceptar** («⭐ A nuestros deseos») crea el deseo **con la sesión de quien acepta** (`deseoDePropuesta`: la forma de la regla v10,
  más `imagenes`, `enlaces`, `grupo` y `propuesta`) y deja la propuesta `aprobada` con `resultadoId`. «Ahora no» la deja `descartada`.
- **La pantalla de la exploración** (`explorar.js`, `?explorar=<grupo>`): fotos, texto, enlaces y en qué está cada lugar (por decidir,
  en los deseos, agendado, descartado), con «🔗 Copiar el link». Se abre desde la tarjeta de «Claude propone» en Pizarra (UNA por grupo)
  y desde cada deseo que salió de ahí (deseos-4). La app de Android cuenta la propuesta con ⭐ (pizarra-89).
- **Qué piden y qué hay cerca (explorar-2, nucleo-54):** en `datos`, `requisitos` {plata, filosofia, condiciones}, `tipoLugar`
  («colectivo» | «escuela») y `coords` {lat, lng} **del lugar** (un sitio público, nunca la casa de una persona). Cada ficha muestra
  «Qué piden para participar» y, a un colectivo, sus **escuelas más cerca** (a una escuela, sus colectivos), de todas las exploraciones,
  en línea recta (`cercanos`); tocar una abre su exploración en ese lugar.
- **Completar una ficha (conReemplazos):** la regla deja al agente crear propuestas, nunca cambiarlas. Para completar una, crea otra con
  `datos.reemplaza` = el id de la vieja y `datos.para` vacío: se muestra la vieja (su estado, su deseo) con los datos de la nueva, y la
  nueva no es una decisión de nadie (no la cuentan Pizarra, Hoy ni Android).
- **Regla v27 (6-dic-2026, Mauro: «date los permisos… preciso que puedas oficiar de secretaria»):** el agente CAMBIA el contenido de sus
  propuestas clase «deseo» (`datos`, `resumen`, `actualizadoEn`; nunca el estado ni quién decidió) y ORDENA y PRESENTA los deseos (qué, dónde,
  detalle, cuándo, días, horas, flyer, fotos, enlaces, grupo; deja dicho qué tocó en `claude` y su copia en `_historial`). No crea ni borra
  deseos, ni cambia de quién son o su estado. Las propuestas de plata, agenda o tareas siguen igual: se deciden. **Hay que publicar
  `firestore.rules`.** La agenda sigue siendo de cada uno (v11: «🤝 Claude organiza mi agenda»).
- **Comentarios (regla v28, explorar-3; Mauro: «quiero poder hacer comentarios en cada una de estas fichas y que Flor también pueda»):**
  `comentarios/` {uid, sobre (id de la ficha), grupo, texto ≤ 1000, creadoEn}. Los leen los dos y el agente; cada uno escribe a su nombre (el
  agente también, como secretario) y corrige o borra sólo lo suyo. La pantalla escucha sólo los de la exploración abierta y no se repinta
  mientras alguien escribe. No despierta a las Pizarras (no los muestran). **Hay que publicar `firestore.rules`.** Costo: unas decenas de
  lecturas por apertura de una exploración.
- **Desde «Hoy» (hoy-7, app-50, deseos-5):** abajo de la lista, «⭐ Deseos y actividades (n) ▸» lleva a la lista (Más → Pizarra) y,
  si hay lugares por decidir, «🧭 Claude buscó N lugares para conocer ▸» abre la exploración.
- **Costo contra el cupo:** una escucha más de `propuestas` (`clase == "deseo"`): pocas lecturas por apertura, unas decenas de
  documentos. Para 10 personas, lejos del cupo.

## Tareas que se repiten y actividades de los chicos en varios días (nucleo-51, app-48, 23-nov-2026)

Mauro, 23-nov: «hay tareas como las de mantenimiento que son con repetición… no encontré dónde marcar una repetición», y el fútbol de los
chicos («tres veces por semana») estaba cargado como dos tareas.

- **Una tarea lleva `repite`** `{cada: 1…365, unidad: "dias"|"semanas"|"meses"}` («Se repite» en su ficha). **Tildarla no la cierra**:
  `cuerpoHecha` escribe `limite` (la próxima vez, contada desde el día en que se hizo: `proximaVez`), `ultimaVez` y `hechoPor`. Así Tareas,
  «Hoy», el widget «Hoy» (escribe la acción del renglón tal cual; `deshacer` la deja como estaba) y la agenda la muestran sola en su
  próximo día, sin que nada la reabra. Todo tilde de una tarea va por `cuerpoHecha` (el banco lo exige). En la pizarra y en el widget de
  tareas fijadas se ve tachada hasta que vuelve (`hechaPorAhora`); destacharla la trae para hoy (`cuerpoPendiente`). La misma cuenta está
  en `proximaVez` / `cuerpoTachar` / `hechaPorAhora` de `Logica.kt` de la Pizarra (pizarra-86). **Sin regla nueva**: `tareas` no limita campos.
- **Una actividad de los chicos semanal lleva `dias`** (0 = domingo … 6 = sábado): se repite esos días desde su fecha (`diasDeEvento`);
  sin `dias`, el de su fecha, como siempre. El formulario (Chicos y Agenda, `filaDiasEvento` de familia-7) muestra los días sólo si «Se
  repite» está marcado. «Este día no» y mover un día suelto siguen igual. `eventoEnDia` de `AgendaLogica.kt` hace la misma cuenta.

## Qué hace (app-16)

**Desde app-16 (7-oct-2026, `tiempos:V7`) las primeras solapas de siempre son
Pizarra y Tareas** (desde app-42, detrás de «Hoy»), y Ahora dejó de ser una
solapa. Lo pidió Mauro para que la
app del teléfono (la Pizarra) sea una sola app con todo Tiempos adentro:

- **Pizarra** (`pizarra.js`): anotar rápido —sin botón de dictado: se escribe
  o se dicta con el 🎤 del teclado— y «❓ Preguntale a la IA» contesta (desde
  sugerir-22 no arma planes: ver más abajo); lo
  que espera una decisión; **Mi pizarra**, la misma del widget del teléfono
  (`pizarra.<uid>`), con «＋ Elegir» que abre una ventana con las tareas por
  categoría (el ámbito heredado); lo que Claude propone, recordatorios,
  alarmas y deseos.
- **Tareas**: arriba lo que era Ahora (el reloj, lo que te pidieron, lo que
  tomaste, Casa Verde) y abajo la pizarra de la semana, todas y compras.
- **Agenda** con **Semana / Mes**: el mes cuenta qué hay cada día (dorado lo
  tuyo, violeta lo de los chicos) y tocar un día abre esa semana.
- En Pizarra el reloj de arriba sólo aparece si hay algo corriendo.

Lo que sigue describe cada parte; donde dice «Ahora», hoy es arriba de Tareas
(el reloj y lo tomado) o Pizarra (propuestas, recordatorios y deseos).

El cronómetro de arriba aparece en todas las pestañas, sólo mientras algo corre.

- **Ahora**: un solo cronómetro, **sólo para lo que se cobra** (app-31): las
  actividades de Casa Verde, y las tareas de la familia marcadas «⏱ Lleva
  reloj» (o adentro de un proyecto que lo lleva). Mientras corre uno no arranca
  otro en ninguna de las dos bases. Se para con «queda pendiente» o «terminé».
  Las demás tareas no tienen reloj: se tildan con ○. **El tiempo con los
  chicos no se cronometra**: sale del calendario de Chicos (hasta app-30 había
  un reloj «Estoy con…»).
  Arriba lo que **te pidieron**, después lo que tomaste, lo de los dos sin
  encargado, y Casa Verde. Cada tarea se despliega con «⋯».
- **Los grupos se pliegan** con la flechita ▾/▸, como en Casa Verde (app-7):
  queda una fila con cuántas tiene adentro. Se recuerda en cada teléfono.
- **Ficha de una tarea de la familia**: en la tarea de arriba de un grupo, su
  **ámbito** (las hijas lo heredan); «Me ocupo yo» (un clic), «Pedírsela al
  otro» (con una nota), «Meta de la semana», «A mi agenda», el detalle y para
  cuándo, y **su color** (app-8: lo de adentro lo hereda, salvo que tenga el
  suyo). «＋ Tarea adentro» mete una tarea adentro de cualquier otra, sin límite
  de niveles; «A mi agenda y ubicarla» la pone en la agenda y lleva ahí, donde
  se mueve en la semana con el agarre ⠿. Quien recibe un pedido lo acepta («Me ocupo») o lo devuelve («No
  puedo»); al aceptar, pasa a ser suya y deja de ser de quien la pidió.
- **Ficha de una tarea de Casa Verde**: el detalle, las fechas, la hora, cada
  cuánto se repite, el monto, quiénes la hacen, la última vez, y **los
  registros**: quién le dedicó tiempo, cuándo y cuánto, con el total. Se puede
  dar por hecha sin cronómetro (`Core.tildar`) y abrir en Casa Verde.
- **Hoy**: lo cotidiano se **tilda**, no se cronometra —desayuno, almuerzo,
  merienda, cena, la basura, los cuartos, lavar, doblar y guardar—, con **la
  vajilla al lado de cada comida** (app-8). Queda quién y a qué hora, y cada
  una puede llevar una observación; abajo, las del día. **«＋ Agregar otra»**
  suma una cotidiana para todos los días (`familia/config.cotidianasExtra`);
  las agregadas se sacan con ✕, las de siempre no.
- **Agenda**: mi semana, en mañana, tarde y noche, **arrastrando** del ⠿. Es de
  cada uno: el otro no la ve. Cada día muestra con quién están los chicos y
  sus actividades, que en la agenda aparecen para los dos y no se arrastran.
  Las tareas de Casa Verde van a la agenda **de Casa Verde** (ver abajo).
- **Tareas**: la **pizarra de la semana** —las metas, agrupadas por quién se
  ocupa; lo que no se terminó sigue la semana siguiente— y la lista entera.
  Una tarea tiene su ámbito (producción, mantenimiento, chicos, casa y comida,
  personal), y puede ser de los dos o sólo mía. Un **proyecto** es una tarea
  suelta: «Adentro de» deja elegir cualquier tarea, a cualquier nivel.
  **Compras** (app-8): listas editables —súper, ferretería, materiales, lo que
  sea— que se despliegan con sus casillas; lo comprado se tacha y se saca con un
  botón. Viven en `familia/compras`, de los dos.
  **🛒 Ir al súper** (compras-2, 9-oct-2026): una lista puede tener
  **pasillos** (`secciones`, en el orden en que se camina el local) y cada cosa
  su pasillo y una nota chica. El modo súper muestra una sola lista por
  pasillos, con tildes grandes; lo tildado se tacha y **se queda en su lugar**
  (`recorridoDeCompra`), la pantalla no se apaga mientras está abierto, y
  «↺ Destildar todo» la deja lista para la próxima vez. Los pasillos hoy los
  arma Claude en la base; desde la app se agrega una cosa eligiendo el pasillo.
  **De a dos** (compras-3): la lista es en vivo para los dos, y en el modo
  súper lo que tildó el otro dice quién («✓ Flor») y se ilumina al llegar.
  «🔗 Compartir» manda `…/tiempos/?super=<lista>`, que abre Tiempos directo en
  esa lista; lo abre quien es miembro de Tiempos.
  **Sin cuenta** (compras-4, reglas v13): desde compras-4 «🔗 Compartir»
  manda `lista.html?c=<token>`, que abre ESA lista sin cuenta durante 48 h
  (se renuevan con «+48 h»). Quien la abre escribe su nombre una vez, tilda
  y agrega; Tiempos lo ve al instante con su nombre. Mientras dura, la lista
  vive en `compartidas/{token}` (en `familia/compras` queda el puntero); «Cerrar
  el enlace» la trae de vuelta y borra el documento. El token (22 letras al
  azar) es la llave: la regla no deja listar sin sesión, ni leer vencida, ni
  cambiar otra cosa que las cosas de la lista.
  **Las de Casa Verde** (compras-7, 18-nov-2026): arriba, la tarjeta «🏡 Casa
  Verde» muestra las actividades de allá con «Es una compra» (una cosa por
  línea; sin líneas, el título), por lugar, y se tildan acá por su motor
  (`Core.tildarCompra` del conector-1): es el mismo dato que ve el equipo en
  Casa Verde. Sale de lo que Timón ya escucha (`E.cvActs`): ninguna lectura
  más. Una compra nueva de Casa Verde todavía se carga allá.
- **Chicos**: la semana o el mes, con un señalador por persona y por chico.
  Sale de **lo acordado** para cada día de la semana, y un día distinto se
  cambia tocándolo. Las **actividades** —básquet, kung fu, amigos, la
  psicóloga— se cargan acá, pueden repetirse cada semana, y las ven los dos
  siempre, las cargue quien las cargue. **Los chicos no se agregan desde la
  app** (pedido de Mauro, 30-sep): son los que están en `familia/config`.
- **Plata**: lo disponible por moneda (nunca se suman entre sí), los gastos y
  las entradas del mes. Un gasto se carga con la **foto de la boleta** (cámara
  o archivo), que la IA de Casa Verde lee y deja como sugerencia editable. Un
  gasto puede ser **pago automático**: cada mes, pasado su día, pide que se
  confirme el monto («Pagado» / «Este mes no»). Arriba, **Por aprobar**: lo que
  el agente sacó de un chat o de un WhatsApp, ya completado y editable; recién
  al aprobarlo se escribe.
- **Balance**: la **carga** y el **tiempo liberado** de cada uno, en la semana
  o el mes, con la regla del 29-sep (abajo). Los **acuerdos de tiempo** —«semana
  de trabajo afuera», «me quedo con los dos»— se cargan antes y, cuando pasan,
  se les pide a los dos que confirmen si se cumplió: recién entonces cuentan.
  Debajo, las horas por tipo y la **auditoría**: lo que se revisa solo (relojes
  olvidados, gastos sin boleta ni detalle, acuerdos sin confirmar, días sin
  nada tildado) y las observaciones del agente, que se pueden contestar.

- **El globo 💡** (abajo a la derecha, en todas las solapas): una
  **sugerencia** o **algo que anda mal**, con qué tan urgente es. Va a
  `reportes/` de esta base, igual que en los sitios, y la ronda diaria del
  agente lo pasa al panel de Mauro como pendiente. Antes de mandar dice que lo
  lee una IA y que puede tardar hasta un día; abajo se ve lo que uno mandó.

### La regla del tiempo (29-sep-2026)

- **Carga**: estar a cargo de los chicos —aunque se esté haciendo otra cosa— o
  estar produciendo. Una vez, no dos.
- **Tiempo liberado** (el cupo que se gasta): estar en algo personal sin los
  chicos, **o** que el otro esté solo con los dos chicos mientras uno no está
  produciendo.
- Una semana de trabajo afuera con el otro a cargo de los dos es neutra: los dos
  tienen carga, nadie gasta cupo.
- Cuenta lo medido (los relojes) y lo acordado **que los dos confirmaron**. Está
  en `balanceTiempo` de `nucleo.js`, con sus casos en el banco.

### Compartir desde Instagram o cualquier red (app-15, sugerir-10 · pizarra-7)

En el teléfono, «Compartir → Tiempos» desde Instagram, Facebook, TikTok,
WhatsApp o el navegador abre la app con el link (limpio de `?igsh=` y
compañía) en la caja del dictado. Instagram no deja leer sus publicaciones
desde afuera, así que la app pide una 📷 captura del reel o del flyer; al
tocar Seguir la sube a Cloudinary (la cuenta de Casa Verde, carpeta `tiempos`)
y abre el sitio con `&imagen=`. El sitio la baja para Gemini **sin volver a
subirla** (`fotoSubida`) y sólo si es de nuestra cuenta; la IA pone el link en
el detalle de lo que propone.

### Lo que enseñó la primera prueba real (sugerir-9, 5-oct-2026, 00:37)

«Preguntar a Florencia por la hora en el dentista. Marcar la pizarra y
generar una alarma para mañana a las 10:30» salió con dos errores de la IA:
la alarma quedó para el 6 (a las 00:37 «mañana» es el 5) y la tarea se llamó
«Marcar la pizarra». Ahora Gemini recibe la hora, la regla de la madrugada y
que «pizarra» es el lugar, nunca el título.

### De quién: el filtro de Tareas (app-40, nucleo-45, 29-oct-2026)

`tiempos:V18`, segundo paso del «Hub». «Asignado a» ya existía: es
`encargados` («Me ocupo yo», «Pedírsela a…»). Lo que se sumó es mirar una
parte: arriba de «Por categoría», **Todo · Lo mío · Sin encargado · Lo de
<el otro>**. Lo mío es lo personal, lo que tiene a uno de encargado y lo que
le pidieron; de Casa Verde, lo «asignados» con uno en `competencias`. Un
proyecto o un grupo se ve si algo adentro pasa (`clavesVisibles`), y con un
filtro las categorías vacías no aparecen. El filtro se recuerda en el
teléfono (`tiempos:quien`), no en la base: no cambia ninguna tarea ni lo que
ve el otro. Cupo: ninguno. Las cuentas son `pasaFiltroQuien` y
`clavesVisibles` de `nucleo.js`, con su caso en el banco.

### Las llegadas y salidas de Casa Verde en la agenda (agenda-22, nucleo-44, app-39, 29-oct-2026)

`tiempos:V17`, primer paso del «Hub» (la propuesta de Gemini, evaluada y
recortada por Claude). Quién entra y quién sale de Casa Verde aparece en la
agenda, en su franja y a su hora (14:00 y 10:00 si la reserva no dice otra),
con la cabaña, cuántos son y a qué hora llega. Es de **sólo lectura**: no se
arrastra ni se edita, y el toque abre la reserva en Casa Verde. En el mes, un
🏠 marca el día. Las reservas se LEEN de `casaverde-20` con la sesión de allá
(`reservas/` y `cabanas/`), no se copian; una anulada no aparece. Un solo
filtro (`checkOut` desde dos semanas atrás), sin índice compuesto. Cupo: una
escucha de unas 20 reservas por persona conectada, lejos del cupo de Spark.
Las cuentas son `movimientosDelDia`, `nombreDeReserva` y `nombreDeCabana` de
`nucleo.js`, con su caso en el banco.

### La pantalla de un proyecto (proyecto-1, nucleo-43, app-38, 15-oct-2026)

Mauro: «una interfaz para los proyectos como el de General Flores, donde se
pueda visualizar toda la información que se va acumulando, en una pantalla por
proyecto… como si fuera una app».

- **Un proyecto es una cuenta de Plata** (General Flores con su depósito,
  Santa Fe, la Hilux…). Se abre desde Plata → Proyectos («Abrir … ▸») o desde
  afuera con `?proyecto=<cuenta>` —sirve de acceso directo en el teléfono—, y
  tapa la pantalla entera; «← Volver» la cierra.
- **Junta lo que ya existe, sin copiarlo** (`fichaDeProyecto`): lo que falta y
  lo hecho (las tareas de su árbol y las que lo nombran), lo que viene (la
  agenda, lo de los chicos y los avisos que lo nombran, de un mes atrás a seis
  adelante) y la plata de los últimos 12 meses por moneda, con sus movimientos
  y las líneas de extracto sin registrar. «＋ Gasto de …» abre el gasto con la
  cuenta ya puesta.
- **Lo único que se escribe acá son los DOCUMENTOS y la BITÁCORA**: `enlaces`
  y `notas` de la cuenta en `familia/cuentas`, como mapas, con merge (dos
  teléfonos no se pisan) y sin regla nueva. La bitácora es para lo que no es
  tarea ni gasto: una charla con un inquilino, un trabajo, un compromiso, una
  habilitación. Cada nota dice quién y cuándo; la saca sólo quien la escribió.
- No vive en el panel a propósito: los datos están en esta base y los ven
  Mauro y Florencia; el panel es otro proyecto de Firebase y no los puede leer.

### El gasto rápido (plata-15, nucleo-41, app-36, 15-oct-2026)

Mauro: «así como se agrega fácilmente una actividad en la agenda o un ítem de
pizarra, quiero que sea claro y fácil cargar un gasto, usando la foto de la IA
para que recupere toda la información posible de la factura».

- **＋ Gasto abre con la foto primero**: «📷 Foto de la factura» grande y
  «🖼 Elegir archivo» (los dos inputs, cámara y archivos). La IA llena todo y
  la persona revisa y guarda; sin factura, alcanza con el monto.
- A la vista: monto, moneda, fecha, categoría, comercio y **proyecto** (la
  cuenta). En **Más detalles**: detalle, quién pagó, para quién, pago
  automático y lo que la IA sacó de la factura.
- **La IA trae toda la factura**: además del total, el RUT o CNPJ, el número
  del comprobante, el medio de pago y los renglones (`datosDeFactura`). Se
  guarda en el campo `factura` del movimiento; sirve para reconocer el mismo
  gasto en un estado de cuenta o en otra app sin cargarlo dos veces.
- **La moneda y la fecha de la factura ganan** a las del formulario, que son
  por defecto (BRL, hoy). Antes una boleta en pesos quedaba en reales.
- **Se abre desde afuera** con `?gasto=1`: lo usa el botón $ del widget de la
  Pizarra. Y con `&imagen=` (plata-16, app-37): la foto de una factura que se
  compartió a la Pizarra —desde WhatsApp, la galería— ya viene subida a
  nuestro Cloudinary; se lee con la IA y no se vuelve a subir
  (`imagenNuestra`, que vive en nucleo.js).
- **«Guardado» sale aunque no haya señal** (plata-21, 1-dic-2026): con la caché persistente el gasto se
  guarda YA en el teléfono, pero la promesa de Firestore sólo se cumple cuando el servidor confirma, así que
  sin señal no aparecía ningún cartel (la factura de Flor del 30-nov). Ahora el gasto nuevo se arma con su
  id en el teléfono (`setDoc`) y `confirmarGuardado` (estado.js) espera al servidor **3,5 s como mucho**: si
  confirma, «Guardado.»; si no, «Guardado en el teléfono: se sube sola cuando haya señal»; si la base dice
  que no ANTES, es un error de verdad; si lo dice DESPUÉS, sale un aviso en rojo. El aviso al chat de una
  boleta con foto sale cuando el servidor ya tiene el gasto. Falta aplicarlo en el resto de las pantallas
  (agenda, tareas, compras… esperan igual al servidor): `confirmarGuardado` es la pieza para hacerlo.
- **Guardar un gasto es de a uno** (plata-20, 1-dic-2026): un segundo toque en «Guardar»
  mientras subía la foto —o cerrar la ficha— dejaba el formulario global en `null` y, al volver
  de la subida, mostraba «No se pudo: Cannot read properties of null (reading 'datos')» aunque
  el gasto ya estaba guardado. Ahora se guarda de a UNO («Ya se está guardando») y el guardado
  trabaja con el formulario que recibió (`guardarFicha`), no con el global.
- **Un gasto con foto despierta al chat** (plata-19, 23-nov-2026): al guardar un
  movimiento NUEVO con foto, `plata.js` manda un reporte `pedido` con el id del
  movimiento (`mandarReporte` de sugerir.js: el mismo aviso en vivo de «Consulta
  en vivo», sólo base e id) para que el chat lo separe por categoría
  (PROTOCOLO-PLATA § 9). No hace falta publicar reglas; si el aviso falla, el
  gasto ya está guardado y la ronda lo levanta igual.
- **El banco comprueba los imports entre archivos**: un nombre que un archivo
  importa y el otro no exporta deja la app en blanco, y `node --check` no lo
  ve (pasó en esta misma tanda con `imagenNuestra`).

### La IA sólo contesta (sugerir-22, nucleo-40, app-35, 15-oct-2026)

Mauro: «vamos a sacar y limpiar en el código el pedido a la IA; quiero que sea
para hacer una consulta, como qué día tengo odontólogo… no fue bueno
editando». **El plan se sacó entero** (`leerPlanIA`, `ACCIONES`, `podarPlan`,
`unirAvisos`, `agendaParaIA`, la tarjeta para marcar y «Hacer lo marcado»):
lo que cuentan las secciones de abajo sobre el plan, el viaje de la alarma de
salir y la ubicación del teléfono es historia. Ahora:

- El globo ❓, la tarjeta de la Pizarra y `?dictar=` **preguntan**. Gemini
  dice qué buscar (`leerConsultaIA`) y la app arma la respuesta con lo que ve
  la sesión: la agenda —actividades, tareas con día y lo de los chicos, de dos
  meses atrás a seis adelante si la pregunta no dice cuándo
  (`buscarEnAgenda`)—, los gastos y balances, las horas. «✨ Explicar» y
  «📊 Análisis de Claude» siguen.
- **No escribe nada.** Lo que se agrega va por su ficha: el ＋ de la agenda, el
  de la pizarra, Plata. Un deseo «Ya lo acordamos: agendar» abre el ＋ de la
  agenda con el deseo escrito (`abrirAgregar`, deseos-3).
- Los nombres de los chicos siguen sin salir hacia la IA, y lo pegado sale sin
  documento, teléfono ni mail.

### La app del teléfono (app-14, sugerir-8 · pizarra-2)

- **La Pizarra es la app de Tiempos en Android** (`maurogasta-crypto/pizarra`,
  decisión de Mauro del 5-oct-2026). Dicta con el reconocedor de Android —el
  del teclado, que sí anda— y abre este sitio con `?dictar=<texto>`: desde
  app-35 el globo se abre con eso como PREGUNTA y contesta solo. La dirección se limpia al
  entrar y el service worker no la guarda en la caché.
- **Las alarmas suenan desde la app**: lee `alertas/` y las programa en el
  teléfono. «⭐ Hoy se puede» también está ahí, con la misma cuenta
  (`posiblesDelDia` vive en los dos repositorios: si cambia acá, cambia allá).

### Deseos con frecuencia (deseos-1, nucleo-12, reglas v10)

- **Un flyer de algo semanal queda como semanal.** Gemini devuelve los días y
  las horas (`dias`, `hi`, `hf`); uno de un evento, la `fecha`. Lo que no se
  entiende queda vacío y se corrige editando.
- **«⭐ Hoy se puede»**, arriba en Ahora y en Hoy: lo semanal de ese día de la
  semana y lo especial de esa fecha, por hora, de los dos (menos lo
  descartado). En Hoy sigue al día que se esté mirando.
- **La lista «Deseos y actividades que nos gustan»** en Ahora: cada una con
  su ✏️, que abre el formulario ahí mismo — qué, dónde, para quién, cada
  semana (con los días) / una fecha / sin fecha, horas, detalle, y **cambiar o
  sacar el flyer** (se sube al Guardar, nunca al elegirlo). ＋ Agregar a mano,
  sin dictar. La editan los dos; la borra su dueño.
- **Reglas v10**: lo mismo que v9, más que los dos puedan editar un deseo sin
  cambiar de quién es. Hay que publicarlas desde el panel.

### Lo que se sumó el 5-oct-2026, a la noche (nucleo-11, sugerir-6, propone-3, app-13, reglas v9)

- **Un dictado es un PLAN, no una sola actividad.** «Mañana tengo que ir antes
  al gimnasio para llevar los títulos del auto a Pedro» → Gemini recibe TU
  agenda de las próximas dos semanas (`agendaParaIA`, sólo título, día, horas
  y clase), encuentra el gimnasio y propone varias acciones, cada una con su
  casilla: una **tarea** en tu pizarra («juntar títulos del auto para Pedro»),
  un **recordatorio** temprano y una **alarma** un rato antes del gimnasio.
  Se destilda lo que no va y se toca **Hacer**. `leerPlanIA` lo lee con
  desconfianza: una acción que no tiene forma no aparece. Y desde
  `nucleo-13` (`tiempos:A18`) un recordatorio o una alarma que cae en una hora
  que ya pasó se corre —el recordatorio a la próxima hora en punto, la alarma
  al día siguiente a su hora— y la tarjeta lo dice en las dudas: una alerta
  pasada no suena nunca.
  Y desde `nucleo-15` (7-oct-2026) el plan se ordena antes de mostrarlo:
  **lo que el plan ya hace no es una tarea** («Guardar actividades en la
  agenda» se descarta, `esTareaDelSistema`); una actividad de hoy a una hora
  que ya pasó se corre a mañana **junto con sus avisos**; un recordatorio va
  siempre antes de lo que recuerda; y **la alarma de salir trae el viaje**
  que estima la IA —desde dónde, adónde y cuántos minutos—: la hora es la de
  la actividad menos el viaje menos 10 de margen, y la tarjeta lo muestra
  para corregir.
  Y desde `nucleo-16`: «el miércoles» dictado un miércoles después de la
  hora es el de la **semana que viene**, no hoy ni mañana (`diasHastaSiPaso`).
- **El ＋ de cada día** (agenda-8, 8-oct-2026): al lado de cada día de la
  Agenda abre una hoja: primero «Escribí la actividad» con su categoría, y
  abajo todo lo que ya tenés sin día, agrupado por categoría. Al agregar una
  nueva, la app busca si ya existe una parecida (`parecidas`, por palabras) y
  pregunta «¿Es alguna de éstas?» o «No, agregar una nueva». La lista fija
  «Para agendar» ya no está.
- **Mis lugares** (lugares-1, nucleo-17, 7-oct-2026): al armar un plan la
  app pide la ubicación APROXIMADA del teléfono —no se guarda— para saber si
  estás en Uruguay o en Brasil, y elige tu casa de ese país como punto de
  salida. Los lugares de las actividades se anotan solos en «📍 Mis lugares»
  (abajo de la Agenda) y ahí se les pone la dirección una vez. Todo vive en
  `agendas/{uid}`, que ve sólo su dueño; las direcciones van a la IA del plan
  para estimar el viaje, y ninguna entra al código.
- **Pedile a la IA** (sugerir-16, nucleo-22, 10-oct-2026, pedido de Mauro:
  «que agregar a la agenda sea pedir a la IA… todo lo que puede registrar el
  sistema en un solo lugar»). El cuadro de la Pizarra y el globo ya no dicen
  «Para la agenda»: lo dictado se vuelve un plan que además de agenda, pizarra,
  recordatorio, alarma, deseo, compra y pedido puede traer un **gasto** (va a
  Plata con la sesión de quien lo marca; si falta la moneda, la fecha o la
  categoría, el renglón sale sin poder marcarse), las **actividades de los
  chicos** (nueva, cambiar, sacar o saltear un día) y **cambiar o sacar** algo
  de la propia agenda (`reprogramarActividad` y `sacarActividad` de agenda.js,
  los mismos de la pantalla). **Los nombres de los chicos no viajan a la IA**:
  pasan a «Chico1», «Chico2» antes de mandar y vuelven a la vuelta
  (`escudarNombres`/`devolverNombres`). «Los chicos» son todos; si se nombra a
  uno, la actividad es de ése (sugerir-17).
- **Las cuentas y las consultas** (plata-7, sugerir-18, nucleo-24, 10-oct-2026,
  `tiempos:V11`). Mauro: «un control de los gastos de cada lugar y/o vehículo
  y/o persona… un balance a pedido por cualquiera de los conceptos». Un gasto
  o una entrada dice a qué **cuenta** fue (General Flores y su depósito, Santa
  Fe y su depósito, Dgo Aramburú, la Hilux, Pisquito, Casa Verde) y **para
  quién** (una persona o un chico). Las cuentas viven en `familia/cuentas` y se
  arman en Plata → **Cuentas**, que muestra el balance de cada una por moneda.
  La plata no se separa: «los cobros entran a la administración general y los
  costos salen del presupuesto general»; la cuenta sólo dice a qué fue.
  Categorías nuevas: materiales, jornales, combustible, repuestos,
  herramientas; entradas: alquileres y cobro por un trabajo. Sin pesos
  argentinos (Mauro: «no aún»).
  Y el cuadro **contesta**: «¿qué tiene Yacko esta semana?», «gastos de General
  Flores en materiales de septiembre», «balance de la Hilux», «horas de
  octubre». La IA entiende la pregunta; los números los calcula la app
  (`balanceDe`, `actividadesDeChicos`, `horasPorCuenta`), por moneda y sin
  convertir, con lo que falta (gastos sin boleta, meses sin nada). «✨
  Explicar» le pide a la IA un comentario de esos números, sin sumar nada.
  Las horas son las del reloj de Tiempos; las de Casa Verde, todavía no.
  **El cierre del mes** (plata-8): en Plata → Cuentas, con el mes elegido
  arriba, cada cuenta se cierra con un toque; queda en `familia/cierres` con la
  firma de sus números, y si después entra o sale algo de ese mes dice que
  cambió y pide volver a cerrar.
  **Lo pegado entra entero** (sugerir-20, nucleo-38, 13-oct): una confirmación
  de un turno o una reserva es UNA actividad con su `nota` (número, serie,
  qué hacer al llegar), su alarma va en el mismo renglón y se guarda atada a
  ella (`sobre: act:<id>`, `antes`), y antes de mandarla a la IA se le sacan
  el documento, el teléfono y el mail.
  **Lo pedido y nada más** (sugerir-21, nucleo-39, 13-oct): lo que ya está en
  la agenda o en los chicos no se repropone, una alarma o un recordatorio va
  sólo si se pidió (o es la de salir de una actividad nueva del mismo pedido),
  y cada cosa para la pizarra es su propia tarea. Lo que se saca, lo dicen las
  dudas.
  **El análisis de Claude** (sugerir-19): «📊 Análisis de Claude» en una
  respuesta o en una cuenta manda el pedido a `reportes/` con el campo
  `analisis`; Claude junta los números con `herramientas/analisis.mjs` de
  `datos` (Tiempos y, si corresponde, Casa Verde y remate, por moneda), escribe
  el análisis y lo deja como propuesta de clase «analisis»: aparece en Pizarra
  con «✓ Leído» y queda listado en Plata → Cuentas.
  **El trimestre** (finanzas-2, nucleo-26, Mauro: «resumir un neto de todos
  los ingresos descontando todos los gastos fijos… ajustes trimestrales,
  identificando los gastos que son fijos para tener un costo estimado de
  funcionamiento»). Plata → **Trimestre**, por moneda: lo que entró, los gastos
  fijos (los pagos de un concepto del Año) y los demás, el neto, y el costo de
  funcionamiento que estima el Año (÷ 4). Concepto por concepto, lo estimado
  contra lo pagado, con «Usar lo real» para ajustar el Año; lo que se repite
  en 3 de los últimos 6 meses sin ser un concepto, con «Sumar al Año»; y el
  ajuste lo confirman los dos con la firma de los números (`familia/cierres`
  → `trimestres`). Las horas NO entran: son un control interno de Casa Verde
  (Mauro: el reparto de la familia va por las salidas y lo personal).
- **La economía centralizada** (proyectos-1, nucleo-28, `tiempos:V13`,
  Mauro: «de un solo lugar, saber cómo se están derivando los gastos… la plata
  es toda una… analizar cada proyecto, cuántos recursos se le dedican y si es
  rentable»). Plata → **Proyectos**, por mes, trimestre o los últimos 12
  meses: lo que entró y salió de toda la familia, y cada DESTINO —General
  Flores, Santa Fe, Dgo Aramburú, la Hilux, Pisquito, Casa Verde, cada chico,
  cada uno de los dos y la casa— con lo que se le dedicó, la parte de todo lo
  que salió, lo que dejó y el neto, por moneda. Un gasto va al proyecto de su
  cuenta; si no tiene, al chico o a la persona para quien fue (o al dueño, si
  es personal); si no, a la casa. Entran también las líneas de extractos sin
  registrar que ya tienen categoría. Casa Verde muestra además **su libro
  propio** (lo que cobra y gasta el negocio), leído con la sesión de Casa
  Verde de quien mira y sólo si tiene el permiso de finanzas allá.
- **Cómo entra la plata y cómo se va afinando** está escrito en
  `protocolos/PROTOCOLO-PLATA.md` del repositorio `datos`: todo lo que llega
  —capturas, archivos de bancos, boletas, lo que se dicta o se dice en un
  chat— se evalúa y se incorpora sin repetir, completando lo que había, y cada
  estimación queda marcada hasta que un dato real la reemplace.
- **La reforma de Timón, etapa 2** (12-dic-2026, `tiempos:V24`, Mauro: «haz todo»): **la barra de abajo** trae Hoy,
  Tareas, Agenda, Plata, Chicos y Más (los ids de solapa no cambian, así que los widgets de Android siguen
  entrando igual); Balance se llama «Horas». **«Para decidir»** (hoy-9) arriba de Hoy: las propuestas de los chicos,
  las fichas de la escuela por revisar y lo que Claude propone, cada una con un toque al lugar donde se decide;
  sólo aparece si hay algo. **Agenda con capas** (agenda-26): Todo · Mías · Chicos · Escuela · Negocios (sólo
  cambia lo que se ve) y «Para aprobar»: las propuestas de Casa de Puntos se aprueban ahí, con los puntos, por el
  mismo conector. **Chicos en tres partes** (familia-9): Hoy (puntos y escuela), Calendario y Acuerdos. **Plata**
  (plata-23): Día a día · Año · Mes · Global · Cuentas y el resto detrás de «Más…»; la solapa **Mes** (global-2)
  separa lo que salió y entró de lo «aparte» (movimiento propio, ya en Casa Verde, compra devuelta) y lista lo
  «a revisar». Categoría nueva «Suscripciones y herramientas» (nucleo-57). Sin reglas nuevas ni lecturas nuevas
  (se usa lo que cada lugar ya escucha). Pendiente: el seguimiento por ficha con enlace directo a `padres.html`
  (toca el conector de `roli`) y decidir si Tareas pasa a ser un filtro de Hoy.
- **Conexiones: un solo ingreso** (conexiones-1, app-52, `tiempos:V24`, 12-dic-2026, Mauro: Florencia usa el mismo
  mail y contraseña en todo y «la interfaz tiene que ser clara y brindar transparencia y simplicidad en el acceso
  a cada una de las partes»). Al entrar a Timón, la misma contraseña se prueba también en la escuela y Casa de
  Puntos (Casa Verde ya entraba así); **más → Conexiones** muestra qué está conectado y un formulario para lo que
  falte. **La contraseña no se guarda**: vive una variable un instante y queda la sesión de cada parte, que se
  renueva sola (la regla de `pizarra`: «la contraseña no se guarda»). Cada parte sigue siendo su base y su
  cuenta; una que no acepte la contraseña (la cuenta de la casa de Casa de Puntos suele ser otra) lo dice y se
  entra desde su tarjeta. Sin lecturas ni escrituras nuevas en las bases: sólo el inicio de sesión de cada una.
- **Global: lo que cuesta la familia en todos los países** (global-1, nucleo-56, `tiempos:V24`, 12-dic-2026,
  Mauro: «una pestaña que haga un global de gastos y de costos contemplando los costos de Uruguay y los
  costos de Brasil y los costos de los gastos realizados también en Argentina para el caso de los viajes»).
  Plata → **Global** muestra, por moneda (reales, pesos uruguayos, dólares: nunca se suman ni se convierten),
  lo gastado en los últimos 12 meses por país, a qué ritmo anual equivale (los meses medidos de cada moneda,
  igual que el Año: los países suman lo que dice el Año), las categorías y el mes por mes. **El país no es
  un dato nuevo ni toca las reglas**: se deduce (`paisDeGasto`: el campo `pais` si lo trae; «ARG»/«Argentina»
  en lo que dijo el banco; el medio —Prex es Uruguay, BTG y el sistema viejo son Brasil—; la moneda; un
  dólar suelto queda «sin país»). **Las transferencias dentro de Prex —a otra cuenta, a otra persona y las
  «Envío Prex a Prex ARG»— son GASTOS**, no movimientos propios: lo que se manda a Argentina se gastó allá y
  no volvió (Mauro, 12-dic). Lo que sigue siendo movimiento propio: las cargas, el cambio de moneda y las
  transferencias entre cuentas de uno. Los estados de cuenta de Brasil que se vayan cargando
  (`extractos.mjs`) entran solos. El **«Mes por mes»** (`htmlMesPorMes`) abre el Año. Las solapas de Plata
  ahora van Día a día · Año · Global · Proyectos…
- **Costo de vida** (costo-3, costo-datos-2, plata-25, estilos-41, 13-dic-2026; Mauro: «Pásame este artefacto como una
  pestaña para el análisis en Timón»; y: «el tablero debería traer los datos que están en la base de datos… nadie tendría
  acceso si no estuviera logueado» y «las modificaciones y ediciones tienen que tener un correspondiente en la base de
  datos que yo vaya actualizando y que quede con persistencia»): Plata → Más → **Costo de vida**, el tablero para decidir
  entre vivir en Uruguay, en Brasil o repartido (gastado de verdad por mes y país, proyección a un año con promedios y
  gastos fijos, comparativo en dólares con el cambio oficial). **El repo es público y lleva sólo CÓDIGO, sin una cifra, un
  año ni un proveedor** (el banco lo comprueba): `costo-datos.js` (la cuenta, pura), `costo.js` (la solapa) y
  `costo-vida.html` (la página, que no trae ningún dato y espera que Timón se los mande después de iniciar sesión).
  **Lo gastado es EN VIVO**: sale de `extractos` (clase `gasto`, sin lo excluido) y de los movimientos de salida de la
  familia (sin los que ya son un extracto ni el neto del negocio; **lo de Casa Verde que paga la familia SÍ cuenta**, costo-3), lo mismo que ya escucha Plata; un **reintegro** (IVA, crédito directo: extracto `devuelto` que entra) le resta al rubro sólo si una regla «Rubro (reintegro) => texto» lo reclama; cada línea cae en un
  rubro por la primera regla que calza; si después entran extractos nuevos aparece «Actualizar». **Todo lo que se edita
  vive en `familia/costo-vida`** (un campo cada cosa: `periodo`, `cambio`, `reglas`, `costos`, `cobertura`, `facturas`,
  `facturasPago`, `casaVerde` (los rubros fijos de Casa Verde: se cuentan SIEMPRE en el comparativo, vivas donde vivas, como año entero y en su propia línea), `notas`, `textos`, y `ajustes` = lo que se tilda y se agrega dentro del tablero, que se guarda solo) y se
  edita en «Datos del tablero», debajo, como texto; guardar usa `updateDoc` por `F` (reemplaza el campo entero) y vuelve a
  armar el tablero; un renglón mal escrito frena el guardado y dice cuál es. Las reglas de clasificación también son un
  campo (lo que nadie reclama queda en «Otros sin clasificar» y se lista para escribirle una regla). El marco es un
  `<iframe sandbox="allow-scripts">` SIN `allow-same-origin` (origen opaco: no ve la sesión, ni Firebase, ni el
  almacenamiento de Timón); hablan por `postMessage` y cada lado comprueba `e.source`. Sin reglas nuevas (`familia/` ya
  deja a las personas y al agente) y sin colección nueva. Uso: lo que Plata ya escucha, una lectura de ~15 KB al abrir la
  solapa y una escritura por cambio (decenas al día para 10 personas, contra 50 000 y 20 000). Banco: `costo-3` y
  `costo-datos` en `pruebas.mjs`. **Si cambia la forma de una línea de extracto, cambia `lineasDeGasto`.**
- **Lo estimado contra lo real** (cifras-1, nucleo-31, `tiempos:V14`, Mauro:
  «ir depurando estos gastos estimativos anuales y corregir el costo anual
  total y particular por cada proyecto… una visualización que permita el
  análisis de cifras y gastos»). Plata → **Análisis**: por moneda y categoría,
  lo que dice el Año contra lo que dicen los datos (lo registrado, las boletas
  subidas con foto y los extractos, a 12 meses), de toda la familia o de un
  proyecto, lo más grande arriba y cuántos conceptos quedan por verificar. Los
  meses medidos salen de TODOS los datos (`medidosDe`), así un proyecto con
  dos boletas por mes también se mide. «Usar lo real en el Año» ajusta el
  concepto BASE de esa categoría, con la sesión de quien toca.
  **Un concepto puede tener temporada** (`temporada: {meses, monto}`, dic–feb
  por defecto; el agua y la luz de Casa Verde) y un **proyecto** (`cuenta`): se
  eligen en el formulario del Año. Editar un concepto lo da por revisado
  (`estimado: false`).
  **Y al leer una boleta, la cuenta se propone sola** (plata-13, nucleo-32,
  Mauro: «que la IA proponga la cuenta sola»): primero lo ya hecho —el mismo
  comercio en movimientos y extractos con cuenta, la más usada—, después un
  concepto del Año con proyecto que nombra al comercio («Luz Casa Verde
  (Celesc)»), y por último lo que dijo la IA leyendo la foto, sólo si la
  cuenta existe. Llena el campo si está vacío y dice por qué; se cambia como
  cualquier otro.
- **Los extractos de las cuentas** (extractos-1, nucleo-27, reglas v14,
  `tiempos:V12`, Mauro: «un registro vivo y unificado… cuando se haga un
  análisis de gastos habrá que incluir esta información»). Plata →
  **Extractos**: lo que dice cada banco (Prex de Mauro, BTG de cada uno…),
  línea por línea, en `extractos/`. El chat lee las capturas o el archivo y
  las carga con `herramientas/extractos.mjs` de `datos`, clasificadas: gasto,
  entrada, a revisar (con la pregunta al lado), movimiento propio (cargas,
  cambios), ya en Casa Verde (una seña que entró a Prex) o compra devuelta.
  Acá se corrige la clase, la categoría o la cuenta, y «Registrar las N
  listas» escribe los movimientos de una vez, con la sesión de quien toca y
  con id fijo (`x-<línea>`): no se duplican. El id de cada línea sale de ella
  misma, así que cargar dos veces el mismo extracto no repite nada. El
  análisis de Claude cuenta, aparte, lo que todavía no se registró. Nunca se
  guarda un número de cuenta ni de tarjeta.
  **Lo que hay cargado (10-oct-2026):** Prex de Mauro de oct-2025 a oct-2026
  (de sus capturas), y migrado del sistema viejo de Casa Verde (el proyecto
  Firebase anterior a `casaverde-20`) BTG de Florencia y BTG de Mauro de
  ene a may-2026, con la clasificación que tenían allá traducida a cuentas y
  categorías de acá. En el sistema viejo «X – Personal» era QUIÉN PAGÓ, no
  para quién: por eso «para» queda sólo en los gastos personales.
  **Y nada queda para clasificar a mano** (11-oct, Mauro: «todos esos gastos
  son nuestros… sirven para cifrar nuestro presupuesto anual… no quiero hacer
  un trabajo manual»): lo dudoso lo despejó Claude —una transferencia o un
  pago sin detalle es un gasto «otros» de la familia; una entrada sin detalle,
  un ingreso; lo que el sistema viejo marcaba entre cuentas propias, interno—
  y lo «Personal / Varios» del sistema viejo pasó a la familia. Cada línea
  dice en su nota por qué.
- **Lo que costó vivir un año** (finanzas-3, nucleo-29): arriba de Plata →
  **Año**, de todo lo cargado —lo registrado y los extractos, sin registrar
  nada—, por moneda y categoría, llevado a 12 meses con los meses que cada
  moneda tiene medidos (un mes con menos de tres gastos en esa moneda no
  cuenta como medido). Es la base para el presupuesto anual, y también va en
  el análisis de Claude.
  **Y está cargada en el Año** (11-oct, pedido de Mauro): Luz, Agua, los
  teléfonos y la patente de la camioneta con su promedio real, y por cada
  categoría y moneda un concepto «(base de los extractos)» con el resto. Un
  concepto `base` es lo que cuesta una categoría entera, no una boleta: cuenta
  en el Año y en el costo de funcionamiento, pero no aparece en Fijos ni se
  reclama como «sin pago» en el Trimestre (nucleo-30). Lo personal queda
  afuera: el Año es lo que cuesta funcionar.
- **Lo acordado cada semana es una tabla** (familia-4): los días en filas y una
  columna por persona, con los chicos que están con ella ese día.
- **Las finanzas de la familia** (app-19, 8-oct-2026, `tiempos:V9`): Plata
  tiene cuatro solapas. **Fijos** es la planilla —cada gasto que se repite, con
  los meses al lado; tocar una casilla registra el pago—. **Año** son esos
  gastos con su monto y cada cuánto vencen: lo que cuesta el año ÷ 12 es lo
  que hay que apartar cada mes. **Reparto** muestra el libre del mes (lo que
  entró menos esa reserva), la mitad de cada uno, lo que se compensa por las
  salidas no equiparadas (días × libre ÷ días del mes) y lo que cada uno ya
  gastó en lo personal; el cierre lo confirman los dos. Entran como ingreso
  los honorarios y el neto de los negocios; los gastos del negocio se anotan
  en el año pero no restan, porque ese neto ya los descontó. Toda la noche
  afuera cuenta un día entero. **Los ingresos de los negocios llegan solos
  como propuestas** («De las cuentas de los negocios», arriba de Día a día):
  la ronda corre `herramientas/ingresos.mjs` de `datos` para el mes cerrado —
  honorarios pagados de los dos, el neto de Casa Verde y lo cobrado en remate
  (bruto)— y una persona aprueba o corrige.
- **Claude organiza mi agenda** (app-18, agenda-9, lugares-2, reglas v11,
  8-oct-2026): abajo de la Agenda, el interruptor «🤝 Claude organiza mi
  agenda». Encendido, Claude puede leer TU agenda y tus lugares, mover y
  agregar actividades, y poner o correr tus alarmas con el viaje; lo que toca
  dice ✨ y por qué. Cada cambio deja una copia de cómo estaba en
  `agendas/{uid}/copias`, que ves sólo vos, y se deshace pidiéndoselo. Apagado,
  todo queda como antes. Es de cada uno: no abre la agenda del otro. **Hasta
  que Mauro publique las reglas v11, el interruptor se guarda pero Claude no
  puede entrar.**
- **Reprogramar** (agenda-6, propone-6, 7-oct-2026): en la Agenda, ✎ en una
  actividad le cambia día y horas (su marca del balance se borra y se vuelve a
  crear, como manda la regla); en Pizarra → «Te recordás» se ven todas las
  alarmas y recordatorios de las próximas dos semanas, y ✎ les cambia día y hora.
- **Las acciones posibles** (`ACCIONES` de `nucleo.js`): actividad (a tu
  agenda, y al calendario de los chicos si es de ellos), tarea (personal, con
  `pizarra` marcada para vos), recordatorio y alarma (a `alertas/`), deseo (a
  `deseos/`), coordinar (se lo pasa a Claude), **compra** («no olvidar
  comprar pilas» → a la lista de compras que se llame así, o una nueva) y
  **pedido** («pedile a Flor que…» → una tarea común a cargo del otro,
  marcada para SU pizarra; Claude además le avisa por WhatsApp si lo
  encendió). Gemini recibe los nombres de las listas de compras para elegir.
- **El dictado de Android repetía lo que iba entendiendo** («el el jueves el
  jueves llevo…»). Ahora se rearma con todos los resultados y
  `limpiarDictado` saca los tramos repetidos, también antes de mandarlo a la
  IA — sirve igual para el micrófono del teclado.
- **La lista de deseos.** «Me gustaría que los chicos vayan a esta actividad»
  o «quisiera coordinar con Florencia para tomar esta clase», con la captura:
  queda como deseo, con la imagen, en Ahora → Deseos. Claude lo cruza con los
  turnos del otro y pregunta; cuando lo acuerdan, «Ya lo acordamos: agendar»
  abre el dictado con el deseo cargado, y al agendar el deseo pasa a
  «agendado». «Ya no» lo descarta.
- **Los recordatorios** se ven en Ahora → «Te recordás». Por WhatsApp los
  manda la ronda de Claude, con el mismo candado de «Mis avisos»: sólo a
  quien encendió «que Claude me escriba». **La alarma que suena a la hora
  necesita la APK** (línea `tiempos:V3`): la web no puede sonar con el
  teléfono bloqueado. Hasta entonces se guarda y se ve en la lista.
- **Reglas v9**: `alertas/` (las lee su dueño y el agente; las escribe sólo
  su dueño) y `deseos/` (los leen los dos y el agente; los crea su dueño).
  Hay que publicarlas desde el panel.

### Lo que se sumó el 5-oct-2026, a la tarde (nucleo-9, sugerir-4, propone-2)

- **«✨ Precargar» con Gemini, en el momento.** Después de dictar (o de
  elegir la captura), la app le pregunta a Gemini por `claude-proxy` —el
  mismo de las boletas— y llena la tarjeta al instante: qué, día, horas,
  lugar, clase, quién, si es con los chicos. Se corrige y se toca
  **Agendar**: va a tu agenda (y, si se marca, al calendario de los
  chicos). Lo que Gemini contesta se lee con desconfianza
  (`leerAgendaIA`): lo que no tiene forma va vacío y a «no estoy seguro».
  A Gemini **no le van los nombres de los chicos**.
- **El pedido igual le llega a Claude**, con `yaAgendado`: él cruza con el
  otro y, si queda libre en ese rato, le deja la pregunta en Ahora. Si se
  eligió «lo hace el otro», no se agenda nada tuyo y Claude le propone a él
  o ella.

### Lo que se sumó el 5-oct-2026 (nucleo-8, app-12, sugerir-3, propone-1)

- **Dictar a la agenda.** El globo (ahora 🎙) abre en «Agenda»: el botón
  redondo graba con el reconocimiento de voz del teléfono y late mientras
  escucha; lo entendido aparece en el cuadro y se corrige con el teclado
  antes de mandar. Se puede sumar la **captura de un flyer** (cámara o
  archivo, se sube a Cloudinary al mandar). **El audio no se guarda ni
  viaja**: viaja el texto. Va a `reportes/` como un pedido con
  `agenda: true`, y despierta a Claude (consulta en vivo).
- **Lo que vuelve: «Claude propone» en Ahora.** Claude interpreta lo dicho
  —con sus imprecisiones—, cruza con lo que ya hay (marcas, turnos, chicos)
  y deja en `propuestas/` una tarjeta por persona: `agenda` (para tu
  agenda, editable: qué, día, desde/hasta, lugar, clase, recordar) o
  `consulta` (a quien queda libre: «¿qué tenés pensado para ese rato?»).
  **Aceptar escribe TU agenda con TU sesión**, igual que cargarla a mano,
  y suma la marca; nada entra a la agenda de nadie sin su toque. La
  respuesta a una consulta vuelve a Claude como un pedido más. Lo de los
  chicos sigue en Plata (`evento`), como antes.
- Sin reglas nuevas: `reportes` acepta los campos de más, `propuestas` ya
  dejaba crear al agente y decidir a la persona, y cada uno escribe su agenda.

### Lo que se sumó el 3-oct-2026 (nucleo-7, app-11, plata-2)

- **La tarea que corre se ve en su fila**: el ▶ pasa a **■** (tocarlo para,
  y queda pendiente) y la fila queda recuadrada, en Casa Verde y en la
  familia (`estaCorriendo`). Lo pidió Mauro al probar el cronómetro.
- **Las boletas se leen con `gemini-2.5-flash-lite` y 2000 tokens**: el
  `gemini-2.5-flash` piensa antes de contestar y el JSON llegaba cortado,
  como en el inventario de remate. El banco fija el modelo.

### Lo que se sumó el 30-sep-2026 (nucleo-6, app-10)

- **Estar con los chicos vale lo mismo que producir**: es lo que deja producir
  al otro. **Todos juntos** —lo marque quien lo marque— es **½ y ½** en la
  carga; si lo marcan los dos, es un solo rato.
- **Las salidas se cuentan en DÍAS, no en horas** (`saldoSalidas`):
  una **noche** (desde las 20, **sin marcar la vuelta**) vale **½** —el otro
  se hace cargo de la cena, la casa y de acostarlos—; un **día entero**, **1**;
  un **rato** de mañana o de tarde, **¼**. Dos noches de uno equiparan un día
  entero del otro. El Balance dice quién tiene salida **a favor** y cuánta.
- **Las marca cualquiera**: en Balance → Salidas, la propia o la del otro
  («salió Florencia»), aunque el otro no la haya marcado; quien salió la puede
  sacar («No salí»). Y la **agenda**: una actividad se carga con su clase
  **obligatoria** —trabajo, tarea, personal o con los chicos—; una personal
  cuenta como salida (desde las 20 es noche, diez horas o más es un día, si no
  un rato). El título queda en la agenda de cada uno: a `marcas/` va sólo de
  quién, qué clase, qué unidad y cuándo, y la regla (v8) no deja que viaje más.
- **Salir juntos es neutro**, aunque uno también la haya marcado como propia.
- **La doble marcación no suma**: dos marcas de la misma persona que se pisan
  son una salida, y vale la mayor (la noche marcada por los dos, ½).
- **Sólo acumula si ese día estaban los chicos** (según con quién están cada
  día, en Chicos). Si nunca se cargó eso, cuenta siempre.

Los nombres de los chicos **no están en el código**: viven en la base
(`familia/config`). Este repositorio es público.

## Casa Verde entra por su propio código

Desde init-5 (8-nov-2026, plan «Timón») `firebase-init.js` importa UN archivo
de Casa Verde: su conector, `conector-1.js`, que entrega su base (`mod`), su
motor (`Core`) y lo justo de su núcleo (`CV2`), con lo permitido escrito en su
`OFRECE`. El banco falla si esta app usa algo que el conector no ofrece. Antes
importaba `firebase-init.js`, `actividades-core.js` y `nucleo.js` de adentro. Arrancar, frenar y tildar son `Core.iniciar`, `Core.finalizar` y
`Core.tildar`: los mismos que usa el panel de Casa Verde, no una copia. Desde
app-4 también importa su `nucleo.js`, para subir las boletas con su
`CV2.subirImagen` (a su Cloudinary, carpeta `tiempos`) y leerlas con su función
de IA (`CV2.NETLIFY + "/claude-proxy"`). La foto se sube al guardar, no al
elegirla, para no dejar huérfanos que nadie puede borrar.

La app **no escribe nada de Casa Verde por su cuenta, salvo la agenda de cada
uno** (`estado_usuario/{uid}.agenda`), con la misma forma que usa la agenda de
Casa Verde: así lo que se ordena acá se ve igual allá, y al revés. Casa Verde
tiene sólo mañana y tarde, así que una suya soltada en «noche» queda en la
tarde. El banco comprueba que ésa sea la única escritura directa.

Consecuencia a saber: si Casa Verde cambia la versión del SDK de Firebase, hay
que cambiarla acá en la misma tanda; si no, anda igual pero con dos SDK.

## El reparto

La regla está escrita y probada en `nucleo.js` (`repartir`), con las palabras
de Mauro al lado. **Todavía no se muestra**: se muestra cuando Mauro y
Florencia la acuerden.

## Primer ingreso

1. Entrar con el mail y la contraseña (los mismos de Casa Verde).
2. La primera vez pide acceso: deja una solicitud.
3. El agente la aprueba creando `miembros/{uid}`. Desde ahí, adentro.

## Los archivos

| Archivo | Qué hace | Sello |
|---|---|---|
| `nucleo.js` | todas las cuentas, sin Firebase ni pantalla | `nucleo-57` |
| `estado.js` | lo que comparten las vistas; «Hoy» es la pantalla de arranque | `estado-6` |
| `app.js` | entrar, los relojes, Tareas (＋ Tarea que se despliega, y el árbol por categoría que cada uno ordena arrastrando; el reloj sólo en lo que se cobra), la barra de abajo y «Más»; la ficha de una tarea, aparte (con «Se repite»); `?explorar=`; el salto a los deseos desde Hoy | `app-53` |
| `pizarra.js` | la solapa Pizarra: preguntarle a la IA, Mi pizarra con su ventana por categorías, propuestas, recordatorios y deseos | `pizarra-web-4` |
| `lugares.js` | mis lugares (casa por país y los lugares de las actividades, con dirección) y el interruptor «Claude organiza mi agenda» | `lugares-3` |
| `compras.js` | la lista de compras, en `familia/compras`, y las de Casa Verde por su conector | `compras-7` |
| `lista.html` + `lista.js` | la lista compartida sin cuenta (`?c=<token>`); fuera del SHELL | `lista-1` |
| `manual.html` | el **manual de uso** para compartir (https://maurogasta-crypto.github.io/tiempos/manual.html): cada acción con su objetivo, un diagrama de flujo, el paso a paso y «Más detalle». Página suelta: sin Firebase, fuera del SHELL, `noindex`; los diagramas los dibuja mermaid desde el CDN. **Si cambia lo que hace la app, cambia el manual en la misma tanda** | `manual-2` |
| `propone.js` | lo que Claude propone y te pregunta, tus recordatorios y tus deseos, en Pizarra; los deseos que propone, en una tarjeta por exploración | `propone-9` |
| `deseos.js` | los deseos y actividades que les gustan: «hoy se puede», la lista y su edición (días, horas, flyer); el deseo que salió de una exploración la abre | `deseos-5` |
| `sugerir.js` | el globo ❓: preguntarle a la IA (sólo contesta), sugerencias y fallas, a `reportes/` | `sugerir-22` |
| `plata.js` | lo disponible, los gastos, las boletas, lo que propone el agente, y sus solapas | `plata-25` |
| `costo.js` | Plata → Más → Costo de vida: abre `costo-vida.html` en un marco aislado, le manda lo gastado en vivo y lo editable de `familia/costo-vida`, y guarda cada edición | `costo-3` |
| `costo-datos.js` | la cuenta del tablero: de extractos y movimientos a gasto por mes, moneda y rubro; leer y mostrar cada dato editable (pura) | `costo-datos-2` |
| `costo-vida.html` | la página del tablero (sin datos: los recibe de `costo.js`) | `costo-3` |
| `extractos.js` | Plata → Extractos: las líneas de cada banco, para clasificarlas y registrarlas de a muchas, con cuenta y para quién | `extractos-2` |
| `hoy.js` | la solapa «Hoy»: los ítems y las tareas de siempre, el foco, los colores de cada proyecto, el acceso a los deseos | `hoy-9` |
| `explorar.js` | la pantalla de una EXPLORACIÓN (`?explorar=<grupo>`): lugares que buscó Claude, con fotos y enlaces, para pasar a los deseos; qué piden, qué tiene cerca y los comentarios | `explorar-3` |
| `proyecto.js` | la pantalla de UN proyecto: lo que falta, lo de Hoy, lo que viene, la plata, documentos y bitácora | `proyecto-2` |
| `proyectos.js` | Plata → Proyectos: la economía centralizada, cada destino con lo que se le dedica y su neto, y el libro propio de Casa Verde | `proyectos-2` |
| `cifras.js` | Plata → Análisis: lo estimado en el Año contra lo real, por categoría, de la familia o de un proyecto | `cifras-1` |
| `finanzas.js` | Fijos (la planilla mes a mes), Año (los gastos del año, con su «Mes por mes») y Reparto (el libre del mes y su cierre) | `finanzas-7` |
| `conexiones.js` | Más → Conexiones: el estado de cada parte y el ingreso único (sin guardar la contraseña) | `conexiones-1` |
| `global.js` | Plata → Global: el costo de Uruguay, Brasil y Argentina por moneda, y el mes por mes | `global-2` |
| `balance.js` | el balance del tiempo (los chicos, del calendario), las salidas, los acuerdos, la auditoría | `balance-5` |
| `agenda.js` | mi semana, arrastrando, las actividades propias con su clase, y el mes | `agenda-26` |
| `familia.js` | Hoy y Chicos (una actividad semanal elige sus días) | `familia-9` |
| `firebase-init.js` | el único contacto con las dos bases; desde init-4 despierta a las Pizarras al guardar; desde init-5 Casa Verde entra por su conector; desde init-6 el servidor va por `servidor-1.js` de datos | `init-6` |
| `estilos.css` | | `estilos-41` |
| `sw.js` | el cascarón sin señal | `tiempos-92` |
| `firestore.rules` | las reglas; se publican desde el panel, que pone el UID del agente | v26 |
| `CONTEXTO.md` | **para una sesión nueva sin conocimiento del ecosistema**: qué es, cómo funciona, mapa de archivos, flujos, datos, reglas con su porqué, cómo se verifica y despliega, estado y glosario | — |

## Lo que vino de Casa Verde (29-sep-2026)

En Casa Verde quedaron **sólo Limpiezas, Mantenimiento CasaVerde y
Reparaciones CasaVerde** (lo decidió Mauro: «el resto va a la lista de
Tiempos, que coordinaré con Florencia»). Pasaron 40 tareas, en diez grupos:
Santa fe, Anuncio Hilux, Moto para viaje, Motonetas venta, Baja del auto, el
cumple, Dgo Aramburú, Terraza dormitorios Casa Verde, General flores y General
Casa Verde — con su detalle, su fecha, si estaban hechas y quién se ocupaba.

- Cada una guarda `origen: "casaverde:actividades/<id>"` y su id es `cv-<id>`:
  correr la mudanza otra vez no duplica nada. El guion está en la bodega
  (`herramientas/mudar-proyectos-personales.mjs`).
- En Casa Verde quedaron en la **papelera** (marcadas como las borra su
  pantalla, con `mudadoA`), no borradas: se pueden recuperar desde allá.
- Sus relojes viejos (cuatro tildes de 0 h) quedaron allá, como historia.
- El cumple llegó como hecho, con sus ítems: allá ya estaba borrado.
- El ámbito de cada grupo lo eligió el agente; se cambia en la ficha del grupo.
- Llegaron como tareas «de los dos». Una que vea uno solo la tiene que crear
  esa persona: el agente no puede.
