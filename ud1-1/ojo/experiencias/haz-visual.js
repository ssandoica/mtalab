import {GLOBO,piezas,enfoque} from '../fisica.js';

// Transformación exclusivamente gráfica del tramo exterior del haz.
// Dentro del ojo no se cambia ninguna coordenada del motor.
export function distanciaDibujo(d,compacta=false){
 return compacta?(d===Infinity?25:5+17*Math.log(d/100)/Math.log(6000/100)):d===Infinity?45:8+33*Math.log(d/100)/Math.log(6000/100);
}
export function origenDibujo(haz, d, compacta=false){
 if(!haz.origen)return null;
 const z=-distanciaDibujo(d,compacta);
 return [z,haz.origen[1]!==0?4.2:0];
}
export function puntosDibujo(rayo,haz,d,compacta=false){
 const interiores=rayo.puntos.slice(1);
 if(!interiores.length)return [];
 if(haz.origen)return [origenDibujo(haz,d,compacta),...interiores];
 const [z,y]=interiores[0],[dz,dy]=haz.direccion,exterior=-distanciaDibujo(d,compacta);
 return [[exterior,y+(exterior-z)*dy/dz],...interiores];
}
export function hacesVisibles(haz, mostrarPunta=false){
 return haz.haces.filter(h=>h.id==='eje'||mostrarPunta);
}


// Volumen fijo en coordenadas anatómicas [radial, profundidad, eje óptico].
// Incluye todo el recorrido visual del objeto, el globo, el nervio y el foco
// más retrasado del selector (10 cm sin acomodar), con margen. No cambia con A, d ni Ø.
const nervio=piezas(0,4).nervioOptico;
const radial=GLOBO.escleraExt+1;
const final=Math.max(GLOBO.polo,...nervio.puntos.map(p=>p[2]+nervio.radio),enfoque(100,0,4).zFoco)+1;
const limites=compacta=>Object.freeze({
 min:Object.freeze([-radial,-radial,-distanciaDibujo(Infinity,compacta)-1]),
 max:Object.freeze([radial,radial,final])
});
export const LIMITES_ACOMODACION=limites(false);
export const LIMITES_ACOMODACION_COMPACTA=limites(true);
