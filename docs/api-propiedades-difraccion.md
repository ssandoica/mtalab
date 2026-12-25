# Propiedades de la luz · difracción: contrato de la física

Archivo: `ud1-1/propiedades/difraccion.js` (módulo ES, sin DOM). Pruebas: `node ud1-1/propiedades/pruebas/difraccion.test.mjs`.

Diapositivas de la 1.1 que cubre: 56 y 57. La luz rodea los obstáculos y se abre al pasar por una abertura estrecha; cada punto del frente de onda actúa como un nuevo emisor (Huygens); una abertura circular forma el disco de Airy; en fotografía, la difracción limita la nitidez con diafragmas muy cerrados (f/16). Todo es conceptual: nada evaluable con cálculo y ninguna fórmula en pantalla.

Unidades: λ en nm; anchura de rendija y radios en µm; distancia a la pantalla en m; posiciones en la pantalla en mm.

## Montaje 1 · rendija y pantalla

`rendija({ a, lambda, L })` → `{ intensidad(x_mm), primerMinimo, anchoCentral, apertura }`

- `intensidad(x)`: intensidad relativa (1 en el centro) a x mm del centro de la pantalla.
- `primerMinimo` (mm), `anchoCentral` = 2 · primerMinimo (mm), `apertura` en grados.
- Si la rendija es menor que λ, la luz se abre del todo: `apertura` = 90 y `primerMinimo` = Infinity.
- `fuentesHuygens(a, n)`: posiciones (µm) de n emisores secundarios repartidos por la rendija, para dibujar los frentes de onda.

Lo que garantizan las pruebas, y lo que el alumno debe poder ver: a rendija más estrecha, mancha central más ancha; el rojo se abre más que el azul; el primer máximo lateral es ~4,7 % del central.

Escala: las rendijas reales miden micras; el dibujo va ampliado y debe indicarlo (como el ×16 del prisma). Propuesta de rangos: a de 5 a 200 µm, L = 1 m, pantalla de ±40 mm.

## Montaje 2 · objetivo con diafragma

- `airy(r_µm, { N, lambda })`: intensidad relativa del disco de Airy.
- `diametroAiry(N, lambda)`: diámetro del disco central (hasta el primer anillo oscuro), en µm: 2,44 · λ · N. A f/16 y 550 nm, 21,5 µm.
- `DIAFRAGMAS`: 1,4 · 2 · 2,8 · 4 · 5,6 · 8 · 11 · 16 · 22 · 32.
- `nucleoAiry(N, lambda, tamPixel)`: núcleo de convolución normalizado (suma 1) para un tamaño de píxel en µm.
- `desenfocarDifraccion(rgba, ancho, alto, N, { tamPixel = 4, destino })`: desenfoca una imagen RGBA sRGB en luz lineal, con λ por canal (610, 550 y 465 nm). Objetivo ideal: solo difracción, sin aberraciones ni profundidad de campo.
- `pixelesDisco(N, tamPixel)`: cuántos píxeles cubre el disco central.

Rendimiento medido en Node en este entorno: 300×200 px tarda 52 ms a f/4, 89 ms a f/11 y 200 ms a f/22. Propuesta: mostrar un detalle ampliado (por ejemplo 300×200 de una carta de resolución, que se ve a 2× o 3×) y precalcular los 10 diafragmas al entrar en el montaje (en segundo plano), en vez de convolucionar en cada arrastre.

El tamaño de píxel (4 µm) es una elección del modelo, no un dato de una cámara concreta. Va en hipótesis.

## Doble rendija y cubeta de ondas (petición de Sergio: aquí entienden la doble rendija y la naturaleza ondulatoria)

- `dobleRendija({ a, d, lambda, L })` → `{ intensidad(x_mm), envolvente(x_mm), interfranja, unaRendija }`. Franjas de interferencia (cos²) dentro de la envolvente de una rendija (sinc²). Máximos en m·λ·L/d, franjas oscuras a medio camino; con d = 5a falta el quinto orden. Más separación → franjas más juntas; más λ → más separadas.
- `campoHuygens({ aberturas: [{ centro, ancho }], lambda, ancho, alto, x0, emisoresPorLambda })` → `{ re, im }` (Float32Array ancho×alto) en unidades de dibujo (px, no a escala). Pared en x = x0; a la izquierda, onda plana. Animación sin recalcular: valor = re·cos ωt + im·sen ωt. La intensidad media (para la pantalla o para un mapa de franjas) es re² + im². Medido: 480×320 con dos rendijas, 58 ms; recalcular solo al cambiar anchura, separación o λ.
- `muestreadorPantalla(intensidad, xmin, xmax)` → función u ∈ [0,1) ↦ x (mm), para dibujar los fotones llegando uno a uno y ver cómo forman las franjas (diapositiva 18: la luz se comporta como onda y como partícula).

## Hipótesis para la página (borrador)

- Rendija: luz monocromática y pantalla lejana (aproximación de Fraunhofer). El dibujo está ampliado; las rendijas reales miden micras.
- Objetivo ideal: solo se tiene en cuenta la difracción. En un objetivo real, a diafragmas abiertos la nitidez la limitan las aberraciones.
- La carta está enfocada y es plana: no interviene la profundidad de campo.
- Píxel del sensor de 4 µm, elegido para el modelo.

## Errores

Valores no positivos o no finitos lanzan `RangeError`.
