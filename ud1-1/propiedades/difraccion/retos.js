// MTA LAB · 1.1 · Difracción · validación de los retos (sin DOM). La interfaz de los retos es de GPT.
import { circular } from '../difraccion.js';
// Retos de observación, sin cálculos. Uso: seg = crearSeguimiento(); seg.registrar(evento change);
// evaluar(id, estado, fisica, seg) → { ok, motivo }.
export const UMBRAL = Object.freeze({ dobleMancha: 2, cambioLambda: 150, cambioFranjas: 1.5, fotones: 2000, discoAgujero: 1.5 });
export const RETOS = Object.freeze([
  { id: 'estrechar', montaje: 'ondas', titulo: 'Estrechar la rendija', inicio: { montaje: 'ondas', rendija: { abertura: 'una', a: 120, lambda: 550 } }, bloquear: ['montaje', 'rendija.abertura', 'rendija.lambda'] },
  { id: 'color', montaje: 'ondas', titulo: 'Cambiar el color de la luz', inicio: { montaje: 'ondas', rendija: { abertura: 'una', a: 40, lambda: 450 } }, bloquear: ['montaje', 'rendija.abertura', 'rendija.a'] },
  { id: 'dos', montaje: 'ondas', titulo: 'Abrir una segunda rendija', inicio: { montaje: 'ondas', rendija: { abertura: 'una', a: 30, d: 150, lambda: 600 } }, bloquear: ['montaje', 'rendija.a', 'rendija.lambda'] },
  { id: 'separar', montaje: 'ondas', titulo: 'Acercar las rendijas', inicio: { montaje: 'ondas', rendija: { abertura: 'dos', a: 30, d: 300, lambda: 600 } }, bloquear: ['montaje', 'rendija.abertura', 'rendija.a', 'rendija.lambda'] },
  { id: 'agujero', montaje: 'ondas', titulo: 'Un agujero redondo', inicio: { montaje: 'ondas', rendija: { abertura: 'una', a: 60, D: 120, lambda: 550 } }, bloquear: ['montaje', 'rendija.lambda'] },
  // Interferencia: llevar el punto de prueba a una franja oscura donde las dos ondas se anulan, no a un mínimo de difracción.
  { id: 'oscuro', montaje: 'ondas', titulo: 'Donde las ondas se anulan', inicio: { montaje: 'ondas', rendija: { abertura: 'dos', a: 40, d: 110, lambda: 650 }, sonda: { x: 0 } }, bloquear: ['montaje', 'rendija.abertura', 'rendija.a', 'rendija.d', 'rendija.lambda'] },
  { id: 'fotones', montaje: 'fotones', titulo: 'Luz que llega poco a poco', inicio: { montaje: 'fotones', rendija: { abertura: 'dos', a: 30, d: 150, lambda: 550 } }, bloquear: ['montaje', 'rendija.abertura', 'rendija.a', 'rendija.d', 'rendija.lambda'] },
]);
export const reto = id => RETOS.find(r => r.id === id);
export function crearSeguimiento() {
  const s = { inicial: null, interaccion: false };
  return {
    registrar(e) { if (!e) return; if (!s.inicial) s.inicial = e.anterior || e.estado; if (e.origen === 'usuario') s.interaccion = true },
    fijarInicio(estado, fisica) { s.inicial = estado; s.fisica0 = fisica },
    inicial: () => s.inicial, fisica0: () => s.fisica0, interaccion: () => s.interaccion,
  };
}
// fotonesVistos: cuántos fotones ha mostrado la vista (la vista de fotones lo da con contar()).
export function evaluar(id, estado, fisica, seg, { fotonesVistos = 0 } = {}) {
  const no = motivo => ({ ok: false, motivo }), r0 = seg.inicial()?.rendija, f0 = seg.fisica0();
  if (estado.montaje !== reto(id)?.montaje) return no('Vuelve al montaje del reto.');
  if (id !== 'fotones' && !seg.interaccion()) return no(id === 'oscuro' ? 'Primero mueve el punto de prueba.' : 'Primero cambia la rendija.');
  const r = estado.rendija;
  if (id === 'estrechar') return f0 && fisica.unaRendija.anchoCentral >= UMBRAL.dobleMancha * f0.unaRendija.anchoCentral ? { ok: true } : no('La mancha central todavía no es el doble de ancha.');
  if (id === 'color') return r0 && Math.abs(r.lambda - r0.lambda) >= UMBRAL.cambioLambda ? { ok: true } : no('Cambia más la longitud de onda y compara la mancha.');
  if (id === 'dos') return r.abertura === 'dos' ? { ok: true } : no('Abre la segunda rendija.');
  // Agujero: pasar a agujero circular y hacerlo más pequeño hasta que el disco central crezca 1,5 veces.
  if (id === 'agujero') { if (r.abertura !== 'circular') return no('Cambia la rendija por un agujero circular.'); const ref = circular({ D: r0.D, lambda: r0.lambda }).diametroCentral; return fisica.patron.diametroCentral >= UMBRAL.discoAgujero * ref ? { ok: true } : no('Haz el agujero más pequeño y fíjate en el disco central.') }
  if (id === 'separar') return f0?.patron.interfranja && fisica.patron.interfranja >= UMBRAL.cambioFranjas * f0.patron.interfranja ? { ok: true } : no('Las franjas todavía no se han separado lo suficiente.');
  if (id === 'oscuro') { const p = fisica.sonda; if (!p) return no('Hacen falta las dos rendijas.');
    if (p.minimoDifraccion) return no('Ahí no llega luz de ninguna de las dos rendijas por separado: es un mínimo de difracción. Busca una franja oscura donde las dos ondas se anulen.');
    if (p.minimoInterferencia) return { ok: true };
    return no(p.tipo === 'constructiva' ? 'Ahí las dos ondas se suman. Busca una franja oscura.' : 'Acércate más al centro de una franja oscura.') }
  if (id === 'fotones') return fotonesVistos >= UMBRAL.fotones ? { ok: true } : no('Espera a que lleguen más fotones.');
  return no('Reto desconocido.');
}
