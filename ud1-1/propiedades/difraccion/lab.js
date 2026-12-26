// MTA LAB · 1.1 · Propiedades de la luz · pestaña Difracción: estructura, estado y conexión con la física.
// Contrato de integración: docs/api-propiedades-difraccion-integracion.md. Las vistas se pueden sustituir.
import * as D from '../difraccion.js';
import { crearVista as crearVistaOndas } from './vista-ondas.js';
import { crearVista as crearVistaFotones } from './vista-fotones.js';

export const MONTAJES = Object.freeze(['ondas', 'fotones']);
export const ESTADO_INICIAL = Object.freeze({
  montaje: 'ondas', pausa: false,
  rendija: Object.freeze({ abertura: 'una', a: 60, d: 150, D: 60, lambda: 550, huygens: false, color: false }),
  sonda: Object.freeze({ x: 0 }),
});
// sonda.x: posición del punto de prueba en la pared (mm, de −PANTALLA a +PANTALLA). Solo se usa con dos rendijas.
// abertura: 'una' | 'dos' (rendijas verticales → franjas verticales) | 'circular' (agujero → anillos de Airy).
// a: anchura de cada rendija (µm); d: separación entre centros (µm); D: diámetro del agujero (µm); lambda (nm).
export const ABERTURAS = Object.freeze(['una', 'dos', 'circular']);
export const RANGOS = Object.freeze({ 'rendija.a': [10, 150, 1], 'rendija.d': [60, 400, 5], 'rendija.D': [20, 200, 1], 'rendija.lambda': [400, 700, 5], 'sonda.x': [-75, 75, 0.05] });
// Pantalla fija para comparar: ±PANTALLA mm a L = 1 m. Con a ≥ 10 µm y λ ≤ 700 nm, el primer mínimo cae a ≤ 70,2 mm,
// y con un agujero de D ≥ 20 µm el primer anillo oscuro cae a ≤ 42,8 mm: la mancha central nunca se recorta.
export const L = 1, PANTALLA = 75;
const copia = e => ({ montaje: e.montaje, pausa: e.pausa, rendija: { ...e.rendija }, sonda: { ...(e.sonda || ESTADO_INICIAL.sonda) } });
const leer = (e, c) => { const [g, k] = c.split('.'); return k ? e[g][k] : e[g] };
const escribir = (e, c, v) => { const [g, k] = c.split('.'); if (k) e[g][k] = v; else e[g] = v };

export function valorValido(control, v) {
  if (control === 'montaje') { if (!MONTAJES.includes(v)) throw new RangeError('montaje: ' + MONTAJES.join(', ')); return v }
  if (control === 'pausa' || control === 'rendija.huygens' || control === 'rendija.color') return !!v;
  if (control === 'rendija.abertura') { if (!ABERTURAS.includes(v)) throw new RangeError('abertura: ' + ABERTURAS.join(', ')); return v }
  const r = RANGOS[control]; if (!r) throw new RangeError('Control desconocido: ' + control);
  const x = Number(v); if (!Number.isFinite(x)) throw new RangeError(control + ': número');
  return Math.min(r[1], Math.max(r[0], +(Math.round(x / r[2]) * r[2]).toFixed(6)));
}
// Corrige la combinación: con dos rendijas, la separación es al menos la anchura más 20 µm.
function coherente(e) { if (e.rendija.abertura === 'dos' && e.rendija.d < e.rendija.a + 20) e.rendija.d = Math.min(RANGOS['rendija.d'][1], Math.ceil((e.rendija.a + 20) / 5) * 5); return e }

// Escala de la cubeta de ondas (dibujo, no a escala): λ dibujada entre 10 y 18 px según el color, y las
// rendijas 40 veces más estrechas en relación con λ, para que la apertura se vea en una cubeta pequeña.
export const REDUCCION_CUBETA = 40;
export function cubeta(r) {
  const lambdaPx = 10 + (r.lambda - 400) / 300 * 8, k = lambdaPx / (r.lambda * 1e-3) / REDUCCION_CUBETA;
  // El agujero circular se dibuja en la cubeta por su corte central (una abertura de anchura D).
  const aPx = Math.max(2, (r.abertura === 'circular' ? r.D : r.a) * k), dPx = r.d * k;
  return { lambdaPx, aberturas: r.abertura === 'dos' ? [{ centro: -dPx / 2, ancho: aPx }, { centro: dPx / 2, ancho: aPx }] : [{ centro: 0, ancho: aPx }] };
}
export function calcular(e) {
  const r = e.rendija, una = D.rendija({ a: r.a, lambda: r.lambda, L });
  let patron;
  if (r.abertura === 'circular') { const c = D.circular({ D: r.D, lambda: r.lambda, L }); patron = { ...c, envolvente: c.intensidad, interfranja: null, anchoCentral: c.diametroCentral } }
  else if (r.abertura === 'dos') patron = D.dobleRendija({ a: r.a, d: r.d, lambda: r.lambda, L });
  else patron = { ...una, envolvente: una.intensidad, interfranja: null };
  // Para la pared en 3D: D.imagenPared(fisica.abertura, ancho, alto, fisica.pantalla) → intensidades 0–1 en luz lineal.
  const abertura = { tipo: r.abertura, a: r.a, d: r.d, D: r.D, lambda: r.lambda, L };
  // Punto de prueba (interferencia): solo con dos rendijas. minimos: posiciones (mm, x ≥ 0) de cada tipo de mínimo.
  const xs = e.sonda?.x ?? 0, sonda = r.abertura === 'dos' ? D.puntoPrueba({ a: r.a, d: r.d, lambda: r.lambda, L }, xs) : null;
  const minimos = r.abertura === 'dos' ? D.minimosPared({ a: r.a, d: r.d, lambda: r.lambda, L }, PANTALLA) : null;
  return { patron, unaRendija: una, abertura, pantalla: PANTALLA, cubeta: cubeta(r), sonda, minimos };
}

const PLANTILLA = `
<nav class="prop-tabs" aria-label="Experimento"><a class="prop-tab" href="#propiedades/reflexion">Reflexión</a><a class="prop-tab" href="#propiedades/refraccion">Refracción</a><a class="prop-tab" href="#propiedades/dispersion">Dispersión</a><a class="prop-tab" href="#propiedades/polarizacion">Polarización</a><button type="button" aria-pressed="true" aria-current="page">Difracción e interferencia</button></nav>
<div class="layout">
 <section class="panel"><div class="toolbar"><strong data-k="titulo">Difracción e interferencia</strong><button type="button" data-k="pausa" aria-pressed="false">Pausar</button></div>
  <div class="dif-vbar dif-view-tabs" role="group" aria-label="Vista de difracción"><button type="button" data-v="3d" data-m="ondas" aria-pressed="true">Banco 3D</button><button type="button" data-v="pared" aria-pressed="false">Pared</button><button type="button" data-v="ondas" aria-pressed="false">Ondas</button><button type="button" data-v="fotones" data-m="fotones" aria-pressed="false" title="Luz que llega poco a poco">Fotones</button></div>
  <div class="view pol-view" data-k="vistaOndas"></div>
  <div class="view pol-view" data-k="vistaFotones" hidden></div>
  <p class="hint" data-k="pista">Cambia la anchura de la rendija y la longitud de onda.</p></section>
 <aside class="panel side"><h2>Abertura</h2>
  <div class="dif-numero" role="group" aria-label="Abertura"><button type="button" data-ab="una" aria-pressed="true">Una rendija</button><button type="button" data-ab="dos" aria-pressed="false">Dos rendijas</button><button type="button" data-ab="circular" aria-pressed="false">Agujero circular</button></div>
  <div data-k="ctlA"><label for="dif-a">Anchura de la rendija <output data-o="rendija.a"></output></label><input id="dif-a" type="range" data-c="rendija.a"></div>
  <div data-k="ctlDiam" hidden><label for="dif-D">Diámetro del agujero <output data-o="rendija.D"></output></label><input id="dif-D" type="range" data-c="rendija.D"></div>
  <div data-k="ctlD" hidden><label for="dif-d">Separación entre rendijas <output data-o="rendija.d"></output></label><input id="dif-d" type="range" data-c="rendija.d"></div>
  <label for="dif-l">Longitud de onda <output data-o="rendija.lambda"></output></label><input id="dif-l" type="range" data-c="rendija.lambda">
  <label><input type="checkbox" data-c="rendija.color"> Ver el color de la longitud de onda</label>
  <label data-k="ctlHuygens"><input type="checkbox" data-c="rendija.huygens"> Ver los emisores de Huygens</label>
  <hr><h2>En la pantalla</h2>
  <div class="reading"><div class="pol-ancho"><span data-k="lecCentral">Anchura de la mancha central</span><b data-r="central">—</b><small>pantalla a 1 m</small></div><div class="pol-ancho" data-k="lecFranjas" hidden>Distancia entre franjas brillantes<b data-r="franjas">—</b><small>cerca del centro</small></div></div>
 </aside>
</div>
<details class="panel onda-modelo pol-hipotesis"><summary>Modelo e hipótesis</summary><ul>
 <li>La luz llega como una onda plana de una sola longitud de onda. Al pasar por la rendija, cada punto de la abertura se comporta como un nuevo emisor (principio de Huygens) y la onda se abre.</li>
 <li>Con rendijas verticales, en la pared aparecen franjas verticales; con un agujero circular, un disco brillante rodeado de anillos (disco de Airy).</li>
 <li>Con dos rendijas, las ondas que salen de cada una se suman donde llegan en fase (franjas claras) y se anulan donde llegan en contrafase (franjas oscuras). El punto de prueba permite comparar las dos ondas y su suma. La envolvente del perfil muestra el efecto de una sola rendija; las franjas finas se deben a la interferencia.</li>
 <li>La pantalla está a 1 m y lejos de la rendija comparada con su anchura. Las medidas de la pantalla salen del cálculo, no de una medida real.</li>
 <li>Con el agujero circular, la cubeta de ondas muestra un corte por su centro.</li>
 <li>En la pared, la exposición visual puede aumentarse para distinguir las franjas y anillos débiles; no cambia el patrón calculado.</li><li>Las líneas de anulación de la cubeta son guías aproximadas obtenidas desde los centros de las aberturas. La cubeta de ondas no está a escala: las rendijas reales miden micras y en el dibujo se ven ${REDUCCION_CUBETA} veces más estrechas respecto a la longitud de onda para que la apertura se vea en poco espacio.</li>
 <li>En la vista «Fotones», cada punto es la llegada de un fotón. La posición de cada uno es aleatoria, pero muchos juntos dibujan el mismo patrón que la onda.</li></ul></details>`;

const mm = x => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toString().replace('.', ',') + ' mm';
// La navegación visual es independiente de la configuración física del experimento.
export function estadoVista(v,montaje,vistaOndas,bloqueado,bancoDisponible=true){
  const m=v==='fotones'?'fotones':'ondas';
  return { pulsado:montaje===m&&(m==='fotones'||v===vistaOndas), desactivado:(v==='3d'&&!bancoDisponible)||(bloqueado&&montaje!==m) };
}
export function montar(host, opciones = {}) {
  host.classList.add('prop-lab', 'pol', 'dif'); host.innerHTML = PLANTILLA;
  const $ = k => host.querySelector(`[data-k="${k}"]`), ctrl = c => host.querySelector(`[data-c="${c}"]`);
  let estado = copia(ESTADO_INICIAL), fisica = calcular(estado), bloqueados = new Set(), mostrado = null, vistaOndas = '3d', bancoDisponible = true; const oyentes = new Set();
  for (const [c, [a, b, s]] of Object.entries(RANGOS)) { const el=ctrl(c); if(el)Object.assign(el, { min: a, max: b, step: s }); } // La sonda se controla en la pared.
  const api = { emitir: (c, v) => cambiar(c, v, 'usuario'), getEstado: () => copia(estado), getFisica: () => fisica, bloqueado: c => bloqueados.has(c), vistaCambiada(v,webgl=true){vistaOndas=v;bancoDisponible=webgl;pintarVistas()} };
  const vistas = { ondas: (opciones.vistaOndas || crearVistaOndas)($('vistaOndas'), api), fotones: (opciones.vistaFotones || crearVistaFotones)($('vistaFotones'), api) };
  function pintarVistas() {
    for(const b of host.querySelectorAll('[data-v]')){
      const {pulsado,desactivado}=estadoVista(b.dataset.v,estado.montaje,vistaOndas,bloqueados.has('montaje'),bancoDisponible);
      b.setAttribute('aria-pressed',String(pulsado));b.disabled=desactivado;
    }
  }
  function pintar() {
    const m = estado.montaje, r = estado.rendija;
    pintarVistas();
    for (const b of host.querySelectorAll('[data-ab]')) { b.setAttribute('aria-pressed', String(b.dataset.ab === r.abertura)); b.disabled = bloqueados.has('rendija.abertura') }
    $('vistaOndas').hidden = m !== 'ondas'; $('vistaFotones').hidden = m !== 'fotones';
    $('titulo').textContent = 'Difracción e interferencia';
    $('pista').textContent = m === 'ondas' ? ({ una: 'Cambia la anchura de la rendija y la longitud de onda.', dos: 'Cambia la separación entre rendijas y observa las franjas.', circular: 'Cambia el tamaño del agujero y mira los anillos.' })[r.abertura] : 'Mira dónde caen los puntos de luz. Al principio parecen al azar.';
    $('pausa').setAttribute('aria-pressed', String(estado.pausa)); $('pausa').textContent = estado.pausa ? 'Continuar' : 'Pausar';
    $('ctlHuygens').hidden = m !== 'ondas'; $('ctlD').hidden = r.abertura !== 'dos'; $('lecFranjas').hidden = r.abertura !== 'dos'; $('ctlA').hidden = r.abertura === 'circular'; $('ctlDiam').hidden = r.abertura !== 'circular';
    $('lecCentral').textContent = r.abertura === 'circular' ? 'Diámetro del disco central' : 'Anchura de la mancha central';
    for (const el of host.querySelectorAll('[data-c]')) { const v = leer(estado, el.dataset.c); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.disabled = bloqueados.has(el.dataset.c) }
    for (const o of host.querySelectorAll('[data-o]')) { const c = o.dataset.o, v = leer(estado, c); o.textContent = v + (c === 'rendija.lambda' ? ' nm' : ' µm') }
    const p = fisica.patron; host.querySelector('[data-r="central"]').textContent = mm(r.abertura === 'circular' ? p.diametroCentral : fisica.unaRendija.anchoCentral);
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
  for (const b of host.querySelectorAll('[data-v]')) b.onclick = () => {
    const v=b.dataset.v,m=v==='fotones'?'fotones':'ondas';
    if(bloqueados.has('montaje')&&estado.montaje!==m)return;
    if(estado.montaje!==m)cambiar('montaje',m,'usuario');
    if(m==='ondas'){vistas.ondas.seleccionar?.(v);pintarVistas()}
  };
  for (const b of host.querySelectorAll('[data-ab]')) b.onclick = () => cambiar('rendija.abertura', b.dataset.ab, 'usuario');
  $('pausa').onclick = () => cambiar('pausa', !estado.pausa, 'usuario');
  const ro = new ResizeObserver(() => { for (const k of MONTAJES) vistas[k].redimensionar() }); ro.observe(host);
  pintar();
  return {
    listo: () => Promise.resolve(), seleccionarVista(v,opciones){if(estado.montaje==='ondas'&&['3d','pared','ondas'].includes(v))vistas.ondas.seleccionar?.(v,opciones)}, contarFotones: () => vistas.fotones.contar?.() ?? 0, reiniciarFotones: () => vistas.fotones.reiniciar?.(), getState: () => copia(estado), getFisica: () => fisica,
    setState(parcial = {}) { const anterior = copia(estado), nuevo = copia(estado);
      for (const [g, v] of Object.entries(parcial)) { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) escribir(nuevo, g + '.' + k, valorValido(g + '.' + k, x)); else escribir(nuevo, g, valorValido(g, v)) }
      estado = coherente(nuevo); fisica = calcular(estado); pintar(); emitir('api', 'setState', anterior) },
    configurar({ bloquear = [] } = {}) { bloqueados = new Set(bloquear); pintar() },
    on: (t, f) => { if (t === 'change') oyentes.add(f) }, off: (t, f) => oyentes.delete(f),
    desmontar() { ro.disconnect(); oyentes.clear(); for (const k of MONTAJES) vistas[k].desmontar(); host.replaceChildren(); host.classList.remove('pol', 'dif') },
  };
}


