# Ojo humano · revisión de las experiencias (GPT)

Base: `7066fae` (PR #35 de Claude, sobre anatomía aprobada `d9c3f1a`). Rama propia; no cambiar `beta` ni `main`. La maqueta de anatomía mantiene su ruta original. Para revisar, servir el repositorio por HTTP y abrir `ud1-1/ojo/experiencias/index.html`.

## Experiencias

- Anatomía: misma vista 3D, con selección desde la lista o el modelo, aislamiento, extracción con botón/arrastre, despiece y recolocación. Ningún cambio en perfiles, materiales, geometría anatómica ni física.
- Acomodación: distancias del contrato, control manual y automático, ajuste de enfoque, corte con rayos, clasificación de foco derivada del controlador y un encuadre del mecanismo ciliar (ciliar, fibras, cristalino). La vista sigue usando el trazado de Claude para dibujar.
- Pupila: cinco escenas luminosas y control continuo; animación de `tick(dt)` en el mismo ojo; entrada relativa por la abertura sin cifras (escala de visibilidad cualitativa de `fisica.pupila.luzRelativa`, a igual luz incidente). Control manual opcional y comparación de la mancha de desenfoque en corte. Se respetan los bloqueos del reto.
- Retina: corte del ojo con marca de zona, ampliación de la superficie aislada y mosaico 3D con formas diferenciadas de conos y bastones. La marca recorre un meridiano temporal sobre la esfera (papila nasal fuera del recorrido). Composición de 168 células basada en `fisica.retina.mosaico`, estable para cada mezcla; colores identificativos, no observación clínica. Escena fotográfica común con filtros cualitativos de saturación, agudeza y adaptación (no imagen retiniana ni simulación fotométrica). La foto es el recurso ya acreditado `objetos_0.jpg` (Thskyt, CC BY 3.0); se añade crédito visible. Se mantiene la escala acelerada del contrato (×60), con pausa y reinicio.
- Práctica guiada: los seis retos de `retos.js`, con seguimiento, bloqueo, opciones de respuesta, comprobación y posibilidad de reiniciar o salir. No se toca el evaluador. Las respuestas orientativas aparecen solo tras pulsar Comprobar.
- `experiencias.js` expone `montar(host)` y `desmontar()`; no se ha conectado al índice de alumnos todavía. Instrumentación de revisión: `window.__ojoLab.getState()`, `getFisica()`, `getRenderCount()`.

## Pendientes de validar

- 1254 comprobaciones nuevas (`node ud1-1/ojo/pruebas/experiencias.test.mjs`): reparto exacto del mosaico discreto, estabilidad, cinco niveles de luz, distancias, flujos de inicio/interacción de los seis retos y rechazos de respuestas incorrectas. Las anteriores: 411 laboratorio, 2641 física, 2527 geometría. JS pasa `node --check`.
- No se ha ejecutado Chromium local: el lanzador existe, pero falta `/usr/lib/chromium/chromium`. Falta revisión WebGL e interacción de DOM en escritorio y móvil (390 px), aspecto del mosaico, encuadre, fluidez real, contraste y navegación por teclado. No fusionar hasta comprobar.
- Imagen invertida, analogía de la cámara y coroides permanecen fuera de la interfaz. Sin cambios en los archivos de Claude.
