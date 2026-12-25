// VISTA PROVISIONAL de la cámara con filtro polarizador (Claude). La sustituye la vista definitiva de GPT.
// Sirve para comprobar la estructura y el uso de componerImagen(). Misma API que vista-banco.js.
import { componerFoto } from './imagen.js';

const AN = 480, AL = 320; // tamaño de las capas de la vista previa
function capa(dibujo) { const c = document.createElement('canvas'); c.width = AN; c.height = AL; const g = c.getContext('2d'); dibujo(g); return g.getImageData(0, 0, AN, AL).data }
// Capas procedurales de prueba: un cielo con edificios (lo que se refleja) y piedras bajo el agua (el fondo).
const capaCielo = () => capa(g => {
  const s = g.createLinearGradient(0, 0, 0, AL); s.addColorStop(0, '#9cc8f0'); s.addColorStop(1, '#e8f2fb'); g.fillStyle = s; g.fillRect(0, 0, AN, AL);
  g.fillStyle = '#3b4552'; for (let i = 0; i < 9; i++) g.fillRect(i * 56 + 6, 40 + (i * 37) % 90, 40, AL);
  g.fillStyle = '#ffe9b0'; for (let i = 0; i < 60; i++) g.fillRect((i * 53) % AN, 90 + (i * 29) % 200, 6, 8);
});
const capaFondo = () => capa(g => {
  g.fillStyle = '#5d6b4a'; g.fillRect(0, 0, AN, AL);
  for (let i = 0; i < 70; i++) { g.fillStyle = ['#8a7d63', '#b3a27f', '#6f6250', '#c9b892'][i % 4]; g.beginPath(); g.ellipse((i * 71) % AN, (i * 43) % AL, 14 + i % 17, 9 + i % 11, i, 0, 7); g.fill() }
  g.fillStyle = '#d8542f'; g.beginPath(); g.ellipse(AN * .6, AL * .55, 34, 12, .2, 0, 7); g.fill(); // un pez
});

export function crearVista(contenedor, api) {
  const lado = document.createElement('canvas'), visor = document.createElement('canvas');
  lado.className = 'pol-lado'; visor.className = 'pol-visor'; visor.width = AN; visor.height = AL;
  lado.setAttribute('aria-label', 'Esquema de la cámara (vista provisional)'); visor.setAttribute('aria-label', 'Foto que captura la cámara');
  contenedor.append(lado, visor);
  const gl = lado.getContext('2d'), gv = visor.getContext('2d'), img = gv.createImageData(AN, AL);
  const CIELO = capaCielo(), FONDO = capaFondo();
  let estado = api.getEstado(), fisica = api.getFisica();

  function dibujar() {
    const c = estado.camara; componerFoto(CIELO, FONDO, AN, AL, { medio: c.medio, theta: c.theta, filtro: c.conFiltro ? c.filtro : null }, { destino: img.data }); gv.putImageData(img, 0, 0);
    const w = lado.width, h = lado.height, y0 = h * .62, cx = w * .5;
    gl.fillStyle = '#07101a'; gl.fillRect(0, 0, w, h);
    gl.fillStyle = estado.camara.medio === 'agua' ? '#1d4d6b' : '#3a5a66'; gl.fillRect(0, y0, w, h - y0);
    gl.strokeStyle = '#a1acc3'; gl.setLineDash([4, 5]); gl.beginPath(); gl.moveTo(cx, y0); gl.lineTo(cx, h * .08); gl.stroke(); gl.setLineDash([]);
    const a = estado.camara.theta * Math.PI / 180, L = Math.min(w, h) * .45;
    gl.strokeStyle = '#ff9f43'; gl.lineWidth = 2;
    gl.beginPath(); gl.moveTo(cx - Math.sin(a) * L, y0 - Math.cos(a) * L); gl.lineTo(cx, y0); gl.lineTo(cx + Math.sin(a) * L, y0 - Math.cos(a) * L); gl.stroke();
    gl.fillStyle = '#e8eef8'; gl.fillRect(cx + Math.sin(a) * L - 12, y0 - Math.cos(a) * L - 9, 24, 18);
    gl.fillStyle = '#a1acc3'; gl.font = '13px Manrope, sans-serif'; gl.fillText('Vista provisional', 10, 18);
  }
  function redimensionar() { const r = lado.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); lado.width = Math.max(1, r.width * d); lado.height = Math.max(1, r.height * d); dibujar() }
  redimensionar();
  return { actualizar(e, f) { estado = e; fisica = f; dibujar() }, activar() {}, redimensionar, desmontar() { lado.remove(); visor.remove() } };
}
