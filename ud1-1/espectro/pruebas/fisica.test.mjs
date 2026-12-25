// Ejecutar: node ud1-1/espectro/pruebas/fisica.test.mjs
import * as F from '../fisica.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a} frente a ${b}`);
const pico = (f, a, b) => { let mx = -1, lm = a; for (let l = a; l <= b; l += .05) { const v = f(l); if (v > mx) { mx = v; lm = l } } return lm };
const valle = (f, a, b) => { let mn = Infinity, lm = a; for (let l = a; l <= b; l += .05) { const v = f(l); if (v < mn) { mn = v; lm = l } } return lm };

// Líneas verificadas (HyperPhysics, NIST).
const H = F.GASES.hidrogeno.lineas.map(l => l[0]), Na = F.GASES.sodio.lineas.map(l => l[0]), Hg = F.GASES.mercurio.lineas.map(l => l[0]);
ok(JSON.stringify(H) === JSON.stringify([656.281, 486.134, 434.047, 410.174]), 'líneas del hidrógeno');
ok(JSON.stringify(Na) === JSON.stringify([588.995, 589.592]), 'doblete del sodio');
ok(JSON.stringify(Hg) === JSON.stringify([404.656, 435.833, 546.074, 576.96, 579.066]), 'líneas del mercurio');
ok(F.GASES.sodio.lineas[0][1] / F.GASES.sodio.lineas[1][1] === 2, 'D2:D1 = 2:1');
ok(F.GASES.hidrogeno.absorbe === 'muy caliente' && F.GASES.sodio.absorbe === 'frío' && F.GASES.mercurio.absorbe === null, 'condiciones de absorción');
ok(F.FRAUNHOFER.includes(656.281) && F.FRAUNHOFER.includes(588.995) && F.FRAUNHOFER.includes(486.134), 'Fraunhofer incluye H y Na');

// Planck en fotones: a 2856 K crece hacia el rojo en el visible; a 6000 K es mucho más plano.
const P = F.planckFotones;
ok(P(700, 2856) > P(550, 2856) && P(550, 2856) > P(400, 2856), '2856 K crece hacia el rojo');
ok(P(400, 6000) / P(700, 6000) > 3 * P(400, 2856) / P(700, 2856), '6000 K más azul que 2856 K');
// Máximo de fotones por unidad de λ: λ·T ≈ 3,67·10⁶ nm·K (ley de Wien para fotones).
cerca(pico(l => P(l, 6000), 400, 900), 3.6696e6 / 6000, 1, 'máximo de fotones a 6000 K');

// Experimentos.
const em = F.experimento('emision', 'hidrogeno');
for (const l of H) cerca(pico(em, l - 3, l + 3), l, .1, 'pico de emisión en ' + l);
ok(em(560) < 1e-3, 'emisión: fondo negro entre líneas');
const ab = F.experimento('absorcion', 'hidrogeno');
for (const l of H) { cerca(valle(ab, l - 3, l + 3), l, .3, 'valle de absorción en ' + l); ok(ab(l) < .6 * F.LUZ_BLANCA(l), 'franja oscura marcada en ' + l) }
cerca(ab(560) / F.LUZ_BLANCA(560), 1, 1e-6, 'absorción: el resto pasa entero');
// Las líneas oscuras de la absorción caen donde las luminosas de la emisión (mismo gas).
for (const g of ['hidrogeno', 'sodio']) { const e = F.experimento('emision', g), a = F.experimento('absorcion', g); for (const [l] of F.GASES[g].lineas) ok(Math.abs(pico(e, l - 2, l + 2) - valle(a, l - 2, l + 2)) < .4, 'coincidencia ' + g + ' ' + l) }
const ar = F.experimento('absorcion', 'hidrogeno', F.SIGMA, 1.25);
for (const l of H) ok(ar(l) <= ab(l) + 1e-12, 'el realce solo oscurece más ' + l);
ok(F.experimento('continuo')(500) === P(500, 2856), 'continuo = bombilla 2856 K');

// Fuentes: finitas, no negativas y con su forma característica.
for (const [k, f] of Object.entries(F.FUENTES)) { let mx = 0; for (let l = 380; l <= 780; l += .5) { const v = f.f(l); ok(Number.isFinite(v) && v >= 0, k + ' finita en ' + l); mx = Math.max(mx, v) } ok(mx > 0, k + ' emite'); ok(f.nombre && f.tipo && f.nota, k + ' con ficha') }
const fu = F.FUENTES;
cerca(pico(fu.lps.f, 560, 620), 589, 1, 'LPS: pico en el amarillo del sodio');
cerca(valle(fu.hps.f, 580, 598), 589.3, .6, 'HPS: hueco de autoabsorción');
cerca(pico(fu.ledBlanco.f, 420, 480), 450, 1, 'LED blanco: pico azul');
ok(fu.ledBlanco.f(555) > .3 * fu.ledBlanco.f(450), 'LED blanco: banda del fósforo');
for (const m of [465, 525, 625]) cerca(pico(fu.ledRGB.f, m - 20, m + 20), m, 1, 'LED RGB banda ' + m);
ok(fu.ledRGB.f(495) < .25 * fu.ledRGB.f(525), 'LED RGB: bandas separadas');
cerca(pico(fu.mercurio.f, 540, 552), 546.074, .3, 'mercurio: línea verde');
ok(fu.halogena.f(420) / fu.halogena.f(700) > fu.tungsteno.f(420) / fu.tungsteno.f(700), 'halógena más azul que tungsteno');
for (const l of [656.281, 588.995, 486.134]) ok(F.solConLineas(l) < .6 * fu.sol.f(l), 'Sol: línea oscura en ' + l);
ok(['hps', 'mercurio', 'hmi', 'fluorescente', 'ledBlanco', 'ledRGB'].every(k => fu[k].simple) && !fu.tungsteno.simple && !fu.sol.simple, 'modelos simplificados marcados');

// Prisma BK7: índice de catálogo y dispersión normal.
cerca(F.nBK7(587.56), 1.5168, 2e-4, 'n_d del BK7');
cerca(F.nBK7(486.13), 1.5224, 2e-4, 'n_F del BK7');
cerca(F.nBK7(656.27), 1.5143, 2e-4, 'n_C del BK7');
ok(F.desviacion(400) > F.desviacion(550) && F.desviacion(550) > F.desviacion(700), 'el violeta se desvía más que el rojo');
cerca((F.desviacion(380) - F.desviacion(780)) * 180 / Math.PI, 2.0, .05, 'abanico real ≈ 2,0°');
ok(F.AMPLIACION_ABANICO === 16, 'ampliación declarada');

// Muestreador: reproduce la distribución (fracción de fotones en una ventana).
const s = F.muestreador(em); let dentro = 0; const N = 20000;
for (let i = 0; i < N; i++) { const l = s((i + .5) / N); ok(l >= 380 && l <= 780, 'muestra en rango'); if (Math.abs(l - 656.281) < 4) dentro++ }
let tot = 0, ven = 0; for (let l = 380; l <= 780; l += .1) { const v = em(l); tot += v; if (Math.abs(l - 656.281) < 4) ven += v }
cerca(dentro / N, ven / tot, .01, 'fracción de fotones en Hα');
console.log('espectro/fisica.js: ' + n + ' comprobaciones correctas');
