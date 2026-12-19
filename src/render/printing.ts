import * as T from "three";
import { range } from "../simulation/terrain";
import { titles, type Book } from "../simulation/spreads";
import { paper } from "./paper";

const width = 1760,
  height = 1280;
const slope = 0.46;
export const compression = 0.76;

// A physical point (x,y,z) on the standing model projects to the paper at
// (x, compression * z - slope * y). Unfold by giving y its height back and
// removing that shear. Keep the two transforms identical at zero height.
export function lift(world: T.Group, amount: number, base: number, depth: number) {
  world.matrixAutoUpdate = false;
  world.matrix.makeScale(1, Math.max(0.001, amount), depth);
  world.matrix.elements[6] = -slope * (1 - amount);
  world.matrix.elements[13] = base * (1 - amount);
  world.matrixWorldNeedsUpdate = true;
  world.visible = amount > 0.002;
}

function border(n: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const pen = c.getContext("2d");
  if (!pen) throw Error("Folio unavailable");
  pen.strokeStyle = "#ae702c";
  pen.lineWidth = 2;
  for (const d of [29, 37]) pen.strokeRect(d, d, width - 2 * d, height - 2 * d);
  for (const x of [37, width - 37])
    for (const y of [37, height - 37]) {
      pen.save();
      pen.translate(x, y);
      pen.scale(x === 37 ? 1 : -1, y === 37 ? 1 : -1);
      pen.fillStyle = "#b97325";
      for (let i = 0; i < 7; i++) {
        pen.rotate(Math.PI / 16);
        const r = i === 3 ? 112 : i % 2 ? 83 : 59;
        pen.beginPath();
        pen.moveTo(0, 0);
        pen.lineTo(r * 0.43, 5);
        pen.lineTo(r, 0);
        pen.lineTo(r * 0.43, -5);
        pen.fill();
      }
      pen.restore();
    }
  pen.fillStyle = "#622c16";
  pen.textAlign = "center";
  pen.font = "italic 35px Baskerville, Georgia, serif";
  pen.fillText(titles[n], 323, 1202);
  pen.fillText(["Wings & bridge", "Raft & dam", "Pinwheel & bridge"][n], width - 323, 1202);
  pen.font = "30px Baskerville, Georgia, serif";
  for (const s of [-1, 1]) pen.fillText(`·  ${2 * n + (s < 0 ? 1 : 2)}  ·`, width / 2 + 131 * s, 1202);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// Print a wash with a fine contour along changes of height and colour.
// The ink, gold rules and page numbers are baked together so that all three
// follow the same curved surface, even on the reverse of a turning page.
export function printing(renderer: T.WebGLRenderer) {
  const half = 32 / Math.hypot(1, slope);
  const eye = new T.OrthographicCamera(-44, 44, half, -half, 1, 160);
  eye.position.set(0, 80, 80 * slope);
  eye.lookAt(0, 0, 0);
  const original = new T.WebGLRenderTarget(width, height, {
    depthTexture: new T.DepthTexture(width, height, T.UnsignedIntType),
  });
  const prints = titles.map((_, n) => ({
    stamp: "",
    line: border(n),
    target: new T.WebGLRenderTarget(width, height, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
  }));
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const press = new T.Scene();
  const wash = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      source: { value: original.texture },
      depth: { value: original.depthTexture },
      frame: { value: prints[0].line },
      grain: { value: paper.map },
    },
    vertexShader: `varying vec2 p;
      void main(){p=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 p;
    uniform sampler2D source,depth,frame,grain;
    vec4 line(vec2 q){
      vec4 c=texture2D(source,q);
      return vec4(sqrt(c.rgb),texture2D(depth,q).r*66.);
    }
    void main(){
      vec2 texel=vec2(1./1760.,1./1280.);
      float fibre=texture2D(grain,p*vec2(7.,5.)).r;
      vec2 q=p+texel*(fibre-.63)*2.;
      vec4 w=texture2D(source,q);
      vec2 dx=vec2(texel.x*.97,0.),dy=vec2(0.,texel.y*.97);
      float edge=length(line(q+dx)-line(q-dx))+length(line(q+dy)-line(q-dy));
      vec3 ink=pow(w.rgb,vec3(.75))*vec3(.90,1.14,1.45);
      float wash=dot(ink,vec3(.299,.587,.114));
      ink=max(vec3(.0),mix(vec3(wash),ink,1.19));
      ink=mix(ink,vec3(.94,.79,.53),.036);
      float hatch=smoothstep(.86,1.,sin(q.x*1150.+q.y*966.+6.*fibre));
      ink*=.93+.49*(fibre-.54)-hatch*.25*(1.-wash);
      float etched=smoothstep(.46,1.51,edge);
      ink=mix(ink,vec3(.036,.015,.008),etched*.79);
      float a=max(w.a,etched*.65)*smoothstep(.032,.071,min(p.y,1.-p.y));
      vec4 rim=texture2D(frame,p);
      gl_FragColor=vec4(mix(ink,rim.rgb,rim.a),max(a,rim.a));
    }`,
  });
  press.add(new T.Mesh(new T.PlaneGeometry(2, 2), wash));
  const inks = {
    leftPrint: { value: prints[0].target.texture },
    rightPrint: { value: prints[0].target.texture },
    opacityInk: { value: 1 },
  };
  function surface(turning: boolean) {
    const material = paper.clone();
    if (turning) {
      material.vertexColors = false;
      material.color.set(0xffedc4);
    }
    material.customProgramCacheKey = () => (turning ? "leaf" : "spread");
    material.onBeforeCompile = (program) => {
      Object.assign(program.uniforms, inks);
      program.vertexShader =
        "varying vec2 pageUV;\n" +
        program.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        pageUV=${turning ? "uv" : "vec2(position.x/88.+.5,.5-position.z/64.)"};`,
        );
      program.fragmentShader =
        `varying vec2 pageUV;
        uniform sampler2D leftPrint,rightPrint;
        uniform float opacityInk;
        ` +
        program.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          vec2 pos=pageUV;
          ${turning ? "pos.x=.5+.5*pos.x*(gl_FrontFacing?1.:-1.);" : ""}
          vec4 ink=${turning ? "gl_FrontFacing" : "pos.x<.5"}?texture2D(leftPrint,pos):texture2D(rightPrint,pos);
          diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb*(.33+.67*sampledDiffuseColor.rgb),max(opacityInk,1.-smoothstep(.065,.083,min(min(pos.x,1.-pos.x),min(pos.y,1.-pos.y))))*ink.a);
          diffuseColor.rgb*=1.-.41*exp(-abs(pos.x-.5)*122.);
        `,
        );
    };
    return material;
  }
  const oldColor = new T.Color();
  function prepare(b: Book, render: (index: number, eye: T.OrthographicCamera) => void) {
    const [left, right] = b.sheets;
    for (const n of new Set([left, right])) {
      const plate = prints[n],
        q = b.pages[n];
      const stamp = [q.time, q.x, q.z, q.stage, q.form].join("/");
      if (plate.stamp === stamp) continue;
      renderer.getClearColor(oldColor);
      const alpha = renderer.getClearAlpha(),
        target = renderer.getRenderTarget();
      renderer.setRenderTarget(original);
      renderer.setClearColor(0, 0);
      render(n, eye);
      renderer.setRenderTarget(plate.target);
      wash.uniforms.frame.value = plate.line;
      renderer.render(press, flat);
      renderer.setRenderTarget(target);
      renderer.setClearColor(oldColor, alpha);
      plate.stamp = stamp;
    }
    select(b);
  }
  function select(b: Book) {
    const [left, right] = b.sheets;
    inks.leftPrint.value = prints[left].target.texture;
    inks.rightPrint.value = prints[right].target.texture;
    inks.opacityInk.value = 1 - range(b.pop, 0.24, 0.63);
  }
  return { surface, prepare, select };
}
