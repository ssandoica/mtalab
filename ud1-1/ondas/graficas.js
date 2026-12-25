// MTA LAB · 1.1 · Laboratorio 01 · gráficas 2D sincronizadas con el visor (Claude).
// E(x) en el instante actual con la regla, y E(t) en la sonda con el cronómetro. Lienzos 2D, sin librerías.
import * as O from './fisica.js';
import * as L from '../comun/luz.js';

const css = (el, v, def) => getComputedStyle(el).getPropertyValue(v).trim() || def;

// Gráfica con dos marcadores arrastrables (regla o cronómetro).
function crearGrafica(lienzo, { min, max, alMover, etiquetaEje, aria, interactiva = true }) {
  const g = lienzo.getContext('2d'); let w = 0, h = 0, dpr = 1, arr = -1, foco = 0;
  if (interactiva) lienzo.tabIndex = 0; lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', aria);
  const pad = { l: 34, r: 10, t: 12, b: 24 };
  const xPx = v => pad.l + (v - min) / (max - min) * (w - pad.l - pad.r), vDePx = px => min + (px - pad.l) / (w - pad.l - pad.r) * (max - min);
  const yPx = v => pad.t + (1 - (v + 2.2) / 4.4) * (h - pad.t - pad.b);
  function medir() { const r = lienzo.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr) }
  const ro = new ResizeObserver(medir); ro.observe(lienzo); medir();
  let marcas = [0, 0];
  const cerca = e => { const r = lienzo.getBoundingClientRect(), px = e.clientX - r.left; const d = marcas.map(m => Math.abs(xPx(m) - px)); const i = d[0] <= d[1] ? 0 : 1; return d[i] < 14 ? i : -1 };
  if (interactiva) lienzo.addEventListener('pointerdown', e => { const i = cerca(e); if (i < 0) return; arr = i; foco = i; lienzo.setPointerCapture(e.pointerId); e.preventDefault() });
  if (interactiva) lienzo.addEventListener('pointermove', e => {
    if (arr < 0) { lienzo.style.cursor = cerca(e) >= 0 ? 'ew-resize' : ''; return }
    const r = lienzo.getBoundingClientRect(); alMover(arr, Math.min(max, Math.max(min, vDePx(e.clientX - r.left))));
  });
  const soltar = () => { arr = -1 }; lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
  // Teclado: ← → mueven el marcador activo (Mayús = paso fino); Tab dentro de la gráfica alterna con 1 y 2.
  if (interactiva) lienzo.addEventListener('keydown', e => {
    if (e.key === '1' || e.key === '2') { foco = +e.key - 1; e.preventDefault(); return }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
    const paso = (max - min) / (e.shiftKey ? 600 : 120) * (e.key === 'ArrowLeft' ? -1 : 1); alMover(foco, Math.min(max, Math.max(min, marcas[foco] + paso)));
  });
  return {
    g, xPx, yPx, pad, get w() { return w }, get h() { return h }, get dpr() { return dpr }, ponerMarcas(a, b) { marcas = [a, b] },
    fondo(colorEje) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      // Retícula fina de osciloscopio; no añade graduaciones físicas a la escala relativa.
      g.strokeStyle = 'rgba(95,140,165,.13)'; g.lineWidth = 1; g.beginPath();
      for (let i = 1; i < 12; i++) { const x = pad.l + (w - pad.l - pad.r) * i / 12; g.moveTo(x, pad.t); g.lineTo(x, h - pad.b) }
      for (const v of [-2, -1, 1, 2]) { g.moveTo(pad.l, yPx(v)); g.lineTo(w - pad.r, yPx(v)) } g.stroke();
      g.strokeStyle = colorEje; g.lineWidth = 1; g.beginPath(); g.moveTo(pad.l, yPx(0)); g.lineTo(w - pad.r, yPx(0)); g.stroke();
      g.fillStyle = colorEje; g.font = '10px "JetBrains Mono", monospace'; g.textAlign = 'right'; g.fillText('E', pad.l - 8, pad.t + 8); g.textAlign = 'left'; g.fillText(etiquetaEje, pad.l, h - 6);
    },
    marcadores(colorM, texto) {
      const [a, b] = marcas.map(xPx); g.strokeStyle = colorM; g.fillStyle = colorM; g.lineWidth = 1.5;
      for (const [i, x] of [a, b].entries()) {
        g.beginPath(); g.moveTo(x, pad.t); g.lineTo(x, h - pad.b); g.stroke();
        g.beginPath(); g.moveTo(x - 6, pad.t); g.lineTo(x + 6, pad.t); g.lineTo(x, pad.t + 8); g.closePath(); g.fill();
        if (document.activeElement === lienzo && i === foco) { g.strokeRect(x - 8, pad.t - 2, 16, 12) }
      }
      g.globalAlpha = 0.12; g.fillRect(Math.min(a, b), pad.t, Math.abs(b - a), h - pad.t - pad.b); g.globalAlpha = 1;
      g.font = '600 12px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillStyle = colorM;
      const xm = Math.min(Math.max((a + b) / 2, pad.l + 60), w - pad.r - 60); g.fillText(texto, xm, h - pad.b - 6);
    },
    // Cota con flechas entre a y b, en la parte de arriba (λ o T señalados automáticamente).
    cota(a, b, color, texto) {
      const xa = xPx(a), xb = xPx(b), y = pad.t + 4; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 1.4;
      g.setLineDash([3, 3]); for (const x of [xa, xb]) { g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x, yPx(2.2 * 0.92)); g.stroke() } g.setLineDash([]);
      g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke();
      for (const [x, s] of [[xa, 1], [xb, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 * s, y - 4); g.lineTo(x + 6 * s, y + 4); g.closePath(); g.fill() }
      g.font = '600 12px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'bottom';
      const xm = Math.min(Math.max((xa + xb) / 2, pad.l + 50), w - pad.r - 50); g.fillStyle = 'rgba(6,8,12,.75)'; const tw = g.measureText(texto).width; g.fillRect(xm - tw / 2 - 4, y + 3, tw + 8, 16);
      g.fillStyle = color; g.textBaseline = 'top'; g.fillText(texto, xm, y + 4); g.textBaseline = 'alphabetic';
    },
    destruir() { ro.disconnect() },
  };
}

export function crearGraficas(cont, { alRegla, alCrono, instrumentos = true }) {
  cont.innerHTML = `<div class="on-graf"><div class="on-graf-h"><b>E(x)</b><span>${instrumentos ? 'instantánea · regla' : 'la onda en el espacio, congelada'}</span><output data-o="regla"></output></div><canvas data-g="x"></canvas></div>
    <div class="on-graf"><div class="on-graf-h"><b>E(t)</b><span>${instrumentos ? 'en la sonda · cronómetro' : 'en el punto de la sonda, con el tiempo'}</span><output data-o="crono"></output></div><canvas data-g="t"></canvas></div>`;
  const gx = crearGrafica(cont.querySelector('[data-g=x]'), { min: 0, max: O.LARGO, alMover: alRegla, interactiva: instrumentos, etiquetaEje: 'x →', aria: 'Campo eléctrico a lo largo de x con una regla de dos marcas. Arrastra las marcas o usa las flechas (1 y 2 eligen la marca).' });
  const gt = crearGrafica(cont.querySelector('[data-g=t]'), { min: 0, max: O.VENTANA_T, alMover: alCrono, interactiva: instrumentos, etiquetaEje: 't →', aria: 'Campo eléctrico en la sonda frente al tiempo con un cronómetro de dos marcas. Arrastra las marcas o usa las flechas (1 y 2 eligen la marca).' });
  const outR = cont.querySelector('[data-o=regla]'), outC = cont.querySelector('[data-o=crono]');

  function dibujar(e, m) {
    const eje = css(cont, '--on-dim', '#7d8697'), acento = css(cont, '--on-acc', '#ff8a2a');
    const col = m.color.visible ? m.color.hex : '#9aa4b8', colB = 'rgba(223,231,245,.55)';
    // Espacial: medio sombreado, Ey y Ez (si hay), sonda.
    gx.fondo(eje); const g = gx.g;
    if (e.medio.activo) { g.fillStyle = 'rgba(74,163,255,.10)'; g.fillRect(gx.xPx(e.medio.x), gx.pad.t, gx.w - gx.pad.r - gx.xPx(e.medio.x), gx.h - gx.pad.t - gx.pad.b); g.fillStyle = 'rgba(160,205,255,.8)'; g.font = '10px "JetBrains Mono", monospace'; g.textAlign = 'left'; g.fillText(`${m.medio.nombre} n = ${L.coma(m.medio.n)}`, gx.xPx(e.medio.x) + 4, gx.h - gx.pad.b - 6) }
    const curva = (sel, color, ancho, raya) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya); g.beginPath(); for (let i = 0; i <= 400; i++) { const x = i / 400 * O.LARGO, v = sel(O.campo(e, x, e.tiempo.t)); i ? g.lineTo(gx.xPx(x), gx.yPx(v)) : g.moveTo(gx.xPx(x), gx.yPx(v)) } if (!raya.length) { g.save(); g.globalAlpha = 0.19; g.lineWidth = ancho + 5; g.stroke(); g.restore() } g.stroke(); g.setLineDash([]) };
    const dosComp = e.polarizacion.tipo === 'natural' || (e.polarizacion.angulo % 180 !== 90);
    if (dosComp) curva(c => c.E[1], col, 1.2, [4, 3]);
    curva(c => c.E[0], col, 2.2, []);
    g.strokeStyle = 'rgba(255,176,102,.7)'; g.lineWidth = 1; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(gx.xPx(e.sonda.x), gx.pad.t); g.lineTo(gx.xPx(e.sonda.x), gx.h - gx.pad.b); g.stroke(); g.setLineDash([]);
    if (instrumentos) { gx.ponerMarcas(e.regla.a, e.regla.b); gx.marcadores(acento, `Δx = ${L.conPrefijo(m.regla.dxReal, 'm')}`) }
    else { // λ entre dos crestas consecutivas (vacío): crestas donde la coordenada de onda es entera.
      const u0 = O.ciclos(e, 0, e.tiempo.t), k = Math.ceil(u0 - 1e-9) + (Math.ceil(u0 - 1e-9) - u0 < 0.15 ? 1 : 0), xa = (k - u0) * O.LAMBDA_ESC; // primera cresta tras x ≈ 0,45
      gx.cota(xa, xa + O.LAMBDA_ESC, acento, `λ = ${L.conPrefijo(m.lambda, 'm')}`);
    }
    if (dosComp) { g.font = '10px "JetBrains Mono", monospace'; g.textAlign = 'right'; g.fillStyle = eje; g.fillText('— Ey vertical   - - Ez horizontal', gx.w - gx.pad.r, gx.pad.t + 10) }
    // Temporal: E en la sonda en los últimos VENTANA_T segundos (la gráfica avanza como un osciloscopio).
    gt.fondo(eje); const h = gt.g, t0 = e.tiempo.t - O.VENTANA_T;
    const curvaT = (k, ancho, raya) => { h.strokeStyle = col; h.lineWidth = ancho; h.setLineDash(raya); h.beginPath(); for (let i = 0; i <= 300; i++) { const tt = i / 300 * O.VENTANA_T, v = O.campo(e, e.sonda.x, t0 + tt).E[k]; i ? h.lineTo(gt.xPx(tt), gt.yPx(v)) : h.moveTo(gt.xPx(tt), gt.yPx(v)) } if (!raya.length) { h.save(); h.globalAlpha = 0.19; h.lineWidth = ancho + 5; h.stroke(); h.restore() } h.stroke(); h.setLineDash([]) };
    if (dosComp) curvaT(1, 1.2, [4, 3]); curvaT(0, 2.2, []);
    if (instrumentos) { gt.ponerMarcas(e.crono.a, e.crono.b); gt.marcadores(acento, `Δt = ${L.conPrefijo(m.crono.dtReal, 's')}`); outR.textContent = `Δx = ${L.conPrefijo(m.regla.dxReal, 'm')}`; outC.textContent = `Δt = ${L.conPrefijo(m.crono.dtReal, 's')}` }
    else { // T entre dos máximos seguidos en la sonda dentro de la ventana.
      const T = 1 / O.F_VISUAL, uS = O.ciclos(e, e.sonda.x, t0), tA = (uS - Math.floor(uS)) / O.F_VISUAL, ta = tA < 0.15 * T ? tA + T : tA;
      gt.cota(ta, ta + T, acento, `T = ${L.conPrefijo(m.T, 's')}`);
      outR.textContent = `λ = ${L.conPrefijo(m.lambda, 'm')}`; outC.textContent = `T = ${L.conPrefijo(m.T, 's')}`;
    }
    void colB;
  }
  return { dibujar, destruir() { gx.destruir(); gt.destruir() } };
}
