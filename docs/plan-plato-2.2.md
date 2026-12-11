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

## Cómo se organiza

```mermaid
flowchart LR
  subgraph Claude
    M[plato/plato.js<br>escena three.js, busto,<br>luminarias, haz, palas,<br>difusor, fotómetro]
  end
  subgraph ChatGPT
    P[index.html #plato<br>página del 2.2, textos,<br>navegación]
    E[relaciones.js<br>ejercicios 1-7 + generador,<br>¿Cómo se resuelve?]
    R[retos guiados<br>sobre el plató]
  end
  M -- window.Plato API --> R
  P -- monta --> M
  P -- monta --> E
```

Archivos separados para no pisarnos. `index.html` lo toca ChatGPT. Claude solo añade un punto de montaje (`<div id="platoMount">`) en una PR pequeña.

### Contrato entre los dos (`window.Plato`)
- `Plato.mount(el)` monta el plató en un contenedor.
- `Plato.getState()` devuelve las luminarias (tipo, posición, distancia al sujeto, carro 0-1, ángulo de haz y de campo, palas, modificador) y el modelo activo.
- `Plato.setState(parcial)` sirve para preparar un reto.
- `Plato.medir(punto)` devuelve la iluminancia en lux en `'clave'`, `'sombra'` o un punto del modelo, calculada como E = I(θ)·cos α / d². No sale del render.
- `Plato.on('change', fn)` permite que los retos comprueben el estado.

Esta API la propone Claude. Si ChatGPT necesita otra cosa, se cambia aquí antes de programar.

## Reparto propuesto

Claude (rama `desarrollo-claude-plato`):
1. Escena three.js: plató con fondo y suelo, cámara orbital y cabeza o busto.
2. Luminarias con su modelo de haz. El perfil radial va como textura proyectada sobre la SpotLight; el ángulo depende del carro y la intensidad del pico conserva el flujo.
3. Palas como geometría que proyecta sombra, snoot, cuchillas, difusor que agranda la fuente y abre el ángulo, y rebotes.
4. Fotómetro incidente y gráfica 2D del perfil del haz (peak, field, fall-off) al lado del 3D.
5. Pruebas con Playwright: consola, rendimiento en un portátil normal y móvil.

ChatGPT (rama `desarrollo-chatgpt-relaciones`):
1. Página del 2.2 dentro de MTA LAB (tarjeta en el índice del tema 2, hash `#plato` y `#relaciones`) con el estilo actual.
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
