// MTA LAB · 2.2 · Plató 3D · atrezo: estudio, soportes, luminarias y accesorios (solo aspecto, nada de física).
// Modelado con primitivas y perfiles de revolución, materiales diferenciados y texturas pequeñas generadas en canvas.
import * as T from '../comun3d/vendor/three-mtalab.js';
import * as F from './fisica.js';

const rad = d => d * Math.PI / 180;

// ---------- texturas procedurales (canvas, sin archivos) ----------
function lienzo(n, pintar, repetir = 1) {
  const c = document.createElement('canvas'); c.width = c.height = n; pintar(c.getContext('2d'), n);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repetir, repetir); t.anisotropy = 4; return t;
}
function ruido(g, n, base, amp, grano = 1) {
  const img = g.createImageData(n, n), d = img.data;
  for (let i = 0; i < n * n; i++) { const v = base + (Math.random() - 0.5) * amp; d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = v; d[4 * i + 3] = 255 }
  g.putImageData(img, 0, 0); if (grano > 1) { g.globalAlpha = 0.5; g.drawImage(g.canvas, 0, 0, n / grano, n / grano, 0, 0, n, n); g.globalAlpha = 1 }
}
const TEX = {};
function texturas() {
  if (TEX.ok) return TEX;
  TEX.ok = true;
  // Suelo de estudio: cemento pulido oscuro con manchas suaves
  TEX.suelo = lienzo(256, (g, n) => { ruido(g, n, 70, 26, 4); g.globalAlpha = 0.08; for (let i = 0; i < 40; i++) { g.fillStyle = Math.random() < .5 ? '#000' : '#fff'; g.beginPath(); g.arc(Math.random() * n, Math.random() * n, 6 + Math.random() * 30, 0, 7); g.fill() } }, 6);
  // Papel del fondo: casi liso, con fibra muy fina
  TEX.papel = lienzo(128, (g, n) => ruido(g, n, 236, 8), 8);
  // Tela de difusión: trama fina
  TEX.tela = lienzo(64, (g, n) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < n; i += 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(n, i); g.stroke() } }, 6);
  // Rebote plateado: lámina arrugada
  TEX.arrugas = lienzo(256, (g, n) => { ruido(g, n, 200, 40, 6); g.globalAlpha = 0.25; for (let i = 0; i < 90; i++) { g.strokeStyle = Math.random() < .5 ? '#fff' : '#777'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(Math.random() * n, Math.random() * n); g.lineTo(Math.random() * n, Math.random() * n); g.stroke() } }, 2);
  // Lente Fresnel: anillos concéntricos
  TEX.fresnel = lienzo(256, (g, n) => { const r = n / 2; const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, '#fbf7ef'); gr.addColorStop(1, '#c9cbcf'); g.fillStyle = gr; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(80,80,90,.35)'; for (let k = 1; k < 9; k++) { g.lineWidth = 2; g.beginPath(); g.arc(r, r, r * k / 9, 0, 7); g.stroke() } });
  // Panel LED: rejilla de diodos detrás de un difusor
  TEX.leds = lienzo(256, (g, n) => { g.fillStyle = '#e9e7e2'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(255,255,255,.9)'; for (let y = 8; y < n; y += 16) for (let x = 8; x < n; x += 16) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() } });
  return TEX;
}

// ---------- materiales con carácter distinto ----------
const M = {};
export function materiales() {
  if (M.ok) return M;
  const t = texturas();
  Object.assign(M, {
    ok: true,
    suelo: new T.MeshStandardMaterial({ color: '#4a4b4e', roughness: 0.62, metalness: 0, map: t.suelo }),
    pared: new T.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.95 }),
    papel: new T.MeshStandardMaterial({ color: '#cfd0d2', roughness: 0.97, map: t.papel }),
    pintura: new T.MeshStandardMaterial({ color: '#26282d', roughness: 0.45, metalness: 0.35 }),        // pintura negra de los focos
    pinturaGris: new T.MeshStandardMaterial({ color: '#3a3d44', roughness: 0.45, metalness: 0.35 }),
    aluminio: new T.MeshStandardMaterial({ color: '#b6bbc1', roughness: 0.32, metalness: 0.9 }),         // pies y tubos
    acero: new T.MeshStandardMaterial({ color: '#7d8389', roughness: 0.4, metalness: 0.85 }),
    goma: new T.MeshStandardMaterial({ color: '#0d0d0e', roughness: 0.9, metalness: 0 }),                // pies de goma, mandos
    naranja: new T.MeshStandardMaterial({ color: '#ff8a2a', roughness: 0.45, metalness: 0.1 }),          // mandos de ajuste
    rejilla: new T.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.8, metalness: 0.2, side: T.DoubleSide }),
    pala: new T.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.6, metalness: 0.35, side: T.DoubleSide }),
    tela: new T.MeshStandardMaterial({ color: '#f6f4ee', roughness: 1, map: t.tela, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false }),
    peana: new T.MeshStandardMaterial({ color: '#3b3d42', roughness: 0.75, metalness: 0.05 }),
    madera: new T.MeshStandardMaterial({ color: '#6b5640', roughness: 0.8 }),
    saco: new T.MeshStandardMaterial({ color: '#2a2b22', roughness: 1 }),
  });
  return M;
}
export function malla(geo, mat, padre, sombra = true) { const m = new T.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; if (padre) padre.add(m); return m }
const tubo = (a, b, r, mat, padre, seg = 10) => { // cilindro entre dos puntos
  const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), m = malla(new T.CylinderGeometry(r, r, L, seg), mat, padre);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m;
};

// ---------- estudio ----------
export const PAPEL = { ancho: 4.6, zPared: -2.6, radio: 0.9, alto: 3.2 };
export function estudio() {
  const g = new T.Group(), m = materiales();
  // Sala: suelo de cemento y paredes oscuras lejanas (sugieren el espacio sin distraer)
  malla(new T.PlaneGeometry(16, 14).rotateX(-Math.PI / 2).translate(0, 0, 0.5), m.suelo, g, false);
  const sala = new T.Mesh(new T.BoxGeometry(16, 6, 14), m.pared); sala.material = m.pared.clone(); sala.material.side = T.BackSide; sala.position.set(0, 3, 0.5); sala.receiveShadow = true; g.add(sala);
  // Fondo continuo: suelo de papel, curva y caída desde el rollo
  const { ancho, zPared, radio, alto } = PAPEL, pts = [[1.4, 0.003]];
  for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI / 2; pts.push([zPared + radio - Math.sin(t) * radio, 0.003 + radio - Math.cos(t) * radio]) }
  pts.push([zPared, alto]);
  const pos = [], uv = [], idx = []; let acum = 0;
  pts.forEach(([z, y], i) => { if (i) acum += Math.hypot(z - pts[i - 1][0], y - pts[i - 1][1]); pos.push(-ancho / 2, y, z, ancho / 2, y, z); uv.push(0, acum / 2, 1, acum / 2); if (i) { const a = 2 * i - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  malla(geo, m.papel, g, false).name = 'papel';
  // Borde del papel en el suelo (ligeramente levantado y con sombra)
  malla(new T.BoxGeometry(ancho, 0.004, 0.01).translate(0, 0.004, 1.4), m.papel, g, false);
  // Soporte del fondo: dos pies con travesaño, rollo y pinzas
  for (const s of [-1, 1]) {
    const x = s * (ancho / 2 + 0.12), z = zPared - 0.12;
    pieTripode(g, [x, 0, z], 3.35, 0.38);
    malla(new T.CylinderGeometry(0.03, 0.03, 0.06, 12).rotateZ(Math.PI / 2).translate(x - s * 0.05, alto + 0.08, z), m.goma, g);
  }
  tubo([-ancho / 2 - 0.12, alto + 0.12, zPared - 0.12], [ancho / 2 + 0.12, alto + 0.12, zPared - 0.12], 0.016, m.aluminio, g);
  malla(new T.CylinderGeometry(0.075, 0.075, ancho + 0.04, 32).rotateZ(Math.PI / 2).translate(0, alto + 0.08, zPared - 0.04), m.papel, g);
  // Algo de contexto real: un saco de arena y una bandera negra apoyadas al fondo, fuera de cuadro
  const saco = malla(new T.CapsuleGeometry(0.08, 0.3, 6, 12).rotateZ(Math.PI / 2), m.saco, g); saco.position.set(-ancho / 2 - 0.12, 0.08, zPared + 0.15);
  return g;
}

// ---------- peana del sujeto ----------
export function peana(alto) {
  const g = new T.Group(), m = materiales(); g.name = 'peana';
  malla(new T.BoxGeometry(0.34, alto - 0.04, 0.34).translate(0, (alto - 0.04) / 2, 0), m.peana, g);
  malla(new T.BoxGeometry(0.4, 0.04, 0.4).translate(0, alto - 0.02, 0), m.pinturaGris, g);
  malla(new T.BoxGeometry(0.38, 0.03, 0.38).translate(0, 0.015, 0), m.pinturaGris, g);
  return g;
}

// ---------- pie de foco: trípode con columna extensible, tirantes y zapatas ----------
export function pieTripode(padre, base, alto, abre = 0.34) {
  const g = new T.Group(), m = materiales(); g.position.set(...base); if (padre) padre.add(g);
  const yCollar = 0.55;
  const col1 = malla(new T.CylinderGeometry(0.019, 0.019, yCollar + 0.45, 14).translate(0, (yCollar + 0.45) / 2, 0), m.aluminio, g);
  malla(new T.CylinderGeometry(0.026, 0.026, 0.06, 14).translate(0, yCollar, 0), m.pintura, g);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5, px = Math.cos(a) * abre, pz = Math.sin(a) * abre;
    tubo([0, yCollar, 0], [px, 0.025, pz], 0.011, m.aluminio, g, 8);
    tubo([0, 0.3, 0], [px * 0.55, yCollar * 0.45 * 0.9, pz * 0.55], 0.006, m.acero, g, 6);
    malla(new T.CylinderGeometry(0.022, 0.026, 0.03, 10).translate(px, 0.015, pz), m.goma, g);
  }
  // segunda sección (más fina): se escala en altura desde fuera
  const col2 = malla(new T.CylinderGeometry(0.014, 0.014, 1, 12).translate(0, 0.5, 0), m.aluminio, g);
  col2.position.y = yCollar + 0.4;
  malla(new T.CylinderGeometry(0.021, 0.021, 0.05, 12).translate(0, yCollar + 0.42, 0), m.pintura, g);
  malla(new T.CylinderGeometry(0.006, 0.006, 0.05, 6).rotateZ(Math.PI / 2).translate(0.035, yCollar + 0.42, 0), m.naranja, g);
  return { g, col: col2, base: yCollar + 0.4, ajustar: altura => { col2.scale.y = Math.max(0.05, altura - (yCollar + 0.4)); if (alto) {} } };
}

// ---------- cuerpos de luminaria (local: +z = haz, origen en el eje de la horquilla) ----------
function perfilRev(pts, seg = 40) { return new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg).rotateX(Math.PI / 2) } // eje de revolución → +z
export function cuerpo(tipo, lentes) {
  const g = new T.Group(), m = materiales(), t = texturas(), cat = F.FOCOS[tipo];
  const lenteMat = (map) => { const l = new T.MeshStandardMaterial({ color: '#d6dadd', roughness: 0.15, metalness: 0, map: map || null, emissive: '#fff1dc', emissiveIntensity: 0, emissiveMap: map || null }); lentes.push(l); return l };
  const asa = (y, w) => { tubo([-w, y, -0.06], [-w, y + 0.06, -0.06], 0.008, m.pintura, g); tubo([w, y, -0.06], [w, y + 0.06, -0.06], 0.008, m.pintura, g); tubo([-w, y + 0.06, -0.06], [w, y + 0.06, -0.06], 0.01, m.goma, g) };
  if (tipo === 'fresnel' || tipo === 'pc' || tipo === 'hmi') {
    // carcasa con aletas de refrigeración y anillo frontal
    malla(perfilRev([[0, -0.2], [0.1, -0.2], [0.125, -0.16], [0.13, 0.1], [0.135, 0.13], [0.118, 0.14]]), m.pintura, g);
    for (let k = 0; k < 5; k++) malla(new T.TorusGeometry(0.133, 0.006, 6, 40).translate(0, 0, -0.1 + k * 0.045), m.pinturaGris, g);
    malla(new T.TorusGeometry(0.115, 0.014, 10, 48).translate(0, 0, 0.14), m.pintura, g);
    malla(new T.CircleGeometry(0.104, 48).translate(0, 0, 0.142), lenteMat(tipo === 'fresnel' || tipo === 'hmi' ? t.fresnel : null), g, false);
    malla(new T.BoxGeometry(0.17, 0.035, 0.2).translate(0, 0.14, -0.04), m.rejilla, g); // chimenea
    asa(0.16, 0.06);
    malla(new T.CylinderGeometry(0.014, 0.014, 0.05, 12).translate(0, -0.15, -0.05), m.naranja, g); // mando del carro
    if(tipo==='hmi'){ g.scale.setScalar(1.35); malla(new T.BoxGeometry(.12,.08,.14).translate(0,-.17,-.1),m.pintura,g); }
  } else if (tipo === 'par' || tipo === 'hmipar') {
    malla(perfilRev([[0.06, -0.24], [0.11, -0.22], [0.13, -0.15], [0.13, 0.18], [0.14, 0.2], [0.122, 0.2]]), m.pintura, g);
    malla(new T.TorusGeometry(0.132, 0.009, 8, 40).translate(0, 0, 0.2), m.aluminio, g);
    malla(new T.CircleGeometry(0.122, 40).translate(0, 0, 0.19), lenteMat(), g, false);
    asa(0.14, 0.05);
    if(tipo==='hmipar') g.scale.setScalar(1.25);
  } else if (tipo === 'recorte') {
    malla(perfilRev([[0.03, -0.32], [0.1, -0.28], [0.14, -0.16], [0.13, -0.06], [0.085, 0.0]]), m.pintura, g); // reflector elipsoidal
    malla(new T.CylinderGeometry(0.075, 0.075, 0.08, 24).rotateX(Math.PI / 2).translate(0, 0, 0.03), m.pinturaGris, g); // plano de cuchillas
    malla(perfilRev([[0.082, 0.07], [0.085, 0.42], [0.09, 0.44], [0.072, 0.44]]), m.pintura, g); // tubo de lentes
    malla(new T.CircleGeometry(0.072, 32).translate(0, 0, 0.43), lenteMat(), g, false);
    for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { tubo([x * 0.06, y * 0.06, 0.03], [x * 0.12, y * 0.12, 0.03], 0.006, m.acero, g); malla(new T.SphereGeometry(0.012, 10, 8).translate(x * 0.125, y * 0.125, 0.03), m.naranja, g) }
    malla(new T.CylinderGeometry(0.012, 0.012, 0.03, 10).translate(0, -0.1, 0.26), m.naranja, g); // enfoque
  } else if (tipo === 'butanito') {
    malla(new T.BoxGeometry(0.2, 0.15, 0.12).translate(0, 0, -0.06), m.pintura, g);
    malla(new T.CylinderGeometry(0.11, 0.07, 0.09, 28, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.04), m.aluminio, g);
    malla(new T.TorusGeometry(0.11, 0.006, 6, 32).translate(0, 0, 0.085), m.pintura, g);
    malla(new T.CylinderGeometry(0.007, 0.007, 0.1, 8).rotateZ(Math.PI / 2).translate(0, 0, 0.04), lenteMat(), g, false);
    tubo([-0.11, 0.08, 0.08], [0.11, 0.08, 0.08], 0.003, m.acero, g, 6); tubo([-0.11, -0.08, 0.08], [0.11, -0.08, 0.08], 0.003, m.acero, g, 6); // rejilla de protección
    asa(0.08, 0.05);
  } else if (cat.angular) {
    const w=tipo==='pallas'?.46:.54, h=tipo==='pallas'?.27:.22;
    malla(new T.BoxGeometry(w+.04,h+.04,.17).translate(0,0,-.09),m.pintura,g);
    malla(new T.PlaneGeometry(w,h).translate(0,0,.005),lenteMat(),g,false);
    for(const x of [-1,1]) malla(new T.BoxGeometry(.025,h+.05,.19).translate(x*(w/2+.012),0,-.08),m.pinturaGris,g);
    const inclinacion=cat.angular[2];
    if(inclinacion) { const reflector=malla(new T.BoxGeometry(w,.035,.15),m.aluminio,g); reflector.position.set(0,-Math.sign(inclinacion)*h/2,.055); reflector.rotation.x=Math.sign(inclinacion)*.45; }
    if(tipo==='pallas') asa(h/2+.03,.09);
  } else if (cat.extensa) {
    const w = cat.ancho, h = cat.alto;
    malla(new T.BoxGeometry(w + 0.05, h + 0.05, 0.045).translate(0, 0, -0.025), m.pintura, g);
    malla(new T.BoxGeometry(w * 0.6, h * 0.5, 0.03).translate(0, 0, -0.06), m.rejilla, g); // fuente/driver trasero
    if(tipo==='tuboLed'||tipo==='fluorescente') { const n=tipo==='tuboLed'?1:4; for(let i=0;i<n;i++) malla(new T.CylinderGeometry(.025,.025,w,20).rotateZ(Math.PI/2).translate(0,(i-(n-1)/2)*h/n,.01),lenteMat(),g,false); } else malla(new T.PlaneGeometry(w, h).translate(0, 0, 0.0), lenteMat(t.leds), g, false);
    for (const s of [-1, 1]) malla(new T.BoxGeometry(0.012, h + 0.05, 0.05).translate(s * (w / 2 + 0.031), 0, -0.02), m.pinturaGris, g);
  }
  return g;
}
export function horquilla(tipo) {
  const g = new T.Group(), m = materiales(), w = F.FOCOS[tipo].extensa ? F.FOCOS[tipo].ancho / 2 + .06 : F.FOCOS[tipo].angular ? .31 : tipo==='hmi'||tipo==='hmipar' ? .19 : tipo === 'recorte' ? 0.16 : 0.155, h = F.FOCOS[tipo].extensa ? Math.max(.12,F.FOCOS[tipo].alto/2+.09) : .2;
  const forma = new T.Shape(); forma.moveTo(-w, 0.02); forma.lineTo(-w, -h); forma.lineTo(w, -h); forma.lineTo(w, 0.02); forma.lineTo(w - 0.018, 0.02); forma.lineTo(w - 0.018, -h + 0.018); forma.lineTo(-w + 0.018, -h + 0.018); forma.lineTo(-w + 0.018, 0.02);
  malla(new T.ExtrudeGeometry(forma, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), m.pintura, g);
  for (const s of [-1, 1]) malla(new T.CylinderGeometry(0.022, 0.022, 0.02, 16).rotateZ(Math.PI / 2).translate(s * (w + 0.012), 0, 0), m.naranja, g); // mandos de tilt
  malla(new T.CylinderGeometry(0.014, 0.014, 0.06, 12).translate(0, -h - 0.03, 0), m.acero, g); // espiga
  return g;
}
// Palas: 'der' es la derecha vista desde detrás del foco (-x local). Misma convención que fisica.js.
export function crearPalas(tipo) {
  const cat = F.FOCOS[tipo], m = materiales(), g = new T.Group(), hojas = {};
  const zBoca = cat.extensa || cat.angular ? 0.015 : tipo === 'par' ? 0.2 : tipo === 'butanito' ? 0.085 : tipo==='hmi' ? .2 : .15;
  const anillo = cat.extensa ? null : malla(new T.TorusGeometry(cat.apertura / 2 + 0.03, 0.008, 6, 4).rotateZ(Math.PI / 4).translate(0, 0, zBoca), m.pala, g, false);
  for (const [lado, [sx, sy]] of Object.entries({ sup: [0, 1], inf: [0, -1], der: [-1, 0], izq: [1, 0] })) {
    const R = cat.extensa ? (sy ? cat.alto / 2 : cat.ancho / 2) : cat.apertura / 2 + 0.03;
    const largo = cat.extensa ? (sy ? cat.ancho : cat.alto) : cat.apertura + 0.06;
    const bisagra = new T.Group(); bisagra.position.set(sx * R, sy * R, zBoca);
    bisagra.rotation.z = sy ? (sy > 0 ? 0 : Math.PI) : (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    // hoja trapezoidal con borde doblado
    const s = new T.Shape(), a = largo / 2, b = largo / 2 * (sy || cat.extensa ? 0.9 : 0.6); s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(b, F.PALA_LARGO); s.lineTo(-b, F.PALA_LARGO); s.lineTo(-a, 0);
    const hoja = malla(new T.ShapeGeometry(s), m.pala, bisagra, false);
    // La cara exterior del butanito es negra y no recibe la luz de su propia fuente virtual.
    // La cara interior (normal local -Z cuando se abre hacia delante) conserva el sombreado.
    if (tipo === 'butanito') {
      hoja.material = m.pala.clone(); hoja.material.side = T.BackSide;
      const exterior = malla(hoja.geometry, new T.MeshBasicMaterial({ color: '#202125', side: T.FrontSide, toneMapped: false }), hoja, false);
      exterior.receiveShadow = false;
    }
    tubo([-a, 0, 0], [a, 0, 0], 0.004, m.acero, hoja, 6);
    g.add(bisagra); hojas[lado] = hoja;
  }
  return { grupo: g, hojas, anillo };
}
// beta 90: hoja plegada hacia fuera; 0: paralela al eje; -90: cerrada sobre la boca
export function orientarPalas(p, palas) { for (const [lado, hoja] of Object.entries(p.hojas)) hoja.rotation.x = rad(90 - Math.max(-90, Math.min(90, palas?.[lado] ?? 90))) }

// ---------- difusor: bastidor de aluminio con tela, sobre su propio pie ----------
export function bastidorDifusor() {
  const g = new T.Group(), m = materiales(), tela = new T.Mesh(new T.PlaneGeometry(1, 1), m.tela.clone()); tela.name = 'tela'; g.add(tela);
  const marco = new T.Group(); g.add(marco);
  for (const [a, b] of [[[-.5, -.5, 0], [.5, -.5, 0]], [[.5, -.5, 0], [.5, .5, 0]], [[.5, .5, 0], [-.5, .5, 0]], [[-.5, .5, 0], [-.5, -.5, 0]]]) tubo(a, b, 0.012, m.pintura, marco, 8);
  return { g, tela, marco };
}
// ---------- rebote: panel con bastidor, sobre pie ----------
export function panelRebote() {
  const g = new T.Group(), m = materiales(), t = texturas();
  const cara = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: T.DoubleSide })); cara.receiveShadow = true; g.add(cara);
  const marco = new T.Group(); g.add(marco);
  for (const [a, b] of [[[-.5, -.5, -0.005], [.5, -.5, -0.005]], [[.5, -.5, -0.005], [.5, .5, -0.005]], [[.5, .5, -0.005], [-.5, .5, -0.005]], [[-.5, .5, -0.005], [-.5, -.5, -0.005]]]) tubo(a, b, 0.01, m.pintura, marco, 8);
  const ponerTipo = tipo => {
    const mt = cara.material; mt.map = tipo === 'blanco' ? null : t.arrugas; mt.needsUpdate = true;
    mt.color.setRGB(...(tipo === 'oro' ? [0.95, 0.74, 0.38] : tipo === 'plata' ? [0.86, 0.88, 0.9] : [0.95, 0.95, 0.93]));
    mt.metalness = tipo === 'blanco' ? 0 : 0.55; mt.roughness = tipo === 'blanco' ? 0.95 : 0.4;
  };
  return { g, cara, marco, ponerTipo };
}

// ---------- haz visible: cono suave con degradado (no una mancha opaca) ----------
export function materialHaz() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false,
    uniforms: { color: { value: new T.Color('#ffd9a8') }, fuerza: { value: 0.24 } },
    vertexShader: 'varying float vz; varying vec3 vn; varying vec3 vv; void main(){ vz = position.z; vec4 mv = modelViewMatrix * vec4(position,1.); vn = normalize(normalMatrix*normal); vv = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 color; uniform float fuerza; varying float vz; varying vec3 vn; varying vec3 vv; void main(){ float borde = pow(1.0-abs(dot(vn,vv)), 1.5); float largo = (1.0 - 0.8 * vz) * smoothstep(0.0, 0.06, vz) * (1.0 - smoothstep(0.85, 1.0, vz)); gl_FragColor = vec4(color * fuerza * (0.25 + borde) * largo, 1.0); }'
  });
}
