/* eco_three_lite.js · Renderizador WebGL2 de respaldo para Eco Space (código propio del entregable, sin dependencias).
   Implementa el SUBCONJUNTO de la API de Three.js r128 que usan eco_core.js y eco_ambiente.js, con la misma
   convención de color (colores sRGB→lineal, salida sRGB) y de iluminación (hemisférica + direccional con sombra PCF).
   Se usa solo si Three.js no está disponible (sin internet) o si la URL lleva ?motor=lite (pruebas, capturas y videos).
   Si Three.js real ya está cargado, este archivo solo añade OrbitControls cuando falten. */
(function () {
'use strict';
// ════════════════════════════════════════════ OrbitControls genérico (vale para Three real y para lite)
function makeOrbit(T) {
  return class OrbitControls {
    constructor(camera, dom) {
      Object.assign(this, { object: camera, domElement: dom, enabled: true, target: new T.Vector3(), enableDamping: false, dampingFactor: .05,
        minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI, screenSpacePanning: true, rotateSpeed: 1, zoomSpeed: 1, panSpeed: 1 });
      this._dTheta = 0; this._dPhi = 0; this._scale = 1; this._pan = new T.Vector3(); this._state = 0; this._p = { x: 0, y: 0 }; this._touches = new Map(); this._pinch = 0;
      const el = dom, rect = () => el.getBoundingClientRect();
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('pointerdown', e => { if (!this.enabled) return; this._touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this._touches.size === 2) { const [a, b] = [...this._touches.values()]; this._pinch = Math.hypot(a.x - b.x, a.y - b.y); this._state = 3; }
        else this._state = (e.button === 2 || e.ctrlKey || e.metaKey || e.shiftKey) ? 2 : e.button === 1 ? 4 : 1;
        this._p = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
      el.addEventListener('pointermove', e => { if (!this.enabled || !this._state) return; const prev = this._touches.get(e.pointerId); if (prev) this._touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this._state === 3 && this._touches.size === 2) { const [a, b] = [...this._touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this._pinch) this._scale *= this._pinch / d; this._pinch = d; return; }
        const dx = e.clientX - this._p.x, dy = e.clientY - this._p.y, h = rect().height || 1; this._p = { x: e.clientX, y: e.clientY };
        if (this._state === 1) { this._dTheta -= 2 * Math.PI * dx / h * this.rotateSpeed; this._dPhi -= 2 * Math.PI * dy / h * this.rotateSpeed; }
        else if (this._state === 2) this._panBy(dx, dy, h); else if (this._state === 4) this._scale *= Math.pow(.95, -dy * .2 * this.zoomSpeed); });
      const up = e => { this._touches.delete(e.pointerId); if (this._touches.size === 0) this._state = 0; else if (this._touches.size === 1) { this._state = 1; const [a] = [...this._touches.values()]; this._p = { x: a.x, y: a.y }; } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); this._scale *= e.deltaY > 0 ? 1 / .95 : .95; }, { passive: false });
    }
    _panBy(dx, dy, h) { const c = this.object, off = c.position.clone().sub(this.target), dist = off.length() * Math.tan((c.fov || 50) / 2 * Math.PI / 180);
      c.updateMatrixWorld && c.updateMatrixWorld(); const e = c.matrixWorld.elements;
      const right = new T.Vector3(e[0], e[1], e[2]), upv = new T.Vector3(e[4], e[5], e[6]);
      this._pan.add(right.multiplyScalar(-2 * dx * dist / h * this.panSpeed)).add(upv.multiplyScalar(2 * dy * dist / h * this.panSpeed)); }
    update() {
      const c = this.object, off = c.position.clone().sub(this.target); let r = off.length() || 1e-6, theta = Math.atan2(off.x, off.z), phi = Math.acos(Math.max(-1, Math.min(1, off.y / r)));
      const k = this.enableDamping ? this.dampingFactor : 1;
      theta += this._dTheta * k; phi += this._dPhi * k; phi = Math.max(Math.max(1e-6, this.minPolarAngle), Math.min(Math.min(Math.PI - 1e-6, this.maxPolarAngle), phi));
      r = Math.max(this.minDistance, Math.min(this.maxDistance, r * (1 + (this._scale - 1) * (this.enableDamping ? 1 : 1)))); this._scale = 1;
      this.target.add(this._pan.clone().multiplyScalar(k));
      c.position.set(this.target.x + r * Math.sin(phi) * Math.sin(theta), this.target.y + r * Math.cos(phi), this.target.z + r * Math.sin(phi) * Math.cos(theta)); c.lookAt(this.target);
      if (this.enableDamping) { this._dTheta *= 1 - k; this._dPhi *= 1 - k; this._pan.multiplyScalar(1 - k); } else { this._dTheta = 0; this._dPhi = 0; this._pan.set(0, 0, 0); }
      return true; }
    dispose() {}
  };
}
if (window.THREE && window.THREE.WebGLRenderer) { if (!window.THREE.OrbitControls) window.THREE.OrbitControls = makeOrbit(window.THREE); return; }

// ════════════════════════════════════════════ Matemática
class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } clone() { return new Vector2(this.x, this.y); } }
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; } sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  addVectors(a, b) { return this.set(a.x + b.x, a.y + b.y, a.z + b.z); } subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; } length() { return Math.hypot(this.x, this.y, this.z); } lengthSq() { return this.dot(this); }
  normalize() { const l = this.length() || 1; return this.multiplyScalar(1 / l); } distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); } cross(v) { return this.crossVectors(this.clone(), v); }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
  lerpVectors(a, b, t) { return this.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t); }
  applyMatrix4(m) { const e = m.elements, x = this.x, y = this.y, z = this.z, w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15] || 1);
    return this.set((e[0] * x + e[4] * y + e[8] * z + e[12]) * w, (e[1] * x + e[5] * y + e[9] * z + e[13]) * w, (e[2] * x + e[6] * y + e[10] * z + e[14]) * w); }
  project(cam) { cam.updateMatrixWorld(); return this.applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); }
}
class Matrix4 {
  constructor() { this.elements = new Float32Array(16); this.identity(); }
  identity() { this.elements.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); return this; } copy(m) { this.elements.set(m.elements); return this; } clone() { return new Matrix4().copy(this); }
  multiplyMatrices(a, b) { const ae = a.elements, be = b.elements, r = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += ae[k * 4 + i] * be[j * 4 + k]; r[j * 4 + i] = s; } this.elements.set(r); return this; }
  invert() { const m = this.elements, inv = new Float32Array(16);
    inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
    inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
    inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
    inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
    inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
    inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
    inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
    inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
    inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
    inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
    inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
    inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
    inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
    inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
    inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
    inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
    let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12]; det = det ? 1 / det : 0; for (let i = 0; i < 16; i++) m[i] = inv[i] * det; return this; }
  compose(p, rx, ry, rz, s, rot) {             // R = Rx·Ry·Rz (orden «XYZ» de Three) o matriz de rotación explícita
    const e = this.elements; let a, b, c, d, f, g2;
    if (rot) { const r = rot; e.set([r[0] * s.x, r[1] * s.x, r[2] * s.x, 0, r[3] * s.y, r[4] * s.y, r[5] * s.y, 0, r[6] * s.z, r[7] * s.z, r[8] * s.z, 0, p.x, p.y, p.z, 1]); return this; }
    a = Math.cos(rx); b = Math.sin(rx); c = Math.cos(ry); d = Math.sin(ry); f = Math.cos(rz); g2 = Math.sin(rz);
    const ae = a * f, af = a * g2, be = b * f, bf = b * g2;
    e[0] = c * f * s.x; e[4] = -c * g2 * s.y; e[8] = d * s.z; e[1] = (af + be * d) * s.x; e[5] = (ae - bf * d) * s.y; e[9] = -b * c * s.z;
    e[2] = (bf - ae * d) * s.x; e[6] = (be + af * d) * s.y; e[10] = a * c * s.z; e[3] = 0; e[7] = 0; e[11] = 0; e[12] = p.x; e[13] = p.y; e[14] = p.z; e[15] = 1; return this; }
  perspective(fov, asp, n, f) { const t = 1 / Math.tan(fov * Math.PI / 360), e = this.elements; e.set([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); return this; }
  ortho(l, r, t, b, n, f) { const e = this.elements; e.set([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]); return this; }
}
const lookRot = (eye, tgt, up) => {           // matriz de rotación 3×3 (columnas: derecha, arriba, −dirección)
  let zx = eye.x - tgt.x, zy = eye.y - tgt.y, zz = eye.z - tgt.z, l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  let xx = up.y * zz - up.z * zy, xy = up.z * zx - up.x * zz, xz = up.x * zy - up.y * zx; l = Math.hypot(xx, xy, xz);
  if (l < 1e-8) { zx += 1e-4; xx = up.y * zz - up.z * zy; xy = up.z * zx - up.x * zz; xz = up.x * zy - up.y * zx; l = Math.hypot(xx, xy, xz) || 1; } xx /= l; xy /= l; xz /= l;
  return [xx, xy, xz, zy * xz - zz * xy, zz * xx - zx * xz, zx * xy - zy * xx, zx, zy, zz]; };
const s2l = c => c < .04045 ? c * .0773993808 : Math.pow(c * .9478672986 + .0521327014, 2.4);
class Color {
  constructor(r, g, b) { this.r = 1; this.g = 1; this.b = 1; if (g !== undefined) { this.r = r; this.g = g; this.b = b; } else if (r !== undefined) this.set(r); }
  set(v) { if (v instanceof Color) return this.copy(v); if (typeof v === 'number') return this.setHex(v); let s = String(v).trim();
    if (s[0] === '#') { if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]; return this.setHex(parseInt(s.slice(1), 16)); }
    const m = s.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(',').map(parseFloat); this.r = p[0] / 255; this.g = p[1] / 255; this.b = p[2] / 255; } return this; }
  setHex(h) { this.r = (h >> 16 & 255) / 255; this.g = (h >> 8 & 255) / 255; this.b = (h & 255) / 255; return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } clone() { return new Color(this.r, this.g, this.b); }
  convertSRGBToLinear() { this.r = s2l(this.r); this.g = s2l(this.g); this.b = s2l(this.b); return this; }
  multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; } lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
}
// ════════════════════════════════════════════ Grafo de escena
let _id = 1;
class Object3D {
  constructor() { this.id = _id++; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); const r = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
    this.rotation = r; this.children = []; this.parent = null; this.visible = true; this.castShadow = false; this.receiveShadow = false; this.renderOrder = 0; this.userData = {};
    this.matrix = new Matrix4(); this.matrixWorld = new Matrix4(); this.up = new Vector3(0, 1, 0); this._rot = null; this.frustumCulled = true; }
  add(...o) { for (const c of o) { if (!c || c === this) continue; if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); } return this; }
  remove(...o) { for (const c of o) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } } return this; }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
  lookAt(x, y, z) { const t = x instanceof Vector3 ? x : new Vector3(x, y, z); this.updateMatrixWorld(); const wp = new Vector3(this.matrixWorld.elements[12], this.matrixWorld.elements[13], this.matrixWorld.elements[14]);
    const r = this.isCamera ? lookRot(wp, t, this.up) : lookRot(t, wp, this.up); this._rot = r; }
  updateMatrixWorld() { this.matrix.compose(this.position, this.rotation.x, this.rotation.y, this.rotation.z, this.scale, this._rot);
    if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix);
    for (const c of this.children) c.updateMatrixWorld(); }
  getWorldDirection(t) { this.updateMatrixWorld(); const e = this.matrixWorld.elements, s = this.isCamera ? -1 : 1; return t.set(e[8] * s, e[9] * s, e[10] * s).normalize(); }
  getWorldPosition(t) { this.updateMatrixWorld(); const e = this.matrixWorld.elements; return t.set(e[12], e[13], e[14]); }
}
// la rotación Euler deja de ser válida si alguien la cambia después de lookAt → la invalidamos al escribir rotation
const _rotProxy = o => { const r = o.rotation; for (const k of ['x', 'y', 'z']) { let v = 0; Object.defineProperty(r, k, { get: () => v, set: n => { v = n; o._rot = null; } }); } };
class Group extends Object3D { constructor() { super(); _rotProxy(this); } }
class Scene extends Object3D { constructor() { super(); this.background = null; this.fog = null; } }
class Mesh extends Object3D { constructor(g, m) { super(); _rotProxy(this); this.geometry = g; this.material = m; this.isMesh = true; } }
class Line extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isLine = true; } }
class Sprite extends Object3D { constructor(m) { super(); this.material = m; this.isSprite = true; this.center = new Vector2(.5, .5); } }
class PerspectiveCamera extends Object3D {
  constructor(fov = 50, aspect = 1, near = .1, far = 2000) { super(); Object.assign(this, { fov, aspect, near, far, isCamera: true }); this.projectionMatrix = new Matrix4(); this.matrixWorldInverse = new Matrix4(); this.updateProjectionMatrix(); this._rot = [1, 0, 0, 0, 1, 0, 0, 0, 1]; }
  updateProjectionMatrix() { this.projectionMatrix.perspective(this.fov, this.aspect, this.near, this.far); }
  updateMatrixWorld() { super.updateMatrixWorld(); this.matrixWorldInverse.copy(this.matrixWorld).invert(); }
}
class HemisphereLight extends Object3D { constructor(sky, ground, intensity = 1) { super(); this.color = new Color(sky); this.groundColor = new Color(ground); this.intensity = intensity; this.isHemi = true; } }
class DirectionalLight extends Object3D { constructor(color, intensity = 1) { super(); this.color = new Color(color); this.intensity = intensity; this.isDir = true; this.target = new Object3D();
  this.shadow = { camera: { left: -50, right: 50, top: 50, bottom: -50, near: .5, far: 500 }, mapSize: { width: 2048, height: 2048, set(w, h) { this.width = w; this.height = h; } }, bias: 0, normalBias: 0 }; } }
class AmbientLight extends Object3D { constructor(color, intensity = 1) { super(); this.color = new Color(color); this.intensity = intensity; this.isAmb = true; } }
class Fog { constructor(color, near = 1, far = 1000) { this.color = new Color(color); this.near = near; this.far = far; } }
// ════════════════════════════════════════════ Geometría
class BufferAttribute {
  constructor(arr, itemSize) { this.array = arr; this.itemSize = itemSize; this.count = arr.length / itemSize; this.version = 0; }
  set needsUpdate(v) { if (v) this.version++; }
  getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; }
  setXY(i, x, y) { const k = i * this.itemSize; this.array[k] = x; this.array[k + 1] = y; return this; }
  setXYZ(i, x, y, z) { const k = i * this.itemSize; this.array[k] = x; this.array[k + 1] = y; this.array[k + 2] = z; return this; }
}
class Float32BufferAttribute extends BufferAttribute { constructor(a, s) { super(a instanceof Float32Array ? a : new Float32Array(a), s); } }
class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; this.groups = []; this.id = _id++; this.version = 0; this.boundingSphere = null; }
  setAttribute(n, a) { this.attributes[n] = a; this.boundingSphere = null; return this; } getAttribute(n) { return this.attributes[n]; }
  setIndex(i) { this.index = Array.isArray(i) ? { array: Uint32Array.from(i), count: i.length, version: 0 } : i; return this; }
  addGroup(start, count, materialIndex = 0) { this.groups.push({ start, count, materialIndex }); }
  setFromPoints(pts) { const a = new Float32Array(pts.length * 3); pts.forEach((p, i) => { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z || 0; }); return this.setAttribute('position', new Float32BufferAttribute(a, 3)); }
  computeVertexNormals() { const p = this.attributes.position.array, n = new Float32Array(p.length), idx = this.index ? this.index.array : null, cnt = idx ? idx.length : p.length / 3;
    for (let t = 0; t < cnt; t += 3) { const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2;
      const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k * 3] += nx; n[k * 3 + 1] += ny; n[k * 3 + 2] += nz; } }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    this.attributes.normal = new Float32BufferAttribute(n, 3); return this; }
  computeBoundingSphere() { const p = this.attributes.position.array; let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
    for (let i = 0; i < p.length; i += 3) { mnx = Math.min(mnx, p[i]); mxx = Math.max(mxx, p[i]); mny = Math.min(mny, p[i + 1]); mxy = Math.max(mxy, p[i + 1]); mnz = Math.min(mnz, p[i + 2]); mxz = Math.max(mxz, p[i + 2]); }
    const c = new Vector3((mnx + mxx) / 2, (mny + mxy) / 2, (mnz + mxz) / 2); this.boundingSphere = { center: c, radius: Math.hypot(mxx - mnx, mxy - mny, mxz - mnz) / 2 }; }
  translate(x, y, z) { const p = this.attributes.position.array; for (let i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z; } this.boundingSphere = null; return this; }
  rotateX(a) { const p = this.attributes.position.array, n = this.attributes.normal && this.attributes.normal.array, c = Math.cos(a), s = Math.sin(a);
    for (const q of [p, n]) if (q) for (let i = 0; i < q.length; i += 3) { const y = q[i + 1], z = q[i + 2]; q[i + 1] = c * y - s * z; q[i + 2] = s * y + c * z; } this.boundingSphere = null; return this; }
  dispose() {}
}
function fromGrid(rows, cols, get, idx, pos, nor, uv) { const o = pos.length / 3; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const v = get(i, j); pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); uv.push(j / (cols - 1), i / (rows - 1)); }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = o + i * cols + j, b = a + 1, c = a + cols, d = c + 1; idx.push(a, b, d, a, d, c); } }
function mk(pos, nor, uv, idx) { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
class BoxGeometry extends BufferGeometry { constructor(w = 1, h = 1, d = 1) { super(); const pos = [], nor = [], uv = [], idx = [], X = w / 2, Y = h / 2, Z = d / 2;
  const face = (o, u, v, n) => fromGrid(2, 2, (i, j) => [o[0] + u[0] * j + v[0] * i, o[1] + u[1] * j + v[1] * i, o[2] + u[2] * j + v[2] * i, ...n], idx, pos, nor, uv);
  face([X, -Y, Z], [0, 0, -d], [0, h, 0], [1, 0, 0]); face([-X, -Y, -Z], [0, 0, d], [0, h, 0], [-1, 0, 0]); face([-X, Y, Z], [w, 0, 0], [0, 0, -d], [0, 1, 0]);
  face([-X, -Y, -Z], [w, 0, 0], [0, 0, d], [0, -1, 0]); face([-X, -Y, Z], [w, 0, 0], [0, h, 0], [0, 0, 1]); face([X, -Y, -Z], [-w, 0, 0], [0, h, 0], [0, 0, -1]);
  Object.assign(this, mk(pos, nor, uv, idx)); this.groups = []; for (let i = 0; i < 6; i++) this.addGroup(i * 6, 6, i); } }
class LatheLike extends BufferGeometry { constructor(prof, seg, a0 = 0, al = Math.PI * 2) { super(); const pos = [], nor = [], uv = [], idx = [];   // prof: [[r, y, nr, ny]] (normal en el plano)
  fromGrid(prof.length, seg + 1, (i, j) => { const t = a0 + al * j / seg, [r, y, nr, ny] = prof[i], s = Math.sin(t), c = Math.cos(t); return [r * s, y, r * c, nr * s, ny, nr * c]; }, idx, pos, nor, uv);
  Object.assign(this, mk(pos, nor, uv, idx)); } }
class CylinderGeometry extends BufferGeometry { constructor(rt = 1, rb = 1, h = 1, rs = 16, hs = 1, open = false) { super(); const sl = (rb - rt) / h, nl = Math.hypot(1, sl), pr = [];
  for (let i = 0; i <= hs; i++) { const y = -h / 2 + h * i / hs, r = rb + (rt - rb) * i / hs; pr.push([r, y, 1 / nl, sl / nl]); }
  const parts = [new LatheLike(pr, rs)]; if (!open) { if (rt > 0) parts.push(new LatheLike([[0, h / 2, 0, 1], [rt, h / 2, 0, 1]], rs)); if (rb > 0) parts.push(new LatheLike([[rb, -h / 2, 0, -1], [0, -h / 2, 0, -1]], rs)); }
  Object.assign(this, merge(parts)); } }
class SphereGeometry extends BufferGeometry { constructor(r = 1, ws = 16, hs = 12, p0 = 0, pl = Math.PI * 2, t0 = 0, tl = Math.PI) { super(); const pr = [];
  for (let i = 0; i <= hs; i++) { const t = t0 + tl * (1 - i / hs); pr.push([r * Math.sin(t), r * Math.cos(t), Math.sin(t), Math.cos(t)]); } Object.assign(this, new LatheLike(pr, ws, p0, pl)); } }
class ConeGeometry extends CylinderGeometry { constructor(r = 1, h = 1, rs = 16) { super(0, r, h, rs); } }
class PlaneGeometry extends BufferGeometry { constructor(w = 1, h = 1) { super(); const pos = [], nor = [], uv = [], idx = []; fromGrid(2, 2, (i, j) => [-w / 2 + w * j, -h / 2 + h * i, 0, 0, 0, 1], idx, pos, nor, uv); Object.assign(this, mk(pos, nor, uv, idx)); } }
class CircleGeometry extends BufferGeometry { constructor(r = 1, seg = 32) { super(); Object.assign(this, new LatheLike([[0, 0, 0, 1], [r, 0, 0, 1]], seg)); this.rotateX(Math.PI / 2); } }
class TorusGeometry extends BufferGeometry { constructor(R = 1, tube = .4, rs = 8, ts = 24) { super(); const pos = [], nor = [], uv = [], idx = [];
  fromGrid(rs + 1, ts + 1, (i, j) => { const v = i / rs * Math.PI * 2, u = j / ts * Math.PI * 2, cx = R * Math.cos(u), cy = R * Math.sin(u), nx = Math.cos(v) * Math.cos(u), ny = Math.cos(v) * Math.sin(u), nz = Math.sin(v);
    return [cx + tube * nx, cy + tube * ny, tube * nz, nx, ny, nz]; }, idx, pos, nor, uv); Object.assign(this, mk(pos, nor, uv, idx)); } }
function merge(gs) { const pos = [], nor = [], uv = [], idx = []; let o = 0; for (const g of gs) { const p = g.attributes.position.array; pos.push(...p); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const k of g.index.array) idx.push(k + o); o += p.length / 3; } return mk(pos, nor, uv, idx); }
class Shape { constructor(pts = []) { this.pts = pts.map(p => [p.x, p.y]); } }
function earcut(P) {                          // triangulación por recorte de orejas para polígonos simples (sin agujeros)
  const n = P.length; let area = 0; for (let i = 0, j = n - 1; i < n; j = i++) area += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]);
  const V = []; for (let i = 0; i < n; i++) V.push(area > 0 ? i : n - 1 - i);   // orden antihorario
  const T = [], cross = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  const inside = (a, b, c, p) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0; while (V.length > 3 && guard++ < 100000) { let cut = false;
    for (let i = 0; i < V.length; i++) { const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length]; if (cross(a, b, c) <= 1e-12) continue;
      let ok = true; for (const k of V) { if (k === a || k === b || k === c) continue; if (inside(a, b, c, k)) { ok = false; break; } }
      if (ok) { T.push(a, b, c); V.splice(i, 1); cut = true; break; } }
    if (!cut) { const a = V[0], b = V[1], c = V[2]; T.push(a, b, c); V.splice(1, 1); } }
  if (V.length === 3) T.push(V[0], V[1], V[2]); return T; }
class ExtrudeGeometry extends BufferGeometry { constructor(shape, o = {}) { super(); const P = shape.pts.slice(); if (P.length > 2 && P[0][0] === P[P.length - 1][0] && P[0][1] === P[P.length - 1][1]) P.pop();
  const D = o.depth ?? 1, tri = earcut(P), pos = [], uv = [];
  for (let t = 0; t < tri.length; t += 3) { for (const k of [tri[t], tri[t + 2], tri[t + 1]]) { pos.push(P[k][0], P[k][1], 0); uv.push(P[k][0], P[k][1]); } }       // tapa inferior (z = 0)
  for (let t = 0; t < tri.length; t += 3) { for (const k of [tri[t], tri[t + 1], tri[t + 2]]) { pos.push(P[k][0], P[k][1], D); uv.push(P[k][0], P[k][1]); } }       // tapa superior (z = profundidad)
  const capCount = pos.length / 3;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; for (const [x, y, z] of [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], D], [a[0], a[1], 0], [b[0], b[1], D], [a[0], a[1], D]]) { pos.push(x, y, z); uv.push(0, z); } }
  this.setAttribute('position', new Float32BufferAttribute(pos, 3)); this.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  this.addGroup(0, capCount, 0); this.addGroup(capCount, pos.length / 3 - capCount, 1); this.computeVertexNormals(); } }
// ════════════════════════════════════════════ Materiales y texturas
class Material { constructor(o = {}) { Object.assign(this, { color: new Color(0xffffff), opacity: 1, transparent: false, depthTest: true, depthWrite: true, side: 0, map: null, visible: true, roughness: 1, metalness: 0, emissive: new Color(0, 0, 0) });
  for (const k in o) { if (k === 'color' || k === 'emissive') this[k] = o[k] instanceof Color ? o[k] : new Color(o[k]); else this[k] = o[k]; } this.id = _id++; } dispose() {} clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this, { id: _id++ }); } }
class MeshStandardMaterial extends Material { constructor(o) { super(o); this.lit = true; } }
class MeshLambertMaterial extends MeshStandardMaterial {}
class MeshBasicMaterial extends Material { constructor(o) { super(o); this.lit = false; } }
class LineBasicMaterial extends Material { constructor(o) { super(o); this.lit = false; } }
class SpriteMaterial extends Material { constructor(o) { super(o); this.lit = false; this.transparent = true; } }
class Texture { constructor(img) { this.image = img || null; this.encoding = 3000; this.anisotropy = 1; this.version = img ? 1 : 0; this.id = _id++; this.onUpdate = null; } set needsUpdate(v) { if (v) this.version++; } dispose() {} }
class CanvasTexture extends Texture { constructor(c) { super(c); } }
class TextureLoader { load(url, onLoad) { const t = new Texture(), im = new Image(); im.onload = () => { t.image = im; t.version++; onLoad && onLoad(t); }; im.src = url; return t; } }
class Clock { constructor() { this.t = performance.now(); } getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return d; } }
// ════════════════════════════════════════════ Shaders
const VS = `#version 300 es
in vec3 position; in vec3 normal; in vec2 uv;
uniform mat4 model, view, proj, shadowVP; uniform mat3 nmat; uniform float normalBias;
out vec3 vN; out vec3 vW; out vec2 vUv; out vec4 vS; out float vDepth;
void main(){ vec4 w = model*vec4(position,1.); vW = w.xyz; vN = normalize(nmat*normal); vUv = uv;
  vS = shadowVP*vec4(w.xyz + vN*normalBias,1.); vec4 v = view*w; vDepth = -v.z; gl_Position = proj*v; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec3 vW; in vec2 vUv; in vec4 vS; in float vDepth;
uniform vec3 color; uniform float opacity; uniform int lit, hasMap, mapSRGB, receive, shadowOn, fogOn;
uniform sampler2D map; uniform sampler2DShadow smap; uniform float bias, texel;
uniform vec3 hemiSky, hemiGround, dirDir, dirCol, ambCol; uniform vec3 fogCol; uniform float fogNear, fogFar;
out vec4 frag;
vec3 s2l(vec3 c){ return mix(c*0.0773993808, pow(c*0.9478672986+0.0521327014, vec3(2.4)), vec3(greaterThan(c, vec3(0.04045)))); }
vec3 l2s(vec3 c){ c = clamp(c,0.,1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-0.055, vec3(greaterThan(c, vec3(0.0031308)))); }
float shadow(){ if(shadowOn==0||receive==0) return 1.; vec3 p = vS.xyz/vS.w*0.5+0.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
  float s=0.; for(int i=0;i<2;i++) for(int j=0;j<2;j++) s += texture(smap, vec3(p.xy+(vec2(i,j)-.5)*texel*1.5, p.z-bias)); return s*.25; }
void main(){ vec4 base = vec4(color, opacity);
  if(hasMap==1){ vec4 t = texture(map, vUv); if(mapSRGB==1) t.rgb = s2l(t.rgb); base *= t; }
  if(base.a < 0.01) discard;
  vec3 c = base.rgb;
  if(lit==1){ vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
    vec3 irr = mix(hemiGround, hemiSky, 0.5*N.y+0.5) + ambCol; float nl = max(dot(N, dirDir), 0.); irr += dirCol*nl*shadow(); c = base.rgb*irr; }
  if(fogOn==1){ float f = smoothstep(fogNear, fogFar, vDepth); c = mix(c, fogCol, f); }
  frag = vec4(l2s(c), base.a); }`;
const VS_D = `#version 300 es
in vec3 position; uniform mat4 model, lightVP; void main(){ gl_Position = lightVP*model*vec4(position,1.); }`;
const FS_D = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(1.); }`;
const VS_S = `#version 300 es
in vec3 position; in vec2 uv; uniform mat4 view, proj; uniform vec3 center; uniform vec2 scale; out vec2 vUv;
void main(){ vUv = uv; vec4 v = view*vec4(center,1.); v.xy += position.xy*scale; gl_Position = proj*v; }`;
const FS_S = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D map; uniform vec3 color; uniform float opacity; uniform int fogOn; uniform vec3 fogCol; uniform float fogNear, fogFar, depth; out vec4 o;
vec3 s2l(vec3 c){ return mix(c*0.0773993808, pow(c*0.9478672986+0.0521327014, vec3(2.4)), vec3(greaterThan(c, vec3(0.04045)))); }
vec3 l2s(vec3 c){ c = clamp(c,0.,1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-0.055, vec3(greaterThan(c, vec3(0.0031308)))); }
void main(){ vec4 t = texture(map, vUv); vec3 c = s2l(t.rgb)*color; o = vec4(l2s(c), t.a*opacity); if(o.a<0.01) discard; }`;
// ════════════════════════════════════════════ Renderizador
class WebGLRenderer {
  constructor(o = {}) {
    const cv = o.canvas || document.createElement('canvas'); this.domElement = cv; cv.style.display = 'block';
    const gl = cv.getContext('webgl2', { antialias: o.antialias !== false && !/[?&]sinaa\b/.test(location.search), preserveDrawingBuffer: !!o.preserveDrawingBuffer, alpha: false, powerPreference: o.powerPreference || 'default' });
    if (!gl) throw new Error('WebGL2 no disponible'); this.gl = gl; this.pixelRatio = 1; this.outputEncoding = 3001; this.shadowMap = { enabled: false, type: 1, autoUpdate: true }; this.info = { render: { calls: 0, triangles: 0 } };
    this.isLite = true; this._buf = new WeakMap(); this._tex = new WeakMap(); this._loop = null; this._shadow = null; this._clear = new Color(0, 0, 0);
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.bindAttribLocation(p, 0, 'position'); gl.bindAttribLocation(p, 1, 'normal'); gl.bindAttribLocation(p, 2, 'uv'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this._P = prog(VS, FS); this._D = prog(VS_D, FS_D); this._S = prog(VS_S, FS_S);
    this._white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this._white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    const q = new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), quv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
    this._quad = { vao: gl.createVertexArray() }; gl.bindVertexArray(this._quad.vao); for (const [loc, data, n] of [[0, q, 3], [2, quv, 2]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  getContext() { return this.gl; } setPixelRatio(r) { this.pixelRatio = r; } getPixelRatio() { return this.pixelRatio; } setClearColor(c) { this._clear = new Color(c); }
  setSize(w, h, upd = true) { this.domElement.width = Math.floor(w * this.pixelRatio); this.domElement.height = Math.floor(h * this.pixelRatio); if (upd) { this.domElement.style.width = w + 'px'; this.domElement.style.height = h + 'px'; } }
  setAnimationLoop(fn) { this._loop = fn; if (fn && !this._raf) { const step = () => { if (!this._loop) { this._raf = 0; return; } this._loop(performance.now()); this._raf = requestAnimationFrame(step); }; this._raf = requestAnimationFrame(step); } }
  dispose() { this._loop = null; }
  _geo(g) { const gl = this.gl; let b = this._buf.get(g); const pv = g.attributes.position.version + (g.attributes.normal ? g.attributes.normal.version : 0) * 1e6;
    if (b && b.v === pv && b.n === !!g.attributes.normal) return b;
    if (!b) b = { vao: gl.createVertexArray(), bufs: [] }; gl.bindVertexArray(b.vao);
    const set = (loc, a, n) => { if (!a) { gl.disableVertexAttribArray(loc); return; } let buf = b.bufs[loc]; if (!buf) buf = b.bufs[loc] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, a.array, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
    set(0, g.attributes.position, 3); set(1, g.attributes.normal, 3); set(2, g.attributes.uv, 2);
    if (!g.attributes.normal) gl.vertexAttrib3f(1, 0, 1, 0); if (!g.attributes.uv) gl.vertexAttrib2f(2, 0, 0);
    if (g.index) { if (!b.ib) b.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ib); const ia = g.index.array instanceof Uint32Array ? g.index.array : Uint32Array.from(g.index.array); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ia, gl.STATIC_DRAW); b.count = ia.length; }
    else b.count = g.attributes.position.count; b.indexed = !!g.index; b.v = pv; b.n = !!g.attributes.normal; gl.bindVertexArray(null); this._buf.set(g, b); if (!g.boundingSphere) g.computeBoundingSphere(); return b; }
  _texture(t) { const gl = this.gl; if (!t || !t.image || (t.image.width === 0)) return null; let x = this._tex.get(t); if (x && x.v === t.version) return x.t;
    if (!x) x = { t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, x.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.image); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, t.anisotropy || 1));
    x.v = t.version; this._tex.set(t, x); return x.t; }
  _shadowTarget(w, h) { const gl = this.gl; if (this._shadow && this._shadow.w === w && this._shadow.h === h) return this._shadow;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return this._shadow = { tex, fb, w, h }; }
  _shadowTarget2(w, h) { const gl = this.gl, rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { fb, rb }; }
  render(scene, camera) {
    const gl = this.gl, W = this.domElement.width, H = this.domElement.height; scene.updateMatrixWorld(); camera.updateMatrixWorld(); this.info.render.calls = 0; this.info.render.triangles = 0;
    const meshes = [], lines = [], sprites = []; let hemi = null, dir = null, amb = null;
    const walk = o => { if (!o.visible) return; if (o.isMesh) meshes.push(o); else if (o.isLine) lines.push(o); else if (o.isSprite) sprites.push(o); else if (o.isHemi) hemi = o; else if (o.isDir) dir = o; else if (o.isAmb) amb = o; for (const c of o.children) walk(c); };
    walk(scene);
    // ── sombra
    let sVP = new Matrix4(), shadowOn = 0, texel = 0, bias = 0, nb = 0;
    if (this.shadowMap.enabled && dir && dir.castShadow) {
      // sombra en dos capas: lo estático se dibuja una vez y se reutiliza; cada cuadro solo se añade lo que se mueve
      // (objetos dentro de un grupo con userData.dinamico = true). El resultado es el mismo que redibujar todo.
      const sm = this._shadowTarget(dir.shadow.mapSize.width, dir.shadow.mapSize.height), sc = dir.shadow.camera; dir.target.updateMatrixWorld();
      const lp = dir.getWorldPosition(new Vector3()), tp = dir.target.getWorldPosition(new Vector3()), r = lookRot(lp, tp, Math.abs(lp.x - tp.x) + Math.abs(lp.z - tp.z) < 1e-6 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0));
      const view = new Matrix4().compose(lp, 0, 0, 0, new Vector3(1, 1, 1), r).invert(), proj = new Matrix4().ortho(sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far); sVP.multiplyMatrices(proj, view);
      const isDyn = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.dinamico) return true; return false; };
      const casters = meshes.filter(m => m.castShadow && !(Array.isArray(m.material) ? m.material : [m.material]).every(x => x.transparent && x.opacity < .5));
      const stat = casters.filter(m => !isDyn(m)), dyn = casters.filter(isDyn), sig = stat.map(m => m.id).join(',') + '|' + sVP.elements.join(',');
      const drawSet = set => { for (const m of set) { const b = this._geo(m.geometry); gl.uniformMatrix4fv(this._D.u.model, false, m.matrixWorld.elements); gl.bindVertexArray(b.vao); if (b.indexed) gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, b.count); } };
      const begin = fb => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, sm.w, sm.h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(this._D.p); gl.uniformMatrix4fv(this._D.u.lightVP, false, sVP.elements); };
      if (!sm.st) { sm.st = this._shadowTarget2(sm.w, sm.h); }
      if (sm.sig !== sig) { begin(sm.st.fb); gl.clear(gl.DEPTH_BUFFER_BIT); drawSet(stat); sm.sig = sig; }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sm.st.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sm.fb); gl.blitFramebuffer(0, 0, sm.w, sm.h, 0, 0, sm.w, sm.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      begin(sm.fb); drawSet(dyn);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); shadowOn = 1; texel = 1 / sm.w; bias = Math.max(0, -(dir.shadow.bias || 0)) * .5 + .0002; nb = dir.shadow.normalBias || 0;
    }
    // ── pasada principal
    gl.viewport(0, 0, W, H); const bg = scene.background instanceof Color ? scene.background : this._clear, fogOn = scene.fog ? 1 : 0;
    const enc = c => { const f = v => { v = Math.max(0, Math.min(1, v)); return v < .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055; }; return [f(c.r), f(c.g), f(c.b)]; };
    const bgS = enc(bg); gl.clearColor(bgS[0], bgS[1], bgS[2], 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
    const P = this._P, u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.view, false, camera.matrixWorldInverse.elements); gl.uniformMatrix4fv(u.proj, false, camera.projectionMatrix.elements);
    gl.uniformMatrix4fv(u.shadowVP, false, sVP.elements); gl.uniform1i(u.shadowOn, shadowOn); gl.uniform1f(u.texel, texel); gl.uniform1f(u.bias, bias); gl.uniform1f(u.normalBias, nb);
    const L = (c, i) => [c.r * i, c.g * i, c.b * i];
    gl.uniform3fv(u.hemiSky, hemi ? L(hemi.color, hemi.intensity) : [0, 0, 0]); gl.uniform3fv(u.hemiGround, hemi ? L(hemi.groundColor, hemi.intensity) : [0, 0, 0]); gl.uniform3fv(u.ambCol, amb ? L(amb.color, amb.intensity) : [0, 0, 0]);
    if (dir) { const d = dir.getWorldPosition(new Vector3()).sub(dir.target.getWorldPosition(new Vector3())).normalize(); gl.uniform3fv(u.dirDir, [d.x, d.y, d.z]); gl.uniform3fv(u.dirCol, L(dir.color, dir.intensity)); } else gl.uniform3fv(u.dirCol, [0, 0, 0]);
    gl.uniform1i(u.fogOn, fogOn); if (fogOn) { gl.uniform3fv(u.fogCol, [scene.fog.color.r, scene.fog.color.g, scene.fog.color.b]); gl.uniform1f(u.fogNear, scene.fog.near); gl.uniform1f(u.fogFar, scene.fog.far); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadowOn ? this._shadow.tex : null); gl.uniform1i(u.smap, 1); gl.uniform1i(u.map, 0);
    const VP = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), pl = frustumPlanes(VP);
    const items = []; const cam = camera.getWorldPosition(new Vector3());
    for (const m of meshes) { const mats = Array.isArray(m.material) ? m.material : [m.material]; const b = this._geo(m.geometry); const bs = m.geometry.boundingSphere;
      const e = m.matrixWorld.elements, sc = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])); const c = new Vector3().copy(bs.center).applyMatrix4(m.matrixWorld);
      if (m.frustumCulled && !inFrustum(pl, c, bs.radius * sc)) continue;
      const groups = m.geometry.groups.length && Array.isArray(m.material) ? m.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const gr of groups) { const mat = mats[gr.materialIndex] || mats[0]; if (!mat || mat.visible === false) continue; items.push({ m, b, mat, gr, d: c.distanceTo(cam) }); } }
    const opaque = items.filter(i => !i.mat.transparent).sort((a, b) => a.m.renderOrder - b.m.renderOrder || a.d - b.d), trans = items.filter(i => i.mat.transparent).sort((a, b) => a.m.renderOrder - b.m.renderOrder || b.d - a.d);
    const nmat = new Float32Array(9), draw = it => { const { m, b, mat, gr } = it; const inv = new Matrix4().copy(m.matrixWorld).invert().elements; nmat.set([inv[0], inv[4], inv[8], inv[1], inv[5], inv[9], inv[2], inv[6], inv[10]]);
      gl.uniformMatrix4fv(u.model, false, m.matrixWorld.elements); gl.uniformMatrix3fv(u.nmat, false, nmat); gl.uniform3fv(u.color, [mat.color.r, mat.color.g, mat.color.b]); gl.uniform1f(u.opacity, mat.opacity ?? 1);
      gl.uniform1i(u.lit, mat.lit ? 1 : 0); gl.uniform1i(u.receive, m.receiveShadow ? 1 : 0); const tx = this._texture(mat.map); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx || this._white);
      gl.uniform1i(u.hasMap, tx ? 1 : 0); gl.uniform1i(u.mapSRGB, mat.map && mat.map.encoding === 3001 ? 1 : 0);
      if (mat.depthTest === false) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST); gl.depthMask(mat.depthWrite !== false && !mat.transparent);
      gl.bindVertexArray(b.vao); const cnt = Math.min(gr.count, b.count - gr.start); if (b.indexed) gl.drawElements(gl.TRIANGLES, cnt, gl.UNSIGNED_INT, gr.start * 4); else gl.drawArrays(gl.TRIANGLES, gr.start, cnt); this.info.render.calls++; this.info.render.triangles += cnt / 3; };
    gl.disable(gl.BLEND); opaque.forEach(draw); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); trans.forEach(draw);
    // líneas (sin iluminación)
    gl.uniform1i(u.lit, 0); gl.uniform1i(u.hasMap, 0); gl.uniform1i(u.fogOn, 0);
    for (const l of lines.sort((a, b) => a.renderOrder - b.renderOrder)) { const b = this._geo(l.geometry), mat = l.material; gl.uniformMatrix4fv(u.model, false, l.matrixWorld.elements); gl.uniform3fv(u.color, [mat.color.r, mat.color.g, mat.color.b]); gl.uniform1f(u.opacity, mat.opacity ?? 1);
      if (mat.depthTest === false) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(b.vao); gl.drawArrays(gl.LINE_STRIP, 0, b.count); }
    // sprites (cartelas): siempre de frente a la cámara
    const S = this._S; gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.view, false, camera.matrixWorldInverse.elements); gl.uniformMatrix4fv(S.u.proj, false, camera.projectionMatrix.elements); gl.uniform1i(S.u.map, 0);
    gl.bindVertexArray(this._quad.vao); gl.depthMask(false);
    for (const s of sprites.map(s => ({ s, d: s.getWorldPosition(new Vector3()).distanceTo(cam) })).sort((a, b) => a.s.renderOrder - b.s.renderOrder || b.d - a.d).map(x => x.s)) {
      const mat = s.material, tx = this._texture(mat.map); if (!tx) continue; const p = s.getWorldPosition(new Vector3()), e = s.matrixWorld.elements;
      gl.uniform3fv(S.u.center, [p.x, p.y, p.z]); gl.uniform2fv(S.u.scale, [Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6])]); gl.uniform3fv(S.u.color, [mat.color.r, mat.color.g, mat.color.b]); gl.uniform1f(S.u.opacity, mat.opacity ?? 1);
      if (mat.depthTest === false) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
    gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
  }
}
function frustumPlanes(m) { const e = m.elements, pl = []; const add = (a, b, c, d) => { const l = Math.hypot(a, b, c); pl.push([a / l, b / l, c / l, d / l]); };
  add(e[3] + e[0], e[7] + e[4], e[11] + e[8], e[15] + e[12]); add(e[3] - e[0], e[7] - e[4], e[11] - e[8], e[15] - e[12]); add(e[3] + e[1], e[7] + e[5], e[11] + e[9], e[15] + e[13]);
  add(e[3] - e[1], e[7] - e[5], e[11] - e[9], e[15] - e[13]); add(e[3] + e[2], e[7] + e[6], e[11] + e[10], e[15] + e[14]); add(e[3] - e[2], e[7] - e[6], e[11] - e[10], e[15] - e[14]); return pl; }
function inFrustum(pl, c, r) { for (const p of pl) if (p[0] * c.x + p[1] * c.y + p[2] * c.z + p[3] < -r) return false; return true; }
// ════════════════════════════════════════════ Exportación
const T = { REVISION: 'eco-lite-1', isLite: true, Vector2, Vector3, Matrix4, Color, Object3D, Group, Scene, Mesh, Line, Sprite, PerspectiveCamera, HemisphereLight, DirectionalLight, AmbientLight, Fog,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, PlaneGeometry, CircleGeometry, TorusGeometry, ExtrudeGeometry, Shape,
  MeshStandardMaterial, MeshLambertMaterial, MeshBasicMaterial, LineBasicMaterial, SpriteMaterial, Texture, CanvasTexture, TextureLoader, Clock, WebGLRenderer,
  FrontSide: 0, BackSide: 1, DoubleSide: 2, sRGBEncoding: 3001, LinearEncoding: 3000, PCFSoftShadowMap: 2, PCFShadowMap: 1 };
T.OrbitControls = makeOrbit(T);
window.THREE = T;
})();
