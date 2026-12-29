import { L } from '../contenido/contenido';
import { E, QUIETO } from '../estado';
import { azar } from '../mundo/mapa';
/* ============================== FOTOS: COLLAGE QUE EXPLOTA ==============================
   Al pulsar el collage, sus instantáneas salen volando a pantalla completa, grandes y en color, con un chisporroteo
   de píxeles. Al pulsar otra vez (o Esc) vuelven a su sitio. Técnica FLIP: cada copia se coloca en su sitio final y
   se le aplica la transformación inversa desde donde estaba en el collage; luego se suelta.                      */
const exp=document.getElementById('explota')!;let explotado:any=null;export const hayFoto=()=>!!explotado;
export function quitarFoto(img:any){const col=img.closest('.collage');img.closest('.instax').remove();if(!col)return;
  const n=col.querySelectorAll('.instax').length;col.dataset.n=n;
  if(!n){col.nextElementSibling&&col.nextElementSibling.classList.contains('pista')&&col.nextElementSibling.remove();col.remove()}
  else if(col.nextElementSibling)col.nextElementSibling.textContent=n+' '+L(n>1?'PHOTOS, TAP TO OPEN':'PHOTO, TAP TO OPEN')}
const giro=(el:any)=>{const m=getComputedStyle(el).transform;if(!m||m==='none')return 0;const v=m.match(/-?[\d.e]+/g)!.map(Number);return Math.atan2(v[1],v[0])*180/Math.PI};
export function explotar(col:any){
  if(explotado)return;
  const cartas=[...col.querySelectorAll('.instax')] as any[],n=cartas.length;if(!n)return;
  const vw=innerWidth,vh=innerHeight,m=E.movil?14:44,g=E.movil?16:30,arriba=E.movil?54:64;
  const enFila=vw>vh*.9;                                  // apaisado: en fila; en vertical: en columna
  const alto=(w:number)=>(w-16)*.75+8+42;                         // foto 4:3 + marco + pie
  const ancho=(cols:number)=>{const fil=Math.ceil(n/cols);return Math.min((vw-2*m-(cols-1)*g)/cols,((vh-arriba-m-(fil-1)*g)/fil-50)/.75+16,enFila?560:520)};
  const cols=[enFila?n:1,...(n>3?[2]:[])].reduce((a,b)=>ancho(b)>ancho(a)?b:a),filas=Math.ceil(n/cols);   // con cuatro, dos por dos si así salen más grandes
  let w=ancho(cols);
  w=Math.max(120,Math.floor(w));
  const h=alto(w),giros=[-3,2,-1.5];
  const destinos=cartas.map((c,k)=>({cx:(vw-(cols*w+(cols-1)*g))/2+k%cols*(w+g)+w/2,cy:arriba+((vh-arriba-m)-(filas*h+(filas-1)*g))/2+Math.floor(k/cols)*(h+g)+h/2}));
  exp.innerHTML=`<div class="velo"></div><button class="chip cierra">X ${L('CLOSE')}</button>`;exp.classList.add('on');
  const r0=col.getBoundingClientRect(),ox=r0.left+r0.width/2,oy=r0.top+r0.height/2;
  const copias=cartas.map((c,k)=>{
    const r=c.getBoundingClientRect(),d=destinos[k],cp=c.cloneNode(true);
    cp.style.cssText=`left:${Math.round(d.cx-w/2)}px;top:${Math.round(d.cy-h/2)}px;width:${w}px;transition:none;`
      +`transform:translate(${r.left+r.width/2-d.cx}px,${r.top+r.height/2-d.cy}px) scale(${c.offsetWidth/w}) rotate(${giro(c)}deg)`;
    cp.dataset.giro=giros[k%3];exp.appendChild(cp);return cp});
  const chispas=QUIETO?[]:Array.from({length:22},(_,k)=>{const e:any=document.createElement('i');e.className='chispa';
    e.style.cssText=`left:${ox-3}px;top:${oy-3}px;background:${['#ffd23f','#3df2ff','#ff4fd8','#eef2ff'][k%4]}`;exp.appendChild(e);return e});
  cartas.forEach((c:any)=>c.style.visibility='hidden');
  void exp.offsetWidth;
  requestAnimationFrame(()=>{exp.classList.add('abierta');
    copias.forEach((cp:any,k:number)=>{cp.style.transition=QUIETO?'none':'';cp.style.transitionDelay=QUIETO?'':k*45+'ms';cp.style.transform=`rotate(${cp.dataset.giro}deg)`});
    chispas.forEach((e,k)=>{const a=k/chispas.length*Math.PI*2+azar(k,7),d=90+azar(k,3)*200;
      e.style.transform=`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) rotate(${azar(k,5)*180}deg)`;e.style.opacity=0})});
  setTimeout(()=>chispas.forEach(e=>e.remove()),700);
  explotado={cartas,copias,w,destinos};
}
export function recoger(){
  if(!explotado)return;const {cartas,copias,w,destinos}=explotado;explotado=null;
  exp.classList.remove('abierta');
  copias.forEach((cp:any,k:number)=>{const o=cartas[k],d=destinos[k];cp.style.transitionDelay='';cp.style.transition=QUIETO?'none':'';
    if(o&&o.isConnected){const r=o.getBoundingClientRect();
      cp.style.transform=`translate(${r.left+r.width/2-d.cx}px,${r.top+r.height/2-d.cy}px) scale(${o.offsetWidth/w}) rotate(${giro(o)}deg)`}
    else{cp.style.transform='scale(.4)';cp.style.opacity=0}});      // la ficha cambió mientras tanto: se desvanecen
  setTimeout(()=>{exp.classList.remove('on');exp.innerHTML='';cartas.forEach((c:any)=>c.style.visibility='')},QUIETO?0:430);
}
exp.addEventListener('click',recoger);
(window as any).quitarFoto=quitarFoto;
