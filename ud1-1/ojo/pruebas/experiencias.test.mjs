import assert from 'node:assert/strict';
import {crearLaboratorio,ESCENAS_LUZ,DISTANCIAS} from '../lab.js';
import {poblacion} from '../experiencias/microscopia.js';
import {RETOS,crearSeguimiento,evaluar} from '../retos.js';
let n=0;const ok=(v)=>{assert.ok(v);n++};const lab=crearLaboratorio();
for(let i=0;i<=240;i++){
 lab.usuario('zonaRetina',i*.05);const f=lab.getFisica(),m=f.retina.mosaico,p=poblacion(m),q=poblacion(m),cuenta=id=>p.filter(x=>x===id).length;
 ok(p.length===168);ok(p.every(x=>['rojo','verde','azul','baston'].includes(x)));ok(p.join()===q.join());ok(cuenta('baston')===168-Math.round(168*m.fraccionConos));ok(cuenta('azul')===Math.round((168-cuenta('baston'))*m.conos.azul));if(f.retina.sinBastones)ok(!p.includes('baston'));
}
for(const luz of Object.values(ESCENAS_LUZ)){
 lab.usuario('luminancia',luz);for(let t=0;t<400;t++)lab.tick(.01);const f=lab.getFisica();ok(!f.pupila.enMovimiento);ok(f.pupila.luzRelativa>0);ok(f.vision.saturacion>=0&&f.vision.saturacion<=1);
}
lab.usuario('luminancia',ESCENAS_LUZ.estrellas);ok(lab.getFisica().vision.saturacion===0);ok(lab.getFisica().vision.pesoBastones===1);
for(const d of DISTANCIAS){lab.setState({distancia:d,autoEnfoque:true});const f=lab.getFisica();ok(f.acomodacionNecesaria.alcanzable||f.enfoque.posicion==='detras');ok(Number.isFinite(f.enfoque.mancha))}
// Integración de los retos con el mismo flujo: iniciar, registrar eventos de usuario y avanzar antes de tick.
const seg=crearSeguimiento();lab.on('change',ev=>seg.registrar(ev));function inicio(id){const r=RETOS.find(r=>r.id===id);lab.configurar({bloquear:[]});lab.reiniciar();lab.setState(r.inicio);lab.configurar({bloquear:r.bloquear});seg.fijarInicio(lab.getState())}function verifica(id,res=null){return evaluar(id,lab.getState(),lab.getFisica(),seg,res).ok}function espera(){for(let i=0;i<350;i++){seg.avanzar(.01);lab.tick(.01)}}
inicio('cerca');ok(!verifica('cerca'));lab.enfocar();ok(verifica('cerca'));
inicio('limite');lab.usuario('distancia',100);lab.usuario('acomodacion',1);ok(verifica('limite'));
inicio('ciliar');ok(!verifica('ciliar','relaja'));lab.usuario('distancia',Infinity);ok(verifica('ciliar','relaja'));ok(!verifica('ciliar','contrae'));
inicio('pupila');lab.usuario('luminancia',ESCENAS_LUZ.sol);espera();lab.usuario('luminancia',ESCENAS_LUZ.estrellas);espera();ok(verifica('pupila','abrirse'));ok(!verifica('pupila','cerrarse'));
inicio('noche');lab.usuario('luminancia',ESCENAS_LUZ.estrellas);ok(verifica('noche','bastones'));ok(!verifica('noche','conos'));
inicio('centro');ok(!verifica('centro'));lab.usuario('zonaRetina',0);ok(verifica('centro'));
console.log(`ojo · integración de experiencias y mosaico: ${n} comprobaciones correctas`);
