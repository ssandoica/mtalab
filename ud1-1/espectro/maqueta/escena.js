// MTA LAB · 1.1 · Espectro · MAQUETA de la escena 3D: banco óptico con fuente, rendija, celda, prisma y detector.
// Fotones como paquetes de onda (cuadriláteros orientados según su velocidad), todos en una sola malla dinámica.
import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import * as L from '../../comun/luz.js';
import * as D from './datos.js';

const lin = l => { const [r, g, b] = L.colorLambda(l * 1e-9).rgb.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return [r, g, b] };
const rgb = l => L.colorLambda(l * 1e-9).rgb;

// ---------- texturas generadas ----------
function lienzo(w, h, pintar) { const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t }
function texPaquete() { // paquete de onda blanco: sinusoide con envolvente gaussiana y halo
  return lienzo(256, 64, (g, w, h) => {
    const halo = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); halo.addColorStop(0, 'rgba(255,255,255,.35)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.scale(1, h / w); g.fillStyle = halo; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 7); g.fill(); g.restore();
    for (const [lw, a] of [[7, .25], [3.2, .65], [1.4, 1]]) { g.lineWidth = lw; g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath();
      for (let x = 0; x <= w; x++) { const u = (x - w / 2) / (w * .2), y = h / 2 + Math.sin(x / w * Math.PI * 9) * h * .32 * Math.exp(-u * u); x ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke() }
  });
}
function texBrillo() { return lienzo(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w) }) }
function entorno() { // estudio oscuro con dos ventanas de luz para que el metal y el vidrio tengan reflejos
  const t = lienzo(1024, 512, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2a3038'); f.addColorStop(.5, '#14171c'); f.addColorStop(1, '#07080a'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const caja = (x, y, cw, ch, col) => { const r = g.createRadialGradient(x, y, 0, x, y, Math.max(cw, ch)); r.addColorStop(0, col); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(x - cw, y - ch, cw * 2, ch * 2) };
    caja(260, 120, 150, 70, 'rgba(255,255,255,1)'); caja(760, 150, 110, 60, 'rgba(255,236,210,.95)'); caja(520, 60, 300, 40, 'rgba(200,215,235,.55)'); caja(80, 300, 80, 120, 'rgba(160,190,230,.5)');
  });
  t.mapping = 303; // EquirectangularReflectionMapping
  return t;
}
function texMesa() { // mesa óptica: acero negro mate con rejilla de agujeros roscados cada 25 mm
  const t = lienzo(512, 512, (g, w) => { g.fillStyle = '#1d1f23'; g.fillRect(0, 0, w, w); const d = g.getImageData(0, 0, w, w); for (let i = 0; i < w * w; i++) { const v = (Math.random() - .5) * 8; d.data[4 * i] += v; d.data[4 * i + 1] += v; d.data[4 * i + 2] += v } g.putImageData(d, 0, 0);
    for (let y = 32; y < w; y += 64) for (let x = 32; x < w; x += 64) { const r = g.createRadialGradient(x, y - 1, 1, x, y, 9); r.addColorStop(0, '#050506'); r.addColorStop(.7, '#0b0c0e'); r.addColorStop(.85, '#4a4e55'); r.addColorStop(1, 'rgba(29,31,35,0)'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill() } });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(7.5, 3.75); t.anisotropy = 8; return t;
}
function texEscala() { // escala grabada de la plataforma del prisma
  return lienzo(512, 512, (g, w) => { g.fillStyle = '#1b1d21'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.strokeStyle = '#d9dde3'; g.fillStyle = '#d9dde3'; g.font = '600 18px sans-serif'; g.textAlign = 'center';
    for (let a = 0; a < 360; a += 5) { g.save(); g.rotate(a * Math.PI / 180); g.lineWidth = a % 30 ? 1.5 : 3; g.beginPath(); g.moveTo(0, -w * .47); g.lineTo(0, -w * (a % 30 ? .44 : .41)); g.stroke(); if (!(a % 30)) g.fillText(String(a), 0, -w * .36); g.restore() } });
}

// ---------- materiales ----------
function materiales(env) {
  const M = {
    mesa: new T.MeshStandardMaterial({ color: '#ffffff', map: texMesa(), roughness: .78, metalness: .15 }),
    alu: new T.MeshStandardMaterial({ color: '#c4cad2', roughness: .3, metalness: .95, envMapIntensity: 1.1 }),
    anodizado: new T.MeshStandardMaterial({ color: '#2a2e35', roughness: .42, metalness: .75 }),
    negro: new T.MeshStandardMaterial({ color: '#0f1012', roughness: .55, metalness: .3 }),
    goma: new T.MeshStandardMaterial({ color: '#08090a', roughness: .95 }),
    naranja: new T.MeshStandardMaterial({ color: '#36e2e8', roughness: .35, metalness: .15, emissive: '#0d4a4c', emissiveIntensity: .6 }), // mandos con el acento turquesa de MTA LAB
    laton: new T.MeshStandardMaterial({ color: '#c9a25a', roughness: .3, metalness: .95 }),
    vidrio: new T.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0, thickness: .45, ior: 1.517, dispersion: 4, specularIntensity: 1, envMapIntensity: 3, clearcoat: 1, clearcoatRoughness: .02, attenuationColor: '#eef8ff', attenuationDistance: 20 }),
    vidrioFino: new T.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: .04, thickness: .05, ior: 1.47, envMapIntensity: 1.2, transparent: true }),
    escala: new T.MeshStandardMaterial({ map: texEscala(), roughness: .5, metalness: .4 }),
    pantalla: new T.MeshStandardMaterial({ color: '#111316', roughness: .9 }),
  };
  return M;
}
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o };

// ---------- geometría del montaje (unidades ≈ dm) ----------
const ALTO = 2.0, LADO = 1.3, H3 = LADO * Math.sqrt(3) / 2;
const D589 = D.desviacion(589.3);
const ang = l => D589 + D.AMPLIACION_ABANICO * (D.desviacion(l) - D589); // ángulo dibujado (rad)
const rotY = (v, a) => new T.Vector3(v.x * Math.cos(a) + v.z * Math.sin(a), v.y, -v.x * Math.sin(a) + v.z * Math.cos(a));
const P_IN = rotY(new T.Vector3(-LADO / 4, ALTO, H3 / 6), D589 / 2), P_OUT = rotY(new T.Vector3(LADO / 4, ALTO, H3 / 6), D589 / 2);
const ZB = P_IN.z; // eje del banco
const R_DET = 3.7, dirL = l => new T.Vector3(Math.cos(ang(l)), 0, -Math.sin(ang(l)));
const C_DET = P_OUT.clone().addScaledVector(dirL(589.3), R_DET);
const enDetector = l => { const d = dirL(l); return P_OUT.clone().addScaledVector(d, R_DET / d.dot(dirL(589.3))) };
export const X = { fuente: -5.3, rendija: -3.9, celda: -2.35 };

function riel(M, x0, x1) { // perfil de aluminio con ranuras en T y jinetes
  const g = new T.Group(), l = x1 - x0;
  g.add(mesh(new T.BoxGeometry(l, .32, .56), M.alu, (x0 + x1) / 2, .16, ZB));
  for (const dz of [-.14, .14]) g.add(mesh(new T.BoxGeometry(l, .02, .05), M.negro, (x0 + x1) / 2, .325, ZB + dz));
  for (const s of [-1, 1]) g.add(mesh(new T.BoxGeometry(l, .12, .025), M.negro, (x0 + x1) / 2, .17, ZB + s * .285));
  // regla en mm grabada en la cara frontal (1 unidad de la escena = 100 mm)
  const mm = l * 100, c = document.createElement('canvas'); c.width = 2048; c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#1a1c20'; q.fillRect(0, 0, 2048, 64); q.fillStyle = q.strokeStyle = '#d7dde5'; q.font = '600 20px sans-serif'; q.textAlign = 'center';
  for (let v = 0; v <= mm; v += 10) { const x = 8 + v / mm * 2032; q.lineWidth = v % 100 ? 1.5 : 3; q.beginPath(); q.moveTo(x, 0); q.lineTo(x, v % 100 ? (v % 50 ? 14 : 22) : 30); q.stroke(); if (!(v % 100)) q.fillText(v, x, 54) }
  const tr = new T.CanvasTexture(c); tr.colorSpace = T.SRGBColorSpace; tr.anisotropy = 8;
  const regla = new T.Mesh(new T.PlaneGeometry(l, .2), new T.MeshStandardMaterial({ map: tr, roughness: .5, metalness: .3 })); regla.position.set((x0 + x1) / 2, .16, ZB + .3); g.add(regla);
  return g;
}
function jinete(M, x, z = ZB, alto = ALTO) { // carro + varilla hasta la altura «alto» + nuez
  const g = new T.Group();
  g.add(mesh(new T.BoxGeometry(.5, .2, .66), M.anodizado, 0, .42, 0));
  const pomo = mesh(new T.CylinderGeometry(.06, .06, .12, 16), M.naranja, 0, .42, .38); pomo.rotation.x = Math.PI / 2; g.add(pomo);
  g.add(mesh(new T.CylinderGeometry(.045, .045, alto - .52, 20), M.alu, 0, .52 + (alto - .52) / 2, 0));
  g.add(mesh(new T.BoxGeometry(.16, .14, .16), M.anodizado, 0, alto - .1, 0));
  g.position.set(x, 0, z); return g;
}

function lampara(M, glow) { // casa de lámpara incandescente con rejilla, lente y bombilla visible por la ventana
  const g = new T.Group();
  const perfil = [[0, -.55], [.5, -.55], [.55, -.5], [.55, .45], [.48, .55], [.2, .62], [0, .62]].map(([r, y]) => new T.Vector2(r, y));
  g.add(mesh(new T.LatheGeometry(perfil, 48), M.anodizado));
  for (let i = 0; i < 6; i++) { const aro = mesh(new T.TorusGeometry(.56, .012, 6, 40), M.negro, 0, .3 - i * .06, 0); aro.rotation.x = Math.PI / 2; g.add(aro) }
  const tubo = mesh(new T.CylinderGeometry(.2, .2, .45, 32, 1, true), M.negro, .7, 0, 0); tubo.rotation.z = Math.PI / 2; g.add(tubo);
  const lente = mesh(new T.CircleGeometry(.19, 32), M.vidrioFino, .93, 0, 0); lente.rotation.y = Math.PI / 2; g.add(lente);
  const bomb = mesh(new T.SphereGeometry(.24, 32, 24), M.vidrioFino, .2, 0, 0); g.add(bomb);
  const fil = new T.Mesh(new T.TorusGeometry(.06, .012, 8, 24, Math.PI * 1.6), new T.MeshBasicMaterial({ color: '#ffd9a0' })); fil.position.set(.2, 0, 0); g.add(fil);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffc27a', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .9 })); halo.scale.set(.9, .9, 1); halo.position.set(.95, 0, 0); g.add(halo);
  const luz = new T.PointLight('#ffb070', 3, 4, 2); luz.position.set(1.05, 0, 0); g.add(luz);
  g.userData = { fil, halo, luz };
  return g;
}
function tuboGas(M, glow) { // tubo de descarga vertical con electrodos, en su soporte, con fuente de alta tensión
  const g = new T.Group();
  const vidrio = mesh(new T.CapsuleGeometry(.11, 1.0, 8, 24), M.vidrioFino); g.add(vidrio);
  const gasMat = new T.MeshBasicMaterial({ color: '#ffb347', toneMapped: false }); // opaco: así se ve a través del vidrio (pase de transmisión)
  const gas = new T.Mesh(new T.CylinderGeometry(.045, .045, .95, 16), gasMat); g.add(gas);
  for (const s of [-1, 1]) { g.add(mesh(new T.CylinderGeometry(.13, .13, .16, 24), M.laton, 0, s * .66, 0)); g.add(mesh(new T.CylinderGeometry(.03, .03, .18, 8), M.alu, 0, s * .8, 0)) }
  const pinza = mesh(new T.BoxGeometry(.18, .14, .34), M.negro, -.08, -.66, 0); g.add(pinza);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffb347', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .7 })); halo.scale.set(.8, 1.9, 1); g.add(halo);
  const luz = new T.PointLight('#ffb347', 2.5, 4, 2); g.add(luz);
  g.userData = { gasMat, halo, luz };
  return g;
}
function fuenteAT(M) { // fuente de alimentación: caja, mando naranja ("aportar energía") y piloto
  const g = new T.Group();
  g.add(mesh(new T.BoxGeometry(1.1, .55, .8), M.anodizado, 0, .275, 0));
  g.add(mesh(new T.BoxGeometry(1.0, .42, .02), M.negro, 0, .3, .41));
  const mando = mesh(new T.CylinderGeometry(.1, .11, .08, 28), M.naranja, -.25, .3, .45); mando.rotation.x = Math.PI / 2; g.add(mando);
  const piloto = new T.Mesh(new T.SphereGeometry(.035, 12, 8), new T.MeshBasicMaterial({ color: '#ff3b2f' })); piloto.position.set(.3, .38, .43); g.add(piloto);
  g.userData = { mando, piloto }; return g;
}
function rendija(M) {
  const g = new T.Group(); const placa = new T.Shape(); placa.moveTo(-.4, -.45); placa.lineTo(.4, -.45); placa.lineTo(.4, .45); placa.lineTo(-.4, .45); placa.lineTo(-.4, -.45);
  const h = new T.Path(); h.moveTo(-.02, -.3); h.lineTo(.02, -.3); h.lineTo(.02, .3); h.lineTo(-.02, .3); h.lineTo(-.02, -.3); placa.holes.push(h);
  const m = mesh(new T.ExtrudeGeometry(placa, { depth: .04, bevelEnabled: false }), M.negro); m.rotation.y = Math.PI / 2; g.add(m);
  const tubo = mesh(new T.CylinderGeometry(.16, .16, .6, 32, 1, true), M.anodizado, .32, 0, 0); tubo.rotation.z = Math.PI / 2; g.add(tubo);
  return g;
}
function celda(M, glow) { // celda de absorción: cilindro de vidrio con ventanas, tapas metálicas y resistencia calefactora
  const g = new T.Group();
  const c = mesh(new T.CylinderGeometry(.3, .3, 1.2, 40, 1, true), M.vidrioFino); c.rotation.z = Math.PI / 2; g.add(c);
  for (const s of [-1, 1]) { const t = mesh(new T.TorusGeometry(.31, .045, 10, 40), M.alu, s * .6, 0, 0); t.rotation.y = Math.PI / 2; g.add(t); const v = mesh(new T.CircleGeometry(.29, 32), M.vidrioFino, s * .6, 0, 0); v.rotation.y = Math.PI / 2; g.add(v) }
  for (let i = 0; i < 9; i++) { const r = mesh(new T.TorusGeometry(.315, .01, 6, 40), M.laton, -.4 + i * .1, 0, 0); r.rotation.y = Math.PI / 2; g.add(r) }
  const vapor = new T.Mesh(new T.CylinderGeometry(.27, .27, 1.16, 32), new T.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .05, depthWrite: false, blending: T.AdditiveBlending })); vapor.rotation.z = Math.PI / 2; g.add(vapor); g.userData.vapor = vapor;
  const soporte = mesh(new T.BoxGeometry(.5, .08, .4), M.negro, 0, -.33, 0); g.add(soporte);
  return g;
}
function prisma(M) {
  const g = new T.Group(), s = new T.Shape();
  s.moveTo(-LADO / 2, H3 / 3); s.lineTo(LADO / 2, H3 / 3); s.lineTo(0, -2 * H3 / 3); s.lineTo(-LADO / 2, H3 / 3); // en el plano XY; tras girar, y local → -z
  const geo = new T.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 });
  geo.rotateX(Math.PI / 2); geo.translate(0, ALTO + .55, 0);
  g.add(mesh(geo, M.vidrio));
  const aristas = new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: '#e6f4ff', transparent: true, opacity: .85 })); g.add(aristas);
  const mesa = mesh(new T.CylinderGeometry(1.0, 1.05, .12, 64), M.escala, 0, ALTO - .62, 0); g.add(mesa);
  g.add(mesh(new T.CylinderGeometry(.18, .26, ALTO - .68, 24), M.anodizado, 0, (ALTO - .68) / 2, 0));
  g.add(mesh(new T.CylinderGeometry(.55, .62, .1, 48), M.anodizado, 0, .05, 0));
  return g;
}
function detector(M) { // brazo de goniómetro + detector con pantalla difusora
  const g = new T.Group(), dir = dirL(589.3), a = Math.atan2(-dir.z, dir.x);
  const brazo = mesh(new T.BoxGeometry(R_DET + .4, .1, .3), M.alu, 0, .2, 0); brazo.position.copy(P_OUT.clone().addScaledVector(dir, (R_DET + .4) / 2)).setY(.25); brazo.rotation.y = a; g.add(brazo);
  const caja = new T.Group(); caja.position.copy(C_DET).setY(0); caja.rotation.y = a - Math.PI / 2;
  caja.add(mesh(new T.BoxGeometry(2.6, 1.0, .25), M.anodizado, 0, ALTO, -.16));
  const pant = new T.Mesh(new T.PlaneGeometry(2.4, .66), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); pant.position.set(0, ALTO, -.025); caja.add(pant);
  caja.add(mesh(new T.CylinderGeometry(.05, .05, ALTO - .6, 16), M.alu, 0, (ALTO - .6) / 2 + .3, -.16));
  caja.add(mesh(new T.BoxGeometry(.8, .1, .5), M.anodizado, 0, .3, -.16));
  const led = new T.Mesh(new T.BoxGeometry(2.4, .025, .02), new T.MeshBasicMaterial({ color: '#1c8f94', toneMapped: false })); led.position.set(0, ALTO - .43, -.02); caja.add(led);
  g.add(caja); g.userData = { pant, a };
  return g;
}

// ---------- fotones: una malla de cuadriláteros orientados ----------
class Fotones {
  constructor(max, tex) {
    this.max = max; this.lista = [];
    const geo = new T.BufferGeometry(); this.pos = new Float32Array(max * 12); this.col = new Float32Array(max * 12); this.uv = new Float32Array(max * 8); const idx = [];
    for (let i = 0; i < max; i++) { this.uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3) }
    geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new T.BufferAttribute(this.col, 3)); geo.setAttribute('uv', new T.BufferAttribute(this.uv, 2)); geo.setIndex(idx);
    this.malla = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }));
    this.malla.frustumCulled = false; this.malla.renderOrder = 5;
  }
  lanzar(f) { if (this.lista.length < this.max) this.lista.push(f) }
  actualizar(dt, cam) {
    const ver = new T.Vector3(), v = new T.Vector3(), u = new T.Vector3(), p = new T.Vector3(); let k = 0;
    this.lista = this.lista.filter(f => f.avanzar(dt));
    for (const f of this.lista) {
      p.copy(f.p); v.copy(f.v).normalize(); ver.subVectors(cam.position, p).normalize(); u.crossVectors(v, ver).normalize();
      const L2 = f.largo / 2, A2 = f.largo / 5.5, [r, g, b] = f.c, a = f.alfa;
      const c = [[-L2, -A2], [L2, -A2], [L2, A2], [-L2, A2]];
      for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3; this.pos[o] = p.x + v.x * c[j][0] + u.x * c[j][1]; this.pos[o + 1] = p.y + v.y * c[j][0] + u.y * c[j][1]; this.pos[o + 2] = p.z + v.z * c[j][0] + u.z * c[j][1]; this.col[o] = r * a; this.col[o + 1] = g * a; this.col[o + 2] = b * a }
      k++;
    }
    this.pos.fill(0, k * 12); const geo = this.malla.geometry; geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k * 6);
  }
}
// Un fotón recorre una lista de puntos; puede tener una salida lateral (absorbido y reemitido).
class Foton {
  constructor(lambda, puntos, vel, opciones = {}) { this.l = lambda; this.c = lin(lambda).map(x => x * 1.8); this.pts = puntos; this.tramo = 0; this.s = 0; this.vel = vel; this.p = puntos[0].clone(); this.v = new T.Vector3(1, 0, 0); this.largo = opciones.largo ?? .36; this.alfa = 1; this.vida = opciones.vida ?? Infinity; this.alLlegar = opciones.alLlegar; this.evento = opciones.evento; }
  avanzar(dt) {
    let d = this.vel * dt; this.vida -= dt; if (this.vida < .4) this.alfa = Math.max(0, this.vida / .4); if (this.vida <= 0) return false;
    while (d > 0) {
      const a = this.pts[this.tramo], b = this.pts[this.tramo + 1]; if (!b) { this.alLlegar?.(this); return false }
      const l = a.distanceTo(b), queda = l - this.s; this.v.subVectors(b, a);
      if (this.evento && this.evento.tramo === this.tramo && this.s + d >= this.evento.s) { this.s = this.evento.s; this.p.copy(a).lerp(b, this.s / l); const e = this.evento; this.evento = null; return e.fn(this) }
      if (d < queda) { this.s += d; d = 0 } else { d -= queda; this.s = 0; this.tramo++ }
      this.p.copy(a).lerp(b, Math.min(1, this.s / l));
    }
    return true;
  }
}

// ---------- montaje de la escena ----------
export function crearEscena(host, estado, alDetectar) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(max-width:700px)').matches ? 1.5 : 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2; renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  host.appendChild(renderer.domElement); renderer.domElement.className = 'es-canvas';
  const scene = new T.Scene(); const env = entorno(); scene.environment = env; scene.background = new T.Color('#101318'); scene.fog = new T.Fog('#101318', 16, 34);
  const cam = new T.PerspectiveCamera(36, 1, .1, 80); cam.position.set(-.4, 6.4, 8.4);
  const ctl = new T.OrbitControls(cam, renderer.domElement); ctl.target.set(-.6, 1.3, -1.5); ctl.enableDamping = true; ctl.maxPolarAngle = 1.45; ctl.minDistance = 3; ctl.maxDistance = 18;
  const M = materiales(env), glow = texBrillo(), paquete = texPaquete();

  scene.add(new T.HemisphereLight('#d6e0ef', '#2a2118', .9));
  const sol = new T.DirectionalLight('#ffffff', 2.0); sol.position.set(-4, 9, 6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6 }); sol.shadow.bias = -.0005; scene.add(sol);
  const reco = new T.SpotLight('#ffe6c8', 70, 24, .6, .7, 1.4); reco.position.set(-1, 9, 7); reco.target.position.set(-.8, 1.5, -.8); scene.add(reco, reco.target);
  // luz de contorno fría desde detrás: perfila el instrumental contra el fondo oscuro
  const contorno = new T.DirectionalLight('#9fdcff', 1.5); contorno.position.set(1, 6, -9); scene.add(contorno);
  const contorno2 = new T.DirectionalLight('#ffd6a8', .9); contorno2.position.set(-9, 4, -3); scene.add(contorno2);

  // Giro del montaje: la entrada va de izquierda a derecha (algo hacia el fondo) y la salida se aleja hacia el fondo,
  // así el abanico se abre a lo ancho de la vista y la pantalla del detector queda casi de cara a la cámara.
  const mont = new T.Group(); mont.rotation.y = 16 * Math.PI / 180; scene.add(mont);
  const mesa = mesh(new T.BoxGeometry(15, .4, 8.5), M.mesa, -.6, -.2, -1.2); mesa.castShadow = false; scene.add(mesa);
  scene.add(mesh(new T.PlaneGeometry(40, 14), new T.MeshStandardMaterial({ color: '#161a20', roughness: .95 }), 0, 4, -6)); const canto = mesh(new T.BoxGeometry(15.1, .1, 8.6), M.alu, -.6, -.09, -1.2); scene.add(canto);
  mont.add(riel(M, -6.4, -1.1));
  // panel de luz suave al fondo: el vidrio del prisma lo refracta y así se lee como vidrio
  const fondoLuz = new T.Mesh(new T.PlaneGeometry(7, 3.2), new T.MeshBasicMaterial({ map: lienzo(256, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); r.addColorStop(0, '#3a4a5c'); r.addColorStop(.6, '#1d2633'); r.addColorStop(1, '#161a20'); g.fillStyle = r; g.fillRect(0, 0, w, h) }) })); fondoLuz.position.set(-.6, 2.6, -5.9); scene.add(fondoLuz);
  const lamp = lampara(M, glow); lamp.position.set(X.fuente, ALTO, ZB); const lampJ = jinete(M, X.fuente, ZB, ALTO - .55); mont.add(lamp, lampJ);
  const tubo = tuboGas(M, glow); tubo.position.set(X.fuente + .3, ALTO, ZB); const tuboJ = jinete(M, X.fuente + .3, ZB, ALTO - .73); mont.add(tubo, tuboJ);
  const at = fuenteAT(M); at.position.set(X.fuente - .2, 0, ZB - 1.4); at.rotation.y = .35; mont.add(at);
  const rend = rendija(M); rend.position.set(X.rendija, ALTO, ZB); mont.add(rend, jinete(M, X.rendija, ZB, ALTO - .45));
  const cel = celda(M, glow); mont.add(cel); const celJ = jinete(M, 0, 0, ALTO - .37); mont.add(celJ);
  mont.add(prisma(M)); const det = detector(M); mont.add(det);

  // haz de entrada (blanco o del color del gas) y abanico tras el prisma
  // haz: brillo volumétrico simple (más intenso en el eje, se desvanece hacia los bordes según el ángulo de visión)
  const matHaz = new T.ShaderMaterial({ uniforms: { color: { value: new T.Color('#fff1dc') }, k: { value: .3 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 color; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float c = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color * k * pow(c, 2.5), 1.); }' });
  const haz = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 24, 1, true), matHaz); haz.rotation.z = Math.PI / 2; mont.add(haz);
  const abanico = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); mont.add(abanico);
  const interior = new T.Mesh(new T.CylinderGeometry(.06, .06, P_IN.distanceTo(P_OUT), 16, 1, true), haz.material); interior.position.copy(P_IN).lerp(P_OUT, .5); interior.rotation.z = Math.PI / 2; interior.rotation.y = D589 / 2; mont.add(interior);
  const fot = new Fotones(700, paquete); mont.add(fot.malla);
  const destellos = new Fotones(120, glow); mont.add(destellos.malla);

  // espectro en la pantalla del detector (canvas)
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; det.userData.pant.material.map = tx;
  const xDet = l => { const p = enDetector(l).sub(C_DET), r = new T.Vector3(Math.cos(det.userData.a - Math.PI / 2), 0, -Math.sin(det.userData.a - Math.PI / 2)); return p.dot(r) }; // posición sobre la pantalla (m)

  let muestrear = null, contador = 0, tLanz = 0;
  // Color con que se ve una luz: se integra su espectro con las funciones CIE y se pasa a sRGB lineal (normalizado).
  const colorDe = f => { let X = 0, Y = 0, Z = 0; for (let l = 380; l <= 780; l += 2) { const [x, y, z] = L.cmf(l), v = f(l) * 6.626e-34 * 3e8 / (l * 1e-9); X += x * v; Y += y * v; Z += z * v }
    let c = L.xyzALineal([X, Y, Z]); const mn = Math.min(...c); if (mn < 0) c = c.map(v => v - mn); const mx = Math.max(...c) || 1; return new T.Color().setRGB(...c.map(v => v / mx), T.LinearSRGBColorSpace) };
  const colorGas = gas => { const ls = D.GASES[gas].lineas, mx = Math.max(...ls.map(l => l[1])); let c = [0, 0, 0]; for (const [l, w] of ls) lin(l).forEach((v, i) => c[i] += v * w / mx); const m = Math.max(...c); return new T.Color().setRGB(...c.map(v => v / m), T.LinearSRGBColorSpace) };
  function preparar() {
    const s = estado.esc, tuboOn = !!s.tubo;
    muestrear = D.muestreador(s.f);
    lamp.visible = lampJ.visible = !tuboOn; tubo.visible = tuboJ.visible = tuboOn; at.visible = tuboOn;
    const conCelda = !!s.celda;
    cel.position.set(conCelda ? X.celda : X.celda + 1.5, conCelda ? ALTO : .36, conCelda ? ZB : ZB - 3.2); cel.rotation.y = conCelda ? 0 : .6; celJ.visible = cel.visible = conCelda; celJ.position.set(X.celda, 0, ZB);
    if (conCelda) cel.userData.vapor.material.color.copy(colorGas(s.celda)), cel.userData.vapor.material.opacity = s.celda === 'hidrogeno' ? .14 : .06;
    const colTubo = tuboOn ? colorGas(s.tubo) : null;
    if (tuboOn) { tubo.userData.gasCol = colTubo.clone(); tubo.userData.halo.material.color.copy(colTubo); tubo.userData.luz.color.copy(colTubo) }
    const colLuz = tuboOn ? colTubo : colorDe(s.fuenteLuz || s.f);
    matHaz.uniforms.color.value.copy(colLuz); lamp.userData.halo.material.color.copy(colLuz); lamp.userData.luz.color.copy(colLuz); lamp.userData.fil.material.color.copy(colLuz).lerp(new T.Color('#ffffff'), .35);
    const x0 = tuboOn ? X.fuente + .4 : X.fuente + 1, x1 = P_IN.x; haz.scale.y = x1 - x0; haz.position.set((x0 + x1) / 2, ALTO, ZB);
    construirAbanico(); fot.lista.length = 0; contador = 0;
  }
  // Abanico tras el prisma, construido con el mismo espectro que mide el detector (líneas con anchura exagerada).
  // La rendija es vertical: la luz sale como una lámina vertical que el prisma abre en abanico.
  function construirAbanico() {
    const s = estado.esc, pos = [], col = [];
    const add = (lm, k) => { const sc = enDetector(lm), c = lin(lm).map(v => v * k), h0 = .035, h1 = .17;
      const P0 = [P_OUT.x, ALTO - h0, P_OUT.z], P1 = [P_OUT.x, ALTO + h0, P_OUT.z], S0 = [sc.x, ALTO - h1, sc.z], S1 = [sc.x, ALTO + h1, sc.z];
      pos.push(...P0, ...S0, ...S1, ...P0, ...S1, ...P1); const cp = c.map(v => v * .45); col.push(...cp, ...c, ...c, ...cp, ...c, ...cp) };
    if (s.lineas) { const mx = Math.max(...s.lineas.map(x => x[1])); for (const [l, w] of s.lineas) for (let j = -2; j <= 2; j++) add(l + j * .4, .5 * Math.min(1, (estado.realce && estado.pestana === 'emision' ? .75 : .3) + w / mx)) }
    else { const fv = s.fAbanico || s.f, paso = 2.5, val = []; for (let l = 380; l < 780; l += paso) { let m = 0; for (let k = 0; k < 5; k++) m += fv(l + paso * (k + .5) / 5); val.push([l + paso / 2, m / 5]) }
      const pico = Math.max(...val.map(v => v[1])); for (const [l, v] of val) add(l, .1 * Math.pow(v / pico, .6)) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    abanico.geometry.dispose(); abanico.geometry = g;
  }
  function pintarPantalla(hist) { // lo que se ve en la pantalla difusora del detector: brillo según fotones detectados
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.fillStyle = '#050506'; g.fillRect(0, 0, w, h);
    const span = 2.4, mx = Math.max(1, ...hist); const xs = l => (xDet(l) / span + .5) * w;
    for (let i = 0; i < hist.length; i++) { const l = 380 + i / 2, k = hist[i] / mx; if (k < .01) continue; const [r, gg, b] = rgb(l); g.fillStyle = `rgba(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0},${k})`; const x0 = xs(l), x1 = xs(l + .5); g.fillRect(Math.min(x0, x1), 18, Math.abs(x1 - x0) + 1, h - 36) }
    tx.needsUpdate = true;
  }

  function lanzar() {
    const s = estado.esc, l = muestrear(Math.random()); contador++;
    const ini = s.tubo ? new T.Vector3(X.fuente + .35, ALTO + (Math.random() - .5) * .5, ZB) : new T.Vector3(X.fuente + .95, ALTO, ZB);
    const dy = (Math.random() - .5) * .1, dz = (Math.random() - .5) * .08, d = new T.Vector3(0, dy, dz);
    const pts = [ini.clone().add(d), new T.Vector3(X.rendija, ALTO + dy, ZB + dz), P_IN.clone().add(d), P_OUT.clone().setY(ALTO + dy), enDetector(l).setY(ALTO + dy)];
    const opc = { alLlegar: ph => alDetectar(ph.l) };
    if (s.celda) { // los átomos de la celda atrapan algunos fotones de sus colores y los reemiten en otra dirección
      const prob = D.GASES[s.celda].lineas.reduce((a, [m, , p]) => a + p * Math.exp(-0.5 * ((l - m) / D.SIGMA) ** 2), 0);
      if (Math.random() < Math.min(.95, prob)) {
        const sx = X.celda - .5 + Math.random(); pts.splice(2, 0, new T.Vector3(sx, ALTO + dy, ZB + dz));
        opc.evento = { tramo: 1, s: sx - X.rendija, fn: ph => { absorber(ph); return false } };
      }
    }
    if (s.tubo) excitar(ini, l);
    fot.lanzar(new Foton(l, pts, 2.6 * estado.velocidad, opc));
  }
  function excitar(p, l) { destellos.lanzar(new Foton(l, [p.clone(), p.clone().add(new T.Vector3(0, .001, 0))], .001, { largo: .45, vida: .5 })) }
  function absorber(ph) {
    const p = ph.p.clone(); destellos.lanzar(new Foton(ph.l, [p, p.clone().add(new T.Vector3(.001, 0, 0))], .001, { largo: .55, vida: .7 }));
    const d = new T.Vector3().randomDirection(); if (Math.abs(d.x) > .8) d.x *= .3; d.normalize();
    setTimeout(() => fot.lanzar(new Foton(ph.l, [p.clone(), p.clone().addScaledVector(d, 2.2)], 2.6 * estado.velocidad, { vida: 1.1 })), 250 / Math.max(.2, estado.velocidad));
  }

  let movilEncuadrado = false, ancho = 0, alto = 0, ultimo = performance.now(), hilo = 0, pantallaT = 0;
  function cuadro(ahora) {
    hilo = requestAnimationFrame(cuadro);
    const w = host.clientWidth, h = host.clientHeight; if (w !== ancho || h !== alto) { ancho = w; alto = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1.5 ? Math.min(80, 36 * Math.pow(1.5 / cam.aspect, 1.0)) : 36; if (cam.aspect < 1 && !movilEncuadrado) { movilEncuadrado = true; cam.position.set(-1.5, 6.6, 8.6); ctl.target.set(-1.7, 1.3, -1.5) } cam.updateProjectionMatrix() }
    let dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora; if (estado.pausa) { dt = estado.paso || 0; estado.paso = 0 } dt *= estado.velocidad; estado.dtSim = dt;
    tLanz += dt; const ritmo = estado.esc.tubo ? 10 * estado.energia : 10; while (tLanz > 1 / ritmo) { tLanz -= 1 / ritmo; lanzar() }
    const camLocal = { position: mont.worldToLocal(cam.position.clone()) }; fot.actualizar(dt, camLocal); destellos.actualizar(dt, camLocal);
    const t = ahora / 1000; lamp.userData.halo.material.opacity = .82 + .05 * Math.sin(t * 7);
    if (tubo.userData.gasCol) tubo.userData.gasMat.color.copy(tubo.userData.gasCol).multiplyScalar(.08 + 1.6 * estado.energia); tubo.userData.halo.material.opacity = .25 + .55 * estado.energia; tubo.userData.luz.intensity = 3 * estado.energia;
    at.userData.mando.rotation.z = -estado.energia * 4;
    if (ahora - pantallaT > 120) { pantallaT = ahora; pintarPantalla(estado.hist) }
    ctl.update(); renderer.render(scene, cam);
  }
  preparar(); hilo = requestAnimationFrame(cuadro);
  const proyectar = v => { const p = mont.localToWorld(v.clone()).project(cam); return [(p.x + 1) / 2 * host.clientWidth, (1 - p.y) / 2 * host.clientHeight] };
  return {
    preparar, cam, controls: ctl, fot,
    puntoLupa: () => proyectar(estado.esc.celda ? new T.Vector3(X.celda, ALTO, ZB) : estado.esc.tubo ? new T.Vector3(X.fuente + .3, ALTO, ZB) : new T.Vector3(X.fuente + .2, ALTO, ZB)),
    // rótulos de los componentes: posición en pantalla (px) de un punto encima de cada uno
    etiquetas: () => [['fuente', new T.Vector3(X.fuente + (estado.esc.tubo ? .3 : 0), ALTO + (estado.esc.tubo ? 1.0 : .85), ZB)], ['rendija', new T.Vector3(X.rendija, ALTO + .62, ZB)], ['celda', new T.Vector3(X.celda, ALTO + .5, ZB), !!estado.esc.celda], ['prisma', new T.Vector3(0, ALTO + .85, 0)], ['abanico', P_OUT.clone().lerp(C_DET, .5).setY(ALTO - .55)], ['detector', C_DET.clone().setY(ALTO + .7)]].map(([id, v, vis = true]) => ({ id, vis, xy: proyectar(v) })),
    vista(v) { if (v === 'banco') { cam.position.set(-.4, 6.4, 8.4); ctl.target.set(-.6, 1.3, -1.5); return }
      const t = mont.localToWorld(v === 'fuente' ? new T.Vector3(-4.6, ALTO, ZB) : P_OUT.clone().addScaledVector(dirL(589.3), 1.6)); ctl.target.copy(t); cam.position.copy(t).add(v === 'fuente' ? new T.Vector3(1.2, 1.1, 3.2) : new T.Vector3(.6, 1.6, 3.6)) },
    destruir() { cancelAnimationFrame(hilo); renderer.dispose(); renderer.domElement.remove() }
  };
}
