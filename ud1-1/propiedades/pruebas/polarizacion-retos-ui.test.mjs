// node ud1-1/propiedades/pruebas/polarizacion-retos-ui.test.mjs
import assert from 'node:assert/strict';
import { crearSesionRetos } from '../polarizacion/retos-ui.js';
import { ESTADO_INICIAL, calcular, valorValido } from '../polarizacion/lab.js';
import { RETOS } from '../polarizacion/retos.js';
let n=0; const igual=(a,b)=>{assert.deepEqual(a,b);n++};const ok=x=>{assert.ok(x);n++};
const copia=e=>JSON.parse(JSON.stringify(e));
function simulador() {
  let e=copia(ESTADO_INICIAL), locks=[], listeners=new Set();
  const emitir=(origen,control,anterior)=>{for(const f of listeners)f({origen,control,anterior,estado:copia(e),fisica:calcular(e)})};
  function asignar(c,v) {const [g,k]=c.split('.');if(k)e[g][k]=valorValido(c,v);else e[g]=valorValido(c,v)}
  return {
    on(t,f){if(t==='change')listeners.add(f)},off(t,f){listeners.delete(f)},getState:()=>copia(e),getFisica:()=>calcular(e),
    configurar({bloquear=[]}={}){locks=[...bloquear]},
    setState(p){const antes=copia(e);for(const [g,v] of Object.entries(p)){if(v&&typeof v==='object'){for(const [k,x] of Object.entries(v))asignar(g+'.'+k,x)}else asignar(g,v)}emitir('api','setState',antes)},
    mover(c,v){if(locks.includes(c))return false;const antes=copia(e);asignar(c,v);emitir('usuario',c,antes);return true},
    get bloqueados(){return locks},get oyentes(){return listeners.size}
  }
}
const ctl=simulador(), avisos=[], s=crearSesionRetos(ctl,e=>avisos.push(e));
igual(ctl.oyentes,1); igual(s.getState(),{activo:null,completados:[],resultado:null}); ok(!s.comprobar().ok);
for(const r of RETOS) {
  s.iniciar(r.id);igual(s.getState().activo,r.id);igual(ctl.getState().montaje,r.montaje);igual(ctl.getState().pausa,false);igual(ctl.bloqueados,r.bloquear);
  ok(!ctl.mover('montaje','fotografia'));ok(!s.comprobar().ok);ok(s.getState().resultado.texto.length>0);
  if(r.id==='extincion'){
    ctl.setState({banco:{analizador:90}});ok(!s.comprobar().ok);
    ctl.mover('banco.analizador',60);igual(s.getState().resultado,null);ok(!s.comprobar().ok);ctl.mover('banco.analizador',90);
  }else if(r.id==='mitad'){
    ctl.mover('banco.analizador',60);ok(!s.comprobar().ok);ctl.mover('banco.analizador',45);
  }else if(r.id==='reflejo'){
    ctl.mover('camara.filtro',90);ok(!s.comprobar().ok);ctl.mover('camara.theta',53);
  }else{
    ctl.mover('camara.theta',0);ctl.mover('camara.filtro',30);ok(!s.comprobar().ok);ctl.mover('camara.filtro',90);
  }
  ok(s.comprobar().ok);ok(s.getState().resultado.ok);ok(s.getState().completados.includes(r.id));
  const previo=s.getState().completados.length;ok(s.comprobar().ok);igual(s.getState().completados.length,previo);
}
igual(s.getState().completados.length,4);s.libre();igual(ctl.bloqueados,[]);igual(s.getState().activo,null);igual(s.getState().completados.length,4);
ok(ctl.mover('montaje','fotografia'));s.reiniciar();igual(s.getState().completados,[]);igual(ctl.bloqueados,[]);
s.iniciar('extincion');s.desmontar();igual(ctl.oyentes,0);igual(ctl.bloqueados,[]);const antes=avisos.length;ctl.mover('banco.analizador',90);igual(avisos.length,antes);
s.desmontar();igual(ctl.oyentes,0);console.log('polarización · sesión de retos: '+n+' comprobaciones correctas');
