// MTA LAB · 1.1 · Polarización · validación de los retos (sin DOM). Pruebas: ../pruebas/polarizacion-retos.test.mjs.
// La interfaz de los retos la diseña GPT; aquí solo se decide si un reto está conseguido.
// Ningún reto pide calcular el ángulo de Brewster ni lo enseña.
//
// Uso:
//   const seg = crearSeguimiento();            // uno por reto activo, se reinicia al empezar el reto
//   seg.registrar(evento)                      // con cada evento 'change' del laboratorio
//   evaluar(id, estado, fisica, seg)           // → { ok, motivo }
// «motivo» es una frase corta para el alumno cuando aún no está conseguido.

// Umbrales (comprobados en las pruebas):
// - Extinción: el analizador deja pasar el 0 % (redondeado).
// - Mitad: entre el 48 % y el 52 % de la luz que llega al analizador.
// - Reflejo: el filtro deja pasar como mucho el 2 % del reflejo. Solo se consigue a unos ±5° de Brewster
//   y con el filtro a unos ±8° del mejor giro.
// - Incidencia normal: mirada a 2° o menos de la normal y filtro girado al menos 60° sin salir de ahí.
export const UMBRAL = Object.freeze({ mitadMin: 48, mitadMax: 52, reflejo: 0.02, normal: 2, giroNormal: 60, cambioMin: 5 });

export const RETOS = Object.freeze([
  { id: 'extincion', montaje: 'banco', titulo: 'Apagar la luz',
    inicio: { banco: { polarizador: 0, analizador: 20, conPolarizador: true, conAnalizador: true } },
    bloquear: ['montaje', 'banco.conPolarizador', 'banco.conAnalizador'] },
  { id: 'mitad', montaje: 'banco', titulo: 'Dejar pasar la mitad',
    inicio: { banco: { polarizador: 0, analizador: 0, conPolarizador: true, conAnalizador: true } },
    bloquear: ['montaje', 'banco.conPolarizador', 'banco.conAnalizador'] },
  { id: 'reflejo', montaje: 'camara', titulo: 'Quitar el reflejo',
    inicio: { camara: { medio: 'agua', theta: 20, conFiltro: true, filtro: 0 } },
    bloquear: ['montaje', 'camara.conFiltro'] },
  { id: 'normal', montaje: 'camara', titulo: 'Mirar de frente',
    inicio: { camara: { medio: 'agua', theta: 40, conFiltro: true, filtro: 0 } },
    bloquear: ['montaje', 'camara.conFiltro'] },
]);
export const reto = id => RETOS.find(r => r.id === id);

// Lleva la cuenta de lo que ha hecho el alumno desde que empezó el reto. Solo cuentan los eventos con
// origen 'usuario'.
export function crearSeguimiento() {
  const s = { cambios: {}, inicial: null, normalMin: null, normalMax: null };
  return {
    registrar(e) {
      if (!e || e.origen !== 'usuario') return;
      if (!s.inicial) s.inicial = e.anterior || e.estado;
      const [grupo, campo] = String(e.control).split('.');
      const ini = s.inicial?.[grupo]?.[campo], ahora = e.estado?.[grupo]?.[campo];
      if (typeof ini === 'number' && typeof ahora === 'number') s.cambios[e.control] = Math.max(s.cambios[e.control] || 0, Math.abs(ahora - ini));
      else if (ini !== ahora) s.cambios[e.control] = Infinity;
      const c = e.estado?.camara;
      if (c && c.conFiltro && c.theta <= UMBRAL.normal) {
        s.normalMin = s.normalMin === null ? c.filtro : Math.min(s.normalMin, c.filtro);
        s.normalMax = s.normalMax === null ? c.filtro : Math.max(s.normalMax, c.filtro);
      } else if (c) { s.normalMin = s.normalMax = null }
    },
    cambio: control => s.cambios[control] || 0,
    giroEnNormal: () => s.normalMin === null ? 0 : s.normalMax - s.normalMin,
    reiniciar() { s.cambios = {}; s.inicial = null; s.normalMin = s.normalMax = null },
  };
}

export function evaluar(id, estado, fisica, seg) {
  const no = motivo => ({ ok: false, motivo });
  if (estado?.montaje !== reto(id)?.montaje) return no('Vuelve al montaje del reto.');
  const giroFiltros = Math.max(seg.cambio('banco.polarizador'), seg.cambio('banco.analizador'));
  if (id === 'extincion') {
    if (giroFiltros < UMBRAL.cambioMin) return no('Gira uno de los filtros.');
    return fisica.banco.porcentajeAnalizador === 0 ? { ok: true } : no('Todavía pasa luz por el analizador.');
  }
  if (id === 'mitad') {
    if (giroFiltros < UMBRAL.cambioMin) return no('Gira uno de los filtros.');
    const p = fisica.banco.porcentajeAnalizador;
    return p >= UMBRAL.mitadMin && p <= UMBRAL.mitadMax ? { ok: true } : no(p > UMBRAL.mitadMax ? 'Pasa más de la mitad.' : 'Pasa menos de la mitad.');
  }
  if (id === 'reflejo') {
    if (seg.cambio('camara.theta') < UMBRAL.cambioMin || seg.cambio('camara.filtro') < UMBRAL.cambioMin) return no('Cambia el ángulo de la cámara y gira el filtro.');
    if (!estado.camara.conFiltro) return no('Pon el filtro.');
    return fisica.camara.reflejoRestante <= UMBRAL.reflejo ? { ok: true } : no('El reflejo sigue viéndose.');
  }
  if (id === 'normal') {
    if (estado.camara.theta > UMBRAL.normal) return no('Coloca la cámara mirando de frente a la superficie.');
    return seg.giroEnNormal() >= UMBRAL.giroNormal ? { ok: true } : no('Gira el filtro mirando de frente y fíjate en el reflejo.');
  }
  return no('Reto desconocido.');
}
