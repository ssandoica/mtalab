// MTA LAB · 1.1 · Polarización · composición de la imagen de la cámara (sin DOM). Pruebas: ../pruebas/polarizacion-imagen.test.mjs.
//
// La imagen del visor es la suma, en luz lineal, de dos capas:
//   cielo: lo que se refleja en la superficie (cielo, edificios, ventanas…)
//   fondo: lo que hay bajo el agua o tras el cristal
// píxel_lineal = kCielo · cielo_lineal + kFondo · fondo_lineal
//
// - Las capas llegan en sRGB de 8 bits (RGBA, como ImageData.data), con el mismo ancho y alto.
// - Luminancia: el fondo es RELACION_FONDO (1/10) del cielo. Es una elección fija de la escena, no un dato.
// - Ganancia fija G = 1 / RELACION_FONDO: con ella el fondo visto de frente y sin filtro sale casi con su
//   brillo original. G no cambia con el ángulo ni con el giro; así lo que cambia en la imagen sale solo del
//   cálculo de reflejos.
// - Compensación de exposición (opcional, activada por defecto): multiplica por fisica.exposicion
//   (×2 con el filtro), como haría la exposición automática de la cámara.
// - Lo que pasa de 1 en luz lineal se recorta (la cámara se satura).
import { camaraPorLinea } from '../polarizacion.js';

export const RELACION_FONDO = 0.1;
export const GANANCIA = 1 / RELACION_FONDO;

// Pesos para cualquier implementación (CPU, canvas, WebGL). Una versión acelerada debe usar estos pesos y
// pasar las capas a lineal antes de sumarlas.
export function pesos(fisicaCamara, { compensar = true } = {}) {
  const e = compensar ? fisicaCamara.exposicion : 1;
  return { kCielo: fisicaCamara.reflejo * GANANCIA * e, kFondo: fisicaCamara.fondo * RELACION_FONDO * GANANCIA * e };
}

// Conversión sRGB ↔ lineal (IEC 61966-2-1).
export const aLineal = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const aSRGB = l => (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) LUT[i] = aLineal(i / 255);
const SALIDA = 4096, INV = new Uint8ClampedArray(SALIDA + 1); for (let i = 0; i <= SALIDA; i++) INV[i] = Math.round(aSRGB(i / SALIDA) * 255);

// cielo, fondo: Uint8ClampedArray RGBA sRGB de igual longitud. destino (opcional): donde escribir.
// Devuelve un Uint8ClampedArray RGBA sRGB listo para new ImageData(datos, ancho, alto).
export function componerImagen(cielo, fondo, fisicaCamara, { compensar = true, destino = null } = {}) {
  if (!cielo || !fondo || cielo.length !== fondo.length || cielo.length % 4) throw new RangeError('Las capas deben ser RGBA del mismo tamaño');
  const { kCielo, kFondo } = pesos(fisicaCamara, { compensar });
  const out = destino || new Uint8ClampedArray(cielo.length);
  for (let i = 0; i < cielo.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const l = kCielo * LUT[cielo[i + c]] + kFondo * LUT[fondo[i + c]];
      out[i + c] = INV[l >= 1 ? SALIDA : Math.round(l * SALIDA)];
    }
    out[i + 3] = 255;
  }
  return out;
}

// ---------- foto con el ángulo real de cada fila (agua) o columna (cristal) ----------
// Igual que componerImagen, pero cada línea de la imagen tiene su propio ángulo de mirada (ver
// camaraPorLinea en ../polarizacion.js). Así el filtro quita el reflejo más en unas zonas que en otras,
// como en una foto real. camara: { medio, theta, filtro (null o giro), fov? } — theta es el del centro.
export function pesosPorLinea(ancho, alto, camara, { compensar = true } = {}) {
  const eje = camara.medio === 'vidrio' ? 'columnas' : 'filas';
  const c = camaraPorLinea({ ...camara, lineas: eje === 'filas' ? alto : ancho });
  const e = compensar ? c.exposicion : 1, kCielo = new Float32Array(c.reflejo.length), kFondo = new Float32Array(c.reflejo.length);
  for (let i = 0; i < kCielo.length; i++) { kCielo[i] = c.reflejo[i] * GANANCIA * e; kFondo[i] = c.fondo[i] * RELACION_FONDO * GANANCIA * e }
  return { eje, kCielo, kFondo, theta: c.theta };
}
export function componerFoto(cielo, fondo, ancho, alto, camara, { compensar = true, destino = null } = {}) {
  if (!cielo || !fondo || cielo.length !== fondo.length || cielo.length !== ancho * alto * 4) throw new RangeError('Las capas deben ser RGBA de ancho × alto');
  const p = pesosPorLinea(ancho, alto, camara, { compensar }), out = destino || new Uint8ClampedArray(cielo.length), filas = p.eje === 'filas';
  for (let y = 0, i = 0; y < alto; y++) for (let x = 0; x < ancho; x++, i += 4) {
    const k = filas ? y : x, kc = p.kCielo[k], kf = p.kFondo[k];
    for (let c = 0; c < 3; c++) { const l = kc * LUT[cielo[i + c]] + kf * LUT[fondo[i + c]]; out[i + c] = INV[l >= 1 ? SALIDA : Math.round(l * SALIDA)] }
    out[i + 3] = 255;
  }
  return out;
}

// ---------- foto real a partir de dos tomas con polarizador ----------
// maxima: toma con el filtro girado para el MÁXIMO reflejo (0° en el convenio del laboratorio);
// minima: girado 90° (mínimo reflejo). Mismo encuadre y misma exposición. RGBA sRGB de 8 bits.
// Tras un polarizador ideal, cada píxel sigue la ley de Malus. Con dos tomas a 0° y 90°:
//   I(φ) = I₀ · cos²φ + I₉₀ · sen²φ        (en luz lineal)
// Es exacto si el plano de polarización de cada píxel coincide con los ejes del filtro (así ocurre con
// los reflejos); no exige que la toma de 90° sea más oscura en todos los píxeles (el cielo, por ejemplo,
// puede tener otra polarización). No hace falta conocer el ángulo de incidencia ni el material.
// filtro: giro del filtro en el convenio del laboratorio (0° = máximo reflejo) o null (sin filtro).
// Sin filtro llega I_max + I_min; con compensar (por defecto) se muestra la mitad, como la exposición
// automática, para que la foto sin filtro y con filtro tengan un brillo medio parecido.
export function componerTomas(maxima, minima, filtro, { compensar = true, destino = null } = {}) {
  if (!maxima || !minima || maxima.length !== minima.length || maxima.length % 4) throw new RangeError('Las tomas deben ser RGBA del mismo tamaño');
  let a, b; // I = a·I_max + b·I_min
  if (filtro === null) { a = b = compensar ? 0.5 : 1 }
  else { if (!Number.isFinite(filtro)) throw new RangeError('giro del filtro'); const c2 = Math.cos(filtro * Math.PI / 180) ** 2; a = c2; b = 1 - c2 }
  const out = destino || new Uint8ClampedArray(maxima.length);
  for (let i = 0; i < maxima.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const M = LUT[maxima[i + c]], m = LUT[minima[i + c]];
      const l = a * M + b * m; out[i + c] = INV[l >= 1 ? SALIDA : Math.round(l * SALIDA)];
    }
    out[i + 3] = 255;
  }
  return out;
}
// Diferencia relativa entre las dos tomas en cada píxel (0 a 1): cuánto cambia al girar el filtro.
export function polarizacionTomas(maxima, minima) {
  const out = new Float32Array(maxima.length / 4);
  for (let i = 0, k = 0; i < maxima.length; i += 4, k++) {
    let s = 0, d = 0; for (let c = 0; c < 3; c++) { const M = LUT[maxima[i + c]], m = LUT[minima[i + c]]; s += M + m; d += M - m }
    out[k] = s > 0 ? Math.abs(d) / s : 0;
  }
  return out;
}
