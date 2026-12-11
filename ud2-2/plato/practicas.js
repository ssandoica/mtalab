// Retos de aprendizaje del 2.2. Contrato público del plató v6.
// Los umbrales son criterios didácticos, no especificaciones fotométricas.
const single=(q={})=>({ambiente:0,material:'escayola',luminarias:[{id:'clave',tipo:'fresnel',encendida:true,nivel:40,carro:.5,modificador:null,filtro:null,...q},{id:'relleno',encendida:false},{id:'contraluz',encendida:false}],rebotes:[{id:'rebote',activo:false}]});
const two=()=>({ambiente:0,material:'escayola',luminarias:[{id:'clave',tipo:'fresnel',encendida:true,nivel:17,carro:.5,modificador:null,filtro:null},{id:'relleno',tipo:'panel',encendida:true,nivel:50,filtro:null},{id:'contraluz',encendida:false}],rebotes:[{id:'rebote',activo:false}]});
export const RETOS=[
 {id:'suave',titulo:'De luz dura a luz suave',texto:'Observa el rostro con el Fresnel directo. Coloca una seda para aumentar el tamaño aparente de la fuente. Mantén luz suficiente y compara las sombras en Rostro.',inicio:()=>single()},
 {id:'carro',titulo:'Spot y flood',texto:'Partimos del Fresnel en spot. Abre el haz con el carro hasta flood y observa cómo baja el pico y se amplía el haz, sin cambiar dimmer ni distancia.',inicio:()=>single({carro:0})},
 {id:'palas',titulo:'Controla el derrame',texto:'Con el Fresnel directo, cierra las palas para reducir al menos un 30 % la luz directa del fondo respecto a la luz útil en la cara. Conserva al menos 200 lx en el sujeto.',inicio:()=>single()},
 {id:'rebote',titulo:'Ilumina con rebote',texto:'Activa el rebote blanco y orienta la clave para que el reflector aporte luz al sujeto. Obtén al menos 40 lx de rebote (y al menos el 2 % de la luz directa de clave). Observa el efecto en cámara.',inicio:()=>single({carro:1,nivel:100})},
 {id:'medir',titulo:'Practica con el fotómetro',texto:'Mide primero la clave sola y después el relleno solo. Apaga la otra luz antes de registrar cada lectura. Al terminar, vuelve a encender ambas y compara los diafragmas.',inicio:()=>two()},
 {id:'cuatro',titulo:'Consigue 4:1',texto:'Ajusta el dimmer de clave o relleno hasta que la relación entre fuentes K/F sea 4:1 (dos pasos). Ambas luces deben aportar al menos 40 lx. No uses la relación ASC.',inicio:()=>({...two(),luminarias:two().luminarias.map(f=>f.id==='clave'?{...f,nivel:40}:f)})},
 {id:'narrativa',titulo:'Dramático y natural',texto:'Consigue primero 8:1 (tres pasos) y después 2:1 (un paso) entre clave y relleno. Observa los dos resultados en cámara con la misma exposición.',inicio:()=>two()}
];
const lux=(m,id)=>m.iluminancia.porFuente[id]?.sujeto??0;
const foco=(s,id)=>s.luminarias.find(x=>x.id===id);
const activo=(s,id)=>foco(s,id)?.encendida!==false&&foco(s,id)?.nivel>0;
const sinExtras=s=>s.ambiente===0&&!s.luminarias.some(x=>!['clave','relleno'].includes(x.id)&&x.encendida!==false&&x.nivel>0)&&!s.rebotes.some(x=>x.activo);
const soloClave=s=>sinExtras(s)&&activo(s,'clave')&&!activo(s,'relleno');
const fmt=x=>Number.isFinite(x)?x.toLocaleString('es-ES',{maximumFractionDigits:2}):'—';
const rel=(m,n)=>m.relacion.fuentes.estado==='ok'&&Number.isFinite(m.relacion.fuentes.pasos)&&Math.abs(m.relacion.fuentes.pasos-n)<=.1&&lux(m,'clave')>=40&&lux(m,'relleno')>=40;
export function evaluar(id,s,m,base,etapa=0){
 const k=foco(s,'clave'),mk=m.luminarias.clave,K=lux(m,'clave'),F=lux(m,'relleno'),B=lux(m,'rebote');
 const plain=k?.tipo==='fresnel'&&!k.filtro;
 switch(id){
 case 'suave':return {ok:soloClave(s)&&plain&&k.modificador?.tipo==='seda'&&mk.tamanoAparenteDeg>=Math.max(12,base.luminarias.clave.tamanoAparenteDeg*2)&&K>=100,detalle:'Tamaño aparente: '+fmt(mk.tamanoAparenteDeg)+'° · '+fmt(K)+' lx. El tamaño aparente indica la tendencia de suavidad, no mide la penumbra real.'};
 case 'carro':return {ok:soloClave(s)&&plain&&!k.modificador&&k.carro>=.85&&mk.haz.beamDeg>=42&&K>=100&&Math.abs(k.nivel-40)<.01&&Math.abs(mk.distanciaM-base.luminarias.clave.distanciaM)<.05&&mk.haz.picoCd<base.luminarias.clave.haz.picoCd,detalle:'Haz: '+fmt(mk.haz.beamDeg)+'° · pico: '+fmt(mk.haz.picoCd)+' cd. Conserva el dimmer al 40 % y la distancia inicial.'};
 case 'palas':{const original=base.derrame.fondo.maxLx/lux(base,'clave'),ratio=K>0?m.derrame.fondo.maxLx/K:Infinity;return {ok:soloClave(s)&&plain&&!k.modificador&&Object.values(k.palas||{}).some(x=>x<80)&&K>=200&&ratio<=original*.7,detalle:'Derrame directo máximo muestreado / luz útil: '+fmt(ratio*100)+' % · objetivo ≤ '+fmt(original*70)+' % · cara '+fmt(K)+' lx.'}}
 case 'rebote':return {ok:plain&&activo(s,'clave')&&!activo(s,'relleno')&&!s.luminarias.some(x=>!['clave','relleno'].includes(x.id)&&x.encendida!==false&&x.nivel>0)&&s.ambiente===0&&s.rebotes.some(x=>x.activo&&x.tipo==='blanco')&&K>=100&&B>=40&&B>=.02*K,detalle:'Rebote: '+fmt(B)+' lx · clave directa: '+fmt(K)+' lx.'};
 case 'medir':return {ok:sinExtras(s)&&(etapa===0?activo(s,'clave')&&!activo(s,'relleno')&&K>=40:etapa===1?activo(s,'relleno')&&!activo(s,'clave')&&F>=40:activo(s,'clave')&&activo(s,'relleno')&&K>=40&&F>=40),detalle:etapa===0?'Registra clave sola: '+fmt(K)+' lx.':etapa===1?'Registra relleno solo: '+fmt(F)+' lx.':'Enciende ambas luces.'};
 case 'cuatro':case 'narrativa':{const n=id==='cuatro'?2:etapa===0?3:1;return {ok:sinExtras(s)&&activo(s,'clave')&&activo(s,'relleno')&&rel(m,n),detalle:'K/F: '+fmt(m.relacion.fuentes.valor)+':1 · '+fmt(m.relacion.fuentes.pasos)+' pasos. Objetivo '+2**n+':1 ('+n+' pasos). Clave '+fmt(K)+' lx, relleno '+fmt(F)+' lx.'}}
 default:return {ok:false,detalle:'Reto desconocido.'};
 }
}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
export function montarPracticas(host,ctl){
 let vivo=true,gen=0,actual=null,base=null,etapa=0,completo=false,ocupado=false,registro=[],hechos=new Set();
 const box=el('details',null,'panel reto-panel'),summary=el('summary','Práctica guiada · 7 retos'),body=el('div'),select=el('select'),info=el('p'),estado=el('p',null,'feedback'),actions=el('div',null,'row');
 estado.setAttribute('aria-live','polite');const op=el('option','Exploración libre');op.value='';select.append(op);for(const r of RETOS){const o=el('option',r.titulo);o.value=r.id;select.append(o)}
 const comprobar=el('button','Comprobar reto','btn primary'),reiniciar=el('button','Reiniciar reto','btn'),libre=el('button','Exploración libre','btn');actions.append(comprobar,reiniciar,libre);body.append(select,info,actions,estado);box.append(summary,body);host.replaceChildren(box);
 const disponible=()=>!ctl.cargando()&&!!ctl.getState().geometria;
 function botones(){comprobar.disabled=!actual||ocupado||completo||!disponible();reiniciar.disabled=!actual||ocupado}
 function refrescar(s,m){if(!vivo)return;botones();if(actual&&!ocupado&&!completo&&base&&disponible()){const r=evaluar(actual.id,s,m,base,etapa);estado.textContent=r.detalle}}
 async function iniciar(id){const token=++gen;actual=RETOS.find(r=>r.id===id)||null;select.value=actual?.id||'';base=null;etapa=0;registro=[];completo=false;ocupado=!!actual;info.textContent=actual?.texto||'Explora libremente. Selecciona un reto para cargar su configuración inicial.';estado.textContent=actual?'Preparando el plató…':'';botones();if(!actual)return;
 try{ctl.reset();await ctl.listo();if(!vivo||token!==gen)return;if(!disponible())throw Error('El modelo no está disponible.');ctl.setState(actual.inicio());await ctl.listo();if(!vivo||token!==gen)return;if(!disponible())throw Error('El modelo no está disponible.');base=ctl.getMetrics();ocupado=false;refrescar(ctl.getState(),base)}
 catch(e){if(vivo&&token===gen){ocupado=false;estado.textContent='No se ha podido preparar el reto: '+e.message;comprobar.disabled=true;reiniciar.disabled=false}}
 }
 comprobar.onclick=()=>{if(!actual||!base||ocupado||!disponible())return;const s=ctl.getState(),m=ctl.getMetrics(),r=evaluar(actual.id,s,m,base,etapa);if(!r.ok){estado.textContent='Aún no. '+r.detalle;return}
 if(actual.id==='medir'&&etapa<2){const id=etapa===0?'clave':'relleno',E=lux(m,id);registro.push(id+': '+fmt(E)+' lx · '+ctl.lecturaF(E).texto);etapa++;estado.textContent=registro.join(' | ')+' · '+(etapa===1?'Ahora mide el relleno solo.':'Ahora enciende ambas luces.');return}
 if(actual.id==='narrativa'&&etapa===0){etapa=1;estado.textContent='8:1 conseguido. Ahora busca 2:1 sin cambiar exposición.';return}
 completo=true;hechos.add(actual.id);summary.textContent='Práctica guiada · '+hechos.size+' / 7 retos';estado.textContent='Reto completado. '+registro.join(' | ')+' '+r.detalle;botones();
 };
 select.onchange=()=>iniciar(select.value);reiniciar.onclick=()=>iniciar(actual?.id);libre.onclick=()=>iniciar('');ctl.on('change',refrescar);iniciar('');
 return ()=>{vivo=false;gen++;ctl.off('change',refrescar);host.replaceChildren()};
}
