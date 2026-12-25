// MTA LAB · 1.1 · Laboratorio 01 · la onda electromagnética (Claude).
// export montar(host, opciones) → API { getState, getMetrics, setState, configurar, on, off, listo, desmontar }.
// La API está descrita en docs/api-ondas.md.
import * as O from './fisica.js';
import * as L from '../comun/luz.js';
import { crearVisor } from './escena3d.js';
import { crearGraficas } from './graficas.js';
import { crearEspectro } from './espectro.js';

const LOG0 = Math.log10(O.LAMBDA_MIN), LOG1 = Math.log10(O.LAMBDA_MAX);
const U_LAMBDA = [['pm', 1e-12], ['nm', 1e-9], ['µm', 1e-6], ['mm', 1e-3], ['m', 1], ['km', 1e3]];
const U_F = [['Hz', 1], ['kHz', 1e3], ['MHz', 1e6], ['GHz', 1e9], ['THz', 1e12], ['PHz', 1e15], ['EHz', 1e18]];
const GRUPOS = ['onda', 'amplitud', 'polarizacion', 'medio', 'tiempo', 'modo', 'vista', 'capas', 'sonda', 'regla', 'crono'];
const unidadPara = (v, lista) => [...lista].reverse().find(([, k]) => v >= k * 0.9995) || lista[0];
const num = (v, d = 4) => L.coma(+v.toPrecision(d));

export function montar(host, opciones = {}) {
  // El cambio de medio no forma parte del laboratorio 01 (decisión de Sergio): solo se activa con opciones.conMedio.
  // El laboratorio 01 es básico (decisión de Sergio): onda transversal, λ en nm, f y amplitud. Polarización, regla y
  // cronómetro con modo medición, entrada por frecuencia y cambio de medio quedan para otros laboratorios y solo se
  // activan con estas opciones.
  const conMedio = !!opciones.conMedio, conPol = !!opciones.conPolarizacion, conInst = !!opciones.conInstrumentos, conF = !!opciones.conEntradaF;
  const fuera = [...(conMedio ? [] : ['medio']), ...(conPol ? [] : ['polarizacion']), ...(conInst ? [] : ['modo', 'regla', 'crono']), ...(conF ? [] : ['entrada', 'f'])];
  const filtrar = c => { if (!c) return c; const r = { ...c }; for (const k of fuera) delete r[k]; return r };
  let estado = O.normalizar(O.estadoInicial(), filtrar(opciones.estado || {}));
  const bloqueos = new Set(), oyentes = new Set();
  host.classList.add('on-lab');
  host.innerHTML = `
  <div class="on-grid">
    <div class="on-main">
      <div class="on-view">
        <div class="on-caja"></div>
        <div class="on-bar">
          <div class="on-seg" role="group" aria-label="Vista">${[['perspectiva', 'Perspectiva'], ['lateral', 'Lateral'], ['cenital', 'Cenital'], ['frente', 'De frente']].map(([v, t]) => `<button data-vista="${v}">${t}</button>`).join('')}</div>
          <div class="on-seg on-capas" role="group" aria-label="Campos visibles"><button data-capa="E" aria-pressed="true">E</button><button data-capa="B" aria-pressed="true">B</button></div>
        </div>
        <div class="on-leyenda"><span class="on-ley-e">E · campo eléctrico</span><span class="on-ley-b">B · campo magnético</span><span class="on-ley-s">sonda</span></div>
        <div class="on-tiempo-real" data-o="tiempoReal"></div>
      </div>
      <div class="on-espectro"></div>
      <div class="on-grafs"></div>
    </div>
    <aside class="on-side">
      <section class="on-sec" data-grupo="onda">
        <h3>Onda</h3>
        <div class="on-color"><i data-o="muestra"></i><div><b data-o="nombreColor"></b><small data-o="region"></small></div></div>
        ${conF ? `<div class="on-seg on-entrada" role="group" aria-label="Qué fijas"><button data-entrada="lambda">Fijo λ</button><button data-entrada="f">Fijo f</button></div>` : ''}
        <div class="on-num"><label><span data-o="etqEntrada">λ</span><input type="number" data-k="valor" step="any" min="0" inputmode="decimal"></label><select data-k="unidad" aria-label="Unidad"></select></div>
        <p class="on-frec">Frecuencia <b data-o="frec"></b></p>
        <input type="range" data-k="log" min="0" max="1000" step="1" aria-label="Longitud de onda (escala logarítmica)">
        <div class="on-presets">${O.PRESETS.map(p => `<button data-preset="${p.id}" title="${L.conPrefijo(p.lambda, 'm')}">${p.nombre}</button>`).join('')}</div>
        <p class="on-oculto" data-o="aviso" hidden>Modo medición: la λ y la f están ocultas. Mídelas con la regla y el cronómetro.</p>
      </section>
      <section class="on-sec" data-grupo="amplitud">
        <h3>Amplitud</h3>
        <div class="on-sl"><input type="range" data-k="amplitud" min="0.25" max="2" step="0.05" aria-label="Amplitud relativa"><output data-o="amplitud"></output></div>
        <p class="on-nota" data-o="intensidad"></p>
      </section>
${conPol ? `      <section class="on-sec" data-grupo="polarizacion">
        <h3>Polarización</h3>
        <div class="on-seg" role="group" aria-label="Polarización"><button data-pol="lineal">Lineal</button><button data-pol="natural">No polarizada</button></div>
        <div class="on-sl" data-solo="lineal"><input type="range" data-k="angulo" min="0" max="179" step="1" aria-label="Plano de vibración de E visto de frente (0° horizontal, 90° vertical)" title="Ángulo tal como se ve en la vista De frente"><output data-o="angulo"></output></div>
      </section>` : ''}
      ${conMedio ? `<section class="on-sec" data-grupo="medio">
        <h3>Medio</h3>
        <label class="on-chk"><input type="checkbox" data-k="medio"> Atravesar un medio</label>
        <select data-k="medioId" aria-label="Medio">${['agua', 'vidrio', 'aire'].map(k => `<option value="${k}">${L.MEDIOS[k].nombre} (n = ${L.coma(L.MEDIOS[k].n)})</option>`).join('')}</select>
        <p class="on-nota" data-o="avisoMedio" hidden>Los índices del agua, el vidrio y el aire de este laboratorio solo valen para la luz visible.</p>
      </section>` : ''}
      <section class="on-sec" data-grupo="tiempo">
        <h3>Tiempo</h3>
        <div class="on-row"><button data-k="play" class="on-btn"></button>${conInst ? '<button data-k="paso" class="on-btn" title="Avanza 1/24 de periodo">Paso</button>' : ''}</div>
        <div class="on-sl"><input type="range" data-k="velocidad" min="0.1" max="3" step="0.05" aria-label="Velocidad de la animación"><output data-o="velocidad"></output></div>
      </section>
${conInst ? `      <section class="on-sec" data-grupo="modo">
        <div class="on-seg on-modo" role="group" aria-label="Modo"><button data-modo="libre">Exploración libre</button><button data-modo="medicion">Medición</button></div>
      </section>` : ''}
      <section class="on-sec on-lecturas">
        <h3>Lecturas</h3>
        <dl>
          <dt>Frecuencia f</dt><dd data-m="f"></dd>
          <dt>Periodo T</dt><dd data-m="T"></dd>
          <dt>λ en el vacío</dt><dd data-m="lambda"></dd>
          <dt data-solo-medio>λ en el medio</dt><dd data-solo-medio data-m="lambdaMedio"></dd>
          ${conInst || conMedio ? '<dt>Velocidad v</dt><dd data-m="v"></dd><dt>E en la sonda</dt><dd data-o="sonda"></dd>' : ''}
        </dl>
      </section>
    </aside>
  </div>`;
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];

  // Visor, gráficas y espectro.
  const visor = crearVisor($('.on-caja'), { alMoverSonda: x => usuario({ sonda: { x } }, 'sonda') });
  const grafs = crearGraficas($('.on-grafs'), { instrumentos: conInst,
    alRegla: (i, v) => usuario({ regla: { [i ? 'b' : 'a']: v } }, 'regla'),
    alCrono: (i, v) => usuario({ crono: { [i ? 'b' : 'a']: v } }, 'crono'),
  });
  const espectro = crearEspectro($('.on-espectro'), { alElegir: l => usuario({ lambda: l }, 'onda') });

  // Cambios desde la interfaz (respetan los bloqueos) y desde la API.
  function aplicar(cambios, origen) {
    cambios = filtrar(cambios); const antes = estado; estado = O.normalizar(estado, cambios);
    if (cambios.vista && estado.vista !== antes.vista || cambios.vista && origen === 'api') visor.ponerVista(estado.vista);
    const claves = Object.keys(cambios); pintar();
    const ev = { origen, claves, estado: structuredClone(estado), metricas: O.metricas(estado) };
    for (const f of oyentes) { try { f(ev) } catch (err) { console.error(err) } }
  }
  function usuario(cambios, grupo) { if (bloqueos.has(grupo)) { pintar(); return } aplicar(cambios, 'usuario') }

  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.vista) usuario({ vista: b.dataset.vista }, 'vista');
    else if (b.dataset.capa) usuario({ capas: { [b.dataset.capa]: !estado.capas[b.dataset.capa] } }, 'capas');
    else if (b.dataset.entrada) usuario({ entrada: b.dataset.entrada }, 'onda');
    else if (b.dataset.preset) usuario({ lambda: O.PRESETS.find(p => p.id === b.dataset.preset).lambda }, 'onda');
    else if (b.dataset.pol) usuario({ polarizacion: { tipo: b.dataset.pol } }, 'polarizacion');
    else if (b.dataset.modo) usuario({ modo: b.dataset.modo }, 'modo');
    else if (b.dataset.k === 'play') usuario({ tiempo: { reproduciendo: !estado.tiempo.reproduciendo } }, 'tiempo');
    else if (b.dataset.k === 'paso') usuario({ tiempo: { reproduciendo: false, t: estado.tiempo.t + 1 / (O.F_VISUAL * 24) } }, 'tiempo');
  });
  host.addEventListener('input', e => {
    const t = e.target, k = t.dataset.k; if (!k) return;
    if (k === 'log') usuario({ lambda: 10 ** (LOG0 + (+t.value / 1000) * (LOG1 - LOG0)) }, 'onda');
    else if (k === 'amplitud') usuario({ amplitud: +t.value }, 'amplitud');
    else if (k === 'angulo') usuario({ polarizacion: { angulo: +t.value } }, 'polarizacion');
    else if (k === 'velocidad') usuario({ tiempo: { velocidad: +t.value } }, 'tiempo');
  });
  host.addEventListener('change', e => {
    const t = e.target, k = t.dataset.k; if (!k) return;
    if (k === 'valor' || k === 'unidad') {
      const v = +$('[data-k=valor]').value, u = +$('[data-k=unidad]').value; if (!(v > 0)) { pintar(); return }
      usuario(estado.entrada === 'f' ? { f: v * u } : { lambda: v * u }, 'onda');
    } else if (k === 'medio') usuario({ medio: { activo: t.checked } }, 'medio');
    else if (k === 'medioId') usuario({ medio: { id: t.value } }, 'medio');
  });

  // Refleja el estado en los controles.
  let ultimaUnidad = null;
  function pintar() {
    const e = estado, m = O.metricas(e), med = e.modo === 'medicion';
    $$('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === e.vista)));
    $$('[data-capa]').forEach(b => b.setAttribute('aria-pressed', String(e.capas[b.dataset.capa])));
    $$('[data-entrada]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.entrada === e.entrada)));
    $$('[data-pol]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pol === e.polarizacion.tipo)));
    $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === e.modo)));
    $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(O.PRESETS.find(p => p.id === b.dataset.preset).lambda / e.lambda - 1) < 1e-9)));
    // Onda: color, región, valor de entrada con su unidad.
    $('[data-o=muestra]').style.background = m.color.visible ? m.color.hex : 'repeating-linear-gradient(45deg,#2a2f3a 0 4px,#1c2029 4px 8px)';
    $('[data-o=nombreColor]').textContent = m.color.visible ? `Luz ${m.color.nombre}` : 'No visible';
    $('[data-o=region]').textContent = m.region.nombre;
    const lista = e.entrada === 'f' ? U_F : U_LAMBDA, valor = e.entrada === 'f' ? m.f : e.lambda, [uNom, uVal] = unidadPara(valor, lista);
    $('[data-o=etqEntrada]').textContent = e.entrada === 'f' ? 'f' : 'λ';
    const sel = $('[data-k=unidad]'), firma = e.entrada + uNom;
    if (ultimaUnidad !== firma) { sel.innerHTML = lista.map(([n, k]) => `<option value="${k}">${n}</option>`).join(''); sel.value = String(uVal); ultimaUnidad = firma }
    const inp = $('[data-k=valor]'); if (document.activeElement !== inp) inp.value = +(valor / +sel.value).toPrecision(4);
    $('[data-k=log]').value = String(Math.round((Math.log10(e.lambda) - LOG0) / (LOG1 - LOG0) * 1000));
    $('.on-num').hidden = med; if ($('.on-entrada')) $('.on-entrada').hidden = med; $('[data-o=aviso]').hidden = !med;
    $('[data-o=frec]').textContent = med ? 'mídela' : L.conPrefijo(m.f, 'Hz');
    $$('[data-preset]').forEach(b => { b.title = med ? '' : L.conPrefijo(O.PRESETS.find(p => p.id === b.dataset.preset).lambda, 'm') });
    // Amplitud e intensidad (mismo medio: I ∝ A²).
    $('[data-k=amplitud]').value = String(e.amplitud); $('[data-o=amplitud]').textContent = '×' + L.coma(e.amplitud, 2);
    $('[data-o=intensidad]').textContent = `Intensidad relativa ×${num(m.intensidadRelativa, 3)}`;
    if (conPol) { $('[data-k=angulo]').value = String(Math.round(e.polarizacion.angulo)); $('[data-o=angulo]').textContent = Math.round(e.polarizacion.angulo) + '°' }
    $$('[data-solo=lineal]').forEach(x => { x.hidden = e.polarizacion.tipo !== 'lineal' });
    // Medio.
    const chk = $('[data-k=medio]');
    if (conMedio) { const disp = O.medioDisponible(e); chk.checked = e.medio.activo; chk.disabled = !disp || bloqueos.has('medio'); $('[data-k=medioId]').value = e.medio.id; $('[data-k=medioId]').disabled = bloqueos.has('medio'); $('[data-o=avisoMedio]').hidden = disp }
    // Tiempo.
    $('[data-k=play]').textContent = e.tiempo.reproduciendo ? 'Pausa' : 'Reproducir'; $('[data-k=play]').setAttribute('aria-pressed', String(!e.tiempo.reproduciendo));
    $('[data-k=velocidad]').value = String(e.tiempo.velocidad); $('[data-o=velocidad]').textContent = '×' + L.coma(e.tiempo.velocidad, 2);
    $('[data-o=tiempoReal]').textContent = `1 s en pantalla = ${L.cientifica(m.escala.tiempoReal, 3)} s reales`;
    // Lecturas (ocultas en medición).
    const fmt = { f: L.conPrefijo(m.f, 'Hz'), T: L.conPrefijo(m.T, 's'), lambda: L.conPrefijo(m.lambda, 'm'), lambdaMedio: L.conPrefijo(m.lambdaMedio, 'm'), v: `${Math.round(m.v / 1000).toLocaleString('es-ES')} km/s` };
    $$('[data-m]').forEach(d => { d.textContent = med ? 'mídelo' : fmt[d.dataset.m]; d.classList.toggle('on-velado', med) });
    $$('[data-solo-medio]').forEach(x => { x.hidden = !e.medio.activo });
    // Bloqueos.
    for (const gname of GRUPOS) $$(`[data-grupo=${gname}] button, [data-grupo=${gname}] input, [data-grupo=${gname}] select`).forEach(x => { if (gname === 'medio' && x === chk) return; x.disabled = bloqueos.has(gname) });
    $$('[data-vista]').forEach(x => { x.disabled = bloqueos.has('vista') }); $$('[data-capa]').forEach(x => { x.disabled = bloqueos.has('capas') });
    espectro.dibujar(e.lambda);
  }

  // Bucle de animación; se para si la pestaña o el laboratorio no se ven.
  let raf = 0, ultimo = 0, visible = true, resolverListo, ticks = 0;
  const promesaListo = new Promise(r => { resolverListo = r });
  const io = new IntersectionObserver(es => { visible = es.some(x => x.isIntersecting) }); io.observe(host);
  function bucle(ahora) {
    raf = requestAnimationFrame(bucle);
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 0; ultimo = ahora;
    if (document.hidden || (!visible && ticks > 1)) return;
    if (estado.tiempo.reproduciendo) estado.tiempo.t += dt * estado.tiempo.velocidad;
    const m = O.metricas(estado); visor.fotograma(estado, m); grafs.dibujar(estado, m);
    if (ticks % 6 === 0 && $('[data-o=sonda]')) { const s = m.sonda.E; $('[data-o=sonda]').textContent = `Ey ${L.coma(s[0], 2)} · Ez ${L.coma(s[1], 2)}${m.sonda.enMedio ? ' (en el medio)' : ''}` }
    if (++ticks === 2) resolverListo();
  }
  pintar(); raf = requestAnimationFrame(bucle);

  return {
    getState: () => structuredClone(estado),
    getMetrics: () => { const m = O.metricas(estado); m.tiempo = { t: estado.tiempo.t, tReal: estado.tiempo.t * m.escala.segundosPorSegundo }; return m },
    setState: (cambios = {}) => { aplicar(cambios, 'api'); return structuredClone(estado) },
    configurar: ({ bloquear } = {}) => { if (Array.isArray(bloquear)) { bloqueos.clear(); bloquear.filter(g => GRUPOS.includes(g)).forEach(g => bloqueos.add(g)) } pintar(); return { bloquear: [...bloqueos] } },
    on: (tipo, f) => { if (tipo === 'change' && typeof f === 'function') oyentes.add(f) },
    off: (tipo, f) => { if (tipo === 'change') oyentes.delete(f) },
    listo: () => promesaListo,
    desmontar: () => { cancelAnimationFrame(raf); io.disconnect(); oyentes.clear(); visor.destruir(); grafs.destruir(); espectro.destruir(); host.replaceChildren(); host.classList.remove('on-lab') },
  };
}
