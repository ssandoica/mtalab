// MTA LAB · 1.1 · Propiedades de la luz · pestaña Difracción: estructura, estado y conexión con la física.
// Contrato de integración: docs/api-propiedades-difraccion-integracion.md. Las vistas se pueden sustituir.
import * as D from '../difraccion.js';
import { crearVista as crearVistaOndas } from './vista-ondas.js';
import { crearVista as crearVistaFotones } from './vista-fotones.js';

export const MONTAJES = Object.freeze(['ondas', 'fotones']);
export const ESTADO_INICIAL = Object.freeze({
  montaje: 'ondas', pausa: false,
  rendija: Object.freeze({ numero: 1, a: 60, d: 150, lambda: 550, huygens: false }),
});
// a: anchura de cada rendija (µm); d: separación entre centros (µm); lambda (nm).
export const RANGOS = Object.freeze({ 'rendija.a': [10, 150, 1], 'rendija.d': [60, 400, 5], 'rendija.lambda': [400, 700, 5] });
// Pantalla fija para comparar: ±PANTALLA mm a L = 1 m. Con a ≥ 10 µm y λ ≤ 700 nm, el primer mínimo cae a ≤ 70,2 mm,
// así que la mancha central nunca se recorta.
export const L = 1, PANTALLA = 75;
const copia = e => ({ montaje: e.montaje, pausa: e.pausa, rendija: { ...e.rendija } });
const leer = (e, c) => { const [g, k] = c.split('.'); return k ? e[g][k] : e[g] };
const escribir = (e, c, v) => { const [g, k] = c.split('.'); if (k) e[g][k] = v; else e[g] = v };

export function valorValido(control, v) {
  if (control === 'montaje') { if (!MONTAJES.includes(v)) throw new RangeError('montaje: ' + MONTAJES.join(', ')); return v }
  if (control === 'pausa' || control === 'rendija.huygens') return !!v;
  if (control === 'rendija.numero') { const n = Number(v); if (n !== 1 && n !== 2) throw new RangeError('una o dos rendijas'); return n }
  const r = RANGOS[control]; if (!r) throw new RangeError('Control desconocido: ' + control);
  const x = Number(v); if (!Number.isFinite(x)) throw new RangeError(control + ': número');
  return Math.min(r[1], Math.max(r[0], Math.round(x / r[2]) * r[2]));
}
// Corrige la combinación: con dos rendijas, la separación es al menos la anchura más 20 µm.
function coherente(e) { if (e.rendija.d < e.rendija.a + 20) e.rendija.d = Math.min(RANGOS['rendija.d'][1], Math.ceil((e.rendija.a + 20) / 5) * 5); return e }

// Escala de la cubeta de ondas (dibujo, no a escala): λ dibujada entre 10 y 18 px según el color, y las
// rendijas 12 veces más estrechas en relación con λ, para que la apertura se vea en una cubeta pequeña.
export const REDUCCION_CUBETA = 12;
export function cubeta(r) {
  const lambdaPx = 10 + (r.lambda - 400) / 300 * 8, k = lambdaPx / (r.lambda * 1e-3) / REDUCCION_CUBETA;
  const aPx = Math.max(2, r.a * k), dPx = r.d * k;
  return { lambdaPx, aberturas: r.numero === 1 ? [{ centro: 0, ancho: aPx }] : [{ centro: -dPx / 2, ancho: aPx }, { centro: dPx / 2, ancho: aPx }] };
}
export function calcular(e) {
  const r = e.rendija, una = D.rendija({ a: r.a, lambda: r.lambda, L });
  const patron = r.numero === 1 ? { ...una, envolvente: una.intensidad, interfranja: null } : D.dobleRendija({ a: r.a, d: r.d, lambda: r.lambda, L });
  return { patron, unaRendija: una, pantalla: PANTALLA, cubeta: cubeta(r) };
}

const PLANTILLA = `
<nav class="prop-tabs" aria-label="Experimento"><a class="prop-tab" href="#propiedades/reflexion">Reflexión</a><a class="prop-tab" href="#propiedades/refraccion">Refracción</a><a class="prop-tab" href="#propiedades/dispersion">Dispersión</a><a class="prop-tab" href="#propiedades/polarizacion">Polarización</a><button type="button" aria-pressed="true" aria-current="page">Difracción</button></nav>
<div class="pol-montajes" role="group" aria-label="Montaje"><button type="button" data-m="ondas" aria-pressed="true">Ondas y pantalla</button><button type="button" data-m="fotones" aria-pressed="false">Luz que llega poco a poco</button></div>
<div class="layout">
 <section class="panel"><div class="toolbar"><strong data-k="titulo">Difracción · Ondas y pantalla</strong><button type="button" data-k="pausa" aria-pressed="false">Pausar</button></div>
  <div class="view pol-view" data-k="vistaOndas"></div>
  <div class="view pol-view" data-k="vistaFotones" hidden></div>
  <p class="hint" data-k="pista">Cambia la anchura de la rendija y la longitud de onda.</p></section>
 <aside class="panel side"><h2>Rendija</h2>
  <div class="dif-numero" role="group" aria-label="Número de rendijas"><button type="button" data-n="1" aria-pressed="true">Una rendija</button><button type="button" data-n="2" aria-pressed="false">Dos rendijas</button></div>
  <label for="dif-a">Anchura de la rendija <output data-o="rendija.a"></output></label><input id="dif-a" type="range" data-c="rendija.a">
  <div data-k="ctlD" hidden><label for="dif-d">Separación entre rendijas <output data-o="rendija.d"></output></label><input id="dif-d" type="range" data-c="rendija.d"></div>
  <label for="dif-l">Longitud de onda <output data-o="rendija.lambda"></output></label><input id="dif-l" type="range" data-c="rendija.lambda">
  <label><input type="checkbox" data-c="rendija.huygens"> Ver los emisores de Huygens</label>
  <hr><h2>En la pantalla</h2>
  <div class="reading"><div class="pol-ancho">Anchura de la mancha central<b data-r="central">—</b><small>pantalla a 1 m</small></div><div class="pol-ancho" data-k="lecFranjas" hidden>Distancia entre franjas brillantes<b data-r="franjas">—</b><small>cerca del centro</small></div></div>
 </aside>
</div>
<details class="panel onda-modelo pol-hipotesis"><summary>Modelo e hipótesis</summary><ul>
 <li>La luz llega como una onda plana de una sola longitud de onda. Al pasar por la rendija, cada punto de la abertura se comporta como un nuevo emisor (principio de Huygens) y la onda se abre.</li>
 <li>Con dos rendijas, las ondas que salen de cada una se suman donde llegan en fase (franjas claras) y se anulan donde llegan en contrafase (franjas oscuras).</li>
 <li>La pantalla está a 1 m y lejos de la rendija comparada con su anchura. Las medidas de la pantalla salen del cálculo, no de una medida real.</li>
 <li>La cubeta de ondas no está a escala: las rendijas reales miden micras y en el dibujo se ven ${REDUCCION_CUBETA} veces más estrechas respecto a la longitud de onda para que la apertura se vea en poco espacio.</li>
 <li>En «Luz que llega poco a poco», cada punto es la llegada de un fotón. La posición de cada uno es aleatoria, pero muchos juntos dibujan el mismo patrón que la onda.</li></ul></details>`;

const mm = x => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toString().replace('.', ',') + ' mm';
export function montar(host, opciones = {}) {
  host.classList.add('prop-lab', 'pol', 'dif'); host.innerHTML = PLANTILLA;
  const $ = k => host.querySelector(`[data-k="${k}"]`), ctrl = c => host.querySelector(`[data-c="${c}"]`);
  let estado = copia(ESTADO_INICIAL), fisica = calcular(estado), bloqueados = new Set(), mostrado = null; const oyentes = new Set();
  for (const [c, [a, b, s]] of Object.entries(RANGOS)) Object.assign(ctrl(c), { min: a, max: b, step: s });
  const api = { emitir: (c, v) => cambiar(c, v, 'usuario'), getEstado: () => copia(estado), getFisica: () => fisica, bloqueado: c => bloqueados.has(c) };
  const vistas = { ondas: (opciones.vistaOndas || crearVistaOndas)($('vistaOndas'), api), fotones: (opciones.vistaFotones || crearVistaFotones)($('vistaFotones'), api) };
  function pintar() {
    const m = estado.montaje, r = estado.rendija;
    for (const b of host.querySelectorAll('[data-m]')) { b.setAttribute('aria-pressed', String(b.dataset.m === m)); b.disabled = bloqueados.has('montaje') }
    for (const b of host.querySelectorAll('[data-n]')) { b.setAttribute('aria-pressed', String(+b.dataset.n === r.numero)); b.disabled = bloqueados.has('rendija.numero') }
    $('vistaOndas').hidden = m !== 'ondas'; $('vistaFotones').hidden = m !== 'fotones';
    $('titulo').textContent = 'Difracción · ' + (m === 'ondas' ? 'Ondas y pantalla' : 'Luz que llega poco a poco');
    $('pista').textContent = m === 'ondas' ? (r.numero === 1 ? 'Cambia la anchura de la rendija y la longitud de onda.' : 'Cambia la separación entre rendijas y observa las franjas.') : 'Mira dónde caen los puntos de luz. Al principio parecen al azar.';
    $('pausa').setAttribute('aria-pressed', String(estado.pausa)); $('pausa').textContent = estado.pausa ? 'Continuar' : 'Pausar';
    $('ctlD').hidden = r.numero !== 2; $('lecFranjas').hidden = r.numero !== 2;
    for (const el of host.querySelectorAll('[data-c]')) { const v = leer(estado, el.dataset.c); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.disabled = bloqueados.has(el.dataset.c) }
    for (const o of host.querySelectorAll('[data-o]')) { const c = o.dataset.o, v = leer(estado, c); o.textContent = v + (c === 'rendija.lambda' ? ' nm' : ' µm') }
    const p = fisica.patron; host.querySelector('[data-r="central"]').textContent = mm(fisica.unaRendija.anchoCentral);
    host.querySelector('[data-r="franjas"]').textContent = p.interfranja ? mm(p.interfranja) : '—';
    if (m !== mostrado) { mostrado = m; vistas[m].redimensionar() }
    for (const k of MONTAJES) vistas[k].activar(m === k && !estado.pausa);
    vistas[m].actualizar(copia(estado), fisica);
  }
  function emitir(origen, control, anterior) { const e = { origen, control, anterior, estado: copia(estado), fisica }; for (const f of oyentes) f(e) }
  function cambiar(control, valor, origen) {
    if (origen === 'usuario' && bloqueados.has(control)) return false;
    const v = valorValido(control, valor); if (leer(estado, control) === v) return false;
    const anterior = copia(estado); escribir(estado, control, v); coherente(estado); fisica = calcular(estado); pintar(); emitir(origen, control, anterior); return true;
  }
  for (const el of host.querySelectorAll('[data-c]')) el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => cambiar(el.dataset.c, el.type === 'checkbox' ? el.checked : el.value, 'usuario'));
  for (const b of host.querySelectorAll('[data-m]')) b.onclick = () => cambiar('montaje', b.dataset.m, 'usuario');
  for (const b of host.querySelectorAll('[data-n]')) b.onclick = () => cambiar('rendija.numero', b.dataset.n, 'usuario');
  $('pausa').onclick = () => cambiar('pausa', !estado.pausa, 'usuario');
  const ro = new ResizeObserver(() => { for (const k of MONTAJES) vistas[k].redimensionar() }); ro.observe(host);
  pintar();
  return {
    listo: () => Promise.resolve(), getState: () => copia(estado), getFisica: () => fisica,
    setState(parcial = {}) { const anterior = copia(estado), nuevo = copia(estado);
      for (const [g, v] of Object.entries(parcial)) { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) escribir(nuevo, g + '.' + k, valorValido(g + '.' + k, x)); else escribir(nuevo, g, valorValido(g, v)) }
      estado = coherente(nuevo); fisica = calcular(estado); pintar(); emitir('api', 'setState', anterior) },
    configurar({ bloquear = [] } = {}) { bloqueados = new Set(bloquear); pintar() },
    on: (t, f) => { if (t === 'change') oyentes.add(f) }, off: (t, f) => oyentes.delete(f),
    desmontar() { ro.disconnect(); oyentes.clear(); for (const k of MONTAJES) vistas[k].desmontar(); host.replaceChildren(); host.classList.remove('pol', 'dif') },
  };
}
