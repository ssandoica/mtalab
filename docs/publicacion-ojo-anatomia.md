# Publicación · anatomía del ojo

Autorización de Sergio del 26/12/2026. Se publica exclusivamente la vista anatómica que Sergio aprobó en `d9c3f1a`, integrada en `ud1-1/#ojo`. Se trasladan de esa rama únicamente los archivos de ojo y su documentación; no los cambios de difracción. Se mantiene la maqueta original y se añade `anatomia-ui.js` para montar/desmontar desde el hash y `anatomia-ui.css` con estilos acotados. Mismo motor, perfiles, materiales, geometría y controles de la maqueta. Los experimentos nuevos de la PR #36 no se publican todavía.

Pruebas: física 2642 y geometría 2527 verificadas en Node; sintaxis JS de la ruta y módulo válida. Pendiente comprobar WebGL y móvil en este entorno (Chromium local no instalado, navegador remoto sin WebGL). La ruta integra un aviso de compatibilidad sin inutilizar las fichas y los controles si no hay WebGL. No hay imagen invertida, analogía cámara ni coroides.
