// Generador puro. Cálculos con c de clase, respuestas con las unidades solicitadas.
import * as L from '../comun/luz.js';
export const TIPOS=[['frecuencia','Longitud de onda → frecuencia'],['lambda','Frecuencia → longitud de onda'],['periodo','Periodo y frecuencia'],['medio','Velocidad y longitud de onda en un medio'],['indice','Índice de refracción'],['interpretar','Interpretar un experimento']];
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
const n=x=>x.toLocaleString('es-ES',{useGrouping:'always',maximumFractionDigits:2});
const campo=(nombre,unidad,valor)=>({nombre,unidad,valor});
const fuentes=[['Un láser de diodo', [405,445,520,532,635,650,660]],['Un LED visible',[430,470,500,555,590,625,680]],['Un mando infrarrojo',[850,880,905,940,950]],['Una fuente ultravioleta',[254,280,365]]];
const medios=[['agua',1.33],['vidrio',1.5]];
export function generar(tipo,r=Math.random){
 const [fuente,lambdas]=pick(fuentes,r),lam=pick(lambdas,r),f=L.frecuencia(lam*1e-9)/1e12;
 if(tipo==='frecuencia')return{texto:fuente+' emite a '+lam+' nm. Calcula la frecuencia en THz.',campos:[campo('Frecuencia','THz',f)],pasos:['f = c / λ','λ = '+lam+' · 10⁻⁹ m; 1 THz = 10¹² Hz','f = (3 · 10⁸) / ('+lam+' · 10⁻⁹) / 10¹² ≈ '+n(f)+' THz']};
 if(tipo==='lambda'){const hz=pick([100,125,240,433,600,900,1200,2400,5000],r),val=L.longitudDeOnda(hz*1e6);return{texto:'Un transmisor trabaja a '+hz+' MHz. Calcula la longitud de onda en metros.',campos:[campo('Longitud de onda','m',val)],pasos:['λ = c / f','f = '+hz+' · 10⁶ Hz','λ = 3 · 10⁸ / ('+hz+' · 10⁶) ≈ '+n(val)+' m']}}
 if(tipo==='periodo'){const ff=pick([400,450,500,550,600,650,700,750],r),t=L.periodo(ff*1e12)*1e15;return{texto:'Una radiación tiene una frecuencia de '+ff+' THz. Calcula su periodo en femtosegundos (1 fs = 10⁻¹⁵ s).',campos:[campo('Periodo','fs',t)],pasos:['T = 1 / f','f = '+ff+' · 10¹² Hz','T = 1 / ('+ff+' · 10¹²) · 10¹⁵ ≈ '+n(t)+' fs']}}
 if(tipo==='medio'){const [nom,i]=pick(medios,r),ll=pick([420,480,520,560,610,690],r),v=L.velocidad(i)/1000,l=L.lambdaEnMedio(ll*1e-9,i)*1e9;return{texto:'Luz de '+ll+' nm en el vacío entra en '+nom+' (n = '+L.coma(i)+'). Calcula velocidad y longitud de onda dentro del medio.',campos:[campo('Velocidad','km/s',v),campo('Longitud de onda','nm',l)],pasos:['v = c / n = 300.000 / '+L.coma(i)+' ≈ '+n(v)+' km/s','λ = λ₀ / n = '+ll+' / '+L.coma(i)+' ≈ '+n(l)+' nm','La frecuencia y el color no cambian.']}}
 if(tipo==='indice'){const v=pick([150000,180000,200000,225000,240000,250000],r),i=L.indice(v*1000);return{texto:'Una onda se propaga en un medio transparente a '+n(v)+' km/s. Calcula el índice de refracción.',campos:[campo('Índice de refracción','sin unidad',i)],pasos:['n = c / v','n = 300.000 / '+n(v)+' ≈ '+n(i),'El índice no tiene unidades.']}}
 const preguntas=[
 ['Observas que las crestas se acercan al entrar en vidrio. ¿Qué sucede con la frecuencia?','Se conserva.',['Aumenta.','Disminuye.','Se hace cero.'],'La frecuencia la fija la fuente. En el vidrio cambian la velocidad y la longitud de onda.'],
 ['Duplicas la amplitud de E en el mismo medio. ¿Qué cambia?','La intensidad se cuadruplica; el color no cambia.',['La intensidad se duplica.','La frecuencia se duplica.','El color se vuelve azul.'],'I relativa ∝ A²: 2² = 4.'],
 ['Una fuente pasa de 650 nm a 450 nm en el vacío. ¿Qué observas?','La frecuencia aumenta.',['La frecuencia baja.','No cambia la frecuencia.','La velocidad de la luz aumenta.'],'f = c / λ; al reducir λ aumenta f.'],
 ['Ves E oscilando en una línea fija en la vista frontal. ¿Qué describes?','Polarización lineal.',['Una onda longitudinal.','Ausencia de campo magnético.','Un cambio continuo del plano de polarización.'],'En la polarización lineal el campo eléctrico mantiene una dirección de vibración.'],
 ['Comparas 940 nm con 650 nm. ¿Qué diferencia hay?','940 nm es infrarrojo y 650 nm es visible.',['Ambas son visibles.','940 nm es ultravioleta.','650 nm tiene menor frecuencia.'],'940 nm supera el límite aproximado de 780 nm.']
 ];
 const [texto,correcta,falsas,exp]=pick(preguntas,r),opciones=[...falsas],pos=Math.min(3,Math.floor(r()*4));opciones.splice(pos,0,correcta);return{texto,opciones,correcta:pos,pasos:[exp]};
}
// En castellano, un punto seguido de grupos de tres cifras indica miles.
// Para decimales se prefiere la coma; también admitimos punto si no es ambiguo.
export function parsear(t){
 let s=String(t).trim().replace(/\s/g,'');
 if(s.includes(',')){
  if(s.includes('.')&&!/^[+-]?\d{1,3}(?:\.\d{3})+,\d+(?:e[+-]?\d+)?$/i.test(s))return NaN;
  s=s.replace(/\./g,'').replace(',','.');
 }else if(/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(s)){
  s=s.replace(/\./g,'');
 }
 return s!==''&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN
}
// Tolerancia sobre la magnitud sin truncar: acepta los dos métodos a dos decimales.
export function comprobar(c,t){const x=parsear(t);return Number.isFinite(x)&&Math.abs(x-c.valor)<=.0100000001}
