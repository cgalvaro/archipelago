// Cielo, sol, luna y hora del día. La hora va de 0 a 1: 0 amanecer · .25 mediodía · .5 atardecer · .75 noche.
import * as THREE from 'three';
import { GLSL_COMUN, U, matBruma } from './materiales';

interface Hora { t: number; sol: string; fs: number; cielo: string; suelo: string; fc: number; alto: string; medio: string; bajo: string; noche: number; mar: string[]; som: [number, number, number]; luz: [number, number, number] }
// mar: seis azules, del fondo a la espuma. Los de la noche son los de la versión anterior de la página.
const HORAS: Hora[] = [
  { t: 0, sol: '#ffb08a', fs: 2.7, cielo: '#a9b4ff', suelo: '#7a5a8a', fc: 1.7, alto: '#3d4fc0', medio: '#e58fb8', bajo: '#ffd9a0', noche: .3, mar: ['#1c2a8c', '#2a45b4', '#4a6cd6', '#7d92ea', '#e3a7c8', '#ffe9dc'], som: [.02, -.02, .1], luz: [1.05, .99, .97] },
  { t: .25, sol: '#fff1d2', fs: 3.3, cielo: '#cfe0ff', suelo: '#7d86b8', fc: 1.75, alto: '#2447cf', medio: '#5a8cf5', bajo: '#cfe6ff', noche: 0, mar: ['#1632a6', '#1d49c9', '#2a6be4', '#3f92f2', '#6cc6f7', '#eefaff'], som: [-.02, 0, .08], luz: [1.03, 1.01, .97] },
  { t: .5, sol: '#ff9350', fs: 3.2, cielo: '#9f9cf5', suelo: '#7b4f8c', fc: 1.55, alto: '#1d1f7a', medio: '#c0508f', bajo: '#ffb052', noche: .5, mar: ['#141c78', '#23309c', '#3f48bd', '#7a5fc9', '#ea86a4', '#ffe0b8'], som: [.05, -.04, .12], luz: [1.08, .98, .9] },
  { t: .75, sol: '#8fa4ff', fs: 1.25, cielo: '#5a6be0', suelo: '#231f5a', fc: 1.2, alto: '#050830', medio: '#0d1660', bajo: '#2a3bb0', noche: 1, mar: ['#070d47', '#0c1764', '#12228f', '#1d38b8', '#3d5ce0', '#a6bcff'], som: [-.06, -.02, .16], luz: [.98, 1, 1.06] },
];

export class Cielo {
  hora = .47; sol = new THREE.DirectionalLight('#fff', 3); amb = new THREE.HemisphereLight('#fff', '#446', 1); boveda: THREE.Mesh;
  mar = Array.from({ length: 6 }, () => new THREE.Vector3()); dir = new THREE.Vector3(); luz = new THREE.Vector3(1, 1, 1); som = new THREE.Vector3();
  private u = { alto: { value: new THREE.Color() }, medio: { value: new THREE.Color() }, bajo: { value: new THREE.Color() }, sol: { value: new THREE.Vector3() }, colSol: { value: new THREE.Color() }, uT: U.uT, uNoche: U.uNoche };

  constructor(escena: THREE.Scene, sombra: number) {
    this.sol.castShadow = sombra > 0; const s = this.sol.shadow; s.mapSize.set(sombra || 1, sombra || 1); s.bias = -.0006; s.normalBias = 1.1; s.camera.near = 100; s.camera.far = 1900; s.radius = 1;
    escena.add(this.sol, this.sol.target, this.amb);
    this.boveda = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 vD;uniform vec3 alto,medio,bajo,sol,colSol;uniform float uT,uNoche;${GLSL_COMUN}
void main(){vec3 d=normalize(vD);float h=max(0.,d.y);float by=bayer(gl_FragCoord.xy)-.5;
 float e=pow(h,.55)*9.+by*.95;e=floor(e)/9.;                                              // bandas tramadas
 vec3 c=e<.42?mix(bajo,medio,e/.42):mix(medio,alto,min(1.,(e-.42)/.4));
 float a=atan(d.z,d.x);float br=0.;
 vec2 q=vec2(a*70.,h*90.);float es=azar(floor(q*2.2));if(es>.992&&h>.08){float p=step(.3,fract(es*91.+uT*.35))*uNoche*smoothstep(.08,.3,h);c+=p*vec3(.75,.82,1.);br=p*.4;}
 float n=ruido(vec2(a*9.+uT*.006,h*34.))*.6+ruido(vec2(a*24.+uT*.01,h*70.))*.4;              // nubes tumbadas
 float nb=smoothstep(.55,.6,n+by*.05)*smoothstep(.015,.06,h)*smoothstep(.5,.2,h);c=mix(c,mix(bajo,medio,.25)*1.12,nb*.62);
 float g=dot(d,sol);float r=.055;float disco=step(cos(r),g);
 float y=(d.y-sol.y)/r;float cortes=y<.15?step(.32,fract(y*4.6)):1.;                         // el sol, a franjas de recreativa
 c+=colSol*pow(max(0.,g),26.)*.4;br+=pow(max(0.,g),90.)*.5;
 if(disco*cortes*(1.-nb*.6)>.5){c=mix(colSol*1.5,vec3(1.,.9,.6)*1.2,smoothstep(-1.,1.,y));br=1.;}
 gl_FragColor=vec4(c,br);}` }));
    this.boveda.frustumCulled = false; this.boveda.renderOrder = -10; escena.add(this.boveda);
  }
  /** Pone la hora y coloca las sombras alrededor de lo que se mira. */
  poner(h: number, foco: THREE.Vector3, radio: number, tinte: { sombras: THREE.Color; luces: THREE.Color }) {
    this.hora = h = ((h % 1) + 1) % 1; const k = Math.floor(h * 4), a = HORAS[k], b = HORAS[(k + 1) % 4]; let t = h * 4 - k; t = t * t * (3 - 2 * t);
    const c1 = new THREE.Color(), c2 = new THREE.Color(), M = (x: string, y: string) => c1.set(x).lerp(c2.set(y), t), N = (x: number, y: number) => x + (y - x) * t;
    this.sol.color.copy(M(a.sol, b.sol)); this.sol.intensity = N(a.fs, b.fs); this.amb.color.copy(M(a.cielo, b.cielo)); this.amb.groundColor.copy(M(a.suelo, b.suelo)); this.amb.intensity = N(a.fc, b.fc);
    this.u.alto.value.copy(M(a.alto, b.alto)); this.u.medio.value.copy(M(a.medio, b.medio)); this.u.bajo.value.copy(M(a.bajo, b.bajo)); this.u.colSol.value.copy(this.sol.color);
    a.mar.forEach((m, i) => { M(m, b.mar[i]); this.mar[i].set(c1.r, c1.g, c1.b); });
    U.uNoche.value = N(a.noche, b.noche); matBruma.uniforms.uLuz.value.copy(this.sol.color).lerp(c2.set('#ffffff'), .45).multiplyScalar(1 - U.uNoche.value * .45); U.uBrumaCol.value.copy(this.u.bajo.value).lerp(this.u.medio.value, .4);
    tinte.sombras.setRGB(N(a.som[0], b.som[0]), N(a.som[1], b.som[1]), N(a.som[2], b.som[2])); tinte.luces.setRGB(N(a.luz[0], b.luz[0]), N(a.luz[1], b.luz[1]), N(a.luz[2], b.luz[2]));
    // el sol sale por el este y se pone por el oeste, siempre algo hacia el sur para que las fachadas tengan luz
    const ang = h < .5 ? h * 2 * Math.PI : (h - .5) * 2 * Math.PI, el = .5 + .5 * Math.sin(ang);
    this.dir.set(Math.cos(ang) * .8, el * 1.0, .62).normalize(); this.u.sol.value.set(.985, h > .3 && h < .62 ? Math.max(.03, .11 - (h - .44) * .8) : -.6, .16).normalize();
    // las sombras se mueven a saltos de un téxel: así no tiemblan al navegar
    const s = this.sol.shadow.camera; if (Math.abs(s.right - radio) > 6) { s.left = s.bottom = -radio; s.right = s.top = radio; s.updateProjectionMatrix(); }
    const tx = s.right * 2 / this.sol.shadow.mapSize.x, f = foco.clone(), z = this.dir, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    const px = Math.round(f.dot(x) / tx) * tx, py = Math.round(f.dot(y) / tx) * tx, pz = f.dot(z); f.set(0, 0, 0).addScaledVector(x, px).addScaledVector(y, py).addScaledVector(z, pz);
    this.sol.target.position.copy(f); this.sol.position.copy(f).addScaledVector(z, 900); this.sol.target.updateMatrixWorld();
  }
}
