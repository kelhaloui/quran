/* Remote colour codes, standard names and number-row alternatives. */
(function () {
  'use strict';
  var names = ['red','green','yellow','blue'];
  window.remoteColour = function (e) {
    if(e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return -1;
    var code = e.keyCode || e.which || 0;
    if (code >= 403 && code <= 406) return code-403;
    if (code >= 49 && code <= 52) return code-49;
    if (code >= 97 && code <= 100) return code-97;
    var candidates = [e.key || '',e.code || ''];
    for(var j=0;j<candidates.length;j++){
      var k = String(candidates[j]).toLowerCase().replace(/[ _-]/g,'');
      for(var i=0;i<4;i++){
        var name=names[i];
        if(k===name||k==='colorf'+i+name||k==='color'+name||k==='colour'+name||k==='key'+name||k==='vk'+name||k===name+'button'||k==='digit'+(i+1)||k===String(i+1))return i;
      }
    }
    return -1;
  };
}());
