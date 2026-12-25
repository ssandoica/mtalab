import { colorLambda } from '../../comun/luz.js';
import { imagenPared } from '../difraccion.js';
export const W=768,H=576; // pared 150 × 112,5 mm
export const rgb=lambda=>colorLambda(lambda*1e-9).rgb.map(x=>Math.max(0,Math.min(1,x)));
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const srgb=l=>l<=.0031308?12.92*l:1.055*l**(1/2.4)-.055;
export function pixelsPared(datos,color,exposicion=1,destino=new Uint8ClampedArray(datos.length*4)){
 const c=color.map(lin);for(let i=0;i<datos.length;i++){const p=4*i,v=Math.min(1,datos[i]*exposicion);for(let j=0;j<3;j++)destino[p+j]=Math.round(255*srgb(c[j]*v));destino[p+3]=255}return destino;
}
export function pintarPared(cv,f,exposicion=1){cv.width=W;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(W,H);pixelsPared(imagenPared(f.abertura,W,H,f.pantalla),rgb(f.abertura.lambda),exposicion,im.data);g.putImageData(im,0,0)}
// Mismo patrón bidimensional que la pared: no se muestrea el radio como si fuera una coordenada x.
export function muestrearPared(f,rnd=Math.random){
 const p=f.patron.intensidad,P=f.pantalla,h=P*H/W;
 // muestreo marginal por columnas, luego condicional por filas, también para los anillos
 const nx=768,ny=f.abertura.tipo==='circular'?576:1,cdf=new Float64Array(nx),filas=new Float64Array(nx*ny);let total=0;
 for(let i=0;i<nx;i++){let s=0;const x=(2*(i+.5)/nx-1)*P;for(let j=0;j<ny;j++){const y=(2*(j+.5)/ny-1)*h;s+=p(ny===1?x:Math.hypot(x,y));filas[i*ny+j]=s}total+=s;cdf[i]=total}
 function busca(a,start,n,t){let l=0,r=n-1;while(l<r){const m=(l+r)>>1;if(a[start+m]<t)l=m+1;else r=m}return l}
 return ()=>{const i=busca(cdf,0,nx,rnd()*total),j=ny===1?0:busca(filas,i*ny,ny,rnd()*filas[(i+1)*ny-1]);return [(i+rnd())/nx,(j+rnd())/ny]};
}
export function escalaCubeta(c,alto=244){const ext=Math.max(...c.aberturas.map(a=>Math.abs(a.centro)+a.ancho/2)),z=Math.min(1,alto*.42/ext);return {lambda:c.lambdaPx*z,aberturas:c.aberturas.map(a=>({centro:a.centro*z,ancho:a.ancho*z}))}}
