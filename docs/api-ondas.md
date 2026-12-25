# 1.1 · Laboratorio 01 · Onda electromagnética · API y funciones comunes

Rama: `desarrollo-claude-ondas`. Archivos de Claude: `ud1-1/comun/luz.js`, `ud1-1/ondas/{fisica,escena3d,graficas,espectro,lab}.js`, `ud1-1/ondas/ondas.css`, pruebas en `ud1-1/comun/pruebas/` y `ud1-1/ondas/pruebas/`. Página de prueba: `ud1-1/ondas/pruebas/ondas.html` (acepta `?estado={json}`).

## Decisiones de Sergio (25/12/2026)

- **c.** c = 300.000 km/s en todo el laboratorio (`luz.C_APUNTES = 3e8`), como en sus ejercicios.
- **c = λ·f.** Sí se calcula: ejercicios de λ ↔ f con unidades.
- **Cambio de medio.** Fuera del laboratorio 01: irá en un laboratorio aparte. La física sigue en `fisica.js` y el visor puede enseñarlo con `montar(host, { conMedio: true })`; sin esa opción, `setState({ medio })` se ignora y no hay controles de medio.
- **Luz no polarizada.** Giro ordenado del plano de vibración (45° por ciclo; recorre todos los planos en la escena). Es una representación didáctica, y el desplegable debe decirlo.
- **Polarización.** Solo lineal y no polarizada. La circular queda para el laboratorio de filtros (CPL, 1.4).
- **Visible.** 380–780 nm, con límites aproximados (apuntes 1.1.4).
- **Índices.** Los de los apuntes: agua 1,33 y vidrio 1,50. El aire, 1,0003.

## Laboratorio 01 básico (decisión de Sergio, 25/12, 17:00)

El 01 solo trabaja la luz como onda electromagnética transversal, la longitud de onda en nm, la frecuencia y la amplitud (brillo), con situaciones reales, espectro, cuatro vistas y gráficas E(x) y E(t) con λ y T señalados automáticamente. Por defecto no hay polarización, regla ni cronómetro, modo medición, entrada por frecuencia ni cambio de medio: `setState` ignora esas claves. Para otros laboratorios se activan con `montar(host, { conPolarizacion, conInstrumentos, conEntradaF, conMedio })`.

## Práctica y ejercicios del 01 básico

La práctica ofrece cinco retos: cambiar el brillo, localizar ambos extremos del visible, identificar 470 nm, localizar 2,4 GHz y comparar el láser rojo con el mando IR. Los dos últimos planteamientos sobre el mando IR se reúnen en un único reto. Los límites del visible son inclusivos (380 y 780 nm), coherentes en color y región.

Ejercicios: λ → f, f → λ, conversión nm ↔ m y THz ↔ Hz, e interpretación. El periodo se conserva como lectura gráfica, sin ejercicio de cálculo hasta que Sergio decida. Se admite provisionalmente la respuesta exacta, redondeada o truncada a dos decimales en λ/f; las conversiones de unidades conservan su valor exacto. Los detalles de medio, instrumentos y polarización de este documento no se muestran en el desplegable del 01.

## Montaje

```js
import { montar } from './ondas/lab.js';   // CSS: ondas/ondas.css (solo afecta a .on-lab)
const ctl = montar(host, { estado: { ...cambiosIniciales } });   // conMedio: false por defecto
await ctl.listo();
```

## API

| Método | Qué hace |
|---|---|
| `getState()` | Copia del estado (ver abajo). |
| `getMetrics()` | Magnitudes calculadas y lecturas de instrumentos (ver abajo). |
| `setState(cambios)` | Mezcla parcial, valida y acota. Devuelve el estado resultante. Emite `change` con `origen: 'api'`. |
| `configurar({ bloquear: [...] })` | Desactiva grupos de controles. Grupos: `onda`, `amplitud`, `polarizacion`, `medio`, `tiempo`, `modo`, `vista`, `capas`, `sonda`, `regla`, `crono`. `bloquear: []` quita todos. La API (`setState`) no se bloquea. |
| `on('change', fn)` / `off('change', fn)` | `fn({ origen: 'usuario' \| 'api', claves: [...], estado, metricas })`. No se emite por el avance del tiempo, solo por acciones. |
| `listo()` | Promesa que se resuelve tras el primer fotograma dibujado. |
| `desmontar()` | Para la animación, libera WebGL, observadores y oyentes, y vacía `host`. |

### Estado (`getState`, `setState`)

```js
{
  lambda: 532e-9,            // m, en el vacío (1e-12 … 1e4)
  f: <solo en setState>,     // Hz: alternativa a lambda
  entrada: 'lambda' | 'f',   // qué fija el alumno en el panel
  amplitud: 1,               // relativa, 0,25 … 2
  polarizacion: { tipo: 'lineal' | 'natural', angulo: 90 }, // grados 0…180 vistos De frente (0 horizontal, 90 vertical, antihorario)
  medio: { activo: false, id: 'agua' | 'vidrio' | 'aire', x: 6 }, // x de la interfaz (2 … 10, escena). Solo se activa si 380 ≤ λ ≤ 780 nm
  tiempo: { reproduciendo: true, velocidad: 1, t: 0 },   // velocidad 0,1 … 3; t en segundos de escena
  sonda: { x: 2.25 },        // 0 … 12 (escena)
  vista: 'perspectiva' | 'lateral' | 'cenital' | 'frente',
  capas: { E: true, B: true },
  modo: 'libre' | 'medicion', // medición oculta λ, f, T, v y λ en el medio en el panel; los instrumentos siguen midiendo
  regla: { a: 1.1, b: 2.6 },  // marcas en x (0 … 12, escena)
  crono: { a: 0.6, b: 1.7 },  // marcas en t dentro de la ventana de la gráfica (0 … 6 s de escena)
}
```

Escena: 12 unidades a lo largo de x con 4 longitudes de onda (en el vacío), así que λ_esc = 3. La onda oscila en pantalla a 0,5 Hz (T_esc = 2 s) a velocidad 1. La gráfica temporal enseña los últimos 6 s de escena (3 periodos).

### Métricas (`getMetrics`), en unidades SI

```js
{
  c: 3e8,
  lambda, f, T,                       // m, Hz, s (en el vacío)
  medio: { activo, id, nombre, n, disponible },
  n, v, lambdaMedio,                  // índice, m/s y m del medio activo (1, c y lambda si no hay medio)
  color: { hex, rgb, visible, nombre }, // nombre: 'violeta' … 'rojo' o null
  region: { id, nombre },             // gamma, x, uv, visible, ir, micro, radio
  amplitud, intensidadRelativa,       // I/I_ref = A² (mismo medio)
  escala: { metrosPorUnidad, segundosPorSegundo, tiempoReal }, // tiempoReal = s reales por s de pantalla
  sonda: { x, xReal, E: [Ey, Ez], B: [vBy, vBz], n, enMedio },
  regla: { dx, dxReal },              // escena y m
  crono: { dt, dtReal },              // escena y s
  tiempo: { t, tReal },
}
```

Comprobaciones útiles para retos futuros (requieren conInstrumentos):
- **Regla sobre un ciclo.** `|regla.dxReal − lambda| / lambda < 0,03` (en el medio, compárala con `lambdaMedio`).
- **Cronómetro sobre un periodo.** `|crono.dtReal − T| / T < 0,03`.
- **Velocidad medida.** `regla.dxReal / crono.dtReal ≈ v`.

## luz.js (sin DOM)

Todas las funciones usan `c = C_APUNTES = 3e8 m/s` salvo que se pase `c`. Valores no finitos o ≤ 0 lanzan `RangeError`.

| Función | Unidades |
|---|---|
| `frecuencia(lambda0, c?)` | m → Hz |
| `longitudDeOnda(f, c?)` | Hz → m |
| `periodo(f)` | Hz → s |
| `velocidad(n, c?)` | → m/s |
| `lambdaEnMedio(lambda0, n)` | m → m |
| `indice(v, c?)` | m/s → n |
| `intensidadRelativa(A, Aref = 1)` | (A/Aref)² |
| `region(lambda0)` | → `{ id, nombre, min, max }` (límites aproximados) |
| `esVisible(lambda0)` | 380–780 nm |
| `nombreColor(lambda0)` | `'violeta'`…`'rojo'` o `null` |
| `medioValido(id, lambda0)` | Índice tabulado aplicable a esa λ |
| `colorLambda(lambda0)` | `{ rgb, hex, visible, luminancia }` (color aproximado en pantalla) |
| `cmf(lnm)` | [x̄, ȳ, z̄] CIE 1931 (ajuste de Wyman, Sloan y Shirley, 2013) |
| `cientifica(x, sig = 3)` | `'5,64·10¹⁴'` |
| `conPrefijo(x, unidad, sig = 3)` | `'564 THz'`, `'532 nm'`, `'1,77 fs'` (metros: como mucho km) |
| `cifras(x, sig)`, `coma(x, dec)` | Formato con coma decimal |

Constantes: `C` (exacta), `C_APUNTES`, `H`, `EV`, `VISIBLE`, `REGIONES`, `COLORES`, `MEDIOS`.

## Modelo y límites del motor (para reutilizar en otros laboratorios)

- Onda plana armónica que viaja en +x en un medio lineal e isótropo. E y B son perpendiculares entre sí y a la propagación, y van en fase. B se dibuja con la misma longitud que E para que se vea; en realidad B₀ = E₀/v, mucho menor en el SI.
- La escena no está a escala ni en distancia ni en tiempo. Las lecturas de regla, cronómetro y sonda sí dan los valores reales de la λ y la f elegidas. La animación va unas 10¹⁵ veces más lenta en el visible.
- (Solo con conMedio, para el laboratorio de propagación) Cambio de medio simplificado: dentro del medio la onda va a v = c/n, la frecuencia y el color no cambian, la fase es continua y λ = λ₀/n. No se dibujan la reflexión parcial en la interfaz ni el cambio de amplitud.
- Índices aproximados del rango visible (agua 1,33, vidrio 1,50, aire 1,0003), sin dispersión. No se aplican a radio, infrarrojo lejano ni rayos X.
- Luz no polarizada: representación didáctica. El plano de vibración de E gira de forma ordenada, 45° por ciclo, para que se vea que vibra en todas las direcciones perpendiculares a la propagación. En la luz real (Sol, tungsteno) el plano cambia al azar y muchísimo más deprisa. Misma intensidad media que la lineal.
- Intensidad relativa ∝ A² dentro del mismo medio: doble amplitud, cuatro veces la intensidad.
- Color en pantalla aproximado: ningún color monocromático cabe en la gama sRGB de una pantalla.
- Ángulo de polarización: el que se ve en la vista De frente (mirando hacia la fuente; la onda viene hacia ti).
