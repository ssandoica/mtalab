// PROTOTIPO de Claude: banco de polarización visto de frente, para comparar con la vista espacial de GPT.
// Misma API que vista-banco.js: crearVista(contenedor, api) → { actualizar, activar, redimensionar, desmontar }.
//
// Idea: tres ventanas mirando la luz de cara (antes del polarizador, entre los filtros y tras el analizador).
// En la luz no polarizada el campo eléctrico vibra en todos los planos perpendiculares a la propagación
// (diapositiva 58): se dibuja como una estrella de flechas dobles que laten cada una a su ritmo. Tras un filtro todas vibran en la línea de su eje. De frente no hay escorzo: la longitud de
// la flecha es √intensidad en cualquier dirección. Los filtros se dibujan entre ventanas con sus listones y se
// giran arrastrando.
import { orientacionAleatoria } from '../polarizacion.js';

const VIBRA = 9;        // rad/s de la vibración dibujada (no a escala)

export function crearVista(contenedor, api) {
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-label', 'Banco de polarización visto de frente: campo eléctrico antes, entre y después de los filtros');
  cv.style.touchAction = 'none';
  contenedor.append(cv);
  const g = cv.getContext('2d'), corte = new AbortController();
  let estado = api.getEstado(), fisica = api.getFisica(), activo = false, raf = 0, t = 0, ultimo = 0, W = 1, H = 1, arrastre = null;
  const rad = a => a * Math.PI / 180;

  // Geometría: tres ventanas y dos filtros alternados en una fila (o en columna si el lienzo es estrecho).
  // Lienzo ancho: una fila (ventana, filtro, ventana, filtro, ventana). Estrecho (móvil): ventanas arriba y filtros abajo, en zigzag.
  function geo() {
    if (W / H > 1.6) { const paso = W / 5, r = Math.min(paso * .42, H * .3), pos = i => [paso * (i + .5), H * .48]; return { r, ventanas: [0, 2, 4].map(pos), filtros: [1, 3].map(pos) } }
    const r = Math.min(W / 6 * .82, H * .19);
    return { r, ventanas: [0, 1, 2].map(i => [W * (i + .5) / 3, H * .3]), filtros: [1, 2].map(i => [W * i / 3, H * .7]) };
  }
  const tramos = () => {
    const tr = fisica.banco.tramos, b = estado.banco;
    const entre = tr.find(q => q.tramo === 'tras-polarizador') || tr[0];
    return [tr[0], entre, b.conAnalizador ? tr.at(-1) : entre];
  };
  const filtros = () => [['banco.polarizador', 'Polarizador', estado.banco.conPolarizador, estado.banco.polarizador], ['banco.analizador', 'Analizador', estado.banco.conAnalizador, estado.banco.analizador]];

  function texto(s, x, y, color = '#b4bfd2', px = 12, peso = 600) { g.fillStyle = color; g.font = `${peso} ${px}px Manrope, sans-serif`; g.textAlign = 'center'; g.fillText(s, x, y) }
  function flecha(x, y, ang, largo, color, ancho, alfa = 1) {
    // ang desde la vertical; largo con signo (la vibración va y viene).
    const dx = Math.sin(rad(ang)) * largo, dy = -Math.cos(rad(ang)) * largo;
    g.globalAlpha = alfa; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = ancho; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
    if (Math.abs(largo) > 6) { const a = Math.atan2(dy, dx), p = 7 + ancho; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - p * Math.cos(a - .45), y + dy - p * Math.sin(a - .45)); g.lineTo(x + dx - p * Math.cos(a + .45), y + dy - p * Math.sin(a + .45)); g.closePath(); g.fill() }
    g.globalAlpha = 1;
  }

  function ventana([x, y], r, q, titulo, i) {
    g.fillStyle = '#0c1824'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = '#2c3548'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = '#1b2a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    const A = r * .86 * Math.sqrt(q.intensidad);
    if (q.intensidad > 1e-6) {
      if (q.plano === null) {
        // Trenes sucesivos, cada uno con su orientación. El índice depende del tiempo: la orientación llega con la luz.
        // Vibra en todos los planos: la dirección cambia tan deprisa que se dibujan todas a la vez (estrella de
        // flechas dobles). Cada brazo parpadea con su propio ritmo para que no parezca un dibujo fijo.
        const ESTRELLA = 12;
        for (let j = 0; j < ESTRELLA; j++) {
          const a = j * 180 / ESTRELLA + (orientacionAleatoria(j + 7 * i) - 90) * 0.08, ritmo = 0.55 + 0.45 * Math.sin(t * (11 + (orientacionAleatoria(j * 13 + i) % 7)) + j * 1.7);
          const L = A * ritmo; flecha(x, y, a, L, '#ffcb75', 2.4, .55 + .35 * ritmo); flecha(x, y, a, -L, '#ffcb75', 2.4, .55 + .35 * ritmo);
        }
      } else {
        g.globalAlpha = .28; g.strokeStyle = '#ffcb75'; g.lineWidth = 2; g.setLineDash([4, 5]);
        const dx = Math.sin(rad(q.plano)) * A, dy = -Math.cos(rad(q.plano)) * A; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        flecha(x, y, q.plano, A * Math.sin(t * VIBRA * 2), '#ffcb75', 3.5);
      }
    } else texto('sin luz', x, y + 4, '#6f7d92', 12);
    texto(titulo, x, y - r - 12, '#d7e5ef', 13, 700);
    texto(q.plano === null ? (q.intensidad > 1e-6 ? 'no polarizada' : '') : 'polarizada · ' + Math.round(q.plano) + '°', x, y + r + 20, '#8ba8ba', 12);
  }

  function filtro([x, y], r, [control, nombre, puesto, eje]) {
    g.globalAlpha = puesto ? 1 : .22;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    g.fillStyle = 'rgba(54,226,232,.08)'; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    // Listones paralelos al eje de transmisión (el símil de la valla, diapositiva 59).
    const a = rad(eje), ux = Math.sin(a), uy = -Math.cos(a);
    for (let d = -r; d <= r; d += r / 4.5) { g.strokeStyle = Math.abs(d) < 1e-6 ? '#d2ffff' : '#2f6f80'; g.lineWidth = Math.abs(d) < 1e-6 ? 3 : 1.5; g.beginPath(); g.moveTo(x - ux * r + uy * d, y - uy * r - ux * d); g.lineTo(x + ux * r + uy * d, y + uy * r - ux * d); g.stroke() }
    g.restore();
    g.strokeStyle = api.bloqueado(control) ? '#4a5a6e' : '#65d9e3'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    if (puesto && !api.bloqueado(control)) { g.fillStyle = '#65d9e3'; g.beginPath(); g.arc(x + ux * r, y + uy * r, 6, 0, 7); g.fill() } // asa para girar
    g.globalAlpha = 1;
    texto(nombre, x, y - r - 12, '#d7e5ef', 13, 700); texto(puesto ? Math.round(eje) + '°' : 'retirado', x, y + r + 20, '#65d9e3', 12);
  }

  function dibujar() {
    g.fillStyle = '#07101a'; g.fillRect(0, 0, W, H);
    const G = geo(), tr = tramos(), rv = G.r, rf = G.r * .78;
    // Línea del haz por detrás.
    g.strokeStyle = '#23384a'; g.setLineDash([5, 7]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(...G.ventanas[0]); g.lineTo(...G.filtros[0]); g.lineTo(...G.ventanas[1]); g.lineTo(...G.filtros[1]); g.lineTo(...G.ventanas[2]); g.stroke(); g.setLineDash([]);
    ventana(G.ventanas[0], rv, tr[0], 'Sale de la fuente', 0);
    ventana(G.ventanas[1], rv, tr[1], 'Entre los filtros', 1);
    ventana(G.ventanas[2], rv, tr[2], 'Llega al sensor', 2);
    filtros().forEach((f, i) => filtro(G.filtros[i], rf, f));
    texto('Vista de frente: miras en el sentido en que avanza la luz', W / 2, H - 12, '#6f7d92', 11, 500);
  }

  function bucle(ms) { if (!activo) return; t += Math.min(.05, (ms - (ultimo || ms)) / 1000); ultimo = ms; dibujar(); raf = requestAnimationFrame(bucle) }
  function redimensionar() { const r = contenedor.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); dibujar() }

  const on = (n, f) => cv.addEventListener(n, f, { signal: corte.signal });
  const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  on('pointerdown', e => {
    const [x, y] = local(e), G = geo();
    filtros().forEach(([c, , puesto], i) => { const [fx, fy] = G.filtros[i]; if (!arrastre && puesto && !api.bloqueado(c) && Math.hypot(x - fx, y - fy) < G.r * .78 + 14) { arrastre = { c, fx, fy, id: e.pointerId }; cv.setPointerCapture(e.pointerId) } });
  });
  on('pointermove', e => {
    if (!arrastre || e.pointerId !== arrastre.id) return; const [x, y] = local(e), dx = x - arrastre.fx, dy = y - arrastre.fy;
    if (Math.hypot(dx, dy) < 8) return;
    api.emitir(arrastre.c, Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI) % 180 + 180) % 180));
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(n, () => { arrastre = null });

  redimensionar();
  return {
    actualizar(e, f) { estado = e; fisica = f; if (!activo) dibujar() },
    activar(si) { if (si === activo) return; activo = si; ultimo = 0; if (si) raf = requestAnimationFrame(bucle); else { cancelAnimationFrame(raf); dibujar() } },
    redimensionar,
    desmontar() { activo = false; cancelAnimationFrame(raf); corte.abort(); cv.remove() },
  };
}
