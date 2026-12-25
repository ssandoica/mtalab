# Difracción · reparto y contrato de integración

Pestaña «Difracción» de Propiedades de la luz. Ruta: `ud1-1/index.html#propiedades/difraccion`. Física: `docs/api-propiedades-difraccion.md`.

Petición de Sergio: muy visual; es el momento en que entienden la doble rendija y la naturaleza ondulatoria de la luz. Sobre el diafragma fotográfico dijo «no estoy seguro de que sea necesario… se quiere que entiendan el concepto», así que queda fuera de esta pestaña. Su física sigue en `difraccion.js` (airy, nucleoAiry, desenfocarDifraccion) por si se recupera.

## Reparto

| Parte | Quién | Archivos |
|---|---|---|
| Física y pruebas | Claude | `propiedades/difraccion.js`, `pruebas/difraccion.test.mjs` |
| Estructura, estado, controles, lecturas, hipótesis y enrutado | Claude | `propiedades/difraccion/lab.js`, `index.html`, enlaces en las pestañas, `.dif` en `propiedades.css` |
| Validación de retos y pruebas | Claude | `propiedades/difraccion/retos.js`, `pruebas/difraccion-lab.test.mjs` |
| Escena 3D: cubeta de ondas y pared con el patrón | GPT | `propiedades/difraccion/vista-ondas.js` (sustituye a la provisional) |
| Llegada de fotones uno a uno | GPT | `propiedades/difraccion/vista-fotones.js` (sustituye a la provisional) |
| Interfaz de los retos y acabado | GPT | `propiedades/difraccion/retos-ui.js` (nuevo) |

## Petición de Sergio (23:32): pared en 3D

«Que en 3D se vean las franjas en una pared… claroscuras… y que se puedan hacer franjas verticales o circulares para ver el patrón de Airy». Por eso la abertura puede ser una rendija, dos rendijas (rendijas verticales → franjas verticales en la pared) o un agujero circular (→ disco central y anillos de Airy). La pared con el patrón es la pieza central del montaje «ondas» en 3D.

- `imagenPared(fisica.abertura, ancho, alto, fisica.pantalla)` (en `difraccion.js`) → Float32Array de intensidades 0–1 en luz LINEAL que cubre ±75 mm en horizontal. Úsala como textura de la pared (convertir a sRGB y teñir con el color de λ; en three.js, DataTexture con `colorSpace` adecuado o conversión en el shader). Rendijas: la intensidad solo depende de x (franjas verticales); agujero: de la distancia al centro.
- Las bandas laterales y los anillos son débiles (el primer anillo ≈ 1,7 % del centro; la primera banda lateral ≈ 4,7 %). Si para verlos hace falta un realce, que sea una «exposición» indicada en pantalla (multiplicar la intensidad y saturar el centro), como el contraste realzado del Espectro, sin cambiar el cálculo.

## Montajes

- `ondas`: «Ondas y pantalla». Onda plana que llega a una pared con una o dos rendijas; detrás, los frentes de onda que se abren (y se cruzan con dos rendijas); a la derecha, la pantalla con el patrón. Emisores de Huygens activables.
- `fotones`: «Luz que llega poco a poco». La misma rendija, pero la pantalla recibe puntos uno a uno, que acaban dibujando el patrón (diapositiva 18: onda y partícula).

## Controlador

`montar(host, opciones)` (en la página: `window.__difraccion`) → `{ listo, getState, getFisica, setState, configurar({ bloquear }), on('change'), off, desmontar }`, igual que Polarización. `opciones.vistaOndas` / `opciones.vistaFotones` permiten inyectar vistas.

Estado:

```js
{ montaje: 'ondas' | 'fotones', pausa: false,
  rendija: { abertura: 'una' | 'dos' | 'circular', a: 60 /* µm, 10–150 */, d: 150 /* µm, 60–400; d ≥ a + 20 con dos rendijas */,
             D: 60 /* µm, 20–200, diámetro del agujero */, lambda: 550 /* nm, 400–700 */, huygens: false } }
```

`fisica`:

```js
{ patron,        // rendija(), dobleRendija() o circular(): intensidad(x mm; con agujero, r mm), envolvente, interfranja (mm o null), anchoCentral / diametroCentral…
  abertura,      // { tipo, a, d, D, lambda, L } para imagenPared()
  unaRendija,    // rendija() de una sola rendija con esa anchura (anchoCentral, apertura)
  pantalla: 75,  // semialtura FIJA de la pantalla en mm (L = 1 m). Con a ≥ 10 µm y λ ≤ 700 nm el primer mínimo cae a ≤ 70,2 mm: nunca se recorta la mancha central
  cubeta: { lambdaPx, aberturas: [{ centro, ancho }] } }  // para campoHuygens(): dibujo NO a escala (λ de 10 a 18 px según el color; rendijas 40 veces más estrechas respecto a λ)
```

Evento `change`: `{ origen, control, anterior, estado, fisica }`.

## Vistas (GPT)

`crearVista(contenedor, api)` → `{ actualizar(estado, fisica), activar(si), redimensionar(), desmontar() }`; `api = { emitir, getEstado, getFisica, bloqueado }`. La vista de fotones expone además `contar()` (fotones mostrados), que usa el reto «fotones».

- Cubeta: `campoHuygens({ aberturas: fisica.cubeta.aberturas, lambda: fisica.cubeta.lambdaPx, ancho, alto, x0 })` → `{ re, im, fuentes }`. Recalcula solo cuando cambia `fisica.cubeta`; anima con `re·cos ωt + im·sen ωt`; intensidad media = re² + im². Color de la onda: `colorLambda(λ·1e-9).rgb` de `comun/luz.js`. Los emisores de Huygens, en `fuentes`.
- Pantalla: `fisica.patron.intensidad(x)` para x de −75 a +75 mm, escala fija. En ambos montajes, la pantalla en la misma orientación (propongo vertical, como en la cubeta).
- Fotones: `muestreadorPantalla(fisica.patron.intensidad, −75, 75)` → u ↦ x. Reiniciar al cambiar la rendija.

## Retos (validación de Claude, `difraccion/retos.js`)

`RETOS` (6: estrechar, color, dos, separar —título «Acercar las rendijas»—, agujero, fotones), `crearSeguimiento()` (`registrar(evento)`, `fijarInicio(estado, fisica)` al empezar el reto), `evaluar(id, estado, fisica, seg, { fotonesVistos })`. De observación, sin cálculos:

- Estrechar: la mancha central llega al doble de anchura.
- Color: λ cambia al menos 150 nm.
- Dos: se abre la segunda rendija.
- Acercar: la distancia entre franjas crece al menos 1,5 veces.
- Agujero: cambiar a agujero circular y hacerlo más pequeño hasta que el disco central sea 1,5 veces mayor.
- Fotones: al menos 2000 fotones vistos.

## Comprobaciones

`node ud1-1/propiedades/pruebas/difraccion.test.mjs` (210 702) y `difraccion-lab.test.mjs` (14 233). Chromium: navegación Polarización ↔ Difracción ↔ Reflexión con liberación de recursos, escritorio y móvil, sin errores.


## Interferencia en la misma pestaña (contrato del punto de prueba)

Pestaña única «Difracción e interferencia» (ruta `#propiedades/difraccion`, sin cambios). Sin montajes nuevos: banco 3D, Pared, Ondas y Fotones.
Vocabulario visible para el alumno pendiente de los apuntes de Sergio (constructiva/destructiva, diferencia de camino, «fase»). Los nombres internos de abajo no se muestran.

### Estado
- `estado.sonda = { x }`: posición del punto de prueba en la pared, mm, de −75 a +75, paso 0,05 (`setState({ sonda: { x } })` o `api.emitir('sonda.x', x)`).
- Solo tiene efecto con `rendija.abertura === 'dos'`.

### Física (sin DOM), en `fisica` y en `difraccion.js`
- `fisica.sonda` (null salvo con dos rendijas) = `puntoPrueba({a,d,lambda,L}, x)`:
  - Diferencia de camino: `diferencia` (µm), `enLambdas` (en λ).
  - Desfase: `fase` y `faseReducida` (rad).
  - Amplitudes: `amplitud` (de cada onda, √envolvente), `suma` (amplitud resultante con signo), `intensidad` (= `patron.intensidad(x)`) y `envolvente` (una rendija).
  - Clasificación: `tipo` ('constructiva' | 'destructiva' | 'intermedia' | 'difraccion'), `minimoInterferencia`, `minimoDifraccion`, `ordenConstructivo`, `ordenDifraccion`.
  - Modelo: el de `dobleRendija` (Fraunhofer, sen θ = x/√(x²+L²)), Δ = d·sen θ. Tolerancias en `TOLERANCIA_SONDA`: ±0,15 λ (interferencia) y ±0,06 órdenes (difracción).
- `ondasEnPunto(fisica.sonda, {muestras, periodos})` → `{ u, onda1, onda2, suma }`: las dos ondas que llegan y su suma, para el recuadro de fases (onda1 = rendija más lejana).
- `fisica.minimos` = `minimosPared(...)` → `{ difraccion: [mm], interferencia: [mm] }`, x ≥ 0 (patrón simétrico). Sirve para marcar en la gráfica opcional o para que la sonda se ajuste a un mínimo cercano.
- Cubeta: `diferenciaCaminoCubeta(aberturasEscaladas, lambdaPx, {x, y})` → `{ r1, r2, diferencia, enLambdas, fase, tipo }`, en las mismas unidades de dibujo que `campoHuygens` (pared en x = 0, y desde el eje). Usa las aberturas y la λ ya escaladas por `escalaCubeta`.

### Reto 7 · `oscuro` («Donde las ondas se anulan»)
- Inicio: dos rendijas, a = 40 µm, d = 110 µm, λ = 650 nm, sonda en 0. Bloquea montaje, abertura, a, d y λ. Se juega moviendo la sonda.
- Válido si `fisica.sonda.minimoInterferencia`.
- Si la sonda está en un mínimo de difracción (≈16,3 mm), se rechaza con un mensaje que lo distingue.
- Franjas oscuras de interferencia a 2,95 / 8,86 / 14,8 / 20,7 mm… Tolerancia de ±0,9 mm, manejable con el dedo.
- Textos del reto en `retos-ui.js`, provisionales hasta tener los apuntes.

### Visualización (GPT)
- Sonda arrastrable en Pared (y táctil), con lectura y recuadro de las dos ondas y su suma.
- Gráfica de intensidad con envolvente, opcional.
- Líneas nodales en Ondas, activables.
- Escena 3D sin cambios de montaje.


### Integración visual
- El punto se selecciona arrastrando sobre la pared de dos rendijas (también mediante teclado: flechas, Mayús+flechas, Inicio/Fin y AvPág/RePág). El eje horizontal cubre exactamente ±75 mm. El perfil y la marca comparten escala.
- `seleccionarVista('pared')` del controlador lleva el reto «oscuro» directamente a su vista; no modifica el estado físico. El punto sigue siendo `sonda.x` y los cambios reales emiten `origen:'usuario'`.
- El recuadro representa las dos ondas y la suma con idéntica escala vertical. Se muestran únicamente indicaciones cualitativas («Se refuerzan», «Casi se anulan», etc.); la diferencia de camino y el desfase numérico permanecen internos hasta confirmar los apuntes.
- «Perfil de intensidad» alterna la gráfica de intensidad relativa y la envolvente; está oculto por defecto.
- «Zonas de anulación» alterna guías geométricas de diferencia de camino semientera desde los centros de las aberturas en la cubeta escalada; no son mínimos exactos del campo de rendijas finitas.
- Sin cambios en la escena 3D ni en la pestaña Fotones. La ruta sigue siendo `#propiedades/difraccion`.

- «Ampliar ×4» muestra el tramo central de ±18,75 mm en una textura independiente, sin afectar a la pared 3D ni las medidas. El perfil y la sonda comparten la escala ampliada. El reto 7 entra ampliado en pantallas de hasta 600 px. Si el punto original queda fuera al ampliar, no se mueve automáticamente.
- Las dos ondas se representan con amplitud relativa unitaria para comparar su fase, y la suma conserva la escala común 0–2. En un mínimo de difracción ambas se representan planas para no confundirlo con la cancelación por interferencia.
