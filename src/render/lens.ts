import * as T from "three";

// A short depth of field keeps the miniature scale as the camera moves.
// Depth comes from the same draw as the paper, including the river folds.
export function lens(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const size = new T.Vector2();
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const floating = renderer.extensions.has("EXT_color_buffer_float");
  const frame = new T.WebGLRenderTarget(1, 1, {
    depthTexture: depth,
    type: floating ? T.HalfFloatType : T.UnsignedByteType,
    samples: 4,
  });
  const screen = new T.Scene();
  const pass = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const film = new T.ShaderMaterial({
    uniforms: {
      image: { value: frame.texture },
      depth: { value: depth },
      px: { value: new T.Vector2(1, 1) },
      focus: { value: 14 },
      clip: { value: new T.Vector2(camera.near, camera.far) },
      light: { value: new T.Vector3() },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
    varying vec2 v;
    void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,
    fragmentShader: `
    uniform sampler2D image, depth;
    uniform vec2 px,clip;
    uniform vec3 light;
    uniform float focus;
    varying vec2 v;
    float sampleDepth(vec2 uv){
      float z=texture2D(depth,uv).r;
      return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    }
    void main(){
      vec3 rgb=texture2D(image,v).rgb;
      float d=sampleDepth(v);
      float coc=abs(1.-focus/max(.5,d));
      float size=smoothstep(.14,.73,coc)*mix(6.7,8.,step(d,focus));
      vec2 extent=px/(px.y*1080.);
      float occ=0.;
      float weights=2.;
      rgb*=2.;
      vec2 dir=vec2(0.,1.);
      for(int i=0;i<12;i++){
        float k=sqrt((float(i)+1.)*.0833);
        vec2 tap=dir*extent*k;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        vec2 uv=v+tap*max(size,.27);
        float delta=d-sampleDepth(v+tap*(15.*clamp(15./d,.38,2.4)));
        occ+=smoothstep(.064,.29,delta)*(1.-smoothstep(.42,1.42,delta));
        float w=1.-.91*smoothstep(.36,1.2,d-sampleDepth(uv));
        rgb+=texture2D(image,uv).rgb*w;
        weights+=w;
      }
      rgb/=weights;
      rgb*=1.-min(.46,occ*.064);
      vec2 at=(v-.5)*vec2(1.,.91);
      float flare=max(0.,1.-length((v-light.xy)*vec2(1.38,1.))*.94);
      rgb+=vec3(.55,.278,.102)*pow(flare,5.)*light.z*smoothstep(focus-.5,focus*3.4,d);
      rgb*=1.11-.48*dot(at,at);
      vec3 above=max(rgb-.75,0.);
      rgb=min(rgb,vec3(.75))+above/(1.+above*3.75);
      rgb=pow(max(rgb,vec3(.0)),vec3(1.067));
      rgb=vec3(.003,.0035,.005)+rgb*vec3(1.012,1.,1.04);
      float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      rgb*=1.+(seed-.5)*.043;
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), film);
  quad.frustumCulled = false;
  screen.add(quad);
  const sun = new T.Vector3(),
    forward = new T.Vector3();
  return (scene: T.Scene, subject: T.Vector3) => {
    renderer.getDrawingBufferSize(size);
    if (frame.width !== size.x || frame.height !== size.y) frame.setSize(size.x, size.y);
    film.uniforms.px.value.set(1 / size.x, 1 / size.y);
    camera.getWorldDirection(forward);
    film.uniforms.focus.value = Math.max(2, forward.dot(sun.copy(subject).sub(camera.position)));
    sun.set(-0.31, 0.102, -1).normalize();
    const seen = Math.max(0, sun.dot(forward));
    sun.multiplyScalar(86).add(camera.position).project(camera);
    film.uniforms.light.value.set(0.5 + 0.5 * sun.x, 0.5 + 0.5 * sun.y, seen);
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, pass);
  };
}
