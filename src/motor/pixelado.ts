// El aspecto pixelado. El mundo se pinta en pequeño (un píxel de aquí son varios de la pantalla) y después se le da:
// contorno oscuro en las siluetas, canto claro en las aristas, resplandor de luces y neones, y color tramado.
import * as THREE from 'three';
import { GLSL_COMUN, U } from './materiales';

const VERT = `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

export class Pixelado {
  W = 1; H = 1;
  escena: THREE.WebGLRenderTarget; a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private malla = new THREE.Mesh(tri); private lienzo = new THREE.Scene();
  private mBrillo: THREE.ShaderMaterial; private mFinal: THREE.ShaderMaterial;
  /** ajustes que mueve el cielo: tono de sombras y luces, y cuánto resplandor */
  tinte = { sombras: new THREE.Color(0, 0, 0), luces: new THREE.Color(1, 1, 1) };

  constructor(private r: THREE.WebGLRenderer) {
    const op = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType } as const;
    this.escena = new THREE.WebGLRenderTarget(1, 1, { ...op, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
    const ob = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
    this.a = new THREE.WebGLRenderTarget(1, 1, ob); this.b = new THREE.WebGLRenderTarget(1, 1, ob);
    this.mBrillo = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, primero: { value: 1 } }, vertexShader: VERT,
      fragmentShader: `varying vec2 vU;uniform sampler2D t;uniform vec2 d;uniform float primero;
void main(){vec3 c=vec3(0.);for(int i=-4;i<=4;i++){vec4 s=texture2D(t,vU+d*float(i));if(!(s.r+s.g+s.b<1e4&&s.a<1e4))s=vec4(0.);s=max(s,0.);float w=exp(-float(i*i)/7.)*.22;c+=(primero>.5?s.rgb*min(s.a,1.):s.rgb)*w;}gl_FragColor=vec4(c,1.);}` });
    this.mFinal = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { t: { value: this.escena.texture }, z: { value: this.escena.depthTexture }, g: { value: this.b.texture }, res: { value: new THREE.Vector2() }, cn: { value: 1 }, cf: { value: 1 }, uDesp: U.uDesp, uNoche: U.uNoche, contorno: { value: 1 }, sombras: { value: this.tinte.sombras }, luces: { value: this.tinte.luces } }, vertexShader: VERT,
      fragmentShader: `varying vec2 vU;uniform sampler2D t,z,g;uniform vec2 res,uDesp;uniform float cn,cf,uNoche,contorno;uniform vec3 sombras,luces;
${GLSL_COMUN}
float D(vec2 o){return texture2D(z,vU+o/res).r;}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){
  vec4 s=texture2D(t,vU);if(!(s.r+s.g+s.b<1e4&&s.a<1e4))s=vec4(0.);vec3 c=s.rgb;
  float d=D(vec2(0.));
  if(d<.99999&&contorno>0.){
    float zc=cn*cf/(cf-d*(cf-cn));                        // distancia real a la cámara
    // La profundidad guardada es lineal en pantalla sobre cualquier plano: su laplaciano es 0 en las caras y solo salta en bordes y aristas
    float k=zc*zc*(cf-cn)/(cn*cf);
    float h=(D(vec2(1.,0.))+D(vec2(-1.,0.))-2.*d)*k,v=(D(vec2(0.,1.))+D(vec2(0.,-1.))-2.*d)*k;
    float m=max(h,v),n=min(h,v);
    float borde=smoothstep(2.4,5.5,m);                    // delante de algo lejano: silueta
    float arista=smoothstep(.22,.7,m)*(1.-borde);         // esquina hacia fuera
    float rincon=smoothstep(.3,1.1,-n)*(1.-step(5.,-n));  // esquina hacia dentro
    c*=1.-contorno*.62*borde*(1.-min(s.a,1.)*.8);
    c=mix(c,c*1.34+.012,arista*.75*contorno);
    c*=1.-.24*rincon*contorno;
  }
  c+=texture2D(g,vU).rgb*(.35+1.0*uNoche);
  c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.85)*.55);         // las luces fuertes no se queman
  c=srgb(c);
  float l=dot(c,vec3(.3,.59,.11));c=mix(c*(1.+sombras),c*luces,smoothstep(.05,.75,l));
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1);
  vec2 q=(vU-.5);c*=1.-dot(q,q)*.42;                      // viñeta
  float by=bayer(floor(gl_FragCoord.xy)+uDesp)-.5;
  c=floor(clamp(c,0.,1.)*22.+.5+by*.85)/22.;              // paleta corta, tramada
  gl_FragColor=vec4(c,1.);}` });
    this.malla.frustumCulled = false; this.lienzo.add(this.malla);
  }
  medir(W: number, H: number) {
    this.W = W; this.H = H; this.escena.setSize(W, H); const w = Math.ceil(W / 2), h = Math.ceil(H / 2); this.a.setSize(w, h); this.b.setSize(w, h); this.mFinal.uniforms.res.value.set(W, H);
  }
  pintar(e: THREE.Scene, c: THREE.PerspectiveCamera) {
    const r = this.r; r.setRenderTarget(this.escena); r.clear(); r.render(e, c);
    const pase = (m: THREE.ShaderMaterial, d: THREE.WebGLRenderTarget | null) => { this.malla.material = m; r.setRenderTarget(d); r.render(this.lienzo, this.cam); };
    const u = this.mBrillo.uniforms, w = this.a.width, h = this.a.height;
    u.t.value = this.escena.texture; u.d.value.set(1.4 / w, 0); u.primero.value = 1; pase(this.mBrillo, this.a);
    u.t.value = this.a.texture; u.d.value.set(0, 1.4 / h); u.primero.value = 0; pase(this.mBrillo, this.b);
    this.mFinal.uniforms.cn.value = c.near; this.mFinal.uniforms.cf.value = c.far; pase(this.mFinal, null);
  }
}
