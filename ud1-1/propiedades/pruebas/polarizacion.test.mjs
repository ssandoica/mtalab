// Ejecutar: node ud1-1/propiedades/pruebas/polarizacion.test.mjs
import * as P from '../polarizacion.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a} frente a ${b}`);
const rechaza = fn => { n++; try { fn() } catch (e) { if (e instanceof RangeError) return; throw e } throw Error('Debía rechazar') };

// Ejes de los filtros.
ok(P.normalizarEje(180) === 0 && P.normalizarEje(-30) === 150 && P.normalizarEje(270) === 90, 'girar 180° deja el mismo filtro');
ok(P.anguloEntre(10, 170) === 20 && P.anguloEntre(0, 90) === 90 && P.anguloEntre(45, 45) === 0, 'ángulo entre ejes');
rechaza(() => P.normalizarEje(NaN));

// Un filtro con luz no polarizada deja pasar la mitad, gire como gire.
for (let a = -180; a <= 360; a += 7.5) ok(P.transmisionFiltro(null, a) === 0.5, 'no polarizada → 50 % ' + a);

// Polarizador y analizador (diapositivas 59–60): máximo con los ejes paralelos y nada con los ejes cruzados.
for (let p = -90; p <= 270; p += 15) {
  const par = P.banco({ polarizador: p, analizador: p }), cruz = P.banco({ polarizador: p, analizador: p + 90 });
  cerca(par.total, 0.5, 1e-12, 'paralelos ' + p); ok(par.porcentajeAnalizador === 100 && par.porcentajeTotal === 50, 'porcentajes paralelos');
  cerca(cruz.total, 0, 1e-12, 'cruzados ' + p); ok(cruz.extincion && cruz.porcentajeAnalizador === 0, 'extinción a 90°');
}
// Al girar el analizador la luz baja sin saltos de máxima a nada y vuelve a subir.
let previo = 2;
for (let a = 0; a <= 90; a++) { const t = P.banco({ polarizador: 0, analizador: a }).total; ok(t <= previo + 1e-15, 'baja al girar ' + a); previo = t }
for (let a = 0; a <= 180; a++) cerca(P.banco({ analizador: a }).total, P.banco({ analizador: 180 - a }).total, 1e-12, 'simetría');
// Valores que verá el alumno.
for (const [a, pc] of [[0, 100], [30, 75], [45, 50], [60, 25], [90, 0]]) ok(P.banco({ polarizador: 0, analizador: a }).porcentajeAnalizador === pc, `${a}° → ${pc} %`);
ok(P.banco({ polarizador: 0, analizador: 60 }).porcentajeTotal === 13, 'total con 60°');
// Sin polarizador, el analizador solo ve luz no polarizada.
for (let a = 0; a < 180; a += 10) { const b = P.banco({ analizador: a, conPolarizador: false }); ok(b.porcentajeAnalizador === 50 && b.anguloEntreFiltros === null, 'solo analizador') }
// Sin ningún filtro sale todo, y sin plano de oscilación.
{ const b = P.banco({ conPolarizador: false, conAnalizador: false }); ok(b.total === 1 && b.porcentajeAnalizador === null && b.tramos.length === 1 && b.tramos[0].plano === null, 'sin filtros') }
// El plano de oscilación tras cada filtro es el eje del filtro.
{ const b = P.banco({ polarizador: 20, analizador: 200 + 45 }); ok(b.tramos[1].plano === 20 && b.tramos[2].plano === 65, 'planos'); cerca(b.total, 0.25, 1e-12, '45°') }
rechaza(() => P.banco({ polarizador: NaN }));

// Orientaciones de la luz no polarizada: deterministas, repartidas y sin dirección preferida.
{ const xs = Array.from({ length: 20000 }, (_, k) => P.orientacionAleatoria(k));
  ok(xs.every(x => x >= 0 && x < 180), 'rango'); ok(P.orientacionAleatoria(42) === P.orientacionAleatoria(42), 'determinista');
  const cajas = new Array(18).fill(0); xs.forEach(x => cajas[Math.floor(x / 10)]++);
  ok(cajas.every(c => Math.abs(c - 20000 / 18) < 150), 'reparto uniforme ' + cajas);
  let cs = 0, sn = 0; xs.forEach(x => { cs += Math.cos(2 * x * Math.PI / 180); sn += Math.sin(2 * x * Math.PI / 180) });
  ok(Math.hypot(cs, sn) / xs.length < .02, 'sin plano preferido'); }

// Fresnel: conservación, reflexión a incidencia normal y ángulo de Brewster.
for (const m of [1.33, 1.5, 1.89]) for (let t = 0; t < 90; t += 0.5) {
  const f = P.fresnel(1, m, t); cerca(f.Rs + f.Ts, 1, 1e-12, 's'); cerca(f.Rp + f.Tp, 1, 1e-12, 'p');
  ok(f.Rs >= f.Rp - 1e-15, 's se refleja al menos tanto como p ' + m + ' ' + t);
}
cerca(P.fresnel(1, 1.5, 0).Rs, 0.04, 1e-12, 'vidrio de frente: 4 %'); cerca(P.fresnel(1, 1.33, 0).Rp, 0.02006, 1e-4, 'agua de frente: 2 %');
cerca(P.anguloBrewster('agua'), 53.06, .01, 'Brewster agua'); cerca(P.anguloBrewster('vidrio'), 56.31, .01, 'Brewster vidrio');
cerca(P.anguloBrewster(1.5), P.anguloBrewster('vidrio'), 1e-12, 'n numérico');
for (const m of ['agua', 'vidrio']) {
  const b = P.anguloBrewster(m), nm = m === 'agua' ? 1.33 : 1.5; cerca(P.fresnel(1, nm, b).Rp, 0, 1e-12, 'en Brewster no se refleja p');
  cerca(P.polarizacionReflejo(m, b), 1, 1e-9, 'reflejo totalmente polarizado en Brewster');
  cerca(P.fresnel(1, nm, b).theta2 + b, 90, 1e-9, 'reflejado ⟂ refractado');
  ok(P.polarizacionReflejo(m, 0) < 1e-12, 'de frente el reflejo no está polarizado');
  ok(P.polarizacionReflejo(m, b - 15) < .97 && P.polarizacionReflejo(m, b + 15) < .97, 'lejos de Brewster, parcial');
}
rechaza(() => P.fresnel(1, 1.5, 90)); rechaza(() => P.anguloBrewster('mercurio')); rechaza(() => P.anguloBrewster(0.5));

// Cámara con filtro polarizador (diapositiva 62).
for (const m of ['agua', 'vidrio']) {
  const B = P.anguloBrewster(m);
  for (let t = 0; t < 89; t += 1) {
    const sin = P.camara({ medio: m, theta: t }), mejor = P.camara({ medio: m, theta: t, filtro: 90 }), peor = P.camara({ medio: m, theta: t, filtro: 0 });
    cerca(sin.reflejo + sin.fondo, 1, 1e-12, 'sin filtro llega todo');
    ok(sin.exposicion === 1 && mejor.exposicion === 2, 'exposición');
    // Con el filtro, el reflejo nunca crece; el mejor giro es 90° y el peor 0°.
    for (let phi = 0; phi <= 180; phi += 5) {
      const c = P.camara({ medio: m, theta: t, filtro: phi });
      ok(c.reflejo <= sin.reflejo + 1e-15 && c.reflejo >= mejor.reflejo - 1e-15 && c.reflejo <= peor.reflejo + 1e-15, `giro ${phi} a ${t}°`);
      cerca(c.reflejo + c.fondo, 0.5, 1e-12, 'un filtro ideal se queda la mitad de la luz no polarizada');
      ok(c.reflejoRestante >= 0 && c.reflejoRestante <= 1 + 1e-12, 'restante en rango');
    }
    cerca(mejor.reflejo, sin.Rp / 2, 1e-15, 'mínimo = Rp/2'); cerca(mejor.reflejoMinimo, mejor.reflejo, 1e-15, 'reflejoMinimo');
    // Solo cerca de Brewster el reflejo desaparece del todo.
    if (Math.abs(t - B) > 5) ok(mejor.reflejoRestante > 0.005, `lejos de Brewster no se borra (${m} ${t}°)`);
    // El filtro quita mucho más reflejo que fondo cuando se gira bien.
    if (t > 20) ok(mejor.reflejoRestante < mejor.fondoRestante, 'quita sobre todo el reflejo');
  }
  ok(P.camara({ medio: m, theta: B, filtro: 90 }).reflejo < 1e-15, 'en Brewster se borra');
  cerca(P.camara({ medio: m, theta: 0, filtro: 37 }).reflejoRestante, 0.5, 1e-12, 'de frente el giro no cambia nada');
  // Con el mejor giro, el mínimo del reflejo está justo en Brewster.
  let tMin = 0, rMin = 9; for (let t = 0; t < 89; t += .01) { const r = P.camara({ medio: m, theta: t, filtro: 90 }).reflejoRestante; if (r < rMin) { rMin = r; tMin = t } }
  cerca(tMin, B, .02, 'el reflejo mínimo se encuentra experimentalmente en Brewster');
}
rechaza(() => P.camara({ filtro: NaN })); rechaza(() => P.camara({ medio: 'aceite' }));

console.log(`propiedades/polarizacion.js: ${n} comprobaciones correctas`);
