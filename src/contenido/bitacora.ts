// La bitácora: todo en una página de HTML. La pinta el navegador y también la compilación, para que funcione sin JavaScript.
import { ISLAS, L, TROFEOS } from './contenido';
const HAGO: [string, string][]=[['Finishing the MSc in Industrial Engineering and a BBA at ICAI.','2025 — 2027'],['Founder’s Associate at Laborai, a startup that simplifies paperwork with AI. I’m helping with Laia, an agentic system that gives savings recommendations and useful advice based on tax data.','Since Sep 2026'],['Community Lead at baby vc in Madrid.','Since Aug 2026'],['Building my own things: Finales ICAI, Black Swan, Nomad, Open Chess and this archipelago.','Always']];
const REDES: [string, string][]=[['X @alvarocasadog','https://x.com/alvarocasadog'],['GitHub cgalvaro','https://github.com/cgalvaro'],['LinkedIn','https://www.linkedin.com/in/alvaro-casado-guzman/']];
const GUSTOS=['MARATHON','GYM','READING','HOUSE MUSIC','TV SERIES','BBQ PIZZA'];
export function htmlBitacora() {
  const li=h=>`<li class="${h[2]?'oro':''}">${L(h[0])} <small>${L(h[1])}${h[3]?` <a href="${h[3]}" target="_blank" rel="noopener">${h[3].replace('https://','')}</a>`:''}</small></li>`;
  const fila=(t,k)=>`<div class="fila"><span class="n">${String(k+1).padStart(2,'0')}</span><span>${L(t[0])}</span><span class="i">${L(ISLAS.find(i=>i.id===t[1])!.n)}</span></div>`;
  const hago=HAGO;
  return `<div class="hoja">
  <header><div><span class="pendiente no-imp">${L('LOGBOOK: EVERYTHING ON ONE PAGE')}</span>
    <h1>Álvaro Casado</h1>
    <p class="entrada">${L('An industrial engineer who ended up between consulting, startups and vibe coding. <strong>I want to build a startup in San Francisco</strong>; everything on this page is the preparation.')}</p></div>
    <div class="contacto">${REDES.map(r=>`<a class="chip" href="${r[1]}" target="_blank" rel="noopener">${r[0]}</a>`).join('')}<button class="chip no-imp" id="bVolver">${L('▶ BACK TO SEA')}</button></div></header>
  <h2><span>01</span>${L('What I do')}</h2>
  <ul class="lista">${hago.map(h=>`<li>${L(h[0])} <small>${L(h[1])}</small></li>`).join('')}</ul>
  <h2><span>02</span>${L('What I’m proud of')}</h2>
  <div class="records grande">${TROFEOS.map(fila).join('')}</div>
  <h2><span>03</span>${L('What I’m like')}</h2>
  <div class="dos"><div class="caja"><b style="font:700 10px var(--pixel);color:var(--cian)">${L('I READ A LOT')}</b><p>${L('Mostly historical fiction: Santiago Posteguillo’s Rome, Arturo Pérez-Reverte, Paloma Sánchez-Garnica, Marcos Chicot.')}</p><p>${L('Reading now, on technology and business: <em>Nexus</em> (Yuval Noah Harari) and <em>No One Works Here</em> (Paul Cheek).')}</p></div>
  <div class="caja"><div class="gustos">${GUSTOS.map(g=>`<span>${L(g)}</span>`).join('')}</div></div></div>
  <h2><span>04</span>${L('The archipelago, island by island')}</h2>
  <div class="rejilla">`+ISLAS.map(i=>`<article class="caja"><h3><u style="background:${i.a}"></u>${L(i.nombre)}</h3><ul class="lista">${i.h.map(li).join('')}</ul></article>`).join('')+`</div></div>`;
}

/** El mismo contenido, en bloques, para el cuaderno que se escribe a boli (`src/interfaz/libro.ts`). Cada lista empieza página. */
export type Bloque =
  | { t: 'titulo' | 'parrafo' | 'rotulo'; x: string; dibujo?: string }
  | { t: 'punto'; x: string; nota?: string; href?: string; n?: number }
  | { t: 'enlaces'; l: [string, string][] } | { t: 'rodeados'; l: string[] } | { t: 'fotos'; l: string[][] };
const DIBUJO: Record<string, string> = { estudios: 'birrete', trabajo: 'edificio', babyvc: 'cohete', startup: 'bandera', proyectos: 'barco', libre: 'faro' };
export function cuaderno(): Bloque[][] {
  return [
    [{ t: 'titulo', x: 'Álvaro Casado', dibujo: 'timon' }, { t: 'parrafo', x: L('An industrial engineer who ended up between consulting, startups and vibe coding. <strong>I want to build a startup in San Francisco</strong>; everything on this page is the preparation.') }, { t: 'enlaces', l: REDES }],
    [{ t: 'titulo', x: L('What I do'), dibujo: 'boli' }, ...HAGO.map(h => ({ t: 'punto' as const, x: L(h[0]), nota: L(h[1]) }))],
    [{ t: 'titulo', x: L('What I’m proud of'), dibujo: 'copa' }, ...TROFEOS.map((t, k) => ({ t: 'punto' as const, n: k + 1, x: L(t[0]), nota: L(ISLAS.find(i => i.id === t[1])!.n) }))],
    [{ t: 'titulo', x: L('What I’m like'), dibujo: 'libro' }, { t: 'parrafo', x: L('Mostly historical fiction: Santiago Posteguillo’s Rome, Arturo Pérez-Reverte, Paloma Sánchez-Garnica, Marcos Chicot.') }, { t: 'parrafo', x: L('Reading now, on technology and business: <em>Nexus</em> (Yuval Noah Harari) and <em>No One Works Here</em> (Paul Cheek).') }, { t: 'rodeados', l: GUSTOS.map(L) }],
    ...ISLAS.map(i => [{ t: 'titulo', x: L(i.id === 'startup' ? i.n : i.nombre), dibujo: DIBUJO[i.id] }, ...i.h.map(h => ({ t: 'punto', x: L(h[0]), nota: L(h[1]), href: h[3] })), ...(i.fotos ? [{ t: 'fotos', l: i.fotos }] : [])] as Bloque[]),
  ];
}
