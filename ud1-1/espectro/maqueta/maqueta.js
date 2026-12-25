// MTA LAB · 1.1 · Espectro · MAQUETA: interfaz, instrumentos de medida y lupa (propuesta visual).
import * as L from '../../comun/luz.js';
import * as D from './datos.js';
import { crearEscena } from './escena.js';

const $ = id => document.getElementById(id);
const hex = l => L.colorLambda(l * 1e-9).hex, rgb = l => L.colorLambda(l * 1e-9).rgb;
const ACC = '#36e2e8';
const q = new URLSearchParams(location.search);
// pestaña: continuo · emision · absorcion · fuentes · sol. experimento: la distribución que llega al detector.
const estado = { pestana: q.get('e') || 'continuo', fuente: q.get('f') || 'continuo', experimento: 'continuo', gas: q.get('g') || 'sodio', energia: .8, velocidad: 1, pausa: false, paso: 0, dtSim: 0, hist: new Float64Array(800), total: 0, cursor: null };
const expDe = () => estado.pestana === 'fuentes' ? estado.fuente : estado.pestana;

// La escena 3D dibuja continuo, emisión y absorción; fluorescente y Sol usan el banco de la bombilla (pendiente).
const proxy = new Proxy(estado, { get: (o, k) => k === 'experimento' ? (['fluorescente', 'sol'].includes(o.experimento) ? 'continuo' : o.experimento) : o[k], set: (o, k, v) => (o[k] = v, true) });
const escena = crearEscena($('vista'), proxy, () => {});

let muestrear;
function cambiar() {
  estado.experimento = expDe();
  muestrear = D.muestreador(D.distribucion(estado.experimento, estado.gas));
  estado.hist.fill(0); estado.total = 0; escena.preparar();
  document.querySelectorAll('#exp button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === estado.pestana));
  const em = estado.pestana === 'emision';
  $('cGas').hidden = $('cEnergia').hidden = !em; $('cFuente').hidden = estado.pestana !== 'fuentes';
  $('fuenteFija').hidden = estado.pestana === 'fuentes';
  $('fuenteFija').textContent = { continuo: 'Fuente: bombilla incandescente', emision: 'Fuente: tubo de descarga', absorcion: 'Fuente: bombilla incandescente · celda de sodio frío en el haz', sol: 'Fuente: luz del Sol' }[estado.pestana] || '';
  $('lupaTxt').textContent = { continuo: 'Filamento caliente', emision: 'Interior del tubo de ' + D.LINEAS[estado.gas].nombre.toLowerCase(), absorcion: 'Interior de la celda de sodio', fluorescente: 'Filamento caliente', sol: 'Superficie del Sol' }[estado.experimento];
  $('compTxt').textContent = { fuentes: 'bombilla y tubo fluorescente', sol: 'Sol, hidrógeno y sodio' }[estado.pestana] || 'sodio';
  lupa.reiniciar();
}
$('exp').onclick = e => { const b = e.target.closest('button'); if (b) { estado.pestana = b.dataset.e; cambiar() } };
$('gas').onchange = e => { estado.gas = e.target.value; cambiar() };
$('fuente').onchange = e => { estado.fuente = e.target.value; cambiar() };
$('gas').value = estado.gas; $('fuente').value = estado.fuente;
$('energia').oninput = e => { estado.energia = +e.target.value; $('energiaO').value = Math.round(estado.energia * 100) + ' %' };
$('vel').onchange = e => estado.velocidad = +e.target.value;
$('pausa').onclick = () => { estado.pausa = !estado.pausa; $('pausa').textContent = estado.pausa ? '▶' : '❚❚' };
$('paso').onclick = () => { estado.pausa = true; $('pausa').textContent = '▶'; estado.paso = .12 };
$('cero').onclick = () => { estado.hist.fill(0); estado.total = 0 };
$('lupaOn').onchange = e => $('lupa').hidden = !e.target.checked;
$('vistas').onclick = e => { const b = e.target.closest('button'); if (!b) return; escena.vista(b.dataset.v); document.querySelectorAll('#vistas button').forEach(x => x.setAttribute('aria-pressed', x === b)) };

function lienzo(cv) { const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * k)) { cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k) } const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return [g, r.width, r.height] }
const MONO = '11px JetBrains Mono, ui-monospace, monospace';

// ---------- regla del espectro electromagnético (zona A) ----------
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

// ---------- comparación espectral: tiras alineadas en la misma escala de λ ----------
const IDEAL = {};
function ideal(nombre, f) { if (IDEAL[nombre]) return IDEAL[nombre]; const v = []; let m = 0; for (let i = 0; i <= 800; i++) { const x = f(380 + i / 2); v.push(x); m = Math.max(m, x) } return IDEAL[nombre] = v.map(x => x / m) }
function filas() {
  const medida = { nombre: 'Medida', v: (() => { const m = Math.max(1, ...estado.hist); return Array.from(estado.hist, x => x / m) })() };
  if (estado.pestana === 'fuentes') return [medida, { nombre: 'Bombilla', v: ideal('bombilla', D.distribucion('continuo')) }, { nombre: 'Fluorescente', v: ideal('fluo', D.distribucion('fluorescente')) }];
  if (estado.pestana === 'sol') return [medida, { nombre: 'Emisión H', v: ideal('emH', D.distribucion('emision', 'hidrogeno')) }, { nombre: 'Emisión Na', v: ideal('emNa', D.distribucion('emision', 'sodio')) }];
  return [medida, { nombre: 'Emisión Na', v: ideal('emNa', D.distribucion('emision', 'sodio')) }, { nombre: 'Absorción Na', v: ideal('absNa', D.distribucion('absorcion')) }];
}
const MARCAS = () => estado.pestana === 'sol' ? [656.281, 589.3, 486.134] : estado.pestana === 'fuentes' ? [] : [589.3];
function pintarComparacion() {
  const [g, w, h] = lienzo($('comp')), m = { l: 92, r: 10, t: 6, b: 34 }, W = w - m.l - m.r, filasV = filas(), alto = (h - m.t - m.b - 8 * (filasV.length - 1)) / filasV.length, X = l => m.l + (l - 380) / 400 * W;
  g.clearRect(0, 0, w, h); g.font = '600 12.5px Manrope, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
  filasV.forEach((f, k) => { const y = m.t + k * (alto + 8);
    g.fillStyle = k === 0 ? ACC : '#dfe7f5'; g.fillText(f.nombre, m.l - 10, y + alto / 2);
    g.fillStyle = '#030405'; g.fillRect(m.l, y, W, alto);
    for (let i = 0; i < 800; i++) { const v = f.v[i]; if (v < .01) continue; const [r, gg, b] = rgb(380 + i / 2); g.fillStyle = `rgba(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0},${Math.min(1, v)})`; g.fillRect(m.l + i / 800 * W, y, W / 800 + .6, alto) }
    g.strokeStyle = '#3c4960'; g.strokeRect(m.l + .5, y + .5, W - 1, alto - 1) });
  g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.font = MONO; g.fillStyle = '#a1acc3';
  for (let l = 380; l <= 780; l += 40) { if (MARCAS().some(k => Math.abs(k - l) < 14)) continue; g.fillText(l, X(l), h - 18); g.fillRect(X(l), h - m.b + 2, 1, 4) }
  g.fillText('Longitud de onda (nm)', m.l + W / 2, h - 3);
  for (const l of MARCAS()) { g.strokeStyle = '#f1f3fccc'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(l), m.t - 2); g.lineTo(X(l), h - m.b); g.stroke(); g.setLineDash([]); pastilla(g, X(l), h - 22, String(Math.round(l))) }
}
function pastilla(g, x, y, t) { g.font = '700 11px JetBrains Mono, monospace'; const tw = g.measureText(t).width + 10; g.fillStyle = '#0b141c'; g.strokeStyle = ACC; g.lineWidth = 1.3; g.beginPath(); g.roundRect(x - tw / 2, y - 9, tw, 17, 4); g.fill(); g.stroke(); g.fillStyle = ACC; g.textAlign = 'center'; g.fillText(t, x, y + 4) }

// ---------- fotones detectados: traza de osciloscopio ----------
function pintarGrafica() {
  const [g, w, h] = lienzo($('graf')), m = { l: 56, r: 12, t: 10, b: 34 }, W = w - m.l - m.r, H = h - m.t - m.b;
  g.clearRect(0, 0, w, h);
  const mx = Math.max(10, ...estado.hist) * 1.1, X = l => m.l + (l - 380) / 400 * W, Y = v => m.t + H - v / mx * H;
  g.strokeStyle = 'rgba(95,140,165,.16)'; g.lineWidth = 1; g.font = MONO; g.fillStyle = '#a1acc3'; g.textAlign = 'center';
  for (let l = 380; l <= 780; l += 40) { g.beginPath(); g.moveTo(X(l), m.t); g.lineTo(X(l), m.t + H); g.stroke(); if (!MARCAS().concat(estado.cursor ?? []).some(k => Math.abs(k - l) < 14)) g.fillText(l, X(l), h - 18) }
  g.fillText('Longitud de onda (nm)', m.l + W / 2, h - 3);
  g.textAlign = 'right'; const p = Math.pow(10, Math.floor(Math.log10(mx / 3))), paso = mx / p > 15 ? p * 5 : mx / p > 6 ? p * 2 : p;
  for (let v = 0; v <= mx; v += paso) { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + W, Y(v)); g.stroke(); g.fillText(v >= 1000 ? (v / 1000).toLocaleString('es') + ' k' : v, m.l - 6, Y(v) + 4) }
  // relleno tenue con el color de cada λ y traza turquesa con halo
  for (let i = 0; i < 800; i++) { const v = estado.hist[i]; if (!v) continue; g.fillStyle = hex(380 + i / 2); g.globalAlpha = .22; g.fillRect(X(380 + i / 2), Y(v), W / 800 + .5, m.t + H - Y(v)) } g.globalAlpha = 1;
  const traza = () => { g.beginPath(); for (let i = 0; i < 800; i++) { const x = X(380 + (i + .5) / 2), y = Y(estado.hist[i]); i ? g.lineTo(x, y) : g.moveTo(x, y) } };
  g.strokeStyle = ACC; g.lineJoin = 'round'; g.globalAlpha = .22; g.lineWidth = 5; traza(); g.stroke(); g.globalAlpha = 1; g.lineWidth = 1.4; traza(); g.stroke();
  g.save(); g.translate(14, m.t + H / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = '#c4d0e0'; g.fillText('Fotones por 0,5 nm', 0, 0); g.restore();
  const l = estado.cursor ?? MARCAS()[0];
  if (l) { g.strokeStyle = '#f1f3fccc'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(l), m.t); g.lineTo(X(l), m.t + H); g.stroke(); g.setLineDash([]); pastilla(g, X(l), h - 22, estado.cursor ? L.coma(l, 1) : String(Math.round(l))) }
  if (estado.cursor) $('lect').textContent = `λ = ${L.coma(estado.cursor, 1)} nm · ${Math.round(estado.hist[Math.min(799, Math.floor((estado.cursor - 380) * 2))]).toLocaleString('es')} fotones en ese intervalo de 0,5 nm`;
}
$('graf').onpointermove = e => { const r = e.target.getBoundingClientRect(), l = 380 + (e.clientX - r.left - 56) / (r.width - 68) * 400; estado.cursor = l >= 380 && l < 780 ? l : null };
$('graf').onpointerleave = () => { estado.cursor = null; $('lect').textContent = 'Pasa el cursor por la gráfica para leer λ' };

// ---------- lupa: átomos y fotones ampliados (no a escala) ----------
const MUESTRA_CONT = D.muestreador(D.distribucion('continuo'));
const lupa = (() => {
  const cv = $('lupaCv'), g = cv.getContext('2d'), N = cv.width; let atomos = [], paquetes = [], electrones = [], tE = 0, tP = 0;
  const azar = (a, b) => a + Math.random() * (b - a);
  function reiniciar() {
    const filamento = ['continuo', 'fluorescente'].includes(estado.experimento);
    atomos = []; paquetes = []; electrones = [];
    if (filamento) for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) atomos.push({ x: 60 + i * 64 + (j % 2) * 32, y: 70 + j * 62, x0: 60 + i * 64 + (j % 2) * 32, y0: 70 + j * 62, r: 20, exc: 0, col: null });
    else for (let i = 0; i < 7; i++) atomos.push({ x: azar(90, N - 90), y: azar(90, N - 90), vx: azar(-8, 8), vy: azar(-8, 8), r: 22, exc: 0, col: null, espera: 0 });
  }
  const lineaGas = () => { const ls = D.LINEAS[estado.gas].lineas, tot = ls.reduce((s, l) => s + l[1], 0); let u = Math.random() * tot; for (const [l, w] of ls) if ((u -= w) <= 0) return l; return ls[0][0] };
  function emitir(a, l, dir) { const ang = dir ?? Math.random() * Math.PI * 2; paquetes.push({ x: a.x, y: a.y, vx: Math.cos(ang) * 120, vy: Math.sin(ang) * 120, l, vida: 3.5 }) }
  function paso(dt) {
    const e = estado.experimento;
    if (e === 'absorcion' || e === 'sol') { // luz blanca que entra por la izquierda
      tP += dt; while (tP > .16) { tP -= .16; const l = Math.random() < .3 ? (Math.random() < .67 ? 588.995 : 589.592) : azar(400, 720); paquetes.push({ x: -20, y: azar(40, N - 40), vx: 120, vy: 0, l, vida: 6, entra: true }) }
      for (const p of paquetes) if (p.entra) for (const a of atomos) if (!a.exc && Math.hypot(p.x - a.x, p.y - a.y) < a.r && Math.abs(p.l - 589.3) < 1) { a.exc = 1; a.col = hex(p.l); a.l = p.l; a.espera = .55; p.vida = 0 }
    }
    if (e === 'emision') { // electrones de la descarga que chocan con los átomos y les dan energía
      tE += dt * estado.energia * 6; while (tE > 1) { tE -= 1; electrones.push({ x: -10, y: azar(30, N - 30), vx: 220, vy: azar(-30, 30) }) }
      for (const el of electrones) for (const a of atomos) if (!a.exc && Math.hypot(el.x - a.x, el.y - a.y) < a.r) { a.exc = 1; a.l = lineaGas(); a.col = hex(a.l); a.espera = azar(.35, .9); el.vx *= .55; el.vy = azar(-160, 160) }
    }
    if (['continuo', 'fluorescente'].includes(e)) { tP += dt; while (tP > .12) { tP -= .12; const a = atomos[Math.random() * atomos.length | 0]; emitir(a, MUESTRA_CONT(Math.random())) } }
    for (const a of atomos) {
      if (a.x0 !== undefined) { const t = performance.now() / 1000; a.x = a.x0 + Math.sin(t * 9 + a.y0) * 3; a.y = a.y0 + Math.cos(t * 11 + a.x0) * 3 }
      else { a.x += a.vx * dt; a.y += a.vy * dt; if (a.x < 60 || a.x > N - 60) a.vx *= -1; if (a.y < 60 || a.y > N - 60) a.vy *= -1 }
      if (a.exc && a.espera !== undefined) { a.espera -= dt; if (a.espera <= 0 && a.exc === 1) { emitir(a, a.l); a.exc = .999 } }
      if (a.exc && a.exc < 1) a.exc = Math.max(0, a.exc - dt * 2.5);
    }
    for (const p of paquetes) { p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt }
    for (const el of electrones) { el.x += el.vx * dt; el.y += el.vy * dt }
    paquetes = paquetes.filter(p => p.vida > 0 && p.x > -40 && p.x < N + 40 && p.y > -40 && p.y < N + 40); electrones = electrones.filter(el => el.x < N + 20 && el.y > -20 && el.y < N + 20);
  }
  function dibujarAtomo(a) {
    const c = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r * 1.6);
    c.addColorStop(0, '#e8eef8'); c.addColorStop(.16, '#9fb2cf'); c.addColorStop(.55, 'rgba(110,135,175,.35)'); c.addColorStop(1, 'rgba(110,135,175,0)');
    g.fillStyle = c; g.beginPath(); g.arc(a.x, a.y, a.r * 1.6, 0, 7); g.fill();
    if (a.exc) { const k = a.exc, h = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r * 2.6); h.addColorStop(0, a.col + 'ff'); h.addColorStop(.35, a.col + '88'); h.addColorStop(1, a.col + '00'); g.globalAlpha = Math.min(1, k * 1.1); g.fillStyle = h; g.beginPath(); g.arc(a.x, a.y, a.r * 2.6, 0, 7); g.fill(); g.globalAlpha = 1 }
  }
  function dibujarPaquete(p) { // λ dibujada proporcional a la real: el rojo se ve más largo que el violeta
    const lw = p.l / 32, ang = Math.atan2(p.vy, p.vx), largo = lw * 4.5; g.save(); g.translate(p.x, p.y); g.rotate(ang);
    g.strokeStyle = hex(p.l); g.shadowColor = hex(p.l); g.shadowBlur = 10; g.lineWidth = 2.6; g.beginPath();
    for (let x = -largo; x <= largo; x += 1) { const env = Math.exp(-0.5 * (x / (largo * .45)) ** 2), y = Math.sin(x / lw * Math.PI * 2) * 9 * env; x === -largo ? g.moveTo(x, y) : g.lineTo(x, y) } g.stroke(); g.restore();
  }
  function dibujar() {
    const e = estado.experimento, fil = ['continuo', 'fluorescente'].includes(e);
    const f = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 1.4); f.addColorStop(0, fil ? '#2a1608' : e === 'emision' ? '#14100c' : '#0c1016'); f.addColorStop(1, '#040506'); g.fillStyle = f; g.fillRect(0, 0, N, N);
    if (fil) { g.fillStyle = 'rgba(255,140,40,.10)'; g.fillRect(0, 0, N, N) }
    for (const a of atomos) dibujarAtomo(a);
    g.fillStyle = '#7fe3ff'; g.shadowColor = '#7fe3ff'; g.shadowBlur = 8; for (const el of electrones) { g.beginPath(); g.arc(el.x, el.y, 4, 0, 7); g.fill() } g.shadowBlur = 0;
    for (const p of paquetes) dibujarPaquete(p);
    const v = g.createRadialGradient(N / 2, N / 2, N * .38, N / 2, N / 2, N * .5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = v; g.fillRect(0, 0, N, N);
    const brillo = g.createLinearGradient(0, 0, N, N); brillo.addColorStop(0, 'rgba(255,255,255,.10)'); brillo.addColorStop(.35, 'rgba(255,255,255,0)'); g.fillStyle = brillo; g.beginPath(); g.ellipse(N * .36, N * .3, N * .3, N * .17, -.6, 0, 7); g.fill();
    g.font = '600 17px JetBrains Mono, monospace'; g.fillStyle = 'rgba(241,243,252,.8)'; g.textAlign = 'center';
    const rot = { absorcion: 'el sodio atrapa el amarillo', emision: estado.energia < .02 ? 'sin energía no hay luz' : 'choque → excitado → fotón', continuo: 'fotones de todas las λ', fluorescente: 'fotones de todas las λ', sol: 'el gas frío atrapa algunas λ' }[e];
    g.font = '600 15px JetBrains Mono, monospace'; const tw = g.measureText(rot).width + 22; g.fillStyle = 'rgba(8,10,14,.82)'; g.beginPath(); g.roundRect(N / 2 - tw / 2, N - 82, tw, 28, 14); g.fill(); g.fillStyle = 'rgba(241,243,252,.85)'; g.fillText(rot, N / 2, N - 62);
  }
  return { reiniciar, cuadro(dt) { if (!$('lupa').hidden) { paso(dt); dibujar() } } };
})();


// ---------- bucle de la interfaz ----------
let tPint = 0;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  const dt = estado.dtSim;
  // el detector recibe muchos más fotones de los que se dibujan: se acumulan ~6000 por segundo de simulación
  const n = Math.round(dt * 6000 * (estado.experimento === 'emision' ? estado.energia : 1) + Math.random() - .5);
  for (let i = 0; i < n; i++) { const l = muestrear(Math.random()); estado.hist[Math.min(799, Math.floor((l - 380) * 2))]++ } estado.total += Math.max(0, n);
  lupa.cuadro(dt);
  if (ahora - tPint > 90) { tPint = ahora; pintarComparacion(); pintarGrafica(); $('cuenta').textContent = estado.total.toLocaleString('es') }
  guia();
}
function guia() { // línea que une la lupa con el punto del banco que amplía
  const cv = $('guia'), r = cv.getBoundingClientRect(); if (cv.width !== Math.round(r.width)) { cv.width = r.width; cv.height = r.height }
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); if ($('lupa').hidden) return;
  const lr = $('lupaCv').getBoundingClientRect(), cx = lr.left - r.left + lr.width / 2, cy = lr.top - r.top + lr.height / 2, R = lr.width / 2 + 5;
  const [px, py] = escena.puntoLupa(), a = Math.atan2(py - cy, px - cx);
  g.strokeStyle = 'rgba(54,226,232,.6)'; g.setLineDash([4, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.arc(px, py, 14, 0, 7); g.stroke();
}
addEventListener('resize', pintarReglaEM); pintarReglaEM();
cambiar(); if (q.get('n')) { for (let i = 0; i < +q.get('n'); i++) estado.hist[Math.min(799, Math.floor((muestrear(Math.random()) - 380) * 2))]++; estado.total = +q.get('n') }
requestAnimationFrame(bucle);
window.__maqueta = { estado, escena, cambiar };
