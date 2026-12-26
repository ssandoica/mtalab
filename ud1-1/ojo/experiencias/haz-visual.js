// Transformación exclusivamente gráfica del tramo exterior del haz.
// Dentro del ojo no se cambia ninguna coordenada del motor.
export function distanciaDibujo(d){
 return d===Infinity?28:12+16*Math.log(d/100)/Math.log(6000/100);
}
export function origenDibujo(haz, d){
 if(!haz.origen)return null;
 const z=-distanciaDibujo(d);
 return [z,haz.origen[1]!==0?4.2:0];
}
export function puntosDibujo(rayo,haz,d){
 const interiores=rayo.puntos.slice(1);
 if(!interiores.length)return [];
 if(haz.origen)return [origenDibujo(haz,d),...interiores];
 const [z,y]=interiores[0],[dz,dy]=haz.direccion,exterior=-distanciaDibujo(d);
 return [[exterior,y+(exterior-z)*dy/dz],...interiores];
}
export function hacesVisibles(haz, mostrarPunta=false){
 return haz.haces.filter(h=>h.id==='eje'||mostrarPunta);
}
