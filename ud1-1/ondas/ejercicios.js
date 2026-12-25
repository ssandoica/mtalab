// Generador puro del 01 básico. Cálculos con c = 300.000 km/s (3·10⁸ m/s).
import * as L from '../comun/luz.js';
export const TIPOS=[['frecuencia','Longitud de onda → frecuencia'],['lambda','Frecuencia → longitud de onda'],['unidades','Conversión de unidades'],['interpretar','Interpretar un experimento']];
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
const n=x=>x.toLocaleString('es-ES',{useGrouping:'always',maximumFractionDigits:2});
const campo=(nombre,unidad,valor,exacto=false)=>({nombre,unidad,valor,exacto});
const fuentes=[['Un láser de diodo',[405,445,520,532,635,650,660]],['Un LED visible',[430,470,500,555,590,625,680]],['Un mando infrarrojo',[850,880,905,940,950]],['Una fuente ultravioleta',[254,280,365]]];
const cient=x=>L.cientifica(x,9);
export function generar(tipo,r=Math.random){
 if(tipo==='frecuencia'){
  const [fuente,lambdas]=pick(fuentes,r),lam=pick(lambdas,r),f=L.frecuencia(lam*1e-9)/1e12;
  return{texto:fuente+' emite a '+lam+' nm. Calcula la frecuencia en THz.',campos:[campo('Frecuencia','THz',f)],pasos:['f = c / λ','λ = '+lam+' · 10⁻⁹ m; 1 THz = 10¹² Hz','f = (3 · 10⁸ m/s) / ('+lam+' · 10⁻⁹ m) ≈ '+L.cientifica(f*1e12,9)+' Hz','f ≈ '+n(f)+' THz']};
 }
 if(tipo==='lambda'){
  const f=pick([320,400,450,500,550,600,650,700,750,1000],r),val=L.longitudDeOnda(f*1e12)*1e9;
  return{texto:'Una radiación tiene una frecuencia de '+f+' THz. Calcula su longitud de onda en nanómetros.',campos:[campo('Longitud de onda','nm',val)],pasos:['λ = c / f','f = '+f+' · 10¹² Hz; 1 nm = 10⁻⁹ m','λ = (3 · 10⁸ m/s) / ('+f+' · 10¹² Hz) ≈ '+L.cientifica(val*1e-9,9)+' m','λ ≈ '+n(val)+' nm']};
 }
 if(tipo==='unidades'){
  const direccion=pick(['nm-m','m-nm','thz-hz','hz-thz'],r);
  if(direccion==='nm-m'||direccion==='m-nm'){
   const nm=pick([254,380,405,450,470,532,590,650,780,940],r),m=nm*1e-9,ida=direccion==='nm-m';
   return{texto:ida?'Expresa '+n(nm)+' nm en metros.':'Expresa '+cient(m)+' m en nanómetros.',campos:[campo('Longitud de onda',ida?'m':'nm',ida?m:nm,true)],pasos:['1 nm = 10⁻⁹ m',ida?nm+' × 10⁻⁹ m = '+cient(m)+' m':cient(m)+' m ÷ 10⁻⁹ m/nm = '+n(nm)+' nm']};
  }
  const thz=pick([320,400,470,500,532,600,750],r),hz=thz*1e12,ida=direccion==='thz-hz';
  return{texto:ida?'Expresa '+n(thz)+' THz en hercios.':'Expresa '+cient(hz)+' Hz en terahercios.',campos:[campo('Frecuencia',ida?'Hz':'THz',ida?hz:thz,true)],pasos:['1 THz = 10¹² Hz',ida?n(thz)+' × 10¹² Hz = '+cient(hz)+' Hz':cient(hz)+' Hz ÷ 10¹² Hz/THz = '+n(thz)+' THz']};
 }
 if(tipo!=='interpretar')throw new RangeError('Tipo de ejercicio no disponible en el 01');
 const preguntas=[
 ['¿Cómo vibran los campos eléctrico y magnético respecto a la dirección en que avanza la luz?','Perpendicularmente a la dirección de propagación.',['En la misma dirección de propagación.','El campo eléctrico vibra, pero el magnético no.','La luz solo tiene campo eléctrico.'],'La luz es transversal: ambos campos son perpendiculares entre sí y a la propagación.'],
 ['Duplicas la amplitud sin cambiar la longitud de onda. ¿Qué cambia?','La intensidad se cuadruplica; el color no cambia.',['La intensidad se duplica.','La frecuencia se duplica.','El color se vuelve azul.'],'I relativa ∝ A²: 2² = 4.'],
 ['Una fuente pasa de 650 nm a 450 nm en el vacío. ¿Qué ocurre con la frecuencia?','Aumenta.',['Disminuye.','No cambia.','Se hace cero.'],'f = c / λ; al reducir λ aumenta f.'],
 ['¿Qué representa la longitud de onda?','La distancia entre dos crestas consecutivas.',['La altura de una cresta.','La cantidad de oscilaciones por segundo.','El tiempo que dura una oscilación.'],'La longitud de onda se mide como una distancia.'],
 ['Comparas 940 nm con 650 nm. ¿Qué diferencia hay?','940 nm es infrarrojo y 650 nm es visible.',['Ambas son visibles.','940 nm es ultravioleta.','650 nm tiene menor frecuencia.'],'940 nm supera el límite aproximado de 780 nm.'],
 ['¿Qué color corresponde a 470 nm?','Azul.',['Rojo.','Verde.','Naranja.'],'470 nm está en la zona azul del espectro visible.'],
 ['Una señal wifi tiene una frecuencia de 2,4 GHz. ¿Es una onda electromagnética?','Sí, aunque no sea visible.',['No, porque no tiene color.','Sí, y es luz roja.','No, es una onda sonora.'],'Las microondas también son ondas electromagnéticas; el ojo solo detecta una pequeña zona del espectro.']
 ];
 const [texto,correcta,falsas,exp]=pick(preguntas,r),opciones=[...falsas],pos=Math.min(3,Math.floor(r()*4));opciones.splice(pos,0,correcta);return{texto,opciones,correcta:pos,pasos:[exp]};
}
// Punto seguido de grupos de tres cifras = miles en entradas ordinarias.
// Acepta coma decimal y notación científica con e, ·10^ o exponentes superíndice.
const SUPER={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','⁺':'+'};
export function parsear(t){
 let s=String(t).trim().replace(/\s/g,'').replace(/−/g,'-');
 s=s.replace(/[·×*]10\^?([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)$/,(_,x)=>'e'+[...x].map(c=>SUPER[c]).join('')).replace(/[·×*]10\^([+-]?\d+)$/,'e$1');
 if(s.includes(',')){
  if(s.includes('.')&&!/^[+-]?\d{1,3}(?:\.\d{3})+,\d+(?:e[+-]?\d+)?$/i.test(s))return NaN;
  s=s.replace(/\./g,'').replace(',','.');
 }else if(/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(s)){
  s=s.replace(/\./g,'');
 }
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s))return NaN;
 const x=Number(s);return Number.isFinite(x)?x:NaN;
}
// Hasta que se decida el criterio del 1.1, admite valor exacto, redondeo o truncado final.
// Las conversiones son exactas: 0 m no es una conversión válida de una λ expresada en nm.
export function comprobar(c,t){
 const x=parsear(t),v=c.valor;
 if(!Number.isFinite(x)||!Number.isFinite(v))return false;
 const coincide=y=>Math.abs(x-y)<=Math.max(Math.abs(y)*1e-12,1e-300);
 if(c.exacto)return coincide(v);
 const q=v*100,ajuste=Math.abs(q-Math.round(q))<1e-8?Math.round(q):q;
 return coincide(v)||coincide(Math.round(ajuste)/100)||coincide(Math.trunc(ajuste)/100);
}
