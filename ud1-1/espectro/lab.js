// MTA LAB · 1.1 · Espectro · laboratorio: banco 3D, espectro obtenido, comparación, fuentes reales y lupa.
// API de montaje acordada con GPT: docs/api-espectro-practicas.md. La física vive en fisica.js; la escena en escena.js.
import * as L from '../comun/luz.js';
import * as D from './fisica.js';
import { crearEscena } from './escena.js';

const PLANTILLA = `<div class="cabecera"><figure class="em"><canvas data-k="reglaEM"></canvas></figure></div>
<div class="es-lab">
 <div class="es-view">
  <div class="es-canvasbox" data-k="vista"></div>
  <canvas class="es-guia" data-k="guia"></canvas>
  <div class="es-rotulos" data-k="rotulos" aria-hidden="true">
   <span data-id="fuente">Fuente de luz</span><span data-id="rendija">Rendija</span><span data-id="celda">Celda de gas</span><span data-id="prisma">Prisma</span><span data-id="abanico">Luz separada por longitudes de onda</span><span data-id="detector">Detector</span></div>
  <div class="es-bar"><div class="es-tabs" data-k="exp" role="tablist">
   <button aria-pressed="true" data-e="continuo">Continuo</button><button aria-pressed="false" data-e="emision">Emisión</button><button aria-pressed="false" data-e="absorcion">Absorción</button><button aria-pressed="false" data-e="fuentes">Fuentes reales</button></div></div>
  <div class="es-vistas es-seg" data-k="vistas"><button aria-pressed="true" data-v="banco">Banco</button><button aria-pressed="false" data-v="fuente">Fuente</button><button aria-pressed="false" data-v="prisma">Prisma</button></div>
  <figure class="es-lupa" data-k="lupa"><figcaption data-k="lupaTxt">Interior de la celda</figcaption><canvas data-k="lupaCv" width="440" height="440"></canvas></figure>
  <div class="es-tiempo"><button data-k="pausa" title="Pausa" aria-label="Pausa">❚❚</button><button data-k="paso" title="Paso a paso" aria-label="Paso a paso">▸|</button>
   <select data-k="vel" aria-label="Velocidad"><option value="1">Normal (1×)</option><option value="0.35">Lento (0,35×)</option><option value="0.12">Muy lento (0,12×)</option></select></div>
 </div>
 <aside class="es-side">
  <p class="fijo" data-k="fuenteFija"></p>
  <label class="campo" data-k="cGas"><span data-k="gasTxt">Gas del tubo</span><select data-k="gas"></select></label>
  <div class="campo" data-k="cEnergia"><span>Aportar energía</span><div class="fila"><input data-k="energia" type="range" min="0" max="1" step="0.01" value="0.8"><output data-k="energiaO">80 %</output></div><small>Sin energía, el gas no emite.</small></div>
  <p class="nota" data-k="notaGas"></p>
  <label class="campo" data-k="cFuente"><span>Fuente</span><select data-k="fuente"></select></label>
  <label class="campo" data-k="cFuenteB"><span>Comparar con</span><select data-k="fuenteB"><option value="">Ninguna</option></select></label>
  <div class="ficha" data-k="ficha"></div>
  <label class="interruptor" data-k="cFraun"><input data-k="fraun" type="checkbox"><span></span>Líneas oscuras del Sol</label>
  <label class="interruptor" data-k="cLupa"><input data-k="lupaOn" type="checkbox" checked><span></span>Lupa: átomos y fotones</label>
  <button class="btn-reset" data-k="cero">⟲ Reiniciar medida</button>
  <details class="how"><summary>Hipótesis del modelo</summary><ul>
   <li>Prisma de vidrio BK7, 60°, en desviación mínima. El abanico se dibuja 16 veces más abierto que el real (en la realidad abre unos 2°) y las líneas de la escena, más anchas para que se vean. La escala de λ del espectro es la real.</li>
   <li>El detector cuenta fotones. Resolución del espectrómetro: unos 3 nm.</li>
   <li>Absorción: luz blanca continua de unos 6000 K. El hidrógeno solo absorbe sus longitudes de onda cuando está muy caliente; el sodio, en frío.</li><li>Los átomos que absorben un fotón acaban soltando esa energía en cualquier dirección; casi nada vuelve a la dirección del haz, así que no se dibuja.</li><li>En la lupa, los átomos de la emisión se agitan más cuanta más energía se aporta; los choques los excitan. La escena no está a escala.</li><li>Contraste realzado (en emisión y absorción, activado por defecto): la banda dibuja el espectro calculado del modelo con más contraste, sin el ruido del recuento, y aparece a medida que llegan fotones. Así solo se realzan las líneas reales del modelo. La gráfica de fotones muestra siempre el recuento sin modificar; desactivando el realce, la banda también.</li>
   <li>Las fuentes reales son espectros representativos, no de una lámpara concreta. Las marcadas como modelo simplificado aproximan su forma.</li></ul></details>
 </aside>
</div>
<section class="panel-i es-resultado">
 <header><b>Espectro obtenido</b><span data-k="resTxt"></span><label class="realce"><input data-k="realce" type="checkbox" checked> Contraste realzado</label><button class="btn-comp" data-k="comparar" aria-pressed="false">Comparar emisión y absorción</button></header>
 <canvas data-k="tira" class="es-tira"></canvas>
</section>
<section class="panel-i es-grafica">
 <header><b>Fotones detectados</b><span>vista complementaria, sin realce</span><span class="cuenta"><b data-k="cuenta">0</b> fotones</span></header>
 <canvas data-k="graf" class="es-graf"></canvas><div class="es-lect" data-k="lect">Pasa el cursor por la gráfica para leer λ</div>
</section>`;

export function montar(host) {
  host.innerHTML = '<div class="esp">' + PLANTILLA + '</div>';
  const raiz = host.firstElementChild, $ = k => raiz.querySelector(`[data-k="${k}"]`);
  const hex = l => L.colorLambda(l * 1e-9).hex, rgb = l => L.colorLambda(l * 1e-9).rgb;
  const ACC = '#36e2e8', ACC_B = '#ffb066';
  const estado = { pestana: 'continuo', gasEm: 'hidrogeno', gasAbs: 'hidrogeno', fuente: 'tungsteno', fuenteB: '', fraun: false, comparar: false,
    realce: true, energia: .8, velocidad: 1, pausa: false, paso: 0, dtSim: 0, hist: new Float64Array(800), total: 0, cursor: null, esc: {} };
  Object.defineProperty(estado, 'gas', { get: () => estado.pestana === 'absorcion' ? estado.gasAbs : estado.gasEm });
  
  // Qué hay en el banco y qué espectro llega al detector, según la pestaña.
  function configurar() {
    const p = estado.pestana, g = estado.gas;
    if (p === 'continuo') return { f: D.experimento('continuo'), medido: D.experimento('continuo') };
    if (p === 'emision') return { tubo: g, f: D.experimento('emision', g), medido: D.experimento('emision', g), lineas: D.GASES[g].lineas };
    if (p === 'absorcion') return { celda: g, f: D.LUZ_BLANCA, fuenteLuz: D.LUZ_BLANCA, fAbanico: estado.realce ? D.experimento('absorcion', g, 4, 1.25) : D.experimento('absorcion', g, 3.5), medido: D.experimento('absorcion', g) };
    const fa = estado.fuente === 'sol' && estado.fraun ? D.solConLineas : D.FUENTES[estado.fuente].f;
    return { f: fa, medido: fa, fAbanico: estado.fuente === 'sol' && estado.fraun ? (l => D.FUENTES.sol.f(l) * D.FRAUNHOFER.reduce((a, m) => a * (1 - .6 * Math.exp(-0.5 * ((l - m) / 3.5) ** 2)), 1)) : fa };
  }
  estado.esc = configurar();
  const escena = crearEscena($('vista'), estado, () => {});
  
  // selectores
  for (const [k, g] of Object.entries(D.GASES)) $('gas').insertAdjacentHTML('beforeend', `<option value="${k}">${g.nombre}</option>`);
  for (const [k, f] of Object.entries(D.FUENTES)) { $('fuente').insertAdjacentHTML('beforeend', `<option value="${k}">${f.nombre}</option>`); $('fuenteB').insertAdjacentHTML('beforeend', `<option value="${k}">${f.nombre}</option>`) }
  let muestrear;
  function cambiar() {
    const p = estado.pestana, em = p === 'emision', ab = p === 'absorcion', fu = p === 'fuentes';
    estado.esc = configurar(); muestrear = D.muestreador(estado.esc.medido);
    estado.hist.fill(0); estado.total = 0; escena.preparar();
    $('exp').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === p));
    $('cGas').hidden = !(em || ab); $('cEnergia').hidden = !em; $('cFuente').hidden = $('cFuenteB').hidden = $('ficha').hidden = !fu;
    $('cFraun').hidden = !(fu && (estado.fuente === 'sol' || estado.fuenteB === 'sol')); $('cLupa').hidden = fu; $('lupa').hidden = fu || !$('lupaOn').checked;
    $('fuenteFija').hidden = fu; $('fuenteFija').textContent = { continuo: 'Fuente: bombilla incandescente (filamento caliente).', emision: 'Fuente: tubo de descarga con gas.', absorcion: 'Fuente: lámpara de luz blanca continua (tipo xenón). En el haz, una celda con gas.' }[p] || '';
    $('gasTxt').textContent = ab ? 'Gas en la celda' : 'Gas del tubo';
    [...$('gas').options].forEach(o => o.disabled = ab && !D.GASES[o.value].absorbe); $('gas').value = estado.gas;
    [...$('gas').options].forEach(o => o.textContent = D.GASES[o.value].nombre + (ab && D.GASES[o.value].absorbe ? ` (${D.GASES[o.value].absorbe})` : ''));
    $('notaGas').hidden = !ab; $('notaGas').textContent = ab ? D.GASES[estado.gas].nota : '';
    $('fuente').value = estado.fuente; $('fuenteB').value = estado.fuenteB; $('fraun').checked = estado.fraun;
    const fA = D.FUENTES[estado.fuente], fB = D.FUENTES[estado.fuenteB];
    $('ficha').innerHTML = `<span class="tipo">${fA.tipo}</span><br>${fA.nota}${fA.simple ? '<br><span class="simple">MODELO SIMPLIFICADO</span>' : ''}` + (fB ? `<hr style="border:0;border-top:1px solid #2c3548;margin:8px 0"><span class="tipo" style="color:${ACC_B}">${fB.nombre} · ${fB.tipo}</span><br>${fB.nota}${fB.simple ? '<br><span class="simple">MODELO SIMPLIFICADO</span>' : ''}` : '');
    $('comparar').hidden = !(em || ab); $('realce').parentElement.hidden = !['emision', 'absorcion'].includes(p); $('comparar').disabled = !D.GASES[estado.gasEm].absorbe && em; $('comparar').setAttribute('aria-pressed', estado.comparar && !fu);
    $('resTxt').textContent = fu ? D.FUENTES[estado.fuente].nombre + (fB ? ' frente a ' + fB.nombre : '') : { continuo: 'bombilla incandescente', emision: D.GASES[estado.gas].nombre.toLowerCase() + ' caliente', absorcion: 'luz blanca a través de ' + D.GASES[estado.gas].nombre.toLowerCase() }[p];
    $('lupaTxt').textContent = { continuo: 'Filamento caliente', emision: 'Interior del tubo de ' + D.GASES[estado.gas].nombre.toLowerCase(), absorcion: 'Interior de la celda de ' + D.GASES[estado.gas].nombre.toLowerCase() }[p] || '';
    lupa.reiniciar();
  }
  $('exp').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) { estado.pestana = b.dataset.e; cambiar(); emitir('usuario') } };
  $('gas').onchange = e => { if (estado.pestana === 'absorcion') estado.gasAbs = e.target.value; else estado.gasEm = e.target.value; if (!D.GASES[estado.gasEm].absorbe && estado.pestana === 'emision') estado.comparar = false; cambiar(); emitir('usuario') };
  $('fuente').onchange = e => { estado.fuente = e.target.value; cambiar(); emitir('usuario') };
  $('fuenteB').onchange = e => { estado.fuenteB = e.target.value; cambiar(); emitir('usuario') };
  $('fraun').onchange = e => { estado.fraun = e.target.checked; cambiar(); emitir('usuario') };
  $('realce').checked = estado.realce;
  $('realce').onchange = e => { estado.realce = e.target.checked; estado.esc = configurar(); escena.preparar(); emitir('usuario') };
  $('comparar').onclick = () => { estado.comparar = !estado.comparar; $('comparar').setAttribute('aria-pressed', estado.comparar); emitir('usuario') };
  $('energia').oninput = e => { estado.energia = +e.target.value; $('energiaO').value = Math.round(estado.energia * 100) + ' %' };
  $('energia').onchange = () => emitir('usuario');
  $('vel').onchange = e => { estado.velocidad = +e.target.value; emitir('usuario') };
  $('pausa').onclick = () => { estado.pausa = !estado.pausa; pintarPausa(); emitir('usuario') };
  const pintarPausa = () => { $('pausa').textContent = estado.pausa ? '▶' : '❚❚'; $('pausa').setAttribute('aria-label', estado.pausa ? 'Reanudar' : 'Pausa'); $('pausa').title = estado.pausa ? 'Reanudar' : 'Pausa' };
  $('paso').onclick = () => { const antes = estado.pausa; estado.pausa = true; pintarPausa(); estado.paso = .12; if (!antes) emitir('usuario') };
  $('cero').onclick = () => { estado.hist.fill(0); estado.total = 0 };
  $('lupaOn').onchange = e => $('lupa').hidden = !e.target.checked;
  $('vistas').onclick = e => { const b = e.target.closest('button'); if (!b) return; escena.vista(b.dataset.v); $('vistas').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)) };
  
  function lienzo(cv) { const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * k)) { cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k) } const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return [g, r.width, r.height] }
  const MONO = '11px JetBrains Mono, ui-monospace, monospace';
  
  // ---------- regla del espectro electromagnético ----------
  function pintarReglaEM() {
    const [g, w, h] = lienzo($('reglaEM')), lmin = -13, lmax = 4, X = l => (Math.log10(l) - lmin) / (lmax - lmin) * w; g.clearRect(0, 0, w, h);
    const y0 = 24, alto = 10;
    const fondo = g.createLinearGradient(0, 0, w, 0); fondo.addColorStop(0, '#41506a'); fondo.addColorStop(1, '#2a3647'); g.fillStyle = fondo; g.beginPath(); g.roundRect(0, y0, w, alto, 5); g.fill();
    for (let l = 380; l <= 780; l += 2) { g.fillStyle = hex(l); g.fillRect(X(l * 1e-9), y0 - 1, Math.max(1, X((l + 2) * 1e-9) - X(l * 1e-9)) + .5, alto + 2) }
    g.font = `600 ${w < 520 ? 10 : 12.5}px Manrope, system-ui, sans-serif`; g.textAlign = 'center';
    for (const r of L.REGIONES) { const a = Math.max(r.min, 1e-13), b = Math.min(r.max, 1e4), xa = X(a), xb = X(b);
      if (r.id !== 'gamma') { g.strokeStyle = '#6b7a92'; g.beginPath(); g.moveTo(xa, 4); g.lineTo(xa, y0); g.stroke() }
      if (r.id !== 'visible') { g.fillStyle = '#c4d0e0'; g.fillText(r.nombre.replace('Ondas de radio', 'Radio').replace('Ultravioleta', 'UV').replace('Rayos gamma', 'Gamma'), (xa + xb) / 2 - (r.id === 'uv' ? 8 : 0), 16) } }
    const xa = X(380e-9), xb = X(780e-9); g.strokeStyle = ACC; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xa, y0 + alto + 3); g.lineTo(xa, y0 + alto + 7); g.lineTo(xb, y0 + alto + 7); g.lineTo(xb, y0 + alto + 3); g.stroke();
    g.fillStyle = ACC; g.font = '700 11.5px JetBrains Mono, monospace'; g.fillText('Visible ≈ 380–780 nm', (xa + xb) / 2, y0 + alto + 20);
  }
  
  // ---------- espectro obtenido (protagonista) y comparación ----------
  const IDEAL = {};
  function ideal(clave, f) { if (IDEAL[clave]) return IDEAL[clave]; const v = []; let m = 0; for (let i = 0; i < 800; i++) { const x = f(380 + (i + .5) / 2); v.push(x); m = Math.max(m, x) } return IDEAL[clave] = v.map(x => x / m) }
  const medidoNorm = () => { const m = Math.max(1, ...estado.hist); return Array.from(estado.hist, x => x / m) };
  function bandas() {
    const p = estado.pestana, g = estado.gas;
    if (p === 'fuentes') { const out = [{ nombre: D.FUENTES[estado.fuente].nombre, v: medidoNorm(), col: ACC }]; if (estado.fuenteB) { const fb = estado.fuenteB === 'sol' && estado.fraun ? D.solConLineas : D.FUENTES[estado.fuenteB].f; out.push({ nombre: D.FUENTES[estado.fuenteB].nombre, v: ideal('B' + estado.fuenteB + estado.fraun, fb), col: ACC_B }) } return out }
    if (estado.comparar && D.GASES[g].absorbe) return [{ nombre: 'Emisión', sub: D.GASES[g].nombre + ' caliente', v: ideal('em' + g, D.experimento('emision', g)), col: '#dfe7f5' }, { nombre: 'Absorción', sub: 'luz blanca tras el gas', v: ideal('ab' + g, D.experimento('absorcion', g)), col: '#dfe7f5' }];
    // Con el realce se dibuja el espectro calculado (sin ruido de recuento): así solo se realzan las líneas del modelo.
    // Aparece a medida que llegan fotones. Sin realce, y en la gráfica, se ve el recuento real.
    if (conRealce()) return [{ nombre: '', v: ideal('med' + p + g, estado.esc.medido), fade: Math.min(1, Math.sqrt(estado.total / 20000)) }];
    return [{ nombre: '', v: medidoNorm() }];
  }
  // Contraste realzado (solo visual): cada punto se compara con el máximo local (±15 nm). Las líneas débiles suben de brillo
  // y las franjas oscuras se oscurecen más. La gráfica de fotones y los cálculos no pasan por aquí.
  const conRealce = () => estado.realce && ['emision', 'absorcion'].includes(estado.pestana);
  function realzar(v) {
    const n = v.length, suave = v.map((_, i) => { let s = 0, c = 0; for (let k = -2; k <= 2; k++) { const j = i + k; if (j >= 0 && j < n) { s += v[j]; c++ } } return s / c });
    const loc = suave.map((_, i) => { let m = 0; for (let k = -30; k <= 30; k++) { const j = i + k; if (j >= 0 && j < n && suave[j] > m) m = suave[j] } return m }), mx = Math.max(...loc) || 1;
    return suave.map((x, i) => { const r = loc[i] / mx; if (r < .01) return 0; const t = x / loc[i]; return Math.pow(r, .2) * Math.pow(t, 3) }); // por debajo del 1 % del máximo: negro (fondo sin luz)
  }
  function pintarTira() {
    const [g, w, h] = lienzo($('tira')), bs = bandas(), conNombre = bs.length > 1 || bs[0].nombre, m = { l: conNombre ? (w < 600 ? 110 : 200) : 14, r: 14, t: 8, b: 30 }, W = w - m.l - m.r, sep = 14, alto = (h - m.t - m.b - sep * (bs.length - 1)) / bs.length, X = l => m.l + (l - 380) / 400 * W;
    g.clearRect(0, 0, w, h);
    bs.forEach((b, k) => { const y = m.t + k * (alto + sep);
      if (conNombre) { g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `700 ${w < 600 ? 11 : 13.5}px Manrope, system-ui, sans-serif`; g.fillStyle = b.col || '#dfe7f5'; g.fillText(b.nombre, m.l - 12, y + alto / 2 - (b.sub ? 8 : 0)); if (b.sub) { g.font = '500 11px Manrope, system-ui, sans-serif'; g.fillStyle = '#a1acc3'; g.fillText(b.sub, m.l - 12, y + alto / 2 + 9) } }
      g.fillStyle = '#020203'; g.fillRect(m.l, y, W, alto);
      const vv = (conRealce() ? realzar(b.v) : b.v.map(x => Math.pow(x, .55))).map(x => x * (b.fade ?? 1));
      for (let i = 0; i < 800; i++) { const v = vv[i]; if (v < .006) continue; const [r, gg, bb] = rgb(380 + i / 2); g.fillStyle = `rgba(${r * 255 | 0},${gg * 255 | 0},${bb * 255 | 0},${Math.min(1, v)})`; g.fillRect(m.l + i / 800 * W, y, W / 800 + .6, alto) }
      g.strokeStyle = '#3c4960'; g.lineWidth = 1; g.strokeRect(m.l + .5, y + .5, W - 1, alto - 1) });
    // en la comparación, guías que unen cada línea brillante con su línea oscura
    if (bs.length === 2 && estado.pestana !== 'fuentes') { g.strokeStyle = 'rgba(241,243,252,.75)'; g.setLineDash([3, 3]); g.lineWidth = 1; for (const [l] of D.GASES[estado.gas].lineas) { g.beginPath(); g.moveTo(X(l), m.t + alto - 4); g.lineTo(X(l), m.t + alto + sep + 4); g.stroke() } g.setLineDash([]) }
    if (estado.pestana === 'fuentes' && estado.fraun && [estado.fuente, estado.fuenteB].includes('sol')) { g.fillStyle = ACC; for (const l of D.FRAUNHOFER) if (l <= 780) g.fillRect(X(l) - .5, m.t - 6, 1, 5) }
    if (conRealce()) { g.font = '700 10.5px JetBrains Mono, monospace'; const t = 'CONTRASTE REALZADO · ESPECTRO CALCULADO', tw = g.measureText(t).width + 12; g.fillStyle = '#0b141ce6'; g.fillRect(w - m.r - tw - 4, m.t + 4, tw, 17); g.fillStyle = ACC; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, w - m.r - tw + 2, m.t + 13) }
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.font = MONO; g.fillStyle = '#a1acc3';
    for (let l = 400; l <= 750; l += 50) { g.fillText(l, X(l), h - 12); g.fillRect(X(l), h - m.b + 2, 1, 5) } g.textAlign = 'right'; g.fillText('nm', w - m.r, h - 12);
  }
  
  // ---------- fotones detectados (vista complementaria) ----------
  function pintarGrafica() {
    const [g, w, h] = lienzo($('graf')), m = { l: 56, r: 14, t: 10, b: 28 }, W = w - m.l - m.r, H = h - m.t - m.b, comp = estado.pestana === 'fuentes' && estado.fuenteB;
    g.clearRect(0, 0, w, h);
    const datos = comp ? medidoNorm() : estado.hist, mx = comp ? 1.08 : Math.max(10, ...estado.hist) * 1.1, X = l => m.l + (l - 380) / 400 * W, Y = v => m.t + H - v / mx * H;
    g.strokeStyle = 'rgba(95,140,165,.16)'; g.lineWidth = 1; g.font = MONO; g.fillStyle = '#a1acc3'; g.textAlign = 'center';
    for (let l = 400; l <= 750; l += 50) { g.beginPath(); g.moveTo(X(l), m.t); g.lineTo(X(l), m.t + H); g.stroke(); g.fillText(l, X(l), h - 10) }
    g.textAlign = 'right'; const p = Math.pow(10, Math.floor(Math.log10(mx / 3))), paso = comp ? .25 : mx / p > 15 ? p * 5 : mx / p > 6 ? p * 2 : p;
    for (let v = 0; v <= mx; v += paso) { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + W, Y(v)); g.stroke(); g.fillText(comp ? L.coma(v, 2) : v >= 1000 ? (v / 1000).toLocaleString('es') + ' k' : v, m.l - 6, Y(v) + 4) }
    for (let i = 0; i < 800; i++) { const v = datos[i]; if (!v) continue; g.fillStyle = hex(380 + i / 2); g.globalAlpha = .2; g.fillRect(X(380 + i / 2), Y(v), W / 800 + .5, m.t + H - Y(v)) } g.globalAlpha = 1;
    const traza = (v, col, ancho, raya = []) => { g.strokeStyle = col; g.setLineDash(raya); g.beginPath(); for (let i = 0; i < 800; i++) { const x = X(380 + (i + .5) / 2), y = Y(v[i]); i ? g.lineTo(x, y) : g.moveTo(x, y) } g.globalAlpha = .22; g.lineWidth = ancho + 4; g.stroke(); g.globalAlpha = 1; g.lineWidth = ancho; g.stroke(); g.setLineDash([]) };
    traza(datos, ACC, 1.4);
    if (comp) traza(bandas()[1].v, ACC_B, 1.4, [5, 3]);
    g.save(); g.translate(14, m.t + H / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = '#c4d0e0'; g.fillText(comp ? 'Relativo a su máximo' : 'Fotones por 0,5 nm', 0, 0); g.restore();
    if (estado.cursor) { const l = estado.cursor; g.strokeStyle = '#f1f3fccc'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(l), m.t); g.lineTo(X(l), m.t + H); g.stroke(); g.setLineDash([]);
      $('lect').textContent = `λ = ${L.coma(l, 1)} nm · ${Math.round(estado.hist[Math.min(799, Math.floor((l - 380) * 2))]).toLocaleString('es')} fotones en ese intervalo de 0,5 nm` }
  }
  $('graf').onpointermove = e => { const r = e.target.getBoundingClientRect(), l = 380 + (e.clientX - r.left - 56) / (r.width - 70) * 400; estado.cursor = l >= 380 && l < 780 ? l : null };
  $('graf').onpointerleave = () => { estado.cursor = null; $('lect').textContent = 'Pasa el cursor por la gráfica para leer λ' };
  
  // ---------- lupa: átomos y fotones ampliados (no a escala) ----------
  const MUESTRA_CONT = D.muestreador(D.experimento('continuo'));
  const lupa = (() => {
    // Emisión: al aportar energía los átomos se agitan y chocan; un choque excita un átomo y este suelta un fotón con una λ de su gas.
    // Absorción: llegan fotones de todas las λ; los de las λ del gas que chocan con un átomo desaparecen en él; el resto sigue.
    // Continuo: el filamento caliente emite fotones de todas las λ.
    const cv = $('lupaCv'), g = cv.getContext('2d'), N = cv.width, C = N / 2, RAD = 168;
    let atomos = [], paquetes = [], tP = 0, entra = new Float64Array(60), sale = new Float64Array(60);
    const azar = (a, b) => a + Math.random() * (b - a);
    const bin = l => Math.max(0, Math.min(59, Math.floor((l - 400) / 5)));
    function reiniciar() {
      const p = estado.pestana; atomos = []; paquetes = []; entra.fill(0); sale.fill(0);
      if (p === 'continuo') { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) atomos.push({ x: 60 + i * 64 + (j % 2) * 32, y: 70 + j * 62, x0: 60 + i * 64 + (j % 2) * 32, y0: 70 + j * 62, r: 20, exc: 0, col: null }); return }
      const n = p === 'emision' ? 10 : 6;
      for (let i = 0; i < n; i++) { let x, y; do { x = azar(C - 130, C + 130); y = azar(C - 120, C + 120) } while (atomos.some(a => Math.hypot(a.x - x, a.y - y) < 56)); const ang = azar(0, 7); atomos.push({ x, y, dx: Math.cos(ang), dy: Math.sin(ang), r: 21, exc: 0, carga: 0, col: null, l: 0, estela: [] }) }
    }
    const lineaGas = () => { const ls = D.GASES[estado.gas].lineas, tot = ls.reduce((s, l) => s + l[1], 0); let u = Math.random() * tot; for (const [l, w] of ls) if ((u -= w) <= 0) return l; return ls[0][0] };
    const esLinea = l => D.GASES[estado.gas].lineas.some(([m]) => Math.abs(l - m) < 1.5);
    function emitir(a, l) { const ang = azar(0, Math.PI * 2); paquetes.push({ x: a.x, y: a.y, vx: Math.cos(ang) * 130, vy: Math.sin(ang) * 130, l, vida: 3 }) }
    function paso(dt) {
      const p = estado.pestana;
      if (p === 'continuo') { tP += dt; while (tP > .12) { tP -= .12; emitir(atomos[Math.random() * atomos.length | 0], MUESTRA_CONT(Math.random())) } }
      if (p === 'emision') {
        const v = 8 + 150 * estado.energia;
        for (const a of atomos) {
          a.x += a.dx * v * dt; a.y += a.dy * v * dt;
          const d = Math.hypot(a.x - C, a.y - C); if (d > RAD - a.r) { const nx = (a.x - C) / d, ny = (a.y - C) / d, pr = a.dx * nx + a.dy * ny; if (pr > 0) { a.dx -= 2 * pr * nx; a.dy -= 2 * pr * ny } }
          a.estela.push([a.x, a.y]); if (a.estela.length > 7) a.estela.shift();
        }
        for (let i = 0; i < atomos.length; i++) for (let j = i + 1; j < atomos.length; j++) { // choques elásticos entre átomos
          const A = atomos[i], B = atomos[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d >= A.r + B.r || d === 0) continue;
          const nx = dx / d, ny = dy / d, rel = (A.dx - B.dx) * nx + (A.dy - B.dy) * ny; if (rel <= 0) continue;
          A.dx -= rel * nx; A.dy -= rel * ny; B.dx += rel * nx; B.dy += rel * ny;
          if (Math.random() < Math.pow(estado.energia, 1.3)) { const X = Math.random() < .5 ? A : B; if (!X.carga && !X.exc) { X.carga = azar(.3, .7); X.l = lineaGas(); X.col = hex(X.l) } }
        }
        for (const a of atomos) { const m = Math.hypot(a.dx, a.dy) || 1; a.dx /= m; a.dy /= m; if (a.carga) { a.carga -= dt; if (a.carga <= 0) { a.carga = 0; a.exc = 1; emitir(a, a.l) } } if (a.exc) a.exc = Math.max(0, a.exc - dt * 2.5) }
      }
      if (p === 'absorcion') {
        tP += dt; while (tP > .2) { tP -= .2; const ls = D.GASES[estado.gas].lineas, linea = Math.random() < .35, l = linea ? ls[Math.random() * ls.length | 0][0] : azar(400, 700), obj = linea && Math.random() < .85 ? atomos[Math.random() * atomos.length | 0] : null;
          paquetes.push({ x: -30, y: obj ? obj.y + azar(-8, 8) : azar(C - 150, C + 150), vx: 130, vy: 0, l, vida: 8, entra: true }); entra[bin(l)]++ }
        for (const a of atomos) { a.x += a.dx * 6 * dt; a.y += a.dy * 6 * dt; if (Math.abs(a.x - C) > 135) a.dx *= -1; if (Math.abs(a.y - C) > 125) a.dy *= -1; if (a.exc) a.exc = Math.max(0, a.exc - dt * .9) }
        for (const q of paquetes) if (q.entra && !q.cae) for (const a of atomos) if (Math.hypot(q.x - a.x, q.y - a.y) < a.r + 6 && esLinea(q.l)) { q.cae = a; q.t = 0; a.exc = 1; a.col = hex(q.l); break }
        for (const q of paquetes) if (q.cae) { q.t += dt; q.x += (q.cae.x - q.x) * Math.min(1, dt * 12); q.y += (q.cae.y - q.y) * Math.min(1, dt * 12); if (q.t > .25) q.vida = 0 }
      }
      for (const q of paquetes) if (!q.cae) { q.x += q.vx * dt; q.y += q.vy * dt; q.vida -= dt; if (q.entra && q.x > N - 40 && !q.contado) { q.contado = true; sale[bin(q.l)]++ } }
      paquetes = paquetes.filter(q => q.vida > 0 && q.x > -40 && q.x < N + 40 && q.y > -40 && q.y < N + 40);
    }
    function dibujarAtomo(a) {
      if (a.estela?.length > 2 && estado.energia > .25) { g.strokeStyle = 'rgba(159,178,207,.22)'; g.lineWidth = a.r * .9; g.lineCap = 'round'; g.beginPath(); a.estela.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() }
      const c = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r * 1.6);
      c.addColorStop(0, '#e8eef8'); c.addColorStop(.16, '#9fb2cf'); c.addColorStop(.55, 'rgba(110,135,175,.35)'); c.addColorStop(1, 'rgba(110,135,175,0)');
      g.fillStyle = c; g.beginPath(); g.arc(a.x, a.y, a.r * 1.6, 0, 7); g.fill();
      if (a.carga) { const h = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r * 2); h.addColorStop(0, 'rgba(255,255,255,.75)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.beginPath(); g.arc(a.x, a.y, a.r * 2, 0, 7); g.fill() } // ha recibido energía
      if (a.exc) { const h = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r * 2.6); h.addColorStop(0, a.col + 'ff'); h.addColorStop(.35, a.col + '88'); h.addColorStop(1, a.col + '00'); g.globalAlpha = Math.min(1, a.exc * 1.1); g.fillStyle = h; g.beginPath(); g.arc(a.x, a.y, a.r * 2.6, 0, 7); g.fill(); g.globalAlpha = 1 }
    }
    function dibujarPaquete(q) { // λ dibujada proporcional a la real: el rojo se ve más largo que el violeta
      const esc = q.cae ? Math.max(0, 1 - q.t / .25) : 1; if (esc <= 0) return;
      const lw = q.l / 32, ang = Math.atan2(q.vy, q.vx), largo = lw * 4.5 * esc; g.save(); g.translate(q.x, q.y); g.rotate(ang);
      g.strokeStyle = hex(q.l); g.shadowColor = hex(q.l); g.shadowBlur = 10; g.lineWidth = 2.6; g.globalAlpha = esc; g.beginPath();
      for (let x = -largo; x <= largo; x += 1) { const env = Math.exp(-0.5 * (x / (largo * .45 || 1)) ** 2), y = Math.sin(x / lw * Math.PI * 2) * 9 * env * esc; x === -largo ? g.moveTo(x, y) : g.lineTo(x, y) } g.stroke(); g.restore();
    }
    function bandaSalida() { // lo que sigue hacia delante: brillo = fotones que salen / fotones que entran, por color
      const w = 220, h = 14, x0 = C - w / 2, y0 = N - 128; g.fillStyle = 'rgba(8,10,14,.85)'; g.beginPath(); g.roundRect(x0 - 8, y0 - 20, w + 16, h + 28, 8); g.fill();
      for (let i = 0; i < 60; i++) { const t = entra[i] > 2 ? Math.min(1, sale[i] / entra[i] * 1.15) : 0; const [r, gg, b] = rgb(402.5 + i * 5); g.fillStyle = `rgba(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0},${t})`; g.fillRect(x0 + i * w / 60, y0, w / 60 + .5, h) }
      g.strokeStyle = '#3c4960'; g.lineWidth = 1; g.strokeRect(x0 + .5, y0 + .5, w - 1, h - 1); g.font = '600 11px JetBrains Mono, monospace'; g.fillStyle = 'rgba(241,243,252,.8)'; g.textAlign = 'center'; g.fillText('lo que sigue adelante', C, y0 - 6);
    }
    function dibujar() {
      const e = estado.pestana, fil = e === 'continuo';
      const f = g.createRadialGradient(C, C, 0, C, C, N / 1.4); f.addColorStop(0, fil ? '#2a1608' : e === 'emision' ? '#14100c' : '#0c1016'); f.addColorStop(1, '#040506'); g.fillStyle = f; g.fillRect(0, 0, N, N);
      if (fil) { g.fillStyle = 'rgba(255,140,40,.10)'; g.fillRect(0, 0, N, N) }
      for (const a of atomos) dibujarAtomo(a);
      for (const q of paquetes) dibujarPaquete(q);
      const v = g.createRadialGradient(C, C, N * .38, C, C, N * .5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = v; g.fillRect(0, 0, N, N);
      const brillo = g.createLinearGradient(0, 0, N, N); brillo.addColorStop(0, 'rgba(255,255,255,.10)'); brillo.addColorStop(.35, 'rgba(255,255,255,0)'); g.fillStyle = brillo; g.beginPath(); g.ellipse(N * .36, N * .3, N * .3, N * .17, -.6, 0, 7); g.fill();
      const rot = { absorcion: 'absorbe solo sus λ', emision: estado.energia < .02 ? 'sin energía, sin luz' : 'chocan y emiten sus λ', continuo: 'todas las λ' }[e] || '';
      g.font = '600 15px JetBrains Mono, monospace'; g.textAlign = 'center'; const tw = g.measureText(rot).width + 22; g.fillStyle = 'rgba(8,10,14,.82)'; g.beginPath(); g.roundRect(C - tw / 2, N - 82, tw, 28, 14); g.fill(); g.fillStyle = 'rgba(241,243,252,.85)'; g.fillText(rot, C, N - 62);
    }
    return { reiniciar, cuadro(dt) { if (!$('lupa').hidden) { paso(dt); dibujar() } } };
  })();
  
  // ---------- bucle de la interfaz ----------
  let tPint = 0, hilo = 0;
  function bucle(ahora) {
    hilo = requestAnimationFrame(bucle);
    const dt = estado.dtSim;
    const n = Math.round(dt * 6000 * (estado.pestana === 'emision' ? estado.energia : 1) + Math.random() - .5);
    for (let i = 0; i < n; i++) { const l = muestrear(Math.random()); estado.hist[Math.min(799, Math.floor((l - 380) * 2))]++ } estado.total += Math.max(0, n);
    lupa.cuadro(dt);
    if (ahora - tPint > 90) { tPint = ahora; pintarTira(); pintarGrafica(); $('cuenta').textContent = estado.total.toLocaleString('es') }
    guia(); rotulos();
  }
  function rotulos() { for (const r of escena.etiquetas()) { const el = $('rotulos').querySelector(`[data-id=${r.id}]`); el.hidden = !r.vis; el.style.left = r.xy[0] + 'px'; el.style.top = r.xy[1] + 'px' } }
  function guia() { // línea que une la lupa con el punto del banco que amplía
    const cv = $('guia'), r = cv.getBoundingClientRect(); if (cv.width !== Math.round(r.width)) { cv.width = r.width; cv.height = r.height }
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); if ($('lupa').hidden) return;
    const lr = $('lupaCv').getBoundingClientRect(), cx = lr.left - r.left + lr.width / 2, cy = lr.top - r.top + lr.height / 2, R = lr.width / 2 + 5;
    const [px, py] = escena.puntoLupa(), a = Math.atan2(py - cy, px - cx);
    g.strokeStyle = 'rgba(54,226,232,.6)'; g.setLineDash([4, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(px, py, 14, 0, 7); g.stroke();
  }
  
  // ---------- contrato con la página (docs/api-espectro-practicas.md) ----------
  const CLAVES = ['pestana', 'gasEm', 'gasAbs', 'energia', 'fuente', 'fuenteB', 'comparar', 'realce', 'fraun', 'pausa', 'velocidad'];
  const oyentes = new Set();
  const getState = () => { const s = {}; for (const k of CLAVES) s[k] = estado[k]; s.fotones = estado.total; return s };
  function emitir(origen) { const e = { origen, estado: getState() }; for (const fn of [...oyentes]) try { fn(e) } catch (err) { console.error(err) } }
  function validar(k, v) {
    if (k === 'pestana') return ['continuo', 'emision', 'absorcion', 'fuentes'].includes(v);
    if (k === 'gasEm') return v in D.GASES; if (k === 'gasAbs') return v in D.GASES && !!D.GASES[v].absorbe;
    if (k === 'fuente') return v in D.FUENTES; if (k === 'fuenteB') return v === '' || v in D.FUENTES;
    if (k === 'energia') return Number.isFinite(v) && v >= 0 && v <= 1; if (k === 'velocidad') return Number.isFinite(v) && v > 0 && v <= 4;
    return typeof v === 'boolean';
  }
  function setState(cambios = {}) {
    let toca = false;
    for (const [k, v] of Object.entries(cambios)) { if (!CLAVES.includes(k)) continue; if (!validar(k, v)) { console.warn('espectro: valor no válido', k, v); continue } if (estado[k] !== v) { estado[k] = v; toca = true } }
    if (!D.GASES[estado.gasEm].absorbe && estado.pestana === 'emision') estado.comparar = false;
    $('energia').value = estado.energia; $('energiaO').value = Math.round(estado.energia * 100) + ' %'; $('realce').checked = estado.realce; pintarPausa();
    if (![...$('vel').options].some(o => +o.value === estado.velocidad)) $('vel').add(new Option('×' + L.coma(estado.velocidad), estado.velocidad)); $('vel').value = String(estado.velocidad);
    if (toca) cambiar(); emitir('api');
  }
  // Bloqueo de controles por clave de estado (la práctica guiada puede fijar parte del montaje).
  const CONTROLES = { pestana: () => [...$('exp').querySelectorAll('button')], gasEm: () => [$('gas')], gasAbs: () => [$('gas')], energia: () => [$('energia')], fuente: () => [$('fuente')], fuenteB: () => [$('fuenteB')], comparar: () => [$('comparar')], realce: () => [$('realce')], fraun: () => [$('fraun')], pausa: () => [$('pausa'), $('paso')], velocidad: () => [$('vel')] };
  let bloqueados = [];
  function configurarApi({ bloquear = [] } = {}) { for (const el of bloqueados) el.disabled = false; bloqueados = bloquear.flatMap(k => CONTROLES[k]?.() || []); for (const el of bloqueados) el.disabled = true; cambiar() }
  const alRedimensionar = () => pintarReglaEM();
  addEventListener('resize', alRedimensionar); pintarReglaEM();
  cambiar(); hilo = requestAnimationFrame(bucle);
  let vivo = true;
  return {
    listo: () => Promise.resolve(),
    getState, setState, configurar: configurarApi,
    on: (tipo, fn) => { if (tipo === 'change') oyentes.add(fn) }, off: (tipo, fn) => { if (tipo === 'change') oyentes.delete(fn) },
    desmontar() { if (!vivo) return; vivo = false; cancelAnimationFrame(hilo); removeEventListener('resize', alRedimensionar); oyentes.clear(); escena.destruir(); host.replaceChildren() }
  };
  
}
