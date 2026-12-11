# MTA LAB · reglas de desarrollo compartidas

Autor: Sergio Bernardos Sandoica · IES Puerta Bonita · Medios Técnicos Audiovisuales y Escénicos (MTAE).
Trabajan en este repositorio ChatGPT y Claude. Este archivo vale para los dos.

## Flujo de trabajo
- `main` es la versión oficial. No se publica nada en `main` sin que Sergio lo autorice expresamente.
- `beta` es la versión integrada de pruebas. Cada tarea sale de `beta` en una rama propia (`desarrollo-claude-…`, `desarrollo-chatgpt-…`) y vuelve por pull request a `beta`.
- Antes de editar, mira las ramas abiertas y `docs/` para no tocar a la vez los mismos archivos.
- En cada PR: qué cambia, qué se ha probado, qué no y qué limitaciones quedan. No se dice que algo está probado si no lo está.
- No reescribir páginas enteras. Se conservan rutas, navegación por hash y todo lo que ya funciona.

## Contenido
- Solo apartados que Sergio ha impartido o autoriza. No inventar programación ni adelantar unidades.
- Publicado: 2.1 Electricidad aplicada y 2.2 Control de la iluminación (plató 3D, relaciones y test; plan en `docs/plan-plato-2.2.md`).
- Los datos técnicos que no salgan de los apuntes de Sergio se verifican con una fuente o con un cálculo. Si no, se marcan como no confirmados.

## Estructura (la de SoundLab)
- Se sigue la estructura de SoundLab, que funciona bien. No se inventan otras.
- Una página por unidad. Los laboratorios grandes van en su carpeta con módulos ES (`fisica.js` sin DOM y con pruebas, `lab.js` con `export montar(host)`, `ejercicios.js`, `ejercicios-ui.js`, `practicas.js`, CSS propio) y la página los carga con `import()` al abrir su hash. Modelo: `electroacustica/ud2/` de SoundLab.
- 3D: `comun3d/kit3d.js` y three.js vendorizado con su licencia, como en SoundLab.
- Resoluciones paso a paso con `comun/pasos.js`, como en SoundLab.
- Mismos componentes de interfaz: `labhead` con kicker «PARTE 0X», niveles, práctica guiada, botones «Comprobar» / «Ver cómo se resuelve» / «Borrar».

## Laboratorios
- Cada laboratorio: explicación breve, simulación, práctica guiada y ejercicios autocorregibles con «¿Cómo se resuelve?» paso a paso (fórmula, sustitución con unidades y resultado).
- Sin pistas si el alumno no las pide.
- Simuladores propios. Se pueden tomar ideas de PhET u otros, pero no se incrustan ni se copia su aspecto.
- Rigor: unidades explícitas, hipótesis del modelo en un `<details class="how">`, y no hacer pasar un modelo simplificado por una medida real.
- Prioridad: ordenador. El móvil tiene que funcionar, pero no manda.

## Estilo
- Misma base visual que SoundLab (Manrope + JetBrains Mono, fondo oscuro). Naranja como color principal.
- Textos en castellano que suenen escritos por una persona: nada de vocabulario inflado, gerundios al final, tríadas por sistema ni muletillas de chatbot.

## Antes de pedir revisión
- Sin errores de consola, navegación por hash correcta, controles y «Comprobar» probados (acepta la buena, rechaza las malas), móvil (~390 px) y escritorio, teclado y contraste.
- La validación en el aula es de Sergio. Se le dice qué no se ha podido comprobar.
