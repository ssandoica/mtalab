# Ojo · maqueta anatómica v1 (GPT)

Base: física de Claude 1dd8e8b. No cambia fisica.js ni la navegación de alumnos.

## Revisar
Servir el repositorio por HTTP y abrir `ud1-1/ojo/maqueta/index.html`.
Es una maqueta independiente, no la pestaña definitiva. No subir a main ni beta antes de revisión conjunta.

- Vista externa, corte longitudinal, despiece (separación graduable).
- Selección por lista y raycast, aislamiento, extracción mediante botón o arrastre sobre el eje óptico, recolocación y volver a montar.
- Pupila y fóvea son regiones vinculadas al iris y retina; no piezas sólidas extraíbles. El negro de la pupila en el ojo completo es una representación visual, no una superficie óptica.
- Corte y recorrido de rayos real del modelo de Claude (modo paraxial), pupila y acomodación variable. No se simula el recorrido cuando las piezas se separan. Los rayos terminan en la retina.
- Texturas y vasos procedimentales propios; no imágenes externas. Geometría ilustrativa del modelo, no reconstrucción clínica.
- La vista visual todavía no incorpora percepción fotópica/escotópica, adaptación ni microscopía de retina.

## API visual
```js
import { crearVistaAnatomia } from './vista-anatomia.js';
const vista = crearVistaAnatomia(host, {
  onSeleccion(id) {},
  onExtraer(id, mm) {} // controla el desplazamiento adicional absoluto en mm
});
vista.actualizar({
  vista: 'completo', // completo | corte | despiece
  despiece: .75, // 0..1
  seleccion: null, // id de piezas()
  aislada: false,
  extraidas: {}, // mapa id -> desplazamiento Z en mm
  herramienta: 'orbitar', // orbitar | extraer
  A: 0,
  diametroPupila: 4, // mm
  distancia: Infinity, // mm
  rayos: false
});
vista.ajustarVista();
vista.redimensionar();
vista.desmontar();
```
`actualizar` mezcla estado superficialmente; extraidas se reemplaza como mapa completo. La vista no muta el controlador. Mantiene la cámara durante la acomodación y el cambio de pupila; se reencuadra al alternar vista, aislamiento o separación. Una pieza retirada es una demostración anatómica, no un ojo funcionando. Para rayos, usar corte y montaje completo.

`geometria.js` contiene mallas independientes, tapas de sección, tubos fusionados, vasos y desplazamientos. Coordenadas de física en mm, Z óptico; solo el grupo raíz gira para presentar el eje óptico horizontal en pantalla. `materiales.js` texturas propias y materiales físicos. La interfaz final puede reutilizar la vista sin el HTML de maqueta.

## Validación
- fisica.test.mjs: 2642.
- geometria.test.mjs: 2296 (mallas, cortes, desplazamiento, fibras, vasos).
- node --check de JS.
- Pendiente: Chromium 1440×900 y 390×844, WebGL, transparencias, encuadre, interacción y rendimiento. No se ha podido ejecutar Chromium en el entorno de GPT.

## Siguiente
Tras aceptar la apariencia: controlador de laboratorio (API y eventos), pupila dinámica (luminancia y tiempos de los apuntes), acomodación, retina microscópica y escena de visión variable, retos experimentales sin fórmulas. No introducir coroides, defectos ni imagen invertida como contenido evaluable sin confirmación de Sergio.

## Revisión v2 (tras Chromium de Claude en b471276)
- Corte: vítreo sin tapa y superficie casi transparente; cristalino con sección ámbar y borde. Fibras: únicamente las seis próximas al plano central (144 en el modelo completo), más finas.
- Cristalino: transmisión 0,94 y reflejos de un entorno de estudio procedural, tono ámbar leve. Córnea exterior conserva el material original. Vítreo sin transmisión.
- Desenfoque: `focoVisual(d,A,Ø)` deriva de `zImagen` y `desenfoque`; punto de foco, prolongación discontinua detrás de la retina y marca del diámetro de la mancha ×6 claramente rotulada. Los rayos reales siguen acabando en la retina. La marca no altera los cálculos.
- Despiece diagonal en aspectos estrechos; se gira todo el grupo, sin cambiar las posiciones ópticas.
- Rendering bajo demanda. Sin bucle en reposo; invalida cámara, estado y redimensionado. DPR ≤1,5, resolución de transmisión 0,5. Geometría dinámica de 88 segmentos radiales; cuando solo cambia el diámetro de pupila se reconstruyen iris y pupila.
- Instrumentación de maqueta: `window.__ojoMaqueta.getState()`, `getScreenPositions()` (centros en coordenadas clientX/clientY) y `getRenderCount()` para probar arrastre, tacto y reposo. También disponibles los dos últimos métodos en la API de la vista.
- Pruebas actualizadas: física 2642; visual/geometría 2577. Materiales y textura de reflejos instanciados en Node con canvas. Pendiente comprobar la apariencia y el rendimiento WebGL real en Chromium, especialmente el cristalino y el encuadre móvil.
- La posición del foco se clasifica por su distancia axial a la retina (±0,05 mm), independientemente de la pupila. La pupila modifica el diámetro de la mancha, no el punto focal.

## Revisión v3
- Incorporada la corrección de Claude c4e3615: retina hasta 123° (junto al ciliar) y contrato actualizado. No se altera el trazado óptico.
- Cristalino en sección: tapa y contorno en una única pieza continua, sin el segmento artificial que cerraba cada semiperfil sobre el eje.
- Tests: física 2642; visual/geometría 2527 (una tapa en vez de dos por cristalino, y comprobaciones nuevas del contorno sin costura). Pendiente comprobación visual en Chromium tras eliminar la costura.
