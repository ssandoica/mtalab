// MTA LAB · 1.1 · Funciones comunes de luz (sin DOM). Unidades SI salvo que el nombre diga otra cosa.
// Lo usan todos los laboratorios del 1.1 y servirá para el 1.2. Pruebas: node ud1-1/comun/pruebas/luz.test.mjs

// Constantes exactas del SI (definiciones de 2019).
export const C = 299792458;            // m/s, velocidad de la luz en el vacío
export const H = 6.62607015e-34;       // J·s, constante de Planck
export const EV = 1.602176634e-19;     // J por electronvoltio
// Valor de c que usan los apuntes y los ejercicios del módulo (300.000 km/s). Es el que usan por defecto todas las
// funciones de este archivo, para que simulador, ejercicios y resoluciones den lo mismo que en clase.
export const C_APUNTES = 3e8;

// Espectro visible usado en los apuntes del módulo. Los límites son aproximados: dependen del observador y de la luz.
export const VISIBLE = Object.freeze({ min: 380e-9, max: 780e-9 });

// Regiones del espectro (límites aproximados: varían según la fuente que se consulte).
export const REGIONES = Object.freeze([
  { id: 'gamma', nombre: 'Rayos gamma', min: 0, max: 10e-12 },
  { id: 'x', nombre: 'Rayos X', min: 10e-12, max: 10e-9 },
  { id: 'uv', nombre: 'Ultravioleta', min: 10e-9, max: 380e-9 },
  { id: 'visible', nombre: 'Luz visible', min: 380e-9, max: 780e-9 },
  { id: 'ir', nombre: 'Infrarrojo', min: 780e-9, max: 1e-3 },
  { id: 'micro', nombre: 'Microondas', min: 1e-3, max: 1 },
  { id: 'radio', nombre: 'Ondas de radio', min: 1, max: Infinity },
]);

// Nombres de color por intervalos de longitud de onda (aproximados; las fronteras entre colores no son nítidas).
export const COLORES = Object.freeze([
  { nombre: 'violeta', min: 380e-9, max: 450e-9 },
  { nombre: 'azul', min: 450e-9, max: 495e-9 },
  { nombre: 'verde', min: 495e-9, max: 570e-9 },
  { nombre: 'amarillo', min: 570e-9, max: 590e-9 },
  { nombre: 'naranja', min: 590e-9, max: 620e-9 },
  { nombre: 'rojo', min: 620e-9, max: 780e-9 },
]);

// Índices de refracción aproximados en el rango óptico (visible). No se aplican fuera de él: en radio, IR lejano o
// rayos X el índice de estos medios es otro y depende mucho de la frecuencia.
export const MEDIOS = Object.freeze({
  vacio: { nombre: 'Vacío', n: 1, rango: [0, Infinity] },
  aire: { nombre: 'Aire', n: 1.0003, rango: [VISIBLE.min, VISIBLE.max] },
  agua: { nombre: 'Agua', n: 1.33, rango: [VISIBLE.min, VISIBLE.max] },
  vidrio: { nombre: 'Vidrio', n: 1.5, rango: [VISIBLE.min, VISIBLE.max] },
});

const num = (x, nombre) => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new RangeError(`${nombre} no es un número válido`); return x };
const pos = (x, nombre) => { num(x, nombre); if (x <= 0) throw new RangeError(`${nombre} debe ser mayor que cero`); return x };

// f = c / λ0. lambda0 en m (en el vacío) → Hz. c opcional en m/s (por defecto C_APUNTES).
export const frecuencia = (lambda0, c = C_APUNTES) => c / pos(lambda0, 'λ');
// λ0 = c / f. f en Hz → m.
export const longitudDeOnda = (f, c = C_APUNTES) => c / pos(f, 'f');
// T = 1 / f. f en Hz → s.
export const periodo = f => 1 / pos(f, 'f');
// v = c / n. n adimensional (≥ 1 en estos medios) → m/s.
export const velocidad = (n, c = C_APUNTES) => c / pos(n, 'n');
// λ en un medio: λ = λ0 / n (la frecuencia no cambia). m → m.
export const lambdaEnMedio = (lambda0, n) => pos(lambda0, 'λ') / pos(n, 'n');
// n = c / v. v en m/s → adimensional.
export const indice = (v, c = C_APUNTES) => c / pos(v, 'v');
// Intensidad relativa a una amplitud de referencia, en el mismo medio: I ∝ E0², así que I/I_ref = (E0/E0_ref)².
export const intensidadRelativa = (amplitud, referencia = 1) => (num(amplitud, 'amplitud') / pos(referencia, 'referencia')) ** 2;

export const region = lambda0 => { pos(lambda0, 'λ'); return REGIONES.find(r => lambda0 >= r.min && (lambda0 < r.max || r.id === 'visible' && lambda0 === r.max)) };
export const esVisible = lambda0 => lambda0 >= VISIBLE.min && lambda0 <= VISIBLE.max;
export const nombreColor = lambda0 => esVisible(lambda0) ? (COLORES.find(c => lambda0 >= c.min && lambda0 < c.max) || COLORES[COLORES.length - 1]).nombre : null;
// ¿Se puede usar el índice tabulado de este medio para esa longitud de onda?
export const medioValido = (id, lambda0) => { const m = MEDIOS[id]; return !!m && lambda0 >= m.rango[0] && lambda0 <= m.rango[1] };

// Funciones de igualación de color CIE 1931, observador de 2°, cada 5 nm de 380 a 780 nm (CIE 018:2019; valores
// tomados de colour-science). Entre puntos se interpola linealmente. Fuera de ese intervalo devuelve 0.
const CMF_5NM = [
  0.001368,3.9e-05,0.00645, 0.002236,6.4e-05,0.01055, 0.004243,0.00012,0.02005, 0.00765,0.000217,0.03621,
  0.01431,0.000396,0.06785, 0.02319,0.00064,0.1102, 0.04351,0.00121,0.2074, 0.07763,0.00218,0.3713,
  0.13438,0.004,0.6456, 0.21477,0.0073,1.03905, 0.2839,0.0116,1.3856, 0.3285,0.01684,1.62296,
  0.34828,0.023,1.74706, 0.34806,0.0298,1.7826, 0.3362,0.038,1.77211, 0.3187,0.048,1.7441,
  0.2908,0.06,1.6692, 0.2511,0.0739,1.5281, 0.19536,0.09098,1.28764, 0.1421,0.1126,1.0419,
  0.09564,0.13902,0.81295, 0.05795,0.1693,0.6162, 0.03201,0.20802,0.46518, 0.0147,0.2586,0.3533,
  0.0049,0.323,0.272, 0.0024,0.4073,0.2123, 0.0093,0.503,0.1582, 0.0291,0.6082,0.1117,
  0.06327,0.71,0.07825, 0.1096,0.7932,0.05725, 0.1655,0.862,0.04216, 0.22575,0.91485,0.02984,
  0.2904,0.954,0.0203, 0.3597,0.9803,0.0134, 0.43345,0.99495,0.00875, 0.51205,1,0.00575,
  0.5945,0.995,0.0039, 0.6784,0.9786,0.00275, 0.7621,0.952,0.0021, 0.8425,0.9154,0.0018,
  0.9163,0.87,0.00165, 0.9786,0.8163,0.0014, 1.0263,0.757,0.0011, 1.0567,0.6949,0.001,
  1.0622,0.631,0.0008, 1.0456,0.5668,0.0006, 1.0026,0.503,0.00034, 0.9384,0.4412,0.00024,
  0.85445,0.381,0.00019, 0.7514,0.321,0.0001, 0.6424,0.265,5e-05, 0.5419,0.217,3e-05,
  0.4479,0.175,2e-05, 0.3608,0.1382,1e-05, 0.2835,0.107,-1.90582e-21, 0.2187,0.0816,0,
  0.1649,0.061,0, 0.1212,0.04458,0, 0.0874,0.032,0, 0.0636,0.0232,0,
  0.04677,0.017,0, 0.0329,0.01192,0, 0.0227,0.00821,0, 0.01584,0.005723,0,
  0.0113592,0.004102,0, 0.00811092,0.002929,0, 0.00579035,0.002091,0, 0.00410946,0.001484,0,
  0.00289933,0.001047,0, 0.00204919,0.00074,0, 0.00143997,0.00052,0, 0.000999949,0.0003611,0,
  0.000690079,0.0002492,0, 0.000476021,0.0001719,0, 0.000332301,0.00012,0, 0.000234826,8.48e-05,0,
  0.00016615,6e-05,0, 0.000117413,4.24e-05,0, 8.30753e-05,3e-05,0, 5.87065e-05,2.12e-05,0,
  4.15099e-05,1.499e-05,0,
];
export function cmf(lnm) {
  if (!(lnm >= 380 && lnm <= 780)) return [0, 0, 0];
  const p = (lnm - 380) / 5, i = Math.min(79, Math.floor(p)), t = p - i, a = i * 3, b = a + 3;
  return [0, 1, 2].map(k => CMF_5NM[a + k] * (1 - t) + CMF_5NM[b + k] * t);
}
// XYZ → sRGB lineal (primarios sRGB, blanco D65, IEC 61966-2-1).
export const xyzALineal = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
export const gammaSRGB = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

// Color aproximado en pantalla de una luz monocromática. Ningún color espectral cabe en sRGB: se desatura añadiendo
// blanco hasta que no queden componentes negativas y se normaliza. El brillo baja hacia los extremos del visible
// siguiendo ȳ (sensibilidad del ojo) de forma suavizada, solo para que la imagen sea creíble.
// Devuelve { rgb: [r,g,b] 0…1 con gamma sRGB, hex, visible, luminancia ȳ }.
export function colorLambda(lambda0) {
  pos(lambda0, 'λ'); const lnm = lambda0 * 1e9, xyz = cmf(lnm), y = xyz[1];
  if (!esVisible(lambda0)) return { rgb: [0, 0, 0], hex: '#000000', visible: false, luminancia: 0 };
  let c = xyzALineal(xyz); const m = Math.min(...c); if (m < 0) c = c.map(v => v - m);
  const mx = Math.max(...c) || 1, brillo = Math.pow(Math.min(1, Math.max(0, y)), 0.25);
  const rgb = c.map(v => Math.min(1, Math.max(0, gammaSRGB(v / mx * brillo))));
  return { rgb, hex: '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''), visible: true, luminancia: y };
}

// Formato en castellano: coma decimal, prefijos del SI y notación científica con superíndices.
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const PREFIJOS = [[1e24, 'Y'], [1e21, 'Z'], [1e18, 'E'], [1e15, 'P'], [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f'], [1e-18, 'a']];
export const coma = (x, dec) => (dec == null ? String(x) : x.toFixed(dec)).replace('.', ',').replace('-', '−');
// Con cifras significativas, sin ceros de relleno a la derecha.
export function cifras(x, sig = 3) {
  if (x === 0) return '0'; const r = +x.toPrecision(sig), e = Math.floor(Math.log10(Math.abs(r))), dec = Math.max(0, sig - 1 - e);
  return coma(r.toFixed(dec)).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
}
export function cientifica(x, sig = 3) {
  num(x, 'valor'); if (x === 0) return '0';
  let e = Math.floor(Math.log10(Math.abs(x))), m = +(x / 10 ** e).toPrecision(sig);
  if (Math.abs(m) >= 10) { m /= 10; e += 1 }
  const ms = cifras(m, sig);
  return e === 0 ? ms : `${ms}·10${String(e).split('').map(c => SUP[c]).join('')}`;
}
// 5.64e14, 'Hz' → '564 THz'. Para metros se evita «mm» de mil metros: solo prefijos ≤ k.
export function conPrefijo(x, unidad, sig = 3) {
  num(x, 'valor'); if (x === 0) return `0 ${unidad}`;
  const lista = unidad === 'm' ? PREFIJOS.filter(([v]) => v <= 1e3) : unidad === 's' ? PREFIJOS.filter(([v]) => v <= 1) : PREFIJOS;
  const a = Math.abs(x), [v, p] = lista.find(([v]) => a >= v * 0.9995) || lista[lista.length - 1];
  return `${cifras(x / v, sig)} ${p}${unidad}`;
}
