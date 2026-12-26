// MTA LAB · UD1.1 · Difracción · práctica guiada.
// Montaje: montarRetos(guias, ctl, visor) → desmontar(). El host guias va antes del visor.
// Retos conceptuales, sin fórmulas.
import { RETOS, crearSeguimiento, evaluar } from './retos.js';

const TEXTOS = {
 estrechar:{instruccion:'Haz la rendija más estrecha hasta que la mancha central de la pared mida el doble.',referencia:'Compara el patrón con el inicial y observa la anchura de la mancha central.',exito:'Cuanto más estrecha es la abertura, más se abre la onda y más ancha es la mancha central.'},
 color:{instruccion:'Aumenta la longitud de onda al menos 150 nm sin cambiar la abertura.',referencia:'Observa cómo se separan las zonas claras y oscuras de la pared.',exito:'Con una misma abertura, una longitud de onda mayor produce una mancha central más ancha.'},
 dos:{instruccion:'Abre una segunda rendija. Observa los frentes de onda y vuelve a mirar la pared.',referencia:'Busca varias franjas claras separadas por franjas oscuras.',exito:'Las ondas de ambas rendijas se suman en unas zonas y se anulan en otras. Aparecen franjas de interferencia.'},
 separar:{instruccion:'Acerca las dos rendijas hasta aumentar la distancia entre franjas al menos 1,5 veces.',referencia:'No cambies la anchura de las rendijas; compara el patrón con el inicial.',exito:'Al acercar las rendijas, las franjas de interferencia se separan.'},
 agujero:{instruccion:'Cambia a un agujero circular. Hazlo más pequeño hasta que el disco central sea 1,5 veces mayor que con el diámetro inicial.',referencia:'Usa la vista Pared para observar el disco brillante y los anillos que lo rodean.',exito:'El agujero circular produce un disco y anillos. Al estrecharlo se ensancha el disco central.'},
 // Provisional (Claude): vocabulario pendiente de los apuntes de Sergio.
 oscuro:{instruccion:'Mueve el punto de prueba por la pared hasta una franja oscura donde las ondas de las dos rendijas se anulen.',referencia:'No todas las zonas oscuras son iguales: en algunas no llega luz de ninguna rendija.',exito:'En las franjas oscuras de interferencia, las ondas de las dos rendijas llegan en contrafase y se anulan.'},
 fotones:{instruccion:'Deja que lleguen al menos 2000 fotones. Fíjate en cómo aparece el patrón.',referencia:'Puedes activar «Comparar con onda» para observar la misma distribución en las dos pantallas.',exito:'Cada detección parece aleatoria, pero muchas juntas reproducen las franjas del patrón ondulatorio.'}
};
const titulo=r=>r.id==='color'?'Cambiar la longitud de onda':r.titulo;

// Control de sesión independiente del DOM: facilita las pruebas de eventos, bloqueos y navegación.
export function crearSesionRetos(ctl, notificar = () => {}) {
  let activo = null, seg = null, resultado = null, cerrado = false;
  const completados = new Set();
  const estado = () => ({ activo: activo?.id ?? null, completados: [...completados], resultado });
  function avisar() { if (!cerrado) notificar(estado()) }
  function cambio(e) {
    if (!activo || e.origen !== 'usuario') return;
    seg.registrar(e);
    if (resultado) { resultado = null; avisar() }
  }
  ctl.on('change', cambio);
  function iniciar(id) {
    if (cerrado) return;
    const r = RETOS.find(r => r.id === id);
    if (!r) throw new RangeError('Reto desconocido: ' + id);
    activo = null; seg = null; resultado = null;
    ctl.configurar({ bloquear: [] });
    ctl.setState({ montaje: r.montaje, pausa: false, ...r.inicio });
    ctl.configurar({ bloquear: [...r.bloquear] });
    activo = r; seg = crearSeguimiento(); seg.fijarInicio(ctl.getState(),ctl.getFisica()); if(id==='fotones')ctl.reiniciarFotones?.(); if(id==='oscuro')ctl.seleccionarVista?.('pared',{ampliar:typeof matchMedia==='function'&&matchMedia('(max-width: 600px)').matches}); avisar();
  }
  function libre() {
    if (cerrado) return;
    activo = null; seg = null; resultado = null;
    ctl.configurar({ bloquear: [] }); avisar();
  }
  function comprobar() {
    if (cerrado || !activo) return { ok:false, motivo:'Elige un reto.' };
    let r = evaluar(activo.id, ctl.getState(), ctl.getFisica(), seg,{fotonesVistos:ctl.contarFotones?.()??0});
    if (r.ok) completados.add(activo.id);
    // Las tolerancias pertenecen al modelo y no se convierten en pistas numéricas.
    resultado = { ok:r.ok, texto:r.ok ? TEXTOS[activo.id].exito : r.motivo };
    avisar(); return r;
  }
  return {
    iniciar, libre, comprobar, getState: estado,
    reiniciar() { if (!cerrado) { completados.clear(); libre() } },
    desmontar() {
      if (cerrado) return;
      cerrado = true; ctl.off('change', cambio); ctl.configurar({ bloquear: [] });
      activo = null; seg = null; resultado = null;
    }
  };
}

export function montarRetos(host, ctl, visor = null) {
  host.classList.add('prop-guia');
  host.innerHTML = `
    <details class="panel onda-guia">
      <summary><strong data-dif-summary>Práctica guiada</strong><span data-dif-score aria-label="Retos completados">0 / ${RETOS.length}</span></summary>
      <div class="reto-list" data-dif-list role="group" aria-label="Elige un reto"></div>
      <p data-dif-text>Elige una experiencia o explora los montajes libremente.</p>
      <p class="muted" data-dif-ref hidden></p>
      <div data-dif-actions>
        <div class="row">
          <button type="button" class="btn primary" data-dif-check disabled>Comprobar reto</button>
          <button type="button" class="btn" data-dif-libre>Exploración libre</button>
          <button type="button" class="btn" data-dif-reset>Reiniciar retos</button>
        </div>
        <p class="feedback" data-dif-feedback role="status" aria-live="polite"></p>
      </div>
    </details>`;
  const q = s => host.querySelector(s), detail = q('details'), list = q('[data-dif-list]');
  // Los elementos se conservan al recolocarlos; los handlers y el foco no se duplican.
  const actions=q('[data-dif-actions]'), check=q('[data-dif-check]'), libre=q('[data-dif-libre]'), reset=q('[data-dif-reset]'), feedback=q('[data-dif-feedback]');
  const mobile = visor && typeof matchMedia==='function' ? matchMedia('(max-width: 800px)') : null;
  let mobileWrap = null, mobileTitle = null;
  if (mobile) {
    mobileWrap = document.createElement('section'); mobileWrap.className='panel prop-guia prop-respuesta-movil'; mobileWrap.hidden=true;
    mobileTitle = document.createElement('p'); mobileTitle.className='muted'; mobileWrap.append(mobileTitle); visor.after(mobileWrap);
  }
  const botones = [];
  for (const r of RETOS) {
    const b = document.createElement('button'); b.type='button'; b.className='btn'; b.dataset.reto=r.id;
    b.setAttribute('aria-pressed','false'); b.textContent=titulo(r); list.append(b); botones.push(b);
    b.onclick=()=>sesion.iniciar(r.id);
  }
  function syncLayout(s) {
    if (!mobile) return;
    if (mobile.matches) {
      if (actions.parentNode!==mobileWrap) mobileWrap.append(actions);
      mobileTitle.textContent=s.activo ? titulo(RETOS.find(r=>r.id===s.activo)) : 'Práctica guiada';
      mobileWrap.hidden=!detail.open&&!s.activo;
    } else {
      if (actions.parentNode!==detail) detail.append(actions);
      mobileWrap.hidden=true;
    }
  }
  function pintar(s) {
    q('[data-dif-score]').textContent=s.completados.length+' / '+RETOS.length;
    const r=RETOS.find(r=>r.id===s.activo);
    q('[data-dif-summary]').textContent=r&&!detail.open?'Práctica guiada · '+titulo(r):'Práctica guiada';
    for (const b of botones) {
      const dato=RETOS.find(r=>r.id===b.dataset.reto), ok=s.completados.includes(dato.id);
      b.setAttribute('aria-pressed',String(dato.id===s.activo)); b.dataset.ok=String(ok);
      b.textContent=(ok?'✓ ':'')+titulo(dato);
      b.setAttribute('aria-label',titulo(dato)+(ok?', completado':''));
    }
    const texto=r?TEXTOS[r.id]:null, ref=q('[data-dif-ref]');
    q('[data-dif-text]').textContent=texto?texto.instruccion:'Elige una experiencia o explora los montajes libremente.';
    ref.hidden=!texto; ref.textContent=texto?.referencia||'';
    check.disabled=!r; feedback.textContent=s.resultado?.texto||'';
    feedback.style.color=s.resultado?(s.resultado.ok?'var(--accent)':'var(--warn)'):'';
    syncLayout(s);
  }
  const sesion=crearSesionRetos(ctl,pintar), repintar=()=>pintar(sesion.getState());
  check.onclick=()=>sesion.comprobar(); libre.onclick=()=>sesion.libre(); reset.onclick=()=>sesion.reiniciar();
  detail.addEventListener('toggle',repintar); mobile?.addEventListener('change',repintar);
  pintar(sesion.getState());
  return () => {
    detail.removeEventListener('toggle',repintar); mobile?.removeEventListener('change',repintar);
    sesion.desmontar(); mobileWrap?.remove(); host.replaceChildren(); host.classList.remove('prop-guia');
  };
}


