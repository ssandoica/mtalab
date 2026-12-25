// Ejecutar: node ud1-1/propiedades/pruebas/polarizacion-retos.test.mjs
// Retos de polarización, estado del laboratorio (sin DOM) y composición de la imagen.
import * as R from '../polarizacion/retos.js';
import * as I from '../polarizacion/imagen.js';
import * as P from '../polarizacion.js';
import { ESTADO_INICIAL, calcular, valorValido } from '../polarizacion/lab.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a} frente a ${b}`);
const rechaza = fn => { n++; try { fn() } catch (e) { if (e instanceof RangeError) return; throw e } throw Error('Debía rechazar') };
const copia = e => JSON.parse(JSON.stringify(e));

// Simulador mínimo del laboratorio: aplica cambios del alumno y los registra en el seguimiento.
function sesion(id) {
  const r = R.reto(id), seg = R.crearSeguimiento();
  let estado = copia(ESTADO_INICIAL); estado.montaje = r.montaje; for (const [g, v] of Object.entries(r.inicio)) Object.assign(estado[g], v);
  return {
    mover(control, v) { const anterior = copia(estado), [g, k] = control.split('.'); estado[g][k] = valorValido(control, v); seg.registrar({ origen: 'usuario', control, anterior, estado: copia(estado) }); return this },
    api(control, v) { const [g, k] = control.split('.'); estado[g][k] = v; seg.registrar({ origen: 'api', control, estado: copia(estado) }); return this },
    evaluar() { return R.evaluar(id, estado, calcular(estado), seg) },
    get estado() { return estado },
  };
}

// Estado y validación de controles.
ok(ESTADO_INICIAL.banco.analizador === 90 && ESTADO_INICIAL.camara.medio === 'agua', 'estado inicial');
ok(valorValido('banco.analizador', 200) === 20 && valorValido('banco.analizador', 180) === 180 && valorValido('banco.analizador', -30) === 150, 'ejes');
ok(valorValido('camara.theta', 95) === 85 && valorValido('camara.theta', -3) === 0, 'theta acotado');
ok(valorValido('banco.conAnalizador', 0) === false && valorValido('montaje', 'camara') === 'camara', 'booleanos y montaje');
rechaza(() => valorValido('camara.medio', 'aceite')); rechaza(() => valorValido('banco.x', 1)); rechaza(() => valorValido('camara.theta', 'a')); rechaza(() => valorValido('montaje', 'x'));
{ const f = calcular({ ...copia(ESTADO_INICIAL), camara: { medio: 'agua', theta: 30, conFiltro: false, filtro: 90 } }); ok(f.camara.reflejoRestante === 1 && f.camaraSinFiltro.exposicion === 1, 'sin filtro'); }

// Reto 1 · extinción.
ok(!sesion('extincion').evaluar().ok, 'sin hacer nada no vale');
ok(!sesion('extincion').api('banco.analizador', 90).evaluar().ok, 'los cambios por código no cuentan');
ok(sesion('extincion').mover('banco.analizador', 90).evaluar().ok, 'cruzados');
ok(sesion('extincion').mover('banco.polarizador', 110).evaluar().ok, 'girando el polarizador también');
ok(sesion('extincion').mover('banco.analizador', 270).evaluar().ok, '270° = 90°');
ok(!sesion('extincion').mover('banco.analizador', 80).evaluar().ok, 'a 80° aún pasa luz');
ok(sesion('extincion').mover('banco.analizador', 87).evaluar().ok, 'a 87° ya redondea a 0 %');
ok(!R.evaluar('extincion', { ...copia(ESTADO_INICIAL), montaje: 'camara' }, calcular(ESTADO_INICIAL), R.crearSeguimiento()).ok, 'montaje equivocado');
// Reto 2 · mitad de la luz que llega al analizador.
ok(!sesion('mitad').evaluar().ok, 'empieza en 100 %');
for (const a of [45, 135, 44, 46]) ok(sesion('mitad').mover('banco.analizador', a).evaluar().ok, 'mitad ' + a);
for (const a of [40, 50, 60, 30]) ok(!sesion('mitad').mover('banco.analizador', a).evaluar().ok, 'no es la mitad ' + a);
ok(R.evaluar('mitad', sesion('mitad').mover('banco.analizador', 60).estado, calcular(sesion('mitad').mover('banco.analizador', 60).estado), R.crearSeguimiento()).motivo.includes('Gira'), 'motivo');
// Reto 3 · quitar el reflejo.
for (const m of ['agua', 'vidrio']) {
  const B = P.anguloBrewster(m);
  const s = () => sesion('reflejo').mover('camara.medio', m);
  ok(s().mover('camara.theta', Math.round(B)).mover('camara.filtro', 90).evaluar().ok, 'en Brewster con el filtro bien ' + m);
  ok(!s().mover('camara.filtro', 90).evaluar().ok, 'sin mover la cámara no vale');
  ok(!s().mover('camara.theta', Math.round(B)).evaluar().ok, 'sin girar el filtro no vale');
  ok(!s().mover('camara.theta', B - 10).mover('camara.filtro', 90).evaluar().ok, 'a 10° de Brewster queda reflejo');
  ok(!s().mover('camara.theta', B + 10).mover('camara.filtro', 90).evaluar().ok, 'a +10° también');
  ok(s().mover('camara.theta', B + 3).mover('camara.filtro', 86).evaluar().ok, 'cerca vale');
  ok(!s().mover('camara.theta', B).mover('camara.filtro', 70).evaluar().ok, 'filtro mal girado');
}
// Reto 4 · mirar de frente y girar.
ok(!sesion('normal').mover('camara.filtro', 90).evaluar().ok, 'girar sin mirar de frente no vale');
ok(!sesion('normal').mover('camara.theta', 0).evaluar().ok, 'mirar de frente sin girar no vale');
ok(!sesion('normal').mover('camara.theta', 0).mover('camara.filtro', 30).evaluar().ok, 'girar poco no vale');
ok(sesion('normal').mover('camara.theta', 0).mover('camara.filtro', 30).mover('camara.filtro', 80).evaluar().ok, 'girar 80° de frente');
ok(!sesion('normal').mover('camara.theta', 0).mover('camara.filtro', 40).mover('camara.theta', 20).mover('camara.filtro', 100).evaluar().ok, 'salir de la normal reinicia');
ok(sesion('normal').mover('camara.theta', 1.5).mover('camara.filtro', 70).evaluar().ok, '1,5° cuenta como de frente');
// Ningún motivo de los retos revela el ángulo de Brewster.
for (const r of R.RETOS) { const t = JSON.stringify(r); ok(!/53|56|Brewster/.test(t), 'el reto no da pistas numéricas ' + r.id) }

// Composición de la imagen.
cerca(I.aLineal(I.aSRGB(0.3)), 0.3, 1e-12, 'ida y vuelta sRGB');
ok(I.RELACION_FONDO === 0.1 && I.GANANCIA === 10, 'relación 1:10');
const capa = (r, g, b, k = 64) => { const a = new Uint8ClampedArray(k * 4); for (let i = 0; i < a.length; i += 4) { a[i] = r; a[i + 1] = g; a[i + 2] = b; a[i + 3] = 255 } return a };
const cielo = capa(230, 240, 250), fondo = capa(90, 120, 60), negro = capa(0, 0, 0);
for (const m of ['agua', 'vidrio']) for (let t = 0; t < 85; t += 5) for (const phi of [null, 0, 45, 90]) {
  const f = P.camara({ medio: m, theta: t, filtro: phi }), w = I.pesos(f), out = I.componerImagen(cielo, fondo, f);
  // Cada píxel es exactamente la suma lineal con los pesos publicados.
  for (let c = 0; c < 3; c++) { const l = Math.min(1, w.kCielo * I.aLineal(cielo[c] / 255) + w.kFondo * I.aLineal(fondo[c] / 255)); cerca(out[c], Math.round(I.aSRGB(l) * 255), 1, 'suma lineal') }
  ok(out[3] === 255, 'opaco');
  // Sin cielo, solo queda el fondo, y sin fondo solo el reflejo.
  const solo = I.componerImagen(negro, fondo, f); cerca(I.aLineal(solo[1] / 255), Math.min(1, w.kFondo * I.aLineal(120 / 255)), .006, 'solo fondo');
}
// El fondo de frente y sin filtro conserva casi su brillo (ganancia fija).
{ const f = P.camara({ medio: 'agua', theta: 0 }), out = I.componerImagen(negro, fondo, f); ok(Math.abs(out[1] - 120) <= 2, 'fondo casi igual: ' + out[1]) }
// En Brewster, con el filtro bien girado y exposición compensada, la foto es solo el fondo.
for (const m of ['agua', 'vidrio']) { const f = P.camara({ medio: m, theta: P.anguloBrewster(m), filtro: 90 }); const a = I.componerImagen(cielo, fondo, f), b = I.componerImagen(negro, fondo, f); ok(a.every((x, i) => Math.abs(x - b[i]) <= 1), 'sin reflejo en Brewster ' + m) }
// El reflejo se nota: a 53° sin filtro la foto es más clara que solo el fondo.
{ const f = P.camara({ medio: 'agua', theta: 53 }); ok(I.componerImagen(cielo, fondo, f)[0] > I.componerImagen(negro, fondo, f)[0] + 20, 'reflejo visible') }
// Sin compensar, el filtro oscurece la foto; compensando, el fondo vuelve a su nivel.
{ const f = P.camara({ medio: 'agua', theta: 0, filtro: 0 }); ok(I.componerImagen(negro, fondo, f, { compensar: false })[1] < I.componerImagen(negro, fondo, f)[1] - 20, 'exposición') }
rechaza(() => I.componerImagen(cielo, capa(0, 0, 0, 3), P.camara()));

console.log(`polarización · retos, estado e imagen: ${n} comprobaciones correctas`);
