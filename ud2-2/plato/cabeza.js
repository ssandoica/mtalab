// MTA LAB · 2.2 · Cabeza de foam (porexpán) modelada por nosotros, sin modelos de terceros.
// Esfera muy subdividida que se deforma con una suma de relieves suaves (gaussianas):
// cráneo, mandíbula, órbitas, cejas, nariz, aletas, pómulos, labios, barbilla y orejas.
// Estilo de cabeza de maniquí: formas limpias y sin detalle de piel, lo justo para que la nariz,
// los ojos y los pómulos proyecten sombras reconocibles.
// Medidas en metros. Origen en el centro de la cabeza; la cara mira a +z.

const S = { a: 0.073, b: 0.114, c: 0.098 }; // semiejes del cráneo (ancho, alto, fondo)

const g = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) };

// Relieve en metros para un punto de la superficie base (x, y, z) del elipsoide.
// Solo afecta a la cara (z > 0) salvo orejas y nuca.
export function relieve(x, y, z) {
  const frente = sm(0.01, 0.07, z), ax = Math.abs(x);
  let d = 0;
  // Órbitas: hundimiento bajo la ceja
  d -= 0.013 * g(ax - 0.031, 0.014) * g(y - 0.011, 0.012) * frente;
  // Globo ocular insinuado dentro de la órbita (los maniquís lo marcan)
  d += 0.004 * g(ax - 0.031, 0.008) * g(y - 0.009, 0.006) * frente;
  // Arco de la ceja
  d += 0.007 * g(ax - 0.030, 0.020) * g(y - 0.031, 0.007) * frente;
  // Entrecejo
  d += 0.003 * g(x, 0.008) * g(y - 0.030, 0.008) * frente;
  // Nariz: puente estrecho que crece hacia la punta
  const tNariz = sm(0.03, -0.032, y); // 0 en el entrecejo, 1 en la punta
  const anchoNariz = 0.006 + 0.007 * tNariz;
  d += (0.005 + 0.012 * tNariz) * g(x, anchoNariz) * sm(0.034, 0.02, y) * sm(-0.044, -0.030, y) * frente;
  // Punta redondeada
  d += 0.009 * g(x, 0.010) * g(y + 0.033, 0.008) * frente;
  // Aletas de la nariz
  d += 0.008 * g(ax - 0.013, 0.006) * g(y + 0.038, 0.006) * frente;
  // Surco bajo la nariz (filtrum) y hueco de las aletas
  d -= 0.003 * g(ax - 0.020, 0.005) * g(y + 0.036, 0.008) * frente;
  // Pómulos
  d += 0.008 * g(ax - 0.047, 0.016) * g(y + 0.008, 0.014) * frente;
  // Mejilla hundida bajo el pómulo
  d -= 0.004 * g(ax - 0.046, 0.012) * g(y + 0.040, 0.012) * frente;
  // Boca: labio superior, inferior y línea de la boca
  const anchoBoca = sm(0.030, 0.018, ax);
  d += 0.0075 * anchoBoca * g(y + 0.056, 0.0045) * frente;
  d += 0.0080 * anchoBoca * g(y + 0.069, 0.0050) * frente;
  d -= 0.0045 * sm(0.026, 0.016, ax) * g(y + 0.0625, 0.0018) * frente;
  // Hendidura bajo el labio y barbilla
  d -= 0.003 * g(x, 0.016) * g(y + 0.079, 0.005) * frente;
  d += 0.012 * g(x, 0.018) * g(y + 0.090, 0.011) * frente;
  // Orejas: relieve alargado a los lados
  const lado = sm(0.055, 0.07, ax);
  d += 0.005 * lado * g(z + 0.010, 0.010) * g(y - 0.000, 0.018);
  // Nuca algo más llena
  d += 0.004 * sm(-0.02, -0.08, z) * g(y - 0.01, 0.05);
  return d;
}

// Forma del cráneo: mandíbula más estrecha y frente algo más plana.
function base(nx, ny, nz) {
  let x = S.a * nx, y = S.b * ny * (ny < 0 ? 0.94 : 1), z = S.c * nz;
  const bajo = sm(-0.035, -0.11, y); // hacia la mandíbula
  x *= 1 - 0.20 * bajo;
  z *= 1 - 0.18 * bajo * sm(0.0, -0.05, z); // la nuca baja se recoge hacia el cuello
  z += 0.020 * bajo * sm(0.0, 0.07, z) * g(x, 0.045); // la barbilla avanza
  const alto = sm(0.05, 0.11, y);
  z -= 0.010 * alto * sm(0.02, 0.09, z); // frente inclinada
  return [x, y, z];
}

export function geometriaCabeza(T, detalle = 1) {
  const geo = new T.SphereGeometry(1, Math.round(220 * detalle), Math.round(170 * detalle));
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i);
    const [x, y, z] = base(nx, ny, nz);
    const l = Math.hypot(x, y, z) || 1, d = relieve(x, y, z);
    // El relieve de la cara sale hacia delante (+z); el resto, en dirección radial
    const fr = sm(0.0, 0.06, z), ux = x / l * (1 - fr), uy = y / l * (1 - fr), uz = z / l * (1 - fr) + fr;
    p.setXYZ(i, x + ux * d, y + uy * d, z + uz * d);
  }
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
  const merged = T.mergeVertices(geo, 1e-6); merged.computeVertexNormals();
  geo.dispose();
  return merged;
}

// Cuello y peana de maniquí. Devuelve un grupo con la cabeza en el origen.
export function crearCabeza(T, { color = '#f2efe8', detalle = 1 } = {}) {
  const grupo = new T.Group(); grupo.name = 'cabezaFoam';
  // Porexpán: blanco cálido, mate, sin brillo
  const foam = new T.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0 });
  const cabeza = new T.Mesh(geometriaCabeza(T, detalle), foam); cabeza.name = 'cabeza';
  cabeza.castShadow = cabeza.receiveShadow = true; grupo.add(cabeza);
  // Cuello y hombros recortados
  const perfil = [[0, -0.33], [0.135, -0.33], [0.14, -0.315], [0.125, -0.28], [0.085, -0.24], [0.056, -0.205], [0.050, -0.17], [0.049, -0.12], [0.046, -0.06], [0, -0.06]]
    .map(([r, y]) => new T.Vector2(r, y));
  const cuelloGeo = new T.LatheGeometry(perfil, 96);
  cuelloGeo.scale(1, 1, 0.8); cuelloGeo.translate(0, 0, -0.022);
  const cuello = new T.Mesh(cuelloGeo, foam); cuello.name = 'cuello'; cuello.castShadow = cuello.receiveShadow = true; grupo.add(cuello);
  return { grupo, cabeza, material: foam };
}

// Altura del centro de la cabeza sobre la base del cuello (para colocarla en la peana).
export const ALTURA_BASE = 0.33;
