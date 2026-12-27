// Arranque y bucle: junta el mundo, la cámara, el barco y la interfaz.
import './estilos/pagina.css';
import * as THREE from 'three';
import { fijarIdioma, idioma, L, TROFEOS } from './contenido/contenido';
import { htmlBitacora } from './contenido/bitacora';
import { E, QUIETO, SITIOS, guardar, sitioDe, type Punto, type Sitio } from './estado';
import { Pixelado } from './motor/pixelado'; import { Cielo } from './motor/cielo'; import { Mar } from './motor/mar'; import { U } from './motor/materiales';
import { FORMA, MUNDO, SUELO, altura, campoBarco } from './mundo/mapa';
import { hacerBarco, mover, posar } from './mundo/barco'; import { Vida } from './mundo/vida'; import { Persona } from './mundo/gente';
import { ensamblar } from './islas/ensamblar'; import { CONSTRUIR } from './islas/indice';
import { $, avisar, cerrarPanel, esconderFicha, ficha, marcar, vitrina } from './interfaz/panel';
import { explotar, hayFoto, recoger } from './interfaz/fotos';
import { callar, caminar, elegir, escribir, esperaEn, hablar, moverSel, pintarRetrato, seguirCharla, traducirCharla } from './interfaz/charla';
import { alPulsarMini, etiquetar, etqHabla, pintarMini, rotular } from './interfaz/mini';
import { alternarSonido, musica } from './interfaz/sonido';

const juego = $('juego'), cv = $('gl') as HTMLCanvasElement, movil0 = Math.min(innerWidth, innerHeight) <= 760 || matchMedia('(pointer:coarse)').matches, sobra = movil0 ? .35 : 1;
let r: THREE.WebGLRenderer;
try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch (e) { document.body.style.overflow = 'auto'; $('bitacora').innerHTML = htmlBitacora(); $('bitacora').classList.add('abierta'); throw e; }   // sin WebGL queda la bitácora
r.autoClear = false; r.setClearColor(0, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.shadowMap.type = THREE.PCFShadowMap;
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), px = new Pixelado(r), cielo = new Cielo(escena, movil0 ? 1024 : 2048), mar = new Mar(cielo, !movil0), barco = hacerBarco(), vida = new Vida(sobra);
escena.add(mar.malla, barco.grupo, vida.grupo);
const pAlvaro = new Persona('alvaro'), pYo = new Persona('visitante'), pBordo = new Persona('visitante'), vecinos = SITIOS.map(s => { const p = new Persona(s.id); return { p, s, x: 0, z: 0, x0: 0, t: Math.random() * 5, d: 0 }; });
pBordo.malla.position.set(0, 5, -4.4); barco.grupo.add(pBordo.malla); escena.add(pAlvaro.malla, pYo.malla, ...vecinos.map(v => v.p.malla)); vecinos.forEach(v => v.p.malla.visible = false);

/* ---------- las islas se levantan de una en una, sin parar la página ---------- */
const cola = [...SITIOS]; const total = cola.length;
function levantar() {
  const s = cola.shift(); if (!s) { $('carga').classList.add('lista'); return; }
  try { const v = ensamblar(s.id, CONSTRUIR[s.id](), sobra); E.vivas[s.id] = v; escena.add(v.grupo); vida.poblar(s); const n = vecinos[s.k]; n.x = n.x0 = s.x + 33; n.z = Math.min(s.z + 58, s.cabeza.z - 5); n.p.malla.visible = true; } catch (e) { console.error('La isla', s.id, 'no se ha podido levantar', e); }
  ($('carga').firstElementChild as HTMLElement).style.width = (total - cola.length) / total * 100 + '%'; setTimeout(levantar, 16);
}
setTimeout(levantar, 30);

/* ---------- cámara ---------- */
interface Plano { x: number; y: number; z: number; vista: number; fov: number; giro: number; caida: number; dx: number; dy: number }
const plano: Plano = { x: 0, y: 0, z: 0, vista: 1, fov: 1, giro: 0, caida: 0, dx: 0, dy: 0 }; let tBaja = 0, saltar = true, lenta = 0;
const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, suave = (t: number) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function planoInicio(): Plano { const t = E.reloj, b = E.barco; return { x: b.x, y: E.movil ? 30 : 24, z: b.z, vista: E.movil ? 210 : 128, fov: 46, giro: -Math.PI / 2 + .1 + (QUIETO ? 0 : Math.sin(t * .11) * .05), caida: .115 + (QUIETO ? 0 : Math.sin(t * .17) * .008), dx: E.movil ? 0 : -.17, dy: E.movil ? -.2 : -.21 }; }
function planoMar(): Plano {
  const b = E.barco, la = QUIETO ? 0 : .5; let x = b.x + lim(b.vx * la, -60, 60), z = b.z + lim(b.vz * la, -44, 44); if (E.cerca) { x += (E.cerca.x - x) * .38; z += (E.cerca.z - z) * .66; }
  const vista = (E.movil ? E.cerca ? 580 : 460 : E.cerca ? 400 : 350) * E.zoom, ab = !!E.panel; return { x, y: E.cerca ? 26 : 10, z, vista, fov: 13, giro: E.giro, caida: .74, dx: ab && !E.movil ? 180 / E.S / E.W : 0, dy: ab && E.movil ? .2 : 0 };
}
function planoCharla(): Plano {
  const c = E.charla!, a = E.alvaro, y = E.yo, mx = (a.x + y.x) / 2, mz = (a.z + y.z) / 2, f = c.foco != null ? E.vivas[c.isla.id]!.hecha.focos[c.foco] : null, m = lim(1.32 / (E.W / E.H), 1, 1.55); const dy = E.movil ? .15 : .12;
  if (!f) return { x: mx, y: altura(mx, mz) + 8, z: mz, vista: (c.andando ? 118 : 88) * m, fov: 24, giro: c.andando ? .12 : .22, caida: .44, dx: 0, dy };
  const ox = c.isla.x + f.o[0], oz = c.isla.z + f.o[2], oy = SUELO + f.o[1]; return { x: ox * .62 + mx * .38, y: oy * .5 + 8, z: oz * .4 + mz * .6, vista: f.vista * m * 1.12, fov: 24, giro: f.giro ?? .2, caida: f.caida ?? .42, dx: 0, dy: dy + (f.sube ?? 0) };
}
const claves = ['x', 'y', 'z', 'vista', 'fov', 'giro', 'caida', 'dx', 'dy'] as const, der = new THREE.Vector3(), arr = new THREE.Vector3(), atr = new THREE.Vector3(), foco = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let resto = { x: 0, y: 0 };
function enfocar(dt: number) {
  let p: Plano;
  if (E.fase === 'inicio') p = planoInicio(); else if (E.fase === 'bajando') { tBaja += dt / (QUIETO ? .01 : 3.6); const e = suave(Math.min(1, tBaja)), a = planoInicio(), b = planoMar(); p = a; for (const k of claves) p[k] = k === 'fov' || k === 'vista' ? Math.exp(mix(Math.log(a[k]), Math.log(b[k]), e)) : mix(a[k], b[k], e); if (tBaja >= 1) { E.fase = 'mar'; } } else p = E.charla ? planoCharla() : planoMar();
  const kk = E.fase !== 'mar' || saltar ? 1 : 1 - Math.exp(-dt * (E.charla ? 2.3 : lenta > 0 ? 2.2 : 3.4)); lenta = Math.max(0, lenta - dt); saltar = false; for (const k of claves) plano[k] += (p[k] - plano[k]) * kk;
  const W = E.W, H = E.H, d = plano.vista / 2 / Math.tan(plano.fov * Math.PI / 360), cc = Math.cos(plano.caida); atr.set(Math.sin(plano.giro) * cc, Math.sin(plano.caida), Math.cos(plano.giro) * cc); der.crossVectors(Y, atr).normalize(); arr.crossVectors(atr, der);
  // la cámara se mueve de píxel en píxel y el lienzo se corre lo que falta: el mundo navega suave y sin centelleo
  foco.set(plano.x, plano.y, plano.z); const u = plano.vista / H, a = foco.dot(der) / u, b = foco.dot(arr) / u, ia = Math.round(a), ib = Math.round(b), fijo = E.fase === 'mar'; if (fijo) { foco.addScaledVector(der, (ia - a) * u).addScaledVector(arr, (ib - b) * u); resto = { x: ia - a, y: b - ib }; U.uDesp.value.set(((ia % 64) + 64) % 64, ((ib % 64) + 64) % 64); } else resto = { x: 0, y: 0 };
  cam.position.copy(foco).addScaledVector(atr, d); if (cam.position.y < 12) cam.position.y = 12; cam.fov = plano.fov; cam.aspect = W / H; cam.near = Math.max(6, d * .22); cam.far = d * 2.2 + (plano.caida < .6 ? 7000 : 2200); cam.up.set(0, 1, 0); cam.lookAt(foco); cam.setViewOffset(W, H, Math.round(plano.dx * W), Math.round(plano.dy * H), W, H); cam.updateMatrixWorld(true);
  cv.style.transform = `translate(${(resto.x * E.S).toFixed(2)}px,${(resto.y * E.S).toFixed(2)}px)`; U.uPx.value = u; U.uBruma.value = lim((.62 - plano.caida) / .42, 0, 1);
}
const _p = new THREE.Vector3(), aPantalla = (p: THREE.Vector3) => { _p.copy(p).project(cam); return { x: ((_p.x * .5 + .5) * E.W - 1 + resto.x) * E.S, y: ((-_p.y * .5 + .5) * E.H - 1 + resto.y) * E.S }; };
const rayo = new THREE.Raycaster(), plMar = new THREE.Plane(Y, 0), aMundo = (ev: PointerEvent): Punto => { const o = new THREE.Vector3(); rayo.setFromCamera(new THREE.Vector2(((ev.clientX / E.S + 1 - resto.x) / E.W) * 2 - 1, -((ev.clientY / E.S + 1 - resto.y) / E.H) * 2 + 1), cam); rayo.ray.intersectPlane(plMar, o); return { x: lim(o.x, 22, MUNDO.w - 22), z: lim(o.z, 22, MUNDO.h - 22) }; };
let bajar = 0;
function medir() {
  const vw = innerWidth, vh = innerHeight; E.movil = vw <= 760; E.S = Math.max(2, Math.round(Math.min(vw / 620, vh / 350))) + bajar; E.W = Math.ceil(vw / E.S) + 2; E.H = Math.ceil(vh / E.S) + 2;
  r.setPixelRatio(1); r.setSize(E.W, E.H, false); cv.style.width = E.W * E.S + 'px'; cv.style.height = E.H * E.S + 'px'; cv.style.left = cv.style.top = -E.S + 'px'; px.medir(E.W, E.H); mar.medir(E.W, E.H);
}
addEventListener('resize', medir);

/* ---------- islas: llegar, visitar, hablar ---------- */
function atracar(s: Sitio) {
  if (E.visitadas.has(s.id)) return; E.visitadas.add(s.id); let k = 0; for (const n of s.tr) if (!E.ganados.has(n)) { E.ganados.add(n); setTimeout(() => { avisar(L('★ TROPHY ') + String(n).padStart(2, '0') + ': ' + L(TROFEOS[n - 1][0])); E.reproducir('trofeo'); }, k++ * 700); }
  if (!k) { avisar(L('ISLAND VISITED: ') + L(s.nombre)); E.reproducir('isla'); } guardar(); marcar(); rotular(); ficha(s);
  setTimeout(() => { if (E.cerca === s && !E.charla && Math.hypot(E.barco.x - s.muelle.x, E.barco.z - s.muelle.z) < 130) hablar(s); }, QUIETO ? 0 : 900);
}
function proximidad() {
  const b = E.barco; let m: Sitio | null = null, md = 1; for (const s of SITIOS) { const d = Math.hypot((b.x - s.x) / (s.rx + 90), (b.z - s.z) / (s.rz + (s.id === 'proyectos' ? 120 : 90))); if (d < md) { md = d; m = s; } }
  if (m !== E.cerca) { E.cerca = m; callar(); if (m) { Object.assign(E.alvaro, esperaEn(m)); E.alvaro.ruta = []; E.alvaro.isla = m; } else E.alvaro.isla = null; if (m && m !== E.descartada) { if (!E.panel || E.panel.tipo === 'ficha') ficha(m); } else if (!m) { E.descartada = null; esconderFicha(); } }
  if (m && !E.visitadas.has(m.id) && (campoBarco(b.x, b.z) > -.72 || Math.hypot(b.x - m.muelle.x, b.z - m.muelle.z) < 45)) atracar(m);
}
function fundir(fn: () => void) { const f = $('fundido'); f.classList.add('on'); setTimeout(() => { fn(); saltar = true; setTimeout(() => f.classList.remove('on'), 60); }, QUIETO ? 0 : 260); }
function ponerEn(s: Sitio) { const b = E.barco; b.x = s.muelle.x; b.z = s.muelle.z; b.vx = b.vz = b.escora = 0; b.a = -Math.PI / 2; E.destino = null; }
function viajar(s: Sitio) { if (E.fase !== 'mar') return; callar(); E.descartada = null; fundir(() => ponerEn(s)); }
/** Si el barco está al otro lado de la isla, primero lo lleva al muelle. */
function charlar(s: Sitio | null | undefined) { if (!s || !E.visitadas.has(s.id)) return; if (Math.hypot(E.barco.x - s.muelle.x, E.barco.z - s.muelle.z) < 110) hablar(s); else fundir(() => { ponerEn(s); proximidad(); hablar(s); }); }
const irAIsla = () => { if (E.cerca) E.destino = { ...E.cerca.muelle }; };
function zarpar() { if (E.fase !== 'inicio') return; E.fase = 'bajando'; tBaja = 0; $('inicio').classList.add('fuera'); juego.classList.add('en-mar'); E.barco.vx = 40; }

/* ---------- gente ---------- */
function ponerPersonas(dt: number) {
  const { alvaro: a, yo: y, charla: c, reloj: t } = E; caminar(a, dt); caminar(y, dt); const haciaCam = plano.giro;
  if (c && !a.ruta.length && !y.ruta.length) { a.mira = Math.atan2(y.x - a.x, y.z - a.z) * .55 + haciaCam * .45; y.mira = Math.atan2(a.x - y.x, a.z - y.z) * .6 + (c.foco != null ? Math.PI : haciaCam) * (c.foco != null ? -.25 : .4); } else if (!c && a.isla && !a.ruta.length) a.mira = Math.atan2(E.barco.x - a.x, E.barco.z - a.z);
  const suelo = (x: number, z: number, s: Sitio) => Math.abs(x - s.x) < 7.5 && z > s.cabeza.z - 5 ? Math.max(6, altura(x, z)) : Math.abs(x - s.x) > 7.5 && s.id === 'proyectos' && z > s.z + 47 ? Math.max(SUELO + .6, altura(x, z)) : altura(x, z);
  const paso = (e: { ruta: Punto[]; anda: number }, f: number) => e.ruta.length && Math.floor(e.anda * f) & 1;
  pAlvaro.malla.visible = !!a.isla && E.fase === 'mar'; if (a.isla) { pAlvaro.malla.position.set(a.x, suelo(a.x, a.z, a.isla) + (paso(a, 9) ? .8 : 0), a.z); pAlvaro.malla.rotation.y = a.mira; pAlvaro.poner(a.ruta.length ? (paso(a, 9) ? 'paso' : 'quieto') : c?.escribiendo && Math.floor(t * 10) & 1 ? 'habla' : !c && Math.floor(t * 3) & 1 ? 'saluda' : t % 3.4 < .12 ? 'parpadea' : 'quieto'); }
  pYo.malla.visible = y.ve; pBordo.malla.visible = !y.ve; if (y.ve && c) { pYo.malla.position.set(y.x, suelo(y.x, y.z, c.isla) + (paso(y, 9) ? .8 : 0), y.z); pYo.malla.rotation.y = y.mira; pYo.poner(paso(y, 9) ? 'paso' : (t + 1.3) % 3.4 < .12 ? 'parpadea' : 'quieto'); }
  for (const v of vecinos) { if (!v.p.malla.visible || !E.vivas[v.s.id]?.grupo.visible) continue; v.t -= dt; if (v.t < 0) { v.d = v.d ? 0 : Math.random() < .5 ? -1 : 1; v.t = v.d ? 1 + Math.random() * 1.5 : 2 + Math.random() * 4; } const x = lim(v.x + v.d * 9 * dt, v.x0 - 12, v.x0 + 12), anda = v.d && x !== v.x; v.x = x; v.p.malla.position.set(x, altura(x, v.z), v.z); v.p.malla.rotation.y = anda ? v.d * 1.3 : haciaCam; v.p.poner(anda && Math.floor(t * 8) & 1 ? 'paso' : (t + v.s.k) % 3.7 < .12 ? 'parpadea' : 'quieto'); }
  const f = c?.foco != null ? E.vivas[c.isla.id]?.hecha.focos[c.foco] : null; vida.flecha.visible = !!f; if (f && c) { vida.flecha.position.set(c.isla.x + f.o[0], SUELO + f.o[1] + 7 + (QUIETO ? 0 : Math.abs(Math.sin(t * 3.4)) * 5), c.isla.z + f.o[2]); vida.flecha.rotation.y = t * 1.4; vida.flecha.scale.setScalar(f.vista / 170); }
}

/* ---------- interfaz ---------- */
// la bitácora es un cuaderno en 3D que se carga al pedirlo; si no puede, o si se prefiere, está el texto plano
let libro: typeof import('./interfaz/libro') | null = null; const textoPlano = (v: boolean) => { $('bitacora').classList.toggle('abierta', v); if (v) { $('bitacora').scrollTop = 0; $('bVolver').focus({ preventScroll: true }); } };
const traerLibro = () => import('./interfaz/libro');
async function abrirBitacora(v: boolean) {
  if (!v) { textoPlano(false); $('libro').classList.remove('abierto'); libro?.cerrarLibro(); return; } if (bitAbierta()) return; $('libro').classList.add('abierto');
  try { libro ??= await traerLibro(); if (!$('libro').classList.contains('abierto')) return; await libro.abrirLibro($('libro'), () => void abrirBitacora(false), () => textoPlano(true)); } catch (e) { console.error('El cuaderno no se ha podido abrir', e); $('libro').classList.remove('abierto'); libro?.cerrarLibro(); textoPlano(true); }
}
const bitAbierta = () => $('bitacora').classList.contains('abierta') || $('libro').classList.contains('abierto');
function ponerIdioma(c: string) { fijarIdioma(c); document.documentElement.lang = c; $('bIdioma').innerHTML = c === 'es' ? 'EN / <b>ES</b>' : '<b>EN</b> / ES'; document.querySelectorAll<HTMLElement>('.l').forEach(e => { e.dataset.en ??= e.innerHTML; e.innerHTML = L(e.dataset.en); }); rotular(); $('bitacora').innerHTML = htmlBitacora(); libro?.rehacer(); traducirCharla(); if (E.panel) E.panel.tipo === 'vitrina' ? vitrina() : ficha(E.panel.isla!); }
let horaDestino: number | null = null; const HORAS: [number, string][] = [[.04, '◒'], [.25, '☀'], [.45, '◓'], [.75, '☾']];
function cambiarHora() { const h = horaDestino ?? E.hora, s = HORAS.find(x => x[0] > h % 1 + .02) ?? HORAS[0]; horaDestino = s[0] <= h % 1 ? s[0] + 1 : s[0]; }
$('panel').addEventListener('click', ev => { const t = ev.target as HTMLElement; if (t.closest('.cerrar')) cerrarPanel(); if (t.closest('#bAtracar')) irAIsla(); if (t.closest('#bHablar')) charlar(E.panel?.isla); const c = t.closest('.collage'); if (c) explotar(c); });
$('bitacora').addEventListener('click', ev => { if ((ev.target as HTMLElement).closest('#bVolver')) abrirBitacora(false); });
etqHabla.addEventListener('click', () => charlar(E.cerca)); alPulsarMini(viajar);
$('bZarpar').onclick = zarpar; $('bLeer').onclick = $('bBit').onclick = () => void abrirBitacora(true); $('bLeer').onpointerenter = $('bLeer').onfocus = () => void traerLibro(); $('bTrofeos').onclick = () => { if (E.fase === 'inicio') return abrirBitacora(true); E.panel?.tipo === 'vitrina' ? cerrarPanel() : vitrina(); };
$('bPc').onclick = () => { document.fullscreenElement ? void document.exitFullscreen() : void document.documentElement.requestFullscreen?.(); }; $('bIdioma').onclick = () => ponerIdioma(idioma === 'es' ? 'en' : 'es'); $('bSon').onclick = () => { $('bSon').textContent = alternarSonido() ? '♪ ON' : '♪ OFF'; }; $('bHora').onclick = cambiarHora;
const MAPA: Record<string, string> = { ArrowLeft: 'i', a: 'i', ArrowRight: 'd', d: 'd', ArrowUp: 'a', w: 'a', ArrowDown: 'b', s: 'b' }, tec = (k: string) => k.length === 1 ? k.toLowerCase() : k;
addEventListener('keydown', ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return; const k = tec(ev.key), si = k === 'Enter' || k === ' ', act = document.activeElement as HTMLElement | null;
  if (hayFoto()) { if (k === 'Escape' || si) { ev.preventDefault(); recoger(); } return; } if (si && act?.classList.contains('collage')) { ev.preventDefault(); return explotar(act); }
  if (k === 'Escape') return void ($('bitacora').classList.contains('abierta') && $('libro').classList.contains('abierto') ? textoPlano(false) : bitAbierta() ? abrirBitacora(false) : E.charla ? callar() : E.panel && cerrarPanel()); if (k === 'b') return void abrirBitacora(!bitAbierta()); if (bitAbierta()) { if (!$('bitacora').classList.contains('abierta') && !(si && act && /^(A|BUTTON)$/.test(act.tagName)) && libro?.teclaLibro(ev.key.toLowerCase())) ev.preventDefault(); return; } if (si && act && /^(A|BUTTON)$/.test(act.tagName) && !E.charla) return;
  if (E.fase === 'inicio') { if (si) { ev.preventDefault(); zarpar(); } return; } if (k === 'n') return cambiarHora(); if (E.charla && (k === 'e' || si)) { ev.preventDefault(); if (!ev.repeat) seguirCharla(); return; }
  if (E.charla?.menu) { const d = MAPA[k] === 'a' ? -1 : MAPA[k] === 'b' ? 1 : 0; if (d) { ev.preventDefault(); return moverSel(d); } if (/^[1-9]$/.test(k) && E.reloj - E.charla.menuEn > .5) return elegir(+k - 1); }
  if (MAPA[k]) { if (E.charla) callar(); E.tecla[MAPA[k]] = 1; ev.preventDefault(); } if (k === 'e') E.cerca && E.visitadas.has(E.cerca.id) ? charlar(E.cerca) : irAIsla(); if (k === 't') E.panel?.tipo === 'vitrina' ? cerrarPanel() : vitrina(); if (k === 'q') E.tecla.q = 1; if (k === 'r') E.tecla.r = 1;
});
addEventListener('keyup', ev => { const k = tec(ev.key); if (MAPA[k]) E.tecla[MAPA[k]] = 0; if (k === 'q' || k === 'r') E.tecla[k] = 0; }); addEventListener('blur', () => { for (const k in E.tecla) E.tecla[k] = 0; });
// ratón: izquierdo navega, derecho gira la cámara, rueda acerca. Táctil: un dedo navega, dos giran y acercan
const dedos = new Map<number, PointerEvent>(); let pellizco: { d: number; x: number; z: number; g: number } | null = null, girando = false; const zoomar = (z: number) => { E.zoom = lim(z, .45, 1.7); };
cv.addEventListener('contextmenu', ev => ev.preventDefault()); cv.addEventListener('wheel', ev => { ev.preventDefault(); if (E.fase === 'mar' && !E.charla) zoomar(E.zoom * Math.exp(ev.deltaY * .0011)); }, { passive: false });
cv.addEventListener('pointerdown', ev => { if (E.fase !== 'mar') return; cv.setPointerCapture(ev.pointerId); if (E.charla) return callar(); dedos.set(ev.pointerId, ev); if (ev.button === 2 || ev.shiftKey) { girando = true; cv.classList.add('gira'); return; }
  if (dedos.size === 2) { const [a, b] = [...dedos.values()]; E.destino = null; pellizco = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, z: E.zoom, g: E.giro }; return; }
  if (E.cerca && E.visitadas.has(E.cerca.id)) { const s = aPantalla(new THREE.Vector3(E.alvaro.x, 16, E.alvaro.z)); if (Math.hypot(s.x - ev.clientX, s.y - ev.clientY) < 26) return charlar(E.cerca); } E.destino = aMundo(ev); });
cv.addEventListener('pointermove', ev => { const a = dedos.get(ev.pointerId); if (!a || E.fase !== 'mar') return; dedos.set(ev.pointerId, ev); if (girando) { E.giro -= (ev.clientX - a.clientX) * .006; return; } if (pellizco && dedos.size === 2) { const [p, q] = [...dedos.values()]; zoomar(pellizco.z * pellizco.d / Math.max(20, Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY))); E.giro = pellizco.g - ((p.clientX + q.clientX) / 2 - pellizco.x) * .008; return; } if (!E.charla && dedos.size === 1) E.destino = aMundo(ev); });
const suelta = (ev: PointerEvent) => { dedos.delete(ev.pointerId); if (dedos.size < 2) pellizco = null; girando = false; cv.classList.remove('gira'); }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

/* ---------- bucle ---------- */
const fr = new THREE.Frustum(), mPV = new THREE.Matrix4(), bola = new THREE.Sphere(), ocultos = [cielo.boveda, ...vida.noReflejar]; let nCuadro = 0, antes = performance.now(), lentos = 0, cuadros = 0, suma = 0, prueba = 0, mediaAntes = 0;
function cuadro(ahora: number) {
  requestAnimationFrame(cuadro); if (bitAbierta()) { antes = ahora; return; } const bruto = (ahora - antes) / 1000, dt = Math.min(.05, bruto); antes = ahora; E.reloj += dt; U.uT.value = E.reloj;
  if (E.fase === 'mar' && !cola.length && !document.hidden && bruto < .2 && prueba < 3) {
    cuadros++; suma += bruto; if (bruto > .026) lentos++;
    if (cuadros >= 150) {   // si el equipo va justo, menos píxeles; si aun así no acelera, el tope es de la pantalla (30 Hz, ahorro de batería) y se deshace
      const media = suma / cuadros;
      if (prueba === 0 && lentos > 100) { prueba = 1; mediaAntes = media; bajar = 1; medir(); }
      else if (prueba === 1) { if (media > mediaAntes * .93) { prueba = 3; bajar = 0; medir(); } else if (lentos > 100) { prueba = 3; mar.apagarReflejo(); } else prueba = 2; }
      cuadros = lentos = suma = 0;
    } }
  if (E.fase === 'mar') { if (E.tecla.q) E.giro += dt * 1.4; if (E.tecla.r) E.giro -= dt * 1.4; mover(dt, () => $('ayuda').classList.add('visto')); proximidad(); } else if (E.fase === 'bajando') { E.barco.x += 26 * dt; E.barco.vx = 40; }
  if (horaDestino != null) { E.hora += dt * .11; if (E.hora >= horaDestino) { E.hora = horaDestino % 1; horaDestino = null; } } else if (E.fase === 'mar' && !QUIETO && !E.charla) E.hora = (E.hora + dt / 420) % 1;
  const ic = HORAS.reduce((a, b) => Math.abs(a[0] - E.hora % 1) < Math.abs(b[0] - E.hora % 1) ? a : b)[1]; if ($('bHora').textContent !== ic) $('bHora').textContent = ic;
  ponerPersonas(dt); posar(barco); vida.animar(E.reloj, dt); enfocar(dt); if (E.charla) escribir(dt); pintarRetrato(); musica();
  cielo.poner(E.hora, E.fase === 'inicio' ? new THREE.Vector3(380, 0, 560) : foco, E.fase === 'mar' ? Math.max(170, plano.vista * Math.max(.75, E.W / E.H * .72)) : 420, px.tinte);
  mPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(mPV);
  for (const k in E.vivas) { const v = E.vivas[k as keyof typeof E.vivas]!; bola.set(v.centro, v.radio); v.grupo.visible = fr.intersectsSphere(bola); if (v.grupo.visible && E.fase !== 'inicio') v.hecha.animar?.(E.reloj, dt, U.uNoche.value); }
  // sombras y reflejo se turnan: cada uno guarda su matriz, así que ir un fotograma por detrás no se nota
  const turno = nCuadro++ % 2 === 0; r.shadowMap.needsUpdate = turno || E.fase !== 'mar'; if (!turno || E.fase !== 'mar') mar.reflejar(r, escena, cam, [...ocultos, ...Object.values(E.vivas).flatMap(v => v!.noReflejar)]); px.pintar(escena, cam); etiquetar(aPantalla);
  if (E.fase === 'mar') pintarMini({ x: plano.x, z: plano.z, w: plano.vista * E.W / E.H, h: plano.vista / Math.sin(plano.caida) });
}
medir(); ponerIdioma(idioma); marcar(false);
const at = new URLSearchParams(location.hash.slice(1)); if (at.has('mar')) { E.fase = 'mar'; $('inicio').classList.add('fuera'); juego.classList.add('en-mar'); const s = at.get('isla'); if (s && s in FORMA) ponerEn(sitioDe(s as Sitio['id'])); } if (at.has('hora')) E.hora = +at.get('hora')!; if (at.has('bitacora')) abrirBitacora(true);
if (import.meta.env.DEV) Object.assign(window, { E, r, plano, viajar: (id: string) => viajar(sitioDe(id as Sitio['id'])), charlar: (id: string) => charlar(sitioDe(id as Sitio['id'])), elegir, seguirCharla, libro: () => libro?.estadoLibro(), pasoLibro: (t: string) => libro?.teclaLibro(t) });
requestAnimationFrame(cuadro);
