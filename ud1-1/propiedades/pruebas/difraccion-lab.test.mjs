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
console.log(`difracción · estado y retos: ${n} comprobaciones correctas`);

