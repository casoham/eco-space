/* EcoSpace · rutas de presentación (Categoría 2: no alteran el diseño oficial).
   Paradas del recorrido guiado (14), puntos de inicio de primera persona y recorrido cinematográfico del Demo.
   Coordenadas en metros del plano [x, y, altura]. Todo validado contra el terreno y las 90 piezas
   con herramientas/verificar_rutas.js (líneas de visión, colisiones y suavidad). */
(function () {
const E = window.ECO, F = x => -0.08 * x * x + 4.02 * x + 40, G = x => -0.78 * x + 40, M = x => -0.04 * x * x + 1.62 * x + 40;
const STOPS = [
 { t: 'Vista general', d: 'Parque lineal de movilidad + plaza cultural: seis zonas, 90 piezas y una ciclovía de 2.5 m definida por m(x).', cam: 'iso' },
 { t: 'Acceso ciclista A1 · avenida', d: 'Ramal en x = 15 que conecta la avenida con la ciclovía; acera de 2 m junto a g(x).', cam: [8, G(15) - 9, 2.2], look: [19, G(15) + 8, 1.2] },
 { t: 'Retorno oeste · fuente A', d: 'Isleta circular (radio 3 m) con una fuente en el centro: zona 3. Toma elevada para que ningún árbol tape la fuente.', cam: [12.93, 56.7, 5], look: [8, 50.4, 1.3] },
 { t: 'Ciclovía · m(x)', d: 'Eje m(x) = −0.04x² + 1.62x + 40, limitado a 8 ≤ x ≤ 49 para que los retornos queden dentro del terreno.', cam: [24, M(24) - 5, 1.9], look: [34, M(34), 1] },
 { t: 'Arboleda densa sur', d: 'Zona 4: árboles B «nube» y bancas A que rodean un árbol.', cam: [17, 25, 3.2], look: [29, 38, 2.6] },
 { t: 'Plaza del carrusel', d: 'Zona 2: plaza de radio 7 m, bancas C en media luna y bebedero junto a la parada.', cam: [37.96, 15.66, 5], look: [46.5, 11.5, 1.2] },
 { t: 'Carrusel P01 v3', d: 'Sólido de revolución Ø 5.0 m × 4.0 m, completo con su plataforma y cubierta; volumen geométrico ≈ 26.602 m³ (no es aforo).', cam: [34.62, 13.17, 3.2], look: [46.5, 11.5, 2.0] },
 { t: 'Retorno este · fuente A', d: 'Segunda isleta de fuente, con el ramal hacia la escuela al fondo.', cam: [47.78, 16.45, 3.2], look: [49, 23.34, 1.4] },
 { t: 'Gran prado norte', d: 'Zona 5: espacio flexible para picnic, juego informal, descanso, convivencia y actividades culturales temporales. El centro se mantiene libre.', cam: [30, 53, 3.4], look: [36, 68, 1.2] },
 { t: 'Sendero verde · x = 22', d: 'Sendero peatonal de 1.5 m que sube hasta la plaza cultural, con faroles y basureros; la cámara se eleva para ver su continuidad.', cam: [25, 48, 3.4], look: [22, 78, 2.2] },
 { t: 'Plaza cultural · gazebo', d: 'Gazebo B de una sola pieza, visto completo desde el sur: techo, 8 columnas, barandal de 330° y abertura de 30°.', cam: [19, 66.5, 3.2], look: [22.5, 82, 3.0] },
 { t: 'Dentro del gazebo', d: 'La cámara avanza por el sendero y entra por la abertura de 30° hasta el interior, a altura humana sobre la base.', cam: [22.5, 79.2, 2.7], look: [22.5, 87, 3.2], fly: 7 },
 { t: 'Acceso ciclista A2 · escuela', d: 'Ramal en x = 47 hacia el borde superior f(x), junto a la escuela (contexto esquemático). Vista desde el interior del parque para leer el ramal completo.', cam: [40, 36.5, 6.5], look: [47.3, 49, 1.0] },
 { t: 'Vista general', d: 'Eco Space completo: la geometría del terreno y las piezas no cambian; solo cambia cómo se recorre.', cam: 'iso' }];
// puntos de inicio de primera persona: dentro del terreno, a ≥ 0.9 m de cualquier pieza y orientados al objetivo
const PLACES = [
 { n: 'Sendero x = 22', x: 22, y: 27.5, yaw: Math.PI / 2, pitch: 0.03 },
 { n: 'Plaza carrusel', x: 52.5, y: 1.11, yaw: 2.094, pitch: 0.07 },
 { n: 'Gazebo (exterior)', x: 23.5, y: 64.5, yaw: 1.628, pitch: 0.1 },
 { n: 'Gran prado', x: 28.5, y: 52, yaw: 1.0, pitch: 0.03 },
 { n: 'Arboleda sur', x: 18, y: 33, yaw: 0.55, pitch: 0.03 },
 { n: 'Acera', x: 9, y: 35.4, yaw: -0.66, pitch: 0.0 }];

// ── Demo cinematográfico: línea de tiempo de cámara determinista, muestreada a 30 fps
const TAU = Math.PI * 2, sm = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u, L3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
function CR(P, u) {                       // spline de Hermite C1 parametrizada por longitud de cuerda (velocidad continua)
  if (P.length === 2) return L3(P[0], P[1], u);
  const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]) + 1e-9);
  const tot = d[d.length - 1], s = Math.min(tot - 1e-9, Math.max(0, u * tot)); let i = 0; while (i < P.length - 2 && d[i + 1] < s) i++;
  const h = d[i + 1] - d[i], t = (s - d[i]) / h, n = P.length - 1;
  const t1 = i === 0 ? [0, 1, 2].map(k => (P[1][k] - P[0][k]) / h) : [0, 1, 2].map(k => (P[i + 1][k] - P[i - 1][k]) / (d[i + 1] - d[i - 1]));
  const t2 = i + 1 === n ? [0, 1, 2].map(k => (P[n][k] - P[n - 1][k]) / h) : [0, 1, 2].map(k => (P[i + 2][k] - P[i][k]) / (d[i + 2] - d[i]));
  const h00 = 2 * t ** 3 - 3 * t ** 2 + 1, h10 = t ** 3 - 2 * t ** 2 + t, h01 = -2 * t ** 3 + 3 * t ** 2, h11 = t ** 3 - t ** 2;
  return [0, 1, 2].map(k => h00 * P[i][k] + h10 * h * t1[k] + h01 * P[i + 1][k] + h11 * h * t2[k]); }
const EJE = E.eje.map(q => [q[0], q[1]]), cum = [0];
for (let i = 1; i < EJE.length; i++) cum.push(cum[i - 1] + Math.hypot(EJE[i][0] - EJE[i - 1][0], EJE[i][1] - EJE[i - 1][1]));
const ejeS = x => { const t = (x - E.domM[0]) / (E.domM[1] - E.domM[0]); const i = Math.min(EJE.length - 2, Math.max(0, Math.floor(t * (EJE.length - 1)))); return cum[i] + (cum[i + 1] - cum[i]) * (t * (EJE.length - 1) - i); };
const ejeAtS = s => { s = Math.max(0, Math.min(cum[cum.length - 1], s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [lerp(EJE[i - 1][0], EJE[i][0], u), lerp(EJE[i - 1][1], EJE[i][1], u)]; };
function buildDemo(V) {                   // V = {iso:{p,l}} en coordenadas del plano (depende del aspecto de pantalla)
  const segs = []; let cur = null, T = 0; const add = s => { s.t0 = T; T += s.dur; segs.push(s); cur = s.at(1); };
  const P = (p, l) => ({ p, l });
  const fly = (to, dur, via = [], lvia = null) => { const a = cur; add({ dur, at: u => { const k = sm(u); return { p: CR([a.p, ...via, to.p], k), l: lvia ? CR([a.l, ...lvia, to.l], k) : L3(a.l, to.l, k) }; } }); };
  const hold = dur => { const a = cur; add({ dur, at: () => a }); };
  const along = (pts, dur, h, lookH, ahead = 8) => { const ls = [0]; for (let i = 1; i < pts.length; i++) ls.push(ls[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const tot = ls[ls.length - 1];
    const at = s => { s = Math.max(0, s); let i = 1; while (i < ls.length - 1 && ls[i] < s) i++; const u = (s - ls[i - 1]) / (ls[i] - ls[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };   // u > 1 prolonga la tangente final
    add({ dur, at: u => { const s = u * tot, a = at(s), b = at(s + ahead); return { p: [a[0], a[1], h], l: [b[0], b[1], lookH] }; } }); };
  const turn = (c, hh, yaw0, yaw1, dur, lookH, d0 = 10, d1 = d0) => { add({ dur, at: u => { const k = sm(u), dy = ((yaw1 - yaw0 + Math.PI) % TAU + TAU) % TAU - Math.PI, y = yaw0 + dy * k, d = lerp(d0, d1, k);
    return { p: [c[0], c[1], hh], l: [c[0] + d * Math.cos(y), c[1] + d * Math.sin(y), lookH] }; } }); };
  const isoFar = { p: [lerp(30, V.iso.p[0], 1.28), lerp(41.35, V.iso.p[1], 1.28), V.iso.p[2] * 1.28], l: V.iso.l };
  // 1 · apertura: vista isométrica general
  cur = isoFar; add({ dur: 1, at: () => isoFar }); fly(V.iso, 8);
  // 2 · desde la avenida hacia el acceso A1
  fly(P([5, 21, 4.6], [17, 34, 1.2]), 10, [[60, -30, 40]]);
  // 3 · ramal A1 → ciclovía, a altura de ciclista
  fly(P([15, 29.6, 1.5], [15, 40, 1.4]), 3.5);
  const w0 = ejeAtS(ejeS(15)), w1 = ejeAtS(ejeS(11.6)), yawW = Math.atan2(w1[1] - w0[1], w1[0] - w0[0]);
  along([[15, 29.6], w0], 6, 1.5, 1.4, 9);
  turn(w0, 1.5, Math.PI / 2, yawW, 3, 1.3);
  // 4 · retorno oeste y su fuente (toma de la parada 3)
  along([w0, w1], 3, 1.5, 1.3, 5);
  fly(P(STOPS[2].cam, STOPS[2].look), 4.5); hold(3);
  // 5 · por el eje m(x) hacia el retorno este
  const e0 = ejeAtS(ejeS(11.2)), a0 = ejeAtS(ejeS(11.2) + 6);
  fly(P([e0[0], e0[1], 1.5], [8, 50.4, 1.3]), 3.5);
  turn(e0, 1.5, Math.atan2(50.4 - e0[1], 8 - e0[0]), Math.atan2(a0[1] - e0[1], a0[0] - e0[0]), 3, 1.3, Math.hypot(8 - e0[0], 50.4 - e0[1]), 10);
  const ride = []; for (let x = 11.2; x <= 45.5; x += .6) ride.push(ejeAtS(ejeS(x))); along(ride, 10, 1.5, 1.3, 7);
  fly(P(STOPS[7].cam, STOPS[7].look), 4.5); hold(3);
  // 6 · plaza del carrusel: toma amplia y detalle
  fly(P(STOPS[6].cam, STOPS[6].look), 7.5, [[44, 19, 6.4], [38, 15.5, 5.4]]); hold(3);
  fly(P([51.94, 15.91, 2.8], [46.5, 11.5, 2.3]), 6, [[42, 18.5, 7.6]]); hold(2.5);
  // 7 · sendero verde x = 22, elevado por encima de las personitas del sendero
  fly(P([22, 28.5, 2.6], [22, 40, 2.3]), 7, [[53.5, 13, 7.2], [40, 29.5, 7.8], [27, 29.5, 7.6]], [[40, 22, 2.3], [28, 34, 2.3]]);
  along([[22, 28.5], [22, 56]], 8.5, 2.6, 2.2, 10);
  // 8 · gran prado y arboleda sur
  fly(P(STOPS[8].cam, STOPS[8].look), 5); hold(3.5);
  fly(P(STOPS[4].cam, STOPS[4].look), 7, [[25, 44, 7.6], [19, 33, 8]]); hold(2.5);
  // 9 · plaza cultural: gazebo completo y entrada por la abertura de 30°
  fly(P(STOPS[10].cam, STOPS[10].look), 7.5, [[17.5, 31, 8], [19.5, 48, 7.9]]); hold(3.5);
  fly(P(STOPS[11].cam, STOPS[11].look), 6.5); hold(3);
  turn([22.5, 79.2], 2.7, Math.PI / 2, -Math.PI / 2, 3.5, 2.6);           // media vuelta para salir mirando al sur
  // 10 · salida por la abertura y transición al acceso A2 / escuela
  fly(P([22.5, 68, 3.3], [22.5, 56, 2.4]), 5, [[22.5, 76, 2.8]]);
  fly(P([30.5, 56, 7.4], [42, 50, 2.2]), 5.5);
  fly(P(STOPS[12].cam, STOPS[12].look), 6.5, [[37, 46, 7.4]]); hold(5);
  // 11 · retirada y vista aérea general final
  fly(V.iso, 12, [[64, 10, 36]]); hold(3);
  const dur = T, N = Math.round(dur * 30), frames = [], marks = segs.map((q, i) => [i, +q.t0.toFixed(1), +q.dur.toFixed(1)]);
  for (let i = 0; i <= N; i++) { const t = i / 30; let s = segs[segs.length - 1]; for (const q of segs) if (t < q.t0 + q.dur) { s = q; break; }
    const o = s.at(Math.min(1, Math.max(0, (t - s.t0) / s.dur))); frames.push({ t, p: o.p, l: o.l }); }
  return { frames, dur, marks };
}
window.EcoRutas = { stops: STOPS, places: PLACES, buildDemo };
})();
