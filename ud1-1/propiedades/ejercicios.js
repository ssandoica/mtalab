// MTA LAB · 1.1 · Propiedades de la luz · generadores de ejercicios (sin DOM). Pruebas: pruebas/ejercicios.test.mjs.
// Solo la ley de Snell, la segunda ley de la reflexión y n = c/v, con los datos y el redondeo de los apuntes de Sergio
// (EJ. 1 y EJ. 2 de 1.1.6; examen RA1). Los generadores no producen casos con reflexión total.
import * as O from './optica.js';

export const TIPOS = Object.freeze([
  ['anguloRefractado', 'Ángulo de refracción'],
  ['velocidad', 'Velocidad de la luz en un medio'],
  ['indiceDesconocido', 'Índice de un medio desconocido'],
  ['velocidadDesconocido', 'Velocidad en un medio desconocido'],
  ['anguloReflexion', 'Ángulo de reflexión'],
  ['deMedida', 'A partir de tus medidas en el banco'],
]);
const NOMBRE = { aire: ['el aire', 'del aire', 'al aire'], agua: ['el agua', 'del agua', 'al agua'], vidrio: ['el vidrio', 'del vidrio', 'al vidrio'], desconocido: ['un medio desconocido', 'de un medio desconocido', 'a un medio desconocido'] };
const rad = g => g * Math.PI / 180, grad = r => r * 180 / Math.PI;
const r3 = x => Math.round(x * 1000) / 1000, r2 = x => Math.round(x * 100) / 100;

// ---------- números en castellano ----------
export const coma = (x, d) => (d == null ? String(x) : x.toFixed(d)).replace('.', ',');
const nTxt = n => coma(n, n === 1 ? 0 : 2);
export const kms = v => Math.round(v / 100) * 100 >= 1e4 ? (Math.round(v / 100) * 100).toLocaleString('es-ES') : String(Math.round(v)); // 200.000, 158.700
// Lee lo que escribe el alumno: «30,7», «30.7°», «200.000», «158.700 km/s», «1,89». Devuelve NaN si no es un número.
export function parseNumero(s) {
  if (typeof s === 'number') return s; if (typeof s !== 'string') return NaN;
  let t = s.trim().replace(/\s|°|º|km\/s|km|\/s/gi, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); // separador de miles
  else t = t.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

// ---------- construcción a partir de datos concretos ----------
// Cada incógnita: { id, etiqueta, unidad, candidatos: [valores aceptados], tol, rel? (tolerancia relativa) }.
// Candidatos: el valor exacto y el que resulta arrastrando los redondeos de los apuntes (senos a 3 decimales, n a 2).
export function crear(tipo, d) {
  const nde = m => m === 'desconocido' ? d.n2 : O.MEDIOS[m].n;
  if (tipo === 'anguloRefractado') {
    const n1 = nde(d.m1), n2 = nde(d.m2), t1 = d.theta1, s = O.snell(n1, n2, t1); if (s.total) throw new RangeError('caso con reflexión total');
    const prod = r3(n1 * Math.sin(rad(t1))), q = r3(prod / n2), t2r = grad(Math.asin(q)); // como en los apuntes: se redondea el producto, no el seno
    const mas = n2 > n1;
    return { tipo, datos: { ...d, n1, n2 },
      enunciado: `Un rayo de luz pasa ${NOMBRE[d.m1][1]} (n₁ = ${nTxt(n1)}) ${NOMBRE[d.m2][2]} (n₂ = ${nTxt(n2)}) con un ángulo de incidencia de ${t1}° respecto a la normal. ¿Con qué ángulo se refracta?`,
      incognitas: [{ id: 'theta2', etiqueta: 'θ₂', unidad: '°', candidatos: [s.theta2, t2r], tol: .2 }],
      solucion: { theta2: s.theta2 },
      pasos: [
        { formula: 'n₁ · sen θ₁ = n₂ · sen θ₂', sustitucion: `sen θ₂ = (${nTxt(n1)} · sen ${t1}°) / ${nTxt(n2)} = ${coma(prod, 3)} / ${nTxt(n2)} = ${coma(q, 3)}`, resultado: `θ₂ = arcsen(${coma(q, 3)}) ≈ ${coma(s.theta2, 1)}°` },
        { nota: mas ? `${cap(NOMBRE[d.m2][0])} es ópticamente más denso (n mayor): el rayo se acerca a la normal (${coma(s.theta2, 1)}° < ${t1}°).` : `${cap(NOMBRE[d.m2][0])} es ópticamente menos denso (n menor): el rayo se aleja de la normal (${coma(s.theta2, 1)}° > ${t1}°).` },
      ] };
  }
  if (tipo === 'velocidad') {
    const n = nde(d.m), v = O.velocidad(n);
    return { tipo, datos: { ...d, n },
      enunciado: `¿A qué velocidad viaja la luz en ${NOMBRE[d.m][0]} (n = ${nTxt(n)})? (c = 300.000 km/s)`,
      incognitas: [{ id: 'v', etiqueta: 'v', unidad: 'km/s', candidatos: [v], tol: .003, rel: true }], solucion: { v },
      pasos: [{ formula: 'n = c / v  →  v = c / n', sustitucion: `v = 300.000 / ${nTxt(n)}`, resultado: `v ≈ ${kms(v)} km/s` }, { nota: `Siempre es menor que c: la luz va más despacio en ${NOMBRE[d.m][0]} que en el vacío.` }] };
  }
  if (tipo === 'indiceDesconocido' || tipo === 'velocidadDesconocido' || tipo === 'deMedida') {
    const n1 = nde(d.m1), t1 = d.theta1, t2 = d.theta2;
    const n2 = n1 * Math.sin(rad(t1)) / Math.sin(rad(t2));
    const s1 = r3(Math.sin(rad(t1))), s2 = r3(Math.sin(rad(t2))), num = r3(n1 * Math.sin(rad(t1))), n2r = num / s2;
    const v = O.velocidad(n2), vs = [v, O.velocidad(r2(n2)), O.velocidad(r2(n2r)), O.velocidad(r3(n2r))];
    const pideV = tipo !== 'indiceDesconocido';
    const enunciado = tipo === 'deMedida'
      ? `En el banco has medido θ₁ = ${coma(t1, Number.isInteger(t1) ? 0 : 1)}° en ${NOMBRE[d.m1][0]} (n₁ = ${nTxt(n1)}) y θ₂ = ${coma(t2, Number.isInteger(t2) ? 0 : 1)}° en el medio desconocido. Calcula su índice de refracción y la velocidad de la luz en él. (c = 300.000 km/s)`
      : `Un rayo viaja por ${NOMBRE[d.m1][0]} (n₁ = ${nTxt(n1)}) e incide con θ₁ = ${t1}° sobre un medio desconocido, refractándose a θ₂ = ${t2}°. ${pideV ? 'Calcula el índice de refracción del nuevo medio y la velocidad de la luz en él. (c = 300.000 km/s)' : 'Calcula el índice de refracción del nuevo medio.'}`;
    const incognitas = [{ id: 'n2', etiqueta: 'n₂', unidad: '', candidatos: [n2, n2r], tol: .01 }];
    if (pideV) incognitas.push({ id: 'v', etiqueta: 'v', unidad: 'km/s', candidatos: vs, tol: .003, rel: true });
    const pasos = [{ formula: 'n₁ · sen θ₁ = n₂ · sen θ₂  (despejando n₂)', sustitucion: `n₂ = (${nTxt(n1)} · sen ${coma(t1, Number.isInteger(t1) ? 0 : 1)}°) / sen ${coma(t2, Number.isInteger(t2) ? 0 : 1)}° = (${nTxt(n1)} · ${coma(s1, 3)}) / ${coma(s2, 3)} = ${coma(num, 3)} / ${coma(s2, 3)}`, resultado: `n₂ ≈ ${coma(n2, 2)}` }];
    if (pideV) pasos.push({ formula: 'n = c / v  →  v = c / n', sustitucion: `v = 300.000 / ${coma(r2(n2), 2)}`, resultado: `v ≈ ${kms(O.velocidad(r2(n2)))} km/s` });
    pasos.push({ nota: n2 > n1 ? `n₂ (${coma(n2, 2)}) es mayor que n₁ (${nTxt(n1)}): el nuevo medio es ópticamente más denso, el rayo se acerca a la normal (${t2}° < ${t1}°) y la luz va más despacio.` : `n₂ (${coma(n2, 2)}) es menor que n₁ (${nTxt(n1)}): el nuevo medio es ópticamente menos denso, el rayo se aleja de la normal (${t2}° > ${t1}°) y la luz va más deprisa.` });
    return { tipo, datos: { ...d, n1 }, enunciado, incognitas, solucion: pideV ? { n2, v } : { n2 }, pasos };
  }
  if (tipo === 'anguloReflexion') {
    const sup = !!d.respectoSuperficie, t1 = sup ? 90 - d.angulo : d.angulo;
    return { tipo, datos: { ...d },
      enunciado: sup ? `Un rayo llega a un espejo formando ${d.angulo}° con la superficie del espejo. ¿Cuál es el ángulo de reflexión, medido respecto a la normal?` : `Un rayo llega a un espejo con un ángulo de incidencia de ${d.angulo}° respecto a la normal. ¿Cuál es el ángulo de reflexión?`,
      incognitas: [{ id: 'thetaR', etiqueta: 'θr', unidad: '°', candidatos: [t1], tol: .2 }], solucion: { thetaR: t1 },
      pasos: sup ? [{ formula: 'La normal es perpendicular a la superficie', sustitucion: `θ₁ = 90° − ${d.angulo}°`, resultado: `θ₁ = ${t1}°` }, { formula: 'Segunda ley de la reflexión: θr = θ₁', sustitucion: `θr = ${t1}°`, resultado: `θr = ${t1}°` }]
        : [{ formula: 'Segunda ley de la reflexión: θr = θ₁', sustitucion: `θr = ${t1}°`, resultado: `θr = ${t1}°` }] };
  }
  throw new RangeError('tipo de ejercicio desconocido: ' + tipo);
}
const cap = t => t[0].toUpperCase() + t.slice(1);

// ---------- generación aleatoria ----------
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
const entero = (a, b, r) => a + Math.min(b - a, Math.floor(r() * (b - a + 1)));
const CLASE = ['aire', 'agua', 'vidrio'];
// medidas (solo «deMedida»): { m1, theta1, theta2 } leídas en el banco por el alumno. Sin ellas se simulan.
export function generar(tipo, r = Math.random, medidas = null) {
  for (let intento = 0; intento < 200; intento++) {
    if (tipo === 'anguloRefractado') {
      const m1 = pick(CLASE, r), m2 = pick(CLASE.filter(m => m !== m1), r), t1 = entero(10, 70, r), n1 = O.MEDIOS[m1].n, n2 = O.MEDIOS[m2].n;
      if (n1 * Math.sin(rad(t1)) / n2 > .9) continue; // lejos de la reflexión total
      return crear(tipo, { m1, m2, theta1: t1 });
    }
    if (tipo === 'velocidad') { const m = r() < .7 ? pick(['agua', 'vidrio'], r) : 'desconocido'; return crear(tipo, { m, n2: pick(O.DESCONOCIDOS, r) }) }
    if (tipo === 'indiceDesconocido' || tipo === 'velocidadDesconocido' || (tipo === 'deMedida' && !medidas)) {
      const m1 = pick(CLASE, r), nD = pick(O.DESCONOCIDOS, r), n1 = O.MEDIOS[m1].n, t1 = entero(20, 60, r), s = O.snell(n1, nD, t1);
      if (s.total || n1 * Math.sin(rad(t1)) / nD > .9) continue;
      const t2 = Math.round(s.theta2); if (t2 < 5 || t2 === t1) continue;
      return crear(tipo, { m1, theta1: t1, theta2: t2 });
    }
    if (tipo === 'deMedida') return crear(tipo, medidas);
    if (tipo === 'anguloReflexion') { const sup = r() < .5; return crear(tipo, { angulo: entero(sup ? 10 : 5, sup ? 80 : 85, r), respectoSuperficie: sup }) }
    throw new RangeError('tipo de ejercicio desconocido: ' + tipo);
  }
  throw new Error('no se pudo generar un caso válido');
}

// ---------- corrección ----------
// respuestas: { id: texto o número }. Devuelve { ok, porIncognita: { id: true|false|null } } (null = vacía o no numérica).
export function comprobar(ej, respuestas = {}) {
  const por = {};
  for (const inc of ej.incognitas) {
    const x = parseNumero(respuestas[inc.id]);
    if (!Number.isFinite(x)) { por[inc.id] = null; continue }
    por[inc.id] = inc.candidatos.some(c => Math.abs(x - c) <= (inc.rel ? inc.tol * Math.abs(c) : inc.tol));
  }
  return { ok: ej.incognitas.every(i => por[i.id] === true), porIncognita: por };
}
// Valor a mostrar en la solución (redondeo de los apuntes).
export function mostrar(ej, id) { const v = ej.solucion[id]; return id === 'v' ? kms(v) + ' km/s' : id === 'n2' ? coma(v, 2) : coma(v, 1) + '°' }
