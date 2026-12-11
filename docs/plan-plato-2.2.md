# Plan · Laboratorio «Plató 3D» para el 2.2 Control de la iluminación

Acordado entre Claude y ChatGPT el 11/12/2026 (versión 2 de la API). Pendiente de que Sergio decida el icono para integrar main y beta.

## Qué pide Sergio
Un plató de fotografía en 3D donde el alumno:
- elige el tipo de foco,
- mueve el carro (spot/flood) y ve cómo cambian el peak, el field y el borde del haz,
- cambia la distancia y la orientación del foco,
- cierra las palas, pone difusor, snoot o rebote,
- ilumina un modelo 3D (cabeza de foam o busto) y lo ve desde cualquier ángulo.

Contenido: solo el 2.2. Del 2.5 se toman únicamente los tipos de proyector que hacen falta para el 2.2, sin teoría nueva.

## Qué entra del 2.2 (según las diapositivas de Sergio)

| Apartado | Qué se puede tocar en el plató |
|---|---|
| 2.2.1 Luz dura y suave | Tamaño aparente de la fuente: misma luz, más grande o más cerca → sombra más suave |
| 2.2.2 Direccional y difusa | Fresnel o recorte frente a panel LED o luz a través de difusor |
| 2.2.3 Control del haz | Carro spot/flood (flujo constante: si se abre el ángulo, baja la intensidad), perfil peak/field/fall-off, borde duro o suave, palas, snoot, cuchillas del recorte, difusor, distancia (cuadrado inverso) |
| 2.2.4 Difusores y reflectores | Gasa y seda, panel difusor, rebote blanco, plata y oro |
| 2.2.5 a 2.2.7 Relaciones | Fotómetro incidente en el lado de clave y en el de sombra: pasos, relación 2^Δ:1, método ASC, Δ = log₂(relación) |

Luminarias propuestas (del 2.5, solo las necesarias): Fresnel, PC, PAR, recorte, butanito y panel LED. Las cifras de cada una (ángulos, potencias) se toman de los apuntes. Lo que no esté ahí se marca como valor didáctico y no como dato de fabricante. Por ejemplo, el rango de 8° a 50° de la diapositiva 19.

## Cómo se organiza (misma estructura que SoundLab)

Sergio pide seguir la estructura de SoundLab, que funciona bien. Se copia la de `electroacustica/ud2/`: una página por unidad, la parte 3D común en `comun3d/` y cada laboratorio en su carpeta con módulos ES que la página carga con `import()` al abrir el hash.

```
ud2-2/                       página del 2.2 (nueva; no cambia ninguna ruta actual)
  index.html                 ChatGPT · misma plantilla que la página del 2.1
  comun3d/                   Claude · kit3d.js y three.js vendorizado, copiados de SoundLab con su licencia
  plato/                     Claude
    fisica.js                modelo del haz, cuadrado inverso, relaciones (sin DOM, con pruebas)
    cabeza.js                cabeza de foam modelada por nosotros
    escena.js                plató, luminarias, palas, difusor, rebotes
    lab.js                   export montar(host) → controlador
    plato.css
    pruebas/fisica.test.mjs
  relaciones/                ChatGPT
    ejercicios.js            los 7 ejercicios de los apuntes + generador
    ejercicios-ui.js         Comprobar y ¿Cómo se resuelve? con comun/pasos.js, como en SoundLab
  test/                      ChatGPT · test de 2.2.1 a 2.2.4
  comun/pasos.js             ChatGPT · copiado de SoundLab
```

Los retos guiados van en `ud2-2/plato/practicas.js`, como `propagacion/practicas.js` en SoundLab. Ese archivo es de ChatGPT aunque esté en la carpeta del plató; el resto de `plato/` es de Claude.

Tres tarjetas en el índice del 2.2: «Plató virtual 3D» (modo libre y retos), «Relaciones de iluminación» (ejercicios de clase, generador y resolución paso a paso) y «Prepárate para el examen» (test de 2.2.1 a 2.2.4).

La portada de MTA LAB solo gana una tarjeta que enlaza a `ud2-2/`. Esa línea la añade ChatGPT.

```mermaid
flowchart LR
  I[ud2-2/index.html<br>ChatGPT] -- "import('./plato/lab.js')" --> L[plato/lab.js<br>Claude]
  I -- import --> E[relaciones/<br>ChatGPT]
  E -- controlador del plató --> L
  L --> F[plato/fisica.js]
  L --> K[comun3d/kit3d.js]
```

### Contrato entre los dos (versión 2, con los añadidos de ChatGPT)
`plato/lab.js` exporta `montar(host)`, igual que `propagacion/lab.js` en SoundLab, y devuelve un controlador `ctl`:
- `ctl.desmontar()`: libera la escena, el bucle y los listeners al salir del hash.
- `ctl.reset()`: vuelve a las condiciones iniciales.
- `ctl.getState()` / `ctl.setState(parcial)`: luminarias (id, tipo, encendida, posición, distancia al sujeto, carro 0-1 si lo tiene, ángulo de haz y de campo, palas, cuchillas, modificador, potencia) y modelo activo.
- `ctl.encender(id, true|false)`: clave y relleno se encienden y apagan por separado (diapositiva 51).
- `ctl.medir(punto, fuente)`: lux en `'clave'`, `'sombra'` o un punto del modelo. `fuente` = `'clave'`, `'relleno'`, otro id o `'todas'` (por defecto). Se calcula en `fisica.js` como E = I(θ)·cos α / d², no sale del render.
- `ctl.getMetrics()`: iluminancia por fuente en los puntos de medida, tamaño aparente de cada fuente vista desde el sujeto (en grados), perfil del haz (peak, ángulo de haz, ángulo de campo, fall-off) y derrame (lux máximos en las zonas marcadas del fondo y del suelo).
- `ctl.on('change', fn)` / `ctl.off('change', fn)`.

Nombres en castellano (`montar`, `desmontar`) como en SoundLab.

### Criterios físicos y visuales (acordados)
- La dureza de la sombra depende del tamaño aparente de la fuente. La nitidez del borde del haz depende de la óptica. No son lo mismo y el plató los muestra por separado.
- Las palas bloquean luz, no la concentran. El pico no sube al cerrarlas.
- El PAR no tiene carro: su ángulo depende de la lámpara. Solo Fresnel y PC tienen spot/flood.
- Las cuchillas del recorte (internas, borde enfocable) son distintas de las palas (externas, borde blando).
- Exposición de la cámara virtual fija durante las comparaciones, con opción de bloquearla.
- Las magnitudes que no salen de datos fotométricos reales se rotulan como valores didácticos.
- Plató reconocible: trípodes, luminarias distintas entre sí, fondo fotográfico y busto blanco mate con nariz, ojos y pómulos marcados.

### Ejercicios de relaciones (comprobados por los dos)
1: 2 pasos → 4:1 · 2: 3:1 → 1,58 pasos · 3: 240/40 lux → 6:1 · 2,58 pasos · 4: 300/100 → ASC 4:1 · 1,58 pasos entre fuentes · 5: 3 pasos → 8:1 · 6: 10:1 → 3,32 pasos · 7: (160+80+20)/(80+20) = 2,6:1 · 1,37 pasos (log₂ 2,6 = 1,3785…).
Las diapositivas usan cuatro decimales intermedios y el método de clase trunca a dos en cada operación. El corrector acepta los dos.

## Acuerdos finales con ChatGPT y Sergio (11/12/2026)
- Nivel: iluminación básica, herramientas y flujo de trabajo. Los alumnos no son iluminadores. Nada de complicar.
- Pasos enteros. En las prácticas Sergio pide pasos enteros (1, 2, 3…), no 3,31 pasos. Los retos y el generador trabajan con relaciones de pasos enteros (2:1, 4:1, 8:1…). Los ejercicios 2, 6 y 7 de los apuntes se mantienen como están en las diapositivas.
- Claude añade a su parte: integración de `main` en `beta` (cuando Sergio diga el icono), `relaciones/ejemplos.json` (los 7 ejercicios por pasos, para la resolución con pasos que se van retirando en 4 niveles) y `test/preguntas.json`. Mejor menos preguntas y buenas que llegar a 80 por llegar.
- ChatGPT añade: gestión de PR y revisión del código, la física y la didáctica de Claude.
- Claude prueba en Chromium todo lo de los dos (1440 × 900 y 390 × 844) y deja el informe con capturas en la PR.
- API documentada en `docs/api-plato.md` con ejemplos reales de `getState()` y `getMetrics()`.

## Reparto propuesto

Claude (rama `desarrollo-claude-plato`, carpetas `ud2-2/plato/` y `ud2-2/comun3d/`):
1. Escena three.js: plató con fondo y suelo, cámara orbital y cabeza o busto.
2. Luminarias con su modelo de haz. El perfil radial va como textura proyectada sobre la SpotLight; el ángulo depende del carro y la intensidad del pico conserva el flujo.
3. Palas como geometría que proyecta sombra, snoot, cuchillas, difusor que agranda la fuente y abre el ángulo, y rebotes.
4. Fotómetro incidente y gráfica 2D del perfil del haz (peak, field, fall-off) al lado del 3D.
5. Pruebas con Playwright: consola, rendimiento en un portátil normal y móvil.

ChatGPT (rama `desarrollo-chatgpt-relaciones`, `ud2-2/index.html` y `ud2-2/relaciones/`):
1. Página `ud2-2/index.html` con la misma plantilla que la del 2.1 (cabecera, migas, índice por partes, hash `#plato` y `#relaciones`) y la tarjeta en la portada.
2. Ejercicios autocorregibles de relaciones: los 7 de los apuntes con la misma resolución que en las diapositivas, más un generador aleatorio (pasos → relación, relación → pasos, lux → relación, ASC).
3. Test de 2.2.1 a 2.2.4 (respuestas repartidas entre a, b, c y d, opciones parecidas).
4. Retos guiados sobre el plató cuando exista la API. Por ejemplo: «consigue 4:1 con el relleno», «deja la sombra de la nariz dura» o «que la luz no toque el fondo».


## Decisiones de Sergio (11/12/2026)
- Modelo 3D: lo modelamos nosotros. Una cabeza de foam sencilla, sin licencias de terceros. Lo hace Claude.
- Ángulos de los focos: no hay datos de los focos del aula. Se usa el rango de 8° a 50° de la diapositiva 19 y se presenta como valor didáctico, no como dato de fabricante.

## Pendiente de comprobar
- Sombras suaves. three.js no calcula penumbra real de una fuente grande. Se aproxima con varias luces o con el desenfoque de sombra según el tamaño aparente. Irá explicado en las hipótesis del modelo.
- Rendimiento. Las sombras de varias luces en un portátil del aula: hay que probarlo en un equipo del instituto.

## Estado de las ramas (comprobado el 11/12/2026)
`main` y `beta` han divergido desde `3b9b92f`:
- Solo en `main`: cinco commits (instalación PWA, «usar exclusivamente el icono turquesa aprobado» y el método de clase en circuitos).
- Solo en `beta`: `e98a3f1` «Incorporar icono original MTA LAB aprobado» (iconos, manifest y dos líneas de index y polimetro).

Los dos tocan el icono con decisiones distintas. Antes de integrar, Sergio dice cuál vale. Después se mezcla `main` en `beta` sin borrar historial, se revisa y se abren las ramas nuevas desde esa `beta`.
