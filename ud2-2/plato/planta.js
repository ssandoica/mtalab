// MTA LAB · 2.2 · Plató 3D · planta de iluminación
// Genera la lámina (SVG en milímetros, A4 vertical) con la planta a escala y la ficha técnica del esquema actual.
// Sin DOM ni three.js: recibe el estado del laboratorio y devuelve texto SVG.
import * as F from './fisica.js';

const A4 = { w: 210, h: 297 }, M = 10;
const ESCALAS = [20, 25, 30, 40, 50, 75, 100];
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const fmt = (x, d = 2) => Number.isFinite(x) ? x.toFixed(d).replace('.', ',').replace('-', '−') : '—';
// Recorta un texto para que quepa en un ancho (mm) con un tamaño de letra dado (aprox. 0,52 em por carácter).
const cortaMm = (t, ancho, tam) => { t = String(t ?? ''); const max = Math.max(2, Math.floor(ancho / (tam * 0.52))); return t.length > max ? t.slice(0, max - 1) + '…' : t };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const FUENTE = 'Arial, Helvetica, sans-serif';

// Familias de símbolos (simbología propia del laboratorio; ver la leyenda de la lámina).
function familia(tipo) {
  const c = F.FOCOS[tipo];
  if (c?.extensa) return 'extensa';
  if (tipo === 'recorte') return 'recorte';
  if (tipo === 'par' || tipo === 'hmipar') return 'par';
  if (tipo === 'pc') return 'pc';
  if (tipo === 'fresnel' || tipo === 'hmi') return 'fresnel';
  return 'abierta'; // butanito, pallas, panoramas
}
const NOMBRE_FAMILIA = { fresnel: 'Fresnel / HMI Fresnel', pc: 'PC (plano-convexo)', recorte: 'Recorte (perfil)', par: 'PAR / HMI PAR', abierta: 'Cara abierta / panorama', extensa: 'Panel / tubo / pantalla' };

// Orientación absoluta del eje. Pan: 0° = hacia el fondo, positivo hacia la derecha de cámara (+x).
// Tilt: ángulo sobre la horizontal, negativo hacia abajo.
export function orientacion(f) {
  const { a } = F.marco(f);
  return { pan: deg(Math.atan2(a[0], -a[2])), tilt: deg(Math.atan2(a[1], Math.hypot(a[0], a[2]))), a };
}

// Longitud del cono dibujado: hasta que el eje toca el suelo o el fondo (como mucho 6 m). Si el eje pasa por el
// sujeto, se corta un poco después de él para que la planta se lea mejor.
function alcanceEje(f, zPared, c) {
  const { a } = F.marco(f); let L = 6;
  const v = [c[0] - f.pos[0], c[1] - f.pos[1], c[2] - f.pos[2]], t = v[0] * a[0] + v[1] * a[1] + v[2] * a[2];
  if (t > 0 && Math.hypot(v[0] - a[0] * t, v[1] - a[1] * t, v[2] - a[2] * t) < 0.5) L = Math.min(L, t * 1.2);
  if (a[1] < -1e-6) L = Math.min(L, f.pos[1] / -a[1]);
  if (a[2] < -1e-6) L = Math.min(L, (f.pos[2] - zPared) / -a[2]);
  return Math.max(0.4, L);
}

// Proyección ortogonal en planta (x, z) del cono del haz: envolvente convexa del vértice y del anillo del cono a la
// distancia L. Semiángulos en grados (horizontal y vertical, por si el haz es elíptico) y desplazamiento vertical.
function conoEnPlanta(f, mh, mv, despl, L) {
  const { a, r, u } = F.marco(f), pts = [[f.pos[0], f.pos[2]]], th = Math.tan(rad(Math.min(mh, 85))), tv = Math.tan(rad(Math.min(mv, 85))), td = Math.tan(rad(despl));
  for (let k = 0; k < 72; k++) {
    const p = 2 * Math.PI * k / 72, c = Math.cos(p) * th, s = Math.sin(p) * tv + td;
    const d = [a[0] + c * r[0] + s * u[0], a[1] + c * r[1] + s * u[1], a[2] + c * r[2] + s * u[2]], n = Math.hypot(...d);
    pts.push([f.pos[0] + d[0] / n * L, f.pos[2] + d[2] / n * L]);
  }
  return envolvente(pts);
}
function envolvente(p) {
  p = p.slice().sort((A, B) => A[0] - B[0] || A[1] - B[1]);
  const x = (o, A, B) => (A[0] - o[0]) * (B[1] - o[1]) - (A[1] - o[1]) * (B[0] - o[0]), lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && x(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q) }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && x(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q) }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
function angulosHaz(f) {
  const c = F.FOCOS[f.tipo], p = F.perfil(f);
  if (c.angular) { const [bh, bv, d] = c.angular, k = c.campoSobreHaz || 1.5; return { haz: [bh / 2, bv / 2], campo: [bh * k / 2, bv * k / 2], despl: d } }
  if (c.extensa) return { haz: [60, 60], campo: [84, 84], despl: 0 };
  return { haz: [p.beamDeg / 2, p.beamDeg / 2], campo: [p.fieldDeg / 2, p.fieldDeg / 2], despl: 0 };
}

function accesorios(f) {
  const out = [], c = F.FOCOS[f.tipo];
  if (c.palas && f.palas && Object.values(f.palas).some(b => b != null && b < 90)) out.push('palas');
  if (c.cuchillas && f.cuchillas && Object.values(f.cuchillas).some(q => q > 0)) out.push('cuchillas');
  if (c.cuchillas && f.iris > 0) out.push('iris ' + Math.round(f.iris * 100) + ' %');
  if (c.cuchillas && f.gobo && F.GOBOS[f.gobo]) out.push('gobo ' + F.GOBOS[f.gobo].nombre.toLowerCase());
  if (f.tipo === 'recorte' && (f.enfoque ?? 0) > 0.3) out.push('borde ' + ((f.enfoque ?? 0) > 0.7 ? 'blando' : 'medio'));
  const m = f.modificador?.tipo && F.admite(f.tipo, f.modificador.tipo) ? f.modificador.tipo : null;
  if (m) out.push(m === 'snoot' ? 'snoot' : (F.DIFUSORES[m]?.nombre || m).toLowerCase());
  return out.join(', ') || '—';
}

// Datos de la ficha técnica, uno por luminaria, en el orden del estado.
export function ficha(estado, { nombreLum = f => f.nombre || f.id, zPared = -2.6 } = {}) {
  const c = estado.geometria?.centro || F.SUJETO.centro;
  return estado.luminarias.map((f, i) => {
    const on = f.encendida !== false && (f.nivel ?? 100) > 0, o = orientacion(f), cat = F.FOCOS[f.tipo];
    let E = null; if (on) { try { E = F.medir(estado, 'sujeto', f.id) } catch { E = null } }
    return {
      n: i + 1, id: f.id, nombre: nombreLum(f), tipo: (cat?.nombre || f.tipo).replace(/ \(.*\)/, ''), familia: familia(f.tipo), on,
      altura: f.pos[1], dSujeto: Math.hypot(f.pos[0] - c[0], f.pos[1] - c[1], f.pos[2] - c[2]), dFondo: f.pos[2] - zPared,
      pan: o.pan, tilt: o.tilt, dimmer: f.nivel ?? 100, cct: F.cctEfectiva(f), filtro: F.FILTROS[f.filtro]?.nombre || '—', accesorios: accesorios(f), E,
    };
  });
}

// Símbolo de una luminaria, con el frente hacia +x (se gira con el pan).
function siluetaFoco(fam, on, color, anchoMm) {
  const st = on ? `fill="${color}" stroke="#111" stroke-width="0.3"` : `fill="#fff" stroke="#888" stroke-width="0.3" stroke-dasharray="0.8 0.6"`;
  const ln = on ? '#111' : '#888';
  switch (fam) {
    case 'fresnel': return `<rect x="-3.6" y="-2.5" width="6.2" height="5" rx="0.6" ${st}/><rect x="2.6" y="-2.1" width="1.2" height="4.2" ${st}/><path d="M3.0 -1.7V1.7M3.4 -1.7V1.7" stroke="${ln}" stroke-width="0.2"/>`;
    case 'pc': return `<rect x="-3.6" y="-2.5" width="6.2" height="5" rx="0.6" ${st}/><path d="M2.6 -2.1Q4.2 0 2.6 2.1Z" ${st}/>`;
    case 'recorte': return `<rect x="-4" y="-2.3" width="4.2" height="4.6" rx="0.5" ${st}/><path d="M0.2 -1.7L4.6 -1.1L4.6 1.1L0.2 1.7Z" ${st}/><path d="M1.6 -1.5V1.5" stroke="${ln}" stroke-width="0.2"/>`;
    case 'par': return `<rect x="-3" y="-2.6" width="5.6" height="5.2" rx="0.4" ${st}/><circle cx="-0.2" cy="0" r="1.7" fill="none" stroke="${ln}" stroke-width="0.25"/>`;
    case 'abierta': return `<path d="M-3 -1.6L2.6 -2.8L2.6 2.8L-3 1.6Z" ${st}/><path d="M2.6 -2.8V2.8" stroke="${ln}" stroke-width="0.5"/>`;
    default: { const h = Math.max(4, anchoMm) / 2; return `<rect x="-1" y="${-h}" width="2" height="${2 * h}" ${st}/><path d="M1 ${-h}V${h}" stroke="${ln}" stroke-width="0.55"/>` }
  }
}
// Iconos cenitales de estudio: trípode, cuerpo, lente y modificadores. Tamaño gráfico de los cuerpos no a escala.
function simbolo(fam,on,color,anchoMm,f=null,s=20){
 const tinta=on?'#475662':'#a0a5aa', pies='<path d="M0 0L-4.8 0M0 0L2.4 -4.15M0 0L2.4 4.15" stroke="'+tinta+'" stroke-width=".6" stroke-linecap="round" fill="none"/>';
 let extra='';
 if(f?.palas&&F.FOCOS[f.tipo]?.palas){
 const a=Object.values(f.palas).some(v=>v<90);
 extra='<path d="M3 -2.2L'+(a?4.6:5.2)+' -3.2L'+(a?5.0:5.6)+' -2.6L3 -1.7ZM3 2.2L'+(a?4.6:5.2)+' 3.2L'+(a?5.0:5.6)+' 2.6L3 1.7Z" fill="#43505a" stroke="'+tinta+'" stroke-width=".2"/>';
 }
 return pies+siluetaFoco(fam,on,color,anchoMm)+extra;
}
const colorHex = f => { const c = F.colorLuz(f).map(x => Math.min(1, x)), m = Math.max(...c), t = c.map(x => 0.55 + 0.45 * (x / m)); return '#' + t.map(x => Math.round(Math.min(1, x) * 255).toString(16).padStart(2, '0')).join('') };

// Lámina completa. opciones: titulo, alumno, fecha, nombreLum(f), papel {ancho, zPared, radio}.
export function lamina(estado, opciones = {}) {
  const papel = opciones.papel || { ancho: 4.6, zPared: -2.6, radio: 0.9 }, zP = papel.zPared;
  const c = estado.geometria?.centro || F.SUJETO.centro, cam = [c[0], c[2] + 3];
  const filas = ficha(estado, { nombreLum: opciones.nombreLum, zPared: zP });

  // Extensión de la planta y escala normalizada que cabe en el recuadro.
  let x0 = -papel.ancho / 2 - 0.3, x1 = papel.ancho / 2 + 0.3, z0 = zP - 0.35, z1 = Math.max(cam[1] + 0.6, c[2] + 1.5);
  for (const f of estado.luminarias) { x0 = Math.min(x0, f.pos[0] - 0.5); x1 = Math.max(x1, f.pos[0] + 0.5); z0 = Math.min(z0, f.pos[2] - 0.5); z1 = Math.max(z1, f.pos[2] + 0.5) }
  const caja = { x: M, y: 22, w: 138, h: 150 }, ex = x1 - x0, ez = z1 - z0;
  const escala = ESCALAS.find(e => ex * 1000 / e <= caja.w && ez * 1000 / e <= caja.h) || 150, s = 1000 / escala;
  const ox = caja.x + (caja.w - ex * s) / 2 - x0 * s, oy = caja.y + (caja.h - ez * s) / 2 - z0 * s;
  const X = x => ox + x * s, Y = z => oy + z * s, P = (x, z) => `${X(x).toFixed(2)},${Y(z).toFixed(2)}`;
  const o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${A4.w} ${A4.h}" width="${A4.w}mm" height="${A4.h}mm" font-family="${FUENTE}">`);
  o.push(`<rect width="${A4.w}" height="${A4.h}" fill="#fff"/>`);
  o.push(`<rect x="${M}" y="7" width="1.7" height="9" fill="#176879"/><text x="${M+4}" y="9.5" font-size="2.3" font-weight="700" letter-spacing=".3" fill="#176879">MTA LAB · ESTUDIO FOTOGRÁFICO</text><text x="${M+4}" y="16" font-size="5" font-weight="700" fill="#142a35">Planta de iluminación</text>`);
  o.push(`<text x="${A4.w - M}" y="15" font-size="3.4" text-anchor="end" fill="#333">${esc(opciones.titulo || 'Esquema de iluminación')}</text>`);
  o.push(`<line x1="${M}" y1="18" x2="${A4.w - M}" y2="18" stroke="#111" stroke-width="0.4"/>`);
  o.push(`<defs><clipPath id="pl-clip"><rect x="${caja.x}" y="${caja.y}" width="${caja.w}" height="${caja.h}"/></clipPath>
    <marker id="pl-fl" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="#111"/></marker></defs>`);
  o.push(`<g clip-path="url(#pl-clip)">`);
  // Cuadrícula de 0,5 m y cotas cada metro con origen en el sujeto.
  for (let x = Math.ceil((x0 - c[0]) * 2) / 2; x <= x1 - c[0]; x += 0.5) { const g = Math.abs(x % 1) < 1e-6; o.push(`<line x1="${X(x + c[0])}" y1="${caja.y}" x2="${X(x + c[0])}" y2="${caja.y + caja.h}" stroke="${g ? '#cfd3d8' : '#e8eaed'}" stroke-width="${g ? 0.25 : 0.15}"/>`) }
  for (let z = Math.ceil((z0 - c[2]) * 2) / 2; z <= z1 - c[2]; z += 0.5) { const g = Math.abs(z % 1) < 1e-6; o.push(`<line x1="${caja.x}" y1="${Y(z + c[2])}" x2="${caja.x + caja.w}" y2="${Y(z + c[2])}" stroke="${g ? '#cfd3d8' : '#e8eaed'}" stroke-width="${g ? 0.25 : 0.15}"/>`) }
  // Fondo: papel y comienzo de la escocia.
  o.push(`<rect x="${X(-papel.ancho/2)}" y="${Y(zP)}" width="${papel.ancho*s}" height="${Math.max(0,Y(Math.min(z1,zP+5.5))-Y(zP))}" fill="#e6edf0" opacity=".28"/>`);
  o.push(`<rect x="${X(-papel.ancho / 2)}" y="${Y(zP) - 1.2}" width="${papel.ancho * s}" height="1.2" fill="#344955"/>`);
  o.push(`<line x1="${X(-papel.ancho / 2)}" y1="${Y(zP + papel.radio)}" x2="${X(papel.ancho / 2)}" y2="${Y(zP + papel.radio)}" stroke="#888" stroke-width="0.25" stroke-dasharray="1.2 0.8"/>`);
  o.push(`<text x="${X(0)}" y="${Y(zP) - 2}" font-size="2.6" text-anchor="middle" fill="#333">Fondo (ciclorama) · línea discontinua: comienzo de la curva</text>`);
  // Conos del haz (proyección en planta), primero los de luces apagadas.
  const orden = filas.map((r, i) => i).sort((a, b) => filas[a].on - filas[b].on);
  for (const i of orden) {
    const f = estado.luminarias[i], r = filas[i], A = angulosHaz(f), L = F.FOCOS[f.tipo].extensa ? 1 : alcanceEje(f, zP, c);
    if(!r.on) continue;
    const campo = conoEnPlanta(f, A.campo[0], A.campo[1], A.despl, L), haz = conoEnPlanta(f, A.haz[0], A.haz[1], A.despl, L);
    const col = r.on ? colorHex(f) : '#999';
    o.push(`<polygon points="${campo.map(q => P(q[0], q[1])).join(' ')}" fill="none" stroke="${r.on ? '#7a7f87' : '#bbb'}" stroke-width="0.2" stroke-dasharray="1 0.8"/>`);
    if (r.on) o.push(`<polygon points="${haz.map(q => P(q[0], q[1])).join(' ')}" fill="${col}" fill-opacity="0.17" stroke="#98a5ab" stroke-width="0.2"/>`);
  }
  // Rebote.
  for (const rb of estado.rebotes || []) if (rb.activo) {
    const n = rb.normal, eu = [-n[2], n[0]], l = Math.hypot(...eu) || 1, h = rb.ancho / 2;
    o.push(`<line x1="${X(rb.pos[0] - eu[0] / l * h)}" y1="${Y(rb.pos[2] - eu[1] / l * h)}" x2="${X(rb.pos[0] + eu[0] / l * h)}" y2="${Y(rb.pos[2] + eu[1] / l * h)}" stroke="#2a6fb0" stroke-width="0.9"/>`);
    o.push(`<text x="${X(rb.pos[0]) + 2}" y="${Y(rb.pos[2]) + 4}" font-size="2.4" fill="#2a6fb0">Rebote ${esc(F.REBOTES[rb.tipo]?.nombre.toLowerCase() || '')}</text>`);
  }
  // Sujeto: peana o personas, con la dirección a la que mira.
  const personas = estado.geometria?.personas;
  if (personas?.length) {
    for (const p of personas) {
      const q = p.punto?.pos || p.pos, n = p.punto?.normal || [0, 0, 1]; if (!q) continue;
      const ang = deg(Math.atan2(n[2], n[0]));
      o.push(`<g transform="translate(${P(q[0] - n[0] * 0.1, q[2] - n[2] * 0.1)}) rotate(${ang.toFixed(1)})"><ellipse rx="${0.13 * s}" ry="${0.24 * s}" fill="#e9e3d8" stroke="#333" stroke-width="0.3"/><circle r="${0.1 * s}" fill="#d9cbb5" stroke="#333" stroke-width="0.25"/><path d="M${0.1 * s} 0L${0.17 * s} 0" stroke="#333" stroke-width="0.4"/></g>`);
    }
  } else {
    const g = rad(estado.giroSujeto || 0), d = [Math.sin(g), Math.cos(g)];
    o.push(`<rect x="${X(c[0] - 0.2)}" y="${Y(c[2] - 0.2)}" width="${0.4 * s}" height="${0.4 * s}" fill="#e9e3d8" stroke="#333" stroke-width="0.3"/>`);
    o.push(`<line x1="${X(c[0])}" y1="${Y(c[2])}" x2="${X(c[0] + d[0] * 0.38)}" y2="${Y(c[2] + d[1] * 0.38)}" stroke="#333" stroke-width="0.35" marker-end="url(#pl-fl)"/>`);
  }
  o.push(`<circle cx="${X(c[0])}" cy="${Y(c[2])}" r="0.6" fill="#c0392b"/><text x="${X(c[0]) + 0.3 * s}" y="${Y(c[2]) + 0.9}" font-size="2.4" fill="#c0392b" stroke="#fff" stroke-width="0.5" paint-order="stroke">Sujeto</text>`);
  // Cámara (posición de la vista Cámara del simulador).
  o.push(`<g transform="translate(${P(cam[0], cam[1])})"><rect x="-2.6" y="-1.2" width="5.2" height="4" rx="0.5" fill="#333"/><path d="M-1.4 -1.2L-2 -3.2L2 -3.2L1.4 -1.2Z" fill="#333"/><text y="6" font-size="2.4" text-anchor="middle" fill="#333">Cámara</text></g>`);
  // Cota sujeto-fondo.
  { const xc = X(c[0]) - 4; o.push(`<line x1="${xc}" y1="${Y(zP)}" x2="${xc}" y2="${Y(c[2])}" stroke="#111" stroke-width="0.25" marker-start="url(#pl-fl)" marker-end="url(#pl-fl)"/><text transform="translate(${xc - 1},${(Y(zP) + Y(c[2])) / 2}) rotate(-90)" font-size="2.4" text-anchor="middle" fill="#111">${fmt(c[2] - zP)} m</text>`) }
  // Luminarias: línea al sujeto con su distancia en planta, símbolo girado según el pan y número.
  filas.forEach((r, i) => {
    const f = estado.luminarias[i], o2 = orientacion(f), h = Math.hypot(o2.a[0], o2.a[2]), ang = h > 0.05 ? deg(Math.atan2(o2.a[2], o2.a[0])) : 90;
    const dh = Math.hypot(f.pos[0] - c[0], f.pos[2] - c[2]);
    o.push(`<line x1="${X(f.pos[0])}" y1="${Y(f.pos[2])}" x2="${X(c[0])}" y2="${Y(c[2])}" stroke="${r.on ? '#555' : '#aaa'}" stroke-width="0.15" stroke-dasharray="0.6 0.9"/>`);
    const mx = (X(f.pos[0]) * 0.55 + X(c[0]) * 0.45), my = (Y(f.pos[2]) * 0.55 + Y(c[2]) * 0.45);
    o.push(`<text x="${mx.toFixed(2)}" y="${(my - 0.8).toFixed(2)}" font-size="2.1" text-anchor="middle" fill="#555" stroke="#fff" stroke-width="0.6" paint-order="stroke">${fmt(dh)} m</text>`);
    o.push(`<g transform="translate(${P(f.pos[0], f.pos[2])}) rotate(${ang.toFixed(1)})">${simbolo(r.familia, r.on, colorHex(f), (F.FOCOS[f.tipo].ancho || 0.6) * s,f,s)}</g>`);
    if(f.modificador?.tipo && f.modificador.tipo!=='snoot' && F.admite(f.tipo,f.modificador.tipo)){ const d=f.modificador.distancia??.6,w=(f.modificador.tam??1)*s, cx=X(f.pos[0]+o2.a[0]*d),cy=Y(f.pos[2]+o2.a[2]*d);o.push(`<g transform="translate(${cx},${cy}) rotate(${ang})"><rect x="-0.8" y="${-w/2}" width="1.6" height="${w}" fill="#f3f8fa" stroke="#317b89" stroke-width=".35"/><path d="M0 ${-w/2}V${w/2}" stroke="#317b89" stroke-dasharray=".8 .5" stroke-width=".2"/></g>`); }
    if (h <= 0.05) o.push(`<circle cx="${X(f.pos[0])}" cy="${Y(f.pos[2])}" r="0.9" fill="none" stroke="#111" stroke-width="0.25"/>`);
    const bx = X(f.pos[0]) - (h > 0.05 ? o2.a[0] / h : 0) * 7, by = Y(f.pos[2]) - (h > 0.05 ? o2.a[2] / h : -1) * 7;
    o.push(`<circle cx="${bx.toFixed(2)}" cy="${by.toFixed(2)}" r="2.1" fill="${r.on ? '#111' : '#fff'}" stroke="#111" stroke-width="0.3"/><text x="${bx.toFixed(2)}" y="${(by + 1).toFixed(2)}" font-size="2.8" font-weight="700" text-anchor="middle" fill="${r.on ? '#fff' : '#111'}">${r.n}</text>`);
    o.push(`<text x="${(bx + 2.8).toFixed(2)}" y="${(by + 3.6).toFixed(2)}" font-size="2" fill="#333" stroke="#fff" stroke-width="0.5" paint-order="stroke">h ${fmt(r.altura)} m</text>`);
  });
  o.push(`</g><rect x="${caja.x}" y="${caja.y}" width="${caja.w}" height="${caja.h}" fill="none" stroke="#111" stroke-width="0.35"/>`);
  // Cotas en el borde: metros desde el sujeto.
  for (let x = Math.ceil(x0 - c[0]); x <= x1 - c[0]; x++) o.push(`<text x="${X(x + c[0])}" y="${caja.y - 1}" font-size="2.2" text-anchor="middle" fill="#555">${fmt(x, 0)}</text>`);
  for (let z = Math.ceil(z0 - c[2]); z <= z1 - c[2]; z++) o.push(`<text x="${caja.x + caja.w + 1}" y="${Y(z + c[2]) + 0.8}" font-size="2.2" fill="#555">${fmt(z, 0)}</text>`);
  // Leyenda y escala.
  const lx = caja.x + caja.w + 7; let ly = caja.y + 4;
  o.push(`<text x="${lx}" y="${ly}" font-size="3" font-weight="700" fill="#111">Leyenda</text>`); ly += 5;
  const fams = [...new Set(filas.map(r => r.familia))];
  for (const fam of (fams.length ? fams : ['fresnel'])) { o.push(`<g transform="translate(${lx + 4},${ly})">${simbolo(fam, true, '#fff4d6', 8)}</g><text x="${lx + 10}" y="${ly + 1}" font-size="2.2" fill="#111">${NOMBRE_FAMILIA[fam]}</text>`); ly += 7 }
  o.push(`<g transform="translate(${lx + 4},${ly})">${simbolo('fresnel', false, '#fff', 8)}</g><text x="${lx + 10}" y="${ly + 1}" font-size="2.2" fill="#111">Apagada (trazo gris)</text>`); ly += 7;
  o.push(`<circle cx="${lx + 4}" cy="${ly}" r="2.1" fill="#111"/><text x="${lx + 4}" y="${ly + 1}" font-size="2.8" font-weight="700" text-anchor="middle" fill="#fff">1</text><text x="${lx + 10}" y="${ly + 1}" font-size="2.2" fill="#111">Nº de luminaria (ficha)</text>`); ly += 6;
  o.push(`<text x="${lx + 10}" y="${ly + 1}" font-size="2.2" fill="#111">h: altura del foco</text>`); ly += 6;
  o.push(`<rect x="${lx}" y="${ly - 2}" width="8" height="4" fill="#ffe9b0" fill-opacity="0.6" stroke="#9a8a5a" stroke-width="0.2"/><text x="${lx + 10}" y="${ly + 1}" font-size="2.2" fill="#111">Haz (50 % del pico)</text>`); ly += 6;
  o.push(`<rect x="${lx}" y="${ly - 2}" width="8" height="4" fill="none" stroke="#7a7f87" stroke-width="0.2" stroke-dasharray="1 0.8"/><text x="${lx + 10}" y="${ly + 1}" font-size="2.2" fill="#111">Campo (10 % del pico)</text>`); ly += 5;
  for (const t of ['Proyección en planta del cono, con', 'su inclinación y apertura, hasta que', 'el eje toca el suelo o el fondo.', 'No es la zona iluminada sobre', 'las superficies. Sin palas ni cuchillas.', 'Iconos de equipo no a escala.']) { o.push(`<text x="${lx}" y="${ly + 1}" font-size="2" fill="#555">${t}</text>`); ly += 3 }
  ly += 3; o.push(`<text x="${lx}" y="${ly}" font-size="2.2" fill="#111">Cotas en metros desde el sujeto.</text>`); ly += 3.2;
  o.push(`<text x="${lx}" y="${ly}" font-size="2.2" fill="#111">Cuadrícula de 0,5 m.</text>`); ly += 6;
  const tramo = 2*s > A4.w-M-lx-2 ? .5 : 1, ss=s*tramo;
  o.push(`<rect x="${lx}" y="${ly}" width="${ss}" height="1.4" fill="#111"/><rect x="${lx + ss}" y="${ly}" width="${ss}" height="1.4" fill="#fff" stroke="#111" stroke-width="0.25"/>`);
  o.push(`<text x="${lx}" y="${ly + 4.4}" font-size="2.2" fill="#111">0</text><text x="${lx + ss}" y="${ly + 4.4}" font-size="2.2" text-anchor="middle" fill="#111">${fmt(tramo,tramo===.5?1:0)}</text><text x="${lx + 2 * ss}" y="${ly + 4.4}" font-size="2.2" text-anchor="middle" fill="#111">${2*tramo} m</text>`);
  o.push(`<text x="${lx}" y="${ly + 9}" font-size="3.2" font-weight="700" fill="#111">Escala 1:${escala}</text>`);

  // Ficha técnica.
  const ty = caja.y + caja.h + 9;
  o.push(`<text x="${M}" y="${ty}" font-size="4" font-weight="700" fill="#111">Ficha técnica</text>`);
  const cols = [['Nº', 6, 'c'], ['Nombre', 21, 'l'], ['Tipo', 18, 'l'], ['Estado', 12, 'l'], ['Alt. (m)', 11, 'r'], ['D. suj. (m)', 13, 'r'], ['D. fondo (m)', 14, 'r'], ['Pan (°)', 10, 'r'], ['Tilt (°)', 10, 'r'], ['Dim. (%)', 11, 'r'], ['CCT (K)', 11, 'r'], ['Filtro', 20, 'l'], ['Accesorios', 21, 'l'], ['E (lx)', 10, 'r']];
  const total = cols.reduce((a, q) => a + q[1], 0), k = (A4.w - 2 * M) / total, rh = Math.min(6, (A4.h - 34 - ty - 22) / Math.max(1, filas.length + 1));
  let yy = ty + 3, xx = M;
  o.push(`<rect x="${M}" y="${yy}" width="${A4.w - 2 * M}" height="${rh}" fill="#234957"/>`);
  for (const [t, w, al] of cols) { const tx = al === 'r' ? xx + w * k - 1 : al === 'c' ? xx + w * k / 2 : xx + 1; o.push(`<text x="${tx.toFixed(2)}" y="${(yy + rh * 0.66).toFixed(2)}" font-size="2" font-weight="700" text-anchor="${al === 'r' ? 'end' : al === 'c' ? 'middle' : 'start'}" fill="#fff">${t}</text>`); xx += w * k }
  const corta = (t, w) => cortaMm(t, w * k, 2.2);
  filas.forEach((r, i) => {
    yy += rh; xx = M; if (i % 2) o.push(`<rect x="${M}" y="${yy}" width="${A4.w - 2 * M}" height="${rh}" fill="#f2f3f5"/>`);
    const vals = [r.n, r.nombre, r.tipo, r.on ? 'encendida' : 'apagada', fmt(r.altura), fmt(r.dSujeto), fmt(r.dFondo), fmt(r.pan, 0), fmt(r.tilt, 0), fmt(r.dimmer, 0), Math.round(r.cct), r.filtro, r.accesorios, r.E == null ? '—' : r.E === 0 ? '0' : r.E < 1 ? '<1' : Math.round(r.E)];
    cols.forEach(([, w, al], j) => { const tx = al === 'r' ? xx + w * k - 1 : al === 'c' ? xx + w * k / 2 : xx + 1; o.push(`<text x="${tx.toFixed(2)}" y="${(yy + rh * 0.66).toFixed(2)}" font-size="2.2" text-anchor="${al === 'r' ? 'end' : al === 'c' ? 'middle' : 'start'}" fill="${r.on || j === 0 ? '#111' : '#888'}">${esc(corta(vals[j], w))}</text>`); xx += w * k });
  });
  o.push(`<line x1="${M}" y1="${yy + rh}" x2="${A4.w - M}" y2="${yy + rh}" stroke="#111" stroke-width="0.3"/>`);
  let ny = yy + rh + 4;
  let Et = null; try { Et = F.medir(estado, 'sujeto', 'todas') } catch {}
  for (const t of [
    'Pan: 0° hacia el fondo, positivo hacia la derecha de cámara. Tilt: ángulo sobre la horizontal, negativo hacia abajo.',
    'Dist. suj.: en línea recta del foco al centro del sujeto. Dist. fondo: en horizontal hasta el papel. CCT: con el filtro de corrección aplicado.',
    `E suj.: iluminancia en la cara, hacia cámara, de cada luz sola (modelo del simulador). Total con rebote y ambiente: ${Et == null ? '—' : Math.round(Et) + ' lx'}.`,
  ]) { o.push(`<text x="${M}" y="${ny}" font-size="2.1" fill="#444">${esc(t)}</text>`); ny += 3.2 }

  // Observaciones (para el alumno) y cajetín.
  const cy = A4.h - M - 16, cw = A4.w - 2 * M;
  if (cy - ny > 18) {
    const oy0 = ny + 2; o.push(`<text x="${M}" y="${oy0 + 3}" font-size="2.6" font-weight="700" fill="#111">Observaciones</text>`);
    for (let yl = oy0 + 10; yl < cy - 4; yl += 7) o.push(`<line x1="${M}" y1="${yl}" x2="${A4.w - M}" y2="${yl}" stroke="#c9cdd2" stroke-width="0.2"/>`);
    if (opciones.observaciones) o.push(`<text x="${M}" y="${oy0 + 9}" font-size="2.8" fill="#111">${esc(cortaMm(opciones.observaciones, cw, 2.8))}</text>`);
  }
  o.push(`<rect x="${M}" y="${cy}" width="${cw}" height="16" fill="none" stroke="#111" stroke-width="0.4"/>`);
  const celdas = [['Alumno/a', opciones.alumno || ''], ['Práctica', opciones.titulo || ''], ['Fecha', opciones.fecha || ''], ['Escala', '1:' + escala], ['Plano / laboratorio', 'LX-01 · MTA LAB 2.2']];
  const anchos = [0.24, 0.26, 0.12, 0.1, 0.28]; let cx = M;
  celdas.forEach(([t, v], i) => {
    const w = anchos[i] * cw; if (i) o.push(`<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy + 16}" stroke="#111" stroke-width="0.3"/>`);
    o.push(`<text x="${cx + 1.5}" y="${cy + 4}" font-size="2.2" fill="#666">${t}</text><text x="${cx + 1.5}" y="${cy + 11}" font-size="3" fill="#111">${esc(cortaMm(v, w - 3, 3))}</text>`); cx += w;
  });
  o.push(`</svg>`);
  return { svg: o.join('\n'), escala, filas };
}
