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

// Funciones de igualación del observador CIE 1931 (2°), ajuste analítico de Wyman, Sloan y Shirley (2013),
// Journal of Computer Graphics Techniques 2(2), ecuación 4 y tabla 1. λ en nm.
const lobulo = (l, a, b, g, d) => { const t = (l - b) * (l < b ? g : d); return a * Math.exp(-0.5 * t * t) };
export function cmf(lnm) {
  return [
    lobulo(lnm, 0.362, 442.0, 0.0624, 0.0374) + lobulo(lnm, 1.056, 599.8, 0.0264, 0.0323) + lobulo(lnm, -0.065, 501.1, 0.0490, 0.0382),
    lobulo(lnm, 0.821, 568.8, 0.0213, 0.0247) + lobulo(lnm, 0.286, 530.9, 0.0613, 0.0322),
    lobulo(lnm, 1.217, 437.0, 0.0845, 0.0278) + lobulo(lnm, 0.681, 459.0, 0.0385, 0.0725),
  ];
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
