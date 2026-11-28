/* EcoSpace · núcleo compartido v2.0
   Todas las páginas (minimalista y humanizada; interactivo, presentación y demo) construyen la MISMA escena a partir de
   assets/ecospace_data.js (geo_v2.py, ubicaciones_v4.csv y perfiles R(x), r(x) oficiales). El estilo solo cambia fondo,
   contexto exterior y ambientación (esta última vive en assets/eco_ambiente.js, capa aparte, nunca en E.items).
   Convención 3D: X plano → X mundo · altura → Y mundo · Z mundo = −Y plano (el signo conserva la quiralidad; sin él la planta saldría en espejo). */
(function () {
const E = window.ECO, TAU = Math.PI * 2, T = THREE;
const W = (x, y, h = 0) => new T.Vector3(x, h, -y);
const col = h => new T.Color(h).convertSRGBToLinear();
const F = x => E.fx[0] * x * x + E.fx[1] * x + E.fx[2], G = x => E.gx[0] * x + E.gx[1], M = x => E.mx[0] * x * x + E.mx[1] * x + E.mx[2];
const COL = { blanco: '#f4f3ee', arbol: '#5b9a45', persona: '#262626', corcho: '#c49a64', carton: '#f1efe9', ciclovia: '#b8653f', acera: '#d8d6d0', fondo: '#0b0b0b' };
const RADIO = { 'Gazebo': 4.6, 'Carrusel': 2.5, 'Fuente A': 1.5, 'Columna B': .7, 'Banca A': 1.15, 'Banca C': .8, 'Árbol B': .4, 'Bebedero A': .3, 'Basurero C': .3, 'Farol C': .3, 'Bolardo C': .25, 'Personita B': .15 };
const COD = { 'Gazebo': 'P02', 'Carrusel': 'P01', 'Fuente A': 'P05', 'Columna B': 'P08', 'Banca A': 'P04A', 'Banca C': 'P04C', 'Árbol B': 'P03', 'Bebedero A': 'P09', 'Basurero C': 'P07', 'Farol C': 'P06', 'Bolardo C': 'P10', 'Personita B': 'P11' };
const MATC = t => t === 'Árbol B' ? COL.arbol : t === 'Personita B' ? COL.persona : COL.blanco;

// ── Sólido de revolución: región entre R(x) y r(x), sector angular [t0, t1].
// Las muestras colineales (tramos rectos del perfil) se omiten con tolerancia de 1 mm: la superficie es la misma
// y la escena pasa de 1.9 M a 0.58 M triángulos (herramientas/verificar.js compara ambas mallas).
function keepRows(t, tol = .001) {
  const n = t.R.length, y = i => t.z ? t.z[i] : t.a + (t.b - t.a) * i / (n - 1), keep = [0];
  for (let i = 1; i < n - 1; i++) { const a = keep[keep.length - 1], b = i + 1; let ok = true;
    for (let k = a + 1; k < b && ok; k++) { const u = (y(k) - y(a)) / (y(b) - y(a)); for (const A of [t.R, t.r]) if (Math.abs(A[a] + (A[b] - A[a]) * u - A[k]) > tol) ok = false; }
    if (!ok) keep.push(i); }
  keep.push(n - 1); return keep; }
function buildGeo(tramos, full = false, seg = 72, tol = .001) {
  const pos = [], idx = [];
  const grid = (rows, cols, get) => { const o = pos.length / 3; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) pos.push(...get(i, j));
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = o + i * cols + j, b = a + 1, c = a + cols, d = c + 1; idx.push(a, c, b, b, c, d); } };
  for (const t of tramos) {
    const nz0 = t.R.length, rows = full ? [...Array(nz0).keys()] : keepRows(t, tol), nz = rows.length, span = t.t1 - t.t0, nt = Math.max(2, Math.ceil(span / TAU * seg) + 1);
    const y = i => t.z ? t.z[rows[i]] : t.a + (t.b - t.a) * rows[i] / (nz0 - 1), th = j => t.t0 + span * j / (nt - 1), R = i => t.R[rows[i]], r = i => t.r[rows[i]];
    const P = (rad, a, h) => [rad * Math.cos(a), h, -rad * Math.sin(a)];
    grid(nz, nt, (i, j) => P(R(i), th(j), y(i)));
    if (t.r.some(v => v > 1e-4)) grid(nz, nt, (i, j) => P(r(i), th(j), y(i)));
    for (const i of [0, nz - 1]) grid(2, nt, (k, j) => P(k ? r(i) : R(i), th(j), y(i)));
    if (span < TAU - 1e-6) for (const a of [t.t0, t.t1]) grid(nz, 2, (i, k) => P(k ? r(i) : R(i), a, y(i)));
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
function sprite(txt, h = 3, o = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 64; x.font = `600 ${fs}px Inter,Helvetica,Arial,sans-serif`;
  const lines = String(txt).split('\n'), w = Math.max(...lines.map(l => x.measureText(l).width)) + 36, hh = fs * 1.25 * lines.length + 20;
  c.width = w; c.height = hh; x.font = `600 ${fs}px Inter,Helvetica,Arial,sans-serif`; x.textBaseline = 'middle';
  if (o.bg !== false) { x.fillStyle = o.bg || 'rgba(11,11,11,.72)'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, hh, 18) : x.rect(0, 0, w, hh); x.fill(); }
  x.fillStyle = o.color || '#f4f3ee'; x.textAlign = 'center'; lines.forEach((l, i) => x.fillText(l, w / 2, 10 + fs * 0.62 + i * fs * 1.25));
  const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(h * w / hh, h, 1); s.renderOrder = 10; return s;
}
const line = (pts, color = '#d9c27a') => new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: col(color), depthTest: false, transparent: true }));
function dim(a, b, txt, g, off) {      // cota lineal en el plano (a, b = [x, y, h])
  const A = W(...a), B = W(...b); g.add(line([A, B]));
  const d = B.clone().sub(A).normalize(), n = new T.Vector3(-d.z, 0, d.x).multiplyScalar(.8);
  for (const p of [A, B]) g.add(line([p.clone().sub(n), p.clone().add(n)]));
  const s = sprite(txt, 2.6, { color: '#d9c27a' }); s.position.copy(A.clone().add(B).multiplyScalar(.5)).add(off || new T.Vector3(0, 1.8, 0)); g.add(s);
}
// Textura de superficies oficiales redibujada en vectores (24 px/m, con antialiasing) con las MISMAS fórmulas y el MISMO orden
// que herramientas/exportar_datos.py → geo_v2.py: terreno, acera 2 m, plazas R 8 y R 7, sendero x = 22, sendero carrusel–parada,
// banda de la ciclovía m(x) ± 1.25 m en 8 ≤ x ≤ 49, ramales x = 15 y x = 47, anillos de retorno (R ± 1.25) e isletas.
// verificar.js la compara píxel a píxel con la textura oficial de ecospace_data.js (que se conserva como respaldo).
function matCanvas(pxm) {
  const I = E.img, cv = document.createElement('canvas'); cv.width = Math.round(I.w * pxm); cv.height = Math.round(I.h * pxm); const x = cv.getContext('2d');
  const P = p => [(p[0] - I.x0) * pxm, (I.y0 + I.h - p[1]) * pxm];
  const poly = (pts, c) => { x.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); x.fillStyle = c; x.fill(); };
  const circ = (c, r) => { const o = []; for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360; o.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } return o; };
  const nn = Math.hypot(.78, 1), NG = [.78 / nn, 1 / nn], TG = [-NG[1], NG[0]], H = E.ancho / 2, A = E.acera, S2 = E.send / 2;
  const dm = x => -0.08 * x + 1.62, ne = x => { const l = Math.hypot(1, dm(x)); return [-dm(x) / l, 1 / l]; }, add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
  x.fillStyle = COL.fondo; x.fillRect(0, 0, cv.width, cv.height);
  poly(E.terr, COL.corcho);
  { const o = []; for (let k = -3; k <= 63; k += .25) o.push([k, G(k)]); for (let k = 63; k >= -3; k -= .25) o.push(add([k, G(k)], NG, A)); poly(o, COL.acera); }
  poly(circ(E.gz, E.rGz), COL.carton); poly(circ(E.car, E.rCar), COL.carton);
  { const yo = k => G(k) + A * nn; poly([[E.xSv - S2, yo(E.xSv - S2)], [E.xSv + S2, yo(E.xSv + S2)], [E.xSv + S2, E.ySvFin], [E.xSv - S2, E.ySvFin]], COL.carton); }
  { const C = E.car, PIE = E.pie, a = add(C, NG, -2); poly([add(a, TG, S2), add(PIE, TG, S2), add(PIE, TG, -S2), add(a, TG, -S2)], COL.carton); }
  { const up = [], dn = []; for (let i = 0; i <= 800; i++) { const k = E.domM[0] + (E.domM[1] - E.domM[0]) * i / 800, p = [k, M(k)], n = ne(k); up.push(add(p, n, H)); dn.push(add(p, n, -H)); } poly(up.concat(dn.reverse()), COL.ciclovia); }
  { const o = []; for (let i = 0; i <= 40; i++) { const k = E.xAv - H + 2 * H * i / 40; o.push([k, G(k)]); } o.push([E.xAv + H, M(E.xAv)], [E.xAv - H, M(E.xAv)]); poly(o, COL.ciclovia); }
  { const o = [[E.xEsc - H, M(E.xEsc)], [E.xEsc + H, M(E.xEsc)]]; for (let i = 0; i <= 40; i++) { const k = E.xEsc + H - 2 * H * i / 40; o.push([k, F(k)]); } poly(o, COL.ciclovia); }
  for (const c of E.ret) { poly(circ(c, E.rRet + H), COL.ciclovia); poly(circ(c, E.rRet - H), COL.carton); }
  return cv; }
function matTexture() { if (typeof document === 'undefined') return null; try { const t = new T.CanvasTexture(matCanvas(24)); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; } catch (e) { return null; } }
function cicloLoop(off = .6) {
  const C0 = E.ret[0], C1 = E.ret[1], ne = x => { const d = -0.08 * x + 1.62, l = Math.hypot(1, d); return [-d / l, 1 / l]; }, P = (x, o) => { const n = ne(x); return [x + n[0] * o, M(x) + n[1] * o]; };
  const xin = (C, x, st) => { while (Math.hypot(x - C[0], M(x) - C[1]) < 3) x += st; return x; }, x0 = xin(C0, E.domM[0], .01), x1 = xin(C1, E.domM[1], -.01), pts = [];
  const arc = (C, a, b) => { const a0 = Math.atan2(a[1] - C[1], a[0] - C[0]), a1 = Math.atan2(b[1] - C[1], b[0] - C[0]), r0 = Math.hypot(a[0] - C[0], a[1] - C[1]), r1 = Math.hypot(b[0] - C[0], b[1] - C[1]);
    let sw = ((a1 - a0) % TAU + TAU) % TAU; if (sw < Math.PI) sw -= TAU; for (let i = 1; i < 64; i++) { const t = a0 + sw * i / 64, r = r0 + (r1 - r0) * i / 64; pts.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); } };
  for (let x = x0; x <= x1; x += .4) pts.push(P(x, -off)); arc(C1, P(x1, -off), P(x1, off)); for (let x = x1; x >= x0; x -= .4) pts.push(P(x, off)); arc(C0, P(x0, off), P(x0, -off)); return pts; }
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j];
  if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function init(host, opt = {}) {
  const style = opt.style === 'hum' ? 'hum' : 'min', HUM = style === 'hum';
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.capture });
  renderer.setPixelRatio(opt.pixelRatio || Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; host.appendChild(renderer.domElement);
  const scene = new T.Scene(); scene.background = col(HUM ? '#b9cfe0' : COL.fondo);
  if (HUM) scene.fog = new T.Fog(col('#c3d4e1'), 160, 560);
  const camera = new T.PerspectiveCamera(32, 1, .1, 1200);
  const controls = new T.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = .08; controls.maxPolarAngle = Math.PI * .495; controls.minDistance = 4; controls.maxDistance = 420; controls.screenSpacePanning = true;
  // iluminación de presentación calibrada para que una cara horizontal al sol muestre el color oficial (≈ 1.1 × albedo)
  scene.add(new T.HemisphereLight(HUM ? 0xeef3f8 : 0xffffff, HUM ? 0x5a5650 : 0x4a4a4a, .72));
  const sun = new T.DirectionalLight(HUM ? 0xfff4e4 : 0xffffff, .5); sun.position.set(-45, 110, 70); sun.target.position.set(30, 0, -42); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 330 }); sun.shadow.mapSize.set(opt.shadow || 4096, opt.shadow || 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  scene.add(sun, sun.target);
  const grp = {}; for (const k of ['terreno', 'piezas', 'contexto', 'etiquetas', 'etiquetasCtx', 'cotas', 'codigos', 'entorno', 'ambienteHumano']) { grp[k] = new T.Group(); scene.add(grp[k]); }
  // ── terreno: f(x) y g(x) → lámina con textura de materiales oficiales (cartón, ciclovía, acera) o de zonas
  const shape = new T.Shape(E.terr.map(p => new T.Vector2(p[0], p[1]))), D = .5, I = E.img;
  const tg = new T.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false }), p = tg.attributes.position, uv = tg.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = p.getZ(i); p.setXYZ(i, x, d - D, -y); uv.setXY(i, (x - I.x0) / I.w, (y - I.y0) / I.h); }
  tg.computeVertexNormals();
  const ld = new T.TextureLoader(), pend = []; const tx = u => { let res; pend.push(new Promise(r => res = r)); const t = ld.load(u, () => res()); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  const mTop = new T.MeshStandardMaterial({ map: matTexture() || tx(I.mat), roughness: .92 }), mZon = new T.MeshStandardMaterial({ map: tx(I.zon), roughness: .95 }), mSide = new T.MeshStandardMaterial({ color: col(COL.corcho), roughness: 1 });
  const terr = new T.Mesh(tg, [mTop, mSide]); terr.receiveShadow = true; terr.castShadow = true; grp.terreno.add(terr);
  // ── 90 piezas oficiales: 85 ubicaciones del CSV + 5 árboles dentro de las bancas A, cada una con su perfil aprobado
  // nivel de detalle por distancia: misma curva R(x), r(x); lejos (pieza < ~60 px en pantalla) se usan 32 segmentos angulares en vez de 72
  const geos = {}, geosLod = {}, rMax = {}; for (const k in E.perfiles) { geos[k] = buildGeo(E.perfiles[k]); geosLod[k] = buildGeo(E.perfiles[k], false, 32, .003); rMax[k] = Math.max(...E.perfiles[k].map(t => Math.max(...t.R))); }
  const mats = {}; const mat = c => mats[c] || (mats[c] = new T.MeshStandardMaterial({ color: col(c), roughness: .78, side: T.DoubleSide }));
  const meshes = {};
  for (const it of E.items) {
    const m = new T.Mesh(geos[it.t], mat(MATC(it.t))); m.position.copy(W(it.x, it.y)); m.rotation.y = it.t === 'Banca C' ? it.giro * Math.PI / 180 : 0;   // gazebo sin giro: abertura al sur (planta_v4.py / R07)
    m.castShadow = m.receiveShadow = true; m.userData = it; grp.piezas.add(m); meshes[it.id] = m;
    if (!it.id.startsWith('AB')) { const hh = { 'Gazebo': 8, 'Carrusel': 6, 'Árbol B': 8, 'Columna B': 5.5, 'Fuente A': 4, 'Farol C': 5, 'Banca A': 3, 'Banca C': 3 }[it.t] || 2.5;
      const s = sprite(it.id, 1.5, { bg: 'rgba(11,11,11,.6)' }); s.position.copy(W(it.x, it.y, hh)); grp.codigos.add(s); }
  }
  // ── contexto esquemático oficial (no es levantamiento real): avenida 7 m, fondo de escuela 8 m, parada 4 × 1.5 m
  const ex = (pts, h, c, y0 = 0, o = {}) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(q[0], q[1]))), { depth: h, bevelEnabled: false }), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), a.getZ(i) + y0, -a.getY(i)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: col(c), roughness: o.r ?? 1, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; };
  grp.contexto.add(ex(E.ctx.avenida, .08, HUM ? '#45474a' : '#2a2a2a', -.5, { r: .95 }), ex(E.ctx.escuela, 7, HUM ? '#d6d0c4' : '#3a3a38'), ex(E.ctx.parada, 2.6, '#3b6ea5'));
  const cen = a => a.reduce((s, q) => [s[0] + q[0] / a.length, s[1] + q[1] / a.length], [0, 0]);
  const cE = cen(E.ctx.escuela), cP = cen(E.ctx.parada);
  const add = (g, t, x, y, h, s = 3, o) => { const sp = sprite(t, s, o); sp.position.copy(W(x, y, h)); g.add(sp); return sp; };
  add(grp.etiquetasCtx, 'Avenida (7 m)\nesquemática', 5, 7.5, 3, 3); add(grp.etiquetasCtx, 'Escuela (fondo 8 m)\nesquemática', cE[0], cE[1], 10, 3); add(grp.etiquetasCtx, 'Parada\n4 × 1.5 m', cP[0], cP[1], 4, 2.6);
  // ── etiquetas de zonas y accesos
  const Z = E.zonas; const zl = { 1: [E.gz[0] + 9.5, E.gz[1] + 1], 2: [E.car[0] + 4, E.car[1] - 9], 4: [24, 33], 6: [10, 62] };
  for (const k in zl) add(grp.etiquetas, `ZONA ${k} · ${Z[k].n}`, zl[k][0], zl[k][1], 7, 3, { bg: 'rgba(11,11,11,.8)' });
  add(grp.etiquetas, 'ZONA 5 · Gran prado multifuncional\npicnic · juego informal · descanso · convivencia\nactividades culturales temporales · centro libre', 34, 66.5, 7.5, 5.4, { bg: 'rgba(11,11,11,.8)' });
  add(grp.etiquetas, 'ZONA 3 · Isletas (fuentes)', E.ret[0][0] + 7, E.ret[0][1] + 1, 6, 2.6); add(grp.etiquetas, 'ZONA 3 · Isleta', E.ret[1][0] - 7, E.ret[1][1] + 4, 6, 2.6);
  E.accesos.forEach(a => add(grp.etiquetas, `${a.id} · ${a.n}`, a.p[0], a.p[1], 4.5, 2.6, { bg: 'rgba(184,101,63,.9)' }));
  // ── cotas oficiales
  const C = grp.cotas;
  dim([0, 93.5, .2], [60, 93.5, .2], '60 m (0 ≤ x ≤ 60)', C); dim([-3.5, -6.8, .2], [-3.5, 90.5, .2], '97.3 m (envolvente)', C, new T.Vector3(-5, 1.8, 0));
  add(C, 'f(x) = −0.08x² + 4.02x + 40', 45, F(45) + 6, 1, 2.8, { color: '#d9c27a' }); add(C, 'g(x) = −0.78x + 40', 38, G(38) - 5.5, 1, 2.8, { color: '#d9c27a' });
  add(C, 'm(x) = −0.04x² + 1.62x + 40 · 8 ≤ x ≤ 49', 21, M(21) - 4.6, 1, 2.6, { color: '#d9c27a' });
  add(C, 'A = 2 880 m²', 30, 38, 1, 4, { color: '#d9c27a' });
  for (const q of E.inter) { const s = new T.Mesh(new T.SphereGeometry(.7, 16, 12), new T.MeshBasicMaterial({ color: col('#d9c27a'), depthTest: false })); s.position.copy(W(q[0], q[1], .5)); s.renderOrder = 9; C.add(s);
    add(C, `(${q[0]}, ${q[1]})`, q[0] + (q[0] ? 4.5 : -4.5), q[1] + 2.5, 1, 2.4, { color: '#d9c27a' }); }
  dim([E.car[0] - 2.5, E.car[1] - 3.2, .2], [E.car[0] + 2.5, E.car[1] - 3.2, .2], 'Ø 5.0 m · h 4.0 m', C); dim([E.gz[0] - 4.6, E.gz[1] + 5.4, .2], [E.gz[0] + 4.6, E.gz[1] + 5.4, .2], 'Ø 9.2 m · h 6.5 m', C, new T.Vector3(0, 1.8, 0));
  add(C, 'plaza R 8 m', E.gz[0] - 6.5, E.gz[1] + 7.5, 1, 2.2, { color: '#d9c27a' }); add(C, 'plaza R 7 m', E.car[0] - 5, E.car[1] + 7.8, 1, 2.2, { color: '#d9c27a' });
  const e30 = E.eje[Math.round(E.eje.length * .55)]; add(C, 'ciclovía 2.5 m', e30[0] + 1, e30[1] + 3.2, 1, 2.2, { color: '#d9c27a' }); add(C, 'acera 2.0 m', 14, G(14) + 3.4, 1, 2.2, { color: '#d9c27a' });
  grp.codigos.visible = false;
  // ── vistas generales (relativas al proyecto; se recalculan con el aspecto de pantalla)
  const CEN = [30, 41.35], fit = (w, h, k = 1.12) => { const t = Math.tan(camera.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / (t * camera.aspect)) * k; };
  const NG = [.78, 1], nn = Math.hypot(.78, 1), ng = [NG[0] / nn, NG[1] / nn];
  const views = () => { const dI = fit(88, 76, 1.1), mE = cen(E.ctx.escuela.slice(0, 2));
    return {
      iso: { pos: [CEN[0] + dI * .5, dI * .62, -(CEN[1] - dI * .78)], tgt: [CEN[0], 0, -CEN[1] + 2] },
      top: { pos: [CEN[0], fit(66, 102, 1.06), -CEN[1]], tgt: [CEN[0], 0, -CEN[1] - .001] },
      avenida: { pos: [CEN[0] - ng[0] * 88, 34, -(16.6 - ng[1] * 88)], tgt: [CEN[0] + 4, 0, -CEN[1] + 6] },
      escuela: { pos: [mE[0] + 50, 46, -(mE[1] + 12)], tgt: [CEN[0] - 4, 0, -CEN[1] + 3] } }; };   // 46 m: por encima del bloque esquemático de la escuela

  // ══ NAVEGACIÓN ═════════════════════════════════════════════════════════════════════════════════════════
  // Estados separados: (1) modo lógico `mode` ∈ orbit|walk|ride|tour|demo, cambiado SOLO por setMode();
  // (2) cámara: una única transición activa `tween` (flyTo la reemplaza; la anterior jamás ejecuta su done);
  // (3) recorrido guiado `tour`; (4) peatón y (5) ciclista: `fp` y `ride`; (6) demo: línea de tiempo determinista.
  // La UI solo ESCUCHA eventos (on('mode'|'view'|'tour'|'demo')); si un oyente llama a setMode, la llamada se difiere.
  const flags = { etiquetas: true, cotas: true, contexto: true, codigos: false, zonas: false, entorno: true, ambiente: true };
  const refresh = () => { grp.etiquetas.visible = flags.etiquetas; grp.cotas.visible = flags.cotas; grp.contexto.visible = flags.contexto; grp.etiquetasCtx.visible = flags.contexto && flags.etiquetas;
    grp.codigos.visible = flags.codigos; terr.material[0] = flags.zonas ? mZon : mTop; grp.entorno.visible = HUM && flags.entorno; grp.ambienteHumano.visible = HUM && flags.ambiente; };
  const listeners = {}; let depth = 0;
  const on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn);
  const emit = (ev, a) => { depth++; try { (listeners[ev] || []).forEach(fn => fn(a)); } finally { depth--; } };
  let mode = 'orbit', tween = null, currentView = 'iso'; const V3 = a => Array.isArray(a) ? new T.Vector3(a[0], a[1], a[2]) : a.clone();
  const R = window.EcoRutas || { stops: opt.stops || [], places: [] };
  const keys = {}, fp = { x: 22, y: 27.5, yaw: Math.PI / 2, pitch: 0, eye: 1.7, ryaw: 0, rpitch: -.04, dragging: false, init: false };
  // ciclista: circuito cerrado sobre el pavimento oficial: carril derecho del eje m(x) (8 ≤ x ≤ 49) y vuelta completa por cada anillo de retorno (R 3 m)
  const ride = { s: 0, dir: 1, v: 5, paused: false, pts: cicloLoop(.6), cum: [0] }; ride.pts.push(ride.pts[0]);
  for (let i = 1; i < ride.pts.length; i++) ride.cum.push(ride.cum[i - 1] + Math.hypot(ride.pts[i][0] - ride.pts[i - 1][0], ride.pts[i][1] - ride.pts[i - 1][1])); ride.len = ride.cum[ride.cum.length - 1];
  const rideAt = s => { s = ((s % ride.len) + ride.len) % ride.len; let i = 1; while (i < ride.cum.length - 1 && ride.cum[i] < s) i++; const a = ride.pts[i - 1], b = ride.pts[i], u = (s - ride.cum[i - 1]) / (ride.cum[i] - ride.cum[i - 1]); return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const alt = (x, y) => { const d = Math.hypot(x - E.gz[0], y - E.gz[1]); return d < 4.0 ? 1.0 : d < 4.6 ? 1.0 * (4.6 - d) / .6 : 0; };   // piso del gazebo (1.0 m) y su escalinata
  const lookPoint = () => camera.getWorldDirection(new T.Vector3()).multiplyScalar(12).add(camera.position);
  function fpPose(m) {
    let x, y, h, yaw, pitch;
    if (m === 'ride') { const r = rideAt(ride.s); x = r.x; y = r.y; h = 1.5; yaw = r.ang + (ride.dir < 0 ? Math.PI : 0) + fp.ryaw; pitch = fp.rpitch; }
    else { x = fp.x; y = fp.y; h = fp.eye + alt(x, y); yaw = fp.yaw; pitch = fp.pitch; }
    const pos = W(x, y, h), d = new T.Vector3(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch));
    return { pos, tgt: pos.clone().add(d.multiplyScalar(10)) };
  }
  function flyTo(pos, tgt, dur = 1.6, _up, done) {
    const t0 = mode === 'orbit' ? controls.target.clone() : lookPoint();
    tween = { t: 0, dur, p0: camera.position.clone(), t0, p1: V3(pos), t1: V3(tgt), done };
    if (dur <= 0) stepTween(0, true);
  }
  function stepTween(dt, force) {
    const tw = tween; if (!tw) return; if (!force && mode === 'tour' && tour.paused) return;
    tw.t += dt; const u = tw.dur <= 0 ? 1 : ease(Math.min(1, tw.t / tw.dur));
    camera.position.lerpVectors(tw.p0, tw.p1, u); controls.target.lerpVectors(tw.t0, tw.t1, u); camera.lookAt(controls.target);
    if (u >= 1) { tween = null; tw.done && tw.done(); }
  }
  const clearInput = () => { for (const k in keys) keys[k] = false; fp.dragging = false; };
  function setMode(m, o = {}) {                          // ÚNICA función de cambio de modo
    if (depth > 0) { setTimeout(() => setMode(m, o), 0); return; }
    const prev = mode;
    if (prev === 'tour' && m !== 'tour') { tour.resume = tour.i; tour.paused = false; tour.arrived = false; }
    if (prev === 'demo' && m !== 'demo') { demo.playing = false; }
    if (prev !== 'orbit' && m === 'orbit') controls.target.copy(lookPoint());
    mode = m; tween = null; clearInput(); currentView = null;
    if (m === 'walk') { if (o.x != null) Object.assign(fp, { x: o.x, y: o.y, yaw: o.yaw ?? fp.yaw, pitch: o.pitch ?? 0 }); else if (!fp.init) { const s = R.places[0] || { x: 22, y: 27.5, yaw: Math.PI / 2 }; Object.assign(fp, { x: s.x, y: s.y, yaw: s.yaw, pitch: s.pitch || 0 }); } fp.init = true;
      const P = fpPose('walk'); flyTo(P.pos, P.tgt, o.dur ?? 1.4); }
    else if (m === 'ride') { if (o.restart) { ride.s = 0; ride.dir = 1; } ride.paused = false; fp.ryaw = 0; fp.rpitch = -.04; const P = fpPose('ride'); flyTo(P.pos, P.tgt, o.dur ?? 1.4); }
    controls.enabled = m === 'orbit' && !tween;
    emit('mode', { mode: m, prev }); if (prev === 'tour' && m !== 'tour' && tour.resume >= 0) emit('tour', { type: 'suspend', resume: tour.resume });
  }
  function setView(n, dur = 1.6) { setMode('orbit'); currentView = n; const v = views()[n]; flyTo(v.pos, v.tgt, dur); controls.enabled = !tween; emit('view', n); }
  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); if (demo.data) demoBuild(); }
  addEventListener('resize', resize);
  // entrada: teclado y ratón solo actúan en primera persona; se limpian en cada cambio de modo y al perder el foco
  addEventListener('keydown', e => { if (mode === 'walk' || mode === 'ride') keys[e.code] = true; }); addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', clearInput);
  let lx = 0, ly = 0; const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if ((mode === 'walk' || mode === 'ride') && !tween) { fp.dragging = true; lx = e.clientX; ly = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (_) {} } });
  addEventListener('pointerup', () => fp.dragging = false); addEventListener('pointercancel', () => fp.dragging = false);
  addEventListener('pointermove', e => { if (!fp.dragging || tween || (mode !== 'walk' && mode !== 'ride')) return; const k = .004, dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (mode === 'walk') { fp.yaw -= dx * k; fp.pitch = Math.max(-1.1, Math.min(1.1, fp.pitch - dy * k)); } else { fp.ryaw = Math.max(-2.6, Math.min(2.6, fp.ryaw - dx * k)); fp.rpitch = Math.max(-1.1, Math.min(1.1, fp.rpitch - dy * k)); } });
  function updateFP(dt) {
    if (mode === 'walk') { const sp = (keys.ShiftLeft || keys.ShiftRight ? 5 : 2.4) * dt, f_ = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s_ = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), tr = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
      fp.yaw -= tr * 1.4 * dt; const ca = Math.cos(fp.yaw), sa = Math.sin(fp.yaw);
      let nx = fp.x + (ca * f_ + sa * s_) * sp, ny = fp.y + (sa * f_ - ca * s_) * sp;
      if (inPoly([nx, ny], E.terr)) { for (const it of E.items) { if (it.t === 'Gazebo' || it.t === 'Personita B') continue; const r = RADIO[it.t] + .35, dx = nx - it.x, dy = ny - it.y, d = Math.hypot(dx, dy); if (d < r) { nx = it.x + dx / d * r; ny = it.y + dy / d * r; } }
        { // gazebo: barandal de 330° y columnas en r ≈ 3.65–4.10 m; solo se entra por la abertura de 30° orientada al sur
          const gx = nx - E.gz[0], gy = ny - E.gz[1], gr = Math.hypot(gx, gy), pr = Math.hypot(fp.x - E.gz[0], fp.y - E.gz[1]);
          const off = Math.abs((((Math.atan2(gy, gx) * 180 / Math.PI + 90) % 360) + 540) % 360 - 180);
          if (gr > 3.3 && gr < 4.45 && off > 10.5) { const tr = pr < 3.9 ? 3.3 : 4.45; nx = E.gz[0] + gx / gr * tr; ny = E.gz[1] + gy / gr * tr; } }
        if (inPoly([nx, ny], E.terr)) { fp.x = nx; fp.y = ny; } }
    } else if (!ride.paused) { ride.s = (((ride.s + ride.dir * ride.v * dt) % ride.len) + ride.len) % ride.len; }
    const P = fpPose(mode); camera.position.copy(P.pos); camera.lookAt(P.tgt);
  }
  // recorrido guiado: el índice persiste al salir (reanudable); finaliza con el evento 'end'
  const tour = { i: -1, resume: -1, paused: false, t: 0, dwell: 3.6, arrived: false, stops: R.stops };
  function tourGo(i) {
    if (mode !== 'tour') return; if (i >= tour.stops.length) return tourFinish(); i = Math.max(0, i);
    const s = tour.stops[i], v = typeof s.cam === 'string' ? views()[s.cam] : { pos: [s.cam[0], s.cam[2], -s.cam[1]], tgt: [s.look[0], s.look[2], -s.look[1]] };
    tour.i = i; tour.t = 0; tour.arrived = false; tour.dwell = s.dwell || 3.6; emit('tour', { type: 'stop', i, stop: s, total: tour.stops.length });
    flyTo(v.pos, v.tgt, s.fly || 4.2, null, () => { tour.arrived = true; });
  }
  function tourStart(i) { const k = i ?? (tour.resume >= 0 ? tour.resume : 0); tour.resume = -1; setMode('tour'); tour.paused = false; tourGo(k); }
  function tourFinish() { tour.i = -1; tour.resume = -1; setView('iso', 1.6); emit('tour', { type: 'end' }); }
  function tourExit() { tour.i = -1; tour.resume = -1; tour.paused = false; setView('iso', 1.4); emit('tour', { type: 'end' }); }
  function tourTogglePause() { if (mode !== 'tour') return; tour.paused = !tour.paused; emit('tour', { type: 'pause', paused: tour.paused }); }
  function updateTour(dt) { camera.lookAt(controls.target); if (tour.paused || !tour.arrived) return; tour.t += dt; if (tour.t >= tour.dwell) tourGo(tour.i + 1); }
  // ── Demo de presentación: línea de tiempo de cámara determinista (assets/rutas.js), sin interfaz
  const demo = { data: null, t: 0, playing: false, loop: true };
  function demoBuild() { const v = views(), pl = o => ({ p: [o.pos[0], -o.pos[2], o.pos[1]], l: [o.tgt[0], -o.tgt[2], o.tgt[1]] }); demo.data = R.buildDemo ? R.buildDemo({ iso: pl(v.iso) }) : null; }
  function demoApply(t) { const fr = demo.data.frames, i = Math.max(0, Math.min(fr.length - 1, Math.round(t * 30))), f = fr[i];
    camera.position.copy(W(f.p[0], f.p[1], f.p[2])); controls.target.copy(W(f.l[0], f.l[1], f.l[2])); camera.lookAt(controls.target); }
  function demoStart(t = 0) { if (!demo.data) demoBuild(); setMode('demo'); demo.t = t; demo.playing = true; demoApply(t); emit('demo', { type: 'start' }); }
  function demoToggle() { if (mode !== 'demo') return demoStart(); demo.playing = !demo.playing; emit('demo', { type: demo.playing ? 'play' : 'pause' }); }
  function demoRestart() { demoStart(0); }
  // ── tiempo ambiental (personas, ciclistas): sigue el reloj en modo interactivo y el tiempo del demo en el demo
  let ambT = 0; const ambient = { update: null };
  function renderAt(t) { if (!demo.data) demoBuild(); mode = 'demo'; demo.t = t; ambT = t; demoApply(t); ambient.update && ambient.update(ambT); updateLod(); renderer.render(scene, camera); }
  const lodList = Object.values(meshes).map(m => ({ m, t: m.userData.t, r: rMax[m.userData.t] })), camP = new T.Vector3();
  function updateLod() { camP.copy(camera.position); const k = 64 * (renderer.domElement.height > 0 ? 1080 / Math.max(540, renderer.domElement.height) : 1);
    for (const o of lodList) { const far = o.m.position.distanceTo(camP) > k * o.r; const g = far ? geosLod[o.t] : geos[o.t]; if (o.m.geometry !== g) o.m.geometry = g; } }
  // ── bucle
  const clock = new T.Clock(); const hooks = []; let looping = true;
  const frame = () => { const dt = Math.min(clock.getDelta(), .05);
    if (mode === 'demo') { if (demo.playing) { demo.t += dt; if (demo.t > demo.data.dur) { if (demo.loop) { demo.t = 0; emit('demo', { type: 'loop' }); } else { demo.t = demo.data.dur; demo.playing = false; emit('demo', { type: 'end' }); } } } demoApply(demo.t); ambT = demo.t; }
    else { ambT += dt; if (tween) stepTween(dt); else if (mode === 'walk' || mode === 'ride') updateFP(dt); else if (mode === 'tour') updateTour(dt); }
    controls.enabled = mode === 'orbit' && !tween; if (mode === 'orbit') controls.update();
    ambient.update && ambient.update(ambT); hooks.forEach(h => h(dt)); updateLod(); renderer.render(scene, camera); };
  const setLoop = on => { looping = on; renderer.setAnimationLoop(on ? frame : null); };
  const getState = () => ({ mode, view: currentView, tweening: !!tween, controlsEnabled: controls.enabled, keysDown: Object.values(keys).filter(Boolean).length, dragging: fp.dragging, tourIndex: tour.i, tourResume: tour.resume, tourPaused: tour.paused, ridePaused: ride.paused,
    demoT: demo.t, demoPlaying: demo.playing, demoDur: demo.data ? demo.data.dur : 0, listeners: Object.values(listeners).reduce((a, b) => a + b.length, 0), style, engine: T.isLite ? 'lite' : 'three r' + T.REVISION });
  const core = { renderer, scene, camera, controls, grp, flags, refresh, flyTo, setView, setMode, views, on, getState, fp, ride, tour, demo, style, col, W, F, G, M, E, sprite, inPoly, ambient,
    startWalk: (x, y, yaw, pitch) => setMode('walk', x == null ? {} : { x, y, yaw, pitch }), startRide: () => setMode('ride'), tourStart, tourGo, tourFinish, tourExit, tourStop: () => { if (mode === 'tour') setMode('orbit'); }, tourTogglePause,
    demoStart, demoToggle, demoRestart, demoBuild, renderAt, setLoop, ready: Promise.all(pend), places: R.places,
    onFrame: h => hooks.push(h), meshes, geos, geosLod, updateLod, getMode: () => mode, resize };
  if (HUM && window.EcoAmbiente) window.EcoAmbiente.build(core);
  resize(); refresh();
  { const v = views().iso; camera.position.set(...v.pos); controls.target.set(...v.tgt); camera.lookAt(controls.target); }
  setLoop(!opt.capture);
  return core;
}
window.EcoCore = { init, COL, COD, W, F, G, M, sprite, buildGeo, keepRows, matCanvas, cicloLoop, version: '2.0' };
})();
