import {piezas} from '../fisica.js';
import {contornoSeccion} from '../geometria.js';
import {hacesVisibles} from './haz-visual.js';

export const HTML_DETALLE=`<section class="acomodacion-detalles" id="acomodacion-detalles" hidden aria-label="Detalles ampliados del enfoque">
 <article class="detalle-optico"><div class="detalle-titulo"><h3>Cristalino y músculo ciliar</h3><span id="zoom-lente" class="small">Detalle ampliado</span></div>
 <canvas id="lente-detalle" width="360" height="300" role="img" aria-label="Corte ampliado del cristalino, fibras y ciliar, con contorno relajado"></canvas>
 <div class="small" id="grosor-lente"></div><div class="legend detalle-leyenda"><span><i style="background:#d7c3a3"></i>Cristalino actual</span><span><i class="ref-relajado"></i>Relajado (referencia)</span><span><i style="background:#f5ae67"></i>Zona de cambio</span><span><i style="background:#b96c57"></i>Músculo ciliar</span><span><i style="background:#f0d195"></i>Fibras</span></div></article>
 <article class="detalle-optico"><div class="detalle-titulo"><h3>Mancha en la retina</h3><span class="small">Ampliación fija · escala 0,5 mm</span></div>
 <canvas id="mancha-detalle" width="440" height="250" role="img" aria-label="Diámetro meridional de la mancha en la retina"></canvas><p class="small" id="mancha-estado" role="status"></p></article>
 </section>`;
const fondo='#101923',ref=piezas(0,4);
function subtrazo(ctx,perfil,map){
 if(!perfil.length)return;for(let i=0;i<perfil.length;i++){const [x,y]=map(perfil[i]);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();
}
function poligono(ctx,perfil,map,relleno,borde,discontinuo=false,grosor=1.8){
 if(!perfil.length)return;ctx.beginPath();subtrazo(ctx,perfil,map);
 if(relleno){ctx.fillStyle=relleno;ctx.fill()}if(borde){ctx.strokeStyle=borde;ctx.lineWidth=grosor;ctx.setLineDash(discontinuo?[6,4]:[]);ctx.stroke();ctx.setLineDash([])}
}
function lente(canvas,p,zoom){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle=fondo;ctx.fillRect(0,0,w,h);
 // Coordenadas sin exageración: un mm radial y axial ocupan la misma longitud.
 const radial=Math.max(...p.musculoCiliar.perfil.map(a=>a[0]),...ref.musculoCiliar.perfil.map(a=>a[0]));
 const escala=(h-24)/(2*radial)*(zoom?1:.79),map=([r,z])=>[w*.49+(z-5.0)*escala,h/2-r*escala];
 ctx.strokeStyle='#65798366';ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(12,h/2);ctx.lineTo(w-12,h/2);ctx.stroke();ctx.setLineDash([]);
 for(const perfil of contornoSeccion(p.musculoCiliar))poligono(ctx,perfil,map,'#ac6452','#df9d7e');
 // Solo las fibras cercanas al plano del corte. Se usan sus puntos tridimensionales.
 for(const fibra of p.fibrasZonulares.puntos){
  if(Math.abs(fibra[0][1])>.28)continue;
  ctx.beginPath();fibra.forEach(([r,,z],i)=>{const [x,y]=map([r,z]);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle='#f0d195';ctx.lineWidth=2;ctx.stroke();
 }
 const grad=ctx.createLinearGradient(w*.35,0,w*.65,0);grad.addColorStop(0,'#e1ba8c80');grad.addColorStop(.5,'#c7e5dfae');grad.addColorStop(1,'#e4c49c90');
 const actual=contornoSeccion(p.cristalino),relajado=contornoSeccion(ref.cristalino);
 for(const perfil of actual)poligono(ctx,perfil,map,grad,null);
 // La regla par-impar colorea EXACTAMENTE la diferencia simétrica entre ambos
 // contornos reales: ninguna coordenada del cristalino se desplaza ni exagera.
 ctx.beginPath();for(const perfil of [...actual,...relajado])subtrazo(ctx,perfil,map);
 ctx.fillStyle='#f5ae67bd';ctx.fill('evenodd');
 for(const perfil of actual)poligono(ctx,perfil,map,null,'#ffe0ae',false,2.4);
 for(const perfil of relajado)poligono(ctx,perfil,map,null,'#7be9f5',true,3.2);
 // Escala de geometría, sin depender de las dimensiones físicas de pantalla.
 ctx.lineWidth=2;ctx.strokeStyle='#abd2d3';ctx.beginPath();ctx.moveTo(16,h-16);ctx.lineTo(16+2*escala,h-16);ctx.stroke();
 ctx.fillStyle='#bdced2';ctx.font='12px system-ui';ctx.fillText('2 mm',16,h-22);
}
export function diameterText(d){
 if(!Number.isFinite(d))return 'Sin rayos que lleguen a la retina';
 return d<.001?'Menos de 0,001 mm':d.toFixed(d<.1?3:2).replace('.',',')+' mm';
}
function manchas(canvas,haz,punta){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,escala=125;ctx.clearRect(0,0,w,h);ctx.fillStyle=fondo;ctx.fillRect(0,0,w,h);
 const haces=hacesVisibles(haz,punta);
 haces.forEach((m,i)=>{
  const cx=w*(i+.5)/haces.length,cy=h*.44,color=m.id==='eje'?'#75f0f3':'#ffd18e';
  // Mancha: diámetro meridional calculado. El disco es un símbolo de su extensión, no un PSF.
  ctx.strokeStyle='#587079';ctx.lineWidth=1;for(const r of [escala*.25,escala*.5,escala*.75]){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke()}
  if(Number.isFinite(m.mancha)){
   const r=m.mancha*escala/2;
   if(r>.7){const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,r);grad.addColorStop(0,color);grad.addColorStop(1,color+'35');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke()}
   else{ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,1.8,0,Math.PI*2);ctx.fill()}
   // Marcas de impacto del haz meridional, a la misma escala.
   for(const rayo of m.rayos){ctx.fillStyle='#f4fdff';ctx.fillRect(cx-2,cy-(rayo.retina[1]-m.centroRetina[1])*escala-1,4,2)}
  }
  ctx.fillStyle='#dde9ed';ctx.font='600 15px system-ui';ctx.textAlign='center';ctx.fillText(punta?(m.id==='eje'?'Base · eje':'Punta'):'Haz axial',cx,h-54);
  ctx.font='13px system-ui';ctx.fillStyle=color;ctx.fillText(diameterText(m.mancha),cx,h-34);
 });
 ctx.textAlign='left';ctx.strokeStyle='#b8d5d9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(12,h-12);ctx.lineTo(12+escala*.5,h-12);ctx.stroke();ctx.fillStyle='#b8d5d9';ctx.font='11px system-ui';ctx.fillText('0,5 mm',20+escala*.5,h-8);
}
export function crearDetalleAcomodacion(host){
 const $=s=>host.querySelector(s);let anterior=null,zoom=false,clave='';
 return {reiniciar(){anterior=null;zoom=false;clave=''},actualizar(e,f,punta=false){
  if(anterior!==null&&e.acomodacion!==anterior)zoom=true;anterior=e.acomodacion;
  const k=JSON.stringify([e.acomodacion,e.distancia,e.pupila,punta,zoom]);if(k===clave)return;clave=k;
  lente($('#lente-detalle'),f.piezas,zoom);manchas($('#mancha-detalle'),f.haz,punta);
  $('#zoom-lente').textContent=zoom?'Acercamiento automático':'Detalle ampliado';
  const grosor=p=>Math.abs(p.perfil.at(-1)[1]-p.perfil[0][1]);$('#grosor-lente').textContent='Grosor en el modelo: '+grosor(f.piezas.cristalino).toFixed(2).replace('.',',')+' mm · relajado: '+grosor(ref.cristalino).toFixed(2).replace('.',',')+' mm';
  $('#mancha-estado').textContent=f.enfoque.posicion==='sobre'?'Los rayos convergen sobre la retina.':f.enfoque.posicion==='detras'?'Los rayos aún no se han juntado al llegar a la retina.':'Los rayos se han cruzado antes de llegar a la retina.';
 }};
}

