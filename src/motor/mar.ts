// El mar: el mismo tramado de seis azules de siempre, ahora con espuma alrededor de cada isla y de cada casco, sombras
// de nube, destellos del sol y el reflejo de verdad de lo que hay encima.
import * as THREE from 'three';
import { GLSL_COMUN, U } from './materiales';
import { campoCascos, campoVisto, MUNDO } from '../mundo/mapa';
import type { Cielo } from './cielo';

const PASO = 4, MARGEN = 160;
function mapaOrilla() {                                            // rojo: cercanía a la orilla · verde: cercanía a un casco
  const w = Math.ceil((MUNDO.w + 2 * MARGEN) / PASO), h = Math.ceil((MUNDO.h + 2 * MARGEN) / PASO), d = new Uint8Array(w * h * 4), q = (f: number) => Math.max(0, Math.min(255, Math.round((f + 1.5) / 1.8 * 255)));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i * PASO - MARGEN, z = j * PASO - MARGEN, k = (j * w + i) * 4; d[k] = q(campoVisto(x, z)); d[k + 1] = q(campoCascos(x, z)); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, w: w * PASO, h: h * PASO };
}

export class Mar {
  malla: THREE.Mesh; reflejo: THREE.WebGLRenderTarget | null = null; private cam = new THREE.PerspectiveCamera(); private mat = new THREE.Matrix4(); u: Record<string, THREE.IUniform>;
  constructor(cielo: Cielo, conReflejo: boolean) {
    const o = mapaOrilla(); if (conReflejo) this.reflejo = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.u = { ...U, rampa: { value: cielo.mar }, orilla: { value: o.t }, oTam: { value: new THREE.Vector2(o.w, o.h) }, ref: { value: this.reflejo?.texture ?? null }, uRef: { value: conReflejo ? 1 : 0 }, mRef: { value: this.mat }, solDir: { value: cielo.dir }, rayas: { value: 0 }, colSol: { value: cielo.sol.color } };
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.u,
      vertexShader: `varying vec3 vP;varying vec4 vR;uniform mat4 mRef;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vR=mRef*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 vP;varying vec4 vR;uniform vec3 rampa[6];uniform sampler2D orilla,ref;uniform vec2 oTam,uDesp;uniform float uT,uRef,uPx,uNoche,uBruma,rayas;uniform vec3 uBrumaCol,solDir,colSol,uBarco;
${GLSL_COMUN}
vec3 tono(float i){return i<.5?rampa[0]:i<1.5?rampa[1]:i<2.5?rampa[2]:i<3.5?rampa[3]:i<4.5?rampa[4]:rampa[5];}
vec3 tramar(float v,float b){float f=clamp(v,0.,1.)*5.;float i=floor(f);return tono(i+step(b,f-i));}
void main(){
 vec2 p=floor(vP.xz);float t8=floor(uT*8.)/8.;float by=bayer(floor(gl_FragCoord.xy)+uDesp);
 vec2 uv=(vP.xz+${MARGEN}.)/oTam;vec2 o=vec2(-1.5);if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))o=texture2D(orilla,uv).rg*1.8-1.5;
 float dist=distance(vP.xz,cameraPosition.xz);float lejos=uBruma*smoothstep(260.,2600.,dist);
 float n1=ruido(p/150.+vec2(t8*.06,t8*.025)),n2=ruido(p/26.+vec2(-t8*.36,t8*.17)),n3=ruido(vec2(p.x/17.,p.y/7.)+vec2(t8*.3,-t8*.2));
 float f=max(o.r,o.g>.02?-1.5:o.g-.02);
 float v=.1+.34*n1+.12*n2+smoothstep(-1.05,0.,o.r)*.42;
 v+=smoothstep(.74,.82,n3)*.15*(1.-lejos);                                                // crestas
 v-=.13*nubes(vP.xz,uT)*(1.-uNoche*.7);
 float esp=f+.05*sin(t8*2.2+n2*11.);float blanco=0.;
 if(esp>-.085)blanco=1.;                                                                   // rompiente
 else if(esp>-.27&&esp<-.225&&ruido(p/5.+t8*.7)>.45)blanco=.75;
 else if(esp>-.46&&esp<-.43&&ruido(p/6.-t8*.5)>.6)blanco=.4;
 v+=blanco*.7;
 vec3 vista=normalize(cameraPosition-vP);vec3 c=tramar(v,by);float br=0.;
 // camino de luz del sol o de la luna
 vec3 nn=normalize(vec3((n2-.5)*.5,1.,(n3-.5)*.5));float es=pow(max(0.,dot(reflect(-normalize(vec3(solDir.x,solDir.y*.9,solDir.z*.2)),nn),vista)),40.);
 float chi=step(.9,azar(floor(p/2.)+floor(uT*5.)))*step(.55,n2+n1*.25);c+=colSol*chi*(.14+es)*(1.-lejos)*.8;br+=chi*.18*uNoche;
 if(uBruma>.02){float s=1.-smoothstep(.0,.09+.05*n3,abs(normalize(vP.xz-cameraPosition.xz).y-.16));float g=step(.42,ruido(vec2(vP.x/7.,vP.z/60.)+vec2(uT*.7,0.))-(1.-s)*.55+by*.12)*uBruma*s;c=mix(c,colSol*1.25,g*.7);br+=g*.35;}
 if(uRef>.5){vec2 r=vR.xy/vR.w;r.x+=(floor((n3-.5)*7.)*.0016+sin(vP.z*.55+t8*3.)*.0012)*1.;r.y+=(n2-.5)*.006;
  vec4 s=texture2D(ref,r);float m=step(.001,dot(s.rgb,vec3(1.)))*step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.)*(1.-blanco*.8);c=mix(c,s.rgb*vec3(.72,.84,1.12)+rampa[1]*.22,m*(.5+.18*uNoche));br+=m*s.a*.55;}
 c=mix(c,uBrumaCol,lejos*.92);
 gl_FragColor=vec4(c,br);}` }));
    this.malla.frustumCulled = false;
  }
  medir(W: number, H: number) { this.reflejo?.setSize(Math.ceil(W / 1.5), Math.ceil(H / 1.5)); }
  apagarReflejo() { this.reflejo?.dispose(); this.reflejo = null; this.u.uRef.value = 0; this.u.ref.value = null; }
  /** Pinta el mundo visto desde debajo del agua, para usarlo como reflejo. */
  reflejar(r: THREE.WebGLRenderer, e: THREE.Scene, c: THREE.PerspectiveCamera, ocultar: THREE.Object3D[]) {
    if (!this.reflejo) return; const k = this.cam, p = c.position, d = new THREE.Vector3(); c.getWorldDirection(d);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion); k.position.set(p.x, -p.y, p.z); k.up.set(up.x, -up.y, up.z); k.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); k.near = c.near; k.far = c.far; k.projectionMatrix.copy(c.projectionMatrix); k.projectionMatrix.elements[8] *= -1; k.projectionMatrixInverse.copy(k.projectionMatrix).invert(); k.updateMatrixWorld(true);   // en el espejo, izquierda y derecha se cambian
    this.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    const v = ocultar.map(x => x.visible); ocultar.forEach(x => x.visible = false); this.malla.visible = false; U.uRecorte.value = 1; const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.reflejo); r.clear(); r.render(e, k);
    r.shadowMap.autoUpdate = au; U.uRecorte.value = 0; this.malla.visible = true; ocultar.forEach((x, i) => x.visible = v[i]);
  }
}
