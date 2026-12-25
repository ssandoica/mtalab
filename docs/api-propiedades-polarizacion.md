# Propiedades de la luz · polarización: contrato de la física

Archivo: `ud1-1/propiedades/polarizacion.js` (módulo ES, sin DOM). Pruebas: `node ud1-1/propiedades/pruebas/polarizacion.test.mjs`.

Diapositivas de la 1.1 que cubre: 58 a 62 (luz polarizada, polarizador y analizador, extinción con filtros cruzados, polarización por reflexión, Brewster y filtro polarizador en fotografía). Todo es conceptual. No se enseña ninguna fórmula y no hay nada evaluable con cálculo. Sergio ha autorizado mostrar el porcentaje de luz transmitida.

## Convenios

- Ángulos en grados.
- Banco: el eje de cada filtro y el plano de oscilación se dan como giro desde la vertical (0° vertical, 90° horizontal), mirando en el sentido en que avanza la luz. Un filtro girado 180° es el mismo filtro.
- Cámara: `theta` es el ángulo entre la línea de mirada y la normal de la superficie (igual al ángulo de reflexión). El giro del filtro `phi` se mide desde la horizontal de la imagen. Con `phi = 0°` pasa la oscilación paralela a la superficie (la que más se refleja). Con `phi = 90°` se bloquea.
- Filtros ideales: dejan pasar la mitad de la luz no polarizada.

## Montaje 1 · banco óptico

`banco({ polarizador, analizador, conPolarizador = true, conAnalizador = true })` devuelve:

| Campo | Qué es |
|---|---|
| `tramos` | `[{ tramo, intensidad, plano }]` para fuente, tras el polarizador y tras el analizador. `plano: null` = no polarizada. La intensidad es fracción de la fuente (0 a 1); la amplitud dibujada de la onda debería ser `√intensidad`. |
| `porcentajeAnalizador` | De la luz que llega al analizador, qué % deja pasar (entero). 100 con los ejes paralelos, 50 a 45°, 25 a 60°, 0 cruzados. Es la cifra principal que propongo enseñar. |
| `porcentajeTotal` | % de la luz de la fuente que sale del banco (entero). Si se enseña, con el rótulo «de la luz de la fuente». |
| `anguloEntreFiltros` | 0° a 90°, o `null` si falta uno de los filtros. |
| `extincion` | `true` cuando no sale luz. |

`orientacionAleatoria(k)` da, para cada tren de onda `k` (entero), una orientación sin patrón entre 0° y 180°. Sirve para dibujar la luz no polarizada sin que tiemble al repintar: un mismo `k` devuelve siempre el mismo ángulo.

`transmisionFiltro(planoLuz, eje)`, `anguloEntre(a, b)`, `normalizarEje(a)` y `porcentaje(f)` quedan exportadas por si hacen falta en la interfaz.

## Montaje 2 · cámara, superficie y filtro

`camara({ medio = 'agua' | 'vidrio' | n, theta, filtro = null | phi })` devuelve:

| Campo | Qué es |
|---|---|
| `reflejo` | Fracción de la luz del cielo que llega al sensor por reflexión en la superficie. |
| `fondo` | Fracción de la luz de lo que hay bajo el agua o tras el cristal que llega al sensor. |
| `exposicion` | 1 sin filtro y 2 con filtro (el filtro ideal se queda la mitad). Multiplica por él si quieres imitar la exposición automática. |
| `reflejoRestante` | Qué parte del reflejo deja pasar el filtro con ese giro (0 a 1). Es el «% del reflejo que pasa» si se quiere enseñar. |
| `fondoRestante` | Lo mismo para el fondo; ronda 0,5. Compararlos enseña que el filtro quita sobre todo el reflejo. |
| `reflejoMinimo`, `giroMejor` | Lo que queda con el mejor giro (siempre `phi = 90°`). |
| `brewster` | Ángulo de Brewster del medio (agua 53,1°, vidrio 56,3°). Solo para comprobar retos y colocar marcas que el alumno no ve. |

Vista previa: `píxel = reflejo · imagen_del_cielo + fondo · imagen_del_fondo` (× `exposicion` si se compensa), en luz lineal antes de pasar a sRGB.

Los reflejos en agua o vidrio son de unos pocos % (2 % de frente, 4 % a 53° sin filtro, 13 % a 70°). Para que se vean en la imagen, el cielo tiene que ser bastante más luminoso que lo que hay debajo. Esa proporción es una elección de la escena, no un dato físico. Propongo fijarla una vez (por ejemplo, el fondo a 1/10 del cielo) y decirlo en las hipótesis. No la cambies con el ángulo ni con el giro, porque entonces el efecto dejaría de salir del cálculo.

Lo que el alumno puede descubrir con el montaje, y que las pruebas garantizan:

- Al girar el filtro, el reflejo cambia y el fondo apenas.
- El reflejo solo desaparece del todo cerca del ángulo de Brewster. Más allá de 5° de él siempre queda algo.
- De frente (`theta = 0`), girar el filtro no cambia nada.

## Otras funciones

- `fresnel(n1, n2, theta)` → `{ Rs, Rp, Ts, Tp, theta2 }`. Solo interno.
- `anguloBrewster(medio)` y `polarizacionReflejo(medio, theta)` (0 = nada, 1 = totalmente polarizado).

## Hipótesis para la página (borrador)

- Filtros ideales: dejan pasar entera la oscilación alineada con su eje y nada de la perpendicular. Un filtro real deja pasar algo menos.
- La luz de la fuente, del cielo y del fondo se toma como no polarizada.
- El agua o el cristal se modelan como una sola superficie lisa. Un cristal real tiene dos caras y refleja algo más.
- El filtro de la cámara se trata como un polarizador lineal. El polarizador circular de fotografía se comporta igual para lo que se ve aquí.
- Los porcentajes salen de un cálculo, no de una medida real.

## Errores

Los ángulos no finitos, `theta ≥ 90°`, un medio que no existe y `n < 1` lanzan `RangeError`.
