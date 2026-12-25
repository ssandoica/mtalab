# 1.1 · Pestaña «Espectro»: diseño definitivo

Estado: diseño acordado entre Claude y GPT el 25/12/2026. **Falta la aprobación de Sergio. No se programa nada hasta entonces.**

Página 1 del apartado 1.1, junto a «La onda electromagnética». Dos pestañas con hash propio, `#ondas` y `#espectro`. El laboratorio 01 (`#ondas`) no se toca.

Objetivo, en palabras de Sergio: que se entienda muy bien la diferencia entre el espectro continuo y el discontinuo. Hay que ver cómo un gas excitado genera luz y crea su espectro de líneas, y cómo la luz que atraviesa un gas pierde una parte y deja otro espectro.

![Esquema del banco espectroscópico](img/espectro-banco.png)

*Esquema orientativo. Los colores salen de la tabla CIE 1931 y las longitudes de onda son reales; la anchura de las líneas está exagerada para que se vean.*

## Zona A · La misma onda en todo el espectro

Introducción corta, encima del banco.

- Regla logarítmica del espectro electromagnético con las regiones que nombran los apuntes (gamma, X, UV, visible, IR, microondas, radio) y un ejemplo cotidiano en cada una. Las fronteras no llevan cifras, porque son aproximadas.
- Cursor arrastrable que muestra λ, f y la región, con la flecha «λ más corta → f mayor → más energía».
- Al pulsar en el visible, la regla hace zoom a 380–780 nm (límites aproximados) y enlaza con el banco.
- Reutiliza `comun/luz.js` (c = 300.000 km/s, como en los apuntes).

## Zona B · Banco espectroscópico animado (la parte principal)

Fuente → (celda de gas) → prisma → pantalla. Los fotones se ven como puntos de su color y el espectro se va formando en la pantalla a medida que llegan.

### Modos

1. **Continuo.** Bombilla incandescente. Los fotones ya salen del filamento con todas las λ. El prisma solo los separa; no crea los colores.
2. **Emisión.** Tubo con gas y un control «Aportar energía» (calor o descarga). Se ven dos momentos separados: el átomo recibe energía y se enciende, y después suelta un fotón de su color. Sin energía no sale luz. Con el sodio, las dos líneas del doblete se ven del mismo amarillo prácticamente.
3. **Absorción.** El ejemplo principal es el **sodio**. La luz blanca atraviesa la celda de sodio frío. Los átomos atrapan solo los fotones de sus líneas y los vuelven a emitir hacia cualquier lado, de modo que al haz que sigue recto le faltan esos fotones. Son átomos que absorben y reemiten, no obstáculos.
4. **Fuentes de la vida real.** Bombilla incandescente frente a tubo fluorescente (ver más abajo).

### Gases

- Sodio: emisión y absorción.
- Hidrógeno y mercurio: solo para comparar firmas de emisión. El hidrógeno sirve además para leer el espectro del Sol.
- No se da a entender que un gas frío absorbe todas las líneas que puede emitir. El texto del modelo dice que un gas frío absorbe solo algunas, y que el sodio frío absorbe justo las D.

### Tubo fluorescente

Se ven **picos superpuestos a bandas** de los fósforos, nunca líneas finas como las del mercurio. Didácticamente se compara con el espectro continuo de la bombilla: los dos parecen blancos, pero su espectro es muy distinto. La forma es una representación simplificada y así se dice en el desplegable del modelo. Los fósforos se nombran sin desarrollarlos, porque no están en los apuntes.

### Pantalla y gráfica

- Tiras de emisión y absorción siempre visibles y perfectamente alineadas en la misma escala de λ.
- Gráfica en directo de 380 a 780 nm con cursor de lectura. Como acumula fotones, el eje se titula **«Fotones detectados»**. Si algún día se cambia a «Intensidad relativa», cada fotón se ponderará por su energía.
- La gráfica se pone a cero al cambiar de fuente o de gas.
- Lupa para ver de cerca el doblete del sodio.
- Sol con las líneas de Fraunhofer. A y B se marcan como debidas al oxígeno de la atmósfera terrestre.

### Control del tiempo

Pausa, cámara lenta y paso a paso, para que Sergio pueda pararse en cada fase en clase.

## Datos (verificados)

Longitudes de onda en el aire.

| Fuente | Líneas (nm) | Fuente del dato |
|---|---|---|
| Sodio | D2 588,995 · D1 589,592 (intensidad 2:1) | HyperPhysics / NIST |
| Hidrógeno | Hα 656,281 · Hβ 486,134 · Hγ 434,047 · Hδ 410,174 · intensidades relativas 180 / 80 / 30 / 15 | Tabla de Fraunhofer; HyperPhysics (espectro medido del hidrógeno) |
| Mercurio | 404,656 · 435,833 · 546,074 · 576,96 · 579,066 · intensidades NIST 400 / 1000 / 500 para las tres primeras | Líneas de catálogo de lámpara de Hg; NIST (líneas persistentes de Hg I) |
| Sol (Fraunhofer) | A 759,370 y B 686,719 (O₂ terrestre) · C 656,281 · D1 589,592 · D2 588,995 · E2 527,039 · F 486,134 · G 430,790 · H 396,847 · K 393,366 | Tabla de líneas de Fraunhofer |
| Fluorescente trifósforo | Picos hacia 435, 545 y 611 nm sobre bandas; casi toda la luz sale de los fósforos | Electrochemical Society Interface (fósforos de lámparas); patentes de tubos trifósforo |
| Color de cada λ | Tabla CIE 1931, observador de 2°, cada 5 nm | CIE 018:2019 |

Las intensidades sirven para que las líneas se distingan, no como medida. La pareja amarilla del mercurio (577 y 579 nm) no tiene intensidad en la tabla consultada: se pondrá una orientativa y se marcará como no confirmada.

## Práctica guiada · 5 retos

1. Excita el sodio. ¿Qué tienes que hacer para que emita y qué color sale?
2. Haz pasar luz blanca por el sodio frío. ¿Dónde aparecen las líneas oscuras? Compáralas con las de emisión.
3. Compara las firmas del sodio, el hidrógeno y el mercurio. ¿Cómo reconocerías cada gas?
4. Mira el Sol con la lupa. ¿Qué líneas oscuras son del hidrógeno y cuáles del sodio?
5. Pon la bombilla y el tubo fluorescente. ¿Cuál da un espectro continuo y cuál no?

## Ejercicios autocorregibles

- Clasificar tiras: continuo, emisión o absorción.
- Identificar el gas por sus líneas (Na, H, Hg).
- Emparejar un espectro de emisión con su espectro de absorción.
- Leer la λ de una línea, con tolerancia.
- Ordenar regiones por λ, por f o por energía.
- Test difícil con las respuestas correctas repartidas entre a, b, c y d.

Cada ejercicio con «¿Cómo se resuelve?» paso a paso.

## Desplegable «Hipótesis del modelo»

- Los fotones se dibujan como puntos para contar cuántos llegan de cada λ. No es una imagen real del fotón.
- Sin escalera de niveles de energía. Solo se ve que el átomo recibe energía y suelta un fotón de un color concreto.
- Las líneas tienen una anchura exagerada para que se vean.
- El fluorescente se representa de forma simplificada.
- Un gas frío absorbe solo algunas de las líneas que puede emitir.

## Archivos y reparto

Carpeta `ud1-1/espectro/`, con la estructura de SoundLab:

| Archivo | Quién | Contenido |
|---|---|---|
| `fisica.js` + pruebas | Claude | Datos de líneas, generación de fotones, absorción y reemisión, acumulación, sin DOM |
| `regla.js` | Claude | Regla logarítmica y zoom al visible |
| `banco.js` | Claude | Animación del banco, tiras, gráfica, lupa y control del tiempo |
| `lab.js` | Claude | `montar(host)` con la API de siempre: `getState`, `setState`, `getMetrics`, `on('change')`, `configurar({bloquear})` |
| `practicas.js` | GPT | Los 5 retos |
| `ejercicios.js`, `ejercicios-ui.js` | GPT | Generadores, «Comprobar» y resolución |
| Pestañas en `ud1-1/index.html` y desplegable | GPT | `#ondas` / `#espectro` sin alterar el 01 |
| `espectro.css` | Claude | Estilos del laboratorio |

Ramas desde `beta`. A `main` solo con autorización expresa de Sergio.
