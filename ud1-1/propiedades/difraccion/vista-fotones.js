// VISTA PROVISIONAL (Claude) de la llegada de fotones uno a uno a la pantalla. La sustituye la vista de GPT.
import { muestreadorPantalla } from '../difraccion.js';
import { colorLambda } from '../../comun/luz.js';
export function crearVista(cont, api) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'Pantalla donde llegan los fotones uno a uno (vista provisional)'); cont.append(cv);
  const g = cv.getContext('2d'); let est = api.getEstado(), fis = api.getFisica(), activo = false, raf = 0, ult = 0, W = 1, H = 1, puntos = [], clave = '', muestra = null, semilla = 12345;
  const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  function preparar() { const k = JSON.stringify(est.rendija); if (k === clave) return; clave = k; puntos = []; muestra = muestreadorPantalla(fis.patron.intensidad, -fis.pantalla, fis.pantalla) }
  function dibujar() {
    preparar(); const [r, gg, b] = colorLambda(est.rendija.lambda * 1e-9).rgb.map(x => Math.round(255 * Math.min(1, Math.max(0, x))));
    g.fillStyle = '#04070b'; g.fillRect(0, 0, W, H); g.fillStyle = `rgb(${r},${gg},${b})`;
    for (const [x, y] of puntos) g.fillRect((x / fis.pantalla * .5 + .5) * W, y * H, 1.6, 1.6);
    g.fillStyle = '#a1acc3'; g.font = '12px Manrope, sans-serif'; g.fillText('Vista provisional · fotones: ' + puntos.length, 10, 16);
  }
  function bucle(ms) { if (!activo) return; const dt = Math.min(.05, (ms - (ult || ms)) / 1000); ult = ms; preparar(); const n = Math.max(1, Math.round(dt * (20 + puntos.length * .6))); for (let i = 0; i < n && puntos.length < 20000; i++) puntos.push([muestra(rnd()), rnd()]); dibujar(); raf = requestAnimationFrame(bucle) }
  function redimensionar() { const bx = cont.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!bx.width) return; W = bx.width; H = bx.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); dibujar() }
  redimensionar();
  return { actualizar(e, f) { est = e; fis = f; if (!activo) dibujar() }, activar(si) { if (si === activo) return; activo = si; ult = 0; if (si) raf = requestAnimationFrame(bucle); else cancelAnimationFrame(raf) }, redimensionar, desmontar() { activo = false; cancelAnimationFrame(raf); cv.remove() },
    // para pruebas y retos: cuántos fotones han llegado
    contar: () => puntos.length };
}
