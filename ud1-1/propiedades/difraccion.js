// MTA LAB · 1.1 · Propiedades de la luz · difracción (sin DOM). Pruebas: pruebas/difraccion.test.mjs.
// Contrato con la interfaz: docs/api-propiedades-difraccion.md.
//
// Apuntes de Sergio (diapositivas 56–57): la luz se curva al pasar por una abertura estrecha; cada punto
// del frente de onda actúa como un nuevo emisor (Huygens); en una abertura circular aparece el disco de
// Airy; en fotografía, la difracción limita la nitidez con diafragmas muy cerrados (por ejemplo f/16).
// Todo es conceptual: no hay fórmulas evaluables. Por dentro se usan el patrón de una rendija (sinc²) y
// el de una abertura circular (Airy), y ninguno se enseña en pantalla.
//
// Unidades: longitudes de onda en nm, anchuras de rendija y radios en µm, distancias a la pantalla en m,
// posiciones en la pantalla en mm.

const num = (x, q) => { if (!Number.isFinite(x)) throw new RangeError(q + ' no es un número finito') };
const pos = (x, q) => { num(x, q); if (x <= 0) throw new RangeError(q + ' debe ser positivo') };

// ---------- una rendija ----------
// Intensidad relativa (1 en el centro) a una distancia x (mm) del centro de la pantalla, para una rendija
// de anchura a (µm), luz de longitud de onda lambda (nm) y pantalla a L (m). Aproximación de Fraunhofer.
export function rendija({ a = 50, lambda = 550, L = 1 } = {}) {
  pos(a, 'anchura'); pos(lambda, 'λ'); pos(L, 'L');
  const k = Math.PI * (a * 1e-6) / (lambda * 1e-9);            // β = k · sen θ
  const intensidad = x => { num(x, 'x'); const s = (x * 1e-3) / Math.hypot(x * 1e-3, L), b = k * s; return b === 0 ? 1 : (Math.sin(b) / b) ** 2 };
  const s1 = (lambda * 1e-9) / (a * 1e-6);                       // sen θ del primer mínimo
  const primerMinimo = s1 < 1 ? L * Math.tan(Math.asin(s1)) * 1e3 : Infinity;   // mm
  return { intensidad, primerMinimo, anchoCentral: 2 * primerMinimo, apertura: s1 < 1 ? Math.asin(s1) * 180 / Math.PI : 90 };
}

// Fuentes secundarias de Huygens repartidas por la rendija (posiciones en µm respecto al centro).
export function fuentesHuygens(a, n = 9) {
  pos(a, 'anchura'); if (!(n >= 1) || n % 1) throw new RangeError('n: entero ≥ 1');
  return Array.from({ length: n }, (_, i) => n === 1 ? 0 : -a / 2 + a * i / (n - 1));
}

// ---------- abertura circular: disco de Airy ----------
// Bessel J1 (aproximación polinómica de Abramowitz y Stegun 9.4.4 y 9.4.6; error < 1e-7).
export function besselJ1(x) {
  const ax = Math.abs(x);
  if (ax < 3) {
    const y = (x / 3) ** 2;
    return x * (0.5 + y * (-0.56249985 + y * (0.21093573 + y * (-0.03954289 + y * (0.00443319 + y * (-0.00031761 + y * 0.00001109))))));
  }
  const y = 3 / ax;
  const f = 0.79788456 + y * (0.00000156 + y * (0.01659667 + y * (0.00017105 + y * (-0.00249511 + y * (0.00113653 - y * 0.00020033)))));
  const t = ax - 2.35619449 + y * (0.12499612 + y * (0.0000565 + y * (-0.00637879 + y * (0.00074348 + y * (0.00079824 - y * 0.00029166)))));
  const r = f * Math.cos(t) / Math.sqrt(ax);
  return x < 0 ? -r : r;
}
// Intensidad relativa del disco de Airy a una distancia r (µm) del centro, en el plano de la imagen de un
// objetivo ideal con número f = N y luz λ (nm).
export function airy(r, { N = 8, lambda = 550 } = {}) {
  num(r, 'r'); pos(N, 'N'); pos(lambda, 'λ');
  const v = Math.PI * Math.abs(r) / ((lambda * 1e-3) * N);     // λ en µm
  return v < 1e-9 ? 1 : (2 * besselJ1(v) / v) ** 2;
}
// Diámetro del disco central (hasta el primer anillo oscuro), en µm: 2,44 · λ · N.
export const diametroAiry = (N, lambda = 550) => { pos(N, 'N'); pos(lambda, 'λ'); return 2 * 3.8317059702 / Math.PI * (lambda * 1e-3) * N };

// Diafragmas habituales (escala de tercios no; pasos completos).
export const DIAFRAGMAS = Object.freeze([1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32]);

// Núcleo de convolución (luz lineal, suma 1) para desenfocar por difracción una imagen con píxeles de
// tamañoPixel µm. Radio en píxeles hasta el tercer anillo oscuro (≈ 10,17 / π · λN).
export function nucleoAiry(N, lambda = 550, tamPixel = 4, { muestras = 4 } = {}) {
  pos(N, 'N'); pos(lambda, 'λ'); pos(tamPixel, 'tamaño de píxel');
  const radio = Math.max(1, Math.ceil(10.1735 / Math.PI * (lambda * 1e-3) * N / tamPixel));
  const lado = 2 * radio + 1, k = new Float32Array(lado * lado); let suma = 0;
  for (let j = -radio; j <= radio; j++) for (let i = -radio; i <= radio; i++) {
    let v = 0; // integración por supermuestreo dentro del píxel
    for (let sy = 0; sy < muestras; sy++) for (let sx = 0; sx < muestras; sx++) {
      const x = (i - .5 + (sx + .5) / muestras) * tamPixel, y = (j - .5 + (sy + .5) / muestras) * tamPixel;
      v += airy(Math.hypot(x, y), { N, lambda });
    }
    k[(j + radio) * lado + i + radio] = v; suma += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= suma;
  return { radio, lado, datos: k };
}

// Desenfoca por difracción una imagen RGBA sRGB (Uint8ClampedArray) en luz lineal, con λ distinta por
// canal (rojo 610, verde 550, azul 465 nm). Objetivo ideal: solo difracción, sin aberraciones ni
// profundidad de campo. Devuelve otra imagen RGBA sRGB.
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }
const aS = l => Math.round(255 * (l <= .0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - .055));
export const LAMBDA_CANAL = Object.freeze([610, 550, 465]);
export function desenfocarDifraccion(rgba, ancho, alto, N, { tamPixel = 4, destino = null } = {}) {
  if (!rgba || rgba.length !== ancho * alto * 4) throw new RangeError('imagen RGBA de ancho × alto');
  const out = destino || new Uint8ClampedArray(rgba.length);
  for (let c = 0; c < 3; c++) {
    const { radio, lado, datos } = nucleoAiry(N, LAMBDA_CANAL[c], tamPixel);
    const lin = new Float32Array(ancho * alto); for (let i = 0; i < lin.length; i++) lin[i] = LIN[rgba[i * 4 + c]];
    for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
      let s = 0;
      for (let j = -radio; j <= radio; j++) { const yy = Math.min(alto - 1, Math.max(0, y + j)), fila = yy * ancho, kf = (j + radio) * lado + radio;
        for (let i = -radio; i <= radio; i++) { const xx = Math.min(ancho - 1, Math.max(0, x + i)); s += lin[fila + xx] * datos[kf + i] } }
      out[(y * ancho + x) * 4 + c] = aS(Math.min(1, s));
    }
  }
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  return out;
}
// Cuántos píxeles mide el disco central para un tamaño de píxel dado (para rotular «el disco cubre n píxeles»).
export const pixelesDisco = (N, tamPixel = 4, lambda = 550) => diametroAiry(N, lambda) / tamPixel;
