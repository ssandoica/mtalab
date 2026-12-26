// Ejecutar: node ud1-1/ojo/pruebas/fisica.test.mjs — física y geometría del ojo.
import * as F from '../fisica.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
// Ojo esquemático: extremos iguales a la tabla y longitud axial constante.
for (const [A, e] of [[0, F.ESQUEMA.relajado], [1, F.ESQUEMA.acomodado]]) { const o = F.estadoOptico(A); ok(cerca(o.cristA, e.cristA) && cerca(o.cristP, e.cristP) && cerca(o.eCrist, e.eCrist) && cerca(o.camara, e.camara) && cerca(o.nCrist, e.nCrist), 'extremos ' + A) }
for (let A = 0; A <= 1; A += 0.05) { const o = F.estadoOptico(A); ok(cerca(o.zCristP + o.vitreo, F.ESQUEMA.axial, 1e-12), 'axial'); }
ok(cerca(F.estadoOptico(0).zCristA, 3.6) && cerca(F.estadoOptico(0).zCristP, 7.6) && cerca(F.estadoOptico(1).zCristA, 3.2) && cerca(F.estadoOptico(1).zCristP, 7.7), 'vértices');
// Enfoque: relajado enfoca lejos; punto próximo; 25 cm alcanzable; acomodacionPara inversa de distanciaEnfocada.
ok(F.distanciaEnfocada(0) > 1e5, 'relajado enfoca lejos'); ok(F.PUNTO_PROXIMO > 100 && F.PUNTO_PROXIMO < 200, 'punto próximo ' + F.PUNTO_PROXIMO);
{ const r = F.acomodacionPara(250); ok(r.alcanzable && r.A > 0.3 && r.A < 0.9, '25 cm alcanzable'); ok(!F.acomodacionPara(80).alcanzable, '8 cm no alcanzable') }
for (let A = 0.05; A <= 1; A += 0.05) { const d = F.distanciaEnfocada(A); ok(cerca(F.acomodacionPara(d).A, A, 1e-6), 'inversa ' + A); ok(cerca(F.zImagen(d, A), F.ESQUEMA.axial, 1e-6), 'imagen en la retina') }
for (let A = 0; A < 1; A += 0.1) ok(F.distanciaEnfocada(A + 0.1) < F.distanciaEnfocada(A), 'más acomodación, más cerca');
// Trazado: los rayos que llegan acaban sobre la retina anatómica; haz paralelo enfocado en el vértice con el ojo relajado.
for (const A of [0, 0.5, 1]) for (let y = -3; y <= 3; y += 0.25) { const t = F.trazar({ z: -20, y, dz: 1, dy: 0 }, A, 8); if (t.estado === 'retina') ok(cerca(Math.hypot(t.retina[0] - F.GLOBO.centro, t.retina[1]), F.GLOBO.retinaR, 1e-6), 'termina en la retina') }
for (let y = -4; y <= 4; y += 0.25) { const t = F.trazar({ z: -20, y, dz: 1, dy: 0 }, 0, 8.4); ok(t.estado === 'retina' && Math.abs(t.retina[1]) < (Math.abs(y) <= 2 ? 0.01 : 0.05) && cerca(t.retina[0], F.ESQUEMA.axial, 0.03), 'foco en el vértice ' + y) }
{ const d = F.distanciaEnfocada(0.7); for (const k of [-0.003, 0.003]) { const t = F.trazar({ z: -d, y: 0, dz: 1, dy: k }, 0.7, 4); ok(t.estado === 'retina' && Math.abs(t.retina[1]) < 0.03, 'objeto cercano enfocado') } }
ok(F.trazar({ z: -20, y: 3, dz: 1, dy: 0 }, 0, 4).estado === 'iris' && F.trazar({ z: -20, y: 1.5, dz: 1, dy: 0 }, 0, 4).estado === 'retina', 'el iris bloquea');
// Desenfoque: crece con la pupila; casi nulo en la distancia enfocada.
for (const d of [250, 500, 1000]) ok(F.desenfoque(d, 0, 7) > F.desenfoque(d, 0, 5) && F.desenfoque(d, 0, 5) > F.desenfoque(d, 0, 3), 'profundidad de campo ' + d);
{ const A = F.acomodacionPara(250).A; ok(F.desenfoque(250, A, 4) < 0.02 && F.desenfoque(250, 0, 4) > 0.1, 'enfocado frente a desenfocado') }
// Limbo: córnea y esclerótica comparten la cara del limbo (sin huecos ni solapes).
{ const P = F.piezas(0, 4), c = P.cornea.perfil, s = P.esclerotica.perfil, iExt = c.findIndex(p => cerca(p[0], F.GLOBO.limboExt[0], 1e-9));
  ok(cerca(s[0][0], F.GLOBO.limboExt[0], 1e-9) && cerca(s[0][1], F.GLOBO.limboExt[1], 1e-9), 'esclerótica empieza en el limbo exterior');
  ok(cerca(s.at(-1)[0], F.GLOBO.limboInt[0], 1e-9) && cerca(s.at(-1)[1], F.GLOBO.limboInt[1], 1e-9), 'esclerótica acaba en el limbo interior');
  ok(iExt >= 0 && cerca(c[iExt + 1][0], F.GLOBO.limboInt[0], 1e-9) && cerca(c[iExt + 1][1], F.GLOBO.limboInt[1], 1e-9), 'córnea: misma cara del limbo');
  ok(cerca(Math.hypot(F.GLOBO.limboExt[0], F.GLOBO.limboExt[1] - F.GLOBO.centro), 12, 1e-9) && cerca(Math.hypot(F.GLOBO.limboExt[0], F.GLOBO.limboExt[1] - 7.8), 7.8, 1e-9), 'limbo exterior en las dos esferas');
  ok(cerca(Math.hypot(F.GLOBO.limboInt[0], F.GLOBO.limboInt[1] - F.GLOBO.centro), F.GLOBO.escleraInt, 1e-9) && cerca(Math.hypot(F.GLOBO.limboInt[0], F.GLOBO.limboInt[1] - 7.05), 6.5, 1e-9), 'limbo interior en las dos esferas');
  ok(cerca(F.GLOBO.centro + F.GLOBO.retinaR, F.ESQUEMA.axial, 1e-12) && cerca(F.GLOBO.escleraInt - F.GLOBO.retinaR, F.ESPESOR_RETINA, 1e-12), 'retina: vértice óptico y apoyada en la esclerótica') }
// Piezas: estructura uniforme y geometría coherente en todo el rango.
const IDS = ['cornea', 'esclerotica', 'iris', 'pupila', 'cristalino', 'musculoCiliar', 'fibrasZonulares', 'humorVitreo', 'retina', 'fovea', 'nervioOptico'];
for (let A = 0; A <= 1; A += 0.1) for (const D of [2, 4, 8]) {
  const P = F.piezas(A, D); ok(IDS.every(k => P[k] && P[k].id === k && typeof P[k].nombre === 'string' && Array.isArray(P[k].posicion) && Array.isArray(P[k].eje) && typeof P[k].cerrado === 'boolean'), 'estructura');
  for (const k of IDS) { const p = P[k]; if (p.perfil) ok(p.perfil.every(([r, z]) => Number.isFinite(r) && Number.isFinite(z) && r >= -1e-12), 'perfil válido ' + k); if (p.puntos) ok(p.puntos.flat(2).every(Number.isFinite), 'puntos ' + k) }
  const o = F.estadoOptico(A), cr = P.cristalino.perfil; ok(cerca(cr[0][1], o.zCristA, 1e-9) && cerca(cr.at(-1)[1], o.zCristP, 1e-9), 'cristalino con los vértices ópticos');
  // Iris delante del cristalino y dentro de la pared; ciliar dentro de la pared.
  const pu = P.pupila; ok(pu.posicion[2] < F.estadoOptico(A).zCristA + 10 && pu.radio === Math.min(4.2, Math.max(0.5, D / 2)), 'pupila');
  for (const [r, z] of P.iris.perfil) { if (r <= F.radioCristalino(A)) { const zc = o.zCristA + o.cristA - Math.sqrt(o.cristA ** 2 - r * r); ok(z < zc, 'iris delante del cristalino') } ok(r <= F.radioParedInterior(z) + 1e-9, 'iris dentro') }
  for (const [r, z] of P.musculoCiliar.perfil) ok(r <= F.radioParedInterior(z) + 1e-9 && r >= F.rCiliar(A) - 1e-9, 'ciliar dentro');
  ok(cerca(P.fibrasZonulares.tension, 1 - A, 1e-12) && P.fibrasZonulares.puntos.length === 2 * F.FIBRAS.n, 'fibras');
}
{ const f = [0, 0.25, 0.5, 0.75, 1].map(A => F.piezas(A, 4).fibrasZonulares.flecha); ok(f[0] === 0 && f.every((v, i) => !i || v > f[i - 1]), 'las fibras se comban al acomodar'); }
{ const r = [0, 0.5, 1].map(A => F.piezas(A, 4).musculoCiliar.rInterior); ok(r[0] > r[1] && r[1] > r[2], 'el ciliar se contrae'); }
{ const P = F.piezas(0, 4), d = P.nervioOptico.papila; ok(cerca(Math.hypot(d.centro[0], d.centro[2] - F.GLOBO.centro), F.GLOBO.retinaR, 1e-9) && d.centro[0] < 0, 'papila en la retina, lado nasal');
  const arcoF = F.GLOBO.retinaR * Math.acos((d.centro[2] - F.GLOBO.centro) / F.GLOBO.retinaR); ok(cerca(arcoF, F.NERVIO.distanciaFovea, 1e-9), 'papila a 4 mm de la fóvea') }
// Pupila: Moon y Spencer y dinámica asimétrica (90 % en 0,3 s / 1,5 s).
ok(cerca(F.pupila(1), 4.9) && F.pupila(1e-4) > 7 && F.pupila(1e4) < 2.2, 'pupila(L)'); for (let e = -5; e < 5; e += 0.5) ok(F.pupila(10 ** (e + 0.5)) < F.pupila(10 ** e), 'monótona');
ok(cerca(F.pasoPupila(7, 3, 0.3), 3 + 0.4, 1e-9) && cerca(F.pasoPupila(3, 7, 1.5), 7 - 0.4, 1e-9), 'tiempos de la pupila');
ok(F.pasoPupila(7, 3, 0.3) - 3 < 7 - F.pasoPupila(3, 7, 0.3), 'se cierra más rápido que se abre');
// Visión y fotorreceptores.
ok(F.vision(0.001).regimen === 'escotopica' && F.vision(0.1).regimen === 'mesopica' && F.vision(100).regimen === 'fotopica', 'regímenes');
ok(F.vision(0.001).saturacion === 0 && F.vision(100).saturacion === 1, 'color');
for (let e = 0; e <= 20; e += 0.1) { const d = F.densidad(e); ok(d.conos > 0, 'hay conos en toda la retina'); if (e <= F.ZONA_SIN_BASTONES) ok(d.bastones === 0, 'sin bastones en el centro') }
ok(F.densidad(0).conos === 1 && F.densidad(5).bastones > F.densidad(5).conos && F.densidad(0).conos > F.densidad(1).conos, 'conos en la fóvea, bastones en la periferia');
ok(F.adaptacion(5, 'luz') > F.adaptacion(5, 'oscuridad') && F.adaptacion(1800) > F.adaptacion(300), 'adaptación');
console.log(`ojo · física y geometría: ${n} comprobaciones correctas`);
