// Ejecutar: node ud1-1/ondas/pruebas/fisica.test.mjs
import * as O from '../fisica.js';
import * as L from '../../comun/luz.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const near = (a, b, t, m) => { n++; if (!(Math.abs(a - b) <= t)) throw Error(`${m}: esperado ${b}, obtenido ${a}`) };
const E0 = O.estadoInicial(), est = c => O.normalizar(E0, c);

// Estado inicial: láser verde de 532 nm, lineal vertical, sin medio.
ok(E0.lambda === 532e-9 && E0.polarizacion.tipo === 'lineal' && E0.polarizacion.angulo === 90 && !E0.medio.activo, 'estado inicial');
// En el vacío el campo se repite cada λ_esc en el espacio y cada 1/f_visual en el tiempo.
for (const x of [0.3, 2.1, 7.7]) {
  near(O.campo(E0, x, 0).E[0], O.campo(E0, x + O.LAMBDA_ESC, 0).E[0], 1e-12, 'periodo espacial');
  near(O.campo(E0, x, 0.4).E[0], O.campo(E0, x, 0.4 + 1 / O.F_VISUAL).E[0], 1e-12, 'periodo temporal');
}
// Viaja hacia +x: el valor en x en t se encuentra en x + v·Δt.
near(O.campo(E0, 1, 0).E[0], O.campo(E0, 1 + O.LAMBDA_ESC * O.F_VISUAL * 0.3, 0.3).E[0], 1e-12, 'propaga en +x');
// Lineal vertical: solo Ey; horizontal: solo Ez; 45°: iguales.
ok(Math.abs(O.campo(E0, 1.1, 0).E[1]) < 1e-12, 'vertical sin Ez');
const H = est({ polarizacion: { angulo: 0 } }); ok(Math.abs(O.campo(H, 1.1, 0).E[0]) < 1e-12, 'horizontal sin Ey');
const D = est({ polarizacion: { angulo: 45 } }); near(O.campo(D, 1.1, 0).E[0], -O.campo(D, 1.1, 0).E[1], 1e-12, '45° (visto de frente: arriba a la derecha = +y, −z)');
ok(est({ polarizacion: { angulo: 270 } }).polarizacion.angulo === 90 && est({ polarizacion: { angulo: -30 } }).polarizacion.angulo === 150, 'ángulo en 0…180');
// B perpendicular a E, misma longitud (dibujada como v·B) y en fase; terna E, B, x̂ dextrógira.
for (const p of [E0, D, est({ polarizacion: { tipo: 'natural' } })]) for (const x of [0.2, 3.3, 9.1]) {
  const { E, B } = O.campo(p, x, 0.7);
  near(E[0] * B[0] + E[1] * B[1], 0, 1e-12, 'E ⟂ B'); near(Math.hypot(...E), Math.hypot(...B), 1e-12, '|B| dibujado = |E|');
  near(E[0] * B[1] - E[1] * B[0], E[0] ** 2 + E[1] ** 2, 1e-12, 'E × B apunta a +x');
}
// Amplitud: doble amplitud, doble campo y cuádruple intensidad; el color no cambia.
const A2 = est({ amplitud: 2 });
near(O.campo(A2, 1.3, 0.2).E[0], 2 * O.campo(E0, 1.3, 0.2).E[0], 1e-12, 'amplitud doble');
near(O.metricas(A2).intensidadRelativa, 4, 0, 'intensidad ×4'); ok(O.metricas(A2).color.hex === O.metricas(E0).color.hex, 'mismo color');
// Medio (agua): fase continua en la interfaz, λ dentro = λ_esc/n, misma frecuencia.
const W = est({ medio: { activo: true, id: 'agua', x: 6 } }), nW = L.MEDIOS.agua.n;
ok(W.medio.activo, 'agua activable a 532 nm');
near(O.campo(W, 6 - 1e-9, 0.3).E[0], O.campo(W, 6 + 1e-9, 0.3).E[0], 1e-6, 'continuidad en la interfaz');
near(O.campo(W, 8, 0).E[0], O.campo(W, 8 + O.LAMBDA_ESC / nW, 0).E[0], 1e-9, 'λ en el medio = λ/n');
near(O.campo(W, 8, 0.2).E[0], O.campo(W, 8, 0.2 + 1 / O.F_VISUAL).E[0], 1e-12, 'misma frecuencia dentro');
near(O.campo(W, 2, 0).E[0], O.campo(E0, 2, 0).E[0], 1e-12, 'antes de la interfaz no cambia');
const mW = O.metricas(W); near(mW.v, 3e8 / nW, 1e-3, 'v en agua'); near(mW.lambdaMedio, 532e-9 / nW, 1e-20, 'λ en agua'); near(mW.f, O.metricas(E0).f, 0, 'f igual');
// Fuera del rango óptico el medio no se activa (índices solo válidos en el visible).
ok(!est({ lambda: 0.125, medio: { activo: true } }).medio.activo, 'sin medio en wifi');
ok(!O.normalizar(W, { lambda: 1e-10 }).medio.activo, 'al pasar a rayos X se desactiva');
// Instrumentos: la regla sobre un ciclo mide λ; dentro del agua, λ/n; el cronómetro sobre un periodo mide T; λ/T = c.
const R = est({ regla: { a: 1, b: 1 + O.LAMBDA_ESC }, crono: { a: 0.5, b: 0.5 + 1 / O.F_VISUAL } }), mR = O.metricas(R);
near(mR.regla.dxReal, 532e-9, 1e-21, 'regla = λ'); near(mR.crono.dtReal, mR.T, 1e-27, 'crono = T'); near(mR.regla.dxReal / mR.crono.dtReal, 3e8, 1e-3, 'λ/T = c');
const RW = O.normalizar(W, { regla: { a: 7, b: 7 + O.LAMBDA_ESC / nW } }); near(O.metricas(RW).regla.dxReal, 532e-9 / nW, 1e-21, 'regla en agua = λ/n');
// Escala temporal: 1 s de pantalla equivale a f_visual/f s reales (≈ 8,9·10⁻¹⁶ s a 532 nm).
near(O.metricas(E0).escala.tiempoReal, 0.5 / L.frecuencia(532e-9), 1e-30, 'factor de tiempo');
ok(O.metricas(est({ tiempo: { velocidad: 2 } })).escala.tiempoReal > O.metricas(E0).escala.tiempoReal, 'más velocidad, más tiempo real por segundo');
// f como entrada: 2,4 GHz da 12,5 cm.
near(est({ f: 2.4e9 }).lambda, 0.125, 1e-15, 'f → λ');
// Luz no polarizada: |E| ≤ A, la orientación cambia a lo largo de la onda y la intensidad media es la de la lineal.
const N = est({ polarizacion: { tipo: 'natural' } }); let s2N = 0, s2L = 0, cuad = new Set(), maxE = 0; const M = 20000;
for (let i = 0; i < M; i++) { const x = i * 0.0373; const a = O.campo(N, x % O.LARGO, i * 0.011), b = O.campo(E0, x % O.LARGO, i * 0.011);
  s2N += a.E[0] ** 2 + a.E[1] ** 2; s2L += b.E[0] ** 2 + b.E[1] ** 2; maxE = Math.max(maxE, Math.hypot(...a.E)); if (Math.hypot(...a.E) > 0.5) cuad.add(Math.floor(((Math.atan2(a.E[0], a.E[1]) + Math.PI) % Math.PI) / (Math.PI / 6))) }
ok(maxE <= 1 + 1e-9, 'natural |E| ≤ A'); ok(cuad.size >= 5, 'natural vibra en muchas direcciones'); near(s2N / s2L, 1, 0.05, 'natural: misma intensidad media');
// Giro ordenado del plano: GIRO_NATURAL grados por ciclo y recorre al menos 180° dentro de la escena (todos los planos).
near(O.planoNatural(1) - O.planoNatural(0), O.GIRO_NATURAL * Math.PI / 180, 1e-12, 'giro por ciclo');
ok(O.GIRO_NATURAL * O.CICLOS >= 180, 'recorre todos los planos en la escena');
{ const a = O.campo(N, 0.75, 0).E, b = O.campo(N, 0.75 + O.LAMBDA_ESC, 0).E; near(Math.atan2(b[0], -b[1]) - Math.atan2(a[0], -a[1]), O.GIRO_NATURAL * Math.PI / 180, 1e-9, 'el plano avanza 45° en un ciclo') }
// Límites del estado.
ok(est({ amplitud: 9 }).amplitud === 2 && est({ amplitud: 0 }).amplitud === 0.25, 'amplitud acotada');
ok(est({ lambda: -3 }).lambda === O.LAMBDA_MIN && est({ lambda: 1e9 }).lambda === O.LAMBDA_MAX, 'λ acotada');
ok(est({ vista: 'otra' }).vista === 'perspectiva' && est({ vista: 'frente' }).vista === 'frente', 'vistas');
ok(est({ sonda: { x: 99 } }).sonda.x === O.LARGO && est({ crono: { b: 99 } }).crono.b === O.VENTANA_T, 'instrumentos acotados');
ok(est({ lambda: NaN }).lambda === 532e-9, 'NaN ignorado');
ok(JSON.stringify(E0) === JSON.stringify(O.estadoInicial()), 'normalizar no muta');
console.log('ondas/fisica.js: ' + n + ' comprobaciones correctas');
