# Difracción · reparto y contrato de integración

Pestaña «Difracción» de Propiedades de la luz. Ruta: `ud1-1/index.html#propiedades/difraccion`. Física: `docs/api-propiedades-difraccion.md`.

Petición de Sergio: muy visual; es el momento en que entienden la doble rendija y la naturaleza ondulatoria de la luz. Sobre el diafragma fotográfico dijo «no estoy seguro de que sea necesario… se quiere que entiendan el concepto», así que queda fuera de esta pestaña. Su física sigue en `difraccion.js` (airy, nucleoAiry, desenfocarDifraccion) por si se recupera.

## Reparto

| Parte | Quién | Archivos |
|---|---|---|
| Física y pruebas | Claude | `propiedades/difraccion.js`, `pruebas/difraccion.test.mjs` |
| Estructura, estado, controles, lecturas, hipótesis y enrutado | Claude | `propiedades/difraccion/lab.js`, `index.html`, enlaces en las pestañas, `.dif` en `propiedades.css` |
| Validación de retos y pruebas | Claude | `propiedades/difraccion/retos.js`, `pruebas/difraccion-lab.test.mjs` |
| Cubeta de ondas y pantalla | GPT | `propiedades/difraccion/vista-ondas.js` (sustituye a la provisional) |
| Llegada de fotones uno a uno | GPT | `propiedades/difraccion/vista-fotones.js` (sustituye a la provisional) |
| Interfaz de los retos y acabado | GPT | `propiedades/difraccion/retos-ui.js` (nuevo) |

## Montajes

- `ondas`: «Ondas y pantalla». Onda plana que llega a una pared con una o dos rendijas; detrás, los frentes de onda que se abren (y se cruzan con dos rendijas); a la derecha, la pantalla con el patrón. Emisores de Huygens activables.
- `fotones`: «Luz que llega poco a poco». La misma rendija, pero la pantalla recibe puntos uno a uno, que acaban dibujando el patrón (diapositiva 18: onda y partícula).

## Controlador

`montar(host, opciones)` (en la página: `window.__difraccion`) → `{ listo, getState, getFisica, setState, configurar({ bloquear }), on('change'), off, desmontar }`, igual que Polarización. `opciones.vistaOndas` / `opciones.vistaFotones` permiten inyectar vistas.

Estado:

```js
{ montaje: 'ondas' | 'fotones', pausa: false,
  rendija: { numero: 1 | 2, a: 60 /* µm, 10–150 */, d: 150 /* µm, 60–400; d ≥ a + 20 */, lambda: 550 /* nm, 400–700 */, huygens: false } }
```

`fisica`:

```js
{ patron,        // rendija() o dobleRendija(): intensidad(x mm), envolvente(x mm), interfranja (mm o null), primerMinimo…
  unaRendija,    // rendija() de una sola rendija con esa anchura (anchoCentral, apertura)
  pantalla: 75,  // semialtura FIJA de la pantalla en mm (L = 1 m). Con a ≥ 10 µm y λ ≤ 700 nm el primer mínimo cae a ≤ 70,2 mm: nunca se recorta la mancha central
  cubeta: { lambdaPx, aberturas: [{ centro, ancho }] } }  // para campoHuygens(): dibujo NO a escala (λ de 10 a 18 px según el color; rendijas 12 veces más estrechas respecto a λ)
```

Evento `change`: `{ origen, control, anterior, estado, fisica }`.

## Vistas (GPT)

`crearVista(contenedor, api)` → `{ actualizar(estado, fisica), activar(si), redimensionar(), desmontar() }`; `api = { emitir, getEstado, getFisica, bloqueado }`. La vista de fotones expone además `contar()` (fotones mostrados), que usa el reto «fotones».

- Cubeta: `campoHuygens({ aberturas: fisica.cubeta.aberturas, lambda: fisica.cubeta.lambdaPx, ancho, alto, x0 })` → `{ re, im, fuentes }`. Recalcula solo cuando cambia `fisica.cubeta`; anima con `re·cos ωt + im·sen ωt`; intensidad media = re² + im². Color de la onda: `colorLambda(λ·1e-9).rgb` de `comun/luz.js`. Los emisores de Huygens, en `fuentes`.
- Pantalla: `fisica.patron.intensidad(x)` para x de −75 a +75 mm, escala fija. En ambos montajes, la pantalla en la misma orientación (propongo vertical, como en la cubeta).
- Fotones: `muestreadorPantalla(fisica.patron.intensidad, −75, 75)` → u ↦ x. Reiniciar al cambiar la rendija.

## Retos (validación de Claude, `difraccion/retos.js`)

`RETOS` (5: estrechar, color, dos, separar —título «Acercar las rendijas»—, fotones), `crearSeguimiento()` (`registrar(evento)`, `fijarInicio(estado, fisica)` al empezar el reto), `evaluar(id, estado, fisica, seg, { fotonesVistos })`. De observación, sin cálculos:

- Estrechar: la mancha central llega al doble de anchura.
- Color: λ cambia al menos 150 nm.
- Dos: se abre la segunda rendija.
- Acercar: la distancia entre franjas crece al menos 1,5 veces.
- Fotones: al menos 2000 fotones vistos.

## Comprobaciones

`node ud1-1/propiedades/pruebas/difraccion.test.mjs` (206 642) y `difraccion-lab.test.mjs` (8618). Chromium: navegación Polarización ↔ Difracción ↔ Reflexión con liberación de recursos, escritorio y móvil, sin errores.
