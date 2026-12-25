// MTA LAB · 1.1 · Laboratorio 01: la onda electromagnética. Física sin DOM.
// Pruebas: node ud1-1/ondas/pruebas/fisica.test.mjs
//
// Modelo: onda plana armónica que viaja en +x. E y B son perpendiculares entre sí y a x, y van en fase.
// La escena no está a escala: siempre se ven CICLOS longitudes de onda (en el vacío) a lo largo de LARGO unidades,
// y la onda oscila en pantalla a F_VISUAL hercios. Las lecturas (regla, cronómetro, sonda) se convierten a valores
// reales con la λ y la f elegidas, así que medir en la escena da las magnitudes reales.
// Cambio de medio simplificado: a partir de la interfaz la onda va más despacio (v = c/n), conserva la frecuencia y
// la fase es continua, así que λ se acorta (λ = λ0/n). No se modelan la reflexión parcial ni el cambio de amplitud.
import * as L from '../comun/luz.js';

export const LARGO = 12;                 // unidades de escena a lo largo de x
export const CICLOS = 4;                 // longitudes de onda (en el vacío) que caben en LARGO
export const LAMBDA_ESC = LARGO / CICLOS;
export const F_VISUAL = 0.5;             // Hz de la animación a velocidad 1
export const VENTANA_T = 3 / F_VISUAL;   // segundos de escena que enseña la gráfica temporal (3 periodos)
export const LAMBDA_MIN = 1e-12, LAMBDA_MAX = 1e4; // 1 pm … 10 km
export const VISTAS = ['perspectiva', 'lateral', 'cenital', 'frente'];
export const MODOS = ['libre', 'medicion'];
export const POLARIZACIONES = ['lineal', 'natural'];

// Situaciones de partida con longitudes de onda reales (para el generador y los retos).
export const PRESETS = Object.freeze([
  { id: 'laser-rojo', nombre: 'Láser rojo', lambda: 650e-9 },
  { id: 'laser-verde', nombre: 'Láser verde', lambda: 532e-9 },
  { id: 'azul', nombre: 'LED azul', lambda: 450e-9 },
  { id: 'mando-ir', nombre: 'Mando a distancia (IR)', lambda: 940e-9 },
  { id: 'uv', nombre: 'Lámpara UV-C', lambda: 254e-9 },
  { id: 'wifi', nombre: 'Wifi 2,4 GHz', lambda: 0.125 },
  { id: 'fm', nombre: 'Radio FM 100 MHz', lambda: 3 },
  { id: 'rayos-x', nombre: 'Rayos X', lambda: 1e-10 },
]);

export function estadoInicial() {
  return {
    lambda: 532e-9,                     // m, en el vacío
    entrada: 'lambda',                  // qué fija el alumno: 'lambda' o 'f'
    amplitud: 1,                        // relativa (0,25 … 2)
    polarizacion: { tipo: 'lineal', angulo: 90 }, // grados tal como se ven en la vista De frente (mirando hacia la fuente):
                                                  // 0 = horizontal, 90 = vertical, crece en sentido antihorario
    medio: { activo: false, id: 'agua', x: 6 },   // x de la interfaz en unidades de escena
    tiempo: { reproduciendo: true, velocidad: 1, t: 0 }, // t en segundos de escena
    sonda: { x: 2.25 },                 // unidades de escena
    vista: 'perspectiva',
    capas: { E: true, B: true },
    modo: 'libre',                      // 'libre' enseña los valores calculados; 'medicion' los oculta
    regla: { a: 1.1, b: 2.6 },          // unidades de escena (no alineada con un ciclo: la medida la hace el alumno)
    crono: { a: 0.6, b: 1.7 },          // segundos de escena dentro de la ventana temporal
  };
}

const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const finito = (x, def) => typeof x === 'number' && Number.isFinite(x) ? x : def;

// Mezcla los cambios con el estado y deja todo dentro de rango. No muta el original.
export function normalizar(estado, cambios = {}) {
  const e = structuredClone(estado), c = cambios;
  if ('lambda' in c) e.lambda = lim(finito(c.lambda, e.lambda), LAMBDA_MIN, LAMBDA_MAX);
  if ('f' in c && finito(c.f, 0) > 0) e.lambda = lim(L.longitudDeOnda(c.f), LAMBDA_MIN, LAMBDA_MAX);
  if (c.entrada === 'lambda' || c.entrada === 'f') e.entrada = c.entrada;
  if ('amplitud' in c) e.amplitud = lim(finito(c.amplitud, e.amplitud), 0.25, 2);
  if (c.polarizacion) {
    if (POLARIZACIONES.includes(c.polarizacion.tipo)) e.polarizacion.tipo = c.polarizacion.tipo;
    if ('angulo' in c.polarizacion) e.polarizacion.angulo = ((finito(c.polarizacion.angulo, e.polarizacion.angulo) % 180) + 180) % 180;
  }
  if (c.medio) {
    if ('activo' in c.medio) e.medio.activo = !!c.medio.activo;
    if (c.medio.id && L.MEDIOS[c.medio.id] && c.medio.id !== 'vacio') e.medio.id = c.medio.id;
    if ('x' in c.medio) e.medio.x = lim(finito(c.medio.x, e.medio.x), 2, LARGO - 2);
  }
  if (c.tiempo) {
    if ('reproduciendo' in c.tiempo) e.tiempo.reproduciendo = !!c.tiempo.reproduciendo;
    if ('velocidad' in c.tiempo) e.tiempo.velocidad = lim(finito(c.tiempo.velocidad, 1), 0.1, 3);
    if ('t' in c.tiempo) e.tiempo.t = Math.max(0, finito(c.tiempo.t, 0));
  }
  if (c.sonda && 'x' in c.sonda) e.sonda.x = lim(finito(c.sonda.x, e.sonda.x), 0, LARGO);
  if (VISTAS.includes(c.vista)) e.vista = c.vista;
  if (c.capas) { if ('E' in c.capas) e.capas.E = !!c.capas.E; if ('B' in c.capas) e.capas.B = !!c.capas.B }
  if (MODOS.includes(c.modo)) e.modo = c.modo;
  if (c.regla) for (const k of ['a', 'b']) if (k in c.regla) e.regla[k] = lim(finito(c.regla[k], e.regla[k]), 0, LARGO);
  if (c.crono) for (const k of ['a', 'b']) if (k in c.crono) e.crono[k] = lim(finito(c.crono[k], e.crono[k]), 0, VENTANA_T);
  // Los índices de agua y vidrio solo valen en el rango óptico: fuera de él no se deja activar el medio.
  if (e.medio.activo && !L.medioValido(e.medio.id, e.lambda)) e.medio.activo = false;
  return e;
}

export const medioDisponible = e => L.medioValido(e.medio.id, e.lambda);
export const indiceEn = (e, x) => e.medio.activo && x >= e.medio.x ? L.MEDIOS[e.medio.id].n : 1;
// Camino óptico (unidades de escena): dentro del medio cada unidad cuenta n veces. Da la continuidad de fase.
export const camino = (e, x) => e.medio.activo && x > e.medio.x ? e.medio.x + L.MEDIOS[e.medio.id].n * (x - e.medio.x) : x;
// Coordenada de onda en ciclos: u = camino/λ_esc − f_visual·t. La fase es 2π·u.
export const ciclos = (e, x, t) => camino(e, x) / LAMBDA_ESC - F_VISUAL * t;

// Luz no polarizada: dos componentes perpendiculares cuya orientación (ψ) y desfase (δ) cambian de forma aleatoria
// y suave a lo largo de la onda (cada pocos ciclos), sin relación de fase fija. El patrón viaja con la onda.
// |E| máximo = A como en la lineal, así que la intensidad media es la misma.
function ruido(u, semilla) {
  const i = Math.floor(u), t = u - i, s = t * t * (3 - 2 * t);
  const h = k => { const x = Math.sin((k + semilla * 97.13) * 12.9898) * 43758.5453; return x - Math.floor(x) };
  return h(i) * (1 - s) + h(i + 1) * s; // 0…1
}
export function orientacionNatural(u) {
  const w = u / 1.6; // correlación de ~1,6 ciclos
  return { psi: Math.PI * (2 * ruido(w, 1) + ruido(w * 2.3, 2)), delta: 2 * Math.PI * (ruido(w * 1.3, 3) + ruido(w * 3.1, 4)) };
}

// Campo en x (escena) y t (s de escena). E = [Ey, Ez] en unidades de amplitud. B se da como v·B para que se dibuje
// con la misma longitud que E (en realidad B0 = E0/v): B = x̂ × E = [−Ez, Ey].
export function campo(e, x, t) {
  const u = ciclos(e, x, t), ph = 2 * Math.PI * u, A = e.amplitud;
  let ey, ez;
  if (e.polarizacion.tipo === 'natural') {
    const { psi, delta } = orientacionNatural(u);
    ey = A * Math.sin(psi) * Math.cos(ph); ez = A * Math.cos(psi) * Math.cos(ph + delta);
  } else {
    const th = e.polarizacion.angulo * Math.PI / 180, c = A * Math.cos(ph);
    ey = c * Math.sin(th); ez = -c * Math.cos(th); // mirando hacia la fuente (−x), la derecha del observador es −z
  }
  return { E: [ey, ez], B: [-ez, ey], fase: ph };
}

// Magnitudes calculadas y lecturas de los instrumentos, con unidades SI.
export function metricas(e) {
  const f = L.frecuencia(e.lambda), T = 1 / f, n = e.medio.activo ? L.MEDIOS[e.medio.id].n : 1;
  const metrosPorUnidad = e.lambda / LAMBDA_ESC, segundosPorSegundo = F_VISUAL / f;
  const col = L.colorLambda(e.lambda), reg = L.region(e.lambda), cs = campo(e, e.sonda.x, e.tiempo.t), nS = indiceEn(e, e.sonda.x);
  return {
    c: L.C_APUNTES,                                    // m/s (300.000 km/s)
    lambda: e.lambda, f, T,                            // m, Hz, s (en el vacío)
    medio: { activo: e.medio.activo, id: e.medio.id, nombre: L.MEDIOS[e.medio.id].nombre, n: L.MEDIOS[e.medio.id].n, disponible: medioDisponible(e) },
    n, v: L.velocidad(n), lambdaMedio: e.lambda / n,  // en el medio si está activo
    color: { hex: col.hex, rgb: col.rgb, visible: col.visible, nombre: L.nombreColor(e.lambda) },
    region: { id: reg.id, nombre: reg.nombre },
    amplitud: e.amplitud, intensidadRelativa: L.intensidadRelativa(e.amplitud), // mismo medio: I ∝ A²
    escala: { metrosPorUnidad, segundosPorSegundo, tiempoReal: e.tiempo.velocidad * segundosPorSegundo }, // s reales por s de pantalla
    sonda: { x: e.sonda.x, xReal: e.sonda.x * metrosPorUnidad, E: cs.E, B: cs.B, n: nS, enMedio: nS !== 1 },
    regla: { dx: Math.abs(e.regla.b - e.regla.a), dxReal: Math.abs(e.regla.b - e.regla.a) * metrosPorUnidad },
    crono: { dt: Math.abs(e.crono.b - e.crono.a), dtReal: Math.abs(e.crono.b - e.crono.a) * segundosPorSegundo },
  };
}
