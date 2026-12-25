// MTA LAB · 1.1 · Propiedades de la luz · polarización (sin DOM). Pruebas: pruebas/polarizacion.test.mjs.
// Contrato con la interfaz: docs/api-propiedades-polarizacion.md.
//
// Apuntes de Sergio (diapositivas 58–62): luz no polarizada y polarizada, polarizador y analizador,
// extinción con los filtros cruzados, polarización por reflexión, ángulo de Brewster y filtro polarizador
// en fotografía. Todo es conceptual: aquí no hay ninguna fórmula evaluable. Por dentro se usan la ley de
// Malus (cos²) para los filtros y las ecuaciones de Fresnel para los reflejos, y ninguna se muestra.
//
// Convenios
// - Ángulos en grados.
// - Banco: el eje de transmisión de cada filtro se da como giro desde la vertical (0° = vertical,
//   90° = horizontal), visto en el sentido en que avanza la luz. El plano de oscilación del campo eléctrico
//   se da con el mismo convenio.
// - Cámara: «theta» es el ángulo entre la línea de mirada de la cámara y la normal de la superficie, igual
//   al ángulo de reflexión de la luz que llega a la cámara. El giro del filtro «phi» se mide desde la
//   horizontal de la imagen: con phi = 0° el filtro deja pasar la oscilación paralela a la superficie
//   (componente s) y con phi = 90° la deja fuera.
// - Filtros ideales: transmiten entera la componente alineada con su eje y nada de la perpendicular.
import { MEDIOS, snell } from './optica.js';

const rad = g => g * Math.PI / 180, grad = r => r * 180 / Math.PI;
const num = (x, q) => { if (!Number.isFinite(x)) throw new RangeError(q + ' no es un número finito') };
const nDe = m => { if (typeof m === 'number') { num(m, 'n'); if (m < 1) throw new RangeError('n ≥ 1'); return m } const x = MEDIOS[m]; if (!x) throw new RangeError('Medio desconocido: ' + m); return x.n };

// Giro llevado a [0°, 180°): un filtro girado 180° es el mismo filtro.
export const normalizarEje = a => { num(a, 'ángulo'); const x = a % 180; return x < 0 ? x + 180 : x };
// Ángulo entre dos ejes (0° a 90°).
export function anguloEntre(a, b) { const d = Math.abs(normalizarEje(a) - normalizarEje(b)); return d > 90 ? 180 - d : d }
// Porcentaje entero que se enseña en pantalla.
export const porcentaje = f => Math.round(100 * f);

// ---------- filtros ----------
// Fracción que deja pasar un filtro ideal. Luz no polarizada: la mitad. Luz polarizada: cos² del ángulo
// entre su plano y el eje del filtro (ley de Malus, solo interna).
export function transmisionFiltro(planoLuz, ejeFiltro) {
  if (planoLuz === null) return 0.5;
  const c = Math.cos(rad(anguloEntre(planoLuz, ejeFiltro))); return c * c;
}

// Banco óptico: fuente no polarizada → polarizador (opcional) → analizador (opcional).
// Devuelve la intensidad y el plano de oscilación en cada tramo (plano null = no polarizada) y los
// porcentajes que se pueden enseñar.
export function banco({ polarizador = 0, analizador = 90, conPolarizador = true, conAnalizador = true } = {}) {
  const tramos = [{ tramo: 'fuente', intensidad: 1, plano: null }];
  let I = 1, plano = null;
  for (const [puesto, eje, nombre] of [[conPolarizador, polarizador, 'polarizador'], [conAnalizador, analizador, 'analizador']]) {
    if (!puesto) continue;
    num(eje, nombre); I *= transmisionFiltro(plano, eje); plano = normalizarEje(eje);
    tramos.push({ tramo: 'tras-' + nombre, intensidad: I, plano });
  }
  const entraAnalizador = conAnalizador ? (conPolarizador ? tramos[1].intensidad : 1) : null;
  return {
    tramos,
    total: I,                                   // fracción de la luz de la fuente que sale del banco
    porcentajeTotal: porcentaje(I),
    // De la luz que llega al analizador, qué parte deja pasar.
    porcentajeAnalizador: conAnalizador ? porcentaje(I / entraAnalizador) : null,
    anguloEntreFiltros: conPolarizador && conAnalizador ? anguloEntre(polarizador, analizador) : null,
    extincion: I < 5e-4,
  };
}

// Para dibujar la luz no polarizada: una orientación distinta y sin patrón para cada tren de onda k (entero).
// Siempre la misma para el mismo k, para que el dibujo no tiemble al repintar.
export function orientacionAleatoria(k) {
  let h = Math.imul((k | 0) ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296 * 180;
}

// ---------- reflejos (Fresnel, solo interno) ----------
// Reflectancias y transmitancias en intensidad para cada componente: s (oscila paralela a la superficie)
// y p (oscila en el plano de incidencia). Desde el aire nunca hay reflexión total.
export function fresnel(n1, n2, theta1) {
  num(theta1, 'θ'); if (theta1 < 0 || theta1 >= 90) throw new RangeError('θ entre 0° y 90° (sin llegar a 90°)');
  const r = snell(n1, n2, theta1); if (r.total) return { Rs: 1, Rp: 1, Ts: 0, Tp: 0, theta2: null };
  const ci = Math.cos(rad(theta1)), ct = Math.cos(rad(r.theta2));
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
  return { Rs: rs * rs, Rp: rp * rp, Ts: 1 - rs * rs, Tp: 1 - rp * rp, theta2: r.theta2 };
}
// Ángulo de Brewster desde el aire (respecto a la normal). Solo para colocar marcas y comprobar retos;
// el alumno lo encuentra experimentando.
export const anguloBrewster = (medio, n1 = 1) => grad(Math.atan(nDe(medio) / n1));
// Grado de polarización del reflejo (0 = nada, 1 = total). En Brewster vale 1.
export function polarizacionReflejo(medio, theta) { const f = fresnel(1, nDe(medio), theta), s = f.Rs + f.Rp; return s > 0 ? (f.Rs - f.Rp) / s : 0 }

// ---------- cámara con filtro polarizador ----------
// Escena: luz del cielo (no polarizada) que se refleja en la superficie y llega a la cámara, y lo que hay
// debajo del agua o detrás del cristal (luz no polarizada que atraviesa la superficie hacia la cámara).
// Las dos intensidades de partida valen 1; se devuelve qué fracción de cada una llega al sensor.
//   filtro: null (sin filtro) o el giro phi en grados.
// Para componer la vista previa: píxel = reflejo · imagen del cielo + fondo · imagen del fondo,
// multiplicado por «exposicion» si se quiere imitar la exposición automática de la cámara.
export function camara({ medio = 'agua', theta = 53, filtro = null } = {}) {
  const n = nDe(medio), f = fresnel(1, n, theta);
  let reflejo, fondo;
  if (filtro === null) { reflejo = (f.Rs + f.Rp) / 2; fondo = (f.Ts + f.Tp) / 2 }
  else {
    num(filtro, 'giro del filtro'); const c2 = Math.cos(rad(filtro)) ** 2, s2 = 1 - c2;
    reflejo = (f.Rs * c2 + f.Rp * s2) / 2; fondo = (f.Ts * c2 + f.Tp * s2) / 2;
  }
  const sinFiltro = (f.Rs + f.Rp) / 2;
  return {
    reflejo, fondo,
    exposicion: filtro === null ? 1 : 2,          // un filtro ideal se queda la mitad de la luz no polarizada
    // Qué parte de la luz del reflejo deja pasar el filtro con este giro (0 a 1). Es lo que se puede
    // enseñar como «% del reflejo que pasa». Sin filtro, 1. A incidencia normal siempre 0,5.
    reflejoRestante: filtro === null ? 1 : reflejo / sinFiltro,
    // Lo mismo para el fondo; cerca de 0,5 casi siempre. Comparando los dos se ve que el filtro quita
    // sobre todo el reflejo.
    fondoRestante: filtro === null ? 1 : fondo / ((f.Ts + f.Tp) / 2),
    // El mejor giro posible (phi = 90°) y lo que queda entonces.
    reflejoMinimo: f.Rp / 2,
    giroMejor: 90,
    brewster: anguloBrewster(n),
    Rs: f.Rs, Rp: f.Rp,
  };
}

// ---------- ángulo de mirada en cada fila o columna de la foto ----------
// Cámara de agujero (sin distorsión). «theta» es el ángulo del centro de la imagen respecto a la normal.
// Agua (superficie horizontal): el ángulo cambia de fila en fila; arriba se mira más rasante.
// Cristal (superficie vertical, cámara girada hacia un lado): cambia de columna en columna.
// fov: campo de visión en grados en esa dirección (27° vertical ≈ objetivo normal de 50 mm en formato completo).
// Devuelve un ángulo por línea (primera = fila de arriba o columna de la izquierda), entre 0° y THETA_MAX.
export const FOV_VERTICAL = 27, FOV_HORIZONTAL = 39.6, THETA_MAX = 89;
export function angulosPorLinea(thetaCentro, lineas, fov) {
  num(thetaCentro, 'theta'); num(fov, 'fov'); if (!(lineas >= 1) || lineas % 1) throw new RangeError('lineas: entero ≥ 1');
  if (fov <= 0 || fov >= 150) throw new RangeError('fov entre 0° y 150°');
  const out = new Float64Array(lineas), t = Math.tan(rad(fov / 2));
  for (let i = 0; i < lineas; i++) {
    const u = 1 - 2 * (i + .5) / lineas;            // +1 arriba / izquierda … −1 abajo / derecha
    const d = grad(Math.atan(u * t));               // desvío respecto al eje de la cámara
    out[i] = Math.min(THETA_MAX, Math.abs(thetaCentro + d));
  }
  return out;
}
// Fracciones de reflejo y fondo para cada línea (ver camara()).
export function camaraPorLinea({ medio = 'agua', theta = 53, filtro = null, lineas, fov } = {}) {
  const n = nDe(medio), th = angulosPorLinea(theta, lineas, fov ?? (medio === 'agua' ? FOV_VERTICAL : FOV_HORIZONTAL));
  const reflejo = new Float64Array(lineas), fondo = new Float64Array(lineas);
  for (let i = 0; i < lineas; i++) { const c = camara({ medio: n, theta: th[i], filtro }); reflejo[i] = c.reflejo; fondo[i] = c.fondo }
  return { theta: th, reflejo, fondo, exposicion: filtro === null ? 1 : 2, eje: medio === 'vidrio' ? 'columnas' : 'filas' };
}

// ---------- dos polarizadores superpuestos sobre una mesa de luz ----------
// Luz de la mesa no polarizada (1). Fracción que se ve en cada zona.
export function superpuestos({ ejeA = 0, ejeB = 0 } = {}) {
  num(ejeA, 'eje A'); num(ejeB, 'eje B');
  const ambos = 0.5 * transmisionFiltro(normalizarEje(ejeA), ejeB);
  return { sinFiltro: 1, soloA: 0.5, soloB: 0.5, ambos, anguloEntre: anguloEntre(ejeA, ejeB),
    porcentajes: { sinFiltro: 100, soloA: 50, soloB: 50, ambos: porcentaje(ambos) } };
}
