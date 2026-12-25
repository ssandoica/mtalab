// MTA LAB · 1.1 · Propiedades de la luz · pestaña Polarización: estructura, estado y conexión con la física.
// Contrato de integración: docs/api-propiedades-polarizacion-integracion.md.
// Las dos vistas gráficas (vista-banco.js y vista-camara.js) se cargan aquí y se pueden sustituir sin tocar
// este archivo mientras respeten su API.
import * as P from '../polarizacion.js';
import { crearVista as crearVistaBanco } from './vista-banco.js';
import { crearVista as crearVistaCamara } from './vista-camara.js';
import { crearVista as crearVistaSuperpuestos } from './vista-superpuestos.js';
import { crearVista as crearVistaFotografia } from './vista-fotografia.js';

export const ESTADO_INICIAL = Object.freeze({
  montaje: 'banco', pausa: false,
  banco: Object.freeze({ polarizador: 0, analizador: 90, conPolarizador: true, conAnalizador: true }),
  camara: Object.freeze({ medio: 'agua', theta: 30, conFiltro: true, filtro: 0 }),
  superpuestos: Object.freeze({ ejeA: 0, ejeB: 30 }),
  fotografia: Object.freeze({ escena: 'objetos', filtro: 0, conFiltro: true }),
});
export const MONTAJES = Object.freeze(['superpuestos', 'banco', 'camara', 'fotografia']);
// Rango de cada control numérico.
export const RANGOS = Object.freeze({
  'banco.polarizador': [0, 180, 1], 'banco.analizador': [0, 180, 1],
  'camara.theta': [0, 75, 0.5], 'camara.filtro': [0, 180, 1], 'fotografia.filtro': [0, 180, 1],
  'superpuestos.ejeA': [0, 180, 1], 'superpuestos.ejeB': [0, 180, 1],
});
const BOOLEANOS = ['banco.conPolarizador', 'banco.conAnalizador', 'camara.conFiltro', 'fotografia.conFiltro', 'pausa'];
const copia = e => ({ montaje: e.montaje, pausa: e.pausa, banco: { ...e.banco }, camara: { ...e.camara }, superpuestos: { ...e.superpuestos }, fotografia: { ...e.fotografia } });

export function calcular(e) {
  const c = e.camara;
  return {
    banco: P.banco(e.banco),
    camara: P.camara({ medio: c.medio, theta: c.theta, filtro: c.conFiltro ? c.filtro : null }),
    camaraSinFiltro: P.camara({ medio: c.medio, theta: c.theta, filtro: null }),
    superpuestos: P.superpuestos(e.superpuestos),
  };
}

// Normaliza un valor para un control; lanza RangeError si no tiene sentido.
export function valorValido(control, v) {
  if (control === 'montaje') { if (!MONTAJES.includes(v)) throw new RangeError('montaje: ' + MONTAJES.join(', ')); return v }
  if (control === 'camara.medio') { if (v !== 'agua' && v !== 'vidrio') throw new RangeError('medio: agua o vidrio'); return v }
  if (control === 'fotografia.escena') { if (v !== 'agua' && v !== 'objetos') throw new RangeError('escena: agua u objetos'); return v }
  if (BOOLEANOS.includes(control)) return !!v;
  const r = RANGOS[control]; if (!r) throw new RangeError('Control desconocido: ' + control);
  const x = Number(v); if (!Number.isFinite(x)) throw new RangeError(control + ': número');
  if (['banco.polarizador', 'banco.analizador', 'camara.filtro', 'fotografia.filtro', 'superpuestos.ejeA', 'superpuestos.ejeB'].includes(control)) return x >= 0 && x <= 180 ? x : P.normalizarEje(x); // 200° = 20°
  return Math.min(r[1], Math.max(r[0], x));
}
const leer = (e, control) => { const [g, k] = control.split('.'); return k ? e[g][k] : e[g] };
const escribir = (e, control, v) => { const [g, k] = control.split('.'); if (k) e[g][k] = v; else e[g] = v };

const PLANTILLA = `
<nav class="prop-tabs" aria-label="Experimento"><a class="prop-tab" href="#propiedades/reflexion">Reflexión</a><a class="prop-tab" href="#propiedades/refraccion">Refracción</a><a class="prop-tab" href="#propiedades/dispersion">Dispersión</a><button type="button" aria-pressed="true" aria-current="page">Polarización</button></nav>
<div class="pol-montajes" role="group" aria-label="Montaje"><button type="button" data-m="superpuestos" aria-pressed="false">Dos filtros sobre la mesa de luz</button><button type="button" data-m="banco" aria-pressed="true">Banco óptico</button><button type="button" data-m="camara" aria-pressed="false">Cámara simulada</button><button type="button" data-m="fotografia" aria-pressed="false">Fotografías reales</button></div>
<div class="layout">
 <section class="panel"><div class="toolbar"><strong data-k="titulo">Polarización · Banco óptico</strong><button type="button" data-k="pausa" aria-pressed="false">Pausar</button></div>
  <div class="view pol-view" data-k="vistaSuperpuestos" hidden></div>
  <div class="view pol-view" data-k="vistaBanco"></div>
  <div class="view pol-view pol-camara" data-k="vistaCamara" hidden></div>
  <div class="view pol-view pol-fotografia" data-k="vistaFotografia" hidden></div>
  <p class="hint" data-k="pista">Gira los filtros arrastrándolos o con los controles.</p></section>
 <aside class="panel side">
  <div data-k="ctlBanco"><h2>Filtros</h2>
   <label><input type="checkbox" data-c="banco.conPolarizador"> Polarizador</label>
   <label for="pol-p">Eje del polarizador <output data-o="banco.polarizador"></output></label><input id="pol-p" type="range" data-c="banco.polarizador">
   <label><input type="checkbox" data-c="banco.conAnalizador"> Analizador</label>
   <label for="pol-a">Eje del analizador <output data-o="banco.analizador"></output></label><input id="pol-a" type="range" data-c="banco.analizador">
   <hr><h2>Luz que pasa</h2>
   <div class="reading"><div>Por el analizador<b data-r="analizador">—</b><small>de la luz que le llega</small></div><div>Sale del banco<b data-r="total">—</b><small>de la luz de la fuente</small></div></div>
  </div>
  <div data-k="ctlSuperpuestos" hidden><h2>Filtros</h2>
   <label for="pol-sa">Eje del filtro A <output data-o="superpuestos.ejeA"></output></label><input id="pol-sa" type="range" data-c="superpuestos.ejeA">
   <label for="pol-sb">Eje del filtro B <output data-o="superpuestos.ejeB"></output></label><input id="pol-sb" type="range" data-c="superpuestos.ejeB">
   <hr><h2>Luz que pasa</h2>
   <div class="reading"><div>Un solo filtro<b data-r="solo">50 %</b><small>de la luz de la mesa</small></div><div>Los dos filtros<b data-r="ambos">—</b><small>de la luz de la mesa</small></div></div>
  </div>
  <div data-k="ctlCamara" hidden><h2>Cámara</h2>
   <label for="pol-m">Superficie</label><select id="pol-m" data-c="camara.medio"><option value="agua">Agua</option><option value="vidrio">Cristal</option></select>
   <label for="pol-t">Ángulo de la cámara respecto a la normal <output data-o="camara.theta"></output></label><input id="pol-t" type="range" data-c="camara.theta">
   <label><input type="checkbox" data-c="camara.conFiltro"> Filtro polarizador</label>
   <label for="pol-f">Giro del filtro <output data-o="camara.filtro"></output></label><input id="pol-f" type="range" data-c="camara.filtro">
   <hr><h2>Reflejo</h2>
   <div class="reading"><div class="pol-ancho">Reflejo que deja pasar el filtro<b data-r="reflejo">—</b><small>comparado con la foto sin filtro</small></div></div>
  </div>
  <div data-k="ctlFotografia" hidden><h2>Fotografía</h2>
   <label for="pol-foto-escena">Escena</label><select id="pol-foto-escena" data-c="fotografia.escena"><option value="objetos">Reflejos sobre objetos</option><option value="agua">Agua y superficies húmedas</option></select>
   <label><input type="checkbox" data-c="fotografia.conFiltro"> Filtro polarizador</label>
   <label for="pol-foto-giro">Giro del filtro <output data-o="fotografia.filtro"></output></label><input id="pol-foto-giro" type="range" data-c="fotografia.filtro">
   <p class="pol-foto-ayuda">Gira el filtro para reducir los reflejos. El encuadre y el ángulo de la cámara permanecen fijos.</p>
  </div>
 </aside>
</div>
<details class="panel onda-modelo pol-hipotesis"><summary>Modelo e hipótesis</summary><ul>
 <li>La luz de la mesa, de la fuente, del cielo y del fondo no está polarizada: su campo eléctrico vibra en todos los planos perpendiculares a la propagación. La dirección cambia muchísimo más deprisa de lo que se puede dibujar, por eso se representa vibrando en todos los planos a la vez. Tras un filtro polarizador vibra en un solo plano.</li>
 <li>Filtros ideales: dejan pasar entera la vibración alineada con su eje y nada de la perpendicular. Un filtro real deja pasar algo menos.</li>
 <li>En la cámara simulada, cada fila (agua) o columna (cristal) se mira con un ángulo distinto, según el campo de visión de un objetivo normal; por eso el filtro no quita el reflejo igual en toda la imagen.</li>
 <li>El agua o el cristal se tratan como una sola superficie lisa. Un cristal real tiene dos caras y refleja algo más.</li>
 <li>En la cámara simulada, lo que hay bajo el agua o tras el cristal es diez veces menos luminoso que el cielo. Es una elección de la escena, no una medida.</li>
 <li>El filtro de la cámara se trata como un polarizador lineal; el polarizador circular de fotografía se comporta igual para lo que se ve aquí.</li>
 <li>Los porcentajes salen de un cálculo, no de una medida real.</li>
 <li>En Fotografías reales, el giro se simula a partir de dos tomas alineadas. No se conoce el ángulo de incidencia. La comparación sin filtro es una estimación con exposición compensada; las tomas de agua tienen exposiciones diferentes.</li></ul></details>`;

// opciones.vistaSuperpuestos / vistaBanco / vistaCamara: otra función crearVista (para comparar prototipos).
export function montar(host, opciones = {}) {
  host.classList.add('prop-lab', 'pol');
  host.innerHTML = PLANTILLA;
  const $ = k => host.querySelector(`[data-k="${k}"]`), ctrl = c => host.querySelector(`[data-c="${c}"]`);
  let estado = copia(ESTADO_INICIAL), fisica = calcular(estado), bloqueados = new Set(), mostrado = null;
  const oyentes = new Set();
  for (const [c, [a, b, s]] of Object.entries(RANGOS)) Object.assign(ctrl(c), { min: a, max: b, step: s });

  const api = {
    emitir: (control, valor) => cambiar(control, valor, 'usuario'),
    getEstado: () => copia(estado), getFisica: () => fisica,
    bloqueado: control => bloqueados.has(control),
  };
  const vistas = {
    superpuestos: (opciones.vistaSuperpuestos || crearVistaSuperpuestos)($('vistaSuperpuestos'), api),
    banco: (opciones.vistaBanco || crearVistaBanco)($('vistaBanco'), api),
    camara: (opciones.vistaCamara || crearVistaCamara)($('vistaCamara'), api),
    fotografia: (opciones.vistaFotografia || crearVistaFotografia)($('vistaFotografia'), api),
  };

  function pintar() {
    const m = estado.montaje;
    for (const b of host.querySelectorAll('[data-m]')) { b.setAttribute('aria-pressed', String(b.dataset.m === m)); b.disabled = bloqueados.has('montaje') }
    for (const k of MONTAJES) { const K = k[0].toUpperCase() + k.slice(1); $('vista' + K).hidden = m !== k; $('ctl' + K).hidden = m !== k }
    $('titulo').textContent = 'Polarización · ' + ({ superpuestos: 'Dos filtros sobre la mesa de luz', banco: 'Banco óptico', camara: 'Cámara simulada', fotografia: 'Fotografías reales' })[m];
    $('pista').textContent = ({ superpuestos: 'Gira uno de los filtros y mira la zona donde se solapan.', banco: 'Gira los filtros arrastrándolos o con los controles.', camara: 'Mueve la cámara y gira el filtro. Mira cómo cambia el reflejo.', fotografia: 'Gira el filtro y observa las superficies brillantes. Mantén pulsada la imagen para comparar.' })[m];
    $('pausa').hidden = m === 'fotografia';
    $('pausa').setAttribute('aria-pressed', String(estado.pausa)); $('pausa').textContent = estado.pausa ? 'Continuar' : 'Pausar';
    for (const el of host.querySelectorAll('[data-c]')) {
      const c = el.dataset.c, v = leer(estado, c);
      if (el.type === 'checkbox') el.checked = v; else el.value = v;
      el.disabled = bloqueados.has(c);
    }
    ctrl('banco.polarizador').disabled ||= !estado.banco.conPolarizador;
    ctrl('banco.analizador').disabled ||= !estado.banco.conAnalizador;
    ctrl('camara.filtro').disabled ||= !estado.camara.conFiltro;
    ctrl('fotografia.filtro').disabled ||= !estado.fotografia.conFiltro;
    for (const o of host.querySelectorAll('[data-o]')) o.textContent = String(leer(estado, o.dataset.o)).replace('.', ',') + '°';
    const b = fisica.banco;
    host.querySelector('[data-r="analizador"]').textContent = b.porcentajeAnalizador === null ? '—' : b.porcentajeAnalizador + ' %';
    host.querySelector('[data-r="total"]').textContent = b.porcentajeTotal + ' %';
    host.querySelector('[data-r="ambos"]').textContent = fisica.superpuestos.porcentajes.ambos + ' %';
    host.querySelector('[data-r="reflejo"]').textContent = estado.camara.conFiltro ? P.porcentaje(fisica.camara.reflejoRestante) + ' %' : '100 %';
    if (m !== mostrado) { mostrado = m; vistas[m].redimensionar() } // al hacerse visible ya tiene tamaño
    for (const k of MONTAJES) vistas[k].activar(m === k && (k === 'fotografia' || !estado.pausa));
    vistas[m].actualizar(copia(estado), fisica);
  }
  function emitir(origen, control, anterior) { const e = { origen, control, anterior, estado: copia(estado), fisica }; for (const f of oyentes) f(e) }
  function cambiar(control, valor, origen) {
    if (origen === 'usuario' && bloqueados.has(control)) return false;
    const v = valorValido(control, valor); if (leer(estado, control) === v) return false;
    const anterior = copia(estado); escribir(estado, control, v); fisica = calcular(estado); pintar(); emitir(origen, control, anterior); return true;
  }

  for (const el of host.querySelectorAll('[data-c]')) el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => cambiar(el.dataset.c, el.type === 'checkbox' ? el.checked : el.value, 'usuario'));
  for (const b of host.querySelectorAll('[data-m]')) b.onclick = () => cambiar('montaje', b.dataset.m, 'usuario');
  $('pausa').onclick = () => cambiar('pausa', !estado.pausa, 'usuario');
  const ro = new ResizeObserver(() => { for (const k of MONTAJES) vistas[k].redimensionar() }); ro.observe(host);
  pintar();

  return {
    listo: () => Promise.resolve(),
    getState: () => copia(estado), getFisica: () => fisica,
    // Cambios desde código (retos, pruebas): origen 'api'. Acepta un estado parcial: { montaje, banco: {...}, camara: {...} }.
    setState(parcial = {}) {
      const anterior = copia(estado), nuevo = copia(estado);
      for (const [g, v] of Object.entries(parcial)) {
        if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) escribir(nuevo, g + '.' + k, valorValido(g + '.' + k, x));
        else escribir(nuevo, g, valorValido(g, v));
      }
      estado = nuevo; fisica = calcular(estado); pintar(); emitir('api', 'setState', anterior);
    },
    // bloquear: lista de controles ('montaje', 'banco.analizador', 'camara.conFiltro'…) que el alumno no puede tocar.
    configurar({ bloquear = [] } = {}) { bloqueados = new Set(bloquear); pintar() },
    on: (t, f) => { if (t === 'change') oyentes.add(f) }, off: (t, f) => oyentes.delete(f),
    desmontar() { ro.disconnect(); oyentes.clear(); for (const k of MONTAJES) vistas[k].desmontar(); host.replaceChildren(); host.classList.remove('pol') },
  };
}
