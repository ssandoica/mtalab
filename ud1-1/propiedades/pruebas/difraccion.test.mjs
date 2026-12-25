// Ejecutar: node ud1-1/propiedades/pruebas/difraccion.test.mjs
import * as D from '../difraccion.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a} frente a ${b}`);
const rechaza = fn => { n++; try { fn() } catch (e) { if (e instanceof RangeError) return; throw e } throw Error('Debía rechazar') };

// Rendija: máximo central, ceros y anchura.
for (const a of [10, 20, 50, 100, 200]) for (const l of [450, 550, 650]) for (const L of [0.5, 1, 2]) {
  const r = D.rendija({ a, lambda: l, L });
  ok(r.intensidad(0) === 1, 'centro');
  cerca(r.intensidad(r.primerMinimo), 0, 1e-12, `primer mínimo a=${a} λ=${l}`);
  ok(r.intensidad(r.primerMinimo * 0.5) > 0.3 && r.intensidad(r.primerMinimo * 0.5) < 0.5, 'a medio camino ~0,41');
  for (let x = -r.primerMinimo * 3; x <= r.primerMinimo * 3; x += r.primerMinimo / 7) { const v = r.intensidad(x); ok(v >= 0 && v <= 1 + 1e-12, 'rango'); cerca(v, r.intensidad(-x), 1e-12, 'simetría') }
  cerca(r.primerMinimo, L * Math.tan(Math.asin(l * 1e-9 / (a * 1e-6))) * 1e3, 1e-9, 'L · tan θ');
}
// Lo que el alumno debe ver: rendija más estrecha → la luz se abre más; rojo más que azul.
for (let a = 10; a < 200; a += 10) ok(D.rendija({ a }).anchoCentral > D.rendija({ a: a + 10 }).anchoCentral, 'más estrecha, más ancha la mancha');
ok(D.rendija({ a: 30, lambda: 650 }).anchoCentral > D.rendija({ a: 30, lambda: 450 }).anchoCentral, 'λ larga se abre más');
cerca(D.rendija({ a: 0.5, lambda: 600 }).apertura, 90, 1e-9, 'rendija menor que λ: se abre del todo');
ok(D.rendija({ a: 0.5, lambda: 600 }).primerMinimo === Infinity, 'sin mínimo');
// Máximo secundario ~4,7 % (dato conocido del patrón sinc²).
{ const r = D.rendija({ a: 50 }); let m = 0; for (let x = r.primerMinimo; x < 2 * r.primerMinimo; x += r.primerMinimo / 2000) m = Math.max(m, r.intensidad(x)); cerca(m, 0.0472, 0.0005, 'primer máximo lateral') }
ok(D.fuentesHuygens(40, 5).join() === '-20,-10,0,10,20' && D.fuentesHuygens(40, 1)[0] === 0, 'fuentes de Huygens');
rechaza(() => D.rendija({ a: 0 })); rechaza(() => D.rendija({ lambda: NaN })); rechaza(() => D.fuentesHuygens(10, 0));

// Bessel J1 frente a valores de tabla.
for (const [x, v] of [[0, 0], [1, 0.4400505857], [2, 0.5767248078], [3, 0.3390589585], [3.8317059702, 0], [5, -0.3275791376], [7.0155866698, 0], [10, 0.0434727462]]) cerca(D.besselJ1(x), v, 2e-7, 'J1(' + x + ')');
cerca(D.besselJ1(-2), -D.besselJ1(2), 1e-15, 'impar');
// Airy: centro, primer cero y diámetro 2,44 λN.
for (const N of D.DIAFRAGMAS) {
  const d = D.diametroAiry(N); cerca(d, 2.43934 * 0.55 * N, 1e-3, 'diámetro f/' + N);
  cerca(D.airy(d / 2, { N }), 0, 1e-12, 'primer anillo oscuro f/' + N); ok(D.airy(0, { N }) === 1, 'centro');
  let prev = 1; for (let r = 0; r <= d / 2; r += d / 200) { const v = D.airy(r, { N }); ok(v <= prev + 1e-12, 'baja hacia el anillo'); prev = v }
}
cerca(D.diametroAiry(16), 21.47, 0.01, 'f/16 con 550 nm ≈ 21,5 µm');
ok(D.diametroAiry(16) > D.diametroAiry(2.8) * 5, 'cerrar el diafragma agranda el disco');
// Núcleo de convolución: suma 1, simétrico, crece con N.
for (const N of [2.8, 8, 16, 22]) { const k = D.nucleoAiry(N); let s = 0; k.datos.forEach(v => s += v); cerca(s, 1, 1e-6, 'suma 1');
  for (let j = 0; j < k.lado; j++) for (let i = 0; i < k.lado; i++) cerca(k.datos[j * k.lado + i], k.datos[(k.lado - 1 - j) * k.lado + (k.lado - 1 - i)], 1e-7, 'simetría') }
ok(D.nucleoAiry(22).radio > D.nucleoAiry(4).radio, 'f/22 más ancho');
// Desenfoque: imagen uniforme queda igual; un borde nítido se suaviza más con f/22 que con f/4.
{ const w = 24, h = 8, uni = new Uint8ClampedArray(w * h * 4).fill(140); const o = D.desenfocarDifraccion(uni, w, h, 16, { tamPixel: 2 });
  ok(o.every((v, i) => i % 4 === 3 ? v === 255 : Math.abs(v - 140) <= 1), 'uniforme intacta');
  const borde = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; borde[i] = borde[i + 1] = borde[i + 2] = x < w / 2 ? 20 : 235; borde[i + 3] = 255 }
  const ancho = img => { let t = 0; for (let x = 0; x < w; x++) { const v = img[(4 * w + x) * 4 + 1]; if (v > 40 && v < 215) t++ } return t };
  ok(ancho(D.desenfocarDifraccion(borde, w, h, 22, { tamPixel: 2 })) > ancho(D.desenfocarDifraccion(borde, w, h, 4, { tamPixel: 2 })), 'f/22 suaviza más el borde que f/4');
  rechaza(() => D.desenfocarDifraccion(borde, w + 1, h, 8)); }
cerca(D.pixelesDisco(16, 4), 5.37, 0.01, 'píxeles que cubre el disco');


// Doble rendija: máximos en m·λL/d, ceros entre franjas, dentro de la envolvente.
for (const [a, d] of [[10, 50], [20, 100], [15, 120]]) for (const l of [450, 650]) {
  const r = D.dobleRendija({ a, d, lambda: l }), f = r.interfranja;
  cerca(r.intensidad(0), 1, 1e-12, 'centro');
  for (let m = 1; m <= 3; m++) { const x = 1 * Math.tan(Math.asin(m * l * 1e-9 / (d * 1e-6))) * 1e3; cerca(r.intensidad(x), r.envolvente(x), 1e-9, `máximo m=${m}`) }
  for (let m = 0; m <= 2; m++) { const x = Math.tan(Math.asin((m + .5) * l * 1e-9 / (d * 1e-6))) * 1e3; cerca(r.intensidad(x), 0, 1e-12, 'franja oscura') }
  for (let x = -5 * f; x <= 5 * f; x += f / 9) ok(r.intensidad(x) <= r.envolvente(x) + 1e-12, 'bajo la envolvente');
}
// Más separación → franjas más juntas; más λ → más separadas. d = 5a → falta el orden 5.
ok(D.dobleRendija({ d: 200 }).interfranja < D.dobleRendija({ d: 100 }).interfranja, 'más separación, franjas más juntas');
ok(D.dobleRendija({ lambda: 650 }).interfranja > D.dobleRendija({ lambda: 450 }).interfranja, 'rojo más separadas');
{ const r = D.dobleRendija({ a: 20, d: 100 }), x5 = Math.tan(Math.asin(5 * 550e-9 / 100e-6)) * 1e3; cerca(r.intensidad(x5), 0, 1e-12, 'orden ausente cuando d = 5a') }
rechaza(() => D.dobleRendija({ a: 50, d: 20 }));
// Campo de Huygens: simétrico respecto al eje; dos rendijas → nodos donde una sola no los tiene.
{ const c1 = D.campoHuygens({ aberturas: [{ centro: 0, ancho: 8 }], lambda: 12, ancho: 200, alto: 161 }), A = (c, i, j) => Math.hypot(c.re[j * c.ancho + i], c.im[j * c.ancho + i]);
  for (let j = 0; j < 80; j += 7) for (let i = 50; i < 200; i += 13) cerca(A(c1, i, j), A(c1, i, 160 - j), 1e-4, 'simetría');
  const c2 = D.campoHuygens({ aberturas: [{ centro: -24, ancho: 6 }, { centro: 24, ancho: 6 }], lambda: 12, ancho: 220, alto: 161 });
  // a lo largo de un arco lejano, el campo de dos rendijas pasa por mínimos casi nulos; el de una no
  const perfil = c => { const v = []; for (let j = 10; j < 151; j++) v.push(A(c, 210, j)); return v };
  const p1 = perfil(D.campoHuygens({ aberturas: [{ centro: 0, ancho: 6 }], lambda: 12, ancho: 220, alto: 161 })), p2 = perfil(c2);
  const rel = p => Math.min(...p) / Math.max(...p);
  ok(rel(p2) < 0.15 && rel(p1) > 0.3, `dos rendijas: franjas oscuras (${rel(p2).toFixed(2)} frente a ${rel(p1).toFixed(2)})`);
  ok(Math.abs(c2.re[80 * 220 + 10] - Math.cos(2 * Math.PI / 12 * (10 - 40))) < 1e-6, 'onda plana antes de la pared'); }
// Fotones: el histograma se parece a la intensidad.
{ const r = D.dobleRendija({ a: 20, d: 100 }), m = D.muestreadorPantalla(r.intensidad, -20, 20); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cajas = new Array(80).fill(0), N = 200000; for (let i = 0; i < N; i++) { const x = m(rnd()); ok(x >= -20 && x <= 20, 'rango'); cajas[Math.min(79, Math.floor((x + 20) / 0.5))]++ }
  let tot = 0; const esp = cajas.map((_, i) => { const v = r.intensidad(-20 + 0.5 * i + 0.25); tot += v; return v }); let err = 0; cajas.forEach((c, i) => err += Math.abs(c / N - esp[i] / tot)); ok(err < 0.05, 'histograma ≈ intensidad (' + err.toFixed(3) + ')') }

// Agujero circular: anillos de Airy en la pared (1,22 λL/D) e imagen de la pared.
for (const Dm of [20, 60, 200]) for (const l of [450, 650]) {
  const c = D.circular({ D: Dm, lambda: l }); cerca(c.intensidad(0), 1, 1e-12, 'centro');
  cerca(c.intensidad(c.radioPrimerAnillo), 0, 1e-12, 'primer anillo oscuro'); cerca(c.radioPrimerAnillo, Math.tan(Math.asin(1.21967 * l * 1e-9 / (Dm * 1e-6))) * 1e3, 1e-3, '1,22 λ L / D');
  ok(c.intensidad(c.radioPrimerAnillo * 1.6) > 0.005 && c.intensidad(c.radioPrimerAnillo * 1.6) < 0.03, 'primer anillo brillante ~1,7 %');
}
ok(D.circular({ D: 20, lambda: 700 }).radioPrimerAnillo < 75, 'cabe en la pared con el agujero más pequeño');
ok(D.circular({ D: 30 }).diametroCentral > D.circular({ D: 120 }).diametroCentral, 'agujero más pequeño, disco más grande');
{ const W = 64, H = 32, una = D.imagenPared({ tipo: 'una', a: 40 }, W, H), cir = D.imagenPared({ tipo: 'circular', D: 40 }, W, H), dos = D.imagenPared({ tipo: 'dos', a: 20, d: 120 }, W, H);
  for (let j = 1; j < H; j++) for (let i = 0; i < W; i++) { ok(una[j * W + i] === una[i] && dos[j * W + i] === dos[i], 'rendijas: franjas verticales') }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { cerca(cir[j * W + i], cir[(H - 1 - j) * W + (W - 1 - i)], 1e-6, 'anillos simétricos') }
  ok(cir[(H / 2) * W + W / 2] > 0.9 && cir[0] < cir[(H / 2) * W + W / 2], 'brillo en el centro');
  ok(D.imagenPared({ tipo: 'una' }).length === 512 * 256 && D.imagenPared({ tipo: 'una' }).every(v => v >= 0 && v <= 1 + 1e-6), 'tamaño y rango'); }
console.log(`propiedades/difraccion.js: ${n} comprobaciones correctas`);
