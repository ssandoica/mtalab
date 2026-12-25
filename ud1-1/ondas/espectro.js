// MTA LAB · 1.1 · Laboratorio 01 · regla del espectro electromagnético (Claude).
// Escala logarítmica de 1 pm a 10 km con las regiones, y debajo el visible ampliado (380–780 nm) en escala lineal.
// Pulsar o arrastrar en cualquiera de las dos franjas cambia la longitud de onda.
import * as O from './fisica.js';
import * as L from '../comun/luz.js';

const LOG0 = Math.log10(O.LAMBDA_MIN), LOG1 = Math.log10(O.LAMBDA_MAX);
const TONOS = { gamma: '#5b3f8a', x: '#4a4f9a', uv: '#6a4cc0', visible: '#ffffff', ir: '#8a3a2a', micro: '#6a5a2a', radio: '#3c5a3a' };

export function crearEspectro(cont, { alElegir }) {
  cont.innerHTML = '<canvas class="on-esp" aria-label="Espectro electromagnético. Pulsa para elegir una longitud de onda." role="slider" tabindex="0"></canvas>';
  const lienzo = cont.firstElementChild, g = lienzo.getContext('2d'); let w = 0, h = 0, dpr = 1, actual = 532e-9, arrastre = false;
  const medir = () => { const r = lienzo.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr); dibujar(actual) };
  const pad = 10, alto1 = 26, y1 = 16, y2 = y1 + alto1 + 22, alto2 = 16;
  const xLog = l => pad + (Math.log10(l) - LOG0) / (LOG1 - LOG0) * (w - 2 * pad), lDeXLog = x => 10 ** (LOG0 + (x - pad) / (w - 2 * pad) * (LOG1 - LOG0));
  const xVis = l => pad + (l - L.VISIBLE.min) / (L.VISIBLE.max - L.VISIBLE.min) * (w - 2 * pad), lDeXVis = x => L.VISIBLE.min + (x - pad) / (w - 2 * pad) * (L.VISIBLE.max - L.VISIBLE.min);
  function elegir(e) {
    const r = lienzo.getBoundingClientRect(), x = Math.min(w - pad, Math.max(pad, e.clientX - r.left)), y = e.clientY - r.top;
    alElegir(y > y2 - 8 ? lDeXVis(x) : lDeXLog(x));
  }
  lienzo.addEventListener('pointerdown', e => { arrastre = true; lienzo.setPointerCapture(e.pointerId); elegir(e) });
  lienzo.addEventListener('pointermove', e => { if (arrastre) elegir(e) });
  lienzo.addEventListener('pointerup', () => { arrastre = false }); lienzo.addEventListener('pointercancel', () => { arrastre = false });
  lienzo.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
    const s = e.key === 'ArrowLeft' ? -1 : 1;
    alElegir(L.esVisible(actual) && !e.shiftKey ? Math.min(L.VISIBLE.max, Math.max(L.VISIBLE.min, actual + s * 5e-9)) : actual * 10 ** (s * 0.1));
  });
  function dibujar(lambda) {
    actual = lambda; if (!w) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.font = '10px "JetBrains Mono", monospace'; g.textBaseline = 'middle';
    for (const r of L.REGIONES) {
      const a = xLog(Math.max(O.LAMBDA_MIN, r.min || O.LAMBDA_MIN)), b = xLog(Math.min(O.LAMBDA_MAX, r.max));
      if (r.id === 'visible') { const gr = g.createLinearGradient(a, 0, b, 0); for (let k = 0; k <= 8; k++) gr.addColorStop(k / 8, L.colorLambda(L.VISIBLE.min + k / 8 * (L.VISIBLE.max - L.VISIBLE.min)).hex); g.fillStyle = gr }
      else g.fillStyle = TONOS[r.id];
      g.fillRect(a, y1, Math.max(1, b - a), alto1);
      if (r.id !== 'visible' && b - a > 40) { g.fillStyle = 'rgba(255,255,255,.82)'; g.textAlign = 'center'; g.fillText(r.nombre, (a + b) / 2, y1 + alto1 / 2) }
    }
    // Lupa del visible.
    const va = xLog(L.VISIBLE.min), vb = xLog(L.VISIBLE.max); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(va, y1 + alto1); g.lineTo(pad, y2); g.moveTo(vb, y1 + alto1); g.lineTo(w - pad, y2); g.stroke();
    const gr = g.createLinearGradient(pad, 0, w - pad, 0); for (let k = 0; k <= 40; k++) gr.addColorStop(k / 40, L.colorLambda(L.VISIBLE.min + k / 40 * (L.VISIBLE.max - L.VISIBLE.min)).hex);
    g.fillStyle = gr; g.fillRect(pad, y2, w - 2 * pad, alto2);
    g.fillStyle = 'rgba(220,226,236,.75)'; g.textAlign = 'left'; g.fillText('≈ 380 nm', pad, y2 + alto2 + 9); g.textAlign = 'right'; g.fillText('≈ 780 nm', w - pad, y2 + alto2 + 9); g.textAlign = 'center'; g.fillText('luz visible (límites aproximados)', w / 2, y2 + alto2 + 9);
    const estrecho = w < 520; g.textAlign = 'left'; g.fillText(estrecho ? '← λ corta' : '← λ corta · alta frecuencia', pad, 7); g.textAlign = 'right'; g.fillText(estrecho ? 'λ larga →' : 'λ larga · baja frecuencia →', w - pad, 7);
    // Marca de la λ actual.
    const xm = xLog(lambda); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(xm - 5, y1 - 3); g.lineTo(xm + 5, y1 - 3); g.lineTo(xm, y1 + 4); g.fill(); g.fillRect(xm - 1, y1, 2, alto1);
    if (L.esVisible(lambda)) { const xv = xVis(lambda); g.fillRect(xv - 1.5, y2 - 3, 3, alto2 + 6) }
    lienzo.setAttribute('aria-valuetext', `${L.conPrefijo(lambda, 'm')}, ${L.region(lambda).nombre}`);
  }
  const ro = new ResizeObserver(medir); ro.observe(lienzo); medir();
  return { dibujar, destruir() { ro.disconnect() } };
}
