// MTA LAB · 1.1 · Espectro · MAQUETA: datos físicos (sin DOM). Pasarán a fisica.js con pruebas si se aprueba.
// λ en nm (en el aire). Fuentes en docs/diseno-espectro-1.1.md.

// Líneas visibles de cada gas [λ, intensidad relativa de emisión, profundidad orientativa de absorción].
// Hidrógeno: HyperPhysics. Sodio: NIST/HyperPhysics (D2, D1). Mercurio: NIST (577/579 orientativas).
export const GASES = {
  hidrogeno: { nombre: 'Hidrógeno', lineas: [[656.281, 180, .80], [486.134, 80, .72], [434.047, 30, .62], [410.174, 15, .5]],
    absorbe: 'muy caliente', nota: 'El hidrógeno solo absorbe estos colores cuando está muy caliente, como en la atmósfera de una estrella. Frío no los absorbe.' },
  sodio: { nombre: 'Sodio', lineas: [[588.995, 2, .85], [589.592, 1, .7]], absorbe: 'frío', nota: 'El sodio ya absorbe su color amarillo estando frío.' },
  mercurio: { nombre: 'Mercurio', lineas: [[404.656, 400], [435.833, 1000], [546.074, 500], [576.96, 120], [579.066, 120]], absorbe: null }
};
export const FRAUNHOFER = [759.370, 686.719, 656.281, 589.592, 588.995, 527.039, 486.134, 430.790, 396.847, 393.366];

const hc_k = 1.438777e7; // hc/k en nm·K
export const planckFotones = (l, T) => Math.pow(l, -4) / (Math.exp(hc_k / (l * T)) - 1); // fotones por unidad de λ
const G = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
const lineasDe = (gas, s) => { const ls = GASES[gas].lineas, mx = Math.max(...ls.map(l => l[1])); return l => ls.reduce((a, [m, w]) => a + w / mx * G(l, m, s), 0) };

// Luz blanca para la absorción: lámpara continua de unos 6000 K (tipo xenón). Tiene que estar más caliente que el gas.
export const LUZ_BLANCA = l => planckFotones(l, 6000);

// Resolución del espectrómetro: σ ≈ 1,2 nm (anchura a media altura ≈ 2,8 nm), la de un espectroscopio de prisma de aula.
export const SIGMA = 1.2;

// Experimentos con gases (pestañas Continuo, Emisión y Absorción). sv: anchura de línea dibujada (exagerada en la escena 3D).
export function experimento(exp, gas, sv = SIGMA, realce = 1) { // realce > 1: franjas más oscuras (solo para dibujar)
  if (exp === 'continuo') return l => planckFotones(l, 2856);
  if (exp === 'emision') { const f = lineasDe(gas, sv); return l => f(l) + 2e-4 }
  if (exp === 'absorcion') { const ls = GASES[gas].lineas; return l => LUZ_BLANCA(l) * ls.reduce((p, [m, , d]) => p * (1 - Math.min(.97, d * realce) * G(l, m, sv)), 1) }
  return () => 0;
}

// Fuentes reales: distribuciones representativas (no de una lámpara concreta). simple = modelo simplificado.
export const FUENTES = {
  tungsteno: { nombre: 'Tungsteno', tipo: 'Continuo térmico', nota: 'Filamento a unos 2856 K (iluminante A de la CIE).', f: l => planckFotones(l, 2856) },
  halogena: { nombre: 'Halógena', tipo: 'Continuo térmico', nota: 'Filamento más caliente, unos 3200 K.', f: l => planckFotones(l, 3200) },
  lps: { nombre: 'Sodio baja presión (LPS)', tipo: 'Líneas', nota: 'Casi solo el amarillo del sodio.', f: l => lineasDe('sodio', SIGMA)(l) + 1e-3 },
  hps: { nombre: 'Sodio alta presión (HPS)', tipo: 'Banda ancha con hueco', simple: true, nota: 'Las líneas del sodio se ensanchan mucho y el propio gas absorbe el centro.',
    f: l => (G(l, 583, 14) + G(l, 597, 18) * .95 + .12 * G(l, 500, 30) + .18 * G(l, 650, 35)) * (1 - .85 * G(l, 589.3, 3.2)) + .02 },
  mercurio: { nombre: 'Vapor de mercurio', tipo: 'Líneas', simple: true, nota: 'Líneas del mercurio con poco rojo.', f: l => lineasDe('mercurio', SIGMA * 1.4)(l) + .02 + .03 * G(l, 600, 60) },
  hmi: { nombre: 'HMI', tipo: 'Casi continuo con picos', simple: true, nota: 'Luz de día (5600 K) con muchos picos de los halogenuros metálicos.',
    f: l => { const base = planckFotones(l, 5600) / planckFotones(560, 5600); let p = 0; for (const m of [405, 436, 451, 471, 498, 535, 546, 578, 598, 627, 659]) p += .35 * G(l, m, 1.8); return base * (.75 + p) } },
  fluorescente: { nombre: 'Fluorescente', tipo: 'Picos sobre bandas', simple: true, nota: 'Bandas de los fósforos y líneas del mercurio.',
    f: l => .25 * G(l, 450, 22) + .9 * G(l, 545, 4) + .35 * G(l, 488, 4) + 1 * G(l, 611, 3) + .3 * G(l, 587, 6) + .25 * G(l, 625, 5) + .04 + .5 * lineasDe('mercurio', SIGMA)(l) * .5 },
  ledBlanco: { nombre: 'LED blanco', tipo: 'Pico azul + banda ancha', simple: true, nota: 'LED azul (≈ 450 nm) y fósforo amarillo (máximo ≈ 550 nm).', f: l => G(l, 450, 10) + .55 * G(l, 555, 55) },
  ledRGB: { nombre: 'LED RGB', tipo: 'Tres bandas estrechas', simple: true, nota: 'Rojo, verde y azul separados; anchuras típicas de 10 a 30 nm.', f: l => .9 * G(l, 465, 10) + .8 * G(l, 525, 14) + G(l, 625, 8) },
  xenon: { nombre: 'Xenón', tipo: 'Continuo', nota: 'Casi continuo y parecido a la luz de día (unos 6000 K).', f: l => planckFotones(l, 6000) },
  sol: { nombre: 'Luz solar', tipo: 'Continuo térmico', nota: 'Superficie del Sol a unos 5772 K. Las líneas oscuras se pueden superponer.', f: l => planckFotones(l, 5772) },
};
export const solConLineas = l => planckFotones(l, 5772) * FRAUNHOFER.reduce((p, m) => p * (1 - .6 * G(l, m, SIGMA)), 1);

// Prisma BK7 (Sellmeier de catálogo Schott, n_d = 1,51673), 60°, en desviación mínima para 589,3 nm.
const SB = [1.03961212, 0.231792344, 1.01046945], SC = [0.00600069867, 0.0200179144, 103.560653];
export function nBK7(l) { const u2 = (l / 1000) ** 2; return Math.sqrt(1 + SB.reduce((s, b, i) => s + b * u2 / (u2 - SC[i]), 0)) }
const A = Math.PI / 3, I_ENTRADA = Math.asin(nBK7(589.3) * Math.sin(A / 2));
export function desviacion(l) { const n = nBK7(l), r1 = Math.asin(Math.sin(I_ENTRADA) / n); return I_ENTRADA + Math.asin(n * Math.sin(A - r1)) - A }
export const AMPLIACION_ABANICO = 16;

export function muestreador(f) {
  const N = 4000, cdf = new Float64Array(N + 1); for (let i = 0; i < N; i++) cdf[i + 1] = cdf[i] + f(380 + (i + 0.5) * 0.1);
  const tot = cdf[N];
  return u => { const x = u * tot; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (cdf[m] <= x) a = m; else b = m } return 380 + (a + (x - cdf[a]) / Math.max(1e-30, cdf[a + 1] - cdf[a])) * 0.1 };
}
