// MTA LAB · 2.2 · Plató 3D · escena three.js (solo dibuja).
// Los números (intensidades, perfiles, palas) salen de fisica.js para que render y fotómetro cuadren:
// cada luminaria es una SpotLight con intensidad en candelas y una textura proyectada (map)
// calculada con fisica.intensidad(), que ya incluye perfil, palas, cuchillas y snoot.
// Sombras: VSM con desenfoque según el tamaño aparente de la fuente (aproximación documentada).
import * as T from '../comun3d/vendor/three-mtalab.js';
import * as F from './fisica.js';

export { T };
const rad = d => d * Math.PI / 180;
const BASE = new URL('./modelos/', import.meta.url).href;

// Calibración de la cámara virtual (didáctica): ISO 100, 1/50 s, constante incidente C = 250.
// Con el diafragma de cámara a f/N, un gris del 18 % bien expuesto recibe E = N²·C/(t·ISO) lux.
export const CAMARA = { iso: 100, t: 1 / 50, C: 250 };
export function luxCorrecto(N) { return N * N * CAMARA.C / (CAMARA.t * CAMARA.iso) }
export function numeroF(E) { return Math.sqrt(E * CAMARA.t * CAMARA.iso / CAMARA.C) }
function exposicionRender(N) { return Math.PI / luxCorrecto(N) } // un gris 18 % iluminado con E correcto sale a 0,18

// ---------- modelos (CC0, ver modelos/CREDITOS.md) ----------
// altura: tamaño al que se escala el modelo (m). cara: altura relativa (0-1) de la cara dentro del modelo.
export const MODELOS = {
  marble_bust_01: { nombre: 'Busto romano', archivo: 'marble_bust_01/marble_bust_01_1k.gltf', altura: 0.52, cara: 0.66, giro: -12 },
  lion_head: { nombre: 'León', archivo: 'lion_head/lion_head_1k.gltf', altura: 0.46, cara: 0.55, giro: 0 },
  mothman: { nombre: 'Mothman', archivo: 'mothman/mothman.glb', altura: 0.75, cara: 0.80, giro: 0 },
  mammoth: { nombre: 'Mamut', archivo: 'mammoth/mammoth.glb', altura: 0.6, cara: 0.62, giro: 0 },
  velociraptor: { nombre: 'Velociraptor', archivo: 'velociraptor/velociraptor.glb', altura: 0.75, cara: 0.85, giro: -60 }
};
export const MATERIALES = { original: 'Original', escayola: 'Blanco mate (escayola)', gris: 'Gris neutro mate' };
const ALTURA_PEANA = 1.1; // la base de cada modelo se apoya aquí; la cara queda hacia 1,4-1,6 m

// ---------- materiales del plató ----------
const M = {};
function mats() {
  if (M.ok) return M;
  Object.assign(M, {
    ok: true,
    suelo: new T.MeshStandardMaterial({ color: '#3a3b3d', roughness: 0.9 }),
    papel: new T.MeshStandardMaterial({ color: '#b9bbbd', roughness: 0.95 }),
    negro: new T.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.55, metalness: 0.3 }),
    grafito: new T.MeshStandardMaterial({ color: '#2f3135', roughness: 0.5, metalness: 0.4 }),
    acero: new T.MeshStandardMaterial({ color: '#8e949b', roughness: 0.35, metalness: 0.8 }),
    naranja: new T.MeshStandardMaterial({ color: '#ff8a2a', roughness: 0.5 }),
    pala: new T.MeshStandardMaterial({ color: '#222326', roughness: 0.6, metalness: 0.3, side: T.DoubleSide }),
    haz: new T.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0.08, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }),
  });
  return M;
}
function malla(geo, mat, padre, sombra = true) { const m = new T.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; if (padre) padre.add(m); return m }

// ---------- plató: suelo y fondo continuo de papel ----------
function fondoContinuo() {
  const g = new T.Group(); const m = mats();
  malla(new T.PlaneGeometry(14, 12).rotateX(-Math.PI / 2).translate(0, 0, 1), m.suelo, g, false);
  const zPared = -2.5, R = 0.7, pts = [[1.2, 0.002]];
  for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI / 2; pts.push([zPared + R - Math.sin(t) * R, 0.002 + R - Math.cos(t) * R]) }
  pts.push([zPared, 3.0]);
  const ancho = 3.6, pos = [], idx = [];
  pts.forEach(([z, y], i) => { pos.push(-ancho / 2, y, z, ancho / 2, y, z); if (i) { const a = 2 * i - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  malla(geo, m.papel, g, false).name = 'papel';
  for (const x of [-ancho / 2 - 0.08, ancho / 2 + 0.08]) {
    malla(new T.CylinderGeometry(0.018, 0.018, 3.15, 10).translate(x, 1.575, zPared - 0.05), m.acero, g);
    for (const a of [0, 2.1, 4.2]) {
      const pata = malla(new T.CylinderGeometry(0.012, 0.012, 0.55, 6), m.acero, g);
      pata.position.set(x + Math.cos(a) * 0.2, 0.12, zPared - 0.05 + Math.sin(a) * 0.2); pata.lookAt(x + Math.cos(a) * 0.45, 0, zPared - 0.05 + Math.sin(a) * 0.45); pata.rotateX(Math.PI / 2);
    }
  }
  malla(new T.CylinderGeometry(0.055, 0.055, ancho + 0.1, 24).rotateZ(Math.PI / 2).translate(0, 3.08, zPared - 0.02), m.papel, g);
  return g;
}
function peana() {
  const g = new T.Group(), m = mats();
  malla(new T.CylinderGeometry(0.14, 0.17, ALTURA_PEANA, 6).translate(0, ALTURA_PEANA / 2, 0), m.grafito, g);
  malla(new T.CylinderGeometry(0.2, 0.2, 0.03, 6).translate(0, ALTURA_PEANA - 0.015, 0), m.negro, g);
  return g;
}

// ---------- pie de foco (trípode con columna extensible) ----------
function pie() {
  const g = new T.Group(), m = mats();
  const col = malla(new T.CylinderGeometry(0.016, 0.016, 1, 10).translate(0, 0.5, 0), m.negro, g);
  malla(new T.CylinderGeometry(0.022, 0.022, 0.5, 10).translate(0, 0.45, 0), m.negro, g);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, pata = malla(new T.CylinderGeometry(0.011, 0.011, 0.6, 6), m.negro, g);
    pata.position.set(Math.cos(a) * 0.2, 0.22, Math.sin(a) * 0.2); pata.lookAt(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45); pata.rotateX(Math.PI / 2);
  }
  return { g, col };
}

// ---------- cuerpos de las luminarias (local: +z = dirección del haz, origen en el eje de la horquilla) ----------
function cuerpo(tipo, lentes) {
  const g = new T.Group(), m = mats(); const cat = F.FOCOS[tipo];
  const lenteMat = () => { const l = new T.MeshStandardMaterial({ color: '#cfd6da', roughness: 0.2, emissive: '#fff1dc', emissiveIntensity: 0 }); lentes.push(l); return l };
  const lente = (r, z, fresnel) => {
    const L = lenteMat(); malla(new T.CircleGeometry(r, 48).translate(0, 0, z), L, g, false);
    if (fresnel) for (let k = 1; k < 5; k++) malla(new T.TorusGeometry(r * k / 5, 0.0022, 4, 48).translate(0, 0, z + 0.002), L, g, false);
  };
  if (tipo === 'fresnel' || tipo === 'pc') {
    malla(new T.CylinderGeometry(0.13, 0.12, 0.3, 32).rotateX(Math.PI / 2).translate(0, 0, -0.02), m.grafito, g);
    malla(new T.BoxGeometry(0.2, 0.05, 0.18).translate(0, 0.145, -0.04), m.negro, g);
    malla(new T.TorusGeometry(0.12, 0.012, 8, 40).translate(0, 0, 0.13), m.negro, g);
    lente(0.105, 0.135, tipo === 'fresnel');
    malla(new T.CylinderGeometry(0.012, 0.012, 0.06, 8).translate(0, -0.15, -0.05), m.naranja, g); // mando del carro
  } else if (tipo === 'par') {
    malla(new T.CylinderGeometry(0.125, 0.125, 0.38, 32, 1, true).rotateX(Math.PI / 2), m.negro, g);
    malla(new T.CircleGeometry(0.125, 32).rotateY(Math.PI).translate(0, 0, -0.19), m.negro, g);
    malla(new T.TorusGeometry(0.125, 0.01, 8, 40).translate(0, 0, 0.19), m.negro, g);
    lente(0.115, 0.16, false);
  } else if (tipo === 'recorte') {
    malla(new T.SphereGeometry(0.13, 32, 16).scale(1, 1, 0.9).translate(0, 0, -0.18), m.grafito, g);
    malla(new T.CylinderGeometry(0.075, 0.09, 0.3, 28).rotateX(Math.PI / 2).translate(0, 0, 0.05), m.grafito, g);
    malla(new T.CylinderGeometry(0.085, 0.085, 0.24, 28).rotateX(Math.PI / 2).translate(0, 0, 0.3), m.negro, g);
    lente(0.075, 0.42, false);
    for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) malla(new T.BoxGeometry(x ? 0.05 : 0.012, y ? 0.05 : 0.012, 0.012).translate(x * 0.115, y * 0.115, 0.02), m.naranja, g);
  } else if (tipo === 'butanito') {
    malla(new T.BoxGeometry(0.2, 0.17, 0.15).translate(0, 0, -0.04), m.grafito, g);
    malla(new T.CylinderGeometry(0.1, 0.05, 0.08, 24, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.07), m.acero, g);
    malla(new T.CylinderGeometry(0.008, 0.008, 0.09, 8).rotateZ(Math.PI / 2).translate(0, 0, 0.07), lenteMat(), g, false);
  } else if (tipo === 'panel') {
    malla(new T.BoxGeometry(cat.ancho + 0.04, cat.alto + 0.04, 0.05).translate(0, 0, -0.03), m.grafito, g);
    malla(new T.PlaneGeometry(cat.ancho, cat.alto), lenteMat(), g, false);
  }
  return g;
}
function horquilla(tipo) {
  const g = new T.Group(), m = mats(), w = tipo === 'panel' ? F.FOCOS.panel.ancho / 2 + 0.05 : 0.15, h = 0.2;
  malla(new T.BoxGeometry(0.02, h, 0.03).translate(w, -h / 2 + 0.02, 0), m.negro, g);
  malla(new T.BoxGeometry(0.02, h, 0.03).translate(-w, -h / 2 + 0.02, 0), m.negro, g);
  malla(new T.BoxGeometry(2 * w + 0.02, 0.02, 0.03).translate(0, -h + 0.02, 0), m.negro, g);
  return g;
}
// Palas: cuatro hojas articuladas en el borde de la boca. 'der' es la derecha vista desde detrás del foco (-x local).
function crearPalas(tipo) {
  const cat = F.FOCOS[tipo], m = mats(), g = new T.Group(), hojas = {};
  const zBoca = tipo === 'panel' ? 0.005 : 0.14;
  const def = { sup: [0, 1], inf: [0, -1], der: [-1, 0], izq: [1, 0] };
  for (const [lado, [sx, sy]] of Object.entries(def)) {
    const R = cat.extensa ? (sy ? cat.alto / 2 : cat.ancho / 2) : cat.apertura / 2 + 0.03;
    const largo = cat.extensa ? (sy ? cat.ancho : cat.alto) : cat.apertura + 0.06;
    const bisagra = new T.Group(); bisagra.position.set(sx * R, sy * R, zBoca);
    bisagra.rotation.z = sy ? (sy > 0 ? 0 : Math.PI) : (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    const hoja = malla(new T.PlaneGeometry(largo, F.PALA_LARGO).translate(0, F.PALA_LARGO / 2, 0), m.pala, bisagra, false);
    g.add(bisagra); hojas[lado] = hoja;
  }
  return { grupo: g, hojas };
}
// beta 90: hoja plegada hacia fuera; 0: paralela al eje; -90: cerrada sobre la boca
function orientarPalas(p, palas) { for (const [lado, hoja] of Object.entries(p.hojas)) hoja.rotation.x = rad(90 - Math.max(-90, Math.min(90, palas?.[lado] ?? 90))) }

// ---------- textura de perfil (map) calculada con la física ----------
// Se muestrea fisica.intensidadEfectiva() a la distancia del sujeto: así el render incluye palas (también las
// del panel), cuchillas, snoot, difusor y el tamaño real del panel, igual que el fotómetro.
function mapaPerfil(f, angulo, D) {
  const n = F.FOCOS[f.tipo].extensa || f.modificador?.tipo === 'seda' ? 48 : 96, data = new Uint8Array(n * n * 4), g = { ...f, pos: [0, 0, 0], apunta: [0, 0, 1], nivel: 100 };
  const tn = Math.tan(angulo), { r, u } = F.marco(g), vals = new Float32Array(n * n); let max = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n * 2 - 1) * tn, y = ((j + 0.5) / n * 2 - 1) * tn;
    const d = F.vec.norm([r[0] * x + u[0] * y, r[1] * x + u[1] * y, 1]);
    const I = F.intensidadEfectiva(g, d, D); vals[j * n + i] = I; if (I > max) max = I;
  }
  for (let k = 0; k < n * n; k++) { const c = max > 0 ? Math.round(255 * vals[k] / max) : 0; data[4 * k] = data[4 * k + 1] = data[4 * k + 2] = c; data[4 * k + 3] = 255 }
  const tex = new T.DataTexture(data, n, n); tex.colorSpace = T.NoColorSpace; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  return { tex, max }; // max en candelas al 100 % del dimmer
}
function mapaCoseno() {
  const n = 32, data = new Uint8Array(n * n * 4), tn = Math.tan(rad(85));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * tn, y = ((j + .5) / n * 2 - 1) * tn, c = Math.round(255 / Math.hypot(x, y, 1)), k = 4 * (j * n + i); data[k] = data[k + 1] = data[k + 2] = c; data[k + 3] = 255 }
  const t = new T.DataTexture(data, n, n); t.colorSpace = T.NoColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

// ---------- fuentes grandes: varias luces repartidas por la superficie emisora ----------
// Una SpotLight es un punto y da sombras de borde duro. Para un panel, un difusor o un rebote se reparte la luz en
// 4 luces con sombra situadas en la superficie: la penumbra sale de la geometría real, no de un desenfoque.
const UMBRAL_EXTENSA = 8; // grados de tamaño aparente a partir de los que se reparte
class Emisor {
  constructor(scene) { this.scene = scene; this.luces = [] }
  ajustar(n, mapa, mapSize) {
    while (this.luces.length < n) { const l = new T.SpotLight('#fff', 0, 0, rad(30), 0, 2); l.castShadow = true; l.shadow.mapSize.set(mapSize, mapSize); l.shadow.bias = -0.0015; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.3; l.shadow.camera.far = 14; this.scene.add(l, l.target); this.luces.push(l) }
    while (this.luces.length > n) { const l = this.luces.pop(); this.scene.remove(l, l.target); l.dispose() }
    for (const l of this.luces) l.map = mapa;
  }
  // centro, ejes r y u, tamaño (ancho, alto), dirección a, ángulo, intensidad total, color
  colocar({ centro, r, u, ancho, alto, a, angulo, I, color, radio }) {
    const k = this.luces.length, off = k === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[0, 0]];
    this.luces.forEach((l, i) => {
      const [sx, sy] = off[i], p = F.vec.add(F.vec.add(centro, F.vec.mul(r, sx * ancho * 0.28)), F.vec.mul(u, sy * alto * 0.28));
      l.position.set(...p); l.target.position.set(...F.vec.add(p, a)); l.target.updateMatrixWorld();
      l.angle = angulo; l.penumbra = 0; l.intensity = I / k; l.color.copy(color); l.shadow.radius = radio; l.shadow.blurSamples = 12;
    });
  }
  quitar() { for (const l of this.luces) { this.scene.remove(l, l.target); l.dispose() } this.luces = [] }
}

// ---------- una luminaria ----------
class Luminaria {
  constructor(v, f) {
    this.v = v; this.id = f.id; this.raiz = new T.Group(); v.scene.add(this.raiz); this.lentes = [];
    this.luz = new T.SpotLight('#ffffff', 0, 0, rad(30), 0, 2);
    this.luz.castShadow = true; this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.bias = -0.0015; this.luz.shadow.normalBias = 0.02; this.luz.shadow.camera.near = 0.5; // por delante de la boca de cualquier foco (el recorte llega a 0,42 m) this.luz.shadow.camera.far = 14;
    v.scene.add(this.luz, this.luz.target); this.tipo = null; this.firma = ''; this.emisor = new Emisor(v.scene);
  }
  construir(tipo) {
    this.raiz.traverse(o => { if (o.isMesh) o.geometry.dispose() }); this.lentes.forEach(l => l.dispose()); this.raiz.clear(); this.lentes = []; this.tipo = tipo;
    this.pie = pie(); this.raiz.add(this.pie.g);
    this.cuerpoG = new T.Group(); this.cuerpoG.add(cuerpo(tipo, this.lentes));
    this.palas = F.FOCOS[tipo].palas ? crearPalas(tipo) : null; if (this.palas) this.cuerpoG.add(this.palas.grupo);
    this.giro = new T.Group(); this.giro.add(horquilla(tipo), this.cuerpoG); this.raiz.add(this.giro);
    this.haz = new T.Mesh(new T.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), mats().haz); this.raiz.add(this.haz);
    this.difusor = new T.Group(); const marco = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ color: '#f3f1ea', roughness: 1, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }));
    const borde = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 0.001)), new T.LineBasicMaterial({ color: '#2a2b2e' })); this.difusor.add(marco, borde); this.difusor.visible = false; this.raiz.add(this.difusor); this.difusorMat = marco.material;
    // Las piezas del propio foco no proyectan sombra: la luz sale de dentro de la carcasa y se taparía a sí misma.
    this.raiz.traverse(o => { if (o.isMesh) o.castShadow = false });
  }
  actualizar(f) {
    if (this.tipo !== f.tipo) this.construir(f.tipo);
    const on = f.encendida !== false && (f.nivel ?? 100) > 0, [x, y, z] = f.pos, a = F.vec.norm(F.vec.sub(f.apunta, f.pos));
    this.pie.g.position.set(x, 0, z); this.pie.col.scale.y = Math.max(0.3, y - 0.2);
    this.giro.position.set(x, y, z); this.giro.rotation.set(0, Math.atan2(a[0], a[2]), 0);
    this.cuerpoG.rotation.set(-Math.asin(Math.max(-1, Math.min(1, a[1]))), 0, 0);
    if (this.palas) orientarPalas(this.palas, f.palas);
    const p = F.perfil(f), D = Math.max(0.3, F.vec.len(F.vec.sub(this.v.centro, f.pos)));
    const mt = f.modificador?.tipo, angulo = p.lambertiana || mt === 'seda' ? rad(85) : mt === 'gasa' ? Math.min(rad(80), rad(Math.max(60, p.fieldDeg))) : Math.min(rad(85), rad(Math.max(6, p.fieldDeg * 0.85)));
    const firma = JSON.stringify([f.tipo, f.carro, f.lampara, f.enfoque, f.palas, f.cuchillas, f.modificador, Math.round(D * 20)]);
    if (firma !== this.firma) { this.luz.map?.dispose(); const m = mapaPerfil(f, angulo, D); this.luz.map = m.tex; this.pico = m.max; this.firma = firma }
    this.luz.angle = angulo; this.luz.penumbra = 0;
    this.luz.position.set(x, y, z); this.luz.target.position.set(...f.apunta); this.luz.target.updateMatrixWorld();
    this.luz.intensity = on ? this.pico * (f.nivel ?? 100) / 100 : 0; // candelas (three.js r155+ usa unidades físicas)
    const c = F.colorLuz(f), g = this.v.ganancias; this.luz.color.setRGB(c[0] * g[0], c[1] * g[1], c[2] * g[2], T.LinearSRGBColorSpace);
    for (const l of this.lentes) l.emissive.setRGB(Math.min(1, c[0] * g[0] / 2), Math.min(1, c[1] * g[1] / 2), Math.min(1, c[2] * g[2] / 2), T.LinearSRGBColorSpace);
    const md = f.modificador, dif = md && F.DIFUSORES[md.tipo] && F.admite(f.tipo, md.tipo);
    this.difusor.visible = !!dif; if (dif) { const t = md.tam ?? 1; this.difusor.position.set(...F.vec.add(f.pos, F.vec.mul(a, md.distancia ?? 0.6))); this.difusor.lookAt(...f.pos); this.difusor.scale.set(t, t, 1); this.difusorMat.opacity = md.tipo === 'seda' ? 0.75 : 0.45 }
    const tam = F.tamanoAparente(f, this.v.centro);
    this.luz.shadow.radius = Math.min(6, 1.5 + tam * 0.4); this.luz.shadow.blurSamples = 16;
    // Fuente grande (panel o difusor que dispersa mucho): la luz se reparte en 4 puntos de la superficie emisora
    const grande = F.FOCOS[f.tipo].extensa || (dif && F.DIFUSORES[md.tipo].dispersion >= 0.5);
    if (on && grande && tam > UMBRAL_EXTENSA) {
      const { r, u } = F.marco(f), cat = F.FOCOS[f.tipo];
      const centro = dif && !cat.extensa ? F.vec.add(f.pos, F.vec.mul(a, md.distancia ?? 0.6)) : f.pos;
      const [w, h] = cat.extensa ? [cat.ancho, cat.alto] : [md.tam ?? 1, md.tam ?? 1];
      this.emisor.ajustar(4, this.luz.map, 512);
      this.emisor.colocar({ centro, r, u, ancho: w, alto: h, a, angulo, I: this.luz.intensity, color: this.luz.color, radio: 2 });
      this.luz.intensity = 0; this.luz.castShadow = false;
    } else { this.emisor.ajustar(0); this.luz.castShadow = true }
    this.brillo = on ? (f.nivel ?? 100) / 100 : 0;
    const d = F.vec.len(F.vec.sub(f.apunta, f.pos)), ang = p.lambertiana ? 50 : p.beamDeg / 2, k = Math.tan(rad(ang)) * d;
    this.haz.visible = this.v.haces && on; this.haz.position.set(x, y, z); this.haz.lookAt(...f.apunta); this.haz.scale.set(k, k, d);
  }
  quitar() { this.emisor.quitar(); this.raiz.traverse(o => { if (o.isMesh) o.geometry.dispose() }); this.lentes.forEach(l => l.dispose()); this.v.scene.remove(this.raiz, this.luz, this.luz.target); this.luz.map?.dispose(); this.luz.dispose() }
}

// ---------- rebote: panel visible y fuente secundaria lambertiana (un solo rebote, como en fisica.js) ----------
class Rebote {
  constructor(v) {
    this.v = v; this.malla = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: T.DoubleSide }));
    this.malla.receiveShadow = true; this.marco = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 0.001)), new T.LineBasicMaterial({ color: '#333' })); this.malla.add(this.marco);
    this.mapa = mapaCoseno(); this.emisor = new Emisor(v.scene); v.scene.add(this.malla);
  }
  actualizar(rb, luminarias) {
    const on = rb && rb.activo !== false; this.malla.visible = on; if (!on) { this.emisor.ajustar(0); return }
    const R = F.REBOTES[rb.tipo], n = F.vec.norm(rb.normal);
    this.malla.position.set(...rb.pos); this.malla.lookAt(...F.vec.add(rb.pos, n)); this.malla.scale.set(rb.ancho, rb.alto, 1);
    this.malla.material.color.setRGB(...(rb.tipo === 'oro' ? [0.95, 0.75, 0.4] : rb.tipo === 'plata' ? [0.85, 0.87, 0.9] : [0.95, 0.95, 0.93]));
    this.malla.material.metalness = rb.tipo === 'blanco' ? 0 : 0.6; this.malla.material.roughness = rb.tipo === 'blanco' ? 0.95 : 0.45;
    let Ein = 0; const cin = [0, 0, 0];
    for (const f of luminarias) { const E = F.iluminanciaFoco(f, rb.pos, n), c = F.colorLuz(f); Ein += E; for (let i = 0; i < 3; i++) cin[i] += E * c[i] }
    if (Ein > 0) for (let i = 0; i < 3; i++) cin[i] /= Ein; else cin.fill(1); // el rebote devuelve el color de la luz que recibe, teñido por su superficie
    let r = F.vec.cross(n, [0, 1, 0]); r = F.vec.len(r) < 1e-6 ? [1, 0, 0] : F.vec.norm(r); const u = F.vec.cross(r, n);
    this.emisor.ajustar(4, this.mapa, 512);
    const g = this.v.ganancias, col = new T.Color().setRGB(cin[0] * R.color[0] * g[0], cin[1] * R.color[1] * g[1], cin[2] * R.color[2] * g[2], T.LinearSRGBColorSpace);
    this.emisor.colocar({ centro: F.vec.add(rb.pos, F.vec.mul(n, 0.02)), r, u, ancho: rb.ancho, alto: rb.alto, a: n, angulo: rad(85), I: R.reflectancia * Ein * rb.ancho * rb.alto / Math.PI, color: col, radio: 2 }); // I0 = L·A con L = ρE/π
  }
  quitar() { this.emisor.quitar(); this.v.scene.remove(this.malla); this.malla.geometry.dispose(); this.malla.material.dispose(); this.mapa.dispose() }
}

// ---------- sujeto: carga bajo demanda, escala, encuadre y puntos de medida ----------
class Sujeto {
  constructor(v) { this.v = v; this.grupo = new T.Group(); v.scene.add(this.grupo); this.cache = new Map(); this.id = null; this.material = 'original'; this.neutros = {}; this.gen = 0; this.vivo = true }
  async cargar(id) {
    const cfg = MODELOS[id]; if (!cfg) throw new RangeError('Modelo desconocido: ' + id);
    const gen = ++this.gen; let entrada = this.cache.get(id);
    if (!entrada) {
      const gltf = await new T.GLTFLoader().loadAsync(BASE + cfg.archivo);
      if (gen !== this.gen || !this.vivo) { gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) m[k]?.dispose(); m.dispose() } } }); return null } // carga antigua: se descarta
      const obj = gltf.scene; obj.rotation.y = rad(cfg.giro);
      let box = new T.Box3().setFromObject(obj); const s = cfg.altura / box.getSize(new T.Vector3()).y; obj.scale.setScalar(s);
      box = new T.Box3().setFromObject(obj); const c = box.getCenter(new T.Vector3());
      obj.position.set(-c.x, ALTURA_PEANA - box.min.y, -c.z);
      const mallas = []; obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.original = o.material; mallas.push(o) } });
      entrada = { obj, mallas, cfg }; this.cache.set(id, entrada);
    }
    if (gen !== this.gen || !this.vivo) return null;
    if (this.id && this.id !== id) { const prev = this.cache.get(this.id); if (prev) this.grupo.remove(prev.obj); this.liberar(this.id) }
    this.id = id; this.grupo.add(entrada.obj); this.ponerMaterial(this.material); this.calcularPuntos(); return entrada;
  }
  liberar(id) { // solo guardamos en memoria el modelo actual
    const e = this.cache.get(id); if (!e) return;
    for (const m of e.mallas) { m.geometry.dispose(); for (const mat of [m.userData.original].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) mat[k]?.dispose(); mat.dispose() } }
    for (const k of Object.keys(this.neutros)) if (e.mallas.some(m => k.endsWith('|' + m.uuid))) { this.neutros[k].dispose(); delete this.neutros[k] }
    this.cache.delete(id);
  }
  ponerMaterial(tipo) {
    this.material = tipo; const e = this.cache.get(this.id); if (!e) return;
    for (const m of e.mallas) {
      const orig = m.userData.original;
      if (tipo === 'original') { m.material = orig; continue }
      const color = tipo === 'escayola' ? '#e9e6df' : '#777777'; // gris ≈ 18 % de reflectancia en sRGB 0,47 aprox.
      const key = tipo + '|' + m.uuid;
      if (!this.neutros[key]) this.neutros[key] = new T.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, normalMap: orig.normalMap || null });
      m.material = this.neutros[key];
    }
    this.v.necesita = true;
  }
  // Puntos de medida: se buscan sobre la superficie del modelo lanzando rayos hacia la cara.
  calcularPuntos() {
    const e = this.cache.get(this.id), box = new T.Box3().setFromObject(e.obj), size = box.getSize(new T.Vector3());
    const yc = box.min.y + size.y * e.cfg.cara, centro = new T.Vector3((box.min.x + box.max.x) / 2, yc, (box.min.z + box.max.z) / 2);
    const ray = new T.Raycaster(), puntos = {};
    const tirar = (az, nombre) => {
      // Si el rayo no toca el modelo (cuellos finos, animales girados), se prueba algo más arriba o abajo.
      for (const dy of [0, 0.04, -0.04, 0.08, -0.08, 0.14, -0.14, 0.2, -0.2]) {
        const o = centro.clone(); o.y += dy * size.y;
        const dir = new T.Vector3(Math.sin(rad(az)), 0, Math.cos(rad(az)));
        ray.set(o.clone().addScaledVector(dir, 3), dir.clone().negate()); const hit = ray.intersectObject(e.obj, true)[0];
        if (!hit) continue;
        const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if (n.dot(dir) < 0) n.negate(); // normal hacia fuera, del lado desde el que se mira
        puntos[nombre] = { pos: hit.point.toArray(), normal: n.toArray() }; return;
      }
      // Último recurso: un punto en la caja del modelo con la normal hacia el observador
      const dir = [Math.sin(rad(az)), 0, Math.cos(rad(az))];
      puntos[nombre] = { pos: [centro.x + dir[0] * size.x / 2, centro.y, centro.z + dir[2] * size.z / 2], normal: dir };
    };
    tirar(0, 'sujeto'); tirar(-40, 'izquierda'); tirar(40, 'derecha');
    if (puntos.sujeto) puntos.sujeto.normal = [0, 0, 1]; // fotómetro incidente mirando a cámara
    this.centro = centro.toArray(); this.puntos = puntos; this.v.centro = this.centro;
    this.medio = box.getCenter(new T.Vector3());
    this.alto = size.y; this.ancho = Math.max(size.x, size.z * 0.6); this.cara = centro.clone();
  }
}

// ---------- visor ----------
export function crearPlato(host) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!window.__capturas });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
  renderer.toneMapping = T.NeutralToneMapping; renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.domElement.className = 'pl-canvas'; host.appendChild(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color('#0f1113');
  const camera = new T.PerspectiveCamera(40, 1, 0.05, 60);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI / 2 - 0.02; controls.minDistance = 0.6; controls.maxDistance = 10;
  scene.add(fondoContinuo(), peana());
  const ambiente = new T.AmbientLight('#ffffff', 0); scene.add(ambiente);
  // Luz de trabajo: solo en la vista del plató, para ver el equipo. No cuenta en el fotómetro ni en la vista de cámara.
  const trabajo = new T.HemisphereLight('#d8dde3', '#2a2b2d', 0); scene.add(trabajo);
  const v = { renderer, scene, camera, controls, luminarias: new Map(), vista: 'plato', haces: false, necesita: true, diafragma: 4, ev: 0, centro: F.SUJETO.centro.slice(), ganancias: [1, 1, 1] };
  // Balance de blancos de la cámara: ganancias por canal (verde = 1) para que una fuente a esa temperatura salga neutra.
  v.balance = K => { const w = F.rgbDeCCT(K); v.ganancias = [w[1] / w[0], 1, w[1] / w[2]] };
  v.sujeto = new Sujeto(v); v.rebote = new Rebote(v);
  v.ponerVista = (nombre) => {
    v.vista = nombre; const c = new T.Vector3(...v.centro), alto = v.sujeto.alto || 0.5;
    if (nombre === 'plato') { camera.fov = 45; camera.position.set(3.4, 2.3, 1.6); controls.target.set(-0.2, 1.2, -0.4) }
    else { const ancho = v.sujeto.ancho || alto, base = Math.max(alto, ancho / Math.max(0.6, camera.aspect)), enc = nombre === 'rostro' ? alto * 0.45 : base * 1.25; const t = nombre === 'rostro' ? c : (v.sujeto.medio || c); camera.fov = 2 * Math.atan(enc / 2 / 3) * 180 / Math.PI; camera.position.set(t.x, t.y, c.z + 3); controls.target.copy(t) }
    camera.updateProjectionMatrix(); controls.update(); controls.enabled = nombre === 'plato'; v.necesita = true;
  };
  v.ajustar = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); v.necesita = true };
  v.actualizar = (estado) => {
    const vivos = new Set();
    for (const f of estado.luminarias) { let L = v.luminarias.get(f.id); if (!L) { L = new Luminaria(v, f); v.luminarias.set(f.id, L) } L.actualizar(f); vivos.add(f.id) }
    for (const [id, L] of v.luminarias) if (!vivos.has(id)) { L.quitar(); v.luminarias.delete(id) }
    v.rebote.actualizar(estado.rebotes?.[0], estado.luminarias.filter(f => f.encendida !== false));
    ambiente.intensity = estado.ambiente || 0; // con unidades físicas, AmbientLight de intensidad E da la misma salida que E lux sobre un difusor
    v.necesita = true;
  };
  v.render = () => {
    const enCamara = v.vista !== 'plato', exp = exposicionRender(v.diafragma) * 2 ** v.ev;
    renderer.toneMappingExposure = exp;
    trabajo.intensity = enCamara ? 0 : luxCorrecto(v.diafragma) * 0.35;
    for (const L of v.luminarias.values()) { L.haz.visible = v.haces && !enCamara && L.brillo > 0; for (const l of L.lentes) l.emissiveIntensity = L.brillo * 0.9 / exp }
    renderer.render(scene, camera); v.necesita = false;
  };
  let raf = 0; const bucle = () => { raf = requestAnimationFrame(bucle); if (controls.enabled && controls.update()) v.necesita = true; if (v.necesita) v.render() };
  controls.addEventListener('change', () => { v.necesita = true });
  const ro = new ResizeObserver(() => v.ajustar()); ro.observe(host);
  v.arrancar = () => { v.ajustar(); v.ponerVista(v.vista); if (!raf) bucle() };
  v.parar = () => { cancelAnimationFrame(raf); raf = 0 };
  v.desmontar = () => {
    v.parar(); ro.disconnect(); controls.dispose(); v.sujeto.vivo = false; v.sujeto.gen++; v.rebote.quitar();
    for (const L of v.luminarias.values()) L.quitar();
    if (v.sujeto.id) v.sujeto.liberar(v.sujeto.id); Object.values(v.sujeto.neutros).forEach(m => m.dispose());
    scene.traverse(o => { if (o.isMesh) o.geometry.dispose() });
    renderer.dispose(); renderer.domElement.remove();
  };
  return v;
}
