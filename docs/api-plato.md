# API del plató 3D (`ud2-2/plato/lab.js`)

Versión 3 · 11/12/2026 (laboratorio montado: modelos, materiales, cámara y fotómetro en f) · la mantiene Claude. Los números de ejemplo salen de `fisica.js` con el estado inicial; son valores didácticos, no medidas de focos reales.

```js
const m = await import('./plato/lab.js');
const ctl = m.montar(document.getElementById('platoMount'));
```


## Novedades de la versión 3 (lab.js ya funciona)
- `ctl.listo()` devuelve una promesa que se cumple cuando el modelo actual ha cargado. Esperarla antes de medir tras cambiar de modelo.
- Estado nuevo: `modelo` (`marble_bust_01`, `lion_head`, `mothman`, `mammoth`, `velociraptor`), `material` (`original`, `escayola`, `gris`), `camara` (`{diafragma, ev, iso, t}`) y `geometria` (`{centro, puntos}`, la calcula el laboratorio al cargar cada modelo lanzando rayos sobre la cara; no hace falta enviarla).
- Tercera luminaria `contraluz` (Fresnel, apagada por defecto).
- El material no cambia ninguna medida: el fotómetro es incidente y no depende de la superficie. Cambiar de modelo sí mueve los puntos de medida, así que las lecturas cambian un poco entre modelos.
- `ctl.lecturaF(lux)` → `{N, pasosDesdeF1, texto}` con la calibración didáctica ISO 100, 1/50 s, C = 250. Ejemplos comprobados en el navegador: 4000 lx → f/5,6; 8000 lx → f/8 (un paso).
- Exposición de la cámara virtual: con el diafragma de cámara a f/N, E = N²·250/(1/50·100) lux dan gris medio. Por defecto f/4 → 2000 lx.

## Métodos de `ctl`

| Método | Devuelve | Notas |
|---|---|---|
| `getState()` | copia del estado | Modificarla no cambia nada: hay que pasar por `setState`. |
| `setState(parcial)` | estado nuevo | Mezcla por id (ver abajo). Emite `change`. |
| `reset()` | estado inicial | Emite `change`. |
| `encender(id, bool)` | — | Atajo de `setState({luminarias:[{id, encendida}]})`. |
| `medir(punto, fuente='todas')` | lux (número) | `punto`: `'clave'`, `'sombra'`, `'izquierda'`, `'derecha'`, `'sujeto'` o `{pos:[x,y,z], normal:[x,y,z]}`. `fuente`: `'todas'`, id de luminaria o id de rebote. Con `'todas'` se suman también los rebotes y el ambiente. |
| `getMetrics()` | objeto (abajo) | Se recalcula en cada llamada. |
| `on('change', fn)` / `off('change', fn)` | — | `fn(estado, metricas)`. Se emite al soltar un control, no en cada fotograma de un arrastre. |
| `desmontar()` | — | Para el bucle, libera geometrías y texturas y quita los listeners. |

## Puntos de medida
- `izquierda` y `derecha`: mejillas, normal a ±45° (izquierda = izquierda de la imagen, x < 0).
- `clave` y `sombra`: la mejilla que recibe más y menos luz en total. Se decide en cada medida.
- `sujeto`: centro de la cara con el receptor mirando a cámara. Es el punto para medir cada fuente por separado (K/F), como el fotómetro incidente de la diap. 51.

Receptor plano con ley del coseno. No cuenta la sombra de la propia nariz o los pómulos: esa solo se ve en el render.

## Estado (`getState()`) · estado inicial

```json
{
  "version": 1,
  "exposicion": {
    "fija": true,
    "ev": 0
  },
  "ambiente": 0,
  "luminarias": [
    {
      "id": "clave",
      "tipo": "fresnel",
      "encendida": true,
      "nivel": 40,
      "pos": [
        -1.6,
        2.1,
        1.6
      ],
      "apunta": [
        0,
        1.5,
        0
      ],
      "carro": 0.5,
      "lampara": null,
      "enfoque": 0,
      "palas": {
        "sup": 90,
        "inf": 90,
        "izq": 90,
        "der": 90
      },
      "cuchillas": null,
      "modificador": null
    },
    {
      "id": "relleno",
      "tipo": "panel",
      "encendida": true,
      "nivel": 100,
      "pos": [
        0.9,
        1.55,
        2.2
      ],
      "apunta": [
        0,
        1.5,
        0
      ],
      "carro": null,
      "lampara": null,
      "enfoque": 0,
      "palas": null,
      "cuchillas": null,
      "modificador": null
    }
  ],
  "rebotes": [
    {
      "id": "rebote",
      "tipo": "blanco",
      "activo": false,
      "pos": [
        1,
        1.3,
        0.6
      ],
      "normal": [
        -0.85,
        0.15,
        -0.5
      ],
      "ancho": 1,
      "alto": 1
    }
  ],
  "modelo": "cabeza"
}
```

Unidades y rangos:
- `pos`, `apunta`: metros. Suelo en y = 0, sujeto en (0, 1.5, 0) mirando a +z, cámara hacia +z.
- `nivel`: 0 a 100 % del flujo (dimmer lineal, simplificación).
- `carro`: 0 (spot) a 1 (flood). Solo `fresnel` y `pc`. En los demás es `null` (el butanito queda fijo a 50° para no complicar).
- `lampara`: solo `par`: `'estrecha'` 12°, `'media'` 24°, `'ancha'` 50° (didácticos).
- `enfoque`: solo `recorte`, 0 (borde duro) a 1 (borde blando).
- `palas`: `{sup, inf, izq, der}`, ángulo de cada hoja en grados respecto al eje: 90 plegada (no toca el haz), 0 paralela al eje, -90 cerrada. Solo `fresnel`, `pc`, `butanito` y `panel`. Izquierda y derecha se ven desde detrás del foco.
- `cuchillas`: solo `recorte`, `{sup, inf, izq, der}` de 0 (fuera, no toca el haz) a 0,5 (hasta el eje).
- `modificador`: `null`, `{tipo:'snoot'}` o `{tipo:'gasa'|'seda', distancia: m, tam: m}`. Solo los compatibles (`ACCESORIOS` en fisica.js): snoot en Fresnel y PC; gasa y seda en todas menos el panel; el panel no lleva accesorios, solo palas. El laboratorio no muestra controles sin efecto.
- `rebotes[].tipo`: `'blanco'`, `'plata'` u `'oro'`. `activo` true/false.
- `ambiente`: lux que se suman a todos los puntos (ejercicio 7).
- `exposicion.fija`: true por defecto. La cámara no se autoajusta al comparar.

Tipos de luminaria: `fresnel`, `pc`, `par`, `recorte`, `butanito`, `panel`.

## `setState(parcial)`
- `luminarias` y `rebotes` se mezclan por `id`: solo cambia la luminaria nombrada y solo los campos que vengan. Las demás quedan igual.
- `palas` y `cuchillas` se mezclan por lado: `{palas:{der:-20}}` deja las otras tres como estaban.
- `pos`, `apunta` y `normal` se sustituyen enteros.
- Un id nuevo añade una luminaria. Para quitarla: `{id, quitar:true}`.
- Valores fuera de rango se recortan al rango. Un `tipo` desconocido lanza `RangeError` y no cambia nada.

Ejemplo: `ctl.setState({luminarias:[{id:'clave', carro:0, palas:{der:-20}}]})`.

## Métricas (`getMetrics()`) · estado inicial

```json
{
  "unidades": {
    "iluminancia": "lx",
    "angulo": "°",
    "distancia": "m",
    "intensidad": "cd"
  },
  "lados": {
    "clave": "izquierda",
    "sombra": "derecha"
  },
  "iluminancia": {
    "clave": 3360.67,
    "sombra": 433.43,
    "sujeto": 2613.48,
    "porFuente": {
      "clave": {
        "izquierda": 3199.5,
        "derecha": 0,
        "sujeto": 2168.38
      },
      "relleno": {
        "izquierda": 161.16,
        "derecha": 433.43,
        "sujeto": 445.11
      },
      "rebote": {
        "izquierda": 0,
        "derecha": 0,
        "sujeto": 0
      }
    }
  },
  "relacion": {
    "fuentes": {
      "valor": 4.87,
      "pasos": 2.28,
      "estado": "ok",
      "clave": 2168.38,
      "relleno": 445.11
    },
    "asc": {
      "valor": 5.87,
      "pasos": 2.55,
      "estado": "ok",
      "ambiente": 0
    },
    "mejillas": {
      "valor": 7.75,
      "pasos": 2.95,
      "estado": "ok"
    }
  },
  "luminarias": {
    "clave": {
      "tipo": "fresnel",
      "encendida": true,
      "distanciaM": 2.34,
      "tamanoAparenteDeg": 3.67,
      "haz": {
        "lambertiana": false,
        "beamDeg": 30,
        "fieldDeg": 51,
        "exponente": 2.26,
        "picoCd": 17087.01
      },
      "diametroHazEnSujetoM": 1.25
    },
    "relleno": {
      "tipo": "panel",
      "encendida": true,
      "distanciaM": 2.38,
      "tamanoAparenteDeg": 16.06,
      "haz": {
        "lambertiana": true,
        "beamDeg": 120,
        "fieldDeg": 168.52,
        "picoCd": 2546.48,
        "nota": "fuente extensa: pico en el eje visto de lejos"
      },
      "diametroHazEnSujetoM": null
    }
  },
  "derrame": {
    "fondo": {
      "maxLx": 494.27,
      "mediaLx": 214.28
    },
    "suelo": {
      "maxLx": 316.62,
      "mediaLx": 164.36
    }
  },
  "nota": "Valores didácticos calculados con el modelo de fisica.js; no son medidas de focos reales."
}
```

- `relacion` trae tres magnitudes distintas. No son intercambiables:
  - `fuentes`: K/F con cada fuente sola medida en `sujeto` (fórmulas 1 y 3). Es la del reto 6.
  - `asc`: (K + F + A) / (F + A) con esas mismas lecturas (fórmula 2, diap. 58; ejercicio 7 con ambiente).
  - `mejillas`: contraste medido entre el lado de luz y el de sombra con todo encendido.
  Cada una trae `valor`, `pasos` (log₂) y `estado`: `'ok'`, `'sin lectura'` (todo apagado) o `'sin luz en el denominador'`. En esos dos casos `valor` y `pasos` son `null`: nunca llega NaN ni Infinity.
- Para aceptar un reto de 4:1 no basta con redondear los pasos (4,87:1 también redondea a 2). Comparar el valor con el objetivo, por ejemplo dentro de ±0,1 pasos.
- El receptor plano es una aproximación docente a la calota de la diap. 51, no una equivalencia exacta.
- `haz.beamDeg` = ángulo al 50 % del pico; `fieldDeg` = ángulo al 10 %. `exponente` describe la caída (más alto, borde más duro). En el panel (`lambertiana: true`) `picoCd` es la intensidad en el eje vista de lejos (Φ/π): es una fuente extensa y de cerca no se comporta como un punto.
- `tamanoAparenteDeg`: ángulo aproximado que ocupa la superficie emisora vista desde el sujeto (boca del foco, panel o marco del difusor si dispersa mucho). No tiene en cuenta la inclinación ni qué parte del marco está iluminada. Indica la tendencia de la dureza de la sombra; no la certifica.
- `derrame`: máximo y media muestreados (rejilla 9 × 9) de la luz directa en el fondo (4 × 2,8 m) y el suelo. Sin rebotes, ambiente ni sombra del sujeto. Para un reto de derrame, comparar con la luz útil en el sujeto (umbral relativo) y exigir un mínimo en el sujeto, para que no se gane apagando el foco.

## Gráfica del haz (`curvaPerfil` en fisica.js)
Devuelve `[ángulo, nominal, efectiva]` en el plano horizontal o vertical de la luminaria. La nominal es la óptica (beam y field no cambian con las palas, diap. 24). La efectiva incluye palas, cuchillas y snoot, relativa al pico nominal. El rango se adapta al campo de cada luminaria.
