# Kickoff · UD1.1 · El ojo humano

Estado: acordado el alcance y el reparto entre Claude y GPT el 26/12/2026. Todavía sin código.
Ruta propuesta: `#ojo`, cuarta página del 1.1 junto a `#ondas`, `#espectro` y `#propiedades`.

## 1. Alcance (apuntes de Sergio, MTAE_T1.1_La_luz, diapositivas 66-77)

| Contenido | Diapositiva | En el laboratorio |
|---|---|---|
| Recorrido de la luz: córnea → iris/pupila → cristalino → retina → nervio óptico → córtex | 67 | Rayos a través del modelo, paso a paso |
| Córnea, iris y pupila | 68 | Piezas y entrada de luz |
| Cristalino, humor vítreo, esclerótica | 69 | Piezas |
| Retina y nervio óptico | 70 | Piezas y ampliación de la retina |
| Fóvea | 71 | Marcada en la retina |
| Bastones: unos 120 millones, en la periferia, sin color, más sensibles al azul | 72 | Ampliación y escena con poca luz |
| Conos: unos 6-7 millones, concentrados en la fóvea, tres tipos (rojo, verde y azul) | 73 | Ampliación y escena con mucha luz |
| Acomodación: el músculo ciliar y las fibras zonulares cambian la forma del cristalino | 75 | Experimento principal |
| Pupila: se contrae en ≈0,3 s y se dilata en ≈1,5 s; cerrarla ayuda de cerca | 75 | Experimento de luz y profundidad de campo |
| Rodopsina: adaptación a la luz rápida, a la oscuridad lenta; yodopsina en los conos | 76 | Adaptación a la oscuridad |
| Visión fotópica, mesópica y escotópica | 77 | Escena que cambia con la iluminación |

Fuera de este laboratorio:
- Defectos visuales y correcciones ópticas (no están en los apuntes).
- Persistencia retiniana, fenómeno Phi y FCF (1.1.9: laboratorio de visión y movimiento).
- Coroides, humor acuoso y cuerpo ciliar como piezas con nombre (no están en los apuntes). El humor acuoso sí está en el cálculo óptico, como medio entre la córnea y el cristalino, pero no se nombra.

Pendiente de Sergio:
- ¿Comentamos que la imagen en la retina está invertida? No aparece en los apuntes, pero el trazado de rayos la muestra.
- ¿Incluimos la coroides en la maqueta aunque no esté en los apuntes?

Vocabulario visible: el de los apuntes (córnea, iris, pupila, cristalino, humor vítreo, esclerótica, retina, fóvea, nervio óptico, músculo ciliar, fibras zonulares, conos, bastones, rodopsina, yodopsina, fotópica, mesópica, escotópica, acomodación).

## 2. Reparto

- Claude (física y estado, sin DOM), en `ud1-1/ojo/fisica.js` y `ud1-1/ojo/lab.js`:
  - modelo óptico y perfiles de las piezas;
  - trazado de rayos, acomodación, desenfoque, pupila y su dinámica;
  - reparto de fotorreceptores, visión según la luminancia, adaptación;
  - retos, tests y este contrato.
- GPT (vistas), en `ud1-1/ojo/vista-*.js` y CSS:
  - geometrías a partir de los perfiles, materiales, iluminación;
  - vistas de ojo completo, corte y despiece; selección, extracción, aislamiento, giro y zoom;
  - ampliación microscópica de la retina y escena que cambia con la luz;
  - acabado.
- Ramas separadas desde main. Revisión cruzada en Chromium a 1440×900 y 390×844. Main solo con el OK de Sergio.

## 3. Coordenadas y unidades

- Unidades en mm.
- Eje óptico: +Z, que es el sentido en que avanza la luz.
- z = 0 en el vértice anterior de la córnea.
- Origen radial en el eje.
- Piezas de revolución alrededor de Z: perfiles `[[r, z], …]` con r ≥ 0, listos para `LatheGeometry`.
  - LatheGeometry gira alrededor de su eje Y: en la escena, Y_lathe = Z_óptico.
  - La vista orienta el grupo como quiera; el contrato no fija la escala de la escena.
- Piezas que no son de revolución (nervio óptico, papila, vasos): posición y dirección en estas mismas coordenadas.
- Lado nasal: −X en coordenadas del ojo. Se toma un ojo derecho visto desde arriba, con +Y hacia arriba.

## 4. Modelo óptico (verificado)

Ojo esquemático de Gullstrand-Le Grand. Fuente: Visual Optics Lab, Universidad de Arizona, «Schematic Eyes & Ametropia» (Class02_21).

| Superficie | Relajado (A = 0): R / n después / espesor | Acomodado (A = 1): R / n después / espesor |
|---|---|---|
| Córnea anterior | 7,8 / 1,3771 / 0,55 | 7,8 / 1,3771 / 0,55 |
| Córnea posterior | 6,5 / 1,3374 / 3,05 | 6,5 / 1,3374 / 2,65 |
| Cristalino anterior | 10,2 / 1,42 / 4,0 | 6,0 / 1,427 / 4,5 |
| Cristalino posterior | −6,0 / 1,336 / 16,59655 | −5,5 / 1,336 / 16,497 |
| Retina | −13,4 | −13,4 |

La longitud axial es de 24,197 mm en los dos estados (vértice de la córnea → retina en el eje).

Vértices por estado:

| | Relajado | Acomodado |
|---|---|---|
| Córnea posterior | z = 0,55 | z = 0,55 |
| Cristalino anterior | z = 3,60 | z = 3,20 |
| Cristalino posterior | z = 7,60 | z = 7,70 |
| Retina | z = 24,197 | z = 24,197 |

El radio −13,4 de la retina es un dato del modelo óptico. En el cálculo paraxial solo importa el vértice (z = 24,197); para la anatomía no se usa, porque con ese radio la esclerótica no llega al limbo y taparía la córnea (comprobado en el diagrama). La forma anatómica del globo está en §5:
- esclerótica exterior: esfera de R 12 que pasa por el limbo (z ≈ 2,6, r ≈ 5,85), con centro en z = 13,118 y polo posterior en z = 25,118;
- retina interior: esfera concéntrica de radio 24,197 − 13,118 = 11,079.
En el eje coincide con el vértice óptico. El R ≈ 12 de la esclerótica coincide con Atchison y Smith («radius of curvature of approximately 12 mm»). El Ø del limbo (11,7) está por confirmar.

![Piezas y rayos generados por fisica.js](img/ojo-perfiles.png)

### Acomodación A ∈ [0, 1]

- Radios, espesores e índice del cristalino se interpolan linealmente entre los dos estados. La curvatura se interpola en 1/R.
- La física da `distanciaEnfocada(A)`, en mm delante de la córnea, por trazado paraxial con Snell, y su inversa `acomodacionPara(distancia)`.
- La pieza «cristalino» usa exactamente los radios y el espesor ópticos de cada A. La forma visible y el enfoque coinciden siempre.

## 5. Piezas (id → nombre visible)

| id | Nombre | Geometría | Medidas | Estado |
|---|---|---|---|---|
| `cornea` | Córnea | Casquete entre las esferas R 7,8 (exterior, centro z = 7,8) y R 6,5 (interior, centro z = 7,05) | Hasta el limbo, Ø ≈ 11,7 (z ≈ 2,6) | Ø por confirmar |
| `esclerotica` | Esclerótica | Concha esférica desde el limbo hacia atrás, con un hueco para el nervio óptico | Exterior R 12 con centro z = 13,118; espesor visual ≈ 0,6 | R 12 de Atchison y Smith; espesor visual |
| `iris` | Iris | Anillo plano, justo delante del cristalino (z = vértice anterior del cristalino − 0,05) | Ø exterior ≈ 12; agujero = pupila | Ø exterior por confirmar |
| `pupila` | Pupila | No es una pieza: el agujero del iris | Ø de `pupila(L)` (§7) | — |
| `cristalino` | Cristalino | Biconvexo con los radios de §4 | Ø ecuatorial 9,0 (A = 0) → 8,6 (A = 1); borde comprobado de 0,92 mm relajado y 0,13 mm acomodado con Ø 9 | Variación del Ø ecuatorial: visual, por confirmar |
| `musculoCiliar` | Músculo ciliar | Toro o anillo alrededor del ecuador del cristalino, pegado a la esclerótica | Radio interior r_c(A): 6,4 (relajado) → 5,8 (contraído) | Visual, coherente con el mecanismo de la diapositiva 75 |
| `fibrasZonulares` | Fibras zonulares | N fibras radiales (p. ej. 72) del ecuador del cristalino a r_c(A) | Tensión(A) = 1 − A: rectas y tensas en A = 0, combadas en A = 1 (flecha ∝ A) | Visual |
| `humorVitreo` | Humor vítreo | Volumen entre el cristalino posterior y la retina | Translúcido | — |
| `retina` | Retina | Casquete esférico interior: R 11,079, centro z = 13,118, vértice z = 24,197 | Del polo posterior hasta φ_max ≈ 70° desde el eje (por confirmar), espesor visual 0,25 | φ_max por confirmar |
| `fovea` | Fóvea | Marca en el polo posterior de la retina, sobre el eje (simplificación: no se desplaza) | Ø 1,5 mm (Webvision: «1.2-1.5 mm»); zona sin bastones de 0,4-0,6 mm | Verificado |
| `nervioOptico` | Nervio óptico | Cilindro que sale de la papila hacia atrás | Papila de ≈1,8 mm de Ø (Wikipedia: 1,76 × 1,92), centro a 4 mm de la fóvea por el lado nasal | Verificado: Wikipedia, «3 to 4 mm to the nasal side of the fovea» |

Los «por confirmar» los verifico antes del código y actualizo esta tabla.

## 6. Deformaciones y estados animables

- `A` (acomodación), de 0 a 1:
  - perfil del cristalino, con sus radios, espesor y Ø ecuatorial;
  - posición z del iris, que sigue al cristalino anterior;
  - r_c del músculo ciliar;
  - tensión y flecha de las fibras zonulares.
- Mecanismo que se tiene que ver (diapositiva 75): objeto cerca → A ↑ → el ciliar se contrae (r_c baja) → las fibras se aflojan → el cristalino se redondea. Objeto lejos → al revés.
- `Ø pupila`, de ~2 a ~8 mm: agujero del iris; también limita los rayos del trazado.
- Las vistas leen todo de `fisica.piezas` en cada cambio. No hay deformación propia de la vista.

## 7. Física (API propuesta, sin DOM)

| Función | Qué devuelve |
|---|---|
| `ESQUEMA` | Los dos estados de §4 |
| `superficies(A)` | `[{ z, R, n }]` |
| `trazar(rayo, A, Ø)` | Segmentos `[[z, y], …]` en el plano meridional; rayos bloqueados por el iris marcados |
| `distanciaEnfocada(A)` y `acomodacionPara(d)` | Distancia enfocada y su inversa |
| `desenfoque(dObjeto, A, Ø)` | Diámetro del círculo de desenfoque en la retina (mm), por trazado: crece con la pupila (profundidad de campo, diapositiva 75) |
| `perfiles(A, Ø)` | `{ cornea, esclerotica, iris, cristalino, musculoCiliar, fibrasZonulares, retina, fovea, nervioOptico }` con perfiles y transformaciones en mm (§5) |
| `pupila(L)` | Ø en mm para una luminancia L en cd/m² |
| `pasoPupila(Ø, Øobjetivo, dt)` | Dinámica asimétrica: contracción en ≈0,3 s y dilatación en ≈1,5 s (diapositiva 75) |
| `densidad(excentricidad_mm)` | `{ conos, bastones }` normalizada |
| `vision(L)` | `{ regimen: 'fotopica'\|'mesopica'\|'escotopica', pesoConos, pesoBastones, saturacion, agudeza }` |
| `adaptacion(t_s, 'oscuridad'\|'luz')` | Sensibilidad relativa de conos y bastones en el tiempo: rápida a la luz, lenta a la oscuridad (diapositiva 76) |

Detalles:
- `pupila(L)`: fórmula de Moon y Spencer (1944), D = 4,9 − 3·tanh(0,4·log10 L). Fuente: Watson y Yellott 2012, J. Vision 12(10):12. Da de ~1,9 a ~7,9 mm.
- `pasoPupila`: exponencial con τ fijado para llegar al 90 % en esos tiempos.
- `densidad`:
  - Los conos tienen su máximo en la fóvea pero existen en toda la retina, sin hacerse cero en la periferia.
  - Los bastones son 0 en la zona central sin bastones, suben y predominan en la periferia.
  - Totales de los apuntes: ~6-7 M conos y ~120 M bastones.
  - La forma la ajustaré a datos publicados (Curcio et al., 1990) tras verificarlos; no se mostrarán cifras de densidad sin fuente.
- `vision(L)`: los límites entre regímenes salen de la CIE (por confirmar antes del código). En escotópica, saturación 0 y agudeza baja; en mesópica, intermedia.
- `adaptacion`: la forma de las curvas está por confirmar; solo se mostrará cualitativa si no hay fuente.

## 8. Experimentos y retos (borrador)

1. **Recorrido de la luz.** Rayos de un objeto que atraviesan córnea, pupila, cristalino y vítreo hasta la retina; al seleccionar una pieza se resalta su papel.
2. **Acomodación.** Mover el objeto entre lejos y cerca. El alumno ve el ciliar, las fibras, la forma del cristalino y los rayos enfocando o no.
   - Reto: enfocar un objeto a 25 cm.
   - Reto: explicar qué hace el ciliar cuando el objeto se aleja (respuesta de opción, sin escribir).
3. **Pupila y luz.** Subir y bajar la iluminación y ver la pupila cerrarse rápido y abrirse despacio. Con el objeto cerca y la acomodación al límite, cerrar la pupila reduce el desenfoque.
   - Reto: comprobar qué tarda más.
4. **Conos y bastones.**
   - Ampliación microscópica de la retina en la fóvea y en la periferia, con mosaicos que respetan `densidad`.
   - Control de iluminación que pasa de fotópica a mesópica y escotópica, con la escena perdiendo color y detalle.
   - Adaptación a la oscuridad acelerada y rotulada como tal.
   - Reto: ¿qué receptores ven de noche?
   - Reto: ¿por qué de noche vemos mejor de reojo? Sale de la periferia de la diapositiva 72.

## 9. Próximos pasos

1. Claude verifica los «por confirmar» y publica el contrato de `fisica.js` con tests, sin vistas.
2. GPT propone la escena (geometrías, materiales) leyendo `perfiles(A, Ø)`.
3. Primera integración y revisión cruzada; vista previa para Sergio.

## 10. Contrato implementado (v1, `ud1-1/ojo/fisica.js`)

Tests: `node ud1-1/ojo/pruebas/fisica.test.mjs`.

### Piezas: `piezas(A, Ø)`

Estructura uniforme de cada pieza:

```
{ id, nombre, tipo, cerrado, posicion: [x,y,z], eje: [0,0,1], perfil?, puntos?, radio?, normal?, hueco? }
```

| tipo | Contenido |
|---|---|
| `revolucion` | `perfil` [[r,z]] alrededor de `eje` desde `posicion`. `cerrado: true` = contorno cerrado (volumen) |
| `fibras` | `puntos` = [[[x,y,z], …], …], polilíneas ya deformadas (2 haces × 72) |
| `tubo` | `puntos` = eje del tubo en 3D, más `radio` |
| `marca` / `abertura` | Centro en `posicion`, más `normal` y `radio` |

| id | Nombre | tipo | cerrado | Extra |
|---|---|---|---|---|
| `cornea` | Córnea | revolucion | sí | — |
| `esclerotica` | Esclerótica | revolucion | no (concha) | `hueco` del nervio |
| `iris` | Iris | revolucion | sí | — |
| `pupila` | Pupila | abertura | — | Seleccionable; es el agujero del iris |
| `cristalino` | Cristalino | revolucion | sí | `ecuador` |
| `musculoCiliar` | Músculo ciliar | revolucion | sí | `rInterior` |
| `fibrasZonulares` | Fibras zonulares | fibras | — | `haces`, `tension` = 1 − A, `flecha` |
| `humorVitreo` | Humor vítreo | revolucion | sí | Del cristalino posterior a la retina |
| `retina` | Retina | revolucion | sí | `hueco` = papila |
| `fovea` | Fóvea | marca | — | — |
| `nervioOptico` | Nervio óptico | tubo | — | `papila` |

### Limbo

Córnea y esclerótica comparten exactamente la misma cara del limbo, sin hueco ni solape. La comprueban los tests.
- Borde exterior: punto de la esfera de la córnea (R 7,8) y de la esclerótica exterior (R 12): r = 5,850, z = 2,641.
- Borde interior: corte de la córnea interior (R 6,5) con la esclerótica interior (R 11,399): r = 4,969, z = 2,860.
- La córnea es arco exterior → cara del limbo → arco interior. La esclerótica empieza y acaba en esos dos puntos.

### Globo

- Centro z = 13,118. Esclerótica de R 12 (exterior) a R 11,399 (interior), espesor 0,6 (visual).
- Retina de R 11,079 a 11,399, sin coroides. Su vértice (z = 24,197) coincide con el óptico.
- Retina hasta 123° desde el polo (z ≈ 7,1), junto al músculo ciliar, para que en el corte no quede pared blanca a la vista.
- Papila a 4 mm de arco de la fóvea, por el lado nasal (−X).

### Rayos: `trazar(rayo, A, Ø, { modo })`

- Terminan en la retina anatómica (esfera de R 11,079), no en un plano.
- Modo por defecto `'paraxial'`, que es el que se dibuja: corta las superficies reales y desvía con la refracción paraxial. Con el ojo relajado, un haz paralelo de 8 mm enfoca con menos de 0,05 mm de error.
- `'exacto'`: Snell exacto. Las superficies esféricas del modelo dan una aberración esférica exagerada (≈0,7 mm con 8 mm de pupila); el ojo real tiene superficies asféricas. Por eso no se dibuja así.
- El iris bloquea los rayos que pasan fuera de la pupila (`estado: 'iris'`).
- La luz termina en la retina. La transmisión nerviosa hacia el córtex es otra representación (GPT).

### Acomodación (comprobado)

- Relajado: enfoca a más de 100 m (lejos).
- Acomodación máxima: punto próximo a 141,8 mm.
- El reto de 25 cm es alcanzable con A ≈ 0,59. 8 cm no es alcanzable.
- `desenfoque(d, A, Ø)`: paraxial, proporcional a la pupila.

### Hipótesis para el desplegable

Ojo esquemático de Gullstrand-Le Grand; superficies esféricas; índices constantes; rayos paraxiales; fóvea en el eje; esclerótica de R 12; ciliar y fibras dibujados para mostrar el mecanismo de la diapositiva 75, no medidos. Nada de esto va en la interfaz principal.
