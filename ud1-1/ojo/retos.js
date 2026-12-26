// MTA LAB · 1.1 · El ojo humano · retos (sin DOM). Contenidos de las diapositivas 72-77 de los apuntes.
import * as F from './fisica.js';
// tipo 'accion': se valida con el estado y la física. tipo 'pregunta': además hay que elegir una opción (ids en `opciones`).
export const RETOS = Object.freeze([
  { id: 'cerca', experiencia: 'acomodacion', tipo: 'accion', titulo: 'Enfoca de cerca', inicio: { experiencia: 'acomodacion', vista: 'corte', rayos: true, distancia: 250, acomodacion: 0, autoEnfoque: false }, bloquear: ['distancia', 'autoEnfoque'] },
  { id: 'limite', experiencia: 'acomodacion', tipo: 'accion', titulo: 'Demasiado cerca', inicio: { experiencia: 'acomodacion', vista: 'corte', rayos: true, distancia: 250, acomodacion: 0, autoEnfoque: false }, bloquear: ['autoEnfoque'] },
  { id: 'ciliar', experiencia: 'acomodacion', tipo: 'pregunta', titulo: 'El músculo ciliar', opciones: ['contrae', 'relaja', 'igual'], correcta: 'relaja', inicio: { experiencia: 'acomodacion', vista: 'corte', rayos: true, distancia: 250, autoEnfoque: true }, bloquear: ['autoEnfoque'] },
  { id: 'pupila', experiencia: 'pupila', tipo: 'pregunta', titulo: 'Cerrar y abrir', opciones: ['cerrarse', 'abrirse', 'igual'], correcta: 'abrirse', inicio: { experiencia: 'pupila', vista: 'completo', luminancia: 100, pupilaManual: null }, bloquear: ['pupilaManual'] },
  { id: 'noche', experiencia: 'retina', tipo: 'pregunta', titulo: 'Ver de noche', opciones: ['conos', 'bastones', 'ambos'], correcta: 'bastones', inicio: { experiencia: 'retina', luminancia: 100 }, bloquear: [] },
  { id: 'centro', experiencia: 'retina', tipo: 'accion', titulo: 'Sin bastones', inicio: { experiencia: 'retina', zonaRetina: 6 }, bloquear: [] },
]);
const no = motivo => ({ ok: false, motivo });
// Seguimiento de lo que ha hecho el alumno desde que empezó el reto (se alimenta con los eventos del laboratorio).
export function crearSeguimiento() {
  let inicio = null, interaccion = false, distancias = new Set(), luzMin = Infinity, luzMax = 0, cambioLuz = null, tiempos = { cerrarse: null, abrirse: null }, reloj = 0, acomodo = [];
  return {
    fijarInicio(estado) { inicio = { ...estado }; interaccion = false; distancias = new Set([estado.distancia]); luzMin = luzMax = estado.luminancia; cambioLuz = null; tiempos = { cerrarse: null, abrirse: null }; reloj = 0; acomodo = [] },
    registrar(ev) {
      if (ev.origen === 'usuario') interaccion = true;
      const e = ev.estado; distancias.add(e.distancia); luzMin = Math.min(luzMin, e.luminancia); luzMax = Math.max(luzMax, e.luminancia);
      if (ev.control === 'luminancia' || ev.control === 'varios') { const obj = e.pupilaManual ?? F.pupila(e.luminancia); cambioLuz = { t: reloj, desde: e.pupila, objetivo: obj, sentido: obj < e.pupila ? 'cerrarse' : 'abrirse' } }
      if (cambioLuz && tiempos[cambioLuz.sentido] === null && Math.abs(e.pupila - cambioLuz.objetivo) <= 0.1 * Math.abs(cambioLuz.desde - cambioLuz.objetivo) && Math.abs(cambioLuz.desde - cambioLuz.objetivo) > 0.5) tiempos[cambioLuz.sentido] = reloj - cambioLuz.t;
      if (e.autoEnfoque) acomodo.push([e.distancia, e.acomodacion]);
    },
    avanzar(dt) { reloj += dt },
    interaccion: () => interaccion, distancias: () => distancias, luz: () => [luzMin, luzMax], tiempos: () => ({ ...tiempos }), acomodo: () => acomodo.slice(),
  };
}
export function evaluar(id, estado, fisica, seg, respuesta = null) {
  const r = RETOS.find(x => x.id === id); if (!r) return no('Reto desconocido.');
  
  switch (id) {
    case 'cerca':
      if (!seg.interaccion()) return no('Mueve la acomodación.');
      return fisica.enfoque.posicion === 'sobre' ? { ok: true } : no(fisica.enfoque.posicion === 'detras' ? 'La luz aún se juntaría detrás de la retina.' : 'Te has pasado: la luz se junta antes de la retina.');
    case 'limite':
      if (estado.distancia > F.PUNTO_PROXIMO) return no('Acerca más el objeto.');
      if (estado.acomodacion < 0.99) return no('Prueba con toda la acomodación.');
      return fisica.enfoque.posicion === 'detras' ? { ok: true } : no('Acerca más el objeto.');
    case 'ciliar': {
      const lejos = [...seg.distancias()].some(d => d >= 1000 || d === Infinity); if (!lejos) return no('Aleja el objeto y observa el músculo ciliar.');
      return respuesta === null ? no('Elige una respuesta.') : respuesta === r.correcta ? { ok: true } : no('Fíjate en el músculo ciliar y en las fibras al alejar el objeto.');
    }
    case 'pupila': {
      const t = seg.tiempos(); if (t.cerrarse === null || t.abrirse === null) return no('Cambia la luz en los dos sentidos y espera a que la pupila se detenga.');
      return respuesta === null ? no('Elige una respuesta.') : respuesta === r.correcta ? { ok: true } : no('Compara cuánto tarda la pupila en cada caso.');
    }
    case 'noche': {
      const [min] = seg.luz(); if (min > F.LIMITES_VISION.escotopica) return no('Baja la luz hasta una noche estrellada.');
      return respuesta === null ? no('Elige una respuesta.') : respuesta === r.correcta ? { ok: true } : no('Fíjate en qué receptores siguen respondiendo con tan poca luz.');
    }
    case 'centro': return fisica.retina.sinBastones ? { ok: true } : no(fisica.retina.enFovea ? 'Estás en la fóvea, pero aún hay algún bastón. Ve más al centro.' : 'Busca en el centro de la fóvea.');
  }
}
