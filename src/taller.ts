// Banco de pruebas: enseña una sola isla desde donde se pida en la dirección. Solo para desarrollo.
import * as THREE from 'three';
import { Pixelado } from './motor/pixelado'; import { Cielo } from './motor/cielo'; import { Mar } from './motor/mar'; import { U } from './motor/materiales';
import { ensamblar } from './islas/ensamblar'; import { FORMA, type IslaId } from './mundo/mapa';
const q = new URLSearchParams(location.search), n = (k: string, d: number) => q.has(k) ? +q.get(k)! : d, id = (q.get('isla') ?? 'trabajo') as IslaId;
const S = n('s', 2), W = Math.ceil(innerWidth / S), H = Math.ceil(innerHeight / S), r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.domElement.style.width = W * S + 'px'; r.autoClear = false; r.setClearColor(0, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; document.body.append(r.domElement);
const e = new THREE.Scene(), c = new THREE.PerspectiveCamera(), px = new Pixelado(r), ci = new Cielo(e, 2048), mar = new Mar(ci, true); e.add(mar.malla); px.medir(W, H); mar.medir(W, H);
const mod = await import(`./islas/${id}.ts`), isla = ensamblar(id, mod.construir()); e.add(isla.grupo); const F = FORMA[id];
const vista = n('vista', 330), fov = n('fov', 14), giro = n('giro', 0), caida = n('caida', .8), f = new THREE.Vector3(F.x + n('x', 0), 9 + n('y', 15), F.z + n('z', 0)), d = vista / 2 / Math.tan(fov * Math.PI / 360);
c.fov = fov; c.aspect = W / H; c.near = Math.max(4, d * .25); c.far = d * 3 + 1500; c.position.set(f.x + Math.sin(giro) * Math.cos(caida) * d, f.y + Math.sin(caida) * d, f.z + Math.cos(giro) * Math.cos(caida) * d); c.lookAt(f); c.updateProjectionMatrix(); U.uPx.value = vista / H; U.uBruma.value = n('bruma', 0);
function pinta(t: number, dt: number) { r.info.reset(); U.uT.value = t; ci.poner(n('hora', .4), f, Math.max(vista * 1.1, 200), px.tinte); isla.hecha.animar?.(t, dt, U.uNoche.value); mar.reflejar(r, e, c, [ci.boveda, ...isla.noReflejar]); px.pintar(e, c); }
let t = n('t', 3); pinta(t, 0); document.title = `${id} · ${r.info.render.triangles} tri · ${r.info.render.calls} llamadas`; (window as any).info = r.info.render;
if (!q.has('fijo')) { let a = performance.now(); (function v(b: number) { const dt = Math.min(.05, (b - a) / 1000); a = b; t += dt; pinta(t, dt); requestAnimationFrame(v); })(a); }
