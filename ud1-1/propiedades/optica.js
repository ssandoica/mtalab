// MTA LAB · 1.1 · Propiedades de la luz · física de los rayos (sin DOM). Pruebas: pruebas/optica.test.mjs.
// Contrato con la interfaz: docs/api-propiedades-optica.md.
//
// Convenios
// - Coordenadas matemáticas 2D en el plano de la mesa. Ángulos en grados, antihorarios desde +X.
//   Paso a la escena 3D: (x, y) → (x, altura, −y).
// - Los ángulos de incidencia, reflexión y refracción se miden siempre respecto a la normal (0° a 90°).
// - Datos de clase (apuntes de Sergio): c = 300.000 km/s; n aire = 1; n agua = 1,33; n vidrio = 1,50.
// - Lo evaluable es la ley de Snell y n = c/v. El reparto de brillo entre rayo reflejado y refractado
//   (Fresnel) solo se usa para dibujar y nunca se muestra como dato.
import { nBK7 } from '../espectro/fisica.js';

export const C_KMS = 300000;
export const MEDIOS = Object.freeze({
  aire: { nombre: 'Aire', n: 1 },
  agua: { nombre: 'Agua', n: 1.33 },
  vidrio: { nombre: 'Vidrio', n: 1.5 },
});
// Índices posibles del «medio desconocido» (incluye 1,89, el del EJ. 2 de los apuntes). Ninguno coincide con los de clase.
export const DESCONOCIDOS = Object.freeze([1.25, 1.4, 1.6, 1.75, 1.89]);

const rad = g => g * Math.PI / 180, grad = r => r * 180 / Math.PI;
const num = (x, q) => { if (!Number.isFinite(x)) throw new RangeError(q + ' no es un número finito') };
const pos = (x, q) => { num(x, q); if (x <= 0) throw new RangeError(q + ' debe ser positivo') };

// ---------- leyes ----------
export function velocidad(n) { pos(n, 'n'); return C_KMS / n }            // km/s
export function indice(v) { pos(v, 'v'); return C_KMS / v }
export function reflexion(theta1) { num(theta1, 'θ₁'); return theta1 }   // segunda ley de la reflexión
// Ley de Snell: n₁ · sen θ₁ = n₂ · sen θ₂. Si no hay ángulo que la cumpla, solo hay reflexión (total: true).
export function snell(n1, n2, theta1) {
  pos(n1, 'n₁'); pos(n2, 'n₂'); num(theta1, 'θ₁'); if (theta1 < 0 || theta1 > 90) throw new RangeError('θ₁ entre 0° y 90°');
  const s = n1 * Math.sin(rad(theta1)) / n2;
  if (s > 1 + 1e-12) return { theta2: null, total: true };
  return { theta2: grad(Math.asin(Math.min(1, s))), total: false };
}
// Fracción de luz reflejada (luz no polarizada, ecuaciones de Fresnel). SOLO para el brillo del dibujo.
export function brilloReflejado(n1, n2, theta1) {
  const r = snell(n1, n2, theta1); if (r.total) return 1;
  const ci = Math.cos(rad(theta1)), ct = Math.cos(rad(r.theta2));
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
  return (rs * rs + rp * rp) / 2;
}

// ---------- dispersión ----------
// Vidrio de clase: n = 1,50 en el amarillo (589,3 nm) y la variación con λ de un vidrio óptico común (BK7).
export const nVidrio = l => 1.5 + (nBK7(l) - nBK7(589.3));
// Desviación total de un prisma de ángulo A (grados) para un rayo que llega con incidencia i (respecto a la normal).
export function desviacionPrisma(lambda, incidencia, A = 60, n = nVidrio) {
  const k = typeof n === 'function' ? n(lambda) : n, r1 = Math.asin(Math.sin(rad(incidencia)) / k), r2 = rad(A) - r1, s = k * Math.sin(r2);
  if (Math.abs(s) > 1) return null; // no sale por la segunda cara
  return incidencia + grad(Math.asin(s)) - A;
}

// ---------- vectores ----------
export const dirDe = a => [Math.cos(rad(a)), Math.sin(rad(a))];
export const anguloDe = v => { const a = grad(Math.atan2(v[1], v[0])); return a < 0 ? a + 360 : a };
const suma = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1]], punto = (a, b) => a[0] * b[0] + a[1] * b[1], norma = a => { const l = Math.hypot(a[0], a[1]); return [a[0] / l, a[1] / l] };
const izq = v => [-v[1], v[0]];
// Reflexión de una dirección d en una superficie de normal unitaria m.
export const reflejar = (d, m) => suma(d, m, -2 * punto(d, m));
// Refracción vectorial; m apunta hacia el medio de llegada (contra d). Devuelve null si hay reflexión total.
export function refractar(d, m, n1, n2) {
  const ci = -punto(d, m), eta = n1 / n2, k = 1 - eta * eta * (1 - ci * ci);
  if (k < 0) return null;
  return norma(suma([eta * d[0], eta * d[1]], m, eta * ci - Math.sqrt(k)));
}

// ---------- geometría de los elementos ----------
// Superficies opacas: { tipo: 'espejo'|'mate'|'mixta'|'cromatica', a:[x,y], b:[x,y], banda?: [λmin, λmax] }
// Interfaz plana entre dos medios: { tipo: 'interfaz', a, b, nIzq, nDer } (izquierda/derecha según el sentido a→b).
// Semicilindro: { tipo: 'semicilindro', centro, radio, giro, n }. La cara plana es el diámetro en la dirección «giro»;
//   la parte curva queda del lado giro − 90°.
// Polígono transparente (prisma, lámina): { tipo: 'poligono', vertices: [[x,y], …], n } (n número o función de λ).
const valorN = (n, l) => typeof n === 'function' ? n(l ?? 589.3) : n;
function dentroPoligono(p, vs) { let c = false; for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) { const [xi, yi] = vs[i], [xj, yj] = vs[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c } return c }
function dentroSemicilindro(p, e) { const v = suma(p, e.centro, -1); return Math.hypot(v[0], v[1]) < e.radio && punto(v, dirDe(e.giro - 90)) > 0 }
// Índice del medio en un punto: el de la figura que lo contiene; si no, el lado de la interfaz; si no, el ambiente.
export function medioEn(escena, p, l) {
  for (const e of escena.elementos) {
    if (e.tipo === 'poligono' && dentroPoligono(p, e.vertices)) return valorN(e.n, l);
    if (e.tipo === 'semicilindro' && dentroSemicilindro(p, e)) return valorN(e.n, l);
  }
  for (const e of escena.elementos) if (e.tipo === 'interfaz') { const lado = punto(suma(p, e.a, -1), izq(suma(e.b, e.a, -1))); return valorN(lado > 0 ? e.nIzq : e.nDer, l) }
  return escena.ambiente ?? 1;
}
// Corte de un rayo (o + t·d) con el segmento a-b: t > ε y punto dentro del segmento.
function corteSegmento(o, d, a, b) {
  const e = suma(b, a, -1), den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-12) return null;
  const w = suma(a, o, -1), t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den;
  return t > 1e-7 && u >= -1e-9 && u <= 1 + 1e-9 ? { t, normal: norma(izq(e)) } : null;
}
function corteArco(o, d, e) { // semicircunferencia del semicilindro
  const w = suma(o, e.centro, -1), B = punto(w, d), C = punto(w, w) - e.radio * e.radio, D = B * B - C; if (D < 0) return null;
  let mejor = null; for (const t of [-B - Math.sqrt(D), -B + Math.sqrt(D)]) { if (t <= 1e-7) continue; const p = suma(o, d, t), v = suma(p, e.centro, -1); if (punto(v, dirDe(e.giro - 90)) >= -1e-9 && (!mejor || t < mejor.t)) mejor = { t, normal: norma(v) } }
  return mejor;
}
function bordes(e) {
  if (e.tipo === 'poligono') return e.vertices.map((v, i) => ({ a: v, b: e.vertices[(i + 1) % e.vertices.length] }));
  if (e.tipo === 'semicilindro') { const u = dirDe(e.giro); return [{ a: suma(e.centro, u, -e.radio), b: suma(e.centro, u, e.radio) }] }
  return [{ a: e.a, b: e.b }];
}
function corteMasCercano(escena, o, d) {
  let mejor = null;
  for (const e of escena.elementos) {
    for (const s of bordes(e)) { const c = corteSegmento(o, d, s.a, s.b); if (c && (!mejor || c.t < mejor.t)) mejor = { ...c, e } }
    if (e.tipo === 'semicilindro') { const c = corteArco(o, d, e); if (c && (!mejor || c.t < mejor.t)) mejor = { ...c, e } }
  }
  return mejor;
}

// ---------- trazado ----------
// rayo: { origen:[x,y], dir: grados, lambda?: nm | 'blanca' }. Devuelve los tramos que hay que dibujar:
// { a, b, tipo: 'incidente'|'reflejado'|'refractado'|'difuso', n, brillo (0…1), lambda, generacion, choque? }.
// choque (en el tramo que llega a una superficie): { punto, normal (hacia el lado de llegada), tipo de superficie,
//   theta_i, theta_r, theta_t (null si no pasa), total (reflexión total) }.
export function trazar(escena, rayo, { maxRebotes = 8, umbral = 0.01, largo = 60, nDifusos = 15 } = {}) {
  const tramos = [], pila = [{ o: rayo.origen, d: dirDe(rayo.dir), brillo: 1, tipo: 'incidente', gen: 0, lambda: rayo.lambda ?? 'blanca' }];
  while (pila.length) {
    const r = pila.pop(), n1 = medioEn(escena, suma(r.o, r.d, 1e-6), r.lambda), c = corteMasCercano(escena, r.o, r.d);
    const tramo = { a: r.o, b: c ? suma(r.o, r.d, c.t) : suma(r.o, r.d, largo), tipo: r.tipo, n: n1, brillo: r.brillo, lambda: r.lambda, generacion: r.gen };
    tramos.push(tramo);
    if (!c || r.gen >= maxRebotes || r.tipo === 'difuso') continue;
    const p = tramo.b, m = punto(c.normal, r.d) > 0 ? [-c.normal[0], -c.normal[1]] : c.normal; // normal hacia el lado de llegada
    const thi = grad(Math.acos(Math.min(1, -punto(r.d, m)))), refl = reflejar(r.d, m), e = c.e;
    const hijo = (d, brillo, tipo, extra = {}) => { if (brillo >= umbral) pila.push({ o: p, d, brillo, tipo, gen: r.gen + 1, lambda: r.lambda, ...extra }) };
    const ch = { punto: p, normal: m, superficie: e.tipo, theta_i: thi, theta_r: thi, theta_t: null, total: false };
    if (['espejo', 'mate', 'mixta', 'cromatica'].includes(e.tipo)) {
      let especular = { espejo: .95, mate: 0, mixta: .45, cromatica: .9 }[e.tipo], difuso = { espejo: 0, mate: .8, mixta: .4, cromatica: 0 }[e.tipo];
      let lambda = r.lambda;
      if (e.tipo === 'cromatica') { const [lo, hi] = e.banda || [600, 780]; if (typeof lambda === 'number') { if (lambda < lo || lambda > hi) especular = 0 } else lambda = { banda: [lo, hi] } }
      if (especular > 0) hijo(refl, r.brillo * especular, 'reflejado', { lambda }); else ch.theta_r = null;
      if (difuso > 0) for (let k = 0; k < nDifusos; k++) { const a = -80 + 160 * k / (nDifusos - 1), dd = norma(suma(dirDe(anguloDe(m) + a), [0, 0])); hijo(dd, r.brillo * difuso * Math.cos(rad(a)) * 2 / nDifusos, 'difuso') }
      if (e.tipo === 'mate') ch.theta_r = null;
    } else { // frontera transparente
      const n2 = medioEn(escena, suma(p, r.d, 1e-6), r.lambda), t = refractar(r.d, m, n1, n2), R = brilloReflejado(n1, n2, Math.min(90, thi));
      if (t) { ch.theta_t = grad(Math.acos(Math.min(1, -punto(t, m)))); hijo(t, r.brillo * (1 - R), 'refractado') } else ch.total = true;
      hijo(refl, r.brillo * (t ? R : 1), 'reflejado');
    }
    tramo.choque = ch;
  }
  return tramos;
}
// Para la luz blanca: un trazado por longitud de onda (por defecto, cada 10 nm de 400 a 700).
export function trazarEspectro(escena, rayo, lambdas = Array.from({ length: 31 }, (_, i) => 400 + 10 * i), opciones) {
  return lambdas.map(l => ({ lambda: l, tramos: trazar(escena, { ...rayo, lambda: l }, opciones) }));
}
// Choques con ángulos medibles (para comprobar lo que mide el alumno en el modo de medición).
export function angulosMedibles(tramos) {
  return tramos.filter(t => t.choque && t.generacion === 0 || t.choque && t.tipo !== 'difuso' && t.brillo > .05).map(t => ({ ...t.choque }));
}

// ---------- montajes de referencia ----------
// Los usa la interfaz para no repetir geometría; todos centrados en el origen.
export const MONTAJES = {
  // Reflexión: superficie de 6 unidades en el eje X, girable.
  reflexion: (superficie = 'espejo', giro = 0) => { const u = dirDe(giro); return { ambiente: 1, elementos: [{ tipo: superficie, a: [-3 * u[0], -3 * u[1]], b: [3 * u[0], 3 * u[1]], banda: [600, 780] }] } },
  // Refracción con interfaz plana: medio 1 arriba (y > 0), medio 2 abajo.
  interfaz: (n1, n2, giro = 0) => { const u = dirDe(giro); return { ambiente: n1, elementos: [{ tipo: 'interfaz', a: [-30 * u[0], -30 * u[1]], b: [30 * u[0], 30 * u[1]], nIzq: n1, nDer: n2 }] } },
  // Semicilindro de radio 3: cara plana en el eje X, parte curva abajo.
  semicilindro: (n, ambiente = 1, giro = 0) => ({ ambiente, elementos: [{ tipo: 'semicilindro', centro: [0, 0], radio: 3, giro, n }] }),
  // Prisma equilátero de lado 3, vértice arriba, girable sobre su centro.
  prisma: (giro = 0, n = nVidrio) => { const r = 3 / Math.sqrt(3); return { ambiente: 1, elementos: [{ tipo: 'poligono', n, vertices: [90, 210, 330].map(a => dirDe(a + giro).map(x => x * r)) }] } },
};
