// MTA LAB · 1.1 · Difracción · validación de los retos (sin DOM). La interfaz de los retos es de GPT.
// Retos de observación, sin cálculos. Uso: seg = crearSeguimiento(); seg.registrar(evento change);
// evaluar(id, estado, fisica, seg) → { ok, motivo }.
export const UMBRAL = Object.freeze({ dobleMancha: 2, cambioLambda: 150, cambioFranjas: 1.5, fotones: 2000 });
export const RETOS = Object.freeze([
  { id: 'estrechar', montaje: 'ondas', titulo: 'Estrechar la rendija', inicio: { montaje: 'ondas', rendija: { numero: 1, a: 120, lambda: 550 } }, bloquear: ['montaje', 'rendija.numero', 'rendija.lambda'] },
  { id: 'color', montaje: 'ondas', titulo: 'Cambiar el color de la luz', inicio: { montaje: 'ondas', rendija: { numero: 1, a: 40, lambda: 450 } }, bloquear: ['montaje', 'rendija.numero', 'rendija.a'] },
  { id: 'dos', montaje: 'ondas', titulo: 'Abrir una segunda rendija', inicio: { montaje: 'ondas', rendija: { numero: 1, a: 30, d: 150, lambda: 600 } }, bloquear: ['montaje', 'rendija.a', 'rendija.lambda'] },
  { id: 'separar', montaje: 'ondas', titulo: 'Acercar las rendijas', inicio: { montaje: 'ondas', rendija: { numero: 2, a: 30, d: 300, lambda: 600 } }, bloquear: ['montaje', 'rendija.numero', 'rendija.a', 'rendija.lambda'] },
  { id: 'fotones', montaje: 'fotones', titulo: 'Luz que llega poco a poco', inicio: { montaje: 'fotones', rendija: { numero: 2, a: 30, d: 150, lambda: 550 } }, bloquear: ['montaje', 'rendija.numero', 'rendija.a', 'rendija.d', 'rendija.lambda'] },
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
  if (id !== 'fotones' && !seg.interaccion()) return no('Primero cambia la rendija.');
  const r = estado.rendija;
  if (id === 'estrechar') return f0 && fisica.unaRendija.anchoCentral >= UMBRAL.dobleMancha * f0.unaRendija.anchoCentral ? { ok: true } : no('La mancha central todavía no es el doble de ancha.');
  if (id === 'color') return r0 && Math.abs(r.lambda - r0.lambda) >= UMBRAL.cambioLambda ? { ok: true } : no('Cambia más la longitud de onda y compara la mancha.');
  if (id === 'dos') return r.numero === 2 ? { ok: true } : no('Abre la segunda rendija.');
  if (id === 'separar') return f0?.patron.interfranja && fisica.patron.interfranja >= UMBRAL.cambioFranjas * f0.patron.interfranja ? { ok: true } : no('Las franjas todavía no se han separado lo suficiente.');
  if (id === 'fotones') return fotonesVistos >= UMBRAL.fotones ? { ok: true } : no('Espera a que lleguen más fotones.');
  return no('Reto desconocido.');
}
