// Ejecutar: node ud1-1/propiedades/pruebas/ejercicios.test.mjs
import * as E from '../ejercicios.js';
import * as O from '../optica.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const rad = g => g * Math.PI / 180;
// Generador pseudoaleatorio reproducible (mulberry32).
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

// Lectura de números en castellano.
const P = E.parseNumero;
ok(P('30,7') === 30.7 && P('30.7') === 30.7 && P(' 30,7 ° ') === 30.7, 'decimales');
ok(P('200.000') === 200000 && P('158.700 km/s') === 158700 && P('200000') === 200000 && P('1.234.567') === 1234567, 'miles con punto');
ok(P('1,89') === 1.89 && P('1.89') === 1.89 && P('2') === 2, 'índices');
ok(Number.isNaN(P('')) && Number.isNaN(P('abc')) && Number.isNaN(P('3,4,5')) && Number.isNaN(P(null)), 'texto no numérico');
ok(E.kms(200000) === '200.000' && E.kms(158730.2) === '158.700' && E.kms(225563.9) === '225.600', 'formato de velocidades');

// Ejemplos resueltos de los apuntes y del examen.
{ const e = E.crear('anguloRefractado', { m1: 'aire', m2: 'vidrio', theta1: 50 });
  ok(E.comprobar(e, { theta2: '30,7' }).ok && E.comprobar(e, { theta2: '30,71' }).ok, 'EJ. 1a acepta 30,7°');
  ok(!E.comprobar(e, { theta2: '31' }).ok && !E.comprobar(e, { theta2: '50' }).ok && !E.comprobar(e, { theta2: '59,3' }).ok, 'EJ. 1a rechaza 31°, 50° y el complementario');
  ok(e.pasos[0].sustitucion === 'sen θ₂ = (1 · sen 50°) / 1,50 = 0,766 / 1,50 = 0,511', 'EJ. 1a: sustitución como en los apuntes: ' + e.pasos[0].sustitucion);
  ok(e.pasos[0].resultado === 'θ₂ = arcsen(0,511) ≈ 30,7°', 'EJ. 1a: resultado');
  ok(/se acerca a la normal/.test(e.pasos[1].nota), 'EJ. 1a: explicación') }
{ const e = E.crear('velocidad', { m: 'vidrio' }); ok(E.comprobar(e, { v: '200.000' }).ok && E.comprobar(e, { v: 200000 }).ok && !E.comprobar(e, { v: '300.000' }).ok && !E.comprobar(e, { v: '450.000' }).ok, 'EJ. 1b: 200.000 km/s');
  ok(e.pasos[0].sustitucion === 'v = 300.000 / 1,50' && e.pasos[0].resultado === 'v ≈ 200.000 km/s', 'EJ. 1b: pasos') }
{ const e = E.crear('velocidadDesconocido', { m1: 'agua', theta1: 37, theta2: 25 });
  ok(E.comprobar(e, { n2: '1,89', v: '158.700' }).ok, 'EJ. 2 con el redondeo de los apuntes');
  ok(E.comprobar(e, { n2: '1,894', v: '158.400' }).ok, 'EJ. 2 con el valor exacto');
  ok(E.comprobar(e, { n2: '1,891', v: '158.646' }).ok, 'EJ. 2 arrastrando senos a 3 decimales');
  const mal = E.comprobar(e, { n2: '1,33', v: '225.564' }); ok(!mal.ok && mal.porIncognita.n2 === false && mal.porIncognita.v === false, 'EJ. 2 rechaza los datos del agua');
  ok(E.comprobar(e, { n2: '1,89', v: '' }).porIncognita.v === null, 'respuesta vacía = null');
  ok(e.pasos[0].sustitucion === 'n₂ = (1,33 · sen 37°) / sen 25° = (1,33 · 0,602) / 0,423 = 0,800 / 0,423', 'EJ. 2: sustitución como en los apuntes: ' + e.pasos[0].sustitucion);
  ok(e.pasos[0].resultado === 'n₂ ≈ 1,89' && e.pasos[1].sustitucion === 'v = 300.000 / 1,89' && e.pasos[1].resultado === 'v ≈ 158.700 km/s', 'EJ. 2: resultados') }
{ const e = E.crear('anguloRefractado', { m1: 'aire', m2: 'agua', theta1: 30 }); ok(E.comprobar(e, { theta2: '22,1' }).ok && E.comprobar(e, { theta2: '22' }).ok && !E.comprobar(e, { theta2: '21,5' }).ok && !E.comprobar(e, { theta2: '30' }).ok, 'examen RA1: 22,1° (también 22°); rechaza 21,5° y 30°') }
{ const e = E.crear('anguloReflexion', { angulo: 30, respectoSuperficie: true }); ok(E.comprobar(e, { thetaR: 60 }).ok && !E.comprobar(e, { thetaR: 30 }).ok, 'reflexión: 30° con la superficie → 60° con la normal') }
ok((() => { try { E.crear('anguloRefractado', { m1: 'vidrio', m2: 'aire', theta1: 60 }); return false } catch (e) { return e instanceof RangeError } })(), 'no crea casos con reflexión total');

// Generación aleatoria: 2000 por tipo.
for (const [tipo] of E.TIPOS) {
  const r = rng(tipo.length * 7919);
  for (let k = 0; k < 2000; k++) {
    const e = E.generar(tipo, r);
    ok(e.enunciado && e.incognitas.length && e.pasos.length >= 2 || tipo === 'velocidad' || tipo === 'anguloReflexion' && e.pasos.length >= 1, tipo + ': completo');
    ok(!/NaN|undefined|null/.test(e.enunciado + JSON.stringify(e.pasos)), tipo + ': sin valores rotos: ' + e.enunciado);
    // La solución exacta se acepta; desplazada claramente, se rechaza.
    const buena = {}, mala = {}; for (const i of e.incognitas) { const c = i.candidatos[0], d = i.rel ? Math.abs(c) * i.tol * 3 + 1 : i.tol * 3; buena[i.id] = E.coma(c, 4); mala[i.id] = E.coma(c + d, 4) }
    ok(E.comprobar(e, buena).ok, tipo + ': acepta la buena'); ok(!E.comprobar(e, mala).ok, tipo + ': rechaza la mala');
    // Lo que se muestra en la solución también se acepta.
    const mostrado = {}; for (const i of e.incognitas) mostrado[i.id] = E.mostrar(e, i.id); ok(E.comprobar(e, mostrado).ok, tipo + ': acepta el valor mostrado ' + JSON.stringify(mostrado));
    // Coherencia física.
    if (tipo === 'anguloRefractado') { const { n1, n2, theta1 } = e.datos; ok(!O.snell(n1, n2, theta1).total && Math.abs(n1 * Math.sin(rad(theta1)) - n2 * Math.sin(rad(e.solucion.theta2))) < 1e-9, 'Snell se cumple') }
    if (tipo === 'indiceDesconocido' || tipo === 'velocidadDesconocido' || tipo === 'deMedida') { const { n1, theta1, theta2 } = e.datos; ok(theta2 !== theta1 && (e.solucion.n2 > n1) === (theta2 < theta1), 'más denso ↔ se acerca a la normal'); ok(e.solucion.n2 > 1, 'n₂ > 1') }
    if (e.solucion.v) ok(e.solucion.v < O.C_KMS, 'v < c');
  }
}
// «deMedida» con las medidas del alumno: se corrige con sus propios números.
{ const e = E.generar('deMedida', Math.random, { m1: 'aire', theta1: 40, theta2: 26 }); const n2 = Math.sin(rad(40)) / Math.sin(rad(26));
  ok(E.comprobar(e, { n2: E.coma(n2, 2), v: E.kms(300000 / n2) }).ok, 'deMedida acepta su cálculo'); ok(/has medido θ₁ = 40°/.test(e.enunciado), 'deMedida cita sus medidas') }
console.log('propiedades/ejercicios.js: ' + n + ' comprobaciones correctas');
