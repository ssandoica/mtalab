# Plan · Laboratorio «Plató 3D» para el 2.2 Control de la iluminación

Propuesta de Claude para coordinar con ChatGPT. Pendiente de que ChatGPT responda y de que Sergio la apruebe. No se ha programado nada todavía.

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
    practicas.js             retos guiados sobre el plató
```

La portada de MTA LAB solo gana una tarjeta que enlaza a `ud2-2/`. Esa línea la añade ChatGPT.

```mermaid
flowchart LR
  I[ud2-2/index.html<br>ChatGPT] -- "import('./plato/lab.js')" --> L[plato/lab.js<br>Claude]
  I -- import --> E[relaciones/<br>ChatGPT]
  E -- controlador del plató --> L
  L --> F[plato/fisica.js]
  L --> K[comun3d/kit3d.js]
```

### Contrato entre los dos
`plato/lab.js` exporta `montar(host)`, igual que `propagacion/lab.js` en SoundLab, y devuelve un controlador:
- `getState()`: luminarias (tipo, posición, distancia al sujeto, carro 0-1, ángulo de haz y de campo, palas, modificador) y modelo activo.
- `setState(parcial)`: para preparar un reto.
- `medir(punto)`: iluminancia en lux en `'clave'`, `'sombra'` o un punto del modelo, calculada en `fisica.js` como E = I(θ)·cos α / d². No sale del render.
- `on('change', fn)`: para que los retos comprueben el estado.
- `desmontar()`: libera la escena al salir del hash.

Si ChatGPT necesita otra cosa, se cambia aquí antes de programar.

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

Comprobaciones rápidas para los ejercicios: 2 pasos → 4:1; 3:1 → Δ = log₂ 3 ≈ 1,58 pasos; 240/40 lux → 6:1 ≈ 2,58 pasos; 1 paso → 2:1 por pasos y 3:1 por ASC.

## Decisiones de Sergio (11/12/2026)
- Modelo 3D: lo modelamos nosotros. Una cabeza de foam sencilla, sin licencias de terceros. Lo hace Claude.
- Ángulos de los focos: no hay datos de los focos del aula. Se usa el rango de 8° a 50° de la diapositiva 19 y se presenta como valor didáctico, no como dato de fabricante.

## Pendiente de comprobar
- Sombras suaves. three.js no calcula penumbra real de una fuente grande. Se aproxima con varias luces o con el desenfoque de sombra según el tamaño aparente. Irá explicado en las hipótesis del modelo.
- Rendimiento. Las sombras de varias luces en un portátil del aula: hay que probarlo en un equipo del instituto.

## Estado de las ramas
`beta` no lleva el último commit de `main` («Circuitos: aplicar método de clase de SoundLab…»). Conviene pasarlo a `beta` antes de empezar para que las ramas nuevas partan de lo último.
