// Personas para el plató: catálogo, posturas (de pie / sentado), sillas y disposiciones de grupo.
// Modelos: Microsoft Rocketbox (MIT), convertidos a GLB con esqueleto. Ver modelos/CREDITOS.md.
// Este módulo no toca la física ni la interfaz: crea objetos three.js y da el punto de medida de cada cara.
import * as T from '../comun3d/vendor/three-mtalab.js';

const BASE = new URL('./modelos/personas/', import.meta.url).href;
const rad = d => d * Math.PI / 180;

export const PERSONAS = {
  Business_Female_02: { nombre: 'Mujer con chaqueta granate' },
  Business_Male_02: { nombre: 'Hombre con traje azul marino' },
  Business_Female_01: { nombre: 'Mujer con traje negro' },
  Male_Adult_12: { nombre: 'Hombre con cazadora vaquera' },
  Female_Adult_01: { nombre: 'Mujer con camisa rosa' },
};

// Solo dos situaciones (decisión de Sergio): una entrevista y un grupo posando para una foto.
// El grupo reutiliza a las dos personas de la entrevista para cargar menos archivos.
// Posiciones en metros respecto al centro del sujeto; giro en grados alrededor del eje vertical
// (0 = mirando a cámara, positivo = girado hacia +x).
export const DISPOSICIONES = {
  entrevista: { nombre: 'Entrevista (dos personas frente a frente)', atrezo: [{ tipo: 'mesa', x: 0, z: 0 }], miembros: [
    { persona: 'Business_Female_02', x: -0.78, z: 0, giro: 70, postura: 'sentado' },
    { persona: 'Business_Male_02', x: 0.78, z: 0, giro: -70, postura: 'sentado' }] },
  grupo: { nombre: 'Grupo posando para una foto', miembros: [
    { persona: 'Male_Adult_12', x: -0.9, z: -0.05, giro: 10, postura: 'pie' },
    { persona: 'Business_Female_01', x: -0.45, z: 0.12, giro: 5, postura: 'pie' },
    { persona: 'Business_Male_02', x: 0, z: -0.12, giro: 0, postura: 'pie' },
    { persona: 'Female_Adult_01', x: 0.45, z: 0.12, giro: -5, postura: 'pie' },
    { persona: 'Business_Female_02', x: 0.9, z: -0.05, giro: -10, postura: 'pie' }] },
};

// ---------- posturas ----------
// Ángulos sobre la pose en T del archivo (esqueleto Biped «Bip01»). Comprobados de frente y de perfil.
function girar(obj, hueso, eje, grados) { const b = obj.getObjectByName(hueso); if (b) b.rotateOnAxis(new T.Vector3(...eje), rad(grados)) }
export function posar(obj, postura) {
  const ini = obj.userData.poseInicial;
  if (ini) for (const [b, q] of ini) b.quaternion.copy(q);
  else { obj.userData.poseInicial = new Map(); obj.traverse(c => { if (c.isBone) obj.userData.poseInicial.set(c, c.quaternion.clone()) }) }
  const sentado = postura === 'sentado';
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    // Clavícula algo bajada: sin ella el brazo se mete en el torso al bajarlo desde la pose en T.
    girar(obj, `Bip01_${s}_Clavicle`, [0, 0, 1], sentado ? -12 : -10);
    if (sentado) { // manos apoyadas en los muslos
      girar(obj, `Bip01_${s}_UpperArm`, [0, 1, 0], 66 * k); girar(obj, `Bip01_${s}_UpperArm`, [0, 0, 1], -24); girar(obj, `Bip01_${s}_UpperArm`, [1, 0, 0], -55 * k);
      girar(obj, `Bip01_${s}_Forearm`, [0, 0, 1], -28); girar(obj, `Bip01_${s}_Forearm`, [1, 0, 0], 45 * k);
      girar(obj, `Bip01_${s}_Thigh`, [0, 0, 1], 88); girar(obj, `Bip01_${s}_Thigh`, [0, 1, 0], -6 * k); girar(obj, `Bip01_${s}_Calf`, [0, 0, 1], -86);
    } else { // brazos caídos a los lados con algo de aire bajo la axila, palmas hacia los muslos
      girar(obj, `Bip01_${s}_UpperArm`, [0, 1, 0], 54 * k); girar(obj, `Bip01_${s}_UpperArm`, [0, 0, 1], -6); girar(obj, `Bip01_${s}_UpperArm`, [1, 0, 0], -60 * k);
      girar(obj, `Bip01_${s}_Forearm`, [0, 0, 1], -12); girar(obj, `Bip01_${s}_Forearm`, [1, 0, 0], 50 * k); girar(obj, `Bip01_${s}_Thigh`, [0, 1, 0], -2 * k);
    }
  }
  obj.userData.postura = sentado ? 'sentado' : 'pie';
  obj.updateMatrixWorld(true);
}

// ---------- silla ----------
const MAT = {};
function mat(k) {
  return MAT[k] ??= k === 'madera' ? new T.MeshStandardMaterial({ color: '#6b4a32', roughness: 0.6 })
    : k === 'tela' ? new T.MeshStandardMaterial({ color: '#2d3036', roughness: 0.95 })
    : new T.MeshStandardMaterial({ color: '#1c1d20', roughness: 0.4, metalness: 0.6 });
}
export function silla(altoAsiento = 0.46) {
  const g = new T.Group(); g.name = 'silla';
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, mat(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o };
  add(new T.BoxGeometry(0.46, 0.05, 0.44), 'tela', 0, altoAsiento - 0.025, 0);
  add(new T.BoxGeometry(0.46, 0.42, 0.04), 'tela', 0, altoAsiento + 0.24, -0.22).rotation.x = rad(-8);
  for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) add(new T.CylinderGeometry(0.014, 0.012, altoAsiento - 0.05, 10), 'metal', x, (altoAsiento - 0.05) / 2, z);
  return g;
}

// ---------- mesa de pie central (entrevista) ----------
export function mesa(alto = 0.74, radio = 0.32) {
  const g = new T.Group(); g.name = 'mesa';
  const add = (geo, m, y) => { const o = new T.Mesh(geo, mat(m)); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o };
  add(new T.CylinderGeometry(radio, radio, 0.03, 40), 'madera', alto - 0.015);
  add(new T.CylinderGeometry(0.03, 0.03, alto - 0.05, 16), 'metal', (alto - 0.05) / 2 + 0.02);
  add(new T.CylinderGeometry(0.22, 0.24, 0.02, 32), 'metal', 0.01);
  return g;
}

// ---------- carga ----------
// Se guarda el archivo y se interpreta cada vez: así cada persona tiene su propio esqueleto
// (clonar una malla con esqueleto sin SkeletonUtils la deja ligada al esqueleto del original).
const cache = new Map();
async function cargarArchivo(id) {
  if (!cache.has(id)) cache.set(id, fetch(BASE + id + '.glb').then(r => { if (!r.ok) throw new Error('No se pudo cargar ' + id); return r.arrayBuffer() }));
  const buf = await cache.get(id);
  return (await new T.GLTFLoader().parseAsync(buf.slice(0), BASE)).scene;
}

// Coloca a la persona: pies en el suelo, posición y giro; si está sentada, añade una silla a la altura de sus muslos.
function colocar(raiz, obj, m, desplazamiento) {
  posar(obj, m.postura);
  obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.updateMatrixWorld(true);
  const caja = new T.Box3().setFromObject(obj, true);
  obj.position.y = -caja.min.y;
  const cuerpo = new T.Group(); cuerpo.add(obj);
  if (m.postura === 'sentado') {
    obj.updateMatrixWorld(true);
    const muslo = obj.getObjectByName('Bip01_L_Thigh'), pm = new T.Vector3(); muslo.getWorldPosition(pm);
    const cad = obj.getObjectByName('Bip01_Pelvis'), pc = new T.Vector3(); cad.getWorldPosition(pc);
    const s = silla(Math.max(0.38, pm.y - 0.09)); s.position.z = pc.z - 0.05; cuerpo.add(s);
  }
  cuerpo.position.set(desplazamiento[0] + m.x, 0, desplazamiento[2] + m.z);
  cuerpo.rotation.y = rad(m.giro || 0);
  raiz.add(cuerpo);
  return cuerpo;
}

// Punto donde se pone el fotómetro: delante de la cara, mirando hacia donde mira la persona.
export function puntoCara(obj) {
  obj.updateMatrixWorld(true);
  const cabeza = obj.getObjectByName('Bip01_Head'), p = new T.Vector3(); cabeza.getWorldPosition(p);
  const q = new T.Quaternion(); obj.parent.getWorldQuaternion(q);
  const n = new T.Vector3(0, 0, 1).applyQuaternion(q).setY(0).normalize();
  const pos = p.clone().addScaledVector(n, 0.11).add(new T.Vector3(0, 0.03, 0));
  return { pos: pos.toArray(), normal: n.toArray() };
}

// Monta una disposición en `escena`. centro: [x, y, z] del sujeto (se usan x y z).
// opciones: { separacion: factor sobre las distancias entre personas (1 = la de la disposición),
//             giro: grados que gira todo el grupo alrededor del centro,
//             miembros: [{ persona, x, z, giro, postura }] para sustituir la lista por defecto }.
// Devuelve { raiz, miembros: [{ id, nombre, obj, datos, punto() }], ajustar(i, cambios), estado(), quitar() }.
export async function montarDisposicion(escena, nombre, centro = [0, 0, 0], opciones = {}) {
  const d = DISPOSICIONES[nombre]; if (!d && !opciones.miembros) throw new RangeError('Disposición desconocida: ' + nombre);
  const lista = (opciones.miembros || d.miembros).map(m => ({ postura: 'pie', giro: 0, x: 0, z: 0, ...m }));
  for (const m of lista) if (!PERSONAS[m.persona]) throw new RangeError('Persona desconocida: ' + m.persona);
  const raiz = new T.Group(); raiz.name = 'personas:' + nombre;
  for (const a of d?.atrezo || []) if (a.tipo === 'mesa') { const m = mesa(); m.position.set(a.x * (opciones.separacion ?? 1), 0, a.z); raiz.add(m) }
  raiz.position.set(centro[0], 0, centro[2]); raiz.rotation.y = rad(opciones.giro || 0);
  let sep = opciones.separacion ?? 1;
  const objs = await Promise.all(lista.map(m => cargarArchivo(m.persona)));
  const miembros = lista.map((m, i) => {
    const obj = objs[i];
    obj.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; c.frustumCulled = false } });
    const datos = { ...m }, cuerpo = colocar(raiz, obj, { ...datos, x: datos.x * sep, z: datos.z * sep }, [0, 0, 0]);
    return { id: m.persona + '-' + i, nombre: PERSONAS[m.persona].nombre, obj, datos, cuerpo, punto: () => puntoCara(obj) };
  });
  escena.add(raiz); raiz.updateMatrixWorld(true);
  const g = {
    raiz, miembros,
    // Cambia la posición (x, z en m respecto al centro), el giro (grados) o la postura de una persona.
    ajustar(i, cambios = {}) {
      const mi = miembros[i]; if (!mi) throw new RangeError('No hay persona ' + i);
      if ('postura' in cambios && !['pie', 'sentado'].includes(cambios.postura)) throw new RangeError('Postura: pie o sentado');
      Object.assign(mi.datos, cambios);
      raiz.remove(mi.cuerpo); mi.cuerpo.traverse(c => { if (c.isMesh && c.parent?.name === 'silla') c.geometry.dispose() });
      mi.cuerpo = colocar(raiz, mi.obj, { ...mi.datos, x: mi.datos.x * sep, z: mi.datos.z * sep }, [0, 0, 0]);
      raiz.updateMatrixWorld(true);
    },
    // Cambia la separación de todo el grupo (factor sobre las distancias de la disposición) sin recargar.
    separar(s) {
      sep = Math.max(0.5, Math.min(2.5, +s || 1));
      for (let i = 0; i < miembros.length; i++) g.ajustar(i, {});
    },
    estado: () => ({ nombre, separacion: sep, giro: opciones.giro || 0, miembros: miembros.map(m => ({ ...m.datos })) }),
    quitar() { escena.remove(raiz); raiz.traverse(c => { if (c.isMesh) { c.geometry.dispose(); for (const mt of [].concat(c.material)) { for (const k of ['map', 'normalMap']) mt[k]?.dispose(); if (!Object.values(MAT).includes(mt)) mt.dispose() } } }) },
  };
  return g;
}
