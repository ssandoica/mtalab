// VISTA PROVISIONAL de los dos filtros sobre la mesa de luz (Claude). La sustituye la vista definitiva de GPT.
// Misma API que vista-banco.js. El brillo de cada zona sale de fisica.superpuestos (luz lineal → sRGB).
import { aSRGB } from './imagen.js';

export function crearVista(contenedor, api) {
  const cv = document.createElement('canvas'); cv.style.touchAction = 'none';
  cv.setAttribute('aria-label', 'Dos filtros polarizadores sobre una mesa de luz (vista provisional)');
  contenedor.append(cv);
  const g = cv.getContext('2d'), corte = new AbortController();
  let estado = api.getEstado(), fisica = api.getFisica(), W = 1, H = 1, arrastre = null;
  const gris = l => { const v = Math.round(aSRGB(Math.min(1, l)) * 255); return `rgb(${v},${v},${Math.min(255, v + 6)})` };
  const geo = () => { const r = Math.min(W * .26, H * .38); return { r, A: [W / 2 - r * .55, H / 2], B: [W / 2 + r * .55, H / 2] } };

  function disco([x, y], r) { g.beginPath(); g.arc(x, y, r, 0, 7) }
  function ejes([x, y], r, eje, control) {
    const a = eje * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a);
    g.strokeStyle = api.bloqueado(control) ? 'rgba(80,90,105,.8)' : 'rgba(54,226,232,.9)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x - ux * r * .92, y - uy * r * .92); g.lineTo(x + ux * r * .92, y + uy * r * .92); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x + ux * r, y + uy * r, 6, 0, 7); g.fill();
  }
  function dibujar() {
    const s = fisica.superpuestos, { r, A, B } = geo(), e = estado.superpuestos;
    g.fillStyle = '#07101a'; g.fillRect(0, 0, W, H);
    g.fillStyle = gris(s.sinFiltro * .92); g.fillRect(W * .06, H * .08, W * .88, H * .84);          // mesa de luz
    g.fillStyle = gris(s.soloA * .92); disco(A, r); g.fill();
    g.fillStyle = gris(s.soloB * .92); disco(B, r); g.fill();
    g.save(); disco(A, r); g.clip(); g.fillStyle = gris(s.ambos * .92); disco(B, r); g.fill(); g.restore();  // solape
    g.strokeStyle = 'rgba(20,30,40,.6)'; g.lineWidth = 2; disco(A, r); g.stroke(); disco(B, r); g.stroke();
    ejes(A, r, e.ejeA, 'superpuestos.ejeA'); ejes(B, r, e.ejeB, 'superpuestos.ejeB');
    g.fillStyle = '#a1acc3'; g.font = '13px Manrope, sans-serif'; g.textAlign = 'left'; g.fillText('Vista provisional', 12, 20);
    g.textAlign = 'center'; g.fillStyle = '#1b2430'; g.fillText('A', A[0] - r * .6, H / 2 + 5); g.fillText('B', B[0] + r * .6, H / 2 + 5);
  }
  function redimensionar() { const b = contenedor.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.max(1, b.width); H = Math.max(1, b.height); cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); dibujar() }
  const on = (n, f) => cv.addEventListener(n, f, { signal: corte.signal });
  const local = ev => { const b = cv.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top] };
  on('pointerdown', ev => { const [x, y] = local(ev), { r, A, B } = geo(); const dA = Math.hypot(x - A[0], y - A[1]), dB = Math.hypot(x - B[0], y - B[1]);
    const c = dA < r && (dA <= dB || dB > r) ? ['superpuestos.ejeA', A] : dB < r ? ['superpuestos.ejeB', B] : null;
    if (c && !api.bloqueado(c[0])) { arrastre = { control: c[0], centro: c[1], id: ev.pointerId }; cv.setPointerCapture(ev.pointerId) } });
  on('pointermove', ev => { if (!arrastre || ev.pointerId !== arrastre.id) return; const [x, y] = local(ev), dx = x - arrastre.centro[0], dy = y - arrastre.centro[1]; if (Math.hypot(dx, dy) < 8) return;
    api.emitir(arrastre.control, Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI) % 180 + 180) % 180)) });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(n, () => { arrastre = null });
  redimensionar();
  return { actualizar(e, f) { estado = e; fisica = f; dibujar() }, activar() {}, redimensionar, desmontar() { corte.abort(); cv.remove() } };
}
