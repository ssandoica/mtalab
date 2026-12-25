// MTA LAB · 1.1 · Propiedades de la luz · pestaña Polarización: estructura, estado y conexión con la física.
// Contrato de integración: docs/api-propiedades-polarizacion-integracion.md.
// Las dos vistas gráficas (vista-banco.js y vista-camara.js) se cargan aquí y se pueden sustituir sin tocar
// este archivo mientras respeten su API.
import * as P from '../polarizacion.js';
import { crearVista as crearVistaBanco } from './vista-banco.js';
import { crearVista as crearVistaCamara } from './vista-camara.js';

export const ESTADO_INICIAL = Object.freeze({
  montaje: 'banco', pausa: false,
  banco: Object.freeze({ polarizador: 0, analizador: 90, conPolarizador: true, conAnalizador: true }),
  camara: Object.freeze({ medio: 'agua', theta: 30, conFiltro: true, filtro: 0 }),
});
// Rango de cada control numérico.
export const RANGOS = Object.freeze({
  'banco.polarizador': [0, 180, 1], 'banco.analizador': [0, 180, 1],
  'camara.theta': [0, 85, 0.5], 'camara.filtro': [0, 180, 1],
});
const BOOLEANOS = ['banco.conPolarizador', 'banco.conAnalizador', 'camara.conFiltro', 'pausa'];
const copia = e => ({ montaje: e.montaje, pausa: e.pausa, banco: { ...e.banco }, camara: { ...e.camara } });

export function calcular(e) {
  const c = e.camara;
  return {
    banco: P.banco(e.banco),
    camara: P.camara({ medio: c.medio, theta: c.theta, filtro: c.conFiltro ? c.filtro : null }),
    camaraSinFiltro: P.camara({ medio: c.medio, theta: c.theta, filtro: null }),
  };
}

// Normaliza un valor para un control; lanza RangeError si no tiene sentido.
export function valorValido(control, v) {
  if (control === 'montaje') { if (v !== 'banco' && v !== 'camara') throw new RangeError('montaje: banco o camara'); return v }
  if (control === 'camara.medio') { if (v !== 'agua' && v !== 'vidrio') throw new RangeError('medio: agua o vidrio'); return v }
  if (BOOLEANOS.includes(control)) return !!v;
  const r = RANGOS[control]; if (!r) throw new RangeError('Control desconocido: ' + control);
  const x = Number(v); if (!Number.isFinite(x)) throw new RangeError(control + ': número');
  if (control === 'banco.polarizador' || control === 'banco.analizador' || control === 'camara.filtro') return x >= 0 && x <= 180 ? x : P.normalizarEje(x); // 200° = 20°
  return Math.min(r[1], Math.max(r[0], x));
}
const leer = (e, control) => { const [g, k] = control.split('.'); return k ? e[g][k] : e[g] };
const escribir = (e, control, v) => { const [g, k] = control.split('.'); if (k) e[g][k] = v; else e[g] = v };

const PLANTILLA = `
<nav class="prop-tabs" aria-label="Experimento"><a class="prop-tab" href="#propiedades/reflexion">Reflexión</a><a class="prop-tab" href="#propiedades/refraccion">Refracción</a><a class="prop-tab" href="#propiedades/dispersion">Dispersión</a><button type="button" aria-pressed="true" aria-current="page">Polarización</button></nav>
<div class="pol-montajes" role="group" aria-label="Montaje"><button type="button" data-k="mBanco" aria-pressed="true">Banco óptico</button><button type="button" data-k="mCamara" aria-pressed="false">Cámara y reflejos</button></div>
<div class="layout">
 <section class="panel"><div class="toolbar"><strong data-k="titulo">Polarización · Banco óptico</strong><button type="button" data-k="pausa" aria-pressed="false">Pausar</button></div>
  <div class="view pol-view" data-k="vistaBanco"></div>
  <div class="view pol-view pol-camara" data-k="vistaCamara" hidden></div>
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
  <div data-k="ctlCamara" hidden><h2>Cámara</h2>
   <label for="pol-m">Superficie</label><select id="pol-m" data-c="camara.medio"><option value="agua">Agua</option><option value="vidrio">Cristal</option></select>
   <label for="pol-t">Ángulo de la cámara respecto a la normal <output data-o="camara.theta"></output></label><input id="pol-t" type="range" data-c="camara.theta">
   <label><input type="checkbox" data-c="camara.conFiltro"> Filtro polarizador</label>
   <label for="pol-f">Giro del filtro <output data-o="camara.filtro"></output></label><input id="pol-f" type="range" data-c="camara.filtro">
   <hr><h2>Reflejo</h2>
   <div class="reading"><div class="pol-ancho">Reflejo que deja pasar el filtro<b data-r="reflejo">—</b><small>comparado con la foto sin filtro</small></div></div>
  </div>
 </aside>
</div>
<details class="panel onda-modelo pol-hipotesis"><summary>Modelo e hipótesis</summary><ul>
 <li>La luz de la fuente, del cielo y del fondo no está polarizada: su campo eléctrico vibra en cualquier dirección perpendicular a la propagación.</li>
 <li>Filtros ideales: dejan pasar entera la vibración alineada con su eje y nada de la perpendicular. Un filtro real deja pasar algo menos.</li>
 <li>El agua o el cristal se tratan como una sola superficie lisa. Un cristal real tiene dos caras y refleja algo más.</li>
 <li>En la foto, lo que hay bajo el agua o tras el cristal es diez veces menos luminoso que el cielo. Es una elección de la escena, no una medida.</li>
 <li>El filtro de la cámara se trata como un polarizador lineal; el polarizador circular de fotografía se comporta igual para lo que se ve aquí.</li>
 <li>Los porcentajes salen de un cálculo, no de una medida real.</li></ul></details>`;

// opciones.vistaBanco / opciones.vistaCamara: otra función crearVista (para comparar prototipos).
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
  const vistas = { banco: (opciones.vistaBanco || crearVistaBanco)($('vistaBanco'), api), camara: (opciones.vistaCamara || crearVistaCamara)($('vistaCamara'), api) };

  function pintar() {
    const m = estado.montaje;
    $('mBanco').setAttribute('aria-pressed', String(m === 'banco')); $('mCamara').setAttribute('aria-pressed', String(m === 'camara'));
    $('vistaBanco').hidden = m !== 'banco'; $('vistaCamara').hidden = m !== 'camara';
    $('ctlBanco').hidden = m !== 'banco'; $('ctlCamara').hidden = m !== 'camara';
    $('titulo').textContent = 'Polarización · ' + (m === 'banco' ? 'Banco óptico' : 'Cámara y reflejos');
    $('pista').textContent = m === 'banco' ? 'Gira los filtros arrastrándolos o con los controles.' : 'Mueve la cámara y gira el filtro. Mira cómo cambia el reflejo en la foto.';
    $('pausa').setAttribute('aria-pressed', String(estado.pausa)); $('pausa').textContent = estado.pausa ? 'Continuar' : 'Pausar';
    for (const el of host.querySelectorAll('[data-c]')) {
      const c = el.dataset.c, v = leer(estado, c);
      if (el.type === 'checkbox') el.checked = v; else el.value = v;
      el.disabled = bloqueados.has(c);
    }
    ctrl('banco.polarizador').disabled ||= !estado.banco.conPolarizador;
    ctrl('banco.analizador').disabled ||= !estado.banco.conAnalizador;
    ctrl('camara.filtro').disabled ||= !estado.camara.conFiltro;
    $('mBanco').disabled = $('mCamara').disabled = bloqueados.has('montaje');
    for (const o of host.querySelectorAll('[data-o]')) o.textContent = String(leer(estado, o.dataset.o)).replace('.', ',') + '°';
    const b = fisica.banco;
    host.querySelector('[data-r="analizador"]').textContent = b.porcentajeAnalizador === null ? '—' : b.porcentajeAnalizador + ' %';
    host.querySelector('[data-r="total"]').textContent = b.porcentajeTotal + ' %';
    host.querySelector('[data-r="reflejo"]').textContent = estado.camara.conFiltro ? P.porcentaje(fisica.camara.reflejoRestante) + ' %' : '100 %';
    if (m !== mostrado) { mostrado = m; vistas[m].redimensionar() } // al hacerse visible ya tiene tamaño
    vistas.banco.activar(m === 'banco' && !estado.pausa); vistas.camara.activar(m === 'camara' && !estado.pausa);
    vistas[m].actualizar(copia(estado), fisica);
  }
  function emitir(origen, control, anterior) { const e = { origen, control, anterior, estado: copia(estado), fisica }; for (const f of oyentes) f(e) }
  function cambiar(control, valor, origen) {
    if (origen === 'usuario' && bloqueados.has(control)) return false;
    const v = valorValido(control, valor); if (leer(estado, control) === v) return false;
    const anterior = copia(estado); escribir(estado, control, v); fisica = calcular(estado); pintar(); emitir(origen, control, anterior); return true;
  }

  for (const el of host.querySelectorAll('[data-c]')) el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => cambiar(el.dataset.c, el.type === 'checkbox' ? el.checked : el.value, 'usuario'));
  $('mBanco').onclick = () => cambiar('montaje', 'banco', 'usuario'); $('mCamara').onclick = () => cambiar('montaje', 'camara', 'usuario');
  $('pausa').onclick = () => cambiar('pausa', !estado.pausa, 'usuario');
  const ro = new ResizeObserver(() => { vistas.banco.redimensionar(); vistas.camara.redimensionar() }); ro.observe(host);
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
    desmontar() { ro.disconnect(); oyentes.clear(); vistas.banco.desmontar(); vistas.camara.desmontar(); host.replaceChildren(); host.classList.remove('pol') },
  };
}
