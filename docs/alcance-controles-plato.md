# Ampliación de alcance aprobada por Sergio · Plató MTA LAB
11/12/2026. Complementa el plan y la revisión GPT. Sergio aprueba todas las incorporaciones propuestas, salvo DMX, que queda fuera de esta versión.

## Interfaz
Un único plató ampliable, modo básico por defecto y ajustes desplegables según la luminaria/accesorio seleccionado. No confundir nivel básico del alumnado con limitar las herramientas disponibles. Mostrar solo controles compatibles; no añadir otro laboratorio para cada equipo. Identidad MTA LAB; escritorio y móvil.

## Controles aprobados
- Selección de Fresnel, PC, PAR, recorte, butanito y panel LED.
- Encendido independiente, regulación de intensidad (dimmer), distancia, altura, pan y tilt; carro spot/flood en focos compatibles, selección de lámpara en PAR.
- Palas independientes; cuchillas independientes del recorte, enfoque de su borde, iris y gobos (selección sencilla).
- Difusores (tipo, tamaño y distancia), snoot, rebotes blanco/plata/oro.
- Clave, relleno y contraluz independiente (tercera fuente opcional, apagada por defecto para no cambiar prácticas existentes); luz ambiente regulable.
- Temperatura de color de luminarias (comparación cálida/fría; etiquetar valores didácticos y limitar controles según tecnología); se vincula al 2.3.
- Exposición de cámara fija por defecto con ajuste manual; fotómetro incidente en lux y números f con ISO y tiempo de exposición fijos/indicados y calibración didáctica explícita.
- Vista orbital del plató y vista frontal de cámara con ampliación del rostro; visualización de haces opcional. Posibilidad de reproducir esquemas sencillos a partir de referencias.

## Implementación y validación
Claude: integrar los controles del plató en su motor/UI, actualizar docs/api-plato.md antes de usar nuevos campos en retos; mantener compatibles los ids clave/relleno y contratos previos. GPT: página, relaciones, test, retos, integración y revisión. Si se incorporan iris/gobos o temperatura de color, representar su efecto real en la simulación con las simplificaciones documentadas. El iris y los gobos no concentran el flujo bloqueado. La temperatura de color no debe confundirse con intensidad ni simular prestaciones cromáticas no modeladas. Mantener coherencia entre fotómetro, perfil y render. Validación incremental, sin bloquear la entrega básica por detalles accesorios; completar las incorporaciones aprobadas antes de dar por cerrado el alcance.

No ampliar automáticamente el temario evaluable del 2.2: mantener los ejercicios originales, generador y retos de relaciones con objetivos de pasos enteros; los controles vinculados al 2.3/2.5 son de exploración, no exigencia de examen en el 2.2. DMX, direccionamiento y consola quedan para otro momento.

No autoriza publicación en main. Sigue pendiente la sincronización de ramas y el icono. Este documento registra requisitos; no acredita implementación ni pruebas.
