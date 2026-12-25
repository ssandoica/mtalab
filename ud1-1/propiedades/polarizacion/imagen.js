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
