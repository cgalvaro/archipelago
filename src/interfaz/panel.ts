// Ficha de isla, vitrina de trofeos, avisos y marcador.
import { ISLAS, L, TROFEOS } from '../contenido/contenido';
import { E, SITIOS, type Sitio } from '../estado';
import './fotos';
export const $ = (id: string) => document.getElementById(id)!;
const pn = $('panel'), n2 = (n: number) => String(n).padStart(2, '0');
const COPA = '<svg viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="#ffd23f" d="M2 0h5v1h2v3H7v1H6v2h1v1H2V7h1V5H2V4H0V1h2z"/><path fill="#070b2e" d="M1 2h1v1H1zM7 2h1v1H7z"/></svg>';
export function ficha(i: Sitio) {
  const v = E.visitadas.has(i.id), fotos = i.fotos ?? [], n = fotos.length;
  const foto = n ? `<div class="collage" data-n="${n}" role="button" tabindex="0" aria-label="${L('Open the photos')}">${fotos.map(f => `<figure class="instax"><div class="f"><img src="${f[0]}" alt="${L(f[1])}" loading="lazy" style="${f[2] || ''}" onerror="quitarFoto(this)"></div><figcaption>${L(f[1])}</figcaption></figure>`).join('')}</div><small class="pista">${n} ${L(n > 1 ? 'PHOTOS, TAP TO OPEN' : 'PHOTO, TAP TO OPEN')}</small>` : '';
  pn.className = 'abierto'; pn.innerHTML = `<button class="cerrar" aria-label="Close">X</button><div class="fase">${L('ISLAND')} ${n2(i.k + 1)}: ${L(i.fase)}</div><h3>${L(i.nombre)}</h3><p class="sub">${L(i.sub)}</p>${foto}`
    + i.h.map(h => `<div class="hito">${h[2] ? COPA : '<span class="p"></span>'}<div>${L(h[0])}<small>${L(h[1])}${h[3] ? ` <a href="${h[3]}" target="_blank" rel="noopener">${L('OPEN ↗')}</a>` : ''}</small></div></div>`).join('')
    + `<div class="pie-ficha">${v ? `<button class="btn a" id="bHablar">${L('TALK [E]')}</button>` : `<button class="btn a" id="bAtracar">${L('GO TO ISLAND [E]')}</button>`}<small>${v ? L('✓ VISITED') + '. ' + L(i.tr.length ? 'Its trophies are in the trophy case' : 'Visited') : L('Reach the shore and the island counts as visited')}</small></div>`;
  pn.scrollTop = 0; E.panel = { tipo: 'ficha', isla: i };
}
export function vitrina() {
  pn.className = 'abierto records'; pn.innerHTML = `<button class="cerrar" aria-label="Close">X</button><h3>${L('★ TROPHIES ★')}</h3><p class="lema">${L('WHAT I’M PROUD OF')}: ${E.ganados.size} ${L('OF')} ${TROFEOS.length}</p>`
    + TROFEOS.map((t, k) => `<div class="fila ${E.ganados.has(k + 1) ? '' : 'falta'}"><span class="n">${n2(k + 1)}</span><span>${L(t[0])}</span><span class="i">${L(ISLAS.find(i => i.id === t[1])!.n)}</span></div>`).join('');
  E.panel = { tipo: 'vitrina' };
}
export function cerrarPanel() { if (E.panel?.tipo === 'ficha') E.descartada = E.panel.isla!; pn.className = pn.className.replace('abierto', '').trim(); E.panel = null; }
export function esconderFicha() { if (E.panel?.tipo === 'ficha') { pn.className = ''; E.panel = null; } }
export function avisar(t: string) { const a = document.createElement('div'); a.className = 'aviso'; a.textContent = t; $('avisos').appendChild(a); setTimeout(() => a.remove(), 3100); }
export function marcar(salto = true) {
  $('nT').textContent = n2(E.ganados.size) + '/' + n2(TROFEOS.length); $('nI').textContent = n2(E.visitadas.size) + '/' + n2(SITIOS.length);
  if (salto) for (const e of [$('nT'), $('nI')]) { e.classList.remove('sube'); void e.offsetWidth; e.classList.add('sube'); }
}
