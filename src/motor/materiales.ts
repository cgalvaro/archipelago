// Materiales del mundo: luz a escalones (cómic), texturas de píxel calculadas y ventanas que se encienden de noche.
// El canal alfa de la imagen no es transparencia: guarda cuánto brilla cada píxel, para el resplandor (pixelado.ts).
import * as THREE from 'three';

/** Uniformes compartidos por todo lo que se pinta. */
export const U = {
  uT: { value: 0 }, uNoche: { value: 0 }, uRecorte: { value: 0 }, uPx: { value: 1 },
  uBruma: { value: 0 }, uBrumaCol: { value: new THREE.Color('#8fa8ff') }, uBarco: { value: new THREE.Vector3() },
  uDesp: { value: new THREE.Vector2() }, uNubes: { value: 1 },
};

export const GLSL_COMUN = /* glsl */`
float azar(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y);}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer(vec2 a){return b2(.5*a)*.25+b2(a)+.03;}
float nubes(vec2 p,float t){float n=ruido(p/210.+vec2(t*.035,t*.012))*.65+ruido(p/80.+vec2(t*.05,0.))*.35;return smoothstep(.56,.62,n);}
`;

const rampa = new THREE.DataTexture(new Uint8Array([70, 140, 205, 255]), 4, 1, THREE.RedFormat);
rampa.minFilter = rampa.magFilter = THREE.NearestFilter; rampa.needsUpdate = true;

function injertar(m: THREE.Material, o: { velo?: boolean } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 dato;varying vec3 vDato,vMundo,vNm;uniform float uT;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vDato=dato;
vec4 mw=vec4(transformed,1.);vec3 nm=objectNormal;
#ifdef USE_INSTANCING
mw=instanceMatrix*mw;nm=mat3(instanceMatrix)*nm;
#endif
mw=modelMatrix*mw;
if(abs(dato.x-6.)<.5){float s=sin(uT*1.7+mw.x*.05+mw.z*.07)*max(0.,position.y)*.035;transformed.x+=s;}
if(abs(dato.x-9.)<.5){float o=sin(uT*5.-dato.z*6.+mw.x*.1);transformed.z+=o*dato.z*2.4;transformed.y-=dato.z*dato.z*1.4;}
vMundo=mw.xyz;vNm=normalize(mat3(modelMatrix)*nm);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vDato,vMundo,vNm;uniform float uT,uNoche,uRecorte,uPx,uBruma,uNubes;uniform vec3 uBrumaCol,uBarco;uniform vec2 uDesp;
${GLSL_COMUN}
float brillo=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if(uRecorte>.5&&vMundo.y<.2)discard;
int mt=int(vDato.x+.5);vec3 an=abs(vNm);float tx=1.;
vec2 q=an.y>.6?vMundo.xz:(an.x>an.z?vMundo.zy:vMundo.xy);
float fino=1.-smoothstep(.75,1.5,uPx);                     // de lejos, las texturas finas se apagan: si no, chispean
if(mt==1){float f=floor(q.y/2.);float u=q.x/4.6+mod(f,2.)*.5;tx=(.86+.24*azar(vec2(floor(u),f)))*(fract(q.y/2.)<.3||fract(u)<.18?mix(1.,.76,.35+.65*fino):1.);}
else if(mt==2){float u=q.x/2.6;if(an.y<.6)u=q.y/2.6;tx=(.86+.24*azar(vec2(floor(u),floor(((an.y<.6)?q.x:q.y)/19.+floor(u)*.37))))*(fract(u)<.28?mix(1.,.8,.4+.6*fino):1.);}
else if(mt==3){vec2 p=an.x>an.z?vMundo.zy:vMundo.xy;p.y=an.y>.95?vMundo.z:vMundo.y;float f=floor(p.y/2.4);tx=(.85+.27*azar(vec2(floor(p.x/3.+mod(f,2.)*.5),f)))*(fract(p.y/2.4)<.32?.78:1.);}
else if(mt==4){float f=floor(q.y/4.4);float u=q.x/9.+mod(f,2.)*.5;tx=(.93+.12*azar(vec2(floor(u),f)))*(fract(q.y/4.4)<.17||fract(u)<.09?mix(1.,.86,.3+.7*fino):1.);}
else if(mt==5){vec2 c=vec2(q.x/5.,q.y/7.5);vec2 k=floor(c);float h=azar(k+floor(vDato.z*97.));
  float re=step(.55,fract((q.x+q.y*.8)/46.+uT*.004));tx=.8+.35*h+.28*re*(1.-uNoche);
  if(fract(c.x)<.14||fract(c.y)<.13)tx*=.62;
  else if(uNoche>.02&&vDato.y==0.&&azar(k*1.7+floor(vDato.z*31.)+floor(uT/17.+h*9.))>.5)brillo=uNoche*.85;}
else if(mt==6){tx=.82+.34*step(.48,ruido(vMundo.xz/2.4+vMundo.y*.6));}
else if(mt==7){tx=fract(q.x/2.4)<.36?.84:1.04;}
else if(mt==8){vec2 c=floor(q/6.);tx=(.92+.14*azar(c))*(fract(q.x/6.)<.12||fract(q.y/6.)<.12?mix(1.,.86,.4+.6*fino):1.);}
else if(mt==10){tx=.93+.12*azar(floor(q/1.2));}
diffuseColor.rgb*=tx;
if(uNubes>.5&&an.y>.2)diffuseColor.rgb*=1.-.26*nubes(vMundo.xz,uT)*(1.-uNoche*.7);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float L=vDato.y;
if(mt==9)L=min(L,0.);
if(mt==5&&brillo>0.)totalEmissiveRadiance+=mix(vec3(1.,.62,.24),vec3(1.,.82,.5),azar(floor(q/vec2(5.,7.5))))*brillo*.72;
else if(L>0.&&L<=1.){float on=vDato.z<0.?1.:step(.3,azar(vec2(vDato.z*91.,floor(uT/14.+vDato.z*7.))));brillo=uNoche*L*on;totalEmissiveRadiance+=vec3(1.,.66,.28)*brillo*.8;}
else if(L>1.){float l=L-1.;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.66)*l*(.22+uNoche*.95);brillo=uNoche*l*.22;}
else if(L<0.){brillo=-L*(.35+.65*uNoche);totalEmissiveRadiance+=diffuseColor.rgb*-L;}}`)
      .replace('#include <dithering_fragment>', `
gl_FragColor.rgb=mix(gl_FragColor.rgb,uBrumaCol,uBruma*smoothstep(260.,2300.,distance(vMundo.xz,cameraPosition.xz)));
${o.velo ? '' : 'gl_FragColor.a=clamp(brillo,0.,1.);'}`);
  };
  m.customProgramCacheKey = () => 'mundo' + (o.velo ? 'v' : '');
  return m;
}

/** El material de casi todo. Lo comparten las islas, la gente y los barcos. */
export const matMundo = injertar(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampa }));
/** Cristal transparente: deja ver el interior. No escribe profundidad para que no estorbe a los contornos. */
export const matCristal = injertar(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampa, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide }), { velo: true });

/** Resplandor de farola o neón: un punto suave que solo se ve de noche. */
export const matHalo = new THREE.ShaderMaterial({
  uniforms: { uNoche: U.uNoche, uT: U.uT, uAlto: { value: 360 }, uRecorte: U.uRecorte }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `attribute vec3 color;attribute float tam;varying vec3 vC;varying float vF;uniform float uAlto,uT;void main(){vC=color;vF=.88+.12*sin(uT*7.+position.x*3.);vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=tam*projectionMatrix[1][1]*uAlto/gl_Position.w;}`,
  fragmentShader: `varying vec3 vC;varying float vF;uniform float uNoche;${GLSL_COMUN}void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.)*uNoche*vF;gl_FragColor=vec4(vC*floor(a*7.+bayer(gl_FragCoord.xy))/7.*.6,0.);}`,
});

/** Charco de luz en el suelo, bajo farolas y focos. */
export const matCharco = new THREE.ShaderMaterial({
  uniforms: { uNoche: U.uNoche }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `varying vec2 vU;varying vec3 vC;void main(){vU=uv;
  #ifdef USE_INSTANCING_COLOR
  vC=instanceColor;
  #else
  vC=vec3(1.,.7,.35);
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 vU;varying vec3 vC;uniform float uNoche;${GLSL_COMUN}void main(){float d=length(vU-.5)*2.;float a=max(0.,1.-d)*uNoche;gl_FragColor=vec4(vC*floor(a*5.+bayer(gl_FragCoord.xy))/5.*.32,0.);}`,
});

/** Bruma: jirones que miran siempre a la cámara y se deshacen por los bordes en tramado, sin contorno. */
export const matBruma = new THREE.ShaderMaterial({
  uniforms: { uT: U.uT, uNoche: U.uNoche, uDesp: U.uDesp, uBruma: U.uBruma, uBrumaCol: U.uBrumaCol, uLuz: { value: new THREE.Color(1, 1, 1) } }, depthWrite: false,
  vertexShader: `varying vec2 vU;varying float vS,vA;varying float vD;void main(){vU=uv*2.-1.;vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float r=length(instanceMatrix[0].xyz);vS=fract(c.x*.013+instanceMatrix[1].y);vA=length(instanceMatrix[1].xyz)/max(r,.001);
  vec3 d=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),a=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 w=c.xyz+d*position.x*r*2.6+a*position.y*r*1.5;vD=distance(w.xz,cameraPosition.xz);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `varying vec2 vU;varying float vS,vA,vD;uniform float uT,uNoche,uBruma;uniform vec2 uDesp;uniform vec3 uBrumaCol,uLuz;${GLSL_COMUN}
void main(){float n=ruido(vU*2.6+vec2(vS*40.+uT*.09,vS*17.))*.65+ruido(vU*6.+vec2(vS*9.-uT*.14,3.))*.35;float d=1.-dot(vU,vU);float v=d*(.35+n*1.15)*vA;float by=bayer(floor(gl_FragCoord.xy)+uDesp);if(v*1.15<by+.1)discard;
 float l=clamp(.5+vU.y*.45+(n-.5)*.9+(by-.5)*.3,0.,1.);l=floor(l*4.)/4.;vec3 c=mix(vec3(.36,.44,.86),vec3(.9,.93,1.),l)*uLuz;gl_FragColor=vec4(mix(c,uBrumaCol,uBruma*smoothstep(260.,2300.,vD)*.8),0.);}`,
});
