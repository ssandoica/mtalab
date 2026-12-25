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
ok(valorValido('camara.theta', 95) === 75 && valorValido('camara.theta', -3) === 0, 'theta acotado');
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


// Ángulo por fila o columna (agua: filas; cristal: columnas).
for (const [th, fov, L] of [[53, 27, 320], [30, 27, 9], [56, 39.6, 480], [0, 27, 101]]) {
  const a = P.angulosPorLinea(th, L, fov);
  ok(a.length === L && a.every(x => x >= 0 && x <= P.THETA_MAX), 'rango');
  if (L % 2) cerca(a[(L - 1) / 2], th, 1e-9, 'la línea central mira con el ángulo del control');
  cerca(a[0] - th, Math.atan(Math.tan(fov / 2 * Math.PI / 180) * (1 - 1 / L)) * 180 / Math.PI, 1e-9, 'primera línea');
  if (th > fov / 2) for (let i = 1; i < L; i++) ok(a[i] < a[i - 1], 'arriba más rasante');
}
{ const a = P.angulosPorLinea(0, 101, 27); ok(Math.abs(a[0] - a[100]) < 1e-9 && a[50] < 1e-9, 'de frente: simétrico respecto al centro') }
ok(P.angulosPorLinea(75, 320, 27)[0] < P.THETA_MAX + 1e-9, 'no pasa de 89°');
rechaza(() => P.angulosPorLinea(30, 0, 27)); rechaza(() => P.angulosPorLinea(30, 10, 0)); rechaza(() => P.angulosPorLinea(30, 2.5, 27));
for (const m of ['agua', 'vidrio']) {
  const B = P.anguloBrewster(m), c = P.camaraPorLinea({ medio: m, theta: B, filtro: 90, lineas: 321 });
  ok(c.eje === (m === 'agua' ? 'filas' : 'columnas'), 'eje');
  ok(c.reflejo[160] < 1e-12, 'en el centro, a Brewster, no queda reflejo');
  ok(c.reflejo[0] > 1e-3 && c.reflejo[320] > 1e-4, 'en los bordes sí queda algo: el efecto no es uniforme');
  let iMin = 0; c.reflejo.forEach((r, i) => { if (r < c.reflejo[iMin]) iMin = i }); ok(Math.abs(iMin - 160) <= 1, 'el mínimo está donde la mirada va a Brewster');
  const sin = P.camaraPorLinea({ medio: m, theta: B, filtro: null, lineas: 321 }); ok(sin.reflejo.every((r, i) => r >= c.reflejo[i] - 1e-15) && sin.exposicion === 1, 'sin filtro, más reflejo');
}
// Foto por líneas: coincide con componerImagen línea a línea.
{ const w = 6, h = 5, cie = new Uint8ClampedArray(w * h * 4).map((_, i) => (i * 37) % 256), fon = new Uint8ClampedArray(w * h * 4).map((_, i) => (i * 91) % 256);
  for (const m of ['agua', 'vidrio']) for (const f of [null, 0, 90]) {
    const cam = { medio: m, theta: 50, filtro: f }, out = I.componerFoto(cie, fon, w, h, cam), lin = P.camaraPorLinea({ ...cam, lineas: m === 'agua' ? h : w });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = m === 'agua' ? y : x, i = (y * w + x) * 4;
      const ref = I.componerImagen(cie.slice(i, i + 4), fon.slice(i, i + 4), { reflejo: lin.reflejo[k], fondo: lin.fondo[k], exposicion: lin.exposicion });
      ok(ref[0] === out[i] && ref[1] === out[i + 1] && ref[2] === out[i + 2], 'píxel ' + m + ' ' + f) }
    const p = I.pesosPorLinea(w, h, cam); ok(p.kCielo.length === (m === 'agua' ? h : w), 'pesos por línea');
  }
  rechaza(() => I.componerFoto(cie, fon, w + 1, h, { medio: 'agua', theta: 30, filtro: null })); }

// Dos filtros superpuestos sobre la mesa de luz.
for (let a = 0; a <= 180; a += 5) for (let b = 0; b <= 180; b += 15) {
  const s = P.superpuestos({ ejeA: a, ejeB: b }); ok(s.sinFiltro === 1 && s.soloA === .5 && s.soloB === .5, 'zonas fijas');
  cerca(s.ambos, P.banco({ polarizador: a, analizador: b }).total, 1e-12, 'el solape es el banco con dos filtros');
  ok(s.ambos <= .5 + 1e-15, 'el solape nunca es más claro que un solo filtro');
}
ok(P.superpuestos({ ejeA: 10, ejeB: 100 }).porcentajes.ambos === 0 && P.superpuestos({ ejeA: 30, ejeB: 30 }).porcentajes.ambos === 50, 'extinción y paralelos');
ok(valorValido('montaje', 'superpuestos') === 'superpuestos' && valorValido('superpuestos.ejeB', 190) === 10, 'estado de la mesa');
{ const f = calcular(copia(ESTADO_INICIAL)); cerca(f.superpuestos.ambos, .5 * Math.cos(30 * Math.PI / 180) ** 2, 1e-12, 'estado inicial de la mesa') }

// Foto real a partir de dos tomas (máximo y mínimo reflejo).
{ const n = 64, M = new Uint8ClampedArray(n * 4), m = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n * 4; i += 4) for (let c = 0; c < 3; c++) { M[i + c] = (i * 7 + c * 50) % 256; m[i + c] = Math.round(M[i + c] * ((i / 4) % 5) / 4) } // la mínima, igual o más oscura
  const L = x => I.aLineal(x / 255);
  ok(I.componerTomas(M, m, 0).every((x, i) => i % 4 === 3 ? x === 255 : Math.abs(x - M[i]) <= 1), 'a 0° es la toma de máximo');
  ok(I.componerTomas(M, m, 90).every((x, i) => i % 4 === 3 || Math.abs(x - m[i]) <= 1), 'a 90° es la toma de mínimo');
  ok(I.componerTomas(M, m, 180).every((x, i) => i % 4 === 3 || Math.abs(x - M[i]) <= 1), '180° = 0°');
  for (const f of [15, 30, 45, 60, 75]) { const o = I.componerTomas(M, m, f), c2 = Math.cos(f * Math.PI / 180) ** 2;
    for (let i = 0; i < n * 4; i++) { if (i % 4 === 3) continue; const esp = I.aSRGB(Math.min(1, c2 * L(M[i]) + (1 - c2) * Math.min(L(M[i]), L(m[i])))) * 255; ok(Math.abs(o[i] - esp) <= 1, 'Malus ' + f) } }
  const sin = I.componerTomas(M, m, null); for (let i = 0; i < n * 4; i++) if (i % 4 !== 3) ok(Math.abs(sin[i] - I.aSRGB(.5 * (L(M[i]) + L(m[i]))) * 255) <= 1, 'sin filtro: media con exposición compensada');
  const g = I.polarizacionTomas(M, m); ok(g.length === n && g.every(x => x >= 0 && x <= 1), 'grado de polarización');
  ok(Math.abs(I.polarizacionTomas(new Uint8ClampedArray([200, 200, 200, 255]), new Uint8ClampedArray([200, 200, 200, 255]))[0]) < 1e-9, 'iguales: nada polarizado');
  rechaza(() => I.componerTomas(M, m.slice(4), 0)); rechaza(() => I.componerTomas(M, m, NaN)); }

console.log(`polarización · retos, estado e imagen: ${n} comprobaciones correctas`);
