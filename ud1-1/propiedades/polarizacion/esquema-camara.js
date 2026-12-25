// MTA LAB · Polarización · esquema de reflexión y filtro.
// Coordenadas lógicas, no dota a las fotografías de un ángulo de incidencia inventado.
import { snell, MEDIOS } from '../optica.js';
export const ANCHO = 420, ALTO = 310;
const rad = a => a * Math.PI / 180;
const limitar = a => Math.max(0, Math.min(75, a));
export function geometriaCamara(medio, theta, w=ANCHO, h=ALTO) {
  const cristal = medio === 'vidrio', p = cristal ? [w*.28,h*.48] : [w*.50,h*.69];
  const normal = cristal ? [1,0] : [0,-1], tangente = cristal ? [0,1] : [1,0];
  const radio = cristal ? Math.min(w*.53,h*.34) : Math.min(w*.32,h*.48);
  const a = rad(limitar(theta)), punto = (t,n) => [p[0]+t*tangente[0]+n*normal[0],p[1]+t*tangente[1]+n*normal[1]];
  // Rayo refractado (ley de Snell desde el aire): entra en el medio al otro lado de la normal.
  const n = MEDIOS[cristal ? 'vidrio' : 'agua'].n, t2 = snell(1, n, limitar(theta)).theta2, b = rad(t2);
  const fondo = cristal ? p[0] - 14 : h - 30 - p[1];           // espacio dentro del medio
  const largoT = Math.min(radio * .95, fondo / Math.max(.25, Math.cos(b)));
  return { p,normal,tangente,radio,punto,n,thetaT:t2,
    camara:punto(radio*Math.sin(a),radio*Math.cos(a)),incidente:punto(-radio*Math.sin(a),radio*Math.cos(a)),
    refractado:punto(largoT*Math.sin(b),-largoT*Math.cos(b)),
    anguloReflejadoRefractado:180-limitar(theta)-t2 };
}
export function anguloDesdePunto(medio, x, y, w=ANCHO, h=ALTO) {
  const {p,normal,tangente}=geometriaCamara(medio,0,w,h), dx=x-p[0],dy=y-p[1];
  const t=dx*tangente[0]+dy*tangente[1], n=dx*normal[0]+dy*normal[1];
  if(Math.hypot(dx,dy)<8) return null;
  return limitar(Math.atan2(Math.max(0,t),Math.max(0,n))*180/Math.PI);
}
function linea(g,a,b,color,width=1,dash=[]){g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([])}
function flecha(g,a,b,color){
  linea(g,a,b,color,2.4);const t=.55,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]),a0=Math.atan2(b[1]-a[1],b[0]-a[0]);
  g.fillStyle=color;g.beginPath();g.moveTo(x+5*Math.cos(a0),y+5*Math.sin(a0));g.lineTo(x-6*Math.cos(a0-.48),y-6*Math.sin(a0-.48));g.lineTo(x-6*Math.cos(a0+.48),y-6*Math.sin(a0+.48));g.closePath();g.fill();
}
function texto(g,t,x,y,color='#c5d6e4',align='center',tam=13){g.font='600 '+tam+'px Manrope, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(t,x,y)}
function camara(g,p,objetivo,conFiltro) {
  g.save();g.translate(...p);g.rotate(Math.atan2(objetivo[1]-p[1],objetivo[0]-p[0]));
  const metal=g.createLinearGradient(-18,-16,-18,16);metal.addColorStop(0,'#71818f');metal.addColorStop(.24,'#354554');metal.addColorStop(.75,'#182633');metal.addColorStop(1,'#50616d');
  g.fillStyle=metal;g.strokeStyle='#8c9aa4';g.lineWidth=1;g.beginPath();g.roundRect(-27,-14,31,28,5);g.fill();g.stroke();
  g.fillStyle='#192630';g.beginPath();g.roundRect(2,-9,16,18,3);g.fill();g.stroke();
  for(let i=4;i<17;i+=3)linea(g,[i,-8],[i,8],'#4d5e68',1);
  linea(g,[19,-9],[19,9],conFiltro?'#57e5e6':'#a2b9c9',3);
  g.fillStyle='#8198a5';g.fillRect(-21,-17,9,3);g.restore();
}
export function dibujarEsquema(g,c,w=ANCHO,h=ALTO) {
  const {p,normal,tangente,radio,punto,camara:cam,incidente:inc,refractado:ref,thetaT,anguloReflejadoRefractado:entre}=geometriaCamara(c.medio,c.theta,w,h);
  const cristal=c.medio==='vidrio';
  g.clearRect(0,0,w,h);
  const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#162a3a');bg.addColorStop(1,'#07101a');g.fillStyle=bg;g.fillRect(0,0,w,h);
  texto(g,'Geometría del reflejo',13,17,'#e1edf6','left',14);
  texto(g,'● Incidente',w-196,17,'#ffcb77','right',11);texto(g,'● Reflejado',w-104,17,'#4ce0eb','right',11);texto(g,'● Refractado',w-12,17,'#b7f59a','right',11);
  // Superficie y medio, dibujados detrás de la interfaz.
  g.save();g.beginPath();if(cristal)g.rect(0,31,p[0],h-64);else g.rect(12,p[1],w-24,h-p[1]-27);g.clip();
  const medio=g.createLinearGradient(...p,...punto(0,-95));medio.addColorStop(0,cristal?'#5ea69e':'#4182a7');medio.addColorStop(1,cristal?'#264441':'#163245');g.fillStyle=medio;g.fillRect(0,0,w,h);
  if(!cristal){g.strokeStyle='#84c5df38';g.lineWidth=1;for(let i=0;i<4;i++){const y=p[1]+10+i*13;g.beginPath();for(let x=14;x<w-14;x+=4){const yy=y+2.2*Math.sin(x*.05+i);x===14?g.moveTo(x,yy):g.lineTo(x,yy)}g.stroke()}}
  else {for(let j=0;j<4;j++)linea(g,[p[0]-14-j*20,35],[p[0]-14-j*20,h-35],'#a2e3cf32',1)}
  g.restore();
  linea(g,cristal?[p[0],30]:[12,p[1]],cristal?[p[0],h-30]:[w-12,p[1]],cristal?'#90dacc':'#85d5ef',2);
  texto(g,cristal?'Cristal':'Agua',cristal?p[0]/2:24,cristal?h*.48:p[1]+13,'#dbf4fa',cristal?'center':'left');
  // Normal y guía circular de giro, la escala angular del dibujo es exacta.
  linea(g,p,punto(0,radio+9),'#b2c3cf',1.3,[5,6]);
  const normalLabel=punto(0,radio*.76);texto(g,'Normal',normalLabel[0]+(cristal?0:-11),normalLabel[1]+(cristal?-13:0),'#a6bbc9',cristal?'center':'right',12);
  g.strokeStyle='#375465';g.lineWidth=1;g.beginPath();
  const base=Math.atan2(normal[1],normal[0]),fin=base+rad(75);g.arc(...p,radio,base,fin);g.stroke();
  // El reflejo existe antes de alcanzar el filtro de la cámara; no se elimina este rayo al girarlo.
  const oro='#ffcb77', celeste='#4ce0eb';
  if(c.theta<=1){flecha(g,inc,p,oro);linea(g,p,cam,celeste,1.3,[3,6]);}
  else {flecha(g,inc,p,oro);flecha(g,p,cam,celeste);}
  // Rayo refractado y ángulo entre reflejado y refractado (90° en el ángulo de Brewster).
  const verde='#b7f59a'; flecha(g,p,ref,verde);
  const dirR=Math.atan2(cam[1]-p[1],cam[0]-p[0]),dirT=Math.atan2(ref[1]-p[1],ref[0]-p[0]),brewster=Math.abs(entre-90)<0.75;
  if(c.theta>0.25){
    const rr=Math.min(30,radio*.24);
    if(brewster){const u=[Math.cos(dirR),Math.sin(dirR)],v=[Math.cos(dirT),Math.sin(dirT)],k=rr*.62;
      g.strokeStyle='#ffffff';g.lineWidth=2;g.beginPath();g.moveTo(p[0]+u[0]*k,p[1]+u[1]*k);g.lineTo(p[0]+(u[0]+v[0])*k,p[1]+(u[1]+v[1])*k);g.lineTo(p[0]+v[0]*k,p[1]+v[1]*k);g.stroke()}
    else{let d=dirT-dirR;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;g.strokeStyle='#d7e3ea88';g.lineWidth=1.4;g.beginPath();g.arc(...p,rr,dirR,dirR+d,d<0);g.stroke()}
    const mid=dirR+(((dirT-dirR+3*Math.PI)%(2*Math.PI))-Math.PI)/2,lx=p[0]+Math.cos(mid)*(rr+20),ly=p[1]+Math.sin(mid)*(rr+20);
    texto(g,Math.round(entre)+'°',lx,ly,brewster?'#ffffff':'#c8d6df','center',brewster?15:12);
    { const q=[p[0]+.62*(ref[0]-p[0])+16*tangente[0],p[1]+.62*(ref[1]-p[1])+16*tangente[1]]; texto(g,'θ₂ '+String(Math.round(thetaT*10)/10).replace('.',',')+'°',q[0],q[1],verde,'left',12) }
  }
  const arcR=Math.min(43,radio*.35);g.strokeStyle=celeste;g.lineWidth=2;g.beginPath();g.arc(...p,arcR,base,base+rad(c.theta));g.stroke();
  const t=rad(c.theta/2),at=punto((arcR+17)*Math.sin(t),(arcR+17)*Math.cos(t));
  texto(g,String(c.theta).replace('.',',')+'°',at[0]+(cristal?0:c.theta<=8?26:8),at[1]+(cristal?(c.theta<=8?20:8):0),celeste,'center',14);
  g.fillStyle='#e3f6ff';g.beginPath();g.arc(...p,3.5,0,Math.PI*2);g.fill();
  camara(g,cam,p,c.conFiltro);
  g.fillStyle='#07121c';g.fillRect(0,h-27,w,27);
  texto(g,c.theta<=1?'De frente: incidencia y reflejo coinciden.':brewster?'Reflejado y refractado forman 90°: ángulo de Brewster.':'Arrastra la cámara para cambiar el ángulo.',w/2,h-13,brewster&&c.theta>1?'#ffffff':'#d1e4ee','center',12);
}
