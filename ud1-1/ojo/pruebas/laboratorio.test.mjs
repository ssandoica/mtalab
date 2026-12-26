// Ejecutar: node ud1-1/ojo/pruebas/laboratorio.test.mjs — controlador, física añadida y retos del ojo.
import * as F from '../fisica.js';
import { crearLaboratorio, ESTADO_INICIAL, valorValido, calcular, DISTANCIAS, ESCENAS_LUZ, ACELERACION_ADAPTACION } from '../lab.js';
import { RETOS, crearSeguimiento, evaluar } from '../retos.js';
let n = 0; const ok = (c, m) => { n++; if (!c) throw Error('Falla: ' + m) };
const cerca = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
// Retina (Curcio et al. 1990): conos ~10 veces menos a 1 mm; presentes en toda la retina; zona sin bastones de 0,35 mm; máximo de bastones ≈ 4 mm.
ok(cerca(F.densidad(1).conos, 0.1, 0.01), 'conos a 1 mm'); ok(F.ZONA_SIN_BASTONES === 0.175, 'zona sin bastones');
for (let e = 0; e <= 12; e += 0.05) { const d = F.densidad(e); ok(d.conos > 0.03 && d.bastones >= 0 && d.bastones <= 1, 'rangos'); if (e <= 0.175) ok(d.bastones === 0, 'sin bastones') }
{ let mx = 0, em = 0; for (let e = 0; e <= 12; e += 0.01) { const b = F.densidad(e).bastones; if (b > mx) { mx = b; em = e } } ok(Math.abs(em - 4) < 0.05, 'máximo de bastones en el anillo de la papila ' + em) }
for (let e = 0; e <= 12; e += 0.1) { const m = F.mosaico(e); ok(m.fraccionConos > 0 && m.fraccionConos <= 1 && cerca(m.conos.rojo + m.conos.verde + m.conos.azul, 1, 1e-12), 'mosaico') }
ok(F.mosaico(0).fraccionConos === 1 && F.mosaico(0).conos.azul === 0 && F.mosaico(5).fraccionConos < 0.1, 'fóvea solo conos, periferia mayoría de bastones');
// Enfoque e imagen.
{ const Ac = F.acomodacionPara(250).A; ok(F.enfoque(250, 0).posicion === 'detras' && F.enfoque(250, Ac).posicion === 'sobre' && F.enfoque(250, 1).posicion === 'delante' && F.enfoque(Infinity, 0).posicion === 'sobre', 'posiciones del foco') }
{ const im = F.imagenRetina(1700, 10000, 0); ok(im.invertida && im.altura < -2.5 && im.altura > -3.2, 'imagen invertida de una persona a 10 m: ' + im.altura) }
// Controlador.
{ const L = crearLaboratorio(); let evs = []; L.on('change', e => evs.push(e));
  ok(L.getState().experiencia === 'anatomia' && L.getFisica().piezas.cristalino, 'inicio');
  ok(L.usuario('distancia', 250) && evs.at(-1).control === 'distancia' && evs.at(-1).origen === 'usuario', 'evento de usuario');
  ok(!L.usuario('distancia', 123), 'distancia no válida'); ok(L.getFisica().enfoque.posicion === 'detras', 'desenfocado');
  L.enfocar(); ok(L.getFisica().enfoque.posicion === 'sobre', 'enfocar');
  L.usuario('autoEnfoque', true); L.usuario('distancia', 1000); ok(L.getFisica().enfoque.posicion === 'sobre', 'autoenfoque');
  L.usuario('distancia', 100); ok(L.getState().acomodacion === 1 && L.getFisica().enfoque.posicion === 'detras' && !L.getFisica().acomodacionNecesaria.alcanzable, 'más cerca que el punto próximo');
  for (const d of DISTANCIAS) ok(valorValido('distancia', d) === d, 'distancias');
  // Pupila: escalón de luz; se cierra en ≈0,3 s y se abre en ≈1,5 s (90 %).
  const P = crearLaboratorio({ luminancia: ESCENAS_LUZ.luna }); P.setState({ pupila: F.pupila(ESCENAS_LUZ.luna) }); const d0 = P.getState().pupila;
  P.usuario('luminancia', ESCENAS_LUZ.sol); const obj = F.pupila(ESCENAS_LUZ.sol); let t = 0; while (Math.abs(P.getState().pupila - obj) > 0.1 * Math.abs(d0 - obj)) { P.tick(0.01); t += 0.01 }
  ok(Math.abs(t - 0.3) < 0.02, 'se cierra en 0,3 s: ' + t.toFixed(2));
  P.usuario('luminancia', ESCENAS_LUZ.luna); const d1 = P.getState().pupila, obj2 = F.pupila(ESCENAS_LUZ.luna); t = 0; while (Math.abs(P.getState().pupila - obj2) > 0.1 * Math.abs(d1 - obj2)) { P.tick(0.01); t += 0.01 }
  ok(Math.abs(t - 1.5) < 0.02, 'se abre en 1,5 s: ' + t.toFixed(2));
  ok(P.getFisica().vision.regimen === 'escotopica' || P.getFisica().vision.regimen === 'mesopica', 'visión con luna');
  P.usuario('pupilaManual', 3); for (let i = 0; i < 300; i++) P.tick(0.01); ok(cerca(P.getState().pupila, 3, 0.01), 'pupila manual');
  // Adaptación acelerada y reinicio al volver a la luz.
  const D = crearLaboratorio({ luminancia: 0.001 }); D.usuario('adaptando', true); D.tick(1); ok(D.getState().tiempoOscuridad === ACELERACION_ADAPTACION && D.getFisica().adaptacion.acelerada === 60, 'adaptación acelerada');
  D.usuario('luminancia', 1000); ok(D.getState().tiempoOscuridad === 0 && !D.getState().adaptando, 'reinicio con luz');
  // Bloqueos.
  const B = crearLaboratorio(); B.configurar({ bloquear: ['distancia'] }); ok(!B.usuario('distancia', 250) && B.setState({ distancia: 250 }), 'bloqueo solo para el usuario');
  ok(!crearLaboratorio().tick(0.1), 'reposo: tick sin cambios no emite'); }
// Retos.
const sesion = id => { const r = RETOS.find(x => x.id === id), L = crearLaboratorio(), seg = crearSeguimiento(); L.setState(r.inicio); L.configurar({ bloquear: r.bloquear }); seg.fijarInicio(L.getState()); L.on('change', e => seg.registrar(e));
  return { L, seg, ev: (resp = null) => evaluar(id, L.getState(), L.getFisica(), seg, resp), tick: (dt, k) => { for (let i = 0; i < k; i++) { seg.avanzar(dt); L.tick(dt) } } } };
{ const s = sesion('cerca'); ok(!s.ev().ok, 'cerca sin mover'); s.L.usuario('acomodacion', 1); ok(!s.ev().ok && /antes/.test(s.ev().motivo), 'cerca: pasado');
  s.L.usuario('acomodacion', F.acomodacionPara(250).A); ok(s.ev().ok, 'cerca: enfocado'); }
{ const s = sesion('limite'); s.L.usuario('distancia', 150); s.L.usuario('acomodacion', 1); ok(!s.ev().ok, '15 cm aún se enfoca'); s.L.usuario('distancia', 100); ok(s.ev().ok, '10 cm no se puede'); }
{ const s = sesion('ciliar'); ok(!s.ev('relaja').ok, 'ciliar: sin alejar'); s.L.usuario('distancia', Infinity); ok(!s.ev('contrae').ok && s.ev('relaja').ok && s.L.getState().acomodacion === 0, 'ciliar'); }
{ const s = sesion('pupila'); s.L.usuario('luminancia', ESCENAS_LUZ.sol); s.tick(0.02, 150); s.L.usuario('luminancia', ESCENAS_LUZ.luna); ok(!s.ev('abrirse').ok, 'pupila: falta esperar'); s.tick(0.02, 150);
  const t = s.seg.tiempos(); ok(t.cerrarse !== null && t.abrirse !== null && t.abrirse > 3 * t.cerrarse, 'tiempos medidos ' + JSON.stringify(t)); ok(s.ev('abrirse').ok && !s.ev('cerrarse').ok, 'pupila'); }
{ const s = sesion('noche'); ok(!s.ev('bastones').ok, 'noche: sin bajar la luz'); s.L.usuario('luminancia', ESCENAS_LUZ.estrellas); ok(s.ev('bastones').ok && !s.ev('conos').ok, 'noche'); }
{ const s = sesion('centro'); ok(!s.ev().ok, 'centro: periferia'); s.L.usuario('zonaRetina', 0.5); ok(!s.ev().ok && /fóvea/.test(s.ev().motivo), 'centro: fóvea con bastones'); s.L.usuario('zonaRetina', 0.1); ok(s.ev().ok, 'centro'); }
// luzRelativa: 1 en interior, proporcional al área de la pupila.
{ const L = crearLaboratorio({ luminancia: 100 }); ok(cerca(L.getFisica().pupila.luzRelativa, 1, 1e-12), 'luz relativa en interior');
  L.usuario('pupilaManual', 6); for (let i = 0; i < 500; i++) L.tick(0.01); const f = L.getFisica().pupila; ok(cerca(f.luzRelativa, (f.actual / F.pupila(100)) ** 2, 1e-12) && f.luzRelativa > 3, 'luz relativa ∝ Ø²'); }
// Mapa de actividad: densidad × peso del régimen. Sol → centro; atardecer → ambas; noche → periferia y centro apagado.
{ const zonas = { sol: 'centro', interior: 'centro', atardecer: 'ambas', luna: 'periferia', estrellas: 'periferia' };
  for (const [k, z] of Object.entries(zonas)) { const m = F.mapaActividad(ESCENAS_LUZ[k]); ok(m.resumen.zonaActiva === z, 'zona activa ' + k + ': ' + m.resumen.zonaActiva); ok(m.muestras.length === 241 && m.muestras.every(x => x.total >= 0 && x.total <= 1 && Number.isFinite(x.conos) && Number.isFinite(x.bastones)), 'muestras ' + k) }
  ok(F.mapaActividad(ESCENAS_LUZ.estrellas).resumen.centroApagado && !F.mapaActividad(ESCENAS_LUZ.sol).resumen.centroApagado, 'centro apagado de noche');
  for (const L of [1e4, 1, 0.0005]) { const v = F.vision(L), m = F.mapaActividad(L); for (const x of m.muestras.filter((_, j) => j % 20 === 0)) { const d = F.densidad(x.e); ok(cerca(x.conos, d.conos * v.pesoConos, 1e-12) && cerca(x.bastones, d.bastones * v.pesoBastones, 1e-12), 'actividad = densidad × peso') } }
  const Lb = crearLaboratorio({ luminancia: ESCENAS_LUZ.luna }); ok(Lb.getFisica().retina.mapaActividad.resumen.zonaActiva === 'periferia', 'mapa en la física del laboratorio'); }
// Haz de rayos desde el objeto (acomodación): rayos reales desde la base y la punta; la mancha del haz sigue a desenfoque().
for (const d of DISTANCIAS) for (const A of [0, 0.5, 1]) for (const D of [2, 4, 7]) {
  const h = F.haz(d, A, D), [eje, punta] = h.haces;
  ok(eje.id === 'eje' && punta.id === 'punta' && h.invertida, 'haz: base y punta, imagen invertida');
  for (const b of h.haces) { ok(b.rayos.length === F.HAZ.rayos && b.bloqueados.length > 0, 'haz: rayos que pasan y que para el iris ' + d + ' ' + A + ' ' + D);
    ok(b.rayos.every(r => cerca(r.retina[0], r.puntos.at(-1)[0]) && r.puntos.length === 6), 'haz: objeto, 4 superficies y retina');
    if (d !== Infinity) ok(b.rayos.every(r => cerca(r.puntos[0][0], -d)), 'haz: los rayos salen del objeto') }
  ok(cerca(eje.centroRetina[1], 0, 1e-9), 'haz: la base se proyecta en el eje');
  const m = F.desenfoque(d, A, D); ok(Math.abs(eje.mancha - m) < 0.03 + 0.05 * m, 'haz: mancha coherente con desenfoque ' + d + ' ' + A + ' ' + D + ': ' + eje.mancha + ' / ' + m) }
{ const Ac = F.acomodacionPara(250).A; ok(F.haz(250, Ac).haces[0].mancha < F.TOLERANCIA_ENFOQUE && F.haz(250, 0).haces[0].mancha > 0.25, 'haz: acomodar junta los rayos en la retina') }
{ const L = crearLaboratorio(); L.usuario('distancia', 500); ok(L.getFisica().haz.d === 500 && L.getFisica().haz.haces.length === 2, 'haz en la física del laboratorio') }
console.log(`ojo · controlador, retina y retos: ${n} comprobaciones correctas`);
