// VISTA PROVISIONAL (Claude) de la cubeta de ondas y la pantalla. La sustituye la vista de GPT.
// API: crearVista(contenedor, api) → { actualizar(estado, fisica), activar(si), redimensionar(), desmontar() }
import { campoHuygens } from '../difraccion.js';
import { colorLambda } from '../../comun/luz.js';
export function crearVista(cont, api) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'Cubeta de ondas con la rendija y la pantalla (vista provisional)'); cont.append(cv);
  const g = cv.getContext('2d'); let est = api.getEstado(), fis = api.getFisica(), campo = null, clave = '', activo = false, raf = 0, t = 0, ult = 0, W = 1, H = 1;
  const GW = 300, GH = 200, X0 = 40, img = new ImageData(GW, GH), aux = document.createElement('canvas'); aux.width = GW; aux.height = GH; const ga = aux.getContext('2d');
  function recalcular() { const c = fis.cubeta, k = JSON.stringify(c); if (k === clave) return; clave = k; campo = campoHuygens({ aberturas: c.aberturas, lambda: c.lambdaPx, ancho: GW, alto: GH, x0: X0 });
    let m = 0; for (let i = 0; i < GW * GH; i++) if (i % GW > X0) m = Math.max(m, Math.hypot(campo.re[i], campo.im[i])); campo.escala = 1 / (m * .55 || 1) }
  function dibujar() {
    recalcular(); const [cr, cg, cb] = colorLambda(est.rendija.lambda * 1e-9).rgb.map(x => Math.round(255 * Math.min(1, Math.max(0, x))));
    const co = Math.cos(t * 6), si = Math.sin(t * 6);
    for (let i = 0; i < GW * GH; i++) { const v = Math.max(-1, Math.min(1, (campo.re[i] * co + campo.im[i] * si) * campo.escala)), u = (v + 1) / 2, p = i * 4; img.data[p] = cr * u; img.data[p + 1] = cg * u; img.data[p + 2] = cb * u; img.data[p + 3] = 255 }
    ga.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; const anchoC = W * .78; g.fillStyle = '#07101a'; g.fillRect(0, 0, W, H); g.drawImage(aux, 0, 0, anchoC, H);
    const sx = anchoC / GW, sy = H / GH, px = X0 * sx; g.fillStyle = '#1b2430'; g.fillRect(px - 3, 0, 6, H);
    for (const a of fis.cubeta.aberturas) { const y0 = (GH / 2 + a.centro - a.ancho / 2) * sy, y1 = (GH / 2 + a.centro + a.ancho / 2) * sy; g.clearRect(px - 3, y0, 6, y1 - y0); g.drawImage(aux, X0, GH / 2 + a.centro - a.ancho / 2, 1, a.ancho, px - 3, y0, 6, y1 - y0) }
    if (est.rendija.huygens) { g.fillStyle = '#fff'; for (const f of campo.fuentes) { g.beginPath(); g.arc(px, (GH / 2 + f) * sy, 2.2, 0, 7); g.fill() } }
    const x0 = anchoC + 12, w = W - x0 - 8, P = fis.pantalla; g.fillStyle = '#000'; g.fillRect(x0, 0, w, H);
    for (let j = 0; j < H; j++) { const x = (j / H * 2 - 1) * P, v = Math.pow(fis.patron.intensidad(x), .6); g.fillStyle = `rgb(${cr * v | 0},${cg * v | 0},${cb * v | 0})`; g.fillRect(x0, j, w, 1) }
    g.fillStyle = '#a1acc3'; g.font = '12px Manrope, sans-serif'; g.fillText('Vista provisional · pantalla ±' + P + ' mm', 10, 16);
  }
  function bucle(ms) { if (!activo) return; t += Math.min(.05, (ms - (ult || ms)) / 1000); ult = ms; dibujar(); raf = requestAnimationFrame(bucle) }
  function redimensionar() { const b = cont.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!b.width) return; W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); dibujar() }
  redimensionar();
  return { actualizar(e, f) { est = e; fis = f; if (!activo) dibujar() }, activar(si) { if (si === activo) return; activo = si; ult = 0; if (si) raf = requestAnimationFrame(bucle); else cancelAnimationFrame(raf) }, redimensionar, desmontar() { activo = false; cancelAnimationFrame(raf); cv.remove() } };
}
