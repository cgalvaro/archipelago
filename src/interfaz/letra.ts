// De una letra dibujada a los trazos de un boli. Cada letra de la tipografía manuscrita se pinta en grande, se adelgaza hasta
// dejar solo su esqueleto (Zhang-Suen) y se recorre como lo haría una mano: de arriba abajo, sin levantar el boli hasta que toca.
export type Punto2 = [number, number];
/** Trazos de una letra, en unidades de cuadratín: x desde su origen, y hacia abajo desde la línea base. */
export type Glifo = Punto2[][];

const EM = 132, AN = 236, AL = 250, X0 = 52, Y0 = 164;
let ctx: CanvasRenderingContext2D | null = null;
const cache = new Map<string, Glifo>();

function adelgazar(b: Uint8Array) {
  const v = [-AN, -AN + 1, 1, AN + 1, AN, AN - 1, -1, -AN - 1], n = new Uint8Array(8), quita: number[] = [];
  let cambio = true, llenos: number[] = []; for (let i = 0; i < b.length; i++) if (b[i]) llenos.push(i);
  while (cambio) {
    cambio = false;
    for (let paso = 0; paso < 2; paso++) {
      quita.length = 0;
      for (const i of llenos) {
        if (!b[i]) continue; let B = 0, A = 0; for (let k = 0; k < 8; k++) B += n[k] = b[i + v[k]]; if (B < 2 || B > 6) continue; for (let k = 0; k < 8; k++) if (!n[k] && n[(k + 1) & 7]) A++; if (A !== 1) continue;
        if (paso === 0 ? n[0] * n[2] * n[4] || n[2] * n[4] * n[6] : n[0] * n[2] * n[6] || n[0] * n[4] * n[6]) continue; quita.push(i);
      }
      for (const i of quita) b[i] = 0; if (quita.length) cambio = true;
    }
    llenos = llenos.filter(i => b[i]);
  }
  return llenos;
}
/** Suaviza la escalera de píxeles y reparte los puntos a la misma distancia. */
function alisar(p: Punto2[], cerrado: boolean): Punto2[] {
  for (let r = 0; r < 7; r++) p = p.map((q, i) => { if (!cerrado && (i === 0 || i === p.length - 1)) return q; const a = p[(i - 1 + p.length) % p.length], c = p[(i + 1) % p.length]; return [(a[0] + 2 * q[0] + c[0]) / 4, (a[1] + 2 * q[1] + c[1]) / 4]; });
  const s: Punto2[] = [p[0]]; let resta = 3.4; for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const c = p[i]; let d = Math.hypot(c[0] - a[0], c[1] - a[1]); while (d >= resta) { a = [a[0] + (c[0] - a[0]) * resta / d, a[1] + (c[1] - a[1]) * resta / d]; s.push(a); d -= resta; resta = 3.4; } resta -= d; }
  const u = p[p.length - 1], z = s[s.length - 1]; if (Math.hypot(u[0] - z[0], u[1] - z[1]) > .8) s.push(u); return s;
}
export function glifo(ch: string, fuente: string): Glifo {
  const k = fuente + ch, ya = cache.get(k); if (ya) return ya;
  if (!ctx) { const c = document.createElement('canvas'); c.width = AN; c.height = AL; ctx = c.getContext('2d', { willReadFrequently: true })!; }
  ctx.clearRect(0, 0, AN, AL); ctx.font = `${EM}px ${fuente}`; ctx.fillStyle = '#000'; ctx.fillText(ch, X0, Y0);
  const d = ctx.getImageData(0, 0, AN, AL).data, b = new Uint8Array(AN * AL); let area = 0;
  for (let y = 1; y < AL - 1; y++) for (let x = 1; x < AN - 1; x++) if (d[(y * AN + x) * 4 + 3] > 120) { b[y * AN + x] = 1; area++; }
  const px = adelgazar(b), v8 = [-AN, 1, AN, -1, -AN + 1, AN + 1, AN - 1, -AN - 1], grueso = px.length ? Math.min(14, area / px.length) : 0;
  const X = (i: number) => i % AN, Y = (i: number) => Math.floor(i / AN), vec = (i: number) => v8.map(q => i + q).filter(q => b[q]);
  // piezas sueltas: el cuerpo de la letra primero; puntos y tildes, al final
  const pieza = new Map<number, number>(), piezas: number[][] = []; for (const i of px) { if (pieza.has(i)) continue; const l = [i]; pieza.set(i, piezas.length); for (let j = 0; j < l.length; j++) for (const q of vec(l[j])) if (!pieza.has(q)) { pieza.set(q, piezas.length); l.push(q); } piezas.push(l); }
  piezas.sort((a, c) => (c.length > 26 ? 1 : 0) - (a.length > 26 ? 1 : 0) || Math.min(...a.map(X)) - Math.min(...c.map(X)));
  const hecho = new Uint8Array(AN * AL), salida: Glifo = [];
  for (const l of piezas) {
    if (l.length < 7 || (l.length < 30 && 'ij.:;!?¡¿…'.includes(ch))) { const x = l.reduce((s, i) => s + X(i), 0) / l.length, y = l.reduce((s, i) => s + Y(i), 0) / l.length; salida.push([[x - 2.4, y - 1.6], [x + 2.4, y + .4], [x - .6, y + 2.2]]); continue; }
    for (let vuelta = 0; vuelta < 14; vuelta++) {
      const quedan = l.filter(i => !hecho[i]); if (!quedan.length) break;
      const libres = (i: number) => vec(i).filter(q => !hecho[q]), puntas = quedan.filter(i => libres(i).length <= 1), de = puntas.length ? puntas : quedan;
      const ini = de.reduce((m, i) => Y(i) + X(i) * .55 < Y(m) + X(m) * .55 ? i : m, de[0]); const tr = [ini]; hecho[ini] = 1; let i = ini;
      for (;;) {
        const op = libres(i); if (!op.length) break; const a = tr[Math.max(0, tr.length - 8)], ax = X(i) - X(a), ay = Y(i) - Y(a), m = Math.hypot(ax, ay);
        let mejor = op[0], nota = -9; for (const q of op) { const dx = X(q) - X(i), dy = Y(q) - Y(i), w = m ? (dx * ax + dy * ay) / Math.hypot(dx, dy) / m : -dx * .7 + dy * .3, e = w + (dx && dy ? 0 : .22); if (e > nota) { nota = e; mejor = q; } }
        // al pasar por un cruce se consumen los píxeles de la escalera, para no volver por ellos
        for (const q of op) if (q !== mejor && v8.slice(0, 4).some(s => q + s === mejor) && libres(q).length <= 1) hecho[q] = 1;
        hecho[mejor] = 1; tr.push(mejor); i = mejor;
      }
      const pega = (q: number) => { const iq = tr.indexOf(q); let r = -1, dm = 9; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const o = q + y * AN + x, w = Math.hypot(x, y); if (!w || w >= dm || !b[o] || !hecho[o]) continue; const io = tr.indexOf(o); if (io < 0 || Math.abs(io - iq) > 5) { dm = w; r = o; } } return r; };
      const largo = tr.length; if (largo < 7 && vuelta) continue; const A = pega(tr[0]), Z = pega(tr[largo - 1]), p: Punto2[] = tr.map(q => [X(q), Y(q)]);
      const cierra = largo > 24 && Math.hypot(p[0][0] - p[largo - 1][0], p[0][1] - p[largo - 1][1]) < 4;
      if (!cierra) { if (A >= 0 && vuelta) p.unshift([X(A), Y(A)]); if (Z >= 0) p.push([X(Z), Y(Z)]); }
      let s = alisar(p, false); if (cierra) s = [...s, s[0], s[1] ?? s[0]];
      // el esqueleto se come las puntas: se devuelven
      const alarga = (q: Punto2, r: Punto2): Punto2 => { const x = q[0] - r[0], y = q[1] - r[1], m = Math.hypot(x, y) || 1; return [q[0] + x / m * grueso * .4, q[1] + y / m * grueso * .4]; };
      if (!cierra && s.length > 3) { if (A < 0 || !vuelta) s.unshift(alarga(s[0], s[2])); if (Z < 0) s.push(alarga(s[s.length - 1], s[s.length - 3])); }
      salida.push(s);
    }
  }
  const g = salida.map(t => t.map(([x, y]) => [(x - X0) / EM, (y - Y0) / EM] as Punto2)); cache.set(k, g); return g;
}
