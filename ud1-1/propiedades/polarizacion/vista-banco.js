import { orientacionAleatoria } from '../polarizacion.js';

export function crearVista(contenedor, api) {
  const cv=document.createElement('canvas');
  cv.setAttribute('aria-label','Banco óptico: trenes de onda y ejes de transmisión');
  cv.style.cssText='width:100%;height:100%;display:block;touch-action:pan-y';
  contenedor.append(cv);
  const g=cv.getContext('2d'), abort=new AbortController();
  let estado=api.getEstado(), fisica=api.getFisica(), activo=false, raf=0, tiempo=0, ultimo=0, drag=null,W=1,H=1;
  const rad=a=>a*Math.PI/180;
  const filtros=()=>[['banco.polarizador',.39,estado.banco.conPolarizador,estado.banco.polarizador,'Polarizador'],['banco.analizador',.69,estado.banco.conAnalizador,estado.banco.analizador,'Analizador']];
  const R=()=>Math.min(H*.23,W*.105);
  // Proyección oblicua del plano transversal: ambos ejes permanecen visibles.
  const punto=(x,y,u,v)=>[x+.48*u,y+.24*u-v];
  function linea(a,b,color,ancho=1){g.strokeStyle=color;g.lineWidth=ancho;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}
  function texto(s,x,y,color='#b4c6d6',size=12){g.fillStyle=color;g.font=size+'px Manrope, sans-serif';g.textAlign='center';g.fillText(s,x,y)}
  function dibujar(){
    const cy=H*.49,r=R(),a=W*.39,b=W*.69;
    g.clearRect(0,0,W,H);g.fillStyle='#07101a';g.fillRect(0,0,W,H);
    for(let j=0;j<7;j++)linea([W*.04,cy+r+25+j*9],[W*.96,cy+r+25+j*9],'#142637');
    g.setLineDash([4,6]);linea([W*.06,cy],[W*.95,cy],'#456071');g.setLineDash([]);
    texto('BANCO ÓPTICO · CAMPO ELÉCTRICO',W/2,24,'#8ba8ba',11);
    const tr=fisica.banco.tramos;
    const q1=tr[0],q2=tr.find(q=>q.tramo==='tras-polarizador')||q1,q3=tr.at(-1);
    const segmentos=[[W*.08,a,q1],[a,b,q2],[b,W*.94,q3]];
    for(const [ini,fin,q] of segmentos){
      if(q.intensidad<1e-10)continue;
      const amp=r*.78*Math.sqrt(q.intensidad), paso=Math.max(18,r*.55);
      const packet=q.plano===null?paso*1.6:fin-ini;
      for(let x0=ini,k=0;x0<fin;x0+=packet,k++){
        const end=Math.min(fin,x0+packet),ang=rad(q.plano===null?orientacionAleatoria(k):q.plano);
        g.beginPath();
        for(let x=x0;x<=end;x+=1){
          const env=q.plano===null?Math.sin(Math.PI*(x-x0)/packet):1;
          const e=amp*env*Math.sin((x-ini)*2*Math.PI/paso-tiempo*7);
          const p=punto(x,cy,e*Math.sin(ang),e*Math.cos(ang));
          if(x===x0)g.moveTo(...p);else g.lineTo(...p);
        }
        g.strokeStyle='#ffcb75';g.lineWidth=2;g.stroke();
      }
    }
    for(const [control,fx,puesto,ang,nombre] of filtros()){
      const x=W*fx;g.globalAlpha=puesto?1:.24;
      g.beginPath();for(let j=0;j<=96;j++){const t=j*Math.PI/48,p=punto(x,cy,r*Math.sin(t),r*Math.cos(t));j?g.lineTo(...p):g.moveTo(...p)}
      g.fillStyle='rgba(45,133,156,.12)';g.fill();g.strokeStyle='#65d9e3';g.lineWidth=2;g.stroke();
      const t=rad(ang);
      for(let j=-4;j<=4;j++){const d=j*r/5,l=Math.sqrt(r*r-d*d);linea(punto(x,cy,d*Math.cos(t)-l*Math.sin(t),-d*Math.sin(t)-l*Math.cos(t)),punto(x,cy,d*Math.cos(t)+l*Math.sin(t),-d*Math.sin(t)+l*Math.cos(t)),j===0?'#d2ffff':'#38778b',j===0?3:1)}
      g.globalAlpha=1;
      texto(nombre,x,cy+r+22,'#d7e5ef',W<420?10:13);texto(puesto?ang+'°':'Retirado',x,cy+r+39,'#65d9e3',12);
    }
    g.fillStyle='#ffcb75';g.fillRect(W*.045,cy-12,9,24);
    g.fillStyle='#ffcb75';g.globalAlpha=Math.min(1,fisica.banco.total);g.fillRect(W*.95,cy-r*.65,7,r*1.3);g.globalAlpha=1;
    texto('Fuente',W*.08,cy-r-17,'#b4c6d6',11);
    texto('Sensor',W*.92,cy-r-17,'#b4c6d6',11);
    texto('Gira los filtros arrastrando sus ejes',W/2,H-18,'#8ba8ba',11);
  }
  function redimensionar(){const r=contenedor.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=Math.round(W*d);cv.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);dibujar()}
  function bucle(ms){if(!activo)return;tiempo+=Math.min(.05,(ms-(ultimo||ms))/1000);ultimo=ms;dibujar();raf=requestAnimationFrame(bucle)}
  const on=(n,f)=>cv.addEventListener(n,f,{signal:abort.signal});
  on('pointerdown',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(const [c,fx,puesto] of filtros()){if(puesto&&!api.bloqueado(c)&&Math.abs(x-W*fx)<R()*.65+10&&Math.abs(y-H*.49)<R()+12){drag=[c,fx,e.pointerId];cv.setPointerCapture(e.pointerId);cv.style.touchAction='none';break}}});
  on('pointermove',e=>{if(!drag||e.pointerId!==drag[2])return;const r=cv.getBoundingClientRect(),u=(e.clientX-r.left-W*drag[1])/.48,v=H*.49+.24*u-(e.clientY-r.top);api.emitir(drag[0],Math.round((Math.atan2(u,v)*180/Math.PI+360)%180))});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])on(n,()=>{drag=null;cv.style.touchAction='pan-y'});
  redimensionar();
  return {actualizar(e,f){estado=e;fisica=f;if(!activo)dibujar()},activar(si){if(si===activo)return;activo=si;ultimo=0;if(si)raf=requestAnimationFrame(bucle);else{cancelAnimationFrame(raf);dibujar()}},redimensionar,desmontar(){activo=false;cancelAnimationFrame(raf);abort.abort();cv.remove()}};
}
