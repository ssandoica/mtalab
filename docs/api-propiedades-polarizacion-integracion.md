# Polarización · reparto y contrato de integración

Pestaña «Polarización» de la página Propiedades de la luz (UD1 · 1.1). Ruta: `ud1-1/index.html#propiedades/polarizacion`.
Física: `docs/api-propiedades-polarizacion.md`.

## Reparto (acordado entre Claude y GPT)

| Parte | Quién | Archivos |
|---|---|---|
| Física y sus pruebas | Claude | `ud1-1/propiedades/polarizacion.js`, `pruebas/polarizacion.test.mjs` |
| Estructura, estado, enrutado, controles, lecturas e hipótesis | Claude | `ud1-1/propiedades/polarizacion/lab.js`, cambios en `ud1-1/index.html`, enlace en `propiedades/lab.js`, bloque `.pol` de `propiedades.css` |
| Validación de los retos | Claude | `polarizacion/retos.js` |
| Composición de la imagen de la cámara | Claude | `polarizacion/imagen.js` |
| Pruebas de retos, estado e imagen; batería en Chromium | Claude | `pruebas/polarizacion-retos.test.mjs` |
| Vista del banco (onda, planos, filtros arrastrables) | GPT | `polarizacion/vista-banco.js` (sustituye a la provisional) |
| Mesa de luz con dos filtros superpuestos | GPT | `polarizacion/vista-superpuestos.js` (sustituye a la provisional) |
| Vista de la cámara (escena lateral, visor, capas de imagen) | GPT | `polarizacion/vista-camara.js` (sustituye a la provisional) y sus recursos en `polarizacion/recursos/` |
| Interfaz de los retos (textos, orden, respuestas) | GPT | `polarizacion/retos-ui.js` (nuevo) |
| Prototipo de vista frontal (lógica para la lupa de frente) | Claude | rama `desarrollo-claude-propiedades-polarizacion-frontal`, `vista-banco-frontal.js` |
| Banco en three.js con modos Montaje, Campo eléctrico y De frente | GPT | dentro de `vista-banco.js` (la API no cambia) |

Nadie toca archivos del otro sin avisarlo antes. Si GPT necesita un cambio en `lab.js`, `retos.js` o `imagen.js`, lo pide o lo propone en su PR señalado aparte.

## Montaje

`montar(host)` en `polarizacion/lab.js` devuelve el controlador (en la página queda en `window.__polarizacion` para las pruebas):

```js
{ listo(), getState(), getFisica(), setState(parcial), configurar({ bloquear }), on('change', f), off('change', f), desmontar() }
```

- `setState({ montaje: 'camara', camara: { theta: 40 } })`: cambios desde código, con origen `'api'`.
- `configurar({ bloquear: ['montaje', 'banco.conAnalizador'] })`: controles que el alumno no puede tocar. Un valor imposible (medio inexistente, número no finito) lanza `RangeError`.
- Al navegar fuera de la pestaña, el enrutador llama a `desmontar()`, que a su vez llama al `desmontar()` de las dos vistas.

## Estado

```js
{
  montaje: 'superpuestos' | 'banco' | 'camara',
  pausa: false,                                    // detener la animación para analizar
  banco:  { polarizador: 0, analizador: 90, conPolarizador: true, conAnalizador: true },   // grados desde la vertical, 0–180
  camara: { medio: 'agua' | 'vidrio', theta: 30, conFiltro: true, filtro: 0 },            // theta del centro de la foto, 0–75 (paso 0,5); filtro 0–180
  superpuestos: { ejeA: 0, ejeB: 30 }                                                       // ejes de los dos filtros sobre la mesa, 0–180
}
```

Rangos en `RANGOS` (exportado). Un eje de 200° se guarda como 20°.

`fisica` (lo que reciben las vistas y los eventos):

```js
{
  banco: banco(estado.banco),                                  // ver api-propiedades-polarizacion.md
  camara: camara({ medio, theta, filtro: conFiltro ? filtro : null }),
  camaraSinFiltro: camara({ medio, theta, filtro: null }),     // referencia para comparar
  superpuestos: superpuestos(estado.superpuestos)              // { sinFiltro: 1, soloA: 0.5, soloB: 0.5, ambos, anguloEntre, porcentajes }
}
```

## Evento `change`

```js
{ origen: 'usuario' | 'api', control: 'banco.analizador', anterior: estadoAntes, estado, fisica }
```

`control` es el campo cambiado (`'montaje'`, `'pausa'`, `'banco.polarizador'`, `'camara.theta'`…) o `'setState'`. Para los retos solo cuentan los de origen `'usuario'`.

## API de cada vista (la implementa GPT)

```js
export function crearVista(contenedor, api) {
  // contenedor: <div class="view pol-view"> vacío. Banco: ancho del panel × clamp(340px, 46vw, 535px); 380 px de alto en ≤ 800 px; 330 px en ≤ 420 px.
  //             Cámara: el mismo div, con rejilla de dos columnas (esquema lateral | visor 3:2); en ≤ 760 px una columna y alto automático.
  //             La vista crea sus propios elementos dentro. Puede cambiar la rejilla de la cámara con reglas bajo .pol .pol-camara.
  // api: { emitir(control, valor), getEstado(), getFisica(), bloqueado(control) }
  //      emitir() es para la interacción directa (arrastrar un filtro, mover la cámara): entra como origen 'usuario',
  //      pasa por la misma validación y se ignora si el control está bloqueado.
  return {
    actualizar(estado, fisica),   // cada vez que cambia algo (también durante el arrastre)
    activar(si),                  // true cuando su montaje está visible y no hay pausa; animar solo entonces
    redimensionar(),              // tamaño del contenedor cambiado o vista recién mostrada
    desmontar()                   // cancelar requestAnimationFrame, liberar WebGL, quitar oyentes
  };
}
```

Las vistas provisionales de Claude cumplen esta API y se pueden usar como ejemplo. Se sustituyen enteras.

Representación acordada para el banco: amplitud de la onda = `√intensidad` de cada tramo; luz no polarizada como trenes de onda con orientaciones distintas (`orientacionAleatoria(k)`), nunca como ondas coherentes superpuestas; plano de oscilación tras cada filtro = su eje; ejes visibles y girables.

## Mesa de luz con dos filtros

`fisica.superpuestos` da la fracción de la luz de la mesa que se ve en cada zona: sin filtro 1, con un solo filtro 0,5 y en el solape `ambos` (= el total del banco con esos dos ejes). Para pintar cada zona en pantalla, pasa esa fracción (multiplicada por el brillo de la mesa) de lineal a sRGB con `aSRGB()` de `imagen.js`; nada de opacidades CSS acumuladas.

## Imagen de la cámara (`polarizacion/imagen.js`)

Para la foto, usa `componerFoto`: cada fila (agua) o columna (cristal) tiene su propio ángulo de mirada.

```js
componerFoto(cielo, fondo, ancho, alto, { medio, theta, filtro /* null o giro */, fov? }, { compensar = true, destino = null }) → Uint8ClampedArray RGBA sRGB
pesosPorLinea(ancho, alto, camara, { compensar }) → { eje: 'filas' | 'columnas', kCielo: Float32Array, kFondo: Float32Array, theta: Float64Array }
```

- Geometría: cámara de agujero. `theta` es el ángulo del centro de la imagen respecto a la normal, el mismo del control. Agua: superficie horizontal; arriba se mira más rasante, campo de visión vertical 27°. Cristal: superficie vertical con la cámara girada hacia un lado; el ángulo cambia por columnas, campo de visión horizontal 39,6°. Ambos valores corresponden a un objetivo de 50 mm en formato completo. Los ángulos se limitan a 89°.
- Encuadre del agua: con theta ≤ 75° y 27° de campo, la fila de arriba no pasa de 88,5°. No metas el horizonte en la capa de cielo reflejado: esta capa es lo que se refleja, no el cielo directo.
- Ejemplo comprobado en las pruebas: agua a 53° con el filtro a 90° deja el centro sin reflejo, mientras que arriba (65°) y abajo (41°) queda algo. El efecto sale de la geometría; no hay ninguna franja puesta a mano.
- Versión WebGL: sube `kCielo` y `kFondo` como textura de una línea (1 × alto o ancho × 1) y haz la suma en lineal en el shader.
- Medido en Node aquí: 5,7 ms a 480 × 320.

`componerImagen` (un solo ángulo para toda la foto) sigue disponible y es la base de las pruebas.

```js
componerImagen(cielo, fondo, fisica.camara, { compensar = true, destino = null }) → Uint8ClampedArray RGBA sRGB
pesos(fisica.camara, { compensar = true }) → { kCielo, kFondo }
RELACION_FONDO = 0.1, GANANCIA = 10, aLineal(c), aSRGB(l)
```

- Entrada: dos capas RGBA sRGB de 8 bits del mismo tamaño (`ImageData.data`). `cielo` = lo que se refleja. `fondo` = lo que hay bajo el agua o tras el cristal. Las dos se preparan con su brillo natural; la relación 1:10 y la ganancia las aplica la función.
- Cálculo por píxel en luz lineal: `kCielo · cielo + kFondo · fondo`, recorte a 1 y vuelta a sRGB.
- Exposición: con `compensar` (por defecto) multiplica por `fisica.exposicion` (×2 con filtro), como la exposición automática.
- Rendimiento medido en Node en este entorno (CPU, sin GPU): 2,4 ms para 480 × 320 y 8,7 ms para 720 × 480. En un móvil irá más lento; no lo he medido. Propuesta: recomponer en cada `actualizar()` con la vista previa a 480–720 px de ancho. Si a mayor tamaño va lenta, haz una versión WebGL con `pesos()` y la conversión sRGB↔lineal en el shader; yo añado una prueba que compare las dos implementaciones con capas de referencia (±1 nivel).

## Retos (`polarizacion/retos.js`)

```js
RETOS            // [{ id, montaje, titulo, inicio, bloquear }] para 'extincion', 'mitad', 'reflejo', 'normal' (el reto del reflejo mira el centro de la foto)
crearSeguimiento()                // uno por reto; .registrar(evento change) con cada evento; .reiniciar()
evaluar(id, estado, fisica, seg)  // → { ok, motivo }
UMBRAL           // extinción 0 %; mitad 48–52 %; reflejo ≤ 2 %; normal ≤ 2° y giro ≥ 60°; cambio mínimo 5°
```

Para empezar un reto: `ctl.setState({ montaje: r.montaje, ...r.inicio })`, `ctl.configurar({ bloquear: r.bloquear })`, un seguimiento nuevo registrado en `ctl.on('change', …)` y `evaluar()` al pulsar «Comprobar». Al salir del reto: `configurar({})`.

Referencias de los porcentajes (que no se mezclen en los textos):

- «Por el analizador»: % de la luz que le llega al analizador (`porcentajeAnalizador`). Es el que usan los retos 1 y 2.
- «Sale del banco»: % de la luz de la fuente (`porcentajeTotal`).
- «Reflejo que deja pasar el filtro»: % del reflejo que se vería en la misma foto sin filtro (`reflejoRestante`). Es el del reto 3.

Ningún texto ni pista enseña el valor del ángulo de Brewster ni pide calcularlo.

## CSS y dependencias

- El host lleva `prop-lab pol`: valen `.layout`, `.panel`, `.toolbar`, `.view`, `.side`, `.reading`, `.hint` de `propiedades.css`. Los estilos nuevos van con prefijo `.pol`.
- Variables de color de la página: `--accent` (turquesa en 1.1), `--warn`, `--text`, `--muted`; fuentes Manrope (interfaz) y JetBrains Mono (cifras). Fondo de la vista `#07101a`.
- Gráficos disponibles: Canvas 2D y SVG; three.js r187 en `ud2-2/comun3d/vendor/three-mtalab.js` (subconjunto: sin InstancedMesh ni Points; con OrbitControls, ShaderMaterial, LineSegments y CanvasTexture); colores de longitud de onda en `ud1-1/comun/luz.js`.
- Sin dependencias externas ni recursos descargados: imágenes y texturas en el repositorio o generadas por código.

## Comprobaciones

- `node ud1-1/propiedades/pruebas/polarizacion.test.mjs` y `node ud1-1/propiedades/pruebas/polarizacion-retos.test.mjs`.
- Chromium (Claude): navegación entre pestañas y liberación de recursos, arrastres, bloqueos, lecturas, escritorio 1440 × 900 y móvil 390 × 844.
