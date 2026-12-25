// Ejecutar: node ud1-1/propiedades/pruebas/optica.test.mjs
import * as O from '../optica.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a} frente a ${b}`);
const rechaza = fn => { n++; try { fn() } catch (e) { if (e instanceof RangeError) return; throw e } throw Error('Debía rechazar') };
const rad = g => g * Math.PI / 180;

// Datos de clase.
ok(O.C_KMS === 300000 && O.MEDIOS.aire.n === 1 && O.MEDIOS.agua.n === 1.33 && O.MEDIOS.vidrio.n === 1.5, 'datos de clase');
ok(O.DESCONOCIDOS.includes(1.89) && O.DESCONOCIDOS.every(d => ![1, 1.33, 1.5].includes(d)), 'medios desconocidos');
// n = c/v (apuntes y EJ. 1).
ok(O.velocidad(1.5) === 200000, 'v en vidrio = 200.000 km/s');
cerca(O.velocidad(1.33), 225563.9, .1, 'v en agua'); cerca(O.indice(200000), 1.5, 1e-12, 'n = c/v');
cerca(O.velocidad(1.89), 158730.2, .1, 'EJ. 2 con n redondeado');
rechaza(() => O.velocidad(0)); rechaza(() => O.snell(1, 1.5, 95)); rechaza(() => O.snell(1, NaN, 30));

// Ley de Snell con los ejemplos de los apuntes y del examen.
cerca(O.snell(1, 1.5, 50).theta2, 30.71, .01, 'EJ. 1: aire → vidrio a 50°');
cerca(O.snell(1, 1.33, 30).theta2, 22.08, .01, 'examen RA1: aire → agua a 30°');
cerca(1.33 * Math.sin(rad(37)) / Math.sin(rad(25)), 1.894, .001, 'EJ. 2: n₂');
ok(O.snell(1, 1.5, 0).theta2 === 0, 'a 0° no se desvía');
for (const [a, b] of [[1, 1.33], [1, 1.5], [1.33, 1.5]]) for (let t = 1; t < 90; t += 4) {
  const s = O.snell(a, b, t); ok(s.theta2 < t, `más denso → se acerca a la normal ${a}→${b} ${t}°`);
  cerca(O.snell(b, a, s.theta2).theta2, t, 1e-9, 'el camino de la luz es reversible');
  cerca(a * Math.sin(rad(t)), b * Math.sin(rad(s.theta2)), 1e-12, 'n₁ sen θ₁ = n₂ sen θ₂');
}
// Reflexión total (solo se representa; no es contenido evaluable).
ok(O.snell(1.5, 1, 45).total && O.snell(1.5, 1, 45).theta2 === null, 'vidrio → aire a 45°: no sale');
ok(!O.snell(1.5, 1, 40).total, 'vidrio → aire a 40°: sale'); ok(O.snell(1.33, 1, 50).total, 'agua → aire a 50°');
ok(!O.snell(1, 1.5, 89.9).total, 'hacia un medio más denso nunca hay reflexión total');

// Brillo del rayo reflejado (Fresnel, solo dibujo): 4 % a incidencia normal aire-vidrio, crece con el ángulo, 1 en la reflexión total.
cerca(O.brilloReflejado(1, 1.5, 0), .04, 1e-12, 'R normal aire-vidrio');
cerca(O.brilloReflejado(1, 1.33, 0), ((1.33 - 1) / 2.33) ** 2, 1e-12, 'R normal aire-agua');
ok(O.brilloReflejado(1, 1.5, 80) > O.brilloReflejado(1, 1.5, 40), 'R crece hacia incidencia rasante');
ok(O.brilloReflejado(1.5, 1, 45) === 1, 'R = 1 con reflexión total');
ok(O.brilloReflejado(1.5, 1, 41.8) > .7, 'R se acerca a 1 justo antes de la reflexión total');
for (let t = 0; t < 90; t += 5) { const R = O.brilloReflejado(1, 1.5, t); ok(R >= 0 && R <= 1, 'R en [0,1]') }

// Vectores.
for (let a = 0; a < 360; a += 15) { cerca(O.anguloDe(O.dirDe(a)), a, 1e-9, 'dirDe/anguloDe ' + a) }
{ const r = O.reflejar(O.dirDe(-45), [0, 1]); cerca(O.anguloDe(r), 45, 1e-9, 'reflejar en un espejo horizontal') }
ok(O.refractar(O.dirDe(-90 + 45), [0, -1].map(x => -x), 1.5, 1) === null, 'refractar devuelve null en reflexión total');

// Trazado · reflexión en un espejo (segunda ley) con giro de la superficie.
for (const giro of [-30, 0, 20]) for (const th of [10, 35, 60]) {
  const esc = O.MONTAJES.reflexion('espejo', giro), nrm = giro + 90, dentro = nrm + 180 - th; // el rayo llega con ángulo th respecto a la normal
  const ori = O.dirDe(nrm - th).map(x => x * 5), tr = O.trazar(esc, { origen: ori, dir: dentro });
  const ch = tr[0].choque; ok(ch && ch.superficie === 'espejo', 'choca con el espejo');
  cerca(ch.theta_i, th, 1e-6, `θi espejo giro ${giro}`); cerca(ch.theta_r, th, 1e-6, 'θr = θi');
  const ref = tr.find(t => t.tipo === 'reflejado'); const d = [ref.b[0] - ref.a[0], ref.b[1] - ref.a[1]];
  cerca(Math.acos((d[0] * ch.normal[0] + d[1] * ch.normal[1]) / Math.hypot(...d)) * 180 / Math.PI, th, 1e-6, 'el reflejado forma θi con la normal');
  ok(Math.abs(ch.punto[0]) < 1e-6 && Math.abs(ch.punto[1]) < 1e-6, 'choca en el centro');
}
// Superficie mate: muchos rayos difusos y ningún ángulo de reflexión medible. Mixta: especular + difusa.
{ const tr = O.trazar(O.MONTAJES.reflexion('mate'), { origen: [-3, 3], dir: -45 }); ok(tr.filter(t => t.tipo === 'difuso').length === 15 && !tr.some(t => t.tipo === 'reflejado') && tr[0].choque.theta_r === null, 'mate: difusa') }
{ const tr = O.trazar(O.MONTAJES.reflexion('mixta'), { origen: [-3, 3], dir: -45 }); ok(tr.some(t => t.tipo === 'reflejado') && tr.some(t => t.tipo === 'difuso'), 'mixta: especular y difusa') }
// Cromática (refleja el rojo): con luz blanca sale una banda roja; con luz verde no se refleja nada.
{ const tr = O.trazar(O.MONTAJES.reflexion('cromatica'), { origen: [-3, 3], dir: -45 }); const r = tr.find(t => t.tipo === 'reflejado'); ok(r && r.lambda.banda[0] === 600, 'cromática: banda roja') }
{ const tr = O.trazar(O.MONTAJES.reflexion('cromatica'), { origen: [-3, 3], dir: -45, lambda: 532 }); ok(!tr.some(t => t.tipo === 'reflejado'), 'cromática: el verde no se refleja') }
{ const tr = O.trazar(O.MONTAJES.reflexion('cromatica'), { origen: [-3, 3], dir: -45, lambda: 650 }); ok(tr.some(t => t.tipo === 'reflejado'), 'cromática: el rojo sí') }

// Trazado · interfaz plana (medio 1 arriba): coincide con Snell, más el rayo reflejado parcial.
for (const [m1, m2] of [['aire', 'agua'], ['aire', 'vidrio'], ['agua', 'vidrio'], ['vidrio', 'agua'], ['agua', 'aire']]) for (const th of [5, 20, 40, 47, 60]) {
  const n1 = O.MEDIOS[m1].n, n2 = O.MEDIOS[m2].n, esc = O.MONTAJES.interfaz(n1, n2);
  const tr = O.trazar(esc, { origen: O.dirDe(90 + th).map(x => x * 4), dir: -90 + th }), ch = tr[0].choque, s = O.snell(n1, n2, th);
  cerca(ch.theta_i, th, 1e-6, `θi ${m1}→${m2} ${th}°`); ok(tr[0].n === n1, 'el incidente va por el medio 1');
  if (s.total) { ok(ch.total && ch.theta_t === null && !tr.some(t => t.tipo === 'refractado'), 'reflexión total en el trazado'); const r = tr.find(t => t.tipo === 'reflejado'); cerca(r.brillo, 1, 1e-12, 'toda la luz se refleja') }
  else { cerca(ch.theta_t, s.theta2, 1e-6, 'θt = Snell'); const t = tr.find(x => x.tipo === 'refractado'), r = tr.find(x => x.tipo === 'reflejado'); ok(t.n === n2, 'el refractado va por el medio 2'); const R = O.brilloReflejado(n1, n2, th); cerca(t.brillo, 1 - R, 1e-9, 'el refractado lleva 1 − R'); ok(R < .01 ? !r : Math.abs(r.brillo - R) < 1e-9, 'el reflejado lleva R (si supera el umbral de dibujo)'); ok(t.b[1] < 0, 'el refractado sigue hacia el medio 2') }
}
// Interfaz girada: los ángulos respecto a la normal no cambian al girar todo el montaje.
{ const g = 25, esc = O.MONTAJES.interfaz(1, 1.5, g), th = 50, tr = O.trazar(esc, { origen: O.dirDe(g + 90 + th).map(x => x * 4), dir: g - 90 + th }); cerca(tr[0].choque.theta_t, 30.71, .01, 'EJ. 1 con el montaje girado') }

// Trazado · semicilindro: por la cara curva hacia el centro entra sin desviarse; en la cara plana se cumple Snell.
for (const th of [10, 30, 41, 42, 60]) {
  const esc = O.MONTAJES.semicilindro(1.5), dentro = 90 - th; // llega al centro desde abajo (por la parte curva) con ángulo th respecto a la normal de la cara plana
  const ori = O.dirDe(dentro + 180).map(x => x * 5), tr = O.trazar(esc, { origen: ori, dir: dentro });
  const curva = tr[0].choque; cerca(curva.theta_i, 0, 1e-6, 'entra perpendicular a la cara curva'); cerca(curva.theta_t, 0, 1e-6, 'sin desviarse');
  const dentroT = tr.find(t => t.tipo === 'refractado' && t.generacion === 1); ok(dentroT.n === 1.5, 'va por el vidrio'); cerca(dentroT.b[0], 0, 1e-6, 'llega al centro de la cara plana'); cerca(dentroT.b[1], 0, 1e-6, 'llega al centro');
  const plana = dentroT.choque; cerca(plana.theta_i, th, 1e-6, 'θi en la cara plana'); const s = O.snell(1.5, 1, th);
  if (s.total) ok(plana.total && !tr.some(t => t.tipo === 'refractado' && t.generacion === 2), `reflexión total a ${th}°`);
  else cerca(plana.theta_t, s.theta2, 1e-6, `Snell en la cara plana a ${th}°`);
}
ok(O.medioEn(O.MONTAJES.semicilindro(1.5), [0, -1]) === 1.5 && O.medioEn(O.MONTAJES.semicilindro(1.5), [0, 1]) === 1, 'dentro y fuera del semicilindro');

// Dispersión: vidrio con n = 1,50 en el amarillo; el violeta se desvía más que el rojo.
cerca(O.nVidrio(589.3), 1.5, 1e-12, 'n = 1,50 en el amarillo');
ok(O.nVidrio(400) > O.nVidrio(500) && O.nVidrio(500) > O.nVidrio(700), 'n mayor para λ cortas');
cerca(O.nVidrio(400) - O.nVidrio(700), .0174, .001, 'variación de un vidrio óptico común');
ok(O.desviacionPrisma(400, 50) > O.desviacionPrisma(550, 50) && O.desviacionPrisma(550, 50) > O.desviacionPrisma(700, 50), 'el violeta se desvía más');
ok(O.desviacionPrisma(589.3, 20) === null || O.desviacionPrisma(589.3, 20) > 0, 'prisma: sale o no sale, sin NaN');
ok(O.desviacionPrisma(589.3, 15) === null, 'con poca incidencia no sale por la segunda cara (n = 1,5)');
// El trazado por el prisma reproduce la fórmula de la desviación para cada color.
for (const l of [400, 500, 589.3, 650, 700]) for (const inc of [40, 50, 60]) {
  const esc = O.MONTAJES.prisma(0), cara = [O.dirDe(210).map(x => x * 3 / Math.sqrt(3)), O.dirDe(90).map(x => x * 3 / Math.sqrt(3))];
  const mid = [(cara[0][0] + cara[1][0]) / 2, (cara[0][1] + cara[1][1]) / 2], nrm = 150; // normal exterior de la cara izquierda
  const dir = nrm + 180 + inc, ori = [mid[0] - 4 * Math.cos(dir * Math.PI / 180), mid[1] - 4 * Math.sin(dir * Math.PI / 180)];
  const tr = O.trazar(esc, { origen: ori, dir, lambda: l }), sale = tr.find(t => t.tipo === 'refractado' && t.generacion === 2);
  const dv = O.desviacionPrisma(l, inc); if (dv === null) { ok(!sale, 'no sale si la fórmula dice que no'); continue }
  const ds = [sale.b[0] - sale.a[0], sale.b[1] - sale.a[1]], giro = ((dir - O.anguloDe(ds)) % 360 + 360) % 360;
  cerca(giro, dv, 1e-6, `desviación trazada ${l} nm, ${inc}°`);
}
{ const esp = O.trazarEspectro(O.MONTAJES.prisma(0), { origen: [-6, -.3], dir: 10 }); ok(esp.length === 31 && esp.every(e => e.tramos.length > 2), 'trazado de la luz blanca por λ') }

// Medición: los choques medibles traen θi y θt.
{ const tr = O.trazar(O.MONTAJES.interfaz(1, 1.33), { origen: O.dirDe(120).map(x => x * 4), dir: -60 }), m = O.angulosMedibles(tr); ok(m.length >= 1 && Math.abs(m[0].theta_i - 30) < 1e-6 && Math.abs(m[0].theta_t - 22.08) < .01, 'ángulos medibles') }
console.log('propiedades/optica.js: ' + n + ' comprobaciones correctas');
