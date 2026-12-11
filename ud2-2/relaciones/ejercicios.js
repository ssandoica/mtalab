// Modelo de ejercicios sin DOM. Generador de pasos enteros; ejemplos originales en JSON.
export function parseNumero(valor){
 let s=String(valor).trim().replace(/\s/g,'');if(!s)return NaN;
 if(s.includes(',')){if(s.includes('.')&&!/^[+-]?[1-9]\d{0,2}(?:\.\d{3})+,\d+$/.test(s))return NaN;s=s.replace(/\./g,'').replace(',','.')}
 else if(/^[+-]?[1-9]\d{0,2}(?:\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)?Number(s):NaN;
}
export function parseRespuesta(valor,campo){
 let s=String(valor).trim();
 if(campo.formato==='n:1'&&s.includes(':')){const p=s.split(':');if(p.length!==2||parseNumero(p[1])!==1)return NaN;s=p[0]}
 // Los pasos del temario son pequeños: 1.585 es un decimal, no 1585 pasos.
 if(campo.formato!=='n:1'&&/^[+-]?\d+\.\d+$/.test(s))return Number(s);
 return parseNumero(s);
}
export function correcta(valor,campo){const n=parseRespuesta(valor,campo),[lo,hi]=campo.aceptar||[campo.valor,campo.valor];return Number.isFinite(n)&&n>=lo-1e-9&&n<=hi+1e-9}
const campo=(nombre,valor,formato)=>({nombre,valor,formato,aceptar:[valor,valor]});
export const TIPOS=[['pasos','De pasos a relación'],['inversa','De relación a pasos'],['lux','Medidas del fotómetro'],['asc','Método ASC']];
export function generar(tipo='pasos',rng=Math.random){
 const pick=a=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
 const n=pick([1,2,3,4]),r=2**n,F=pick([25,50,100,125,200,250,400,500]),K=F*r;
 const paso=(titulo,texto)=>({titulo,texto});
 const base={id:'nuevo',tipo,pista:'Distingue relación entre fuentes y contraste total.',niveles:[{nivel:4,nombre:'Solo',pasosVisibles:0}]};
 if(tipo==='pasos')return {...base,enunciado:'La clave está '+n+' '+(n===1?'paso':'pasos')+' por encima del relleno. ¿Qué relación K/F hay?',pasos:[paso('Fórmula','Relación = 2^Δ : 1'),paso('Sustituir','2^'+n+' = '+r)],resultado:r+':1',respuestas:[campo('Relación K/F',r,'n:1')]};
 if(tipo==='inversa')return {...base,enunciado:'La relación entre la clave y el relleno es '+r+':1. ¿Cuántos pasos separan las dos fuentes?',pasos:[paso('Fórmula','Δ = log₂(Relación)'),paso('Sustituir','Δ = log₂('+r+') = '+n+' porque 2^'+n+' = '+r)],resultado:n+' pasos',respuestas:[campo('Pasos',n,'numero')]};
 if(tipo==='lux')return {...base,enunciado:'Con cada fuente medida por separado: clave '+K+' lux, relleno '+F+' lux. Calcula K/F y la diferencia de pasos.',pasos:[paso('Dividir','K/F = '+K+' / '+F+' = '+r),paso('Pasos','Δ = log₂('+r+') = '+n)],resultado:r+':1 · '+n+' pasos',respuestas:[campo('Relación K/F',r,'n:1'),campo('Pasos',n,'numero')]};
 if(tipo==='asc'){const A=pick([0,25,50]),R=F+A,C=(r-1)*R,L=C+R;return {...base,enunciado:'Clave '+C+' lux; relleno '+F+' lux; ambiente '+A+' lux. El relleno y el ambiente llegan por igual a ambos lados; la clave solo al iluminado. Calcula la relación ASC y los pasos de contraste total (no entre fuentes).',pasos:[paso('Lado iluminado y sombra','Luz = '+C+' + '+F+' + '+A+' = '+L+' lx; sombra = '+F+' + '+A+' = '+R+' lx'),paso('Relación ASC','('+C+' + '+F+' + '+A+') / ('+F+' + '+A+') = '+r),paso('Pasos de contraste','Δ = log₂('+r+') = '+n)],resultado:r+':1 · '+n+' pasos de contraste total',respuestas:[campo('Relación ASC',r,'n:1'),campo('Pasos de contraste',n,'numero')]}}
 throw new RangeError('Tipo de ejercicio desconocido');
}
