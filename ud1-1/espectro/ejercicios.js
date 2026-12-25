// MTA LAB · Generación de ejercicios de interpretación de espectros.
// Se reutiliza el módulo físico del banco, sin duplicar longitudes de onda.
export const TIPOS=[['clasificar','Distinguir los tres tipos'],['emparejar','Emparejar emisión y absorción'],['identificar','Identificar un gas por su patrón'],['fuentes','Comparar fuentes luminosas']];
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function barajar(a,r){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.min(i,Math.floor(r()*(i+1)));[b[i],b[j]]=[b[j],b[i]]}return b}
const letras='ABCD';
export function muestrear(f){const a=Array.from({length:800},(_,i)=>Math.max(0,f(380+(i+.5)/2)));const max=Math.max(...a)||1;return a.map(v=>v/max)}
function patron(nombre,f,descripcion,realce=false){return{nombre,datos:muestrear(f),descripcion,realce}}
function gasDescripcion(D,g,abs=false){const n=D.GASES[g].lineas.length;return (abs?'Espectro continuo con ':'Fondo negro con ')+(n>2?'varias líneas '+(abs?'oscuras':'luminosas'):'dos líneas muy próximas '+(abs?'oscuras':'luminosas'));}
const textoTipos={continuo:'Continuo',emision:'Emisión',absorcion:'Absorción'};
export function generar(tipo,D,r=Math.random){
 const p=(exp,g='hidrogeno',nombre='')=>patron(nombre,D.experimento(exp,g),exp==='continuo'?'Banda continua de longitudes de onda sin interrupciones':gasDescripcion(D,g,exp==='absorcion'),exp!=='continuo');
 if(tipo==='clasificar'){
  const exp=pick(['continuo','emision','absorcion'],r),gas=exp==='emision'?pick(['hidrogeno','mercurio'],r):'hidrogeno',op=barajar(['Continuo','Emisión','Absorción','No llega luz al detector'],r);
  const pasos={continuo:['Observa que hay luz a lo largo de toda la banda de longitudes de onda.','No hay líneas oscuras ni líneas luminosas aisladas.','Es un espectro continuo.'],emision:['Observa el fondo negro.','Solo hay luz en determinadas longitudes de onda.','Es un espectro de emisión.'],absorcion:['Observa el espectro continuo de fondo.','Las franjas oscuras indican la absorción de radiación de determinadas longitudes de onda.','Es un espectro de absorción.']};
  return{texto:'Observa el espectro obtenido. ¿De qué tipo es?',patrones:[p(exp,gas)],opciones:op,correcta:op.indexOf(textoTipos[exp]),pasos:pasos[exp]};
 }
 if(tipo==='emparejar'){
  const gas=pick(['hidrogeno','sodio'],r),otro=gas==='hidrogeno'?'sodio':'hidrogeno';
  const candidatos=barajar([{id:'ok',p:p('absorcion',gas)},{id:'otro',p:p('absorcion',otro)},{id:'cont',p:p('continuo')},{id:'em',p:p('emision',gas)}],r);
  return{texto:'¿Qué banda de absorción corresponde al patrón de emisión de referencia?',patrones:[p('emision',gas,'Emisión de referencia'),...candidatos.map((x,i)=>({...x.p,nombre:'Opción '+letras[i]}))],opciones:candidatos.map((_,i)=>'Opción '+letras[i]),correcta:candidatos.findIndex(x=>x.id==='ok'),pasos:['Localiza las longitudes de onda de las líneas luminosas de la referencia en el eje (nm).','Busca un espectro continuo con líneas oscuras en esas mismas longitudes de onda.','La opción '+letras[candidatos.findIndex(x=>x.id==='ok')]+' coincide con el patrón comparado.']};
 }
 if(tipo==='identificar'){
  const gs=['hidrogeno','sodio','mercurio'],gas=pick(gs,r),refs=barajar(gs,r);
  const op=barajar([...gs.map(g=>D.GASES[g].nombre),'Ninguna de las referencias'],r);
  return{texto:'Un gas desconocido emite esta luz. Compárala con las tres referencias: ¿qué gas es?',patrones:[p('emision',gas,'Gas desconocido'),...refs.map(g=>p('emision',g,D.GASES[g].nombre))],opciones:op,correcta:op.indexOf(D.GASES[gas].nombre),pasos:['No necesitas memorizar longitudes de onda.','Compara la cantidad de líneas y sus longitudes de onda en la escala.','El patrón coincide con la referencia de '+D.GASES[gas].nombre+'.']};
 }
 const casos=[
  {ids:['tungsteno','lps'],ok:'lps',preg:'¿Cuál concentra la luz en una región muy estrecha del espectro?',exp:'El LPS concentra la emisión cerca de 589 nm; el tungsteno presenta una banda continua.'},
  {ids:['tungsteno','fluorescente'],ok:'tungsteno',preg:'¿Cuál presenta una banda continua, sin los picos del otro modelo?',exp:'El filamento de tungsteno presenta un continuo; el fluorescente tiene picos y bandas.'},
  {ids:['ledBlanco','ledRGB'],ok:'ledRGB',preg:'¿Cuál muestra tres bandas de longitudes de onda más claramente separadas?',exp:'En este modelo, el LED RGB tiene tres bandas centradas cerca de 465, 525 y 625 nm; el blanco combina un pico cerca de 450 nm y una banda más ancha.'},
  {ids:['lps','hps'],ok:'hps',preg:'¿Cuál presenta una banda de emisión de sodio más ancha?',exp:'En el modelo HPS, la emisión ocupa una región más amplia que en el LPS.'},
  {ids:['halogena','mercurio'],ok:'mercurio',preg:'¿Cuál presenta líneas luminosas más claramente separadas?',exp:'La descarga de mercurio emite líneas destacadas; el filamento halógeno presenta un espectro continuo.'}
 ];
 const c=pick(casos,r),ids=barajar(c.ids,r);
 const desc={tungsteno:'Banda continua con intensidad creciente hacia las longitudes de onda mayores',lps:'Emisión concentrada cerca de 589 nm',fluorescente:'Picos sobre varias bandas',ledBlanco:'Pico cerca de 450 nm y banda ancha centrada cerca de 555 nm',ledRGB:'Tres bandas separadas cerca de 465, 525 y 625 nm',hps:'Banda ancha alrededor de 589 nm',halogena:'Banda continua',mercurio:'Varias líneas separadas'};
 return{texto:'Compara los dos patrones en la misma escala. '+c.preg,patrones:ids.map((g,i)=>patron(letras[i]+' · '+D.FUENTES[g].nombre,D.FUENTES[g].f,desc[g])),opciones:ids.map((g,i)=>letras[i]+' · '+D.FUENTES[g].nombre),correcta:ids.indexOf(c.ok),pasos:['Fíjate en la forma de cada banda, no en el brillo total.','Compara los intervalos de longitudes de onda con mayor emisión.',' '+c.exp]};
}
export function comprobar(e,r){return Number.isInteger(r)&&r>=0&&r<e.opciones.length&&r===e.correcta}
