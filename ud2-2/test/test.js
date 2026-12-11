const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
export async function montarTest(host){
 const r=await fetch(new URL('./preguntas.json',import.meta.url));if(!r.ok)throw Error('No se ha cargado el test');
 const {preguntas}=await r.json();let pool=[],i=0,ok=0,respondida=false;
 const bar=el('section',null,'panel row'),scope=el('select');for(const [v,t] of [['todo','Todo el tema 2.2'],['basico','Control de la luz (2.2.1–2.2.4)'],['relaciones','Relaciones (2.2.5–2.2.7)']]){let o=el('option',t);o.value=v;scope.append(o)}
 const start=el('button','Nuevo test','btn primary'),body=el('section',null,'panel');bar.append(scope,start);host.replaceChildren(bar,body);
 function iniciar(){pool=preguntas.filter(p=>scope.value==='todo'||(scope.value==='basico'?+p.apartado.split('.').pop()<=4:+p.apartado.split('.').pop()>4)).slice();for(let j=pool.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[pool[j],pool[k]]=[pool[k],pool[j]]}i=0;ok=0;render()}
 function render(){body.replaceChildren();respondida=false;if(i>=pool.length){body.append(el('h3','Test terminado'),el('p',ok+' de '+pool.length+' respuestas correctas','result'));return}const q=pool[i];body.append(el('p','Pregunta '+(i+1)+' de '+pool.length+' · '+ok+' aciertos · '+q.apartado,'muted'),el('h3',q.enunciado));const opts=el('div',null,'options'),feedback=el('p',null,'feedback');feedback.setAttribute('aria-live','polite');const next=el('button','Siguiente pregunta','btn primary');next.disabled=true;next.onclick=()=>{i++;render()};
 for(const [k,v] of Object.entries(q.opciones)){const b=el('button',k.toUpperCase()+'. '+v,'option');b.dataset.key=k;b.onclick=()=>{if(respondida)return;respondida=true;if(k===q.correcta)ok++;for(const x of opts.children){x.disabled=true;if(x.dataset.key===q.correcta)x.classList.add('ok');else if(x===b)x.classList.add('bad')}feedback.textContent=(k===q.correcta?'Correcto. ':'Incorrecto. ')+q.explicacion+' (Diap. '+q.diapositivas+')';next.disabled=false};opts.append(b)}
 body.append(opts,feedback,next)}
 start.onclick=iniciar;scope.onchange=iniciar;iniciar()
}
