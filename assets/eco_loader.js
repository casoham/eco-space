/* EcoSpace · cargador. Orden de motores 3D:
   1) copia local opcional de Three.js r128 en assets/vendor/three.min.js + OrbitControls.js (si el equipo la agrega);
   2) Three.js r128 desde CDN (requiere internet);
   3) eco_three_lite.js (incluido; funciona sin internet).
   Con ?motor=lite en la URL se fuerza el motor incluido (lo usan las pruebas, capturas y videos). */
(function () {
  const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
  const load = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
  window.EcoLoad = async function (base, extra, cb) {
    const force = /[?&]motor=lite\b/.test(location.search), ok = () => window.THREE && window.THREE.WebGLRenderer && window.THREE.OrbitControls;
    if (!force) {
      if (await load(base + 'vendor/three.min.js')) await load(base + 'vendor/OrbitControls.js');
      if (!(window.THREE && window.THREE.WebGLRenderer)) { delete window.THREE; if (await load(CDN[0])) await load(CDN[1]); }
    }
    if (!ok()) { if (!(window.THREE && window.THREE.WebGLRenderer)) delete window.THREE; await load(base + 'vendor/eco_three_lite.js'); }
    for (const f of ['ecospace_data.js', 'rutas.js', ...extra, 'eco_core.js']) if (!(await load(base + f))) { cb(new Error('No se pudo cargar ' + f)); return; }
    cb(null, window.THREE.isLite ? 'motor incluido (sin internet)' : 'Three.js r' + window.THREE.REVISION);
  };
})();
