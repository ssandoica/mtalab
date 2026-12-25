// VISTA PROVISIONAL del banco de polarización (Claude). La sustituye la vista definitiva de GPT.
// Solo sirve para comprobar la estructura, el estado y las pruebas. API obligatoria (ver el contrato):
//   crearVista(contenedor, api) → { actualizar(estado, fisica), activar(bool), redimensionar(), desmontar() }
// api: { emitir(control, valor), getEstado(), getFisica(), bloqueado(control) }
export function crearVista(contenedor, api) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'Banco de polarización (vista provisional)');
  contenedor.append(cv); const g = cv.getContext('2d');
  let estado = api.getEstado(), fisica = api.getFisica(), activo = false, raf = 0, t = 0, ultimo = 0, arrastre = null;
  const filtros = () => [['banco.polarizador', 0.42, estado.banco.conPolarizador], ['banco.analizador', 0.68, estado.banco.conAnalizador]];

  function dibujar() {
    const w = cv.width, h = cv.height, cy = h / 2, R = Math.min(h * 0.28, w * 0.09);
    g.fillStyle = '#07101a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd39d'; g.fillRect(w * 0.06, cy - 10, 24, 20);
    g.strokeStyle = '#2c3548'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(w * 0.06, cy); g.lineTo(w * 0.95, cy); g.stroke(); g.setLineDash([]);
    const tr = fisica.banco.tramos;
    // Tramos de luz: cruces de vibración (vista de frente aplanada) cada cierto espacio.
    const tramoEn = x => x < w * 0.42 || !estado.banco.conPolarizador && x < w * 0.68 ? tr[0] : x < w * 0.68 ? tr.find(q => q.tramo === 'tras-polarizador') || tr[0] : tr.at(-1);
    for (let x = w * 0.1, k = 0; x < w * 0.94; x += 34, k++) {
      const q = tramoEn(x); if (q.intensidad < 1e-4) continue;
      const a = Math.sqrt(q.intensidad) * R * 0.9;
      const ang = (q.plano === null ? (k * 37 + Math.floor(t * 3) * 53) % 180 : q.plano) * Math.PI / 180;
      const s = Math.sin(t * 8 - k);
      g.strokeStyle = 'rgba(255,159,67,.9)'; g.lineWidth = 3; g.beginPath();
      g.moveTo(x - Math.sin(ang) * a * s, cy - Math.cos(ang) * a * s); g.lineTo(x + Math.sin(ang) * a * s, cy + Math.cos(ang) * a * s); g.stroke();
    }
    for (const [c, fx, puesto] of filtros()) {
      const x = w * fx; g.globalAlpha = puesto ? 1 : .25;
      g.strokeStyle = '#36e2e8'; g.lineWidth = 3; g.beginPath(); g.arc(x, cy, R, 0, 7); g.stroke();
      const ang = c === 'banco.polarizador' ? estado.banco.polarizador : estado.banco.analizador, r = ang * Math.PI / 180;
      g.lineWidth = 5; g.beginPath(); g.moveTo(x - Math.sin(r) * R, cy - Math.cos(r) * R); g.lineTo(x + Math.sin(r) * R, cy + Math.cos(r) * R); g.stroke();
      g.globalAlpha = 1; g.fillStyle = '#b4bfd2'; g.font = '13px Manrope, sans-serif'; g.textAlign = 'center';
      g.fillText(c === 'banco.polarizador' ? 'Polarizador' : 'Analizador', x, cy + R + 22);
    }
    g.fillStyle = '#a1acc3'; g.textAlign = 'left'; g.fillText('Vista provisional', 12, 20);
  }
  function bucle(ms) { t += Math.min(.05, (ms - (ultimo || ms)) / 1000); ultimo = ms; dibujar(); raf = activo ? requestAnimationFrame(bucle) : 0 }
  function redimensionar() { const r = contenedor.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); dibujar() }

  // Girar un filtro arrastrando sobre él.
  const angulo = (ev, fx) => { const r = cv.getBoundingClientRect(), x = ev.clientX - r.left - r.width * fx, y = ev.clientY - r.top - r.height / 2; return ((Math.atan2(x, -y) * 180 / Math.PI) % 180 + 180) % 180 };
  cv.addEventListener('pointerdown', ev => {
    const r = cv.getBoundingClientRect();
    for (const [c, fx, puesto] of filtros()) if (puesto && !api.bloqueado(c) && Math.abs(ev.clientX - r.left - r.width * fx) < r.height * .3) { arrastre = [c, fx]; cv.setPointerCapture(ev.pointerId) }
  });
  cv.addEventListener('pointermove', ev => { if (arrastre) api.emitir(arrastre[0], Math.round(angulo(ev, arrastre[1]))) });
  cv.addEventListener('pointerup', () => { arrastre = null });

  redimensionar();
  return {
    actualizar(e, f) { estado = e; fisica = f; if (!activo) dibujar() },
    activar(si) { if (si === activo) return; activo = si; if (si) raf = requestAnimationFrame(bucle); else { cancelAnimationFrame(raf); raf = 0 } },
    redimensionar,
    desmontar() { activo = false; cancelAnimationFrame(raf); cv.remove() },
  };
}
