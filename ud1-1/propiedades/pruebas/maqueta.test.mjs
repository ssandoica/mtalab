import * as O from '../optica.js';
import assert from 'node:assert/strict';
let checks=0;
function near(a,b){assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);checks++;}
for(const rot of [-35,0,35])for(const i of [-65,-40,0,40,65]){
 const a=O.dirDe(rot+270+i).map(x=>-4.03*x),r={origen:a,dir:rot+270+i,lambda:650};
 let t=O.trazar(O.MONTAJES.reflexion('espejo',rot),r);near(t[0].choque.theta_i,Math.abs(i));near(t[0].choque.theta_r,Math.abs(i));
 t=O.trazar(O.MONTAJES.interfaz(1,1.33,rot),r);near(t[0].choque.theta_t,O.snell(1,1.33,Math.abs(i)).theta2);
 const u=O.dirDe(rot+90+i).map(x=>-4.03*x);t=O.trazar(O.MONTAJES.semicilindro(1.5,1,rot),{origen:u,dir:rot+90+i,lambda:650});
 const p=O.angulosMedibles(t).find(c=>Math.hypot(...c.punto)<1e-5);assert.ok(p);near(p.theta_i,Math.abs(i));
}
const p=O.trazarEspectro(O.MONTAJES.prisma(-15),{origen:[-4.03,0],dir:0},[400,450,532,589.3,650,700]);
assert.ok(p.every(x=>x.tramos.some(t=>t.tipo==='refractado'&&t.n===1&&!t.choque)));checks++;
// La interfaz conserva la reflexión débil sin alterar la fracción física.
for(const i of [0,25,40,50,65]){
 const a=O.dirDe(270+i).map(x=>-4.03*x);
 const ts=O.trazar(O.MONTAJES.interfaz(1,1.33,0),{origen:a,dir:270+i,lambda:650},{umbral:.005});
 const t=ts.find(t=>t.tipo==='reflejado'&&t.generacion===1);
 assert.ok(t);near(t.brillo,O.brilloReflejado(1,1.33,i));near(ts[0].choque.theta_r,i);
}
// El abanico ampliado por representación llega a la pantalla en la posición inicial.
const rot0=30-Math.asin(O.nVidrio(589.3)/2)*180/Math.PI;
const ray={origen:[-4.03,0],dir:0};
const main=ts=>ts.filter(t=>t.tipo==='refractado'&&t.n===1&&!t.choque).sort((a,b)=>b.brillo-a.brillo)[0];
const minus=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const centerRay=main(O.trazar(O.MONTAJES.prisma(rot0),{...ray,lambda:589.3},{umbral:.05}));
const theta=O.anguloDe(minus(centerRay.b,centerRay.a)),u=O.dirDe(theta),v=[-u[1],u[0]],center=centerRay.a.map((x,i)=>x+u[i]*2.95);
for(let l=380;l<=780;l+=5){
 const t=main(O.trazar(O.MONTAJES.prisma(rot0),{...ray,lambda:l},{umbral:.05}));assert.ok(t);
 const d=O.dirDe(theta+16*(O.anguloDe(minus(t.b,t.a))-theta)),f=dot(minus(center,t.a),u)/dot(d,u),q=t.a.map((x,i)=>x+d[i]*f);
 assert.ok(Math.abs(dot(minus(q,center),v))<2.85/2-.06);checks++;
}
// El realce cenital no cambia la reflexión ni las longitudes de onda del trazado.
const prismRef=O.trazar(O.MONTAJES.prisma(rot0),{...ray,lambda:589.3},{umbral:.005});
const firstReflect=prismRef.find(t=>t.generacion===1&&t.tipo==='reflejado');
assert.ok(firstReflect);near(firstReflect.brillo,O.brilloReflejado(1,O.nVidrio(589.3),prismRef[0].choque.theta_i));
assert.ok(firstReflect.brillo<main(prismRef).brillo);checks++;
near(O.anguloDe(minus(main(prismRef).b,main(prismRef).a)),theta);
console.log(`maqueta: ${checks} comprobaciones de montajes correctas`);
