import * as T from 'three'
import { V } from './range.js'
export function exhaust(scene) {
  let g = new T.BufferGeometry(),
    N = 3072,
    k = 0
  function attrib(n, size) {
    let a = new T.BufferAttribute(new Float32Array(N * size), size)
    g.setAttribute(n, a)
    a.setUsage(T.DynamicDrawUsage)
    return a
  }
  let pos = attrib('position', 3),
    vel = attrib('drift', 3),
    life = attrib('life', 4)
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, scale: { value: 360 } },
    vertexShader: `
 attribute vec3 drift;
 attribute vec4 life;
 uniform float time,scale;
 varying float age,kind;
 void main(){
 age=(time-life.x)/max(.01,life.y);kind=life.z;
 if(age<0.||age>=1.||life.y==0.){gl_Position=vec4(2.);gl_PointSize=1.;return;}
 vec3 p=position+drift*life.y*age;
 p.y+=(kind==3.?-.12:kind==0.?7.:-6.)*age*age;
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(life.w*scale*(kind==3.?.46+age*1.36:kind==0.?.25+age*1.7:1.-age*.58)/max(.1,-v.z),1.1,150.);
 }`,
    fragmentShader: `
 varying float age,kind;
 void main(){
 vec2 q=gl_PointCoord-.5;
 float r=length(q)*2.;
 if(r>1.)discard;
 float a=(1.-smoothstep(.12,1.,r))*(1.-age);
 vec3 c=kind==0.?vec3(.4,.39,.407):mix(vec3(4.,1.82,.36),vec3(1.8,.095,.005),age+r*.34);
 gl_FragColor=kind==3.?vec4(.86,.946,1.,a*.18):vec4(c,a*(kind==0.?.44:1.));
 }`,
  })
  let pts = new T.Points(g, mat)
  pts.frustumCulled = false
  pts.renderOrder = 3
  scene.add(pts)
  function spawn(p, kind, size, range, duration, time) {
    pos.setXYZ(k, p.x, p.y, p.z)
    vel.setXYZ(
      k,
      (Math.random() - 0.5) * range,
      (Math.random() - 0.5) * range,
      (Math.random() - 0.5) * range,
    )
    life.setXYZW(k, time, duration, kind, size)
    k = (k + 1) % N
  }
  return {
    vortex(point, dir, time, load) {
      for (let i = 0; i < 13; i++)
        spawn(point.clone().addScaledVector(dir, -0.59 * i), 3, 0.42 + load * 0.105, 0.94, 0.13, time)
    },
    trail(a, b, time) {
      let steps = Math.min(12, Math.ceil(a.distanceTo(b) / 2.75))
      for (let i = 1; i <= steps; i++) {
        let p = new V().copy(a).lerp(b, i / steps)
        spawn(p, 0, 7, 6, 1.63, time)
        spawn(p, 1, 4, 3, 0.118, time)
        spawn(p, 2, 1.3, 33, 0.41, time)
      }
    },
    burst(p, time) {
      for (let i = 0; i < 140; i++)
        spawn(
          p,
          i < 24 ? 0 : i < 50 ? 1 : 2,
          i < 24 ? 41 : i < 50 ? 39 : 4,
          i < 50 ? 74 : 197,
          0.4 + Math.random() * (i < 24 ? 2 : 0.68),
          time,
        )
    },
    update(t, h) {
      mat.uniforms.time.value = t
      mat.uniforms.scale.value = h
      for (let a of [pos, vel, life]) a.needsUpdate = true
    },
    reset() {
      life.array.fill(0)
    },
  }
}
