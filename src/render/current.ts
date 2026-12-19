import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { bank, WATER } from "../simulation/terrain";
import { paper, random } from "./paper";

// A tessellated stream bed with a separate reflected view, distorted along
// each fold. The specular streaks are the pale lips of the wave crests.
export function current(world: T.Group) {
  const rng = random(463);
  const p: number[] = [],
    tri: number[] = [];
  const across = 17,
    along = 162;
  for (let j = 0; j <= along; j++) {
    const z = (j - along * 0.5) * 0.406;
    for (let i = 0; i <= across; i++) {
      const x = bank(-1, z) - 1.75 + ((bank(1, z) - bank(-1, z) + 3.5) * i) / across;
      p.push(x + rng() * 0.19, -z + rng() * 0.22, rng() * 0.084 - 0.042);
      const k = p.length / 3 - 1;
      if (i > 0 && j > 0) tri.push(k - across - 2, k - 1, k, k, k - across - 1, k - across - 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(tri);
  const r = new Reflector(g, {
    textureWidth: 768,
    textureHeight: 480,
    multisample: 0,
    shader: {
      name: "Folded indigo",
      uniforms: {
        color: { value: null },
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        grain: { value: null },
        time: { value: 0 },
      },
      vertexShader: `
    uniform mat4 textureMatrix;
    uniform float time;
    varying vec4 mirror;
    varying vec3 pos;
    void main(){
      vec3 p=position;
      p.z+=.076*sin(4.32*p.y+.91*p.x+time*1.73+.68*sin(2.42*p.x))+.053*cos(2.47*p.y-1.42*p.x+time);
      mirror=textureMatrix*vec4(p,1.);
      pos=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
      fragmentShader: `
    uniform sampler2D tDiffuse,grain;
    varying vec4 mirror;
    varying vec3 pos;
    uniform float time;
    void main(){
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 eye=normalize(cameraPosition-pos);
      vec2 uv=pos.xz*.19;
      float paper=texture2D(grain,uv*.84).g;
      float drift=sin(5.*pos.z-1.4*pos.x-time*1.58+.58*sin(.84*pos.x+1.17*pos.z)+paper*.2);
      vec2 reflectUv=mirror.xy/mirror.w+n.xz*vec2(.036,.105)+vec2(.0,.009)*(paper+drift);
      vec3 image=texture2D(tDiffuse,reflectUv).rgb;
      float sun=dot(n,normalize(vec3(-.69,.67,-.29)));
      float fres=pow(max(0.,1.-abs(dot(eye,n))),2.1);
      vec3 indigo=mix(vec3(.003,.009,.038),vec3(.031,.084,.226),smoothstep(.19,1.,sun));
      float red=smoothstep(.12,.76,image.r-image.g);
      vec3 ink=vec3(.095,.139,.23);
      vec3 result=mix(indigo,image*mix(ink,vec3(.76,.44,.51),red),clamp(.083+.26*fres+red*.65,0.,.76));
      result*=.035+1.46*paper;
      float thread=smoothstep(.971,1.,drift)*smoothstep(.21,.89,sin(1.48*pos.x+4.*pos.z-.96*time));
      float flash=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.35,.39,-.79)))),24.);
      result+=vec3(1.,.79,.49)*(thread*.86+flash*.24);
      float d=distance(cameraPosition,pos);
      result=mix(result,vec3(.4,.51,.55),smoothstep(21.,74.,d)*.29*(1.-smoothstep(46.,86.,d)));
      gl_FragColor=vec4(result,1.);
      #include <colorspace_fragment>
    }`,
    },
  });
  r.rotation.x = -Math.PI * 0.5;
  r.position.y = WATER;
  const mat = r.material as T.ShaderMaterial;
  mat.uniforms.grain.value = paper.map;
  world.add(r);
  return (time: number) => {
    mat.uniforms.time.value = time;
  };
}
