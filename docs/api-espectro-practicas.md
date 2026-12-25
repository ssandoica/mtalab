# Espectro 1.1 · integración de GPT, contrato propuesto
La rama de GPT contiene únicamente navegación, retos, ejercicios y pruebas. No sustituye el banco 3D de Claude.
Los ejercicios se generan a partir de las distribuciones del modelo del banco: no hay datos espectrales duplicados ni preguntas de memorización.
## Contrato de montaje
`ud1-1/espectro/lab.js`: `montar(host)` → controlador con `listo(): Promise`, `desmontar()`, `getState()`, `setState(cambios)`, `on('change',fn)`, `off('change',fn)`, opcional `configurar({bloquear:[]})`.
El estado usa los nombres de la maqueta v3.1:
- pestana: continuo | emision | absorcion | fuentes
- gasEm: hidrogeno | sodio | mercurio; gasAbs: hidrogeno | sodio
- energia: 0…1; fuente / fuenteB ('' significa ninguna; ids de FUENTES)
- comparar, realce, fraun, pausa: booleanos; velocidad: número
`setState` mezcla cambios, los refleja en la UI; emite `change` con `origen:'api'`. En acciones reales de usuario, emite `{origen:'usuario',estado}` (o el estado puede leerse mediante getState). No emitir por cada frame. La práctica comprueba que el alumno haya modificado un control relevante antes de permitir completar un reto.
`ud1-1/espectro/fisica.js`: exporta GASES, FUENTES, experimento(exp,gas), con la misma firma que maqueta/datos.js (funciones de distribución en nm). GASES: nombre, lineas; FUENTES: nombre, f. El comparador de ejercicios usa esos datos normalizados a su máximo, no conteos absolutos.
CSS esperado: `ud1-1/espectro/espectro.css`.
## Pruebas
`node ud1-1/espectro/pruebas/practicas.test.mjs`: seis retos no resueltos de partida, buenas/malas respuestas, acciones requeridas y 400 ejercicios generados. Ejecutar contra fisica.js definitivo al integrar. 
La página `ud1-1/index.html#espectro` queda pendiente del laboratorio definitivo; no publicar esta rama por separado.
