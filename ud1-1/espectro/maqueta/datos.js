// MTA LAB · 1.1 · Espectro · MAQUETA: datos físicos (sin DOM). Pasarán a fisica.js con pruebas si se aprueba.
// λ en nm (en el aire). Fuentes en docs/diseno-espectro-1.1.md.
export const LINEAS = {
  sodio: { nombre: 'Sodio', lineas: [[588.995, 2], [589.592, 1]] },                       // D2, D1 · 2:1 (HyperPhysics/NIST)
  hidrogeno: { nombre: 'Hidrógeno', lineas: [[656.281, 180], [486.134, 80], [434.047, 30], [410.174, 15]] }, // HyperPhysics
  mercurio: { nombre: 'Mercurio', lineas: [[404.656, 400], [435.833, 1000], [546.074, 500], [576.96, 120], [579.066, 120]] } // NIST; 577/579 orientativas
};
export const FRAUNHOFER = [['A', 759.370, 'O₂ (atmósfera terrestre)'], ['B', 686.719, 'O₂ (atmósfera terrestre)'], ['C', 656.281, 'H'], ['D₁', 589.592, 'Na'], ['D₂', 588.995, 'Na'], ['E₂', 527.039, 'Fe'], ['F', 486.134, 'H'], ['G', 430.790, 'Fe'], ['H', 396.847, 'Ca⁺'], ['K', 393.366, 'Ca⁺']];

// Fotones por unidad de λ de un cuerpo negro (ley de Planck dividida por la energía del fotón hc/λ).
const hc_k = 1.438777e7; // hc/k en nm·K
export const planckFotones = (l, T) => Math.pow(l, -4) / (Math.exp(hc_k / (l * T)) - 1);

// Índice del vidrio BK7 (Sellmeier, coeficientes de catálogo Schott; da n_d = 1,51673) y desviación de un prisma
// de 60° colocado en desviación mínima para 589,3 nm.
const SB = [1.03961212, 0.231792344, 1.01046945], SC = [0.00600069867, 0.0200179144, 103.560653];
export function nBK7(l) { const u2 = (l / 1000) ** 2; return Math.sqrt(1 + SB.reduce((s, b, i) => s + b * u2 / (u2 - SC[i]), 0)) }
const A = Math.PI / 3, I_ENTRADA = Math.asin(nBK7(589.3) * Math.sin(A / 2));
export function desviacion(l) { const n = nBK7(l), r1 = Math.asin(Math.sin(I_ENTRADA) / n); return I_ENTRADA + Math.asin(n * Math.sin(A - r1)) - A } // rad
export const AMPLIACION_ABANICO = 10; // el abanico real (2,0° de 380 a 780 nm) se dibuja 10 veces más abierto

// Distribuciones de fotones que llegan al detector (380–780 nm, cada 0,1 nm). Anchura de línea instrumental σ.
const SIGMA = 0.35, G = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
export function distribucion(exp, gas = 'sodio', T = 2800) {
  const lineas = LINEAS[gas].lineas, max = Math.max(...lineas.map(l => l[1]));
  return l => {
    if (exp === 'continuo') return planckFotones(l, T);
    if (exp === 'emision') return lineas.reduce((s, [m, w]) => s + w / max * G(l, m, SIGMA), 0) + 1e-4;
    if (exp === 'absorcion') return planckFotones(l, T) * (1 - 0.88 * Math.min(1, LINEAS.sodio.lineas.reduce((s, [m, w]) => s + w / 2 * G(l, m, SIGMA * 1.2), 0)));
    if (exp === 'fluorescente') { // representación simplificada: bandas de fósforos + líneas del mercurio
      const b = 0.25 * G(l, 450, 22) + 0.9 * G(l, 545, 4) + 0.35 * G(l, 488, 4) + 1.0 * G(l, 611, 3) + 0.3 * G(l, 587, 6) + 0.25 * G(l, 625, 5) + 0.04;
      return b + LINEAS.mercurio.lineas.reduce((s, [m, w]) => s + 0.5 * w / 1000 * G(l, m, SIGMA), 0);
    }
    if (exp === 'sol') return planckFotones(l, 5772) * FRAUNHOFER.reduce((p, [, m]) => p * (1 - 0.7 * G(l, m, 0.5)), 1);
    return 0;
  };
}
// Muestreador por la inversa de la función de distribución acumulada.
export function muestreador(f) {
  const N = 4000, cdf = new Float64Array(N + 1); for (let i = 0; i < N; i++) cdf[i + 1] = cdf[i] + f(380 + (i + 0.5) * 0.1);
  const tot = cdf[N];
  return u => { const x = u * tot; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (cdf[m] <= x) a = m; else b = m } return 380 + (a + (x - cdf[a]) / Math.max(1e-30, cdf[a + 1] - cdf[a])) * 0.1 };
}
