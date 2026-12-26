import { colorLambda } from '../../comun/luz.js';
import { imagenPared, ondasEnPunto } from '../difraccion.js';
export const W=768,H=576; // pared 150 × 112,5 mm
export const rgb=lambda=>colorLambda(lambda*1e-9).rgb.map(x=>Math.max(0,Math.min(1,x)));
// Color de dibujo: blanco neutro por defecto; el color de λ solo si se pide (rendija.color). No afecta a ningún cálculo.
export const BLANCO=Object.freeze([1,1,1]);
export const tinte=(lambda,color=false)=>color?rgb(lambda):BLANCO;
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const srgb=l=>l<=.0031308?12.92*l:1.055*l**(1/2.4)-.055;
export function pixelsPared(datos,color,exposicion=1,destino=new Uint8ClampedArray(datos.length*4)){
 const c=color.map(lin);for(let i=0;i<datos.length;i++){const p=4*i,v=Math.min(1,datos[i]*exposicion);for(let j=0;j<3;j++)destino[p+j]=Math.round(255*srgb(c[j]*v));destino[p+3]=255}return destino;
}
export function pintarPared(cv,f,exposicion=1,semi=f.pantalla,col=rgb(f.abertura.lambda)){cv.width=W;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(W,H);pixelsPared(imagenPared(f.abertura,W,H,semi),col,exposicion,im.data);g.putImageData(im,0,0)}
// Mismo patrón bidimensional que la pared: no se muestrea el radio como si fuera una coordenada x.
export function muestrearPared(f,rnd=Math.random){
 const p=f.patron.intensidad,P=f.pantalla,h=P*H/W;
 // muestreo marginal por columnas, luego condicional por filas, también para los anillos
 const nx=768,ny=f.abertura.tipo==='circular'?576:1,cdf=new Float64Array(nx),filas=new Float64Array(nx*ny);let total=0;
 for(let i=0;i<nx;i++){let s=0;const x=(2*(i+.5)/nx-1)*P;for(let j=0;j<ny;j++){const y=(2*(j+.5)/ny-1)*h;s+=p(ny===1?x:Math.hypot(x,y));filas[i*ny+j]=s}total+=s;cdf[i]=total}
 function busca(a,start,n,t){let l=0,r=n-1;while(l<r){const m=(l+r)>>1;if(a[start+m]<t)l=m+1;else r=m}return l}
 return ()=>{const i=busca(cdf,0,nx,rnd()*total),j=ny===1?0:busca(filas,i*ny,ny,rnd()*filas[(i+1)*ny-1]);return [(i+rnd())/nx,(j+rnd())/ny]};
}
export function escalaCubeta(c,alto=244){const ext=Math.max(...c.aberturas.map(a=>Math.abs(a.centro)+a.ancho/2)),z=Math.min(1,(alto/2-8)/ext);return {lambda:c.lambdaPx*z,aberturas:c.aberturas.map(a=>({centro:a.centro*z,ancho:a.ancho*z}))}}

// Escala común de las dimensiones transversales de la placa (ampliada en el banco).
export const ESCALA_ABERTURA_3D=.0004;
export function abertura3D(r){
 const k=ESCALA_ABERTURA_3D,ancho=r.a*k,separacion=r.d*k,diametro=r.D*k,alto=.14;
 const centros=r.abertura==='dos'?[-separacion/2,separacion/2]:[0];
 const ext=r.abertura==='circular'?diametro/2:Math.max(...centros.map(Math.abs))+ancho/2;
 const radioHaz=r.abertura==='circular'?ext+.012:Math.hypot(ext,alto/2)+.012;
 return {ancho,separacion,diametro,alto,centros,radioHaz};
}
// Haz incidente de la puesta en escena: siempre más ancho que la abertura, como un láser real
// frente a una rendija de micras. No interviene en el cálculo (el modelo supone onda plana).
export function radioHazUm(r){
 const ext=r.abertura==='circular'?r.D/2:(r.abertura==='dos'?r.d/2:0)+r.a/2;
 return Math.max(260,1.45*ext);
}
// Placa iluminada por el láser y aberturas en negro, con la misma geometría en µm que el banco 3D.
// opciones.metal: pinta el metal de fondo (lupa); sin él, el fondo queda negro para mezcla aditiva (3D).
export function pintarPlaca(g,r,{x0,y0,w,h,umPorPx,metal=false}){
 const [R,G,B]=tinte(r.lambda,r.color).map(x=>Math.round(x*255)),cx=x0+w/2,cy=y0+h/2,wHaz=radioHazUm(r)/umPorPx;
 g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();
 if(metal){const m=g.createLinearGradient(x0,y0,x0,y0+h);m.addColorStop(0,'#2a333c');m.addColorStop(1,'#151b22');g.fillStyle=m}else g.fillStyle='#000';
 g.fillRect(x0,y0,w,h);
 g.globalCompositeOperation='lighter';
 const c=(a)=>'rgba('+R+','+G+','+B+','+a+')';
 const halo=g.createRadialGradient(cx,cy,0,cx,cy,2.6*wHaz);halo.addColorStop(0,c(.16));halo.addColorStop(1,c(0));g.fillStyle=halo;g.fillRect(x0,y0,w,h);
 const haz=g.createRadialGradient(cx,cy,0,cx,cy,1.6*wHaz);[[0,1],[.31,.61],[.62,.135],[1,0]].forEach(([t,a])=>haz.addColorStop(t,c(a)));g.fillStyle=haz;g.fillRect(x0,y0,w,h);
 const nucleo=g.createRadialGradient(cx,cy,0,cx,cy,.45*wHaz);nucleo.addColorStop(0,'rgba(255,255,255,.35)');nucleo.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=nucleo;g.fillRect(x0,y0,w,h);
 g.globalCompositeOperation='source-over';g.fillStyle='#000';
 if(r.abertura==='circular'){g.beginPath();g.arc(cx,cy,r.D/2/umPorPx,0,Math.PI*2);g.fill()}
 else{const alto=ALTO_RENDIJA_UM/umPorPx,centros=r.abertura==='dos'?[-r.d/2,r.d/2]:[0];for(const d of centros)g.fillRect(cx+(d-r.a/2)/umPorPx,cy-alto/2,r.a/umPorPx,alto)}
 g.restore();
}
export const ALTO_RENDIJA_UM=.14/ESCALA_ABERTURA_3D; // 350 µm: altura dibujada de la rendija en el banco
// Textura del impacto del láser sobre la placa del banco 3D: lado en µm y lienzo.
export function texturaImpacto(cv,r){
 const lado=2*2.6*radioHazUm(r),n=cv.width;const g=cv.getContext('2d');g.clearRect(0,0,n,n);
 pintarPlaca(g,r,{x0:0,y0:0,w:n,h:n,umPorPx:lado/n});return lado;
}
// Lupa con escala horizontal fija de 600 µm: la misma placa iluminada, con las aberturas en negro.
export const LUPA_UM=600;
export function pintarLupa(cv,r){
 const w=cv.width,h=cv.height,g=cv.getContext('2d'),k=w/LUPA_UM,hz=h*.76;
 pintarPlaca(g,r,{x0:0,y0:0,w,h:hz,umPorPx:1/k,metal:true});
 g.fillStyle='#0d1820';g.fillRect(0,hz,w,h-hz);g.strokeStyle='#e1ecf5';g.lineWidth=3;
 const x=14,y=hz+(h-hz)/2;g.beginPath();g.moveTo(x,y-7);g.lineTo(x,y+7);g.moveTo(x,y);g.lineTo(x+100*k,y);g.moveTo(x+100*k,y-7);g.lineTo(x+100*k,y+7);g.stroke();
 g.fillStyle='#e1ecf5';g.font='700 34px sans-serif';g.textBaseline='middle';g.fillText('100 µm',x+100*k+12,y);
}


// Coordenada horizontal del patrón. Las franjas son verticales: el cursor y
// el perfil comparten exactamente la misma escala de -P a +P.
export const xSonda=(u,P=75)=>Math.max(-P,Math.min(P,(2*u-1)*P));
export const uSonda=(x,P=75)=>Math.max(0,Math.min(1,(x/P+1)/2));
export function textoSonda(p){
 if(!p)return '';
 if(p.tipo==='difraccion')return 'Apenas llega luz de cada rendija';
 if(p.tipo==='constructiva')return Math.abs(p.enLambdas-Math.round(p.enLambdas))<.015?'Se refuerzan al máximo':'Se refuerzan';
 if(p.tipo==='destructiva')return Math.abs(p.enLambdas-(Math.floor(p.enLambdas)+.5))<.015?'Se anulan':'Casi se anulan';
 return 'Se combinan parcialmente';
}
// Guías geométricas de anulación de las ondas emitidas por los centros de
// las dos rendijas. En aberturas finitas son orientativas, no isolíneas
// exactas de la intensidad del campo completo.
export function guiasAnulacion(aberturas,lambda,xMax,yMax,paso=2){
 if(aberturas.length!==2)return [];
 const c=Math.abs(aberturas[1].centro-aberturas[0].centro)/2,y0=(aberturas[1].centro+aberturas[0].centro)/2,curvas=[];
 for(let m=0;;m++){const a=(m+.5)*lambda/2;if(a>=c)break;const b=Math.sqrt(c*c-a*a);
  for(const signo of [-1,1]){const puntos=[];for(let x=0;x<=xMax;x+=paso){const y=y0+signo*a*Math.hypot(1,x/b);if(Math.abs(y)>yMax)break;puntos.push([x,y])}if(puntos.length>1)curvas.push(puntos)}
 }
 return curvas;
}
function fondoGrafico(g,w,h){g.clearRect(0,0,w,h);g.fillStyle='#0a1520';g.fillRect(0,0,w,h)}
// La escala relativa permite comparar la fase incluso cuando la envolvente
// es débil. En mínimos propios de difracción no hay amplitud que comparar.
export function ondasRelativas(p){return ondasEnPunto({...p,amplitud:p.minimoDifraccion?0:1})}
export function pintarFases(g,w,h,ondas){
 fondoGrafico(g,w,h);const x0=Math.min(82,w*.29),x1=w-8,dy=h/3,escala=(dy-9)/4;
 const datos=[['Rendija 1',ondas.onda1,'#56e0f0'],['Rendija 2',ondas.onda2,'#ffb866'],['Suma',ondas.suma,'#eaf6ff']];
 for(let i=0;i<3;i++){const [nombre,serie,c]=datos[i],y=(i+.5)*dy;
  g.strokeStyle='#34495d';g.lineWidth=1;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();
  g.font=(i===2?'700':'500')+' 11px Manrope,sans-serif';g.textBaseline='middle';g.fillStyle=c;g.fillText(nombre,7,y);
  g.beginPath();for(let j=0;j<serie.length;j++){const x=x0+(x1-x0)*j/(serie.length-1),yy=y-serie[j]*escala;if(j)g.lineTo(x,yy);else g.moveTo(x,yy)}g.strokeStyle=c;g.lineWidth=i===2?2:1.55;g.stroke();
  if(i<2){g.strokeStyle='#203242';g.lineWidth=1;g.beginPath();g.moveTo(0,(i+1)*dy);g.lineTo(w,(i+1)*dy);g.stroke()}
 }
}
export function pintarPerfil(g,w,h,f,x,P=f.pantalla){
 fondoGrafico(g,w,h);const top=5,bottom=h-17,alto=bottom-top,N=Math.max(512,Math.ceil(w*2));
 for(const y of [top,(top+bottom)/2,bottom]){g.strokeStyle='#243849';g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
 function curva(fn,color,discontinua){g.beginPath();for(let j=0;j<=N;j++){const u=j/N,xx=u*w,y=bottom-alto*fn(xSonda(u,P));if(j)g.lineTo(xx,y);else g.moveTo(xx,y)}g.strokeStyle=color;g.lineWidth=1.4;g.setLineDash(discontinua?[4,4]:[]);g.stroke();g.setLineDash([])}
 curva(f.patron.envolvente,'#a8b8c5',true);curva(f.patron.intensidad,'#4de2e8',false);
 if(Math.abs(x)<=P){const px=uSonda(x,P)*w,py=bottom-alto*f.patron.intensidad(x);g.strokeStyle='#f1f8ff';g.beginPath();g.moveTo(px,top);g.lineTo(px,bottom);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(Math.max(2,Math.min(w-2,px)),py,3,0,Math.PI*2);g.fill()}
 g.fillStyle='#9fb5c7';g.font='10px sans-serif';g.textBaseline='bottom';for(const [u,label,align] of [[0,'−'+P.toLocaleString('es-ES')+' mm','left'],[.5,'0','center'],[1,'+'+P.toLocaleString('es-ES')+' mm','right']]){g.textAlign=align;g.fillText(label,u*w,h-1)}g.textAlign='left';
}
