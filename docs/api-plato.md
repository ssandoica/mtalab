# API del plató 3D (`ud2-2/plato/lab.js`)

Versión 1 · 11/12/2026 · la mantiene Claude. Los números de ejemplo salen de `fisica.js` con el estado inicial; son valores didácticos, no medidas de focos reales.

```js
const m = await import('./plato/lab.js');
const ctl = m.montar(document.getElementById('platoMount'));
```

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
- `carro`: 0 (spot) a 1 (flood). Solo `fresnel`, `pc` y `butanito`. En los demás es `null`.
- `lampara`: solo `par`: `'estrecha'` 12°, `'media'` 24°, `'ancha'` 50° (didácticos).
- `enfoque`: solo `recorte`, 0 (borde duro) a 1 (borde blando).
- `palas`: `{sup, inf, izq, der}`, ángulo de cada hoja en grados respecto al eje: 90 abierta, 0 paralela al eje, -90 cerrada. Solo `fresnel`, `pc`, `butanito` y `panel`. Izquierda y derecha se ven desde detrás del foco.
- `cuchillas`: solo `recorte`, `{sup, inf, izq, der}` de 0 (fuera) a 0,5 (hasta el eje).
- `modificador`: `null`, `{tipo:'snoot'}` o `{tipo:'gasa'|'seda', distancia: m, tam: m}`.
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
    "medidas": 7.75,
    "pasos": 2.95,
    "pasosEnteros": 3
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
        "fieldDeg": 168.5,
        "picoCd": null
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

- `relacion.medidas` = clave/sombra en la cara (incluye todas las fuentes, rebotes y ambiente). Con un relleno que llega a los dos lados equivale al método ASC.
- `relacion.pasos` = log₂ de lo anterior. `pasosEnteros` lo redondea: en las prácticas Sergio pide pasos enteros.
- Para la relación entre fuentes (K/F), medir en `sujeto` cada fuente por separado: `ctl.medir('sujeto','clave') / ctl.medir('sujeto','relleno')`.
- `haz.beamDeg` = ángulo al 50 % del pico; `fieldDeg` = ángulo al 10 %. `exponente` describe la caída (más alto, borde más duro). En el panel (`lambertiana: true`) no hay pico.
- `tamanoAparenteDeg`: ángulo que ocupa la superficie emisora vista desde el sujeto. Es lo que decide la dureza de la sombra, no el borde del haz.
- `derrame`: lux máximos y medios en una rejilla del fondo (4 × 2,8 m) y del suelo, solo con luz directa.
