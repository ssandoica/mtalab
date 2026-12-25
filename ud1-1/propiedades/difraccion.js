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

// ---------- doble rendija (Young) ----------
// Dos rendijas de anchura a (µm) separadas d (µm, de centro a centro). Intensidad relativa en la pantalla:
// franjas de interferencia (cos²) dentro de la envolvente de difracción de cada rendija (sinc²).
export function dobleRendija({ a = 20, d = 100, lambda = 550, L = 1 } = {}) {
  pos(a, 'anchura'); pos(d, 'separación'); pos(lambda, 'λ'); pos(L, 'L'); if (d < a) throw new RangeError('la separación no puede ser menor que la anchura');
  const ka = Math.PI * (a * 1e-6) / (lambda * 1e-9), kd = Math.PI * (d * 1e-6) / (lambda * 1e-9);
  const sen = x => (x * 1e-3) / Math.hypot(x * 1e-3, L);
  const envolvente = x => { num(x, 'x'); const b = ka * sen(x); return b === 0 ? 1 : (Math.sin(b) / b) ** 2 };
  const intensidad = x => envolvente(x) * Math.cos(kd * sen(x)) ** 2;
  const s1 = (lambda * 1e-9) / (d * 1e-6);
  const interfranja = s1 < 1 ? L * Math.tan(Math.asin(s1)) * 1e3 : Infinity;        // mm entre franjas brillantes (cerca del centro)
  return { intensidad, envolvente, interfranja, unaRendija: rendija({ a, lambda, L }) };
}

// ---------- campo de ondas para dibujar (cubeta de ondas) ----------
// Campo complejo detrás de una pared con aberturas, sumando emisores de Huygens (onda circular 2D ~ e^{ikr}/√r).
// Unidades de dibujo (píxeles), NO a escala: λ y anchuras se dan en las mismas unidades.
//   aberturas: [{ centro, ancho }] a lo largo de la pared (eje y), pared en x = 0; la onda llega plana desde x < 0.
// Devuelve { re, im } (Float32Array ancho×alto) para x ≥ 0; a la izquierda de la pared, la onda plana incidente.
// Para animar: valor(x, y, t) = re·cos(ωt) + im·sen(ωt) (equivale a Re[A·e^{−iωt}]).
export function campoHuygens({ aberturas = [{ centro: 0, ancho: 20 }], lambda = 16, ancho = 320, alto = 240, x0 = 40, emisoresPorLambda = 4 } = {}) {
  pos(lambda, 'λ'); if (!Array.isArray(aberturas) || !aberturas.length) throw new RangeError('aberturas');
  const k = 2 * Math.PI / lambda, fuentes = [];
  for (const ab of aberturas) { pos(ab.ancho, 'ancho'); const m = Math.max(1, Math.ceil(ab.ancho / lambda * emisoresPorLambda)); for (let i = 0; i < m; i++) fuentes.push(ab.centro + (m === 1 ? 0 : -ab.ancho / 2 + ab.ancho * (i + .5) / m)) }
  const peso = 1 / fuentes.length * Math.sqrt(lambda);  // normalización aproximada (amplitud ~1 cerca de la abertura)
  const re = new Float32Array(ancho * alto), im = new Float32Array(ancho * alto), cy = (alto - 1) / 2;
  for (let j = 0; j < alto; j++) for (let i = 0; i < ancho; i++) {
    const p = j * ancho + i, x = i - x0, y = j - cy;
    if (x < 0) { re[p] = Math.cos(k * x); im[p] = Math.sin(k * x); continue }     // onda plana incidente
    let sr = 0, si = 0;
    for (const fy of fuentes) { const r = Math.hypot(x, y - fy) + 1e-3, a = peso / Math.sqrt(r + lambda * .25); sr += a * Math.cos(k * r); si += a * Math.sin(k * r) }
    re[p] = sr; im[p] = si;
  }
  return { re, im, ancho, alto, x0, fuentes };
}

// ---------- llegada de fotones uno a uno ----------
// Devuelve una función que, con un número aleatorio u ∈ [0,1), da la posición x (mm) de un fotón en la
// pantalla según la distribución de intensidad (muestreo por la inversa de la función de reparto).
export function muestreadorPantalla(intensidad, xmin, xmax, n = 4000) {
  num(xmin, 'xmin'); num(xmax, 'xmax'); if (!(xmax > xmin)) throw new RangeError('xmax > xmin');
  const xs = new Float64Array(n + 1), F = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) xs[i] = xmin + (xmax - xmin) * i / n;
  for (let i = 1; i <= n; i++) F[i] = F[i - 1] + (intensidad(xs[i - 1]) + intensidad(xs[i])) / 2;
  const tot = F[n];
  return u => { const t = Math.min(.999999, Math.max(0, u)) * tot; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; F[m] < t ? lo = m : hi = m } const f = (t - F[lo]) / Math.max(1e-300, F[hi] - F[lo]); return xs[lo] + (xs[hi] - xs[lo]) * f };
}

// ---------- agujero circular sobre una pared: anillos de Airy ----------
// Agujero de diámetro D (µm), luz λ (nm), pared a L (m). Intensidad relativa a r mm del centro de la pared.
export function circular({ D = 60, lambda = 550, L = 1 } = {}) {
  pos(D, 'diámetro'); pos(lambda, 'λ'); pos(L, 'L');
  const k = Math.PI * (D * 1e-6) / (lambda * 1e-9);
  const intensidad = r => { num(r, 'r'); const s = Math.abs(r * 1e-3) / Math.hypot(r * 1e-3, L), v = k * s; return v < 1e-9 ? 1 : (2 * besselJ1(v) / v) ** 2 };
  const s1 = 3.8317059702 / k;                                   // sen θ del primer anillo oscuro (≈ 1,22 λ / D)
  const radioPrimerAnillo = s1 < 1 ? L * Math.tan(Math.asin(s1)) * 1e3 : Infinity;
  return { intensidad, radioPrimerAnillo, diametroCentral: 2 * radioPrimerAnillo };
}

// ---------- imagen de la pared (para la textura 3D) ----------
// Devuelve la intensidad relativa (0–1, luz lineal) en una rejilla ancho×alto que cubre ±semi mm en
// horizontal y la parte proporcional en vertical. Rendijas verticales → franjas verticales (la intensidad
// solo depende de x); agujero circular → anillos (depende de la distancia al centro).
//   abertura: { tipo: 'una' | 'dos' | 'circular', a, d, D, lambda, L }
export function imagenPared(abertura, ancho = 512, alto = 256, semi = 75) {
  const { tipo = 'una', a = 60, d = 150, D = 60, lambda = 550, L = 1 } = abertura || {};
  const f = tipo === 'circular' ? circular({ D, lambda, L }).intensidad : tipo === 'dos' ? dobleRendija({ a, d, lambda, L }).intensidad : rendija({ a, lambda, L }).intensidad;
  const out = new Float32Array(ancho * alto), mmPorPx = 2 * semi / ancho;
  if (tipo === 'circular') { for (let j = 0; j < alto; j++) for (let i = 0; i < ancho; i++) out[j * ancho + i] = f(Math.hypot((i + .5 - ancho / 2) * mmPorPx, (j + .5 - alto / 2) * mmPorPx)) }
  else { const fila = new Float32Array(ancho); for (let i = 0; i < ancho; i++) fila[i] = f((i + .5 - ancho / 2) * mmPorPx); for (let j = 0; j < alto; j++) out.set(fila, j * ancho) }
  return out;
}

// ---------- interferencia de dos rendijas: punto de prueba ----------
// Mismo modelo que dobleRendija (Fraunhofer, sen θ = x / √(x² + L²)): las dos ondas llegan con la misma
// amplitud (la de una rendija, √envolvente) y desfasadas por la diferencia de camino Δ = d · sen θ.
// Devuelve la diferencia de camino en µm y en λ, el desfase, las amplitudes y la clasificación del punto.
export const TOLERANCIA_SONDA = Object.freeze({ interferencia: 0.15, difraccion: 0.06 });
export function puntoPrueba({ a = 20, d = 100, lambda = 550, L = 1 } = {}, x) {
  pos(a, 'anchura'); pos(d, 'separación'); pos(lambda, 'λ'); pos(L, 'L'); num(x, 'x');
  const s = (x * 1e-3) / Math.hypot(x * 1e-3, L), lam = lambda * 1e-3;            // λ en µm
  const diferencia = d * s, enLambdas = diferencia / lam, fase = 2 * Math.PI * enLambdas;
  const b = Math.PI * a * s / lam, envolvente = b === 0 ? 1 : (Math.sin(b) / b) ** 2;
  const amplitud = Math.sqrt(envolvente), suma = 2 * amplitud * Math.cos(fase / 2);   // amplitud resultante (con signo)
  const intensidad = envolvente * Math.cos(fase / 2) ** 2;                         // = dobleRendija().intensidad(x)
  // Distancia al orden entero/semientero más próximo.
  const m = Math.round(enLambdas), dCons = Math.abs(enLambdas - m), dDest = Math.abs(enLambdas - (Math.floor(enLambdas) + 0.5));
  const ordenDif = a * s / lam, nDif = Math.round(ordenDif), dDif = nDif === 0 ? Infinity : Math.abs(ordenDif - nDif);
  const minimoDifraccion = dDif <= TOLERANCIA_SONDA.difraccion;
  const minimoInterferencia = !minimoDifraccion && dDest <= TOLERANCIA_SONDA.interferencia;
  const tipo = minimoDifraccion ? 'difraccion' : dCons <= TOLERANCIA_SONDA.interferencia ? 'constructiva' : dDest <= TOLERANCIA_SONDA.interferencia ? 'destructiva' : 'intermedia';
  return { x, diferencia, enLambdas, fase, faseReducida: ((fase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), amplitud, suma, intensidad, envolvente,
    tipo, minimoInterferencia, minimoDifraccion, ordenConstructivo: m, ordenDifraccion: nDif };
}
// Muestras de las dos ondas que llegan al punto y de su suma, a lo largo de `periodos` periodos (para el recuadro de fases).
// t = 0 es arbitrario; la onda 1 es la de la rendija más lejana (llega retrasada) y la 2 la de la más próxima.
export function ondasEnPunto(p, { muestras = 96, periodos = 2 } = {}) {
  const u = new Float64Array(muestras), o1 = new Float64Array(muestras), o2 = new Float64Array(muestras), suma = new Float64Array(muestras);
  for (let i = 0; i < muestras; i++) { const w = 2 * Math.PI * periodos * i / (muestras - 1); u[i] = w; o1[i] = p.amplitud * Math.sin(w - p.fase / 2); o2[i] = p.amplitud * Math.sin(w + p.fase / 2); suma[i] = o1[i] + o2[i] }
  return { u, onda1: o1, onda2: o2, suma };
}
// Posiciones en la pared (mm, x ≥ 0; el patrón es simétrico) de los mínimos de cada tipo dentro de ±semi.
export function minimosPared({ a = 20, d = 100, lambda = 550, L = 1 } = {}, semi = 75) {
  const lam = lambda * 1e-3, aX = s => s < 1 ? L * Math.tan(Math.asin(s)) * 1e3 : Infinity;
  const difraccion = [], interferencia = [];
  for (let n = 1; ; n++) { const x = aX(n * lam / a); if (!(x <= semi)) break; difraccion.push(x) }
  for (let m = 0; ; m++) { const x = aX((m + 0.5) * lam / d); if (!(x <= semi)) break; interferencia.push(x) }
  return { difraccion, interferencia };
}
// Cubeta de ondas (dibujo, unidades de píxel): diferencia de camino desde los centros de las dos aberturas al punto (x > 0 detrás de la pared).
export function diferenciaCaminoCubeta(aberturas, lambdaPx, punto) {
  if (!Array.isArray(aberturas) || aberturas.length !== 2) throw new RangeError('hacen falta dos aberturas'); pos(lambdaPx, 'λ'); num(punto?.x, 'x'); num(punto?.y, 'y');
  const r = aberturas.map(ab => Math.hypot(punto.x, punto.y - ab.centro)), diferencia = r[0] - r[1], enLambdas = diferencia / lambdaPx;
  const m = Math.round(enLambdas), dCons = Math.abs(enLambdas - m), dDest = Math.abs(enLambdas - (Math.floor(enLambdas) + 0.5));
  return { r1: r[0], r2: r[1], diferencia, enLambdas, fase: 2 * Math.PI * enLambdas, tipo: dCons <= TOLERANCIA_SONDA.interferencia ? 'constructiva' : dDest <= TOLERANCIA_SONDA.interferencia ? 'destructiva' : 'intermedia' };
}
