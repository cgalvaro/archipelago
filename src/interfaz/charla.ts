// El paseo con Álvaro: te recibe en el muelle, eliges adónde ir, vais andando y allí te lo cuenta.
// Contra el «pulsar a ciegas»: el primer toque solo termina la frase; el siguiente no cuenta hasta que lleva un momento entera.
import { CHARLA_COMUN, D, GUIA, L, RUTA } from '../contenido/contenido';
import { E, QUIETO, SITIOS, sitioDe, type Andante, type Charla, type Frase, type Punto, type Sitio } from '../estado';
import { campo } from '../mundo/mapa';
import { FIGURAS, PIEL } from '../mundo/figuras';
import { $ } from './panel';

const cEl = $('charla'), cDice = $('cDice'), cOpc = $('cOpc'), ret = ($('retrato') as HTMLCanvasElement).getContext('2d')!, PASEO = 35, VEL = 50;
const RUMBOS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
/** Donde os encontráis: en el camino, entre el muelle y el paseo. */
const cita = (i: Sitio) => Math.min(i.cabeza.z - 8, i.z + 54);
export const esperaEn = (i: Sitio): Punto => ({ x: i.x - 13, z: cita(i) });
const frase = (t: () => string, h?: number | null, fin?: boolean): Frase => ({ t, h, fin });

/** Ruta por el paseo: del muelle sube al paseo, lo recorre y llega. Así nadie atraviesa un edificio. */
function rutaA(e: Andante, b: Punto, i: Sitio) {
  const p = i.z + PASEO, r: Punto[] = []; if (Math.abs(e.z - b.z) > 14 || Math.abs(e.x - b.x) > 60) { const z = Math.min(p, cita(i)); if (Math.abs(e.x - b.x) > 12) { if (Math.abs(e.z - z) > 6) r.push({ x: e.z > z + 12 ? i.x + (e.x - i.x) * .4 : e.x, z }); r.push({ x: b.x, z }); } }
  e.ruta = [...r, b];
}
export function caminar(e: Andante, dt: number) {
  if (!e.ruta.length) { e.anda = 0; return; } const t = e.ruta[0], dx = t.x - e.x, dz = t.z - e.z, d = Math.hypot(dx, dz), resta = e.ruta.reduce((n, q, i) => n + (i ? Math.hypot(q.x - e.ruta[i - 1].x, q.z - e.ruta[i - 1].z) : d), 0), p = Math.max(VEL, resta * 1.15) * dt;   // paseo largo, paso ligero
  if (d <= p) { e.x = t.x; e.z = t.z; e.ruta.shift(); } else { e.x += dx / d * p; e.z += dz / d * p; e.anda += dt; e.mira = Math.atan2(dx, dz); }
}
function despedida(i: Sitio) {
  const queda = SITIOS.filter(o => o !== i && !E.visitadas.has(o.id)); if (!queda.length) return D(CHARLA_COMUN.todo);
  const k = RUTA.indexOf(i.id), sig = k >= 0 && RUTA[k + 1] && !E.visitadas.has(RUTA[k + 1]) ? sitioDe(RUTA[k + 1]) : null, o = sig ?? queda.reduce((a, b) => Math.hypot(a.x - i.x, a.z - i.z) < Math.hypot(b.x - i.x, b.z - i.z) ? a : b);
  const d = RUMBOS[(Math.round(Math.atan2(o.z - i.z, o.x - i.x) / (Math.PI / 4)) + 8) % 8]; return D(sig ? CHARLA_COMUN.sig : CHARLA_COMUN.resto).replace('{x}', L(o.n)).replace('{d}', L(d));
}
export function hablar(i: Sitio | null | undefined) {
  if (!i || !E.visitadas.has(i.id) || E.fase !== 'mar' || E.charla?.isla === i || !E.vivas[i.id]) return;
  const ya = E.oidos.has(i.id); E.oidos.add(i.id); E.destino = null; const { alvaro: a, yo } = E; if (a.isla !== i) { Object.assign(a, esperaEn(i)); a.isla = i; }
  yo.x = i.x; yo.z = i.muelle.z - 26; yo.ruta = [{ x: i.x + 6, z: cita(i) + 1 }]; yo.ve = true; a.ruta = [{ x: i.x - 6, z: cita(i) }];
  E.charla = { isla: i, cola: (ya ? CHARLA_COMUN.otra : GUIA[i.id].hola).map(x => frase(() => D(x))), vistos: E.hablados[i.id] ??= new Set(), sel: 0, foco: null, focoAlLlegar: null, andando: false, luego: [], texto: '', n: 0, pausa: 0, escribiendo: false, listo: 0, menu: false, menuEn: 0, ops: [], ultima: 0 };
  $('cQuien').textContent = D(CHARLA_COMUN.rol); cEl.style.setProperty('--acento', i.a); cEl.classList.add('abierta'); $('juego').classList.add('charla'); decir();
}
function decir() {
  const c = E.charla!, f = c.cola[0]; c.texto = f.t(); c.pausa = 0; c.n = QUIETO ? c.texto.length : 0; c.escribiendo = !QUIETO; c.listo = QUIETO ? E.reloj : 0; c.menu = false; $('cIsla').textContent = L(c.isla.n).toUpperCase();
  const h = f.h != null ? c.isla.h[f.h] : null; $('cPie').innerHTML = h && c.cola.length === 1 ? L(h[1]) + (h[3] ? ` <a href="${h[3]}" target="_blank" rel="noopener">${L('OPEN ↗')}</a>` : '') : ''; cOpc.innerHTML = ''; escribir(0);
}
function opciones() {
  const c = E.charla!, g = GUIA[c.isla.id]; c.menu = true; c.menuEn = E.reloj; c.ops = [...g.temas.map((t, k) => ({ q: D(t.q), visto: c.vistos.has(k), k })), { q: D(CHARLA_COMUN.adios), k: 'adios' as const }]; c.sel = Math.max(0, c.ops.findIndex(o => !o.visto));
  cOpc.classList.toggle('muchas', c.ops.length > 6); cOpc.innerHTML = `<small>${D(c.vistos.size ? CHARLA_COMUN.mas : CHARLA_COMUN.pide)}</small>` + c.ops.map((o, j) => `<button data-j="${j}" class="${o.visto ? 'visto' : ''}"><span>${j + 1}</span>${o.q}${o.visto ? ' ✓' : ''}</button>`).join(''); marcarSel();
}
const marcarSel = () => cOpc.querySelectorAll('button').forEach((b, j) => b.classList.toggle('sel', j === E.charla!.sel));
function irJuntos(c: Charla, a: Punto, b: Punto, dicho: string[], luego: Frase[], foco: number | null) { rutaA(E.alvaro, a, c.isla); rutaA(E.yo, b, c.isla); c.andando = true; c.foco = null; c.focoAlLlegar = foco; c.luego = luego; c.cola = [frase(() => D(dicho))]; decir(); }
export function elegir(j: number) {
  const c = E.charla, o = c?.ops[j]; if (!c || !c.menu || !o) return; const i = c.isla; E.reproducir('elige');
  if (o.k === 'adios') return irJuntos(c, { x: i.x - 6, z: cita(i) }, { x: i.x + 6, z: cita(i) + 1 }, CHARLA_COMUN.vuelta, [frase(() => despedida(i)), frase(() => D(CHARLA_COMUN.chao), null, true)], null);
  const k = o.k, t = GUIA[i.id].temas[k], f = E.vivas[i.id]!.hecha.focos[k], pie = f?.pie ?? [0, PASEO]; c.vistos.add(k); let x = i.x + pie[0], z = i.z + pie[1]; for (let q = 0; q < 40 && campo(x, z) < .1; q++) { x += (i.x - x) * .05; z += (i.z + PASEO - z) * .1; }
  irJuntos(c, { x: x - 7, z }, { x: x + 7, z: z + 2 }, CHARLA_COMUN.camino[(c.vistos.size + k) % CHARLA_COMUN.camino.length], t.r.map(y => frase(() => D(y), t.h)), k);
}
export function escribir(dt: number) {
  const c = E.charla; if (!c) return;
  if (c.escribiendo) { if (c.pausa > 0) c.pausa -= dt; else { const a = Math.floor(c.n); c.n = Math.min(c.texto.length, c.n + dt * 46); const b = Math.floor(c.n); if (b > a && b % 3 === 0) E.reproducir('letra'); if (b > a && b < c.texto.length && c.texto[b] === ' ') { const ch = c.texto[b - 1]; c.pausa = /[.!?…]/.test(ch) ? .32 : /[,:;]/.test(ch) ? .12 : 0; if (c.pausa) c.n = b; } } if (c.n >= c.texto.length) { c.escribiendo = false; c.listo = E.reloj; } }
  if (c.andando && !E.alvaro.ruta.length && !E.yo.ruta.length && !c.escribiendo && E.reloj - c.listo > .3) { c.andando = false; c.foco = c.focoAlLlegar; c.cola = c.luego; return decir(); }
  const s0 = c.texto.slice(0, Math.floor(c.n)); if (cDice.textContent !== s0) cDice.textContent = s0; const f = c.cola[0]; if (!c.escribiendo && !c.andando && c.cola.length === 1 && !f.fin && !c.menu) opciones();
  const s = $('cSigue'), tx = c.escribiendo ? '' : c.andando ? '...' : c.menu ? (E.movil ? '' : L('↑↓ [E]')) : L(E.movil ? (f.fin ? 'TAP TO CLOSE ■' : 'TAP FOR NEXT ▼') : f.fin ? 'CLOSE [E] ■' : 'NEXT [E] ▼'); if (s.textContent !== tx) s.textContent = tx; s.classList.toggle('listo', !c.escribiendo && !c.menu);
}
export function seguirCharla() {
  const c = E.charla; if (!c) return; if (c.escribiendo) { c.n = c.texto.length; c.escribiendo = false; c.listo = E.reloj; return escribir(0); } if (c.andando) return; if (c.menu) { if (E.reloj - c.menuEn > .5) elegir(c.sel); return; }
  if (E.reloj - c.listo < .35) return; if (c.cola[0].fin) return callar(); c.cola.shift(); decir();
}
export function moverSel(d: number) { const c = E.charla!; c.sel = (c.sel + d + c.ops.length) % c.ops.length; marcarSel(); }
export function callar() { if (!E.charla) return; const i = E.charla.isla; E.yo.ve = false; E.yo.ruta = []; rutaA(E.alvaro, esperaEn(i), i); E.charla = null; cEl.classList.remove('abierta'); $('juego').classList.remove('charla'); }
export function traducirCharla() { const c = E.charla; if (!c) return; $('cQuien').textContent = D(CHARLA_COMUN.rol); const n = c.n; decir(); c.n = Math.min(n, c.texto.length); c.escribiendo = c.n < c.texto.length; escribir(0); }
export function pintarRetrato() {
  ret.clearRect(0, 0, 8, 9); const c = E.charla; if (!c) return; const f = FIGURAS.alvaro, habla = c.escribiendo && Math.floor(E.reloj * 10) & 1, ojo = E.reloj % 3.1 < .12;
  for (let r = 0; r < 9; r++) for (let q = 0; q < 8; q++) { let ch = f.px[r][q]; if (ch === '.') continue; if (ch === 'k' && r === 3 && ojo) ch = 's'; if (ch === 'm' && habla) ch = 'k'; ret.fillStyle = f.c[ch] || PIEL[ch]; ret.fillRect(q, r, 1, 1); }
}
cEl.addEventListener('click', ev => { const t = ev.target as HTMLElement; if (t.closest('a')) return; if (t.closest('#cCierra')) return callar(); const b = t.closest<HTMLElement>('#cOpc button'); if (b) return void elegir(+b.dataset.j!); if (!E.charla?.menu) seguirCharla(); });
cOpc.addEventListener('pointermove', ev => { const b = (ev.target as HTMLElement).closest('button'), c = E.charla; if (b && c?.menu && c.sel !== +b.dataset.j!) { c.sel = +b.dataset.j!; marcarSel(); } });
