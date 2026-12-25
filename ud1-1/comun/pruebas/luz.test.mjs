// Ejecutar: node ud1-1/comun/pruebas/luz.test.mjs
import * as L from '../luz.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const near = (a, b, rel = 1e-9, m = '') => { n++; if (!(Math.abs(a - b) <= Math.abs(b) * rel + 1e-300)) throw Error(`${m}: esperado ${b}, obtenido ${a}`) };
const rechaza = fn => { n++; try { fn() } catch (e) { if (e instanceof RangeError) return; throw e } throw Error('Debía rechazar') };

// Relaciones básicas con c = 3·10⁸ m/s, como en los apuntes (3e8 / 532e-9 = 5,639e14 Hz).
near(L.frecuencia(532e-9), 5.639098e14, 1e-6, 'f del verde 532 nm');
near(L.frecuencia(532e-9, L.C), 5.635197e14, 1e-6, 'f con c exacta');
near(L.longitudDeOnda(2.4e9), 0.125, 1e-12, 'λ del wifi');
near(L.periodo(5e14), 2e-15, 1e-12, 'T');
near(L.velocidad(1.5), 2e8, 1e-12, 'v en vidrio: 200.000 km/s (EJ. 1 de los apuntes)');
near(L.velocidad(1.89), 158730158.7, 1e-9, 'v ≈ 158.700 km/s (EJ. 2 de los apuntes)');
near(L.lambdaEnMedio(532e-9, 1.33), 400e-9, 1e-3, 'λ en agua');
near(L.indice(L.velocidad(1.5)), 1.5, 1e-12, 'n = c/v');
near(L.intensidadRelativa(2), 4, 0, 'doble amplitud = cuádruple intensidad');
near(L.intensidadRelativa(0.5), 0.25, 0, 'media amplitud');
for (const l of [1e-12, 1e-9, 254e-9, 532e-9, 940e-9, 0.1249, 3]) near(L.longitudDeOnda(L.frecuencia(l)), l, 1e-12, 'ida y vuelta ' + l);
// La frecuencia no depende del medio: la velocidad entre la λ del medio da la misma f.
for (const m of ['aire', 'agua', 'vidrio']) { const n0 = L.MEDIOS[m].n; near(L.velocidad(n0) / L.lambdaEnMedio(600e-9, n0), L.frecuencia(600e-9), 1e-12, 'f igual en ' + m) }
rechaza(() => L.frecuencia(0)); rechaza(() => L.frecuencia(-1)); rechaza(() => L.velocidad(NaN)); rechaza(() => L.periodo(Infinity));

// Regiones y colores.
ok(L.region(1e-13).id === 'gamma' && L.region(1e-10).id === 'x' && L.region(254e-9).id === 'uv', 'regiones cortas');
ok(L.region(532e-9).id === 'visible' && L.region(940e-9).id === 'ir' && L.region(0.12).id === 'micro' && L.region(3).id === 'radio', 'regiones largas');
ok(L.region(380e-9).id === 'visible' && L.region(780e-9).id === 'visible' && L.region(781e-9).id === 'ir', 'coherencia intervalos visible e IR');
ok(L.esVisible(380e-9) && L.esVisible(780e-9) && !L.esVisible(379e-9) && !L.esVisible(781e-9), 'límites del visible');
ok(L.nombreColor(532e-9) === 'verde' && L.nombreColor(650e-9) === 'rojo' && L.nombreColor(470e-9) === 'azul' && L.nombreColor(400e-9) === 'violeta' && L.nombreColor(780e-9) === 'rojo', 'nombres de color');
ok(L.nombreColor(940e-9) === null, 'IR sin color');
ok(L.medioValido('agua', 532e-9) && !L.medioValido('agua', 0.12) && !L.medioValido('vidrio', 1e-10) && L.medioValido('vacio', 3), 'índices solo en el rango óptico');

// Funciones CIE 1931 (2°): tabla oficial cada 5 nm. Valores de referencia de la tabla en los extremos y en el centro.
const ref = { 380: [0.001368, 0.000039, 0.00645], 450: [0.3362, 0.038, 1.7721], 555: [0.5121, 1.0, 0.00575], 600: [1.0622, 0.631, 0.0008], 700: [0.011359, 0.004102, 0] };
for (const [l, v] of Object.entries(ref)) { const c = L.cmf(+l); v.forEach((x, i) => ok(Math.abs(c[i] - x) <= 0.002 * Math.max(x, 1e-6) + 1e-9, `cmf ${l} nm componente ${i}: ${c[i]} frente a ${x}`)) }
// Interpolación lineal entre puntos de la tabla y cero fuera del intervalo.
near(L.cmf(452.5)[1], (L.cmf(450)[1] + L.cmf(455)[1]) / 2, 1e-12, 'interpolación');
ok(L.cmf(379).every(v => v === 0) && L.cmf(781).every(v => v === 0), 'cmf fuera de 380–780');
// Cromaticidad de los extremos (la CIE la da casi constante): rojo por encima de 680 nm y violeta por debajo de 420 nm.
for (let l = 680; l <= 780; l += 5) { const [x, y, z] = L.cmf(l), s = x + y + z; ok(x / s > 0.73, 'cromaticidad x en ' + l) }
for (let l = 380; l <= 420; l += 5) { const [x, y, z] = L.cmf(l), s = x + y + z; ok(x / s > 0.16 && y / s < 0.01, 'cromaticidad en ' + l) }
// Color en pantalla: tono correcto en cada zona y sin color fuera del visible.
const c = l => L.colorLambda(l * 1e-9).rgb;
ok(c(532)[1] > c(532)[0] && c(532)[1] > c(532)[2], '532 verde');
ok(c(650)[0] > 0.6 && c(650)[1] < 0.3, '650 rojo');
ok(c(460)[2] > c(460)[0] && c(460)[2] > c(460)[1], '460 azul');
ok(c(580)[0] > 0.5 && c(580)[1] > 0.5 && c(580)[2] < 0.3, '580 amarillo');
ok(!L.colorLambda(940e-9).visible && L.colorLambda(940e-9).hex === '#000000', 'IR sin color');
ok(/^#[0-9a-f]{6}$/.test(L.colorLambda(500e-9).hex), 'hex');
for (let l = 660; l <= 780; l += 10) { const [r, g, b] = c(l); ok(r > 2 * g && r > b, l + ' nm rojo, no verde') }
for (let l = 380; l <= 420; l += 10) { const [r, g, b] = c(l); ok(b > r && r > g, l + ' nm violeta') }
ok(Math.max(...c(400)) < Math.max(...c(550)), 'brillo menor en el extremo violeta');

// Formato.
ok(L.cientifica(5.639098e14, 3) === '5,64·10¹⁴', 'científica ' + L.cientifica(5.639098e14, 3));
ok(L.cientifica(1.88e-15, 3) === '1,88·10⁻¹⁵', 'científica negativa');
ok(L.cientifica(9.996e2, 3) === '1·10³', 'redondeo de mantisa ' + L.cientifica(9.996e2, 3));
ok(L.conPrefijo(5.635197e14, 'Hz') === '564 THz', L.conPrefijo(5.635197e14, 'Hz'));
ok(L.conPrefijo(532e-9, 'm') === '532 nm', 'nm');
ok(L.conPrefijo(0.1249, 'm') === '125 mm', 'mm');
ok(L.conPrefijo(3000, 'm') === '3 km' && L.conPrefijo(3e6, 'm') === '3000 km', 'metros sin megametros: ' + L.conPrefijo(3e6, 'm'));
ok(L.conPrefijo(1.7746e-15, 's') === '1,77 fs', 'fs');
ok(L.conPrefijo(2.4e9, 'Hz') === '2,4 GHz', 'GHz');
ok(L.cifras(299792458, 3) === '300000000' && L.cifras(0.000532, 3) === '0,000532', 'cifras');
console.log('luz.js: ' + n + ' comprobaciones correctas');
