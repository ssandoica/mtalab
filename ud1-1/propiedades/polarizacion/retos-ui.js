// MTA LAB · UD1.1 · Polarización · práctica guiada.
// Montaje: montarRetos(guias, ctl, visor) → desmontar(). El host guias va antes del visor.
// Sin fórmulas ni ángulos de Brewster publicados: se aprende manipulando el montaje.
import { RETOS, crearSeguimiento, evaluar } from './retos.js';

const TEXTOS = Object.freeze({
  extincion: {
    instruccion: 'Gira el polarizador o el analizador hasta que no pase más luz por el segundo filtro. Observa el haz y la pantalla.',
    referencia: 'Lee «Por el analizador»: es el porcentaje de la luz que llega al segundo filtro, no de la luz de la fuente.',
    exito: 'Lo has conseguido. Cuando cruzas los ejes de los dos filtros, la luz que pasa por el analizador prácticamente desaparece.'
  },
  mitad: {
    instruccion: 'Gira uno de los filtros hasta que el analizador deje pasar aproximadamente la mitad de la luz que le llega.',
    referencia: 'Busca el 50 % en «Por el analizador». No lo confundas con el porcentaje que sale del banco respecto a la fuente.',
    exito: 'Correcto. Has dejado pasar aproximadamente la mitad de la luz que llega al analizador, no la mitad de toda la luz de la fuente.'
  },
  reflejo: {
    instruccion: 'Experimenta con el ángulo de la cámara del esquema y con el giro del filtro hasta reducir al mínimo el reflejo.',
    referencia: 'Compara el reflejo con el del mismo ángulo sin filtro. Debe quedar prácticamente apagado.',
    exito: 'Bien. Has encontrado una combinación de ángulo y giro con la que casi desaparece el reflejo; estás cerca del ángulo de Brewster.'
  },
  normal: {
    instruccion: 'Coloca la cámara del esquema mirando de frente a la superficie. Sin cambiar esa posición, gira ampliamente el filtro y observa qué ocurre.',
    referencia: 'La normal es la línea perpendicular a la superficie. Fíjate en cómo cambia (o no) el reflejo.',
    exito: 'Correcto. Al mirar de frente, girar el filtro apenas modifica el reflejo. La posición de la cámara también importa.'
  }
});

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
    activo = r; seg = crearSeguimiento(); avisar();
  }
  function libre() {
    if (cerrado) return;
    activo = null; seg = null; resultado = null;
    ctl.configurar({ bloquear: [] }); avisar();
  }
  function comprobar() {
    if (cerrado || !activo) return { ok:false, motivo:'Elige un reto.' };
    let r = evaluar(activo.id, ctl.getState(), ctl.getFisica(), seg);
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
      <summary><strong data-pol-summary>Práctica guiada</strong><span data-pol-score aria-label="Retos completados">0 / ${RETOS.length}</span></summary>
      <div class="reto-list" data-pol-list role="group" aria-label="Elige un reto"></div>
      <p data-pol-text>Elige una experiencia o explora los montajes libremente.</p>
      <p class="muted" data-pol-ref hidden></p>
      <div data-pol-actions>
        <div class="row">
          <button type="button" class="btn primary" data-pol-check disabled>Comprobar reto</button>
          <button type="button" class="btn" data-pol-libre>Exploración libre</button>
          <button type="button" class="btn" data-pol-reset>Reiniciar retos</button>
        </div>
        <p class="feedback" data-pol-feedback role="status" aria-live="polite"></p>
      </div>
    </details>`;
  const q = s => host.querySelector(s), detail = q('details'), list = q('[data-pol-list]');
  // Los elementos se conservan al recolocarlos; los handlers y el foco no se duplican.
  const actions=q('[data-pol-actions]'), check=q('[data-pol-check]'), libre=q('[data-pol-libre]'), reset=q('[data-pol-reset]'), feedback=q('[data-pol-feedback]');
  const mobile = visor && typeof matchMedia==='function' ? matchMedia('(max-width: 800px)') : null;
  let mobileWrap = null, mobileTitle = null;
  if (mobile) {
    mobileWrap = document.createElement('section'); mobileWrap.className='panel prop-guia prop-respuesta-movil'; mobileWrap.hidden=true;
    mobileTitle = document.createElement('p'); mobileTitle.className='muted'; mobileWrap.append(mobileTitle); visor.after(mobileWrap);
  }
  const botones = [];
  for (const r of RETOS) {
    const b = document.createElement('button'); b.type='button'; b.className='btn'; b.dataset.reto=r.id;
    b.setAttribute('aria-pressed','false'); b.textContent=r.titulo; list.append(b); botones.push(b);
    b.onclick=()=>sesion.iniciar(r.id);
  }
  function syncLayout(s) {
    if (!mobile) return;
    if (mobile.matches) {
      if (actions.parentNode!==mobileWrap) mobileWrap.append(actions);
      mobileTitle.textContent=s.activo ? RETOS.find(r=>r.id===s.activo).titulo : 'Práctica guiada';
      mobileWrap.hidden=!detail.open&&!s.activo;
    } else {
      if (actions.parentNode!==detail) detail.append(actions);
      mobileWrap.hidden=true;
    }
  }
  function pintar(s) {
    q('[data-pol-score]').textContent=s.completados.length+' / '+RETOS.length;
    const r=RETOS.find(r=>r.id===s.activo);
    q('[data-pol-summary]').textContent=r&&!detail.open?'Práctica guiada · '+r.titulo:'Práctica guiada';
    for (const b of botones) {
      const dato=RETOS.find(r=>r.id===b.dataset.reto), ok=s.completados.includes(dato.id);
      b.setAttribute('aria-pressed',String(dato.id===s.activo)); b.dataset.ok=String(ok);
      b.textContent=(ok?'✓ ':'')+dato.titulo;
      b.setAttribute('aria-label',dato.titulo+(ok?', completado':''));
    }
    const texto=r?TEXTOS[r.id]:null, ref=q('[data-pol-ref]');
    q('[data-pol-text]').textContent=texto?texto.instruccion:'Elige una experiencia o explora los montajes libremente.';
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
