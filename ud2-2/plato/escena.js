// MTA LAB · 2.2 · Plató 3D · escena three.js (solo dibuja).
// Los números (intensidades, perfiles, palas) salen de fisica.js para que render y fotómetro cuadren:
// cada luminaria es una SpotLight con intensidad en candelas y una textura proyectada (map)
// calculada con fisica.intensidad(), que ya incluye perfil, palas, cuchillas y snoot.
// Sombras: VSM con desenfoque según el tamaño aparente de la fuente (aproximación documentada).
import * as T from '../comun3d/vendor/three-mtalab.js';
import * as F from './fisica.js';
import { crearCabeza, ALTURA_BASE } from './cabeza.js';

export { T };
const rad = d => d * Math.PI / 180;

// Calibración de la cámara virtual (didáctica): ISO 100, 1/50 s, constante incidente C = 250.
// Con el diafragma de cámara a f/N, un gris del 18 % bien expuesto recibe E = N²·C/(t·ISO) lux.
export const CAMARA = { iso: 100, t: 1 / 50, C: 250 };
export function luxCorrecto(N) { return N * N * CAMARA.C / (CAMARA.t * CAMARA.iso) }
function exposicionRender(N) { const E = luxCorrecto(N); return 0.18 / (0.18 * E / Math.PI) } // gris 18 % → 0,18

// ---------- materiales ----------
const M = {};
function mats() {
  if (M.ok) return M;
  Object.assign(M, {
    ok: true,
    suelo: new T.MeshStandardMaterial({ color: '#3a3b3d', roughness: 0.9 }),
    papel: new T.MeshStandardMaterial({ color: '#b9bbbd', roughness: 0.95 }),
    negro: new T.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.55, metalness: 0.3 }),
    grafito: new T.MeshStandardMaterial({ color: '#2b2d31', roughness: 0.5, metalness: 0.4 }),
    acero: new T.MeshStandardMaterial({ color: '#8e949b', roughness: 0.35, metalness: 0.8 }),
    naranja: new T.MeshStandardMaterial({ color: '#ff8a2a', roughness: 0.5 }),
    lente: new T.MeshStandardMaterial({ color: '#dfe6ea', roughness: 0.15, metalness: 0, emissive: '#000000' }),
    panel: new T.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.6, emissive: '#000000' }),
    pala: new T.MeshStandardMaterial({ color: '#202124', roughness: 0.6, metalness: 0.3, side: T.DoubleSide }),
    haz: new T.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0.06, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }),
  });
  return M;
}
function malla(geo, mat, padre, sombra = true) { const m = new T.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; if (padre) padre.add(m); return m }

// ---------- plató: suelo y fondo continuo (ciclorama de papel) ----------
function fondoContinuo() {
  const g = new T.Group(); const m = mats();
  malla(new T.PlaneGeometry(14, 12).rotateX(-Math.PI / 2).translate(0, 0, 1), m.suelo, g, false);
  // Perfil (z, y): suelo de papel, curva de 0,7 m de radio y pared hasta 3 m
  const zPared = -2.5, R = 0.7, pts = [[1.2, 0.002]];
  for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI / 2; pts.push([zPared + R - Math.sin(t) * R, 0.002 + R - Math.cos(t) * R]) }
  pts.push([zPared, 3.0]);
  const ancho = 3.6, pos = [], idx = [];
  pts.forEach(([z, y], i) => { pos.push(-ancho / 2, y, z, ancho / 2, y, z); if (i) { const a = 2 * i - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const papel = malla(geo, m.papel, g, false); papel.name = 'papel';
  // Soportes del rollo de papel
  for (const x of [-ancho / 2 - 0.08, ancho / 2 + 0.08]) {
    malla(new T.CylinderGeometry(0.018, 0.018, 3.15, 10).translate(x, 1.575, zPared - 0.05), m.acero, g);
    for (const a of [0, 2.1, 4.2]) malla(new T.CylinderGeometry(0.012, 0.012, 0.5, 6).rotateZ(Math.PI / 2 - 0.35).rotateY(a).translate(x + Math.cos(a) * 0.2, 0.09, zPared - 0.05 - Math.sin(a) * 0.2), m.acero, g);
  }
  malla(new T.CylinderGeometry(0.055, 0.055, ancho + 0.1, 24).rotateZ(Math.PI / 2).translate(0, 3.08, zPared - 0.02), m.papel, g);
  return g;
}

// ---------- sujeto: cabeza de foam en su peana ----------
function sujeto() {
  const g = new T.Group(); const m = mats();
  const { grupo, material } = crearCabeza(T); grupo.position.set(...F.SUJETO.centro); g.add(grupo);
  const yTop = F.SUJETO.centro[1] - ALTURA_BASE;
  malla(new T.CylinderGeometry(0.02, 0.02, yTop, 12).translate(0, yTop / 2, 0), m.acero, g);
  malla(new T.CylinderGeometry(0.06, 0.06, 0.02, 24).translate(0, yTop - 0.01, 0), m.grafito, g);
  malla(new T.CylinderGeometry(0.22, 0.25, 0.03, 32).translate(0, 0.015, 0), m.grafito, g);
  return { grupo: g, materialFoam: material };
}

// ---------- pie de foco (trípode) ----------
function pie(alto) {
  const g = new T.Group(), m = mats();
  malla(new T.CylinderGeometry(0.016, 0.02, alto, 10).translate(0, alto / 2, 0), m.negro, g);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, l = 0.62;
    const pata = malla(new T.CylinderGeometry(0.011, 0.011, l, 6), m.negro, g);
    pata.position.set(Math.cos(a) * 0.24, 0.24, Math.sin(a) * 0.24); pata.lookAt(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); pata.rotateX(Math.PI / 2);
  }
  return g;
}

// ---------- cuerpos de las luminarias (local: +z = dirección del haz, origen en el eje de la horquilla) ----------
function cuerpo(tipo) {
  const g = new T.Group(), m = mats(); const cat = F.FOCOS[tipo];
  const lente = (r, z, fresnel) => {
    const l = malla(new T.CircleGeometry(r, 48).translate(0, 0, z), m.lente, g, false); l.name = 'lente';
    if (fresnel) for (let k = 1; k < 5; k++) malla(new T.TorusGeometry(r * k / 5, 0.0025, 4, 48).translate(0, 0, z + 0.002), m.lente, g, false);
    return l;
  };
  if (tipo === 'fresnel' || tipo === 'pc') {
    malla(new T.CylinderGeometry(0.13, 0.12, 0.3, 32).rotateX(Math.PI / 2).translate(0, 0, -0.02), m.grafito, g);
    malla(new T.BoxGeometry(0.2, 0.06, 0.2).translate(0, 0.15, -0.04), m.negro, g); // rejilla de ventilación
    malla(new T.TorusGeometry(0.12, 0.012, 8, 40).translate(0, 0, 0.13), m.negro, g);
    lente(0.105, 0.135, tipo === 'fresnel');
    malla(new T.CylinderGeometry(0.012, 0.012, 0.08, 8).rotateZ(Math.PI / 2).translate(0, -0.14, -0.05), m.naranja, g); // mando del carro
  } else if (tipo === 'par') {
    malla(new T.CylinderGeometry(0.125, 0.125, 0.38, 32, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.0), m.negro, g);
    malla(new T.CircleGeometry(0.125, 32).rotateY(Math.PI).translate(0, 0, -0.19), m.negro, g);
    malla(new T.TorusGeometry(0.125, 0.01, 8, 40).translate(0, 0, 0.19), m.negro, g);
    lente(0.115, 0.16, false);
  } else if (tipo === 'recorte') {
    malla(new T.SphereGeometry(0.13, 32, 16).scale(1, 1, 0.9).translate(0, 0, -0.18), m.grafito, g);
    malla(new T.CylinderGeometry(0.075, 0.09, 0.3, 28).rotateX(Math.PI / 2).translate(0, 0, 0.05), m.grafito, g);
    malla(new T.CylinderGeometry(0.085, 0.085, 0.24, 28).rotateX(Math.PI / 2).translate(0, 0, 0.3), m.negro, g);
    lente(0.075, 0.42, false);
    for (const [x, y] of [[0, 0.1], [0, -0.1], [0.1, 0], [-0.1, 0]]) malla(new T.BoxGeometry(x ? 0.06 : 0.012, y ? 0.06 : 0.012, 0.012).translate(x * 1.1, y * 1.1, 0.0), m.naranja, g); // tiradores de cuchillas
  } else if (tipo === 'butanito') {
    malla(new T.BoxGeometry(0.2, 0.17, 0.15).translate(0, 0, -0.04), m.grafito, g);
    malla(new T.CylinderGeometry(0.1, 0.05, 0.08, 24, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.06), m.acero, g);
    malla(new T.CylinderGeometry(0.006, 0.006, 0.09, 8).rotateZ(Math.PI / 2).translate(0, 0, 0.06), m.lente, g, false);
  } else if (tipo === 'panel') {
    malla(new T.BoxGeometry(cat.ancho + 0.04, cat.alto + 0.04, 0.05).translate(0, 0, -0.03), m.grafito, g);
    const cara = malla(new T.PlaneGeometry(cat.ancho, cat.alto).translate(0, 0, 0.0), m.panel.clone(), g, false); cara.name = 'lente';
  }
  return g;
}
// Horquilla (yugo) a la medida del cuerpo
function horquilla(tipo) {
  const g = new T.Group(), m = mats(), w = tipo === 'panel' ? F.FOCOS.panel.ancho / 2 + 0.06 : 0.16, h = 0.2;
  malla(new T.BoxGeometry(0.02, h, 0.03).translate(w, -h / 2 + 0.02, 0), m.negro, g);
  malla(new T.BoxGeometry(0.02, h, 0.03).translate(-w, -h / 2 + 0.02, 0), m.negro, g);
  malla(new T.BoxGeometry(2 * w + 0.02, 0.02, 0.03).translate(0, -h + 0.02, 0), m.negro, g);
  return g;
}
// Palas: cuatro hojas articuladas en el borde de la boca
function crearPalas(tipo) {
  const cat = F.FOCOS[tipo], m = mats(), g = new T.Group(); g.name = 'palas';
  const zBoca = tipo === 'panel' ? 0.005 : 0.14, hojas = {};
  const def = { sup: [0, 1], inf: [0, -1], der: [-1, 0], izq: [1, 0] }; // der = -x local (visto desde detrás del foco)
  for (const [lado, [sx, sy]] of Object.entries(def)) {
    const R = cat.extensa ? (sy ? cat.alto / 2 : cat.ancho / 2) : cat.apertura / 2 + 0.03, anchoHoja = cat.extensa ? (sy ? cat.ancho : cat.alto) : cat.apertura + 0.06;
    const bisagra = new T.Group(); bisagra.position.set(sx * R, sy * R, zBoca);
    bisagra.rotation.z = sy ? (sy > 0 ? 0 : Math.PI) : (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    const hoja = malla(new T.PlaneGeometry(anchoHoja, F.PALA_LARGO).translate(0, F.PALA_LARGO / 2, 0), m.pala, bisagra, false);
    hoja.rotation.x = 0; bisagra.add(hoja); g.add(bisagra); hojas[lado] = hoja;
  }
  return { grupo: g, hojas };
}
function orientarPalas(p, palas) {
  for (const [lado, hoja] of Object.entries(p.hojas)) {
    const beta = Math.max(-90, Math.min(90, palas?.[lado] ?? 90));
    // beta 90: hoja plegada hacia fuera; 0: paralela al eje; -90: cerrada sobre la boca
    hoja.rotation.x = rad(90 - beta) * 1 - Math.PI / 2;
  }
}

// ---------- textura de perfil (map) calculada con la física ----------
const MAPA = 96;
function mapaPerfil(f, angulo) {
  const data = new Uint8Array(MAPA * MAPA * 4), g = { ...f, pos: [0, 0, 0], apunta: [0, 0, 1], nivel: 100 };
  const I0 = F.intensidadPico(g), tn = Math.tan(angulo), { r, u } = F.marco(g);
  for (let j = 0; j < MAPA; j++) for (let i = 0; i < MAPA; i++) {
    const x = ((i + 0.5) / MAPA * 2 - 1) * tn, y = ((j + 0.5) / MAPA * 2 - 1) * tn;
    const d = F.vec.norm([r[0] * x + u[0] * y, r[1] * x + u[1] * y, 1]);
    let v = F.FOCOS[f.tipo].extensa ? Math.max(0, d[2]) : F.intensidad(g, d) / I0;
    if (F.FOCOS[f.tipo].extensa && f.palas) v *= palasExtensa(g, d);
    const k = 4 * (j * MAPA + i), c = Math.round(255 * Math.sqrt(Math.min(1, v))); // raíz: más resolución en las zonas bajas
    data[k] = data[k + 1] = data[k + 2] = c; data[k + 3] = 255;
  }
  const tex = new T.DataTexture(data, MAPA, MAPA); tex.colorSpace = T.NoColorSpace; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  return tex;
}
function palasExtensa(f, d) { // reutiliza la intensidad de un panel puntual equivalente solo para el corte de palas
  const pseudo = { ...f, tipo: 'fresnel', carro: 1 }; const pico = F.intensidad({ ...pseudo, palas: null }, d);
  return pico > 0 ? F.intensidad(pseudo, d) / pico : 0;
}

// ---------- una luminaria completa ----------
class Luminaria {
  constructor(escena, f) {
    this.escena = escena; this.id = f.id; this.raiz = new T.Group(); this.raiz.name = 'lum-' + f.id; escena.scene.add(this.raiz);
    this.luz = new T.SpotLight('#ffffff', 0, 0, rad(30), 0, 2);
    this.luz.castShadow = true; this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.bias = -0.0005; this.luz.shadow.camera.near = 0.2; this.luz.shadow.camera.far = 12;
    escena.scene.add(this.luz, this.luz.target); this.tipo = null; this.firma = '';
  }
  construir(tipo) {
    this.raiz.clear(); this.tipo = tipo;
    this.pie = pie(1); this.raiz.add(this.pie);
    this.yugo = horquilla(tipo); this.cuerpoG = new T.Group(); this.cuerpoG.add(cuerpo(tipo));
    if (F.FOCOS[tipo].palas) { this.palas = crearPalas(tipo); this.cuerpoG.add(this.palas.grupo) } else this.palas = null;
    this.giro = new T.Group(); this.giro.add(this.yugo, this.cuerpoG); this.raiz.add(this.giro);
    this.haz = new T.Mesh(new T.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), mats().haz); this.haz.visible = false; this.raiz.add(this.haz);
  }
  actualizar(f, vistaHaces) {
    if (this.tipo !== f.tipo) this.construir(f.tipo);
    const on = f.encendida !== false && (f.nivel ?? 100) > 0, cat = F.FOCOS[f.tipo];
    const [x, y, z] = f.pos, a = F.vec.norm(F.vec.sub(f.apunta, f.pos));
    // pie hasta la horquilla
    this.pie.position.set(x, 0, z); this.pie.scale.set(1, Math.max(0.3, y - 0.2), 1);
    this.giro.position.set(x, y, z); this.giro.rotation.set(0, Math.atan2(a[0], a[2]), 0);
    this.cuerpoG.rotation.set(-Math.asin(Math.max(-1, Math.min(1, a[1]))), 0, 0);
    if (this.palas) orientarPalas(this.palas, f.palas);
    // luz
    const p = F.perfil(f), angulo = p.lambertiana ? rad(85) : Math.min(rad(85), rad(Math.max(6, p.fieldDeg * 0.85)));
    const firma = JSON.stringify([f.tipo, f.carro, f.lampara, f.enfoque, f.palas, f.cuchillas, f.modificador?.tipo]);
    if (firma !== this.firma) { this.luz.map?.dispose(); this.luz.map = mapaPerfil(f, angulo); this.firma = firma }
    this.luz.angle = angulo; this.luz.penumbra = 0;
    this.luz.position.set(x, y, z); this.luz.target.position.set(...f.apunta); this.luz.target.updateMatrixWorld();
    this.luz.intensity = on ? F.intensidadPico(f) : 0;
    this.luz.color.set(f.color || '#ffffff');
    // sombra más blanda cuanto mayor es la fuente vista desde el sujeto
    const tam = F.tamanoAparente(f, F.SUJETO.centro);
    this.luz.shadow.radius = Math.min(24, 1 + tam * 0.9); this.luz.shadow.blurSamples = 16;
    // cara emisora encendida
    this.raiz.traverse(o => { if (o.name === 'lente') { const e = on ? Math.min(1, 0.25 + (f.nivel ?? 100) / 100) : 0; o.material = o.material === mats().lente || o.material.userData.lente ? o.material : o.material; if (!o.material.userData.propio) { o.material = o.material.clone(); o.material.userData.propio = true } o.material.emissive.set(on ? '#fff3df' : '#000000'); o.material.emissiveIntensity = e * 1500 } });
    // cono del haz (opcional)
    const d = F.vec.len(F.vec.sub(f.apunta, f.pos)), ang = p.lambertiana ? 60 : p.beamDeg / 2;
    this.haz.visible = !!vistaHaces && on; this.haz.position.set(x, y, z); this.haz.lookAt(...f.apunta);
    this.haz.scale.set(Math.tan(rad(ang)) * d, Math.tan(rad(ang)) * d, d);
  }
  quitar() { this.escena.scene.remove(this.raiz, this.luz, this.luz.target); this.luz.map?.dispose(); this.luz.dispose() }
}

// ---------- visor ----------
export function crearPlato(host) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
  renderer.toneMapping = T.NeutralToneMapping; host.appendChild(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color('#101214');
  const camera = new T.PerspectiveCamera(40, 1, 0.05, 60);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI / 2 - 0.02; controls.minDistance = 0.4; controls.maxDistance = 12;
  scene.add(fondoContinuo()); const suj = sujeto(); scene.add(suj.grupo);
  const ambiente = new T.AmbientLight('#ffffff', 0); scene.add(ambiente);
  // Luz de trabajo: solo en la vista del plató, para ver el equipo. No cuenta en el fotómetro ni en la vista de cámara.
  const trabajo = new T.HemisphereLight('#d8dde3', '#2a2b2d', 0); scene.add(trabajo);
  const v = { renderer, scene, camera, controls, luminarias: new Map(), vista: 'plato', haces: false, necesita: true, diafragma: 4, ev: 0, ambienteLx: 0 };
  const vistas = {
    plato: { pos: [3.4, 2.6, 4.2], tgt: [0, 1.2, -0.2], fov: 40 },
    camara: { pos: [0, 1.5, 3.0], tgt: [0, 1.47, 0], fov: 16 },
    rostro: { pos: [0, 1.5, 3.0], tgt: [0, 1.48, 0], fov: 6.5 }
  };
  v.ponerVista = (nombre) => {
    const w = vistas[nombre]; if (!w) return; v.vista = nombre;
    camera.fov = w.fov; camera.position.set(...w.pos); controls.target.set(...w.tgt); camera.updateProjectionMatrix(); controls.update();
    controls.enabled = nombre === 'plato'; v.necesita = true;
  };
  v.ajustar = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); v.necesita = true };
  v.actualizar = (estado) => {
    const vivos = new Set();
    for (const f of estado.luminarias) { let L = v.luminarias.get(f.id); if (!L) { L = new Luminaria(v, f); v.luminarias.set(f.id, L) } L.actualizar(f, v.haces && v.vista === 'plato'); vivos.add(f.id) }
    for (const [id, L] of v.luminarias) if (!vivos.has(id)) { L.quitar(); v.luminarias.delete(id) }
    v.ambienteLx = estado.ambiente || 0; ambiente.intensity = v.ambienteLx;
    v.necesita = true;
  };
  v.render = () => {
    const enCamara = v.vista !== 'plato';
    renderer.toneMappingExposure = exposicionRender(v.diafragma) * 2 ** v.ev;
    // la luz de trabajo equivale a unos lux pequeños respecto a la escena, para ver el equipo en la vista orbital
    trabajo.intensity = enCamara ? 0 : luxCorrecto(v.diafragma) * 0.08;
    renderer.render(scene, camera); v.necesita = false;
  };
  let raf = 0; const bucle = () => { raf = requestAnimationFrame(bucle); if (controls.enabled && controls.update()) v.necesita = true; if (v.necesita) v.render() };
  controls.addEventListener('change', () => { v.necesita = true });
  const ro = new ResizeObserver(() => v.ajustar()); ro.observe(host);
  v.arrancar = () => { v.ajustar(); v.ponerVista(v.vista); if (!raf) bucle() };
  v.parar = () => { cancelAnimationFrame(raf); raf = 0 };
  v.desmontar = () => {
    v.parar(); ro.disconnect(); controls.dispose();
    for (const L of v.luminarias.values()) L.quitar();
    scene.traverse(o => { o.geometry?.dispose?.(); if (o.material && !Object.values(M).includes(o.material)) o.material.dispose?.() });
    renderer.dispose(); renderer.domElement.remove();
  };
  return v;
}
