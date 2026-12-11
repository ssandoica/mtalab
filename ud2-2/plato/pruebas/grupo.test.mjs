// node ud2-2/plato/pruebas/grupo.test.mjs
import * as F from '../fisica.js';
import * as G from '../grupo.js';
let n = 0;
const ok = (c, m) => { if (!c) throw new Error('FALLA: ' + m); n++ };
const near = (a, b, t, m) => ok(Math.abs(a - b) <= t, `${m}: ${a} ≠ ${b}`);

// Calibración igual que el fotómetro: f/4 con 2000 lx, f/8 con 8000 lx
near(G.numeroF(2000), 4, 1e-9, 'f/4 a 2000 lx');
near(G.numeroF(8000), 8, 1e-9, 'f/8 a 8000 lx');
ok(G.numeroF(0) === null, 'sin luz no hay número f');

// Uniformidad con números redondos
const u = G.uniformidad([{ lux: 1000 }, { lux: 500 }, { lux: 250 }]);
near(u.relacion, 4, 1e-9, 'relación máx/mín'); near(u.pasos, 2, 1e-9, '4:1 son 2 pasos'); ok(u.estado === 'desigual', 'dos pasos es desigual');
near(u.minSobreMedia, 250 / (1750 / 3), 1e-9, 'mínimo entre media');
ok(G.uniformidad([{ lux: 1000 }, { lux: 900 }]).estado === 'uniforme', 'menos de 1/3 de paso es uniforme');
ok(G.uniformidad([{ lux: 1000 }, { lux: 600 }]).estado === 'aceptable', 'entre 1/3 y 1 paso es aceptable');
ok(G.uniformidad([{ lux: 1000 }, { lux: 0 }]).estado === 'alguien sin luz', 'una persona a oscuras');
ok(G.uniformidad([{ lux: 0 }, { lux: 0 }]).estado === 'sin luz', 'todo a oscuras');
ok(G.uniformidad([]).estado === 'sin personas', 'sin personas');

// Con la física real: una sola luz frontal y dos caras a distinta distancia → cuadrado inverso
const e = F.estadoInicial();
e.ambiente = 0; e.rebotes = [];
e.luminarias = [{ id: 'clave', tipo: 'fresnel', encendida: true, nivel: 100, carro: 1, pos: [0, 1.6, 4], apunta: [0, 1.6, 0], palas: null, cuchillas: null, modificador: null }];
const cara = z => ({ pos: [0, 1.6, z], normal: [0, 0, 1] });
const r = G.medirPersonas(e, [{ id: 'a', punto: cara(2) }, { id: 'b', punto: cara(0) }]);
near(r.lecturas[0].lux / r.lecturas[1].lux, 4, 0.02, 'a 2 m y a 4 m: cuatro veces más luz (cuadrado inverso, eje del haz)');
near(r.resumen.pasos, 2, 0.01, 'eso son 2 pasos');
near(r.lecturas[1].pasosBajoMax, 2, 0.01, 'la lejana está 2 pasos por debajo');
ok(r.lecturas[0].pasosBajoMax === 0, 'la más iluminada está a 0 pasos de la máxima');
near(r.lecturas[0].N / r.lecturas[1].N, 2, 0.01, 'dos pasos son el doble de número f');

// Mismo punto y mismo estado que medir(): el grupo no inventa nada
near(G.medirPersonas(e, [{ id: 'x', punto: cara(1) }]).lecturas[0].lux, F.medir(e, cara(1)), 1e-9, 'coincide con medir()');
// Medida por fuente
near(G.medirPersonas(e, [{ id: 'x', punto: cara(1) }], 'clave').lecturas[0].lux, F.medir(e, cara(1), 'clave'), 1e-9, 'por fuente');
// Falta el punto
let lanzo = false; try { G.medirPersonas(e, [{ id: 'z' }]) } catch (err) { lanzo = err instanceof RangeError } ok(lanzo, 'sin punto lanza RangeError');

console.log('grupo.js:', n, 'comprobaciones correctas');
