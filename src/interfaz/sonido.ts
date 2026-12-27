// Sonido hecho en el momento, sin ficheros: olas y un vals lento de piano con sordina, escrito nota a nota. Apagado de serie.
import { E } from '../estado';

// ───────── la pieza: sol mayor, 3/4. Un compás por entrada: [bajo, acorde] y melodía [nota, tiempos] ─────────
type Compas = [number, number[]];
const G: Compas = [43, [59, 62, 67]], DF: Compas = [42, [57, 62, 66]], Em: Compas = [40, [59, 62, 67]], C: Compas = [36, [59, 64, 67]], GB: Compas = [47, [62, 67, 71]], Am: Compas = [45, [60, 64, 67]], Ds: Compas = [38, [57, 62, 67]], D: Compas = [38, [57, 62, 66]], D7: Compas = [38, [60, 62, 66]], GD: Compas = [38, [59, 62, 67]], Bm: Compas = [47, [62, 66, 69]], EG: Compas = [43, [59, 64, 67]];
const ARMONIA = { a: [G, DF, Em, C, GB, Am, Ds, D, G, DF, Em, C, GD, D7, G, G], b: [Em, Bm, C, GB, Am, EG, C, D, Em, Bm, C, GB, Am, D7, G, G] };
const MELODIA: Record<'a' | 'b', [number, number][][]> = {
  a: [[[71, 2], [74, 1]], [[69, 3]], [[67, 2], [71, 1]], [[67, 1], [64, 2]], [[74, 2], [71, 1]], [[72, 1], [71, 1], [69, 1]], [[67, 3]], [[66, 3]], [[71, 2], [74, 1]], [[69, 2], [74, 1]], [[76, 2], [74, 1]], [[71, 1], [72, 1], [76, 1]], [[74, 2], [71, 1]], [[69, 2], [66, 1]], [[67, 3]], []],
  b: [[[79, 2], [78, 1]], [[74, 3]], [[76, 2], [74, 1]], [[71, 3]], [[72, 2], [76, 1]], [[74, 1], [71, 1], [67, 1]], [[69, 2], [67, 1]], [[69, 3]], [[79, 2], [78, 1]], [[74, 2], [78, 1]], [[76, 2], [79, 1]], [[74, 3]], [[72, 1], [71, 1], [69, 1]], [[72, 1], [69, 1], [66, 1]], [[67, 3]], []],
};
/** Dos melodías con descansos en los que solo quedan los acordes. Unos tres minutos por vuelta. */
const ORDEN: ['a' | 'b', boolean][] = [['a', true], ['b', true], ['a', false], ['a', true], ['b', false]], TIEMPO = 60 / 78;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12), pulso = (a: number) => (Math.random() - .5) * 2 * a;

// ───────── los instrumentos ─────────
export interface Mesa { ac: BaseAudioContext; seco: GainNode; sala: GainNode; roce: AudioBuffer }
/** La mesa de mezclas: filtro cálido, sala con eco natural y freno para que nada sature. */
export function montarMesa(ac: BaseAudioContext, salida: AudioNode): Mesa {
  const calido = ac.createBiquadFilter(), freno = ac.createDynamicsCompressor(), seco = ac.createGain(), sala = ac.createGain(), eco = ac.createConvolver(), n = Math.ceil(ac.sampleRate * 2.6), im = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = im.getChannelData(c); let q = 0; for (let i = 0; i < n; i++) { const u = i / n; q += ((Math.random() * 2 - 1) - q) * (.5 - .42 * u); d[i] = q * (1 - u) ** 3.2 * Math.min(1, i / 400); } }
  eco.buffer = im; calido.type = 'lowpass'; calido.frequency.value = 3200; calido.Q.value = .4; freno.threshold.value = -16; freno.ratio.value = 3; freno.attack.value = .01; freno.release.value = .3; sala.gain.value = .5; seco.connect(calido); seco.connect(sala); sala.connect(eco); eco.connect(calido); calido.connect(freno); freno.connect(salida);
  const roce = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = roce.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return { ac, seco, sala, roce };
}
/** Una tecla de piano con sordina: armónicos que se apagan antes cuanto más agudos. */
export function tecla(m: Mesa, nota: number, t: number, v: number, dura = 3) {
  const { ac } = m, f = hz(nota), g = ac.createGain(), larga = dura * (1.25 - (nota - 40) / 90); g.connect(m.seco);
  for (const [k, a, d] of [[1, 1, 1], [2, .26, .55], [3, .09, .32], [4, .035, .2]]) { const o = ac.createOscillator(), e = ac.createGain(), fin = t + larga * d; o.frequency.value = f * k * (1 + k * k * .00012); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * a, t + .012); e.gain.exponentialRampToValueAtTime(v * a * .32, t + .012 + larga * d * .22); e.gain.exponentialRampToValueAtTime(.00008, fin); o.connect(e).connect(g); o.start(t); o.stop(fin + .02); }
}
/** Colchón de cuerdas muy al fondo, para que los acordes respiren. */
function cuerdas(m: Mesa, notas: number[], t: number, dura: number, v: number) {
  const { ac } = m, l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.frequency.value = 620; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dura * .45); g.gain.linearRampToValueAtTime(0, t + dura * 1.35); l.connect(g); g.connect(m.seco);
  for (const n of notas) for (const c of [-5, 5]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(n); o.detune.value = c; o.connect(l); o.start(t); o.stop(t + dura * 1.4); }
}
/** Toca el compás n de la pieza en el instante t; devuelve cuánto dura. */
export function compas(m: Mesa, n: number, t: number) {
  const [parte, canta] = ORDEN[Math.floor(n / 16) % ORDEN.length], i = n % 16, [bajo, ac] = ARMONIA[parte][i], hum = () => Math.max(0, pulso(.011)), fin = i === 15;
  tecla(m, bajo, t + hum(), .15, 3.4); tecla(m, ac[0], t + TIEMPO + hum(), .06 + pulso(.01), 2.4); if (!fin) { tecla(m, ac[1], t + TIEMPO * 1.5 + hum(), .045 + pulso(.008), 2.2); tecla(m, ac[2], t + TIEMPO * 2 + hum(), .055 + pulso(.01), 2.2); }
  cuerdas(m, [ac[0], ac[1]], t, TIEMPO * 3, .016); if (canta) { let b = 0; for (const [nota, d] of MELODIA[parte][i]) { tecla(m, nota, t + b * TIEMPO + hum(), (b ? .115 : .135) + pulso(.012), 1.6 + d * .8); b += d; } }
  return TIEMPO * 3;
}
/** Olas que van y vienen: ruido suave con dos vaivenes lentos que no coinciden. */
export function olas(ac: BaseAudioContext, salida: AudioNode) {
  const L = ac.sampleRate * 7, b = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let q = 0; for (let i = 0; i < L; i++) { q = q * .985 + (Math.random() * 2 - 1) * .06; d[i] = q; } for (let i = 0; i < 6000; i++) d[i] = d[i] * (i / 6000) + d[L - 6000 + i] * (1 - i / 6000); }
  for (const [f, v, w] of [[520, .075, .083], [1500, .03, .131]]) { const s = ac.createBufferSource(), p = ac.createBiquadFilter(), h = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (L - 6000) / ac.sampleRate; p.type = 'lowpass'; p.frequency.value = f; h.type = 'highpass'; h.frequency.value = 90; g.gain.value = v; o.frequency.value = w; og.gain.value = v * .75; o.connect(og).connect(g.gain); s.connect(h).connect(p).connect(g).connect(salida); s.start(); o.start(); }
}

// ───────── encendido y ritmo ─────────
let ac: AudioContext | null = null, gen: GainNode, mesa: Mesa, on = false, sig = 0, n = 0;
function arrancar() { ac = new AudioContext(); gen = ac.createGain(); gen.gain.value = 0; gen.connect(ac.destination); mesa = montarMesa(ac, gen); olas(ac, gen); setInterval(seguir, 250); document.addEventListener('visibilitychange', () => { if (on) void (document.hidden ? ac!.suspend() : ac!.resume()); }); }
/** Va por su cuenta, sin depender del dibujo, y si se retrasa sigue desde ahora: nunca suelta de golpe lo atrasado. */
function seguir() { if (!on || !ac || ac.state !== 'running') return; if (sig < ac.currentTime) sig = ac.currentTime + .15; while (sig < ac.currentTime + 1.2) sig += compas(mesa, n++, sig); }
export function alternarSonido() {
  if (!ac) arrancar(); on = !on; const g = gen.gain, t = ac!.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? .9 : 0, t + (on ? 1.5 : .5)); void ac!.resume(); if (on) { n -= n % 16; sig = Math.max(sig, t + .4); } return on;
}
function roce(t: number, d: number, f: number, v: number) { const s = ac!.createBufferSource(), l = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = mesa.roce; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d); s.connect(l).connect(g).connect(gen); s.start(t, Math.random() * .4, d + .02); }
E.reproducir = q => {
  if (!on || !ac) return; const t = ac.currentTime, toca = (l: number[], p: number, v: number, d: number) => l.forEach((m, i) => tecla(mesa, m, t + i * p, v, d));
  if (q === 'trazo') roce(t, .05 + Math.random() * .05, 3200 + Math.random() * 1800, .03); else if (q === 'hoja') roce(t, .5, 1500, .13); else if (q === 'letra') roce(t, .022, 2400, .03);
  else if (q === 'elige') toca([74, 79], .07, .07, .8); else if (q === 'trofeo') toca([67, 71, 74, 79, 83], .1, .1, 2); else if (q === 'isla') toca([67, 74], .14, .08, 1.8);
};
