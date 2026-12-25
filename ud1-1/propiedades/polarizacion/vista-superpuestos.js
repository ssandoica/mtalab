// MTA LAB · Mesa de luz interactiva. La transmisión se calcula en luz lineal y se representa en sRGB.
import { aSRGB } from './imagen.js';
const TAU=Math.PI*2;
const gris = l => { const v=Math.round(aSRGB(Math.min(1,Math.max(0,l)))*255);return 'rgb('+v+','+v+','+v+')' };
export function geometriaMesa(w,h) {
  const r=Math.max(1,Math.min(w*.265,h*.285)), y=h*.48;
  return {r,A:[w/2-r*.56,y],B:[w/2+r*.56,y]};
}
function disco(g,p,r){g.beginPath();g.arc(...p,r,0,TAU)}
function caja(g,x,y,w,h,r,fill){g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function borde(g,x,y,w,h,r,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.roundRect(x,y,w,h,r);g.stroke()}
function texto(g,t,x,y,color,tam=13,align='center',peso=600){g.font=peso+' '+tam+'px Manrope,sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(t,x,y)}
function anillo(g,p,r,angulo,bloqueado){
  const [x,y]=p, grosor=Math.max(5,Math.min(11,r*.09)), ext=r+grosor;
  // Sombra de la montura física: el interior conserva la luminosidad calculada.
  g.save();g.shadowColor='#03080db3';g.shadowBlur=6;g.shadowOffsetY=3;g.strokeStyle='#141b20';g.lineWidth=grosor;disco(g,p,r+grosor*.48);g.stroke();g.restore();
  const metal=g.createLinearGradient(x-ext,y-ext,x+ext,y+ext);metal.addColorStop(0,'#a8b2ba');metal.addColorStop(.17,'#414d57');metal.addColorStop(.42,'#171e26');metal.addColorStop(.75,'#364550');metal.addColorStop(1,'#77848d');
  g.strokeStyle=metal;g.lineWidth=grosor;disco(g,p,r+grosor*.45);g.stroke();
  g.lineWidth=1.6;g.strokeStyle='#080d11';disco(g,p,r-.6);g.stroke();g.strokeStyle='#a5b0b9';disco(g,p,ext);g.stroke();
  // Estriado fino de la montura y marcas de giro que acompañan al anillo.
  const a=angulo*Math.PI/180;
  for(let i=0;i<120;i++){const t=i*TAU/120+a, largo=i%10===0?grosor*.8:grosor*.43;g.strokeStyle=i%10===0?'#dce4e8':'#111c24';g.lineWidth=i%10===0?1.4:.75;g.beginPath();g.moveTo(x+(ext-largo)*Math.sin(t),y-(ext-largo)*Math.cos(t));g.lineTo(x+(ext-1)*Math.sin(t),y-(ext-1)*Math.cos(t));g.stroke()}
  const ux=Math.sin(a),uy=-Math.cos(a),rLinea=r*.91;
  g.lineCap='round';g.lineWidth=4;g.strokeStyle='#061521a8';g.beginPath();g.moveTo(x-ux*rLinea,y-uy*rLinea);g.lineTo(x+ux*rLinea,y+uy*rLinea);g.stroke();
  g.lineWidth=2;g.strokeStyle=bloqueado?'#9ca8b1':'#40e5ee';g.stroke();g.lineCap='butt';
  g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x+ux*(r+grosor*.46),y+uy*(r+grosor*.46),Math.min(5,r*.05),0,TAU);g.fill();
}
export function dibujarMesa(g,W,H,s,e,bloqueado=()=>false){
  if(W<20||H<20)return;
  const {r,A,B}=geometriaMesa(W,H);
  const fondo=g.createLinearGradient(0,0,W,H);fondo.addColorStop(0,'#182633');fondo.addColorStop(1,'#070d15');g.fillStyle=fondo;g.fillRect(0,0,W,H);
  // Caja de luz de LED sobre mesa oscura, marco anodizado y panel difusor.
  const bx=W*.035,by=H*.07,bw=W*.93,bh=H*.76,px=bx+10,py=by+10,pw=bw-20,ph=bh-20;
  const frame=g.createLinearGradient(bx,by,bx+bw,by+bh);frame.addColorStop(0,'#8e9ba8');frame.addColorStop(.25,'#263440');frame.addColorStop(.65,'#111a22');frame.addColorStop(1,'#6b7b88');
  g.save();g.shadowColor='#000a';g.shadowBlur=12;g.shadowOffsetY=7;caja(g,bx,by,bw,bh,10,frame);g.restore();borde(g,bx,by,bw,bh,10,'#7c8f9c',1);
  caja(g,bx+4,by+4,bw-8,bh-8,7,'#090e13');
  // El patrón impreso está detrás de los filtros. Se aplica la misma atenuación a todos sus valores.
  function papel(f){
    g.fillStyle=gris(.90*f);g.fillRect(px,py,pw,ph);
    g.strokeStyle=gris(.76*f);g.lineWidth=.65;const paso=Math.max(18,Math.min(31,r*.29));
    g.beginPath();for(let x=W*.5%paso;x<W;x+=paso){g.moveTo(x,py);g.lineTo(x,py+ph)}for(let y=H*.48%paso;y<H;y+=paso){g.moveTo(px,y);g.lineTo(px+pw,y)}g.stroke();
    // Una carta discreta de grises permite apreciar la pérdida de contraste/brillo.
    const tam=Math.max(8,Math.min(20,r*.17)), y=H*.48+Math.min(r*.46,52),x=W/2-3*tam;
    for(let i=0;i<6;i++){g.fillStyle=gris((.13+i*.11)*f);g.fillRect(x+i*tam,y,tam-1,tam)}
  }
  g.save();g.beginPath();g.roundRect(px,py,pw,ph,5);g.clip();
  papel(s.sinFiltro);
  for(const [p,f] of [[A,s.soloA],[B,s.soloB]]){g.save();disco(g,p,r);g.clip();papel(f);g.restore()}
  g.save();disco(g,A,r);g.clip();disco(g,B,r);g.clip();papel(s.ambos);g.restore();g.restore();
  borde(g,px,py,pw,ph,5,'#c7dce480',1);
  // Tornillería y testigo de alimentación, fuera del área de medida.
  for(const x of [bx+5,bx+bw-5])for(const y of [by+5,by+bh-5]){g.fillStyle='#80939f';g.beginPath();g.arc(x,y,1.8,0,TAU);g.fill()}
  g.fillStyle='#67dfae';g.beginPath();g.arc(bx+bw-15,by+bh-5,2.1,0,TAU);g.fill();
  anillo(g,A,r,e.ejeA,bloqueado('superpuestos.ejeA'));anillo(g,B,r,e.ejeB,bloqueado('superpuestos.ejeB'));
  // Identificación externa de cada filtro: no tapa la zona de superposición.
  for(const [p,label] of [[A,'A · '+e.ejeA+'°'],[B,'B · '+e.ejeB+'°']]){
    const y=p[1]-r-Math.max(18,r*.16),w=Math.max(52,Math.min(84,r*.9));
    caja(g,p[0]-w/2,y-9,w,18,6,'#16242f');texto(g,label,p[0],y,'#e1f4ff',Math.min(12,r*.15), 'center');
  }
  const cards=[['Sin filtro',s.sinFiltro],['Un filtro',s.soloA],['Superposición',s.ambos]], y=H*.855, ancho=(W-32)/3;
  for(let i=0;i<cards.length;i++){const [label,f]=cards[i],x=12+(ancho+4)*i;caja(g,x,y,ancho-3,H-y-8,6,'#192a36');texto(g,label,x+(ancho-3)/2,y+12,'#b9c9d6',Math.min(12,W*.036));texto(g,Math.round(f*100)+' %',x+(ancho-3)/2,y+(H-y)*.67,'#d9f9ff',Math.min(18,W*.055));}
}
export function crearVista(contenedor,api){
  const cv=document.createElement('canvas');cv.style.cssText='display:block;width:100%;height:100%;touch-action:none';
  cv.setAttribute('aria-label','Dos filtros sobre una mesa de luz; arrastra los anillos o usa los deslizadores del panel');contenedor.append(cv);
  const g=cv.getContext('2d'),corte=new AbortController();let estado=api.getEstado(),fisica=api.getFisica(),W=1,H=1,arrastre=null;
  const dibujar=()=>dibujarMesa(g,W,H,fisica.superpuestos,estado.superpuestos,api.bloqueado);
  function redimensionar(){const b=contenedor.getBoundingClientRect();if(!b.width||!b.height)return;W=b.width;H=b.height;const d=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*d);cv.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);dibujar()}
  const on=(n,f)=>cv.addEventListener(n,f,{signal:corte.signal});const local=ev=>{const b=cv.getBoundingClientRect();return[ev.clientX-b.left,ev.clientY-b.top]};
  on('pointerdown',ev=>{const[x,y]=local(ev),{r,A,B}=geometriaMesa(W,H),dA=Math.hypot(x-A[0],y-A[1]),dB=Math.hypot(x-B[0],y-B[1]),lim=r+Math.max(5,Math.min(11,r*.09))+4;
    const c=dA<lim&&(dA<=dB||dB>lim)?['superpuestos.ejeA',A]:dB<lim?['superpuestos.ejeB',B]:null;
    if(c&&!api.bloqueado(c[0])){arrastre={control:c[0],centro:c[1],id:ev.pointerId};cv.setPointerCapture(ev.pointerId);cv.style.cursor='grabbing'}
  });
  on('pointermove',ev=>{if(!arrastre||ev.pointerId!==arrastre.id)return;const[x,y]=local(ev),dx=x-arrastre.centro[0],dy=y-arrastre.centro[1];if(Math.hypot(dx,dy)<8)return;api.emitir(arrastre.control,Math.round((Math.atan2(dx,-dy)*180/Math.PI%180+180)%180))});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])on(n,()=>{arrastre=null;cv.style.cursor='grab'});
  cv.style.cursor='grab';redimensionar();
  return {actualizar(e,f){estado=e;fisica=f;dibujar()},activar(){},redimensionar,desmontar(){corte.abort();cv.remove()}};
}
