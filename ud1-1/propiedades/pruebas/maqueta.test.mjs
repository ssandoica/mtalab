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
console.log(`maqueta: ${checks} comprobaciones de montajes correctas`);
