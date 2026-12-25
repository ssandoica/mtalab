// Mesa de luz interactiva: transmisión por regiones en espacio lineal.
// Misma API que vista-banco.js. El brillo de cada zona sale de fisica.superpuestos (luz lineal → sRGB).
import { aSRGB } from './imagen.js';

export function crearVista(contenedor, api) {
  const cv = document.createElement('canvas'); cv.style.cssText='display:block;width:100%;height:100%;touch-action:none';
  cv.setAttribute('aria-label', 'Dos filtros polarizadores sobre una mesa de luz');
  contenedor.append(cv);
  const g = cv.getContext('2d'), corte = new AbortController();
  let estado = api.getEstado(), fisica = api.getFisica(), W = 1, H = 1, arrastre = null;
  const gris = l => { const v = Math.round(aSRGB(Math.min(1, l)) * 255); return `rgb(${v},${v},${Math.min(255, v + 6)})` };
  const geo = () => { const r = Math.min(W * .26, H * .30); return { r, A: [W / 2 - r * .55, H / 2], B: [W / 2 + r * .55, H / 2] } };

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
    const frame=g.createLinearGradient(0,0,W,H);frame.addColorStop(0,'#8194a1');frame.addColorStop(.4,'#283947');frame.addColorStop(1,'#667988');g.fillStyle=frame;g.beginPath();g.roundRect(W*.035,H*.055,W*.93,H*.82,14);g.fill();g.fillStyle='#101b24';g.beginPath();g.roundRect(W*.045,H*.065,W*.91,H*.80,10);g.fill();g.fillStyle = gris(s.sinFiltro * .92); g.beginPath();g.roundRect(W*.06,H*.08,W*.88,H*.77,7);g.fill();          // mesa de luz
    g.fillStyle = gris(s.soloA * .92); disco(A, r); g.fill();
    g.fillStyle = gris(s.soloB * .92); disco(B, r); g.fill();
    g.save(); disco(A, r); g.clip(); g.fillStyle = gris(s.ambos * .92); disco(B, r); g.fill(); g.restore();  // solape
    // Motivo impreso: se atenúa en cada región antes de convertir a sRGB.
    function motivo(f){g.fillStyle=gris(.92*f*.32);g.font='600 '+Math.max(14,r*.20)+'px Manrope,sans-serif';g.textAlign='center';g.fillText('POLARIZACIÓN',W/2,H/2+r*.35);g.lineWidth=1;g.strokeStyle=gris(.92*f*.45);g.beginPath();g.moveTo(W/2-r*1.35,H/2+r*.48);g.lineTo(W/2+r*1.35,H/2+r*.48);g.stroke()}
    motivo(s.sinFiltro);
    for(const [p,f] of [[A,s.soloA],[B,s.soloB]]){g.save();disco(p,r);g.clip();g.fillStyle=gris(f*.92);g.fillRect(0,0,W,H);motivo(f);g.restore()}
    g.save();disco(A,r);g.clip();disco(B,r);g.clip();g.fillStyle=gris(s.ambos*.92);g.fillRect(0,0,W,H);motivo(s.ambos);g.restore();
    for(const p of [A,B]){g.save();g.shadowColor='rgba(0,0,0,.32)';g.shadowBlur=6;g.shadowOffsetY=3;g.strokeStyle='#263743';g.lineWidth=7;disco(p,r+3);g.stroke();g.restore();g.strokeStyle='#263743';g.lineWidth=7;disco(p,r+3);g.stroke();const rim=g.createLinearGradient(p[0]-r,p[1]-r,p[0]+r,p[1]+r);rim.addColorStop(0,'#e0e9ed');rim.addColorStop(.38,'#71838e');rim.addColorStop(.72,'#253640');rim.addColorStop(1,'#a4b5bc');g.strokeStyle=rim;g.lineWidth=2;disco(p,r+6);g.stroke();for(let i=0;i<36;i++){const a=i*Math.PI/18;g.strokeStyle=i%3===0?'#dce7ed':'#8194a1';g.lineWidth=1;g.beginPath();g.moveTo(p[0]+Math.sin(a)*(r+2),p[1]-Math.cos(a)*(r+2));g.lineTo(p[0]+Math.sin(a)*(r+(i%3===0?8:5)),p[1]-Math.cos(a)*(r+(i%3===0?8:5)));g.stroke()}}
    ejes(A, r, e.ejeA, 'superpuestos.ejeA'); ejes(B, r, e.ejeB, 'superpuestos.ejeB');
    g.fillStyle = '#a1acc3'; g.font = '13px Manrope, sans-serif'; g.textAlign = 'left'; g.fillText('Mesa de luz · filtros polarizadores', 12, 16);
    g.textAlign = 'center'; g.fillStyle = '#1b2430'; g.fillText('A · '+e.ejeA+'°', A[0], H / 2-r-14); g.fillText('B · '+e.ejeB+'°', B[0], H / 2-r-14); const items=[['Sin filtro',s.sinFiltro],['Un filtro',s.soloA],['Superposición',s.ambos]];items.forEach(([label,v],i)=>{const cx=W*(i+.5)/3;g.fillStyle='#c8d8e5';g.font='11px Manrope,sans-serif';g.fillText(label,cx,H*.92);g.fillStyle='#eef7ff';g.font='600 14px Manrope,sans-serif';g.fillText(Math.round(v*100).toLocaleString('es-ES')+' %',cx,H*.98)});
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
