// Minimapa, brújula y etiquetas de isla.
import * as THREE from 'three';
import { L, RUTA } from '../contenido/contenido';
import { E, SITIOS, sitioDe, type Sitio } from '../estado';
import { FORMA, MUNDO, campo } from '../mundo/mapa';
import { $ } from './panel';
const mini = $('mini') as HTMLCanvasElement; mini.width = 144; mini.height = Math.round(144 * MUNDO.h / MUNDO.w); const mc = mini.getContext('2d')!, ME = mini.width / MUNDO.w, F = sitioDe('startup');
const base = document.createElement('canvas'); let firma = '';
function fondo() {
  base.width = mini.width; base.height = mini.height; const c = base.getContext('2d')!, d = c.createImageData(base.width, base.height), rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  for (let y = 0; y < base.height; y++) for (let x = 0; x < base.width; x++) { const X = x / ME, Z = y / ME, f = campo(X, Z); let q = f > .12 ? null : f > 0 ? [246, 226, 168] : f > -.5 ? [47, 80, 220] : [18, 34, 143]; if (!q) { const s = SITIOS.reduce((a, b) => Math.hypot((X - a.x) / a.rx, (Z - a.z) / a.rz) < Math.hypot((X - b.x) / b.rx, (Z - b.z) / b.rz) ? a : b); q = rgb(E.visitadas.has(s.id) ? s.a : FORMA[s.id].pal.hierba[1]); if (s === F && !E.visitadas.has(s.id)) q = (x + y) & 1 ? [195, 208, 255] : [127, 147, 230]; } d.data.set([...q, 255], (y * base.width + x) * 4); }
  c.putImageData(d, 0, 0); c.fillStyle = '#dfe7ff'; for (let k = 0; k + 1 < RUTA.length; k++) { const a = sitioDe(RUTA[k]), b = sitioDe(RUTA[k + 1]); for (let t = .2; t < .85; t += .1) c.fillRect(Math.round((a.x + (b.x - a.x) * t) * ME), Math.round((a.z + (b.z - a.z) * t) * ME), 1, 1); }
}
export function pintarMini(vista: { x: number; z: number; w: number; h: number }) {
  const f = [...E.visitadas].join(); if (f !== firma || !base.width) { firma = f; fondo(); } if (!base.dataset.ok) { base.dataset.ok = '1'; fondo(); }
  mc.drawImage(base, 0, 0); mc.strokeStyle = '#ffd23f'; mc.strokeRect(Math.round((vista.x - vista.w / 2) * ME) + .5, Math.round((vista.z - vista.h / 2) * ME) + .5, Math.round(vista.w * ME), Math.round(vista.h * ME));
  mc.fillStyle = Math.floor(E.reloj * 3) & 1 ? '#fff' : '#ffd23f'; mc.fillRect(Math.round(E.barco.x * ME) - 1, Math.round(E.barco.z * ME) - 1, 3, 3);
  $('aguja').style.transform = `rotate(${Math.round((Math.atan2(F.z - E.barco.z, F.x - E.barco.x) + E.giro + Math.PI / 2) / (Math.PI / 8)) * 22.5}deg)`;
}
export function alPulsarMini(fn: (s: Sitio) => void) { mini.addEventListener('click', ev => { const r = mini.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * MUNDO.w, z = (ev.clientY - r.top) / r.height * MUNDO.h; const m = SITIOS.reduce((a, b) => Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b); if (Math.hypot(m.x - x, m.z - z) < 380) fn(m); }); }
const capa = $('etiquetas'), ALTO: Record<string, number> = { estudios: 88, trabajo: 138, babyvc: 128, startup: 132, proyectos: 84, libre: 132 };
const ETQ = SITIOS.map(o => { const e = document.createElement('span'); e.className = 'etq' + (o.futuro ? ' niebla' : ''); capa.appendChild(e); return { e, o, p: new THREE.Vector3(o.x, ALTO[o.id], o.z - 30), r: o.futuro ? 640 : 480 }; });
export const etqHabla = document.createElement('button'); etqHabla.className = 'etq habla'; capa.appendChild(etqHabla);
export function rotular() { for (const q of ETQ) { const t = q.o.tr.length, g = q.o.tr.filter(n => E.ganados.has(n)).length; q.e.innerHTML = (q.o.año ? '<b>' + L(q.o.año) + '</b>' : '') + L(q.o.n) + (t ? '<i>' + '★'.repeat(g) + '☆'.repeat(t - g) + '</i>' : ''); q.e.classList.toggle('hecha', E.visitadas.has(q.o.id)); } }
export function etiquetar(aPantalla: (p: THREE.Vector3) => { x: number; y: number }) {
  const mar = E.fase === 'mar' && !E.charla;
  for (const q of ETQ) { let ve = mar && Math.hypot(q.o.x - E.barco.x, q.o.z - E.barco.z) < q.r; if (ve) { const s = aPantalla(q.p), y = Math.max(76, s.y); ve = s.x > -60 && s.x < innerWidth + 60 && s.y > -90 && s.y < innerHeight; q.e.style.transform = `translate(${Math.round(s.x)}px,${Math.round(y)}px) translate(-50%,-100%)`; q.e.classList.toggle('sel', q.o === E.cerca); } q.e.style.display = ve ? 'block' : 'none'; }
  const ve = mar && !!E.cerca && E.visitadas.has(E.cerca.id) && E.alvaro.isla === E.cerca; etqHabla.style.display = ve ? 'block' : 'none';
  if (ve) { const s = aPantalla(new THREE.Vector3(E.alvaro.x, 30, E.alvaro.z)), t = L(E.movil ? 'TAP TO TALK' : 'TALK [E]'); if (etqHabla.textContent !== t) etqHabla.textContent = t; etqHabla.style.transform = `translate(${Math.round(s.x)}px,${Math.round(s.y)}px) translate(-50%,-100%)`; }
}
