import * as T from 'three'
// Half-float light buffer, depth reconstruction, short ray marches and threshold glow.
export function optics(gl) {
  const hdr = gl.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(8, 8, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(8, 8, T.UnsignedIntType),
  })
  const post = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const u = {}
  for (const [k, v] of Object.entries({
    colorTex: target.texture,
    depthTex: target.depthTexture,
    size: new T.Vector2(),
    inv: new T.Matrix4(),
    VP: new T.Matrix4(),
    oldVP: new T.Matrix4(),
    eye: new T.Vector3(),
    vehicle: new T.Vector3(),
    heading: new T.Vector2(),
    rock: 0,
    night: 0,
    wet: 0,
    speed: 0,
    t: 0,
  })) {
    u[k] = { value: v }
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
 varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
 varying vec2 uv0;
 uniform sampler2D colorTex,depthTex;
 uniform mat4 inv,VP,oldVP;
 uniform vec2 size,heading;
 uniform vec3 eye,vehicle;
 uniform float rock,night,wet,speed,t;
 vec3 world(vec2 u){
 vec4 p=inv*vec4(u*2.-1.,texture2D(depthTex,u).x*2.-1.,1.);
 return p.xyz/p.w;
 }
 float axis(float d){return mix(32.*sin(.006*d)+9.*sin(.016*d)-12.*sin(.012*d),29.*sin(.011*d)+14.*sin(.024*d)-5.*sin(.043*d),rock);}
 void main(){
 vec2 uv=uv0;
 vec3 p=world(uv),delta=p-eye,V=normalize(delta);
 float dist=length(delta);
 vec3 color=texture2D(colorTex,uv).rgb;
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float radius=abs(p.x-axis(-p.z));
 float ao=0.;
 if(dist<48.){
 for(int j=0;j<6;j++){
 float a=float(j)*2.4+grain;
 vec3 off=world(uv+vec2(cos(a),sin(a))*min(18.,(25.+8.*float(j))/dist)/size)-p;
 ao+=max(dot(normal,normalize(off+vec3(.0001)))-.17,0.)*(1.-smoothstep(.03,1.18,length(off)));
 }
 color*=1.-min(.46,ao*.14);
 }
 if(wet>.0&&normal.y>.83&&dist<64.&&radius<4.56+2.1*rock&&p.y<vehicle.y+.5+.09*dist){
 vec3 dir=reflect(V,normal);
 vec3 start=p+normal*.097;
 float f= .39+grain*.26;
 for(int j=0;j<16;j++){
 vec3 hit=start+f*dir;
 vec4 q=VP*vec4(hit,1.);
 vec2 test=q.xy/q.w*.5+.5;
 if(q.w<.1||any(lessThan(test,vec2(0.)))||any(greaterThan(test,vec2(1.))))break;
 float gap=length(hit-eye)-length(world(test)-eye);
 if(gap>0.&&gap<.29+f*.19){
 vec3 refl=texture2D(colorTex,test).rgb;
 color=mix(color,refl,clamp(.41*(1.-abs(V.y))+.16*grain,.08,.56));break;
 }
 f=f*1.207+.16;
 }
 }
 float mist=0.;
 for(int j=0;j<10;j++){
 vec3 a=eye+V*(min(dist,42.)*(float(j)+grain)/10.)-vehicle;
 float d=dot(a.xz,heading);
 float h=dot(a.xz,vec2(heading.y,-heading.x));
 float beam=max(0.,1.-length(vec2(abs(h)-.76,(a.y-.7+d*.016)*1.61))/(.37+max(d,0.)*.147));
 mist+=beam*beam*smoothstep(1.9,3.,d)*(1.-smoothstep(8.,32.,d));
 }
 color+=vec3(.99,.77,.49)*mist*(.006+.033*night+.013*wet);
 vec3 glow=vec3(0.);
 for(int j=0;j<12;j++){
 float a=float(j)*2.4;
 vec2 off=vec2(cos(a),sin(a))*(1.+float(j)*.87)/size;
 vec3 b=texture2D(colorTex,uv+off).rgb;
 glow+=max(b-.68,vec3(0.))*(1.-float(j)*.067);
 }
 color+=glow*.072;
 if(speed>.01&&dist>5.){
 vec4 q=oldVP*vec4(p,1.);
 vec2 flow=clamp((q.xy/q.w*.5+.5-uv)*.43,-.038,.038);
 float mask=smoothstep(.13,.48,length(uv-vec2(.5,.39)));
 vec3 blurred=vec3(0.);
 for(int i=0;i<5;i++)blurred+=texture2D(colorTex,uv+flow*float(i)*.22).rgb;
 color=mix(color,blurred*.2,mask*speed*.79);
 }
 color*=1.0-.33*dot(uv-.5,uv-.5);
 gl_FragColor=vec4(max(vec3(0.),color),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
  post.add(mesh)
  let primed = false
  function draw(scene, cam, g, night, wet, low, menu) {
    if (low) {
      gl.shadowMap.enabled = false
      gl.render(scene, cam)
      primed = false
      return
    }
    gl.shadowMap.enabled = true
    gl.shadowMap.type = T.PCFSoftShadowMap
    const size = gl.getDrawingBufferSize(u.size.value)
    target.setSize(size.x, size.y)
    gl.setRenderTarget(target)
    gl.render(scene, cam)
    gl.setRenderTarget(null)
    u.eye.value.copy(cam.position)
    u.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    u.inv.value.copy(u.VP.value).invert()
    if (!primed) u.oldVP.value.copy(u.VP.value)
    primed = true
    u.rock.value = +g.r
    u.wet.value = +wet
    u.night.value = +night
    u.vehicle.value.set(g.center(g.d) + g.u, g.height(g.u, g.d), -g.d)
    u.heading.value.set(Math.sin(g.yaw), -Math.cos(g.yaw))
    u.speed.value = menu ? 0 : Math.max(0, Math.min(1, (g.v - 13) / 38))
    gl.render(post, screen)
    u.oldVP.value.copy(u.VP.value)
  }
  return {
    draw,
    dispose() {
      target.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
