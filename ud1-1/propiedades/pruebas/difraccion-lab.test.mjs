// Ejecutar: node ud1-1/propiedades/pruebas/difraccion-lab.test.mjs — estado de la pestaña y validación de retos.
import { ESTADO_INICIAL, RANGOS, PANTALLA, L, valorValido, calcular, cubeta, REDUCCION_CUBETA } from '../difraccion/lab.js';
import * as R from '../difraccion/retos.js';
import * as D from '../difraccion.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const rechaza = fn => { n++; try { fn() } catch (e) { if (e instanceof RangeError) return; throw e } throw Error('Debía rechazar') };
const copia = e => JSON.parse(JSON.stringify(e));
// La pantalla nunca recorta la mancha central en todo el rango.
for (let a = RANGOS['rendija.a'][0]; a <= RANGOS['rendija.a'][1]; a += 1) for (let l = 400; l <= 700; l += 5) ok(D.rendija({ a, lambda: l, L }).primerMinimo < PANTALLA, `mancha dentro ${a} ${l}`);
ok(valorValido('rendija.a', 3) === 10 && valorValido('rendija.lambda', 553) === 555 && valorValido('rendija.abertura', 'circular') === 'circular' && valorValido('rendija.D', 5) === 20, 'valores');
rechaza(() => valorValido('rendija.abertura', 'triangular'));
for (let Dm = 20; Dm <= 200; Dm++) for (let l = 400; l <= 700; l += 10) ok(D.circular({ D: Dm, lambda: l, L }).radioPrimerAnillo < PANTALLA, 'disco dentro'); rechaza(() => valorValido('montaje', 'diafragma')); rechaza(() => valorValido('rendija.a', 'x'));
{ const e = copia(ESTADO_INICIAL); e.rendija.abertura = 'dos'; const f = calcular(e); ok(f.patron.interfranja > 0 && f.cubeta.aberturas.length === 2 && f.abertura.tipo === 'dos', 'doble'); ok(calcular(ESTADO_INICIAL).patron.interfranja === null, 'una: sin franjas');
  e.rendija.abertura = 'circular'; const c = calcular(e); ok(c.patron.diametroCentral > 0 && c.cubeta.aberturas.length === 1 && c.abertura.tipo === 'circular', 'agujero'); ok(D.imagenPared(c.abertura, 32, 16, c.pantalla).length === 512, 'imagen de la pared') }
{ const c = cubeta({ abertura: 'dos', a: 30, d: 150, lambda: 600 }); ok(Math.abs(c.aberturas[1].centro - c.aberturas[0].centro - 150 * c.lambdaPx / 0.6 / REDUCCION_CUBETA) < 1e-9, 'escala de la cubeta') }
// Retos.
function sesion(id) { const r = R.reto(id), seg = R.crearSeguimiento(); let e = copia(ESTADO_INICIAL); e.montaje = r.inicio.montaje; Object.assign(e.rendija, r.inicio.rendija); seg.fijarInicio(copia(e), calcular(e));
  return { mover(c, v) { const ant = copia(e), [g, k] = c.split('.'); e[g][k] = valorValido(c, v); if (e.rendija.abertura === 'dos' && e.rendija.d < e.rendija.a + 20) e.rendija.d = Math.ceil((e.rendija.a + 20) / 5) * 5; seg.registrar({ origen: 'usuario', control: c, anterior: ant, estado: copia(e) }); return this },
    evaluar(o) { return R.evaluar(id, e, calcular(e), seg, o) } } }
ok(!sesion('estrechar').evaluar().ok && !sesion('estrechar').mover('rendija.a', 80).evaluar().ok && sesion('estrechar').mover('rendija.a', 60).evaluar().ok, 'estrechar: hace falta el doble');
ok(!sesion('color').mover('rendija.lambda', 500).evaluar().ok && sesion('color').mover('rendija.lambda', 650).evaluar().ok, 'color');
ok(!sesion('dos').evaluar().ok && sesion('dos').mover('rendija.abertura', 'dos').evaluar().ok, 'dos rendijas');
ok(!sesion('agujero').mover('rendija.abertura', 'circular').evaluar().ok && !sesion('agujero').mover('rendija.D', 60).evaluar().ok && sesion('agujero').mover('rendija.abertura', 'circular').mover('rendija.D', 70).evaluar().ok, 'agujero: circular y más pequeño');
ok(!sesion('separar').mover('rendija.d', 250).evaluar().ok && sesion('separar').mover('rendija.d', 150).evaluar().ok, 'acercar: franjas 1,5 veces más separadas');
ok(!sesion('fotones').evaluar({ fotonesVistos: 500 }).ok && sesion('fotones').evaluar({ fotonesVistos: 2500 }).ok, 'fotones');
for (const r of R.RETOS) ok(!/[0-9]+ *mm|µm|fórmula|calcula/i.test(r.titulo), 'retos de observación, sin cálculo: ' + r.id);
// Cubeta ×40: la rendija más estrecha queda por debajo de λ (onda circular), la inicial se abre unos 22° y la más ancha sigue siendo varias λ.
{ const r = (a, lambda) => { const c = cubeta({ abertura: 'una', a, lambda }); return c.aberturas[0].ancho / c.lambdaPx; };
  ok(r(10, 700) < 1 && r(10, 400) < 1, 'rendija mínima por debajo de λ en la cubeta');
  const ang = Math.asin(1 / r(ESTADO_INICIAL.rendija.a, ESTADO_INICIAL.rendija.lambda)) * 180 / Math.PI; ok(ang > 18 && ang < 26, 'apertura inicial visible: ' + ang.toFixed(1) + '°');
  ok(r(150, 400) > 8 && r(150, 400) < 11, 'rendija máxima: unas 9 λ');
  for (let a = 10; a < 150; a += 10) ok(r(a, 550) < r(a + 10, 550), 'a/λ crece con a');
  const C = await import('../difraccion.js'), c = cubeta({ abertura: 'una', a: 10, lambda: 700 }); const h = C.campoHuygens({ aberturas: c.aberturas, lambda: c.lambdaPx, ancho: 120, alto: 80, x0: 20 }); ok(h.fuentes.length >= 1 && h.re.every(Number.isFinite), 'campo con rendija menor que λ'); }
// Interferencia: punto de prueba coherente con la intensidad de la doble rendija.
for (const [a, d, l] of [[40, 110, 650], [30, 150, 550], [60, 300, 450], [10, 400, 700]]) {
  const dr = D.dobleRendija({ a, d, lambda: l, L });
  for (let x = -75; x <= 75; x += 0.37) { const p = D.puntoPrueba({ a, d, lambda: l, L }, x); ok(Math.abs(p.intensidad - dr.intensidad(x)) < 1e-12 && Math.abs(p.suma ** 2 / 4 - p.intensidad) < 1e-12, 'intensidad sonda ' + x) }
  const M = D.minimosPared({ a, d, lambda: l, L }, PANTALLA);
  for (const x of M.difraccion) { const p = D.puntoPrueba({ a, d, lambda: l, L }, x); ok(p.minimoDifraccion && p.tipo === 'difraccion' && !p.minimoInterferencia && p.envolvente < 1e-20, 'mínimo de difracción ' + x) }
  for (const x of M.interferencia) { const p = D.puntoPrueba({ a, d, lambda: l, L }, x); ok(p.intensidad < 1e-20 && Math.abs(p.enLambdas % 1 - 0.5) < 1e-9 && (p.minimoInterferencia || p.minimoDifraccion), 'mínimo de interferencia ' + x) }
  for (let m = 0; m < 4; m++) { const s = m * l * 1e-3 / d; if (s >= 1) break; const x = L * Math.tan(Math.asin(s)) * 1e3; if (x > PANTALLA) break; const p = D.puntoPrueba({ a, d, lambda: l, L }, x); ok(Math.abs(p.enLambdas - m) < 1e-9 && (p.tipo === 'constructiva' || p.tipo === 'difraccion'), 'orden ' + m) }
}
{ const p = D.puntoPrueba({ a: 40, d: 110, lambda: 650, L }, 2.954), w = D.ondasEnPunto(p); let mx = 0; for (const v of w.suma) mx = Math.max(mx, Math.abs(v)); ok(mx < 0.01 && Math.max(...w.onda1) > 0.9, 'ondas que se anulan');
  const q = D.puntoPrueba({ a: 40, d: 110, lambda: 650, L }, 0), z = D.ondasEnPunto(q); ok(Math.abs(Math.max(...z.suma) - 2) < 1e-3, 'ondas que se suman');
  const c = D.diferenciaCaminoCubeta([{ centro: -20, ancho: 4 }, { centro: 20, ancho: 4 }], 12, { x: 100, y: 0 }); ok(c.diferencia === 0 && c.tipo === 'constructiva', 'cubeta simétrica');
  const c2 = D.diferenciaCaminoCubeta([{ centro: -20, ancho: 4 }, { centro: 20, ancho: 4 }], 12, { x: 100, y: 30 }); ok(c2.diferencia > 0 && Math.abs(c2.diferencia - (Math.hypot(100, 50) - Math.hypot(100, 10))) < 1e-12, 'cubeta: distancias');
  rechaza(() => D.diferenciaCaminoCubeta([{ centro: 0, ancho: 4 }], 12, { x: 1, y: 0 })); rechaza(() => D.puntoPrueba({ a: 40, d: 110 }, NaN)); }
ok(valorValido('sonda.x', 2.951) === 2.95 && valorValido('sonda.x', 99) === 75 && valorValido('sonda.x', -99) === -75, 'sonda.x');
{ const f = calcular(copia(ESTADO_INICIAL)); ok(f.sonda === null && f.minimos === null, 'sin sonda con una rendija'); const e = copia(ESTADO_INICIAL); e.rendija.abertura = 'dos'; e.sonda.x = 3; ok(calcular(e).sonda.x === 3, 'sonda con dos rendijas') }
// Reto 7: una franja oscura de interferencia, no un mínimo de difracción.
{ const r = s => sesion('oscuro').mover('sonda.x', s).evaluar();
  ok(!sesion('oscuro').evaluar().ok, 'oscuro: sin mover'); ok(!r(0).ok && /suman/.test(r(0).motivo), 'oscuro: franja clara');
  const M = D.minimosPared({ a: 40, d: 110, lambda: 650, L }, PANTALLA);
  for (const x of M.difraccion) { const v = r(+x.toFixed(2)); ok(!v.ok && /difracción/.test(v.motivo), 'oscuro: mínimo de difracción ' + x) }
  for (const x of M.interferencia) { const p = D.puntoPrueba({ a: 40, d: 110, lambda: 650, L }, x); if (p.minimoDifraccion) continue; ok(r(Math.round(x * 20) / 20).ok && r(-Math.round(x * 20) / 20).ok, 'oscuro: mínimo de interferencia ' + x) }
  ok(!r(1.5).ok, 'oscuro: entre franjas'); }
// Color de dibujo: blanco por defecto, opcional el de λ; no cambia ningún cálculo.
{ ok(ESTADO_INICIAL.rendija.color === false && valorValido('rendija.color', 1) === true, 'color opcional');
  const e1 = copia(ESTADO_INICIAL), e2 = copia(ESTADO_INICIAL); e1.rendija.abertura = e2.rendija.abertura = 'dos'; e2.rendija.color = true;
  const f1 = calcular(e1), f2 = calcular(e2); for (let x = -75; x <= 75; x += 1.3) ok(f1.patron.intensidad(x) === f2.patron.intensidad(x), 'color sin efecto físico');
  const V = await import('../difraccion/visual.js'); ok(V.tinte(550).join() === '1,1,1' && V.tinte(550, true).join() === V.rgb(550).join(), 'tinte'); }
console.log(`difracción · estado y retos: ${n} comprobaciones correctas`);
