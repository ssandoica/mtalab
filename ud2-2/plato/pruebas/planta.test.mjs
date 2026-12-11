// Pruebas de planta.js (node pruebas/planta.test.mjs)
import * as P from '../planta.js';
import * as F from '../fisica.js';
let n = 0; const ok = (c, m) => { if (!c) throw new Error('Falla: ' + m); n++ };
const casi = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
const foco = (pos, apunta, extra = {}) => ({ id: 'x', tipo: 'fresnel', encendida: true, nivel: 100, pos, apunta, carro: 0.5, palas: null, modificador: null, ...extra });
// Orientación: pan 0 hacia el fondo (−z), +90 hacia +x, tilt negativo hacia abajo.
ok(casi(P.orientacion(foco([0, 2, 2], [0, 2, 0])).pan, 0), 'pan hacia el fondo');
ok(casi(P.orientacion(foco([0, 2, 0], [1, 2, 0])).pan, 90), 'pan hacia la derecha');
ok(casi(P.orientacion(foco([0, 2, 0], [-1, 2, 0])).pan, -90), 'pan hacia la izquierda');
ok(casi(Math.abs(P.orientacion(foco([0, 2, -1], [0, 2, 1])).pan), 180), 'pan hacia cámara');
ok(casi(P.orientacion(foco([0, 2, 2], [0, 1, 1])).tilt, -45), 'tilt −45');
ok(casi(P.orientacion(foco([0, 3, 0.001], [0, 0, 0])).tilt, -90, 0.1), 'cenital');
// Ficha: distancias, numeración, estado y lux de cada luz sola.
const e = F.estadoInicial(); e.geometria = null;
e.luminarias.push(foco([1, 2.5, -1], [0, 1.5, 0], { id: 'apagada', encendida: false }));
const fi = P.ficha(e, { zPared: -2.6 });
ok(fi.length === e.luminarias.length && fi.every((r, i) => r.n === i + 1), 'numeración 1…N');
const c = F.SUJETO.centro;
fi.forEach((r, i) => { const f = e.luminarias[i]; ok(casi(r.dSujeto, Math.hypot(f.pos[0] - c[0], f.pos[1] - c[1], f.pos[2] - c[2])), 'distancia al sujeto ' + r.id); ok(casi(r.dFondo, f.pos[2] + 2.6), 'distancia al fondo ' + r.id); ok(casi(r.altura, f.pos[1]), 'altura ' + r.id) });
const ap = fi.find(r => r.id === 'apagada'); ok(!ap.on && ap.E === null, 'apagada sin lectura');
for (const r of fi.filter(r => r.on)) ok(casi(r.E, F.medir(e, 'sujeto', r.id)), 'E de ' + r.id + ' igual que el fotómetro');
ok(casi(fi[0].cct, F.cctEfectiva(e.luminarias[0])), 'CCT');
// Lámina: SVG válido, escala normalizada y un número por foco.
const L = P.lamina(e, { titulo: 'A & B <prueba>', alumno: 'Ana' });
ok(L.svg.startsWith('<svg') && L.svg.trim().endsWith('</svg>'), 'svg completo');
ok([20, 25, 30, 40, 50, 75, 100].includes(L.escala), 'escala normalizada');
ok(L.svg.includes('A &amp; B &lt;prueba&gt;') && !L.svg.includes('<prueba>'), 'texto escapado');
for (const r of fi) ok(L.svg.includes(`>${r.n}</text>`), 'número ' + r.n);
// Un foco lejos amplía la planta y cambia la escala sin salirse.
e.luminarias.push(foco([3.4, 2, 4.1], [0, 1.5, 0], { id: 'lejos' }));
ok(P.lamina(e).escala >= L.escala, 'escala con foco lejano');
console.log('planta.js: ' + n + ' comprobaciones correctas');
