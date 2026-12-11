# API del plató 3D (`ud2-2/plato/lab.js`)

Versión 6 · 11/12/2026 (gobos, fondo y posición del busto) · la mantiene Claude. Los números de ejemplo salen de `fisica.js` con el estado inicial; son valores didácticos, no medidas de focos reales.

```js
const m = await import('./plato/lab.js');
const ctl = m.montar(document.getElementById('platoMount'));
```


## Novedades de la versión 6 (gobos, fondo y posición del busto)
- Luminaria: `gobo` (`null`, `ventana`, `persiana`, `rejilla`, `ramas`, `puntos`) y `goboGiro` (0 a 180°). Solo el recorte admite gobo: en otro tipo, `setState` lanza `RangeError`. Al cambiar de tipo, el gobo se quita. Las plantillas son didácticas.
- El gobo solo quita luz y entra en `intensidad`, así que el fotómetro, la gráfica y la imagen lo ven igual. Si el punto de medida cae en una barra del gobo, la lectura baja. `enfoque` (borde) suaviza sus bordes igual que los de las cuchillas.
- `iris` (0 a 0,9; 0 = abierto), solo en el recorte: cierra el campo en círculo sin tocar el centro y con el mismo borde que las cuchillas. En otro foco, un iris distinto de 0 lanza `RangeError`.
- Marcador: la escena señala con un punto naranja dónde mide el fotómetro (no se ve en la vista de cámara ni con imagen limpia).
- `fondo`: `blanco`, `gris`, `negro`, `verde`, `azul`, `rojo` o un color `#rrggbb`. Cambia el material del papel, nada más: el fotómetro no cuenta la luz que rebota en el fondo.
- `colocacionSujeto`: `{lateral, distanciaFondo}` en metros (lateral −1,2 a 1,2; distancia al fondo 1 a 3,8; inicial 0 y 2,6). Mueve el busto y la peana. Las luces y el rebote conservan su colocación respecto al busto, así que las medidas sobre la cara no cambian: lo que cambia es la separación del fondo. `geometria` se actualiza sola.
- La gráfica del haz usa la distancia real al sujeto, no 3 m.

## Novedades de la versión 5 (color y fuentes grandes)
- Luminaria: `cct` (K) solo en el panel LED, de 2700 a 6500 K (didáctico); las halógenas van fijas a 3200 K y llevan `cct: null`. `filtro`: `null`, `cto`, `cto12`, `cto14`, `ctb`, `ctb12`, `ctb14` (datos de LEE Filters: mired y transmisión) o `rojo`, `verde`, `azul`, `amarillo`, `magenta`, `cian` (gelatinas ideales, valores didácticos).
- El filtro multiplica la iluminancia por su transmisión y cambia el color; no cambia el haz. CTB con tungsteno: 3200 → 5700 K y deja pasar el 35 %. Una gelatina azul delante de una halógena deja pasar muy poca luz (unos 8 % con nuestros valores didácticos).
- Cámara: `camara.balance` 3200 o 5600 K. No cambia los lux.
- Rebote: `rebotes[0].colocacion = {azimut, distancia}`. Al activarlo se coloca frente a la clave y después se queda donde está (antes seguía a la clave). Devuelve el color de la luz que recibe, teñido por su superficie.
- Render de fuentes grandes (panel, difusor de seda y rebote): 4 luces con sombra repartidas por la superficie emisora, para que la penumbra salga de la geometría. Fotómetro y física no cambian.

## Novedades de la versión 4 (revisión de GPT aplicada)
- `setState` es atómico: valida todo sobre una copia y, si algo falla, lanza `RangeError` sin cambiar nada. Solo existen `clave`, `relleno` y `contraluz`; no se pueden añadir ni quitar luminarias (para apagar: `encender(id, false)`). Cambiar `tipo` normaliza los campos (carro, lámpara, palas, cuchillas, accesorio incompatible fuera). Con `pos`/`apunta`, el pan y el tilt de la interfaz se calculan a partir de la orientación real.
- `ctl.cargando()` indica si hay un modelo cargándose. Solo cuenta la última petición de modelo; las cargas antiguas se descartan. No validar retos mientras `cargando()` sea true; esperar `listo()`.
- `desmontar()` quita todos los listeners (AbortController), invalida cargas pendientes y libera la escena. Montar, desmontar y volver a montar en el mismo host da un solo evento por interacción (comprobado).
- `rebotes[0]` (`id: 'rebote'`): `activo` y `tipo` (`blanco`, `plata`, `oro`) desde `setState`; la posición la pone el laboratorio frente a la clave, a 0,9 m.
- Puntos de medida: se obtienen lanzando rayos sobre el modelo (normales reales de la malla). `sujeto` usa un receptor plano mirando a cámara. Si un rayo no toca el modelo, se prueba a otras alturas y, si aun así falla, se usa un punto de su caja: en animales es una aproximación.
- `relacion` incluye `asc` y la interfaz lo muestra aparte de K/F y del contraste de mejillas.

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

## Estado (`getState()`) · estado inicial real del laboratorio (busto, tras `listo()`)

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
        -0.921,
        1.821,
        0.921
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
      "nivel": 50,
      "pos": [
        0.9,
        1.55,
        2.2
      ],
      "apunta": [
        0.522,
        1.505,
        1.275
      ],
      "carro": null,
      "lampara": null,
      "enfoque": 0,
      "palas": null,
      "cuchillas": null,
      "modificador": null
    },
    {
      "id": "contraluz",
      "tipo": "fresnel",
      "encendida": false,
      "nivel": 60,
      "pos": [
        1.6,
        2.2,
        -1.5
      ],
      "apunta": [
        0.906,
        1.894,
        -0.849
      ],
      "carro": 0.3,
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
    }
  ],
  "rebotes": [
    {
      "id": "rebote",
      "tipo": "blanco",
      "activo": false,
      "pos": [
        0.636,
        1.343,
        0.636
      ],
      "normal": [
        -0.703,
        0.11,
        -0.703
      ],
      "ancho": 0.9,
      "alto": 0.9
    }
  ],
  "modelo": "marble_bust_01",
  "material": "original",
  "camara": {
    "diafragma": 4,
    "ev": 0,
    "iso": 100,
    "t": 0.02
  },
  "geometria": {
    "centro": [
      0,
      1.443,
      0
    ],
    "puntos": {
      "sujeto": {
        "pos": [
          -0.0,
          1.443,
          0.104
        ],
        "normal": [
          0,
          0,
          1
        ]
      },
      "izquierda": {
        "pos": [
          -0.089,
          1.443,
          0.106
        ],
        "normal": [
          -0.793,
          0.095,
          0.601
        ]
      },
      "derecha": {
        "pos": [
          0.039,
          1.443,
          0.047
        ],
        "normal": [
          0.854,
          -0.099,
          0.511
        ]
      }
    }
  }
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
- Los ids son fijos (`clave`, `relleno`, `contraluz`): no se pueden añadir ni quitar luminarias. Un id distinto o `quitar` lanzan `RangeError`; para apagar una, `encender(id, false)`.
- Valores numéricos fuera de rango se recortan al rango. Un `tipo`, `gobo`, `fondo`, filtro o modelo desconocido lanza `RangeError` y no cambia nada: el cambio se valida entero antes de aplicarse.

Ejemplo: `ctl.setState({luminarias:[{id:'clave', carro:0, palas:{der:-20}}]})`.

## Métricas (`getMetrics()`) · estado inicial real del laboratorio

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
    "clave": 3397.697,
    "sombra": 183.246,
    "sujeto": 2344.61,
    "porFuente": {
      "clave": {
        "izquierda": 3348.589,
        "derecha": 0,
        "sujeto": 2123.575
      },
      "relleno": {
        "izquierda": 49.107,
        "derecha": 183.246,
        "sujeto": 221.035
      },
      "contraluz": {
        "izquierda": 0,
        "derecha": 0,
        "sujeto": 0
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
      "valor": 9.607,
      "pasos": 3.264,
      "estado": "ok",
      "clave": 2123.575,
      "relleno": 221.035
    },
    "asc": {
      "valor": 10.607,
      "pasos": 3.407,
      "estado": "ok",
      "ambiente": 0
    },
    "mejillas": {
      "valor": 18.542,
      "pasos": 4.213,
      "estado": "ok"
    }
  },
  "luminarias": {
    "clave": {
      "tipo": "fresnel",
      "encendida": true,
      "distanciaM": 2.356,
      "tamanoAparenteDeg": 3.646,
      "haz": {
        "lambertiana": false,
        "beamDeg": 30,
        "fieldDeg": 51,
        "exponente": 2.262,
        "picoCd": 17087.007
      },
      "diametroHazEnSujetoM": 1.263
    },
    "relleno": {
      "tipo": "panel",
      "encendida": true,
      "distanciaM": 2.379,
      "tamanoAparenteDeg": 16.048,
      "haz": {
        "lambertiana": true,
        "beamDeg": 120,
        "fieldDeg": 168.522,
        "picoCd": 1273.24,
        "nota": "fuente extensa: pico en el eje visto de lejos"
      },
      "diametroHazEnSujetoM": null
    },
    "contraluz": {
      "tipo": "fresnel",
      "encendida": false,
      "distanciaM": 2.32,
      "tamanoAparenteDeg": 3.703,
      "haz": {
        "lambertiana": false,
        "beamDeg": 22,
        "fieldDeg": 37.4,
        "exponente": 2.262,
        "picoCd": 47364.45
      },
      "diametroHazEnSujetoM": 0.902
    }
  },
  "derrame": {
    "fondo": {
      "maxLx": 441.659,
      "mediaLx": 163.728
    },
    "suelo": {
      "maxLx": 308.18,
      "mediaLx": 128.147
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
