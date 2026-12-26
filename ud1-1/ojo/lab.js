// MTA LAB · 1.1 · El ojo humano · estado y controlador (sin DOM). Contrato: docs/api-ojo-laboratorio.md.
import * as F from './fisica.js';

export const EXPERIENCIAS = Object.freeze(['anatomia', 'acomodacion', 'pupila', 'retina']);
export const VISTAS = Object.freeze(['completo', 'corte', 'despiece']);
export const PIEZAS = Object.freeze(['cornea', 'esclerotica', 'iris', 'pupila', 'cristalino', 'musculoCiliar', 'fibrasZonulares', 'humorVitreo', 'retina', 'fovea', 'nervioOptico']);
// Distancias del objeto (mm). Infinity = lejos.
export const DISTANCIAS = Object.freeze([Infinity, 6000, 2000, 1000, 500, 250, 150, 100]);
// Escenas de luz (cd/m²): nombres para la interfaz; la pupila y el tipo de visión salen de la física.
export const ESCENAS_LUZ = Object.freeze({ sol: 10000, interior: 100, atardecer: 1, luna: 0.01, estrellas: 0.0005 });
export const RANGOS = Object.freeze({ acomodacion: [0, 1, 0.01], luminancia: [1e-4, 1e4], zonaRetina: [0, 12, 0.05], pupilaManual: [2, 8, 0.1] });
// La adaptación a la oscuridad dura decenas de minutos; en el laboratorio se acelera y se rotula como tal.
export const ACELERACION_ADAPTACION = 60;
// Pupila de referencia para luzRelativa: la de una escena de interior.
export const PUPILA_REFERENCIA = F.pupila(ESCENAS_LUZ.interior);

export const ESTADO_INICIAL = Object.freeze({
  experiencia: 'anatomia', vista: 'completo', seleccion: null, rayos: false,
  distancia: Infinity, acomodacion: 0, autoEnfoque: false,
  luminancia: 100, pupila: F.pupila(100), pupilaManual: null,
  zonaRetina: 0, adaptando: false, tiempoOscuridad: 0,
});
const copia = e => ({ ...e });

export function valorValido(control, v) {
  switch (control) {
    case 'experiencia': return EXPERIENCIAS.includes(v) ? v : null;
    case 'vista': return VISTAS.includes(v) ? v : null;
    case 'seleccion': return v === null || PIEZAS.includes(v) ? v : null;
    case 'rayos': case 'autoEnfoque': case 'adaptando': return !!v;
    case 'distancia': return DISTANCIAS.includes(v) ? v : null;
    case 'acomodacion': { const [a, b, p] = RANGOS.acomodacion; return Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v / p) * p)) : null }
    case 'luminancia': { const [a, b] = RANGOS.luminancia; return Number.isFinite(v) && v > 0 ? Math.min(b, Math.max(a, v)) : null }
    case 'zonaRetina': { const [a, b, p] = RANGOS.zonaRetina; return Number.isFinite(v) ? Math.min(b, Math.max(a, +(Math.round(Math.abs(v) / p) * p).toFixed(6))) : null }
    case 'pupilaManual': { if (v === null) return null; const [a, b, p] = RANGOS.pupilaManual; return Number.isFinite(v) ? Math.min(b, Math.max(a, +(Math.round(v / p) * p).toFixed(6))) : undefined }
    case 'pupila': return Number.isFinite(v) ? Math.min(8, Math.max(1.5, v)) : null;
    case 'tiempoOscuridad': return Number.isFinite(v) && v >= 0 ? v : null;
    default: return undefined;
  }
}

// Física derivada del estado: todo lo que las vistas necesitan para dibujar.
export function calcular(e) {
  const A = e.acomodacion, D = e.pupila, d = e.distancia;
  const piezas = F.piezas(A, D), objetivo = e.pupilaManual ?? F.pupila(e.luminancia);
  const enfoque = F.enfoque(d, A, D);
  return {
    piezas, superficies: F.superficies(A), puntoProximo: F.PUNTO_PROXIMO,
    enfoque,                                                     // { zFoco, dz, mancha, posicion: 'delante'|'sobre'|'detras' }
    haz: F.haz(d, A, D),                                         // rayos desde la base y la punta del objeto (ver fisica.haz)
    acomodacionNecesaria: F.acomodacionPara(d),                  // { A, alcanzable }
    imagen: d === Infinity ? null : F.imagenRetina(100, d, A),   // objeto de referencia de 100 mm (uso pendiente de Sergio)
    // luzRelativa: luz que entra por la pupila respecto a la de una escena de interior (área de la abertura, Ø² relativo).
    pupila: { actual: D, objetivo, enMovimiento: Math.abs(D - objetivo) > 0.02, cerrando: objetivo < D, luzRelativa: (D / PUPILA_REFERENCIA) ** 2 },
    vision: F.vision(e.luminancia),
    retina: { zona: e.zonaRetina, densidad: F.densidad(e.zonaRetina), mosaico: F.mosaico(e.zonaRetina), enFovea: e.zonaRetina <= F.FOVEA.diametro / 2, sinBastones: e.zonaRetina <= F.ZONA_SIN_BASTONES, mapaActividad: F.mapaActividad(e.luminancia) },
    adaptacion: { t: e.tiempoOscuridad, ...F.adaptacionDetalle(e.tiempoOscuridad), total: F.adaptacion(e.tiempoOscuridad), acelerada: ACELERACION_ADAPTACION },
  };
}

// Controlador. No pinta nada: las vistas se suscriben con on('change') y llaman a tick(dt) desde su bucle de animación
// solo mientras haya algo en movimiento (fisica.pupila.enMovimiento o estado.adaptando).
export function crearLaboratorio(inicial = {}) {
  let estado = copia(ESTADO_INICIAL), bloqueados = new Set();
  for (const [k, v] of Object.entries(inicial)) { const w = valorValido(k, v); if (w !== null && w !== undefined) estado[k] = w }
  let fisica = calcular(estado); const oyentes = new Set();
  const emitir = (origen, control, anterior) => { fisica = calcular(estado); const ev = { origen, control, anterior, estado: copia(estado), fisica }; for (const f of oyentes) f(ev) };
  function aplicar(cambios, origen) {
    const anterior = copia(estado); let control = null;
    for (const [k, v] of Object.entries(cambios)) {
      if (origen === 'usuario' && bloqueados.has(k)) continue;
      const w = valorValido(k, v); if (w === undefined || (w === null && k !== 'seleccion' && k !== 'pupilaManual')) continue;
      if (estado[k] !== w) { estado[k] = w; control = control ? 'varios' : k }
    }
    // Reglas: con autoenfoque, la acomodación sigue a la distancia (hasta el límite). Al volver a la luz se reinicia la adaptación.
    if (estado.autoEnfoque && ('distancia' in cambios || 'autoEnfoque' in cambios)) estado.acomodacion = valorValido('acomodacion', F.acomodacionPara(estado.distancia).A);
    if ('luminancia' in cambios && estado.luminancia >= F.LIMITES_VISION.fotopica) { estado.tiempoOscuridad = 0; estado.adaptando = false }
    if (control) emitir(origen, control, anterior);
    return control !== null;
  }
  return {
    getState: () => copia(estado), getFisica: () => fisica,
    setState: (c, origen = 'api') => aplicar(c, origen),
    usuario: (control, valor) => aplicar({ [control]: valor }, 'usuario'),
    enfocar: () => aplicar({ acomodacion: F.acomodacionPara(estado.distancia).A }, 'usuario'),
    // Avanza el tiempo: la pupila se acerca a su objetivo (0,3 s / 1,5 s) y, si procede, corre la adaptación (acelerada).
    tick(dt) {
      if (!(dt > 0)) return false; const anterior = copia(estado); let cambio = false;
      const obj = estado.pupilaManual ?? F.pupila(estado.luminancia);
      if (Math.abs(estado.pupila - obj) > 1e-3) { estado.pupila = F.pasoPupila(estado.pupila, obj, dt); cambio = true }
      if (estado.adaptando) { estado.tiempoOscuridad += dt * ACELERACION_ADAPTACION; cambio = true }
      if (cambio) emitir('tiempo', 'tick', anterior); return cambio;
    },
    configurar({ bloquear } = {}) { if (bloquear) bloqueados = new Set(bloquear) },
    on(t, f) { if (t === 'change') oyentes.add(f) }, off(t, f) { if (t === 'change') oyentes.delete(f) },
    reiniciar() { estado = copia(ESTADO_INICIAL); emitir('api', 'reiniciar', null) },
  };
}
