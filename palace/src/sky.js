import * as T from 'three'
import { V, rand, min, max, sin, cos } from './range.js'
const air = `
uniform vec3 star;
uniform float tick;
uniform sampler2D grain;
float noise(vec2 p){return texture2D(grain,(p+.5)/256.,-10.).r;}
float fBm(vec2 p){
 return .51*noise(p)+.26*noise(p*2.13)+.14*noise(p*4.33)+.07*noise(p*9.06)+.035*noise(p*19.04);
}
vec3 sky(vec3 d){
 float mu=max(dot(star,d),0.), h=clamp(d.y,0.,1.);
 vec3 warm=vec3(1.,.566,.228);
 vec3 a=mix(vec3(.51,.614,.81),vec3(.028,.106,.304),pow(h,.33));
 a+=warm*(.46*pow(mu,6.)+1.14*pow(mu,90.)+6.*pow(mu,1300.)+19.*smoothstep(.99988,.99996,mu));
 vec2 uv=d.xz/max(d.y+.035,.008)*2.4+tick*.004;
 float high=smoothstep(.48,.77,fBm(uv))*smoothstep(.04,.21,h);
 return mix(a,mix(vec3(.76,.77,.86),vec3(1.67,1.26,.93),pow(mu,4.)),high*.86);
}
`
export function optics(renderer, scene, cam, water, low) {
  let rnd = rand(8576)
  function tex(n) {
    let a = new T.DataTexture(
      Uint8Array.from({ length: n * n }, () => rnd() * 256),
      n,
      n,
      T.RedFormat,
    )
    a.wrapS = a.wrapT = T.RepeatWrapping
    a.minFilter = a.magFilter = T.LinearFilter
    a.needsUpdate = true
    return a
  }
  let nu = 64,
    cloud = new T.Data3DTexture(
      Uint8Array.from({ length: nu ** 3 }, () => rnd() * 256),
      nu,
      nu,
      nu,
    )
  cloud.wrapS = cloud.wrapT = cloud.wrapR = T.RepeatWrapping
  cloud.minFilter = cloud.magFilter = T.LinearFilter
  cloud.format = T.RedFormat
  cloud.needsUpdate = true
  let hdr = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const mirror = new T.WebGLRenderTarget(576, 320),
    rt = new T.WebGLRenderTarget(8, 8, { type: hdr, depthTexture: new T.DepthTexture(8, 8) }),
    star = new V(-0.965, 0.31, -1).normalize(),
    reflection = new T.PerspectiveCamera()
  let uni = {
    star: { value: star },
    tick: { value: 0 },
    grain: { value: tex(256) },
    volume: { value: cloud },
    image: { value: rt.texture },
    depth: { value: rt.depthTexture },
    eye: { value: cam.position },
    rot: { value: cam.matrixWorld },
    lens: { value: new T.Vector2() },
    reflection: { value: mirror.texture },
    project: { value: new T.Matrix4() },
    speed: { value: 0 },
    lean: { value: 0 },
    lite: { value: low ? 1 : 0 },
    alarm: { value: 0 },
  }
  water.material = new T.ShaderMaterial({
    uniforms: uni,
    vertexShader: `
 uniform float tick; varying vec3 pos;
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz;
 float s=sin(pos.x*.056+pos.z*.078+tick);pos.y+=.7*s;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:
      air +
      `
 varying vec3 pos;
 uniform mat4 project;
 uniform vec3 eye;
 uniform sampler2D reflection;
 uniform float lite;
 float waves(vec2 q){
 vec2 t=vec2(tick*.26,tick*.18);
 return noise(q+t)+.51*noise(q*2.2-t*1.3)+.29*noise(q*4.6+t*1.7)+.16*noise(q*10.-t*2.);
 }
 void main(){
 vec3 d=normalize(pos-eye);
 float z=length(pos-eye);
 vec2 p=pos.xz*vec2(.085,.204), u=p;
 if(lite>.5){
 vec2 q=u+tick*vec2(.27,.14);
 vec2 ripple=vec2(noise(q),noise(q*1.75))-.5;
 vec3 reflected=reflect(d,normalize(vec3(ripple.x*.23,1.,ripple.y*.23)));
 float spec=max(dot(star,reflected),0.);
 vec3 ocean=mix(vec3(.009,.088,.13),vec3(.36,.48,.61),pow(1.-abs(d.y),4.));
 gl_FragColor=vec4(ocean*(1.+ripple.x*.29)+vec3(1.,.7,.37)*pow(spec,120.)*1.8,1.);
 return;
 }
 float h=waves(u);
 vec2 g=vec2(waves(u+vec2(.15,0.)),waves(u+vec2(0.,.15)))-h;
 vec3 N=normalize(vec3(g.x*.41,1.,g.y*.57));
 vec3 ref=reflect(d,N);
 vec4 v=project*vec4(pos,1.);
 vec2 st=v.xy/v.w*.5+.5+g*vec2(.087,.16);
 vec3 skyC=sky(ref);
 vec3 mirror=texture2D(reflection,clamp(st,.001,.999)).rgb;
 vec3 c=lite>.5?skyC*.32:mix(mirror,skyC,smoothstep(.91,.995,mirror.g));
 float a=pow(1.-max(0.,dot(-d,N)),4.);
 c=mix(vec3(.006,.082,.126)*(.46+.63*h),c,.36+.59*a);
 float spec=max(dot(star,ref),0.);
 c+=vec3(1.,.59,.23)*(3.2*pow(spec,450.)+.46*pow(spec,52.));
 c+=smoothstep(1.48,1.74,h)*.38;
 gl_FragColor=vec4(c,1.);
 }`,
  })
  const vapor = new T.WebGLRenderTarget(320, 160, { depthBuffer: false, type: hdr })
  uni.vapor = { value: vapor.texture }
  uni.texel = { value: new T.Vector2() }
  let post = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const fullscreen = `
 varying vec2 tc;
 void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`
  const common =
    air +
    `
 varying vec2 tc;
 uniform highp sampler3D volume;
 uniform sampler2D image,depth;
 uniform vec3 eye;
 uniform vec2 lens;
 uniform mat4 rot;
 uniform float speed,lean,lite,alarm;
 `
  function pass(code) {
    let m = new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: uni,
      vertexShader: fullscreen,
      fragmentShader: common + code,
    })
    return new T.Mesh(new T.PlaneGeometry(2, 2), m)
  }
  const cloudLayer = pass(`
 float density(vec3 p){
 vec3 q=(p+vec3(tick*11.,0.,tick*3.))*vec3(.000035,.000046,.000035);
 float f=texture(volume,q+vec3(.294,.231,.147)).r*.56+texture(volume,q*2.41).r*.26+texture(volume,q*5.35).r*.12+texture(volume,q*12.5).r*.06;
 return smoothstep(.565,.733,f-.18*pow(abs(p.y-760.)/595.,1.5));
 }
 vec4 clouds(vec3 d,float z,float mu){
 float h=d.y+1e-6;
 float a=(90.-eye.y)/h,b=(1490.-eye.y)/h;
 float lo=max(0.,min(a,b)),hi=min(min(z,7800.),max(a,b));
 if(lo>=hi||z<42.)return vec4(0.,0.,0.,1.);
 float jitter=.07+.86*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*4375.545);
 float n=lite>.5?21.:39.;
 float trans=1.;
 vec3 glow=vec3(0.);
 for(int j=0;j<39;j++){
 float i=float(j);
 if(i>=n||trans<.015)break;
 float u=(i+jitter)/n,t=mix(lo,hi,u*(.63+.37*u));
 vec3 p=eye+d*t;
 float den=density(p);
 if(den<.006)continue;
 float alpha=1.-exp(-den*(hi-lo)*(.63+.74*u)/n*.0032);
 float shade=clamp(.55+.44*(den-density(p+star*168.))+.00055*(p.y-750.)-.33*den,0.,1.);
 vec3 light=mix(vec3(.078,.121,.244),vec3(1.48,1.24,.99),shade);
 light+=vec3(.64,.35,.17)*pow(mu,9.)*(1.-den*.81);
 glow+=trans*alpha*light;trans*=1.-alpha;
 }
 return vec4(glow,trans);
 }
 void main(){
 vec2 uv=(tc-.5)*lens;
 vec3 dir=normalize(mat3(rot)*vec3(uv,-1.));
 float raw=texture2D(depth,tc).r;
 float z=.8/(1.-raw*(1.-.8/18400.))*length(vec3(uv,1.));
 gl_FragColor=clouds(dir,z,max(0.,dot(dir,star)));
 }`)
  const cloudScene = new T.Scene()
  cloudScene.add(cloudLayer)
  const quad = pass(`
 uniform sampler2D vapor;
 uniform vec2 texel;
 void main(){
 vec2 uv=(tc-.5)*lens;
 vec3 dir=normalize(mat3(rot)*vec3(uv,-1.));
 float raw=texture2D(depth,tc).r;
 float z=.8/(1.-raw*(1.-.8/18400.))*length(vec3(uv,1.));
 vec3 c=texture2D(image,tc).rgb;
 float mu=max(0.,dot(dir,star));
 if(raw>=.9999999)c=sky(dir);
 else{
 if(lite<.5){
 vec2 dv=(tc-.5)*.051*speed+vec2(lean*.011,0.);
 dv*=smoothstep(35.,95.,z);
 for(int j=1;j<=5;j++)c+=texture2D(image,tc-dv*float(j)*.2).rgb;
 c/=6.;
 }
 vec3 fog=mix(vec3(.19,.308,.569),vec3(.69,.449,.32),pow(mu,12.));
 float f=1.-exp(-.000086*z);
 float altitude=eye.y+dir.y*z;
 float mist=(1.-smoothstep(45.,525.,altitude))*smoothstep(620.,4600.,z);
 fog=mix(fog,vec3(.39,.52,.68),mist*.42);
 f+=mist*.15*(1.-f);
 c=mix(c,fog,f);
 c+=vec3(.25,.14,.064)*pow(mu,35.)*f;
 if(z>9400.)c=mix(c,sky(dir),smoothstep(lite>.5?9400.:12700.,lite>.5?11700.:16200.,z));
 }
 if(z>42. && lite<.5){
 vec4 cloud=texture2D(vapor,tc)*4.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 if(i!=0||j!=0)cloud+=texture2D(vapor,tc+vec2(float(i),float(j))*texel*1.24);
 }
 cloud/=12.;
 c=c*cloud.a+cloud.rgb;
 }
 c+=vec3(.089,.047,.022)*pow(mu,48.);
 c*=vec3(1.04,1.05,1.10);
 c*=1.-.54*dot(tc-.5,tc-.5);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=mix(vec3(dot(c,vec3(.213,.715,.072))),c,1.115);
 c=pow(max(c,vec3(0.)),vec3(.47));
 c+=vec3(.78,.074,.01)*alarm*dot(tc-.5,tc-.5)*2.;
 gl_FragColor=vec4(c,1.);
 }`)
  post.add(quad)
  let count = 0
  return {
    resize(w, h, light) {
      rt.setSize(w, h)
      let factor = light ? 0.32 : 0.48
      vapor.setSize(Math.ceil(w * factor), Math.ceil(h * factor))
      uni.texel.value.set(1 / vapor.width, 1 / vapor.height)
      uni.lite.value = +light
      mirror.setSize(Math.ceil(w * 0.48), Math.ceil(h * 0.48))
    },
    render(time, speed, bank, alarm) {
      uni.tick.value = time
      uni.speed.value = speed
      uni.lean.value = bank
      uni.alarm.value = alarm
      const t = Math.tan((cam.fov * Math.PI) / 360)
      uni.lens.value.set(t * 2 * cam.aspect, t * 2)
      cam.updateMatrixWorld()
      if (!uni.lite.value && count++ % 2 === 0) {
        reflection.copy(cam)
        reflection.position.y *= -1
        const d = cam.getWorldDirection(new V())
        d.y *= -1
        reflection.up.set(0, 1, 0).applyQuaternion(cam.quaternion)
        reflection.up.y *= -1
        reflection.lookAt(d.add(reflection.position))
        reflection.updateMatrixWorld()
        uni.project.value.multiplyMatrices(
          reflection.projectionMatrix,
          reflection.matrixWorldInverse,
        )
        water.visible = false
        renderer.setRenderTarget(mirror)
        renderer.setClearColor(0xffffff)
        renderer.render(scene, reflection)
        water.visible = true
      }
      renderer.setRenderTarget(rt)
      renderer.setClearColor(0x324960)
      renderer.render(scene, cam)
      if (!uni.lite.value) {
        renderer.setRenderTarget(vapor)
        renderer.render(cloudScene, flat)
      }
      renderer.setRenderTarget(null)
      renderer.render(post, flat)
    },
    dispose() {
      vapor.dispose()
      cloudLayer.geometry.dispose()
      cloudLayer.material.dispose()
      rt.dispose()
      mirror.dispose()
      cloud.dispose()
      uni.grain.value.dispose()
      quad.geometry.dispose()
      quad.material.dispose()
    },
  }
}
