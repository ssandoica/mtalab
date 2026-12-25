// node ud1-1/propiedades/pruebas/polarizacion-acabado.test.mjs
import assert from 'node:assert/strict';
import { geometriaCamara, anguloDesdePunto, ANCHO, ALTO } from '../polarizacion/esquema-camara.js';
import { geometriaMesa } from '../polarizacion/vista-superpuestos.js';
let n=0;const ok=(x,m)=>{assert.ok(x,m);n++};const cerca=(a,b)=>ok(Math.abs(a-b)<1e-8,a+' != '+b);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],resta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
for(const medio of ['agua','vidrio'])for(let a=0;a<=75;a+=.5){
 const g=geometriaCamara(medio,a),r=resta(g.camara,g.p),i=resta(g.incidente,g.p);
 cerca(Math.hypot(...r),g.radio);cerca(Math.hypot(...i),g.radio);
 cerca(dot(r,g.normal),dot(i,g.normal));cerca(dot(r,g.tangente),-dot(i,g.tangente));
 cerca(dot(g.normal,g.tangente),0);
 cerca(anguloDesdePunto(medio,...g.camara),a);
 ok(g.camara[0]>=0&&g.camara[0]<=ANCHO&&g.camara[1]>=0&&g.camara[1]<=ALTO);
 ok(g.incidente[0]>=0&&g.incidente[0]<=ANCHO&&g.incidente[1]>=0&&g.incidente[1]<=ALTO);
}
for(const medio of ['agua','vidrio']){const g=geometriaCamara(medio,0);ok(anguloDesdePunto(medio,...g.p)===null);cerca(anguloDesdePunto(medio,...g.punto(200,0)),75);cerca(anguloDesdePunto(medio,...g.punto(-100,100)),0)}
for(const [w,h] of [[900,535],[650,380],[390,330],[320,330]]){
 const {r,A,B}=geometriaMesa(w,h);ok(r>0);cerca(A[1],B[1]);ok(A[0]-r>=0&&B[0]+r<=w);ok(A[1]-r>=0&&A[1]+r<=h);ok(B[0]-A[0]<2*r);cerca((A[0]+B[0])/2,w/2)
}

// Rayo refractado y ángulo de 90° en Brewster.
import { anguloBrewster } from '../polarizacion.js';
for (const medio of ['agua','vidrio']) {
  const B = anguloBrewster(medio), g = geometriaCamara(medio, B), n = medio === 'agua' ? 1.33 : 1.5;
  cerca(g.anguloReflejadoRefractado, 90, 1e-9); cerca(Math.sin(B*Math.PI/180), n*Math.sin(g.thetaT*Math.PI/180), 1e-12);
  const r = resta(g.camara, g.p), t = resta(g.refractado, g.p), cos = (r[0]*t[0]+r[1]*t[1])/Math.hypot(...r)/Math.hypot(...t);
  ok(Math.abs(cos) < 1e-9, 'en el dibujo, reflejado ⟂ refractado ' + medio);
  for (let a = 1; a <= 75; a += 2) { const q = geometriaCamara(medio, a); ok(q.refractado[0] >= 0 && q.refractado[0] <= ANCHO && q.refractado[1] >= 0 && q.refractado[1] <= ALTO, 'refractado dentro del lienzo ' + medio + ' ' + a); ok(q.thetaT < a, 'se acerca a la normal') }
  ok(Math.abs(geometriaCamara(medio, 30).anguloReflejadoRefractado - 90) > 5, 'lejos de Brewster no son 90°');
}
console.log('polarización · geometría de acabado: '+n+' comprobaciones correctas');
