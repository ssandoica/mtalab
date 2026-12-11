import {TIPOS,generar,correcta} from './ejercicios.js';
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const btn=(txt,fn,cls='btn')=>{const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b};
export async function montarRelaciones(host){
 const res=await fetch(new URL('./ejemplos.json',import.meta.url));if(!res.ok)throw Error('No se han cargado los ejercicios originales');
 const {ejercicios}=await res.json();let original=true,idx=0,tipo='pasos',nivel=4,e=ejercicios[0],aciertos=0,intentos=0,contado=false;
 let lastGenerated='';
 function nuevo(){if(original){idx=(idx+1)%ejercicios.length;e=ejercicios[idx]}else{for(let i=0;i<20;i++){e=generar(tipo);if(e.enunciado!==lastGenerated)break}lastGenerated=e.enunciado}contado=false;render()}
 function render(){
  host.replaceChildren();const bar=el('div',null,'panel row');bar.append(btn('Ejercicios originales',()=>{original=true;e=ejercicios[idx];contado=false;render()},original?'btn primary':'btn'),btn('Generador infinito',()=>{original=false;nivel=4;e=generar(tipo);lastGenerated=e.enunciado;contado=false;render()},!original?'btn primary':'btn'),el('span',aciertos+' / '+intentos+' ejercicios acertados','muted'));host.append(bar);
  const grid=el('div',null,'study-grid'),nav=el('aside',null,'panel'),body=el('section',null,'panel');grid.append(nav,body);host.append(grid);
  nav.append(el('h3',original?'Los siete ejercicios':'Tipo de ejercicio'));
  const opts=original?ejercicios.map((x,i)=>[i,'Ejercicio '+x.id]):TIPOS;
  opts.forEach(([id,label])=>{const b=btn(label,()=>{if(original){idx=id;e=ejercicios[idx]}else{tipo=id;e=generar(tipo);lastGenerated=e.enunciado}contado=false;render()},(original?idx===id:tipo===id)?'btn primary':'btn');nav.append(b)});
  body.append(el('h3',original?'Ejercicio '+e.id:'Practica con pasos enteros'),el('p',e.enunciado,'statement'));
  if(original){const lab=el('label','Ayuda inicial: ');const select=el('select');for(const l of e.niveles){const o=el('option',l.nombre);o.value=l.nivel;select.append(o)}if(!e.niveles.some(l=>l.nivel===nivel))nivel=4;select.value=nivel;select.onchange=()=>{nivel=+select.value;render()};lab.append(select);body.append(lab,el('p','Diapositivas '+e.diapositivas,'muted'))}
  const steps=el('div',null,'solution');body.append(steps);let vistos=original?(e.niveles.find(l=>l.nivel===nivel)?.pasosVisibles||0):0;
  const inputs=el('div',null,'fields'),refs=[];for(const c of e.respuestas){const lab=el('label',c.nombre+(c.formato==='n:1'?' (n:1)':''));const input=el('input');input.type='text';input.inputMode='decimal';input.autocomplete='off';lab.append(input);inputs.append(lab);refs.push([input,c])}body.append(inputs);
  const feedback=el('p',null,'feedback');feedback.setAttribute('aria-live','polite');const actions=el('div',null,'row');
  actions.append(btn('Comprobar',()=>{let ok=true;for(const [input,c] of refs){const good=correcta(input.value,c);input.className=good?'ok':'bad';ok&&=good}if(!contado){intentos++;if(ok)aciertos++;contado=true;bar.lastElementChild.textContent=aciertos+' / '+intentos+' ejercicios acertados'}feedback.textContent=ok?'Correcto.':'Revisa los campos marcados. Puedes consultar la resolución.'},'btn primary'),btn('¿Cómo se resuelve?',()=>{vistos=Math.max(1,vistos);mostrar()},'btn alt'),btn(original?'Siguiente ejercicio':'Otro ejercicio',nuevo));body.append(actions,feedback);
  function mostrar(){steps.replaceChildren();for(const p of e.pasos.slice(0,vistos)){const box=el('div',null,'step');box.append(el('strong',p.titulo),el('p',p.texto));steps.append(box)}if(vistos>=e.pasos.length){steps.append(el('p',e.resultado,'result'));for(const c of e.respuestas)if(c.metodoClase)steps.append(el('p','Método de clase: '+c.metodoClase,'muted'))}else if(vistos){const row=el('div',null,'row');row.append(btn('Siguiente paso',()=>{vistos++;mostrar()}),btn('Ver todo',()=>{vistos=e.pasos.length;mostrar()}));steps.append(row)}}
  mostrar();
 }
 render();
}
