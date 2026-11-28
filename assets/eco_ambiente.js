/* EcoSpace · ambientación de la VERSIÓN HUMANIZADA (Categoría 2/3: presentación, no diseño oficial).
   Dos capas independientes, ambas fuera de E.items y del inventario de 90 piezas:
   · grp.entorno         → calle (marcas sobre la avenida oficial de 7 m), guarnición, acera exterior y edificios genéricos fuera del terreno;
   · grp.ambienteHumano  → peatones, personas sentadas en bancas oficiales, grupos, familias, perros con correa, ciclistas y actividad temporal en el prado.
   No representa una ciudad real: sin nombres de calles, barrios ni edificios reconocibles. Las páginas minimalistas no cargan este archivo. */
(function () {
const TAU = Math.PI * 2;
// pseudoaleatorio determinista (mismo resultado en cada carga y en el video)
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SKIN = ['#5c3a21', '#7a4a2a', '#8d5524', '#a0662f', '#c68642', '#d9a066', '#e0ac69', '#f1c27d', '#ffdbac', '#3b2219'];
const HAIR = ['#1b1612', '#2a1d14', '#3d2817', '#5a3a1e', '#8a6239', '#b0895a', '#0f0f0f'];
const GRAY = ['#bdbab4', '#d8d6d2', '#9e9a94'];
const TOPS = ['#2f5d8a', '#b8433a', '#e8e2d4', '#3e6b4a', '#d9a441', '#6b4f8a', '#1f2a36', '#c76a8f', '#4f8fa6', '#8a5a3b', '#f0f0ec', '#556b2f'];
const BOTS = ['#2b2f3a', '#3b4a5c', '#5a5348', '#1e1e1e', '#6f6a60', '#294866', '#7a6a55'];

function build(core) {
  const T = THREE, E = core.E, W = core.W, col = core.col, G = core.G, F = core.F, grp = core.grp;
  const NGv = [.78 / Math.hypot(.78, 1), 1 / Math.hypot(.78, 1)], TGv = [NGv[1], -NGv[0]];        // normal hacia el parque y tangente de g(x)
  const onG = (u, d) => [TGv[0] * u + NGv[0] * d, 40 + TGv[1] * u + NGv[1] * d];                   // u: a lo largo de g desde (0, 40); d: distancia con signo (+ hacia el parque)
  const MC = {}, mat = (c, r = .85, o = {}) => { const k = c + r + JSON.stringify(o); return MC[k] || (MC[k] = new T.MeshStandardMaterial(Object.assign({ color: col(c), roughness: r }, o))); };
  const box = (w, h, d, c, o) => new T.Mesh(new T.BoxGeometry(w, h, d), Array.isArray(c) ? c : mat(c, .9, o));
  const cyl = (rt, rb, h, c, s = 10) => new T.Mesh(new T.CylinderGeometry(rt, rb, h, s), mat(c));
  const sph = (r, c, ws = 12, hs = 8) => new T.Mesh(new T.SphereGeometry(r, ws, hs), mat(c));
  const shadow = (o, cast = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
  const yawFor = psi => psi + Math.PI / 2;                                                         // mirar hacia el ángulo ψ del plano (local +Z → dirección ψ)
  const info = { personas: [], perros: [], ciclistas: [], edificios: [], temporales: [] };

  // ═══════════════════════════════ ENTORNO URBANO GENÉRICO (solo fuera del terreno)
  const ENV = grp.entorno;
  { const gnd = new T.Mesh(new T.PlaneGeometry(620, 620), mat('#a9a69d', 1)); gnd.rotation.x = -Math.PI / 2; gnd.position.set(30, -.505, -41); gnd.receiveShadow = true; ENV.add(gnd); }
  // banda sobre una franja de la avenida oficial (marcas viales, guarnición): [u0,u1] × [d0,d1] a la altura y
  const strip = (u0, u1, d0, d1, y, h, c, r = .9) => { const L = u1 - u0, wd = d1 - d0, m = box(L, h, wd, c); const cx = onG((u0 + u1) / 2, (d0 + d1) / 2);
    m.position.copy(W(cx[0], cx[1], y + h / 2)); m.rotation.y = Math.atan2(TGv[1], TGv[0]); m.receiveShadow = true; return m; };
  const U0 = -70, U1 = 150;
  ENV.add(strip(U0, U1, -.28, 0, -.42, .42, '#d2cec6'));                                          // guarnición junto a g(x): oculta el canto de la lámina
  ENV.add(strip(U0, U1, -7.0, -6.75, -.42, .06, '#d2cec6'));                                      // guarnición exterior
  ENV.add(strip(U0, U1, -10.2, -7.0, -.5, .12, '#d6d3cc'));                                       // acera exterior (fuera del terreno)
  for (const d of [-.55, -6.45]) ENV.add(strip(U0, U1, d - .06, d + .06, -.42, .012, '#f2efe6'));  // líneas de borde
  for (let u = U0; u < U1; u += 6) ENV.add(strip(u, u + 3, -3.56, -3.44, -.42, .012, '#f2efe6')); // línea central discontinua
  { const uA3 = (22 - 0) / TGv[0]; for (let d = -6.2; d < -.6; d += 1) ENV.add(strip(uA3 - 1.6, uA3 + 1.6, d, d + .5, -.42, .014, '#f4f1e8')); }   // paso peatonal frente al acceso A3
  // edificios genéricos: fachadas con ventanas dibujadas en canvas (sin texturas externas)
  // huella en el plano de una caja girada φ alrededor del eje vertical (local +X → dirección φ del plano; local +Z → φ − 90°)
  const footprint = (cx, cy, w, d, phi) => { const c = Math.cos(phi), sn = Math.sin(phi), out = []; for (const a of [-.5, 0, .5]) for (const bb of [-.5, 0, .5]) { const lx = a * w, lz = bb * d; out.push([cx + lx * c + lz * sn, cy + lx * sn - lz * c]); } return out; };
  const FAC = ['#e7e1d6', '#d9cfc0', '#c9b9a3', '#e3d9cc', '#bfc4c6', '#d4c3b0', '#e9e6df', '#cbb79b', '#b9aa98', '#dcd6cc'];
  const texCache = {};
  function facade(c, floors, bays, seed) { const k = c + floors + '_' + bays + '_' + (seed % 3); if (texCache[k]) return texCache[k];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d'), r = rng(seed); x.fillStyle = c; x.fillRect(0, 0, 256, 256);
    const fh = 256 / floors, bw = 256 / bays;
    for (let f = 0; f < floors; f++) { x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, f * fh, 256, 2);
      for (let b = 0; b < bays; b++) { const gf = f === floors - 1; const ww = bw * (gf ? .78 : .5), wh = fh * (gf ? .62 : .48), wx = b * bw + (bw - ww) / 2, wy = f * fh + fh * (gf ? .24 : .26);
        x.fillStyle = r() < .12 ? '#9fb3c2' : '#5d6b75'; x.fillRect(wx, wy, ww, wh); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(wx, wy, ww, wh * .18); } }
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return texCache[k] = t; }
  const roofM = mat('#8f8b84', .95);
  function building(cx, cy, w, d, h, rot, seed) { const r = rng(seed), c = FAC[Math.floor(r() * FAC.length)], floors = Math.max(2, Math.round(h / 3.2));
    const mF = new T.MeshStandardMaterial({ color: col('#ffffff'), roughness: .9, map: facade(c, floors, Math.max(2, Math.round(w / 3.4)), seed) });
    const mS = new T.MeshStandardMaterial({ color: col('#ffffff'), roughness: .9, map: facade(c, floors, Math.max(2, Math.round(d / 3.4)), seed + 1) });
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), [mS, mS, roofM, roofM, mF, mF]); b.position.copy(W(cx, cy, -.5 + h / 2)); b.rotation.y = rot; b.castShadow = b.receiveShadow = true; ENV.add(b);
    const cap = box(w + .3, .35, d + .3, '#a7a29a'); cap.position.copy(W(cx, cy, -.5 + h + .17)); cap.rotation.y = rot; ENV.add(cap);
    const corners = footprint(cx, cy, w, d, rot).filter((_, i) => [0, 2, 6, 8].includes(i));
    info.edificios.push({ cx, cy, w, d, h, rot, corners }); }
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; if (!l2) return Math.hypot(p[0] - a[0], p[1] - a[1]); const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const polyDist = (p, P) => { if (core.inPoly(p, P)) return -1; let m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) m = Math.min(m, segDist(p, P[j], P[i])); return m; };
  const clearOf = (pts, P, gap) => pts.every(q => polyDist(q, P) >= gap);
  const views = core.views(), toPlan = v => [v.pos[0], -v.pos[2]];
  const keepViews = (pts) => ['avenida', 'escuela'].every(k => { const c = toPlan(views[k]); return pts.every(q => segDist(q, c, [30, 41.35]) > 16 || Math.hypot(q[0] - 30, q[1] - 41.35) > Math.hypot(c[0] - 30, c[1] - 41.35)); });
  { // fila frente al parque, al otro lado de la avenida: altura moderada (2–4 plantas) para no tapar el parque
    const r = rng(11), rot = Math.atan2(TGv[1], TGv[0]); let u = -62, k = 0;
    while (u < 140) { const w = 12 + r() * 10, d = 12 + r() * 6, h = 7 + r() * 5.5, c = onG(u + w / 2, -16 - d / 2), fp = footprint(c[0], c[1], w, d, rot);
      if (keepViews(fp)) building(c[0], c[1], w, d, h, rot, 100 + k); u += w + (++k % 3 === 0 ? 12 : 7); } }
  { // tejido urbano al norte, al oeste y al este (fuera del terreno, la escuela y la avenida)
    const r = rng(23); for (let gx = -150; gx <= 210; gx += 27) for (let gy = -150; gy <= 240; gy += 27) {
      const w = 13 + r() * 9, d = 12 + r() * 8, h = 9 + r() * 15, jx = (r() - .5) * 6, jy = (r() - .5) * 6, cx = gx + jx, cy = gy + jy;
      if (Math.hypot(cx - 30, cy - 41) > 230) continue; const fp = footprint(cx, cy, w, d, 0);
      const avBand = fp.every(q => { const dd = (.78 * q[0] + q[1] - 40) / Math.hypot(.78, 1); return dd > 3 || dd < -42; });
      if (!avBand || !clearOf(fp, E.terr, 14) || !clearOf(fp, E.ctx.escuela, 10) || !keepViews(fp)) continue;
      building(cx, cy, w, d, Math.min(h, 10 + polyDist([cx, cy], E.terr) * .22), 0, 500 + gx * 7 + gy); } }

  // ═══════════════════════════════ PERSONAS (ambientación, capa aparte)
  const AMB = grp.ambienteHumano; AMB.userData.dinamico = true;          // se mueve: el motor incluido recalcula solo esta sombra cada cuadro
  function person(o) { const r = rng(o.seed || 1), s = (o.h || 1.7) / 1.7, kid = o.kid, elder = o.elder;
    const skin = o.skin || SKIN[Math.floor(r() * SKIN.length)], hair = o.hair || (elder ? GRAY[Math.floor(r() * GRAY.length)] : HAIR[Math.floor(r() * HAIR.length)]);
    const top = o.top || TOPS[Math.floor(r() * TOPS.length)], bot = o.bot || BOTS[Math.floor(r() * BOTS.length)], shoe = r() < .5 ? '#1a1a1a' : '#e9e7e2';
    const root = new T.Group(), hipY = .86 * s;
    const leg = side => { const hip = new T.Group(); hip.position.set(side * .095 * s, hipY, 0); const th = cyl(.068 * s, .058 * s, .42 * s, bot, 8); th.position.y = -.21 * s; hip.add(th);
      const knee = new T.Group(); knee.position.y = -.42 * s; hip.add(knee); const sh = cyl(.055 * s, .045 * s, .4 * s, o.shorts ? skin : bot, 8); sh.position.y = -.2 * s; knee.add(sh);
      const ft = box(.1 * s, .07 * s, .24 * s, shoe); ft.position.set(0, -.405 * s, .05 * s); knee.add(ft); root.add(hip); return { hip, knee }; };
    const L = leg(1), Rr = leg(-1);
    const up = new T.Group(); up.position.y = hipY; root.add(up);
    const pel = box(.3 * s, .14 * s, .19 * s, bot); pel.position.y = .04 * s; up.add(pel);
    const tor = cyl(.19 * s, .155 * s, .5 * s, top, 10); tor.scale.z = .62; tor.position.y = .32 * s; up.add(tor);
    if (o.skirt) { const sk = cyl(.17 * s, .26 * s, .34 * s, bot, 12); sk.position.y = -.12 * s; up.add(sk); }
    const nk = cyl(.045 * s, .05 * s, .08 * s, skin, 8); nk.position.y = .6 * s; up.add(nk);
    const head = sph(.105 * s, skin); head.position.y = .72 * s; head.scale.set(1, 1.12, 1.04); up.add(head);
    const hr = sph(.112 * s, hair); hr.scale.set(1, o.longHair ? .95 : .62, 1.05); hr.position.set(0, .755 * s, -.012 * s); up.add(hr);
    if (o.longHair) { const lh = box(.2 * s, .26 * s, .06 * s, hair); lh.position.set(0, .62 * s, -.085 * s); up.add(lh); }
    if (o.cap) { const cp = cyl(.115 * s, .115 * s, .05 * s, o.cap, 12); cp.position.y = .8 * s; up.add(cp); const vis = box(.16 * s, .015 * s, .12 * s, o.cap); vis.position.set(0, .785 * s, .12 * s); up.add(vis); }
    const arm = side => { const sh = new T.Group(); sh.position.set(side * .215 * s, .53 * s, 0); const a = cyl(.05 * s, .042 * s, .56 * s, o.shortSleeves ? skin : top, 8); a.position.y = -.28 * s; sh.add(a);
      const hand = sph(.045 * s, skin, 8, 6); hand.position.y = -.58 * s; sh.add(hand); sh.rotation.z = side * .06; up.add(sh); return sh; };
    const aL = arm(1), aR = arm(-1);
    if (elder) up.rotation.x = .08;
    shadow(root); return { g: root, L, R: Rr, aL, aR, up, s, hipY, kid };
  }
  const POSE = {
    walk(p, ph, k = 1) { const a = Math.sin(ph); p.L.hip.rotation.x = -.42 * a * k; p.R.hip.rotation.x = .42 * a * k; p.L.knee.rotation.x = .55 * Math.max(0, -Math.sin(ph - .6)) * k + .05; p.R.knee.rotation.x = .55 * Math.max(0, Math.sin(ph - .6)) * k + .05;
      p.aL.rotation.x = .34 * a * k; p.aR.rotation.x = -.34 * a * k; p.g.position.y = (p.baseY || 0) + .025 * p.s * Math.abs(Math.cos(ph)); },
    stand(p, t, ph) { p.L.hip.rotation.x = p.R.hip.rotation.x = 0; p.L.knee.rotation.x = p.R.knee.rotation.x = 0; p.up.rotation.z = .02 * Math.sin(t * .7 + ph);
      p.aL.rotation.x = .05 * Math.sin(t * .9 + ph); p.aR.rotation.x = p.talk ? -.45 + .18 * Math.sin(t * 2.1 + ph) : .05 * Math.sin(t * .8 + ph + 1); },
    sit(p, t, ph) { p.L.hip.rotation.x = p.R.hip.rotation.x = -Math.PI / 2; p.L.knee.rotation.x = p.R.knee.rotation.x = Math.PI / 2; p.L.hip.rotation.z = .05; p.R.hip.rotation.z = -.05;
      p.aL.rotation.x = p.aR.rotation.x = -.55; p.up.rotation.z = .015 * Math.sin(t * .6 + ph); if (p.talk) p.aR.rotation.x = -.8 + .2 * Math.sin(t * 1.7 + ph); },
    ground(p, t, ph) { p.L.hip.rotation.x = p.R.hip.rotation.x = -2.35; p.L.knee.rotation.x = p.R.knee.rotation.x = 2.35; p.L.hip.rotation.z = .3; p.R.hip.rotation.z = -.3;
      p.aL.rotation.x = -.9; p.aR.rotation.x = -.75 + .15 * Math.sin(t * 1.3 + ph); p.up.rotation.x = .05; },
    ride(p, ph) { p.up.rotation.x = .32; p.L.hip.rotation.x = -1.15 + .42 * Math.sin(ph); p.R.hip.rotation.x = -1.15 - .42 * Math.sin(ph); p.L.knee.rotation.x = 1.25 - .45 * Math.sin(ph); p.R.knee.rotation.x = 1.25 + .45 * Math.sin(ph);
      p.aL.rotation.x = p.aR.rotation.x = -1.05; } };
  const place = (o, x, y, h, psi) => { o.position.copy(W(x, y, h)); o.rotation.y = yawFor(psi); };
  let seed = 7;
  // ── trayectorias (polilíneas en el plano) y movimiento a lo largo de ellas
  function path(pts, closed) { const P = closed ? [...pts, pts[0]] : pts, c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { len: c[c.length - 1], at(s) { s = Math.max(0, Math.min(c[c.length - 1] - 1e-6, s)); let i = 1; while (i < c.length - 1 && c[i] < s) i++; const u = (s - c[i - 1]) / (c[i] - c[i - 1]), a = P[i - 1], b = P[i];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; } }; }
  const loopAt = (pa, s) => pa.at(((s % pa.len) + pa.len) % pa.len);
  const ping = (pa, s) => { const L = pa.len, m = ((s % (2 * L)) + 2 * L) % (2 * L); if (m <= L) return pa.at(m); const q = pa.at(2 * L - m); return [q[0], q[1], q[2] + Math.PI]; };
  // sendero x = 22: dos carriles a ±0.55 m; entre los bolardos (y 53.3–59.2) se pasa por el centro
  const lane = (side, y) => { const c = 22, off = .55 * side; if (y > 53.3 && y < 59.2) return c; if (y > 52.3 && y <= 53.3) return c + off * (53.3 - y); if (y >= 59.2 && y < 60.2) return c + off * (y - 59.2); return c + off; };
  const sv = []; for (let y = 26.8; y <= 75.6; y += .5) sv.push([lane(1, y), y]); for (let y = 75.6; y >= 26.8; y -= .5) sv.push([lane(-1, y), y]);
  const SV = path(sv, true);
  // la acera se recorre hasta x = 40: la personita oficial P10 está sobre la acera en x ≈ 43.5
  const xs = []; for (let x = 4; x <= 40; x += 1) xs.push(x); const ACE = d => path(xs.map(x => { const u = x / TGv[0]; return onG(u, d); }), false);
  const walkers = [];
  const addWalker = (o, fn, speed, off) => { const p = person(Object.assign({ seed: seed++ }, o)); AMB.add(p.g); const w = { p, fn, speed, off, kind: 'peatón', id: 'H' + (info.personas.length + 1) }; walkers.push(w);
    info.personas.push({ id: w.id, tipo: o.kid ? 'niño caminando' : o.elder ? 'adulto mayor caminando' : 'peatón', zona: o.zona, at: t => { const q = fn(t * speed + off); return [q[0], q[1]]; }, r: .25 }); return w; };
  addWalker({ h: 1.66, longHair: true, top: '#b8433a', zona: 'sendero x = 22' }, s => loopAt(SV, s), 1.25, 0);
  addWalker({ h: 1.72, elder: true, top: '#556b2f', bot: '#5a5348', cap: '#3a3a3a', zona: 'sendero x = 22' }, s => loopAt(SV, s), .85, SV.len * .45);
  addWalker({ h: 1.6, top: '#4f8fa6', shorts: true, shortSleeves: true, zona: 'sendero x = 22' }, s => loopAt(SV, s), 1.15, SV.len * .78);
  // familia en la acera (adulto + niño, mismo sentido)
  const famA = ACE(.75), famK = ACE(1.4);
  addWalker({ h: 1.74, top: '#2f5d8a', zona: 'acera' }, s => ping(famA, s), 1.0, 6);
  addWalker({ h: 1.18, kid: true, top: '#d9a441', shorts: true, shortSleeves: true, zona: 'acera' }, s => ping(famK, s), 1.0, 6);
  // conexión parada → plaza del carrusel
  // carril a 0.55 m del eje del sendero carrusel–parada: la personita oficial P10 está sobre el eje
  const SC = path([[43.1 + .43, 7.14 - .34], [44.75 + .43, 9.25 - .34]], false); addWalker({ h: 1.68, skirt: true, longHair: true, top: '#c76a8f', zona: 'sendero carrusel–parada' }, s => ping(SC, s), .9, 0);
  // paseo con perro por la acera (perro del lado del parque, con correa)
  const dogA = ACE(.95), dogD = ACE(1.6);
  const dw = addWalker({ h: 1.7, top: '#3e6b4a', zona: 'acera' }, s => ping(dogA, s), 1.05, 30);
  function dog(c, sd) { const r = rng(sd), g = new T.Group(), body = box(.2, .2, .5, c); body.position.y = .36; g.add(body); const hd = box(.16, .16, .19, c); hd.position.set(0, .5, .3); g.add(hd);
    const sn = box(.09, .08, .1, '#2a2420'); sn.position.set(0, .47, .42); g.add(sn); for (const sx of [-1, 1]) { const ea = box(.04, .08, .05, c); ea.position.set(sx * .06, .6, .27); g.add(ea); }
    const legs = []; for (const [lx, lz] of [[.07, .18], [-.07, .18], [.07, -.18], [-.07, -.18]]) { const lg = new T.Group(); lg.position.set(lx, .28, lz); const m = box(.05, .27, .05, c); m.position.y = -.135; lg.add(m); g.add(lg); legs.push(lg); }
    const tail = cyl(.015, .02, .22, c, 6); tail.position.set(0, .45, -.3); tail.rotation.x = -.8; g.add(tail); const collar = box(.17, .03, .17, '#b8433a'); collar.position.set(0, .45, .2); g.add(collar);
    shadow(g); return { g, legs, tail }; }
  const leashM = new T.LineBasicMaterial({ color: col('#262626') });
  function leash() { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), leashM); l.frustumCulled = false; AMB.add(l); return l; }
  const dogs = [];
  { const d = dog('#8a5a3b', 91), fn = t => ping(dogD, t * 1.05 + 30 + .45); AMB.add(d.g); const l = leash(); dogs.push({ d, l, fn, w: dw }); info.perros.push({ id: 'D1', zona: 'acera', at: t => { const q = fn(t); return [q[0], q[1]]; }, r: .3 }); }
  // ── personas quietas (grupos que conversan)
  const idle = [];
  const addIdle = (o, x, y, psi, pose = 'stand', h = 0) => { const p = person(Object.assign({ seed: seed++ }, o)); p.talk = !!o.talk; p.pose = pose; p.ph = (seed * 1.7) % TAU; place(p.g, x, y, h, psi); AMB.add(p.g); idle.push(p);
    info.personas.push({ id: 'H' + (info.personas.length + 1), tipo: pose === 'sit' ? 'sentado en banca oficial' : pose === 'ground' ? 'picnic en el prado' : o.kid ? 'niño' : o.elder ? 'adulto mayor' : 'grupo', zona: o.zona, at: () => [x, y], r: pose === 'stand' ? .25 : .35, banca: o.banca }); return p; };
  const ring = (cx, cy, n, r, a0, zona, os = []) => { for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; addIdle(Object.assign({ zona, talk: i === 0 }, os[i] || {}), cx + r * Math.cos(a), cy + r * Math.sin(a), a + Math.PI); } };
  ring(16.9, 80.2, 3, .58, .3, 'plaza cultural', [{ h: 1.75, top: '#1f2a36' }, { h: 1.62, longHair: true, skirt: true }, { h: 1.7, elder: true }]);
  ring(27.0, 87.3, 2, .45, .9, 'plaza cultural', [{ h: 1.68, longHair: true }, { h: 1.78 }]);
  ring(38.6, 67.6, 3, .6, 2.2, 'gran prado', [{ h: 1.72, top: '#e8e2d4' }, { h: 1.64, longHair: true }, { h: 1.8, cap: '#2f5d8a' }]);
  addIdle({ h: 1.7, zona: 'plaza del carrusel' }, 50.2, 8.3, Math.atan2(11.5 - 8.3, 46.5 - 50.2)); addIdle({ h: 1.18, kid: true, top: '#d9a441', zona: 'plaza del carrusel' }, 50.75, 7.45, Math.atan2(11.5 - 7.45, 46.5 - 50.75));
  addIdle({ h: 1.76, zona: 'plaza del carrusel', talk: true }, 41.6, 15.6, Math.atan2(11.5 - 15.6, 46.5 - 41.6)); addIdle({ h: 1.05, kid: true, top: '#c76a8f', zona: 'plaza del carrusel' }, 41.05, 15.05, Math.atan2(11.5 - 15.05, 46.5 - 41.05));
  // ── sentados en bancas oficiales (no se mueven las bancas; las personas se colocan sobre su asiento)
  const it = id => E.items.find(i => i.id === id);
  const onC = (id, deg, o = {}) => { const b = it(id), a = (b.giro + deg) * Math.PI / 180, r = 1.25, x = b.x + r * Math.cos(a), y = b.y + r * Math.sin(a), p = person(Object.assign({ seed: seed++ }, o));
    p.g.position.copy(W(x, y, .45 - p.hipY)); p.g.rotation.y = yawFor(a + Math.PI); p.pose = 'sit'; p.talk = !!o.talk; p.ph = seed; AMB.add(p.g); idle.push(p);
    info.personas.push({ id: 'H' + (info.personas.length + 1), tipo: 'sentado en banca oficial', zona: id, at: () => [x, y], r: .3, banca: id }); };
  const onA = (id, deg, o = {}) => { const b = it(id), a = deg * Math.PI / 180, r = .95, x = b.x + r * Math.cos(a), y = b.y + r * Math.sin(a), p = person(Object.assign({ seed: seed++ }, o));
    p.g.position.copy(W(x, y, .47 - p.hipY)); p.g.rotation.y = yawFor(a); p.pose = 'sit'; p.talk = !!o.talk; p.ph = seed; AMB.add(p.g); idle.push(p);
    info.personas.push({ id: 'H' + (info.personas.length + 1), tipo: 'sentado en banca oficial', zona: id, at: () => [x, y], r: .3, banca: id }); };
  onC('BC1', 50, { h: 1.7, talk: true }); onC('BC1', 125, { h: 1.62, longHair: true }); onC('BC2', 90, { h: 1.72, elder: true });
  onC('BC4', 40, { h: 1.66, longHair: true, talk: true }); onC('BC4', 140, { h: 1.75 }); onC('BC5', 90, { h: 1.7, elder: true, cap: '#6b4f8a' }); onC('BC3', 90, { h: 1.68 });
  onA('BA3', 200, { h: 1.68, elder: true, talk: true }); onA('BA3', 245, { h: 1.62, elder: true, longHair: true }); onA('BA5', 30, { h: 1.74 }); onA('BA2', 300, { h: 1.6, longHair: true });
  // ── gran prado: picnic ligero y juego informal (temporales, sin mobiliario fijo; el centro sigue libre)
  { const cx = 30.4, cy = 60.0, rot = .35, bl = new T.Mesh(new T.BoxGeometry(2.0, .02, 1.5), mat('#c94f4f', .95)); bl.position.copy(W(cx, cy, .012)); bl.rotation.y = rot; bl.receiveShadow = true; AMB.add(bl);
    const bk = box(.36, .22, .26, '#a07a4a'); bk.position.copy(W(cx + .2, cy + .1, .13)); bk.rotation.y = rot; AMB.add(shadow(bk)); info.temporales.push({ id: 'manta de picnic', at: () => [cx, cy], r: 1.25 });
    for (const [dx, dy, o] of [[-.8, .2, { h: 1.7 }], [.75, -.15, { h: 1.62, longHair: true }], [0, -.85, { h: 1.15, kid: true, top: '#4f8fa6' }]]) { const x = cx + dx, y = cy + dy, p = person(Object.assign({ seed: seed++ }, o));
      p.g.position.copy(W(x, y, .13 - p.hipY)); p.g.rotation.y = yawFor(Math.atan2(cy - y, cx - x)); p.pose = 'ground'; p.ph = seed; AMB.add(p.g); idle.push(p);
      info.personas.push({ id: 'H' + (info.personas.length + 1), tipo: 'picnic en el prado', zona: 'gran prado', at: () => [x, y], r: .45 }); } }
  const kidA = addIdle({ h: 1.25, kid: true, top: '#d9a441', shorts: true, shortSleeves: true, zona: 'gran prado' }, 32.2, 71.4, Math.atan2(73.6 - 71.4, 34.8 - 32.2));
  const kidB = addIdle({ h: 1.32, kid: true, top: '#2f5d8a', shorts: true, shortSleeves: true, zona: 'gran prado' }, 34.8, 73.6, Math.atan2(71.4 - 73.6, 32.2 - 34.8));
  kidA.pose = kidB.pose = 'stand'; kidA.talk = kidB.talk = false;
  const ball = sph(.11, '#f2f2ee', 14, 10); ball.castShadow = true; AMB.add(ball);
  // ── ciclistas: circuito sobre la geometría oficial (eje m(x) en 8 ≤ x ≤ 49 y anillos de retorno de radio 3 m)
  const EJ = E.eje, nrm = (x) => { const d = -0.08 * x + 1.62, l = Math.hypot(1, d); return [-d / l, 1 / l]; };
  const ejePt = (x, off) => { const y = -0.04 * x * x + 1.62 * x + 40, n = nrm(x); return [x + n[0] * off, y + n[1] * off]; };
  function cycleLoop(off) { const C0 = E.ret[0], C1 = E.ret[1], pts = [];
    const xIn0 = (() => { let x = 8; while (Math.hypot(...[0, 1].map(k => ejePt(x, 0)[k] - C0[k])) < 3) x += .01; return x; })(), xIn1 = (() => { let x = 49; while (Math.hypot(...[0, 1].map(k => ejePt(x, 0)[k] - C1[k])) < 3) x -= .01; return x; })();
    for (let x = xIn0; x <= xIn1; x += .5) pts.push(ejePt(x, -off));
    const arc = (C, a0, a1, r0, r1) => { let sw = ((a1 - a0) % TAU + TAU) % TAU; if (sw < Math.PI) sw -= TAU; const n = 48; for (let i = 1; i < n; i++) { const a = a0 + sw * i / n, r = r0 + (r1 - r0) * i / n; pts.push([C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]); } };
    const pA = ejePt(xIn1, -off), pB = ejePt(xIn1, off); arc(C1, Math.atan2(pA[1] - C1[1], pA[0] - C1[0]), Math.atan2(pB[1] - C1[1], pB[0] - C1[0]), Math.hypot(pA[0] - C1[0], pA[1] - C1[1]), Math.hypot(pB[0] - C1[0], pB[1] - C1[1]));
    for (let x = xIn1; x >= xIn0; x -= .5) pts.push(ejePt(x, off));
    const qA = ejePt(xIn0, off), qB = ejePt(xIn0, -off); arc(C0, Math.atan2(qA[1] - C0[1], qA[0] - C0[0]), Math.atan2(qB[1] - C0[1], qB[0] - C0[0]), Math.hypot(qA[0] - C0[0], qA[1] - C0[1]), Math.hypot(qB[0] - C0[0], qB[1] - C0[1]));
    return path(pts, true); }
  const CL = cycleLoop(.6);
  function bike(c) { const g = new T.Group(), fr = mat(c, .5), dk = mat('#1d1d1d', .6);
    for (const z of [-.52, .52]) { const w = new T.Mesh(new T.TorusGeometry(.33, .022, 6, 22), dk); w.rotation.y = Math.PI / 2; w.position.set(0, .35, z); g.add(w); }
    const tube = (a, b, r = .018, m = fr) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), t = new T.Mesh(new T.CylinderGeometry(r, r, L, 6), m);
      t.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); t.rotation.x = Math.atan2(dz, dy); g.add(t); };
    tube([0, .35, -.52], [0, .58, -.1]); tube([0, .58, -.1], [0, .35, .05]); tube([0, .35, .05], [0, .82, .38]); tube([0, .82, -.12], [0, .84, .38]); tube([0, .58, -.1], [0, .9, -.12]);
    tube([0, .35, .52], [0, .82, .38]); tube([0, .82, .38], [0, 1.0, .34]); const hb = box(.5, .025, .025, '#1d1d1d'); hb.position.set(0, 1.0, .34); g.add(hb); const sad = box(.12, .04, .24, '#1d1d1d'); sad.position.set(0, .93, -.14); g.add(sad);
    return shadow(g); }
  const riders = [];
  const addRider = (c, o, fn, speed, off, zona, still) => { const g = new T.Group(), b = bike(c), p = person(Object.assign({ seed: seed++ }, o)); g.add(b); p.g.position.set(0, .93 - p.hipY + .02, -.16); g.add(p.g); AMB.add(g);
    const rd = { g, p, fn, speed, off, still }; riders.push(rd); info.ciclistas.push({ id: 'B' + (info.ciclistas.length + 1), zona, at: t => { const q = fn(t * speed + off); return [q[0], q[1]]; }, r: .45 }); return rd; };
  [[.0, '#b8433a', { h: 1.74, cap: '#f0f0ec' }, 5.2], [.27, '#2f5d8a', { h: 1.66, longHair: true }, 4.6], [.55, '#e8e2d4', { h: 1.8 }, 5.6], [.8, '#3e6b4a', { h: 1.7, top: '#d9a441' }, 4.2]]
    .forEach(([f, c, o, v]) => addRider(c, o, s => loopAt(CL, s), v, f * CL.len, 'ciclovía'));
  // dos ciclistas en el acceso A2 (ramal x = 47), detenidos al norte de la fila de bolardos BO5–BO7, a los lados del carril
  addRider('#c76a8f', { h: 1.68, longHair: true }, () => [46.4, 50.6, -Math.PI / 2], 0, 0, 'acceso A2', true);
  addRider('#4f8fa6', { h: 1.76, cap: '#1f2a36' }, () => [47.6, 49.0, -Math.PI / 2 + .12], 0, 0, 'acceso A2', true);
  // ═══════════════════════════════ animación (determinista en t)
  core.ambient.update = t => {
    if (!grp.ambienteHumano.visible) return;
    for (const w of walkers) { const q = w.fn(t * w.speed + w.off); place(w.p.g, q[0], q[1], 0, q[2]); w.p.baseY = 0; POSE.walk(w.p, (t * w.speed + w.off) / (.7 * w.p.s) * Math.PI, w.p.kid ? 1.1 : 1); }
    for (const p of idle) { if (p.pose === 'sit') POSE.sit(p, t, p.ph); else if (p.pose === 'ground') POSE.ground(p, t, p.ph); else POSE.stand(p, t, p.ph); }
    for (const r of riders) { const q = r.fn(t * r.speed + r.off); place(r.g, q[0], q[1], 0, q[2]); if (r.still) { POSE.ride(r.p, 0); r.p.R.hip.rotation.x = -.2; r.p.R.knee.rotation.x = .25; r.p.R.hip.rotation.z = -.18; r.g.rotation.z = .06; }
      else POSE.ride(r.p, (t * r.speed + r.off) / 2.1 * TAU); }
    for (const k of dogs) { const q = k.fn(t); place(k.d.g, q[0], q[1], 0, q[2]); const ph = t * 9; k.d.legs.forEach((l, i) => l.rotation.x = .5 * Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0))); k.d.tail.rotation.z = .4 * Math.sin(t * 6);
      k.w.p.g.updateMatrixWorld(true); k.d.g.updateMatrixWorld(true); const hand = new T.Vector3(), coll = new T.Vector3();
      k.w.p.aL.children[1].getWorldPosition(hand); k.d.g.children[k.d.g.children.length - 1].getWorldPosition(coll); const a = k.l.geometry.attributes.position; a.setXYZ(0, hand.x, hand.y, hand.z); a.setXYZ(1, coll.x, coll.y, coll.z); a.needsUpdate = true; }
    // pelota entre los dos niños (parábola de 2 s)
    const u = (t % 2) / 2, dirAB = Math.floor(t / 2) % 2, A = dirAB ? [34.8, 73.6] : [32.2, 71.4], B = dirAB ? [32.2, 71.4] : [34.8, 73.6];
    ball.position.copy(W(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, .9 + 1.6 * u * (1 - u) * 2));
    kidA.aR.rotation.x = kidB.aR.rotation.x = -.6;
  };
  core.ambienteInfo = info;
  core.ambient.update(0);
}
window.EcoAmbiente = { build };
})();
