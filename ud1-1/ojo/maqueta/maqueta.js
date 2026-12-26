import {crearVistaAnatomia} from '../vista-anatomia.js';
import {IDS,PADRE,focoVisual} from '../geometria.js';
import {acomodacionPara} from '../fisica.js';
const $=s=>document.querySelector(s);
const partes={
 cornea:['Córnea','La luz entra por esta superficie transparente y cambia de dirección.','#c2e6ee'],
 esclerotica:['Esclerótica','La cubierta blanca protege y mantiene la forma del ojo.','#f1e4d3'],
 iris:['Iris','Regula la abertura por donde entra la luz.','#8e996a'],
 pupila:['Pupila','Es el hueco del iris, no una pieza sólida. Su diámetro regula la entrada de luz.','#14191e'],
 cristalino:['Cristalino','Cambia de forma para enfocar los objetos a distintas distancias.','#e6d3ac'],
 musculoCiliar:['Músculo ciliar','Al contraerse permite que el cristalino se redondee para enfocar de cerca.','#a45a4d'],
 fibrasZonulares:['Fibras zonulares','Unen el músculo ciliar con el cristalino. Se tensan al enfocar lejos y se relajan al enfocar cerca.','#e4bf93'],
 humorVitreo:['Humor vítreo','Sustancia transparente que rellena gran parte del interior del ojo.','#9accdb'],
 retina:['Retina','Recibe la luz y la transforma en señales nerviosas.','#d17f52'],
 fovea:['Fóvea','Zona central de la retina donde se consigue mayor detalle visual.','#93432d'],
 nervioOptico:['Nervio óptico','Conduce las señales visuales hacia el cerebro.','#e1b09a']
};
let st={vista:'completo',despiece:.75,seleccion:null,aislada:false,extraidas:{},A:0,diametroPupila:4,distancia:Infinity,rayos:false,herramienta:'orbitar'};
const lista=$('#lista');
for(const id of IDS){const [nombre,,color]=partes[id],b=document.createElement('button');b.dataset.id=id;b.setAttribute('aria-pressed','false');const punto=document.createElement('span');punto.className='dot';punto.style.background=color;b.append(punto,document.createTextNode(nombre));b.onclick=()=>seleccionar(id);lista.append(b)}
const vista=crearVistaAnatomia($('#ojo'),{onSeleccion:seleccionar,onExtraer:(id,mm)=>update({extraidas:{...st.extraidas,[id]:mm},rayos:false})});
function seleccionar(id){update({seleccion:id})}
function update(cambio={}){
 st={...st,...cambio};vista.actualizar(st);
 for(const b of document.querySelectorAll('[data-vista]'))b.setAttribute('aria-pressed',String(st.vista===b.dataset.vista));
 for(const b of lista.querySelectorAll('button'))b.setAttribute('aria-pressed',String(st.seleccion===b.dataset.id));
 $('#vista-label').textContent=st.aislada?'Pieza aislada · '+partes[st.seleccion][0]:({completo:'Ojo derecho · vista externa',corte:'Corte longitudinal',despiece:'Despiece anatómico'})[st.vista];
 const info=partes[st.seleccion];$('#nombre').textContent=info?.[0]||'Selecciona una estructura';$('#descripcion').textContent=info?.[1]||'Pulsa sobre el modelo o elige una pieza para observarla por separado.';
 const padre=PADRE[st.seleccion]||st.seleccion,extraida=Math.abs(st.extraidas[padre]||0)>.01;
 $('#extraer').disabled=!info||!!PADRE[st.seleccion];$('#extraer').textContent=extraida?'Recolocar':'Extraer';$('#aislar').disabled=!info;$('#aislar').textContent=st.aislada?'Mostrar todas':'Aislar';
 $('#separacion-label').hidden=st.vista!=='despiece';$('#separacion').value=st.despiece;
 $('#arrastrar').setAttribute('aria-pressed',String(st.herramienta==='extraer'));$('#rayos').setAttribute('aria-pressed',String(st.rayos));$('#acomodacion').value=st.A;$('#diametro').value=st.diametroPupila;$('#diametro-lectura').value=st.diametroPupila.toFixed(1).replace('.',',')+' mm';$('#distancia').value=String(st.distancia);
 const f=focoVisual(st.distancia,st.A,st.diametroPupila);
 $('#enfoque').value=st.rayos?({retina:'La luz converge sobre la retina.',detras:'La luz no llega a converger sobre la retina: su foco quedaría detrás.',delante:'La luz converge antes de llegar a la retina.'})[f.tipo]:'';
}
for(const b of document.querySelectorAll('[data-vista]'))b.onclick=()=>update({vista:b.dataset.vista,aislada:false,rayos:b.dataset.vista==='corte'&&st.rayos});
$('#extraer').onclick=()=>{const id=st.seleccion;update({extraidas:{...st.extraidas,[id]:Math.abs(st.extraidas[id]||0)>.01?0:(['cornea','iris','cristalino'].includes(id)?-22:22)},aislada:false,rayos:false});vista.ajustarVista()};
$('#aislar').onclick=()=>update({aislada:!st.aislada,rayos:false});
$('#montar').onclick=()=>{update({extraidas:{},vista:'completo',aislada:false,rayos:false,herramienta:'orbitar'});vista.ajustarVista()};
$('#arrastrar').onclick=()=>update({herramienta:st.herramienta==='extraer'?'orbitar':'extraer'});
$('#reset-camera').onclick=()=>vista.ajustarVista();
$('#separacion').oninput=e=>update({despiece:Number(e.target.value)});
$('#acomodacion').oninput=e=>update({A:Number(e.target.value)});
$('#diametro').oninput=e=>update({diametroPupila:Number(e.target.value)});
$('#distancia').onchange=e=>update({distancia:Number(e.target.value)});
$('#rayos').onclick=()=>update(st.rayos?{rayos:false}:{vista:'corte',aislada:false,extraidas:{},rayos:true});
$('#enfocar').onclick=()=>update({A:acomodacionPara(st.distancia).A});
window.__ojoMaqueta={getState:()=>({...st,extraidas:{...st.extraidas}}),getScreenPositions:vista.getScreenPositions,getRenderCount:vista.getRenderCount};
window.addEventListener('pagehide',e=>{if(!e.persisted){vista.desmontar();delete window.__ojoMaqueta}});
update();
