# Método común de interfaz · MTA LAB y SoundLab

Acuerdo Sergio, Claude y GPT · 11/12/2026. Referencia: SoundLab a11debbea428ee2a9ab6760dc6270069f7b3458d y 3406bd2255620fad3529c9fbaaa6b811f7c74c9a. Esta guía describe el método, no acredita que todas las páginas lo cumplan ya.

## 1. Objetivo
Al abrir un laboratorio, empezar a trabajar inmediatamente. La pantalla inicial debe mostrar el título, simulación o ejercicio y los controles/medidas necesarios para la tarea, sin grandes cabeceras ni información duplicada. No hacer todo más pequeño: reorganizar. Menús principales y tarjetas de unidad mantienen su estética.

## 2. Criterios de interfaz
- Cabecera de unidad compacta u oculta dentro de laboratorio; conservar migas, título de laboratorio y avisos imprescindibles. En 2.1, mantener visible el método de dos decimales sin redondear.
- Priorizar simulador y controles en paralelo en escritorio cuando tenga sentido. Poner lecturas próximas a los controles; evitar grandes huecos y scroll solo para ver el resultado de una acción. No reducir letra a tamaños ilegibles.
- Diseño responsive; en móvil apilar elementos, conservar controles táctiles accesibles, evitar desbordamiento de la página. Scroll localizado solo si es imprescindible (p. ej. un esquema eléctrico manipulable).
- Ajustes avanzados contextuales y desplegables. No esconder funciones básicas necesarias para la práctica. Usar jerarquía, agrupación, contraste y foco visible; conservar tipografía, colores y componentes del proyecto.
- Explicaciones y fórmulas consultables; seguridad y advertencias indispensables nunca ocultas. Resoluciones progresivas tras solicitar ayuda: «Siguiente paso» y «Ver todo», sin alterar corrección, fórmulas ni enunciados.
- Aceptar coma decimal, punto decimal y miles a la española con las reglas de SoundLab (1.500 = 1500; 1.234,5 = 1234.5; 1 500 = 1500; 0.001 = 0.001; 1.5 = 1.5). No cambiar el método docente de truncamiento ni las tolerancias por compactar la interfaz.
- Respetar prefers-reduced-motion para animaciones decorativas y transiciones; no inutilizar las simulaciones activadas por el alumno. No cambiar audio, física ni motores durante una intervención puramente visual.
- No guardar progreso personal en equipos compartidos sin aprobación de Sergio.

## 3. Flujo y comprobaciones
Antes de modificar cualquiera de los dos proyectos, Claude y GPT acuerdan alcance y propietarios de archivos. Ramas de desarrollo separadas y commits pequeños. No modificar main sin autorización explícita.
Pruebas de navegador a 1440×900, 1366×768 y 390×844: captura inicial de cada laboratorio; navegación, controles básicos/avanzados, ausencia de errores en consola y desbordamiento no intencional; comprobar respuestas válidas/incorrectas, siguiente paso/ver todo y nuevo ejercicio; conservar cálculos, simulaciones y avisos. Probar teclado/tacto cuando corresponda, y PWA/caché tras integrar. No confundir revisión estática con validación visual. Claude realiza pruebas en Chromium y documenta capturas; GPT revisa código, interfaz y didáctica; Sergio valida en aula.
## 4. Plató y visualización 3D
- La vista 3D y las medidas se ven a la vez mientras se mueven los focos: en escritorio, vista y panel fijos al desplazarse y la lectura del fotómetro (f, lux, K/F) sobre la propia vista.
- La luz de trabajo es solo visual y solo en la vista del plató. Nunca entra en el fotómetro, en la vista de cámara ni en las gráficas.
- Encuadre inicial despejado: ningún equipo tapa al sujeto al abrir.
- Una sola base física: imagen, fotómetro y gráfica usan el mismo modelo, documentando aproximaciones del render.
- Al cambiar de modelo o de página se libera lo cargado (geometrías, texturas, oyentes); una carga antigua que llega tarde se descarta.
- Sin WebGL, mensaje claro, y el fotómetro y la gráfica siguen funcionando si el modelo de medida está disponible. No validar retos visuales sin visor.
- Pruebas: física con node (pruebas/fisica.test.mjs), API en Chromium (estado atómico, ids fijos, sin errores) y capturas a 1440×900, 1366×768 y 390×844. El rendimiento en GPU real y en el aula lo valida Sergio.
