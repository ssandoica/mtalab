// Iluminación de grupos: lectura del fotómetro en la cara de cada persona y uniformidad entre ellas.
// Sin DOM ni three.js: se prueba con node (pruebas/grupo.test.mjs).
//
// Hipótesis del modelo (las mismas que el fotómetro del busto):
// - Fotómetro incidente con receptor plano, puesto delante de la cara y mirando hacia donde mira la persona.
// - La física no calcula sombras entre personas: si una tapa a otra, la imagen lo muestra, pero la lectura no.
// - Los criterios de «uniforme / aceptable / desigual» son didácticos, no una norma.
import * as F from './fisica.js';

// Misma calibración que el fotómetro del plató (escena.js, CAMARA): f/4 → 2000 lx con ISO 100 y 1/50 s.
export const CALIBRACION = { iso: 100, t: 1 / 50, C: 250 };
export function numeroF(E, cam = {}) {
  const c = { ...CALIBRACION, ...cam };
  return E > 0 ? Math.sqrt(E * c.t * c.iso / c.C) : null;
}
const log2 = x => Math.log(x) / Math.LN2;

// Umbrales didácticos para la diferencia entre la persona más iluminada y la menos iluminada.
export const UMBRALES = { uniforme: 1 / 3, aceptable: 1 }; // en pasos de diafragma

// personas: [{ id, nombre, punto: { pos: [x, y, z], normal: [x, y, z] } }]
// Devuelve una lectura por persona y el resumen de uniformidad.
export function medirPersonas(estado, personas, fuente = 'todas') {
  const cam = estado.camara || {};
  const lecturas = personas.map(p => {
    if (!p.punto) throw new RangeError('Falta el punto de medida de ' + (p.nombre || p.id));
    const lux = F.medir(estado, p.punto, fuente);
    return { id: p.id, nombre: p.nombre || p.id, lux, N: numeroF(lux, cam) };
  });
  const resumen = uniformidad(lecturas);
  for (const l of lecturas) {
    l.pasosBajoMax = l.lux > 0 && resumen.max > 0 ? log2(resumen.max / l.lux) : null;
    l.pasosRespectoMedia = l.lux > 0 && resumen.media > 0 ? log2(l.lux / resumen.media) : null;
  }
  return { lecturas, resumen };
}

export function uniformidad(lecturas) {
  const v = lecturas.map(l => l.lux);
  if (!v.length) return { estado: 'sin personas', min: null, max: null, media: null, relacion: null, pasos: null, minSobreMedia: null };
  const min = Math.min(...v), max = Math.max(...v), media = v.reduce((a, b) => a + b, 0) / v.length;
  if (max <= 0) return { estado: 'sin luz', min, max, media, relacion: null, pasos: null, minSobreMedia: null };
  if (min <= 0) return { estado: 'alguien sin luz', min, max, media, relacion: null, pasos: null, minSobreMedia: 0 };
  const pasos = log2(max / min);
  const estado = pasos <= UMBRALES.uniforme + 1e-9 ? 'uniforme' : pasos <= UMBRALES.aceptable + 1e-9 ? 'aceptable' : 'desigual';
  return { estado, min, max, media, relacion: max / min, pasos, minSobreMedia: min / media };
}
