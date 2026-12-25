// MTA LAB · 1.1 · Espectro · MAQUETA: interfaz, espectrómetro y lupa (propuesta visual).
import * as L from '../../comun/luz.js';
import * as D from './datos.js';
import { crearEscena } from './escena.js';

const $ = id => document.getElementById(id);
const hex = l => L.colorLambda(l * 1e-9).hex, rgb = l => L.colorLambda(l * 1e-9).rgb;
const q = new URLSearchParams(location.search);
const estado = { experimento: q.get('e') || 'continuo', gas: q.get('g') || 'sodio', energia: .8, velocidad: 1, pausa: false, paso: 0, dtSim: 0, hist: new Float64Array(800), total: 0, cursor: null };
const NOMBRES = { continuo: 'Continuo · bombilla incandescente', emision: 'Emisión', absorcion: 'Absorción · luz blanca a través de sodio frío', fluorescente: 'Fuentes reales · tubo fluorescente', sol: 'El Sol · líneas de Fraunhofer' };

// La escena 3D solo sabe dibujar continuo, emisión y absorción; las otras dos fuentes usan el banco del continuo.
const expEscena = () => ['fluorescente', 'sol'].includes(estado.experimento) ? 'continuo' : estado.experimento;
const proxy = new Proxy(estado, { get: (o, k) => k === 'experimento' ? expEscena() : o[k], set: (o, k, v) => (o[k] = v, true) });
const escena = crearEscena($('vista'), proxy, () => {});

let muestrear;
function cambiar() {
  muestrear = D.muestreador(D.distribucion(estado.experimento, estado.gas));
  estado.hist.fill(0); estado.total = 0; escena.preparar();
  document.querySelectorAll('#exp button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === estado.experimento));
  document.querySelectorAll('#gas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === estado.gas));
  $('bGas').hidden = estado.experimento !== 'emision';
  $('modoTxt').textContent = estado.experimento === 'emision' ? 'Emisión · ' + D.LINEAS[estado.gas].nombre.toLowerCase() : NOMBRES[estado.experimento];
  $('lupaTxt').textContent = { continuo: 'Filamento caliente', emision: 'Interior del tubo de ' + D.LINEAS[estado.gas].nombre.toLowerCase(), absorcion: 'Interior de la celda de sodio', fluorescente: 'Filamento caliente', sol: 'Superficie del Sol' }[estado.experimento];
  lupa.reiniciar();
}
$('exp').onclick = e => { const b = e.target.closest('button'); if (b) { estado.experimento = b.dataset.e; cambiar() } };
$('gas').onclick = e => { const b = e.target.closest('button'); if (b) { estado.gas = b.dataset.g; cambiar() } };
$('energia').oninput = e => { estado.energia = +e.target.value; $('energiaO').value = Math.round(estado.energia * 100) + ' %' };
$('vel').onchange = e => estado.velocidad = +e.target.value;
$('pausa').onclick = () => { estado.pausa = !estado.pausa; $('pausa').textContent = estado.pausa ? '▶' : '❚❚' };
$('paso').onclick = () => { estado.pausa = true; $('pausa').textContent = '▶'; estado.paso = .12 };
$('cero').onclick = () => { estado.hist.fill(0); estado.total = 0 };
$('lupaOn').onchange = e => $('lupa').hidden = !e.target.checked;
$('vistas').onclick = e => { const b = e.target.closest('button'); if (!b) return; escena.vista(b.dataset.v); document.querySelectorAll('#vistas button').forEach(x => x.setAttribute('aria-pressed', x === b)) };

// ---------- espectrómetro ----------
function lienzo(cv) { const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * k)) { cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k) } const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return [g, r.width, r.height] }
function pintarTira() {
  const [g, w, h] = lienzo($('tira')), mx = Math.max(1, ...estado.hist); g.fillStyle = '#050506'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 800; i++) { const k = estado.hist[i] / mx; if (k < .01) continue; const [r, gg, b] = rgb(380 + i / 2); g.fillStyle = `rgba(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0},${k})`; g.fillRect(i / 800 * w, 0, w / 800 + .6, h) }
}
function pintarGrafica() {
  const [g, w, h] = lienzo($('graf')), m = { l: 52, r: 12, t: 12, b: 24 }, W = w - m.l - m.r, H = h - m.t - m.b;
  g.fillStyle = '#0e100f'; g.fillRect(0, 0, w, h);
  const mx = Math.max(10, ...estado.hist) * 1.08, X = l => m.l + (l - 380) / 400 * W, Y = v => m.t + H - v / mx * H;
  g.strokeStyle = '#2a2a24'; g.lineWidth = 1; g.font = '11px JetBrains Mono, monospace'; g.fillStyle = '#8f8572'; g.textAlign = 'center';
  for (let l = 400; l <= 750; l += 50) { g.beginPath(); g.moveTo(X(l), m.t); g.lineTo(X(l), m.t + H); g.stroke(); g.fillText(l, X(l), h - 7) }
  g.textAlign = 'right'; const paso = Math.pow(10, Math.floor(Math.log10(mx / 3))), pasoB = mx / paso > 15 ? paso * 5 : mx / paso > 6 ? paso * 2 : paso;
  for (let v = 0; v <= mx; v += pasoB) { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + W, Y(v)); g.stroke(); g.fillText(v >= 1000 ? (v / 1000).toLocaleString('es') + ' k' : v, m.l - 6, Y(v) + 4) }
  for (let i = 0; i < 800; i++) { const v = estado.hist[i]; if (!v) continue; g.fillStyle = hex(380 + i / 2); g.globalAlpha = .9; g.fillRect(X(380 + i / 2), Y(v), W / 800 + .5, m.t + H - Y(v)) } g.globalAlpha = 1;
  g.save(); g.translate(13, m.t + H / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = '#b8a88e'; g.fillText('Fotones detectados', 0, 0); g.restore();
  g.textAlign = 'right'; g.fillStyle = '#8f8572'; g.fillText('λ (nm)', w - m.r, m.t + 10);
  if (estado.experimento === 'sol') { g.textAlign = 'center'; g.font = '600 10.5px JetBrains Mono, monospace'; for (const [n, l] of D.FRAUNHOFER) { if (n === 'D₁') continue; g.fillStyle = '#f3e2c8cc'; g.fillText(n === 'D₂' ? 'D' : n, X(l), m.t + 9) } }
  if (estado.cursor) { const l = estado.cursor; g.strokeStyle = '#ff8a2a'; g.beginPath(); g.moveTo(X(l), m.t); g.lineTo(X(l), m.t + H); g.stroke(); $('lect').textContent = `λ = ${L.coma(l, 1)} nm · ${Math.round(estado.hist[Math.min(799, Math.floor((l - 380) * 2))]).toLocaleString('es')} fotones en ese intervalo de 0,5 nm` }
}
$('graf').onpointermove = e => { const r = e.target.getBoundingClientRect(), l = 380 + (e.clientX - r.left - 52) / (r.width - 64) * 400; estado.cursor = l >= 380 && l < 780 ? l : null };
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
let ultimo = performance.now(), tPint = 0;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  const dt = estado.dtSim; ultimo = ahora;
  // el detector recibe muchos más fotones de los que se dibujan: se acumulan a ~1500 por segundo de simulación
  const n = Math.round(dt * 6000 * (estado.experimento === 'emision' ? estado.energia : 1) + Math.random() - .5);
  for (let i = 0; i < n; i++) { const l = muestrear(Math.random()); estado.hist[Math.min(799, Math.floor((l - 380) * 2))]++ } estado.total += Math.max(0, n);
  lupa.cuadro(dt * 1.0);
  if (ahora - tPint > 90) { tPint = ahora; pintarTira(); pintarGrafica(); $('cuenta').textContent = estado.total.toLocaleString('es') }
  guia();
}
function guia() { // línea que une la lupa con el punto del banco que amplía
  const cv = $('guia'), r = cv.getBoundingClientRect(); if (cv.width !== r.width) { cv.width = r.width; cv.height = r.height }
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); if ($('lupa').hidden) return;
  const lr = $('lupaCv').getBoundingClientRect(), cx = lr.left - r.left + lr.width / 2, cy = lr.top - r.top + lr.height / 2, R = lr.width / 2 + 4;
  const [px, py] = escena.puntoLupa(), a = Math.atan2(py - cy, px - cx);
  g.strokeStyle = 'rgba(241,243,252,.55)'; g.setLineDash([4, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.arc(px, py, 14, 0, 7); g.stroke();
}
cambiar(); if (q.get('n')) { for (let i = 0; i < +q.get('n'); i++) estado.hist[Math.min(799, Math.floor((muestrear(Math.random()) - 380) * 2))]++; estado.total = +q.get('n') } requestAnimationFrame(bucle);
window.__maqueta = { estado, escena, cambiar };
