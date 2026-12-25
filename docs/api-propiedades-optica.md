# 1.1 · Propiedades de la luz · física y ejercicios (Claude)

Módulos sin DOM para la página «Propiedades de la luz» (pestañas reflexión, refracción y dispersión). La escena, la interacción, la navegación y las prácticas guiadas son de GPT.

Pruebas: `node ud1-1/propiedades/pruebas/optica.test.mjs` y `node ud1-1/propiedades/pruebas/ejercicios.test.mjs`.

## Convenios

- Coordenadas matemáticas 2D en el plano de la mesa. Ángulos en grados, antihorarios desde +X. Paso a 3D: `(x, y) → (x, altura, −y)`.
- Los ángulos de incidencia, reflexión y refracción se miden siempre respecto a la normal (0°–90°).
- Datos de clase: c = 300.000 km/s, n aire = 1, n agua = 1,33, n vidrio = 1,50. El aire vale 1 aquí, aunque `comun/luz.js` use 1,0003.
- Contenido evaluable: segunda ley de la reflexión, ley de Snell y n = c/v. Nada más.
- La reflexión total se representa físicamente cuando ocurre, pero no hay cálculo ni ejercicio sobre ella hasta que Sergio lo confirme.

## `optica.js`

| Export | Qué hace |
|---|---|
| `C_KMS`, `MEDIOS`, `DESCONOCIDOS` | Datos de clase; índices posibles del medio desconocido (incluye 1,89 del EJ. 2) |
| `velocidad(n)`, `indice(v)` | n = c/v en km/s |
| `reflexion(θ1)` | θr = θ1 |
| `snell(n1, n2, θ1)` | `{ theta2, total }`; `theta2 = null` y `total = true` si no hay rayo refractado |
| `brilloReflejado(n1, n2, θ1)` | Fracción reflejada (Fresnel, luz no polarizada). Solo para el brillo del dibujo; no se muestra |
| `nVidrio(λ)`, `desviacionPrisma(λ, i, A = 60)` | Vidrio con n = 1,50 a 589,3 nm y la dispersión de un vidrio óptico común (BK7); desviación del prisma o `null` si no sale |
| `dirDe(a)`, `anguloDe(v)`, `reflejar`, `refractar` | Utilidades vectoriales |
| `medioEn(escena, p, λ)` | Índice del medio en un punto |
| `trazar(escena, rayo, opciones)` | Tramos del recorrido de la luz (ver abajo) |
| `trazarEspectro(escena, rayo, λs)` | Un trazado por λ (por defecto 400–700 nm cada 10 nm) |
| `angulosMedibles(tramos)` | Choques con sus ángulos, para comprobar las medidas del alumno |
| `MONTAJES` | `reflexion(superficie, giro)`, `interfaz(n1, n2, giro)`, `semicilindro(n, ambiente, giro)`, `prisma(giro, n)` |

### Escena

```js
{ ambiente: 1, elementos: [
  { tipo: 'espejo' | 'mate' | 'mixta' | 'cromatica', a: [x, y], b: [x, y], banda: [600, 780] },
  { tipo: 'interfaz', a, b, nIzq, nDer },            // izquierda/derecha según el sentido a→b
  { tipo: 'semicilindro', centro, radio, giro, n },  // cara plana en la dirección «giro»; curva hacia giro − 90°
  { tipo: 'poligono', vertices: [[x, y], …], n },    // prisma o lámina; n número o función de λ
] }
```

`MONTAJES.interfaz` pone el medio 1 arriba (y > 0) y el 2 abajo. `MONTAJES.semicilindro` deja la cara plana en el eje X y la curva abajo: un rayo dirigido al centro entra por la curva sin desviarse.

### Rayo y tramos

```js
trazar(escena, { origen: [x, y], dir: grados, lambda: nm | 'blanca' }, { maxRebotes: 8, umbral: 0.01, largo: 60, nDifusos: 15 })
// → [{ a, b, tipo: 'incidente' | 'reflejado' | 'refractado' | 'difuso', n, brillo, lambda, generacion, choque? }]
// choque: { punto, normal (hacia el lado de llegada), superficie, theta_i, theta_r, theta_t, total }
```

- Espejo: 95 % especular. Mate: 15 rayos difusos (sin ángulo de reflexión medible). Mixta: 45 % especular + 40 % difusa. Cromática: refleja la banda indicada; con luz blanca el reflejado lleva `lambda: { banda: [600, 780] }`.
- Fronteras transparentes: refractado con `1 − R` y reflejado con `R`. En reflexión total, `theta_t = null`, `total = true` y el reflejado lleva toda la luz.
- Los tramos con brillo menor que `umbral` no se generan. Llamar a `trazar` cuando cambie el montaje, no en cada fotograma.

## `ejercicios.js`

| Export | Qué hace |
|---|---|
| `TIPOS` | `anguloRefractado`, `velocidad`, `indiceDesconocido`, `velocidadDesconocido`, `anguloReflexion`, `deMedida` |
| `generar(tipo, rng?, medidas?)` | Ejercicio aleatorio. `deMedida` usa `{ m1, theta1, theta2 }` medidos por el alumno en el banco |
| `crear(tipo, datos)` | Ejercicio a partir de datos concretos (los de los apuntes se reproducen tal cual) |
| `comprobar(ej, respuestas)` | `{ ok, porIncognita: { id: true \| false \| null } }` (`null`: vacía o no numérica) |
| `parseNumero(texto)` | Lee «30,7», «200.000», «158.700 km/s», «1,89» |
| `mostrar(ej, id)`, `coma`, `kms` | Formato en castellano |

Ejercicio: `{ tipo, datos, enunciado, incognitas: [{ id, etiqueta, unidad, candidatos, tol, rel? }], solucion, pasos: [{ formula, sustitucion, resultado } | { nota }] }`.

- Redondeo como en los apuntes: el producto n · sen θ y los senos a 3 decimales, n a 2. Se acepta el valor exacto y el que arrastra esos redondeos (EJ. 2: v = 158.400 o 158.700 km/s).
- Tolerancias: ángulos ±0,2°, n ±0,01, velocidades ±0,3 %.
- Comprobado: EJ. 1 → 30,7° y 200.000 km/s; EJ. 2 → n₂ ≈ 1,89 y v ≈ 158.700 km/s; examen RA1 (aire → agua, 30°) → 22,1°.
- Ningún ejercicio produce reflexión total ni pide fórmulas fuera de los apuntes.
