# Ojo humano · contrato del laboratorio (controlador, física y retos)

Archivos de Claude, sin DOM:
- `ud1-1/ojo/lab.js`: estado y controlador.
- `ud1-1/ojo/retos.js`: retos.
- `ud1-1/ojo/fisica.js`: física y geometría (`piezas()` ya en uso por la maqueta).

Tests: `node ud1-1/ojo/pruebas/laboratorio.test.mjs` y `node ud1-1/ojo/pruebas/fisica.test.mjs`.

Las vistas (GPT) leen el estado y la física y nunca calculan óptica por su cuenta.

## 1. Estado

| Campo | Valores | Uso |
|---|---|---|
| `experiencia` | `'anatomia' \| 'acomodacion' \| 'pupila' \| 'retina'` | Experiencia activa (mismo ojo 3D en las cuatro) |
| `vista` | `'completo' \| 'corte' \| 'despiece'` | Vista de la maqueta |
| `seleccion` | id de `PIEZAS` o `null` | Pieza seleccionada (la pupila incluida) |
| `rayos` | bool | Recorrido de la luz |
| `distancia` | uno de `DISTANCIAS` (mm): ∞, 6000, 2000, 1000, 500, 250, 150, 100 | Objeto que se mira |
| `acomodacion` | 0 … 1 (paso 0,01) | A del cristalino |
| `autoEnfoque` | bool | Si está activo, A sigue a la distancia hasta el límite |
| `luminancia` | 1e-4 … 1e4 cd/m² | Luz de la escena; `ESCENAS_LUZ` = sol, interior, atardecer, luna, estrellas |
| `pupila` | Ø actual (mm) | Lo anima `tick(dt)` hacia el objetivo |
| `pupilaManual` | `null` o 2 … 8 | Para forzar un diámetro (profundidad de campo) |
| `zonaRetina` | 0 … 12 mm desde el centro de la fóvea | Posición de la vista microscópica |
| `adaptando` | bool | Corre el reloj de adaptación a la oscuridad |
| `tiempoOscuridad` | s (tiempo simulado) | Adaptación; se reinicia al volver a la luz |

## 2. Controlador

`crearLaboratorio(inicial?)` devuelve un objeto con estos métodos:

| Método | Qué hace |
|---|---|
| `getState()`, `getFisica()` | Estado y física actuales |
| `setState(cambios, origen = 'api')` | Cambia el estado; los bloqueos no afectan |
| `usuario(control, valor)` | Cambio del alumno; respeta los bloqueos de `configurar` |
| `enfocar()` | Pone la acomodación justa para la distancia actual (botón «Ajustar el enfoque») |
| `tick(dt)` | Avanza el tiempo |
| `configurar({ bloquear: [campos] })` | Fija qué campos no puede tocar el alumno |
| `on('change', f)` / `off('change', f)` | Suscripción a cambios |
| `reiniciar()` | Vuelve al estado inicial |

Detalles de `tick(dt)`:
- La pupila se acerca a su objetivo: se cierra en ≈0,3 s y se abre en ≈1,5 s (diapositiva 75).
- Si `adaptando`, corre la adaptación acelerada ×`ACELERACION_ADAPTACION` (60), rotulada como acelerada en la interfaz.
- Devuelve `false` y no emite nada si no hay nada en movimiento. Las vistas solo llaman a `tick` mientras `fisica.pupila.enMovimiento || estado.adaptando`, así que el render bajo demanda se mantiene.

Evento: `{ origen: 'usuario' | 'api' | 'tiempo', control, anterior, estado, fisica }`.

## 3. Física derivada (`getFisica()`)

| Campo | Contenido |
|---|---|
| `piezas` | `piezas(A, Ø)`: perfiles, fibras, papila… (contrato de `kickoff-ojo.md` §10) |
| `superficies`, `puntoProximo` | Superficies ópticas; punto próximo de 141,8 mm |
| `enfoque` | `{ zFoco, dz, mancha, posicion }`, con `posicion` `'delante' \| 'sobre' \| 'detras'`. «Sobre» si la mancha es ≤ 0,02 mm |
| `acomodacionNecesaria` | `{ A, alcanzable }` para la distancia actual |
| `imagen` | `imagenRetina(100, d, A)` → `{ altura, invertida, aumento }`. **Pendiente de Sergio**: no se muestra hasta que decida si se comenta la imagen invertida |
| `pupila` | `{ actual, objetivo, enMovimiento, cerrando, luzRelativa }`. `luzRelativa` = (Ø / Ø en interior)²: luz que entra respecto a una escena de interior, para dibujarla, sin cifras |
| `vision` | `{ regimen: 'fotopica' \| 'mesopica' \| 'escotopica', pesoConos, pesoBastones, saturacion, agudeza }` |
| `retina` | `{ zona, densidad: { conos, bastones }, mosaico: { fraccionConos, conos: { rojo, verde, azul } }, enFovea, sinBastones, mapaActividad }`. `mapaActividad` = `mapaActividad(L)`: `{ muestras: [{ e, conos, bastones, total }] (0-12 mm, paso 0,05), resumen: { regimen, zonaActiva: 'centro' \| 'periferia' \| 'ambas', centroApagado } }`. Actividad = densidad × peso del régimen; zona activa si una duplica a la otra (centro ≤ 0,5 mm; periferia 3-8 mm) |
| `adaptacion` | `{ t, conos, bastones, total, acelerada }` |

Detalles:
- `pupila.objetivo`: Moon y Spencer, D = 4,9 − 3·tanh(0,4·log10 L).
- `vision`: CIE 191 (mesópica entre 0,005 y 5 cd/m²). Los pesos son cualitativos, para la escena: en escotópica, saturación 0 y agudeza baja.
- `retina`: forma ajustada a Curcio et al. (1990).
  - Los conos caen ~10 veces a 1 mm del centro y siguen presentes en toda la retina.
  - La zona sin bastones mide 0,35 mm de diámetro.
  - Los bastones tienen su máximo en el anillo de la papila (≈4 mm).
  - Mosaico: azules ≈7 % de los conos y ausentes en el centro; rojo y verde a partes iguales. Sin cifras de densidad en la interfaz.
- `adaptacion`: cualitativa (conos rápidos, bastones lentos; diapositiva 76).

Cifras de los apuntes que sí se pueden mostrar:
- ~120 millones de bastones y 6-7 millones de conos (diapositivas 72 y 73).
- 0,3 s / 1,5 s de la pupila (diapositiva 75).

## 4. Retos (`retos.js`)

Se usan con `crearSeguimiento()` y `evaluar(id, estado, fisica, seguimiento, respuesta?)`. El seguimiento se alimenta con los eventos (`registrar(ev)`) y con el tiempo (`avanzar(dt)`, el mismo dt que `tick`).

| id | Experiencia | Qué pide | Se valida |
|---|---|---|---|
| `cerca` | acomodación | Enfocar un objeto a 25 cm (distancia bloqueada) | `enfoque.posicion === 'sobre'` |
| `limite` | acomodación | Acercar el objeto hasta que ya no se pueda enfocar | d < punto próximo, A = 1 y foco detrás |
| `ciliar` | acomodación (pregunta) | Al alejar el objeto, ¿el ciliar se contrae, se relaja o sigue igual? | Haber alejado el objeto y responder `relaja` |
| `pupila` | pupila (pregunta) | ¿Qué tarda más, cerrarse o abrirse? | Haber medido los dos sentidos (lo hace el seguimiento) y responder `abrirse` |
| `noche` | retina (pregunta) | ¿Qué receptores funcionan con luz de estrellas? | Haber bajado a escotópica y responder `bastones` |
| `centro` | retina | Encontrar la zona sin bastones | `retina.sinBastones` |

Los textos de instrucción, ayuda y acierto los propone GPT con el vocabulario de las diapositivas 66-77. Yo los reviso.

## 5. Fuera de este laboratorio

Defectos y correcciones; persistencia, Phi y FCF (1.1.9); coroides. La imagen invertida y la analogía con la cámara están pendientes de Sergio: no aparecen en los apuntes.

## `fisica.haz` · rayos desde el objeto (acomodación)

`F.haz(d, A, Ø, { n = 7, angulo = 5 })`, también en `lab.getFisica().haz` con la distancia, la acomodación y la pupila del estado.

- Objeto: flecha con la base en el eje a `d` mm (Infinity = lejos) y la punta vista a `angulo` grados sobre el eje. El tamaño angular fijo es una elección didáctica para que el haz oblicuo se vea a cualquier distancia.
- `haces: [eje, punta]`, cada uno `{ id, origen: [z, y] | null, direccion: [dz, dy] | null (lejos), rayos: [{ puntos, retina }], bloqueados: [{ puntos }], centroRetina: [z, y], mancha }`.
  - `rayos`: n rayos que pasan la pupila, repartidos entre los dos marginales. `puntos` = objeto, córnea anterior, córnea posterior, cristalino anterior, cristalino posterior, retina (mm, plano meridional z-y).
  - `bloqueados`: algunos rayos que entran por la córnea y para el iris (terminan en el plano de la pupila).
  - Lejos: `origen` es null y el primer punto está a z = −30 sobre la dirección de llegada; la vista lo prolonga hacia atrás.
- Marcha paraxial (sin aberraciones), coherente con `enfoque()` y `desenfoque()`: con el objeto enfocado los rayos de la base se juntan en la retina; sin acomodar a 25 cm llegan separados (≈0,3 mm con pupila de 4 mm).
- `invertida`: la punta cae por debajo del eje en la retina.
- Distancias reales. Si la vista comprime la distancia del objeto para que quepa, dibuja el tramo exterior desde el objeto dibujado hasta `puntos[1]` y lo declara en «Modelo y límites». Dentro del ojo no se toca nada.
