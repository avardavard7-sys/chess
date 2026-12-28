import * as T from 'three'
import { random, clamp } from './road.js'
export function canvas(w, h, draw) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  draw(a.getContext('2d'), w, h)
  const m = new T.CanvasTexture(a)
  m.colorSpace = T.SRGBColorSpace
  return m
}
export function noise() {
  let rnd = random(42)
  let m = canvas(512, 512, (c, w, h) => {
    let img = c.createImageData(w, h),
      p = img.data
    for (let i = 0; i < p.length; i += 4) {
      p[i] = rnd() * 255
      p[i + 3] = 255
    }
    for (let n = 4; n <= 256; n *= 2) {
      let a = Float32Array.from({ length: n * n }, rnd),
        v = (i, j) => a[(i % n) + (j % n) * n],
        b = (x, y, t) => x + (y - x) * t
      for (let i = 0; i < w * h; i++) {
        let x = ((i % w) * n) / w,
          y = ((i >> 9) * n) / h,
          u = x | 0,
          j = y | 0,
          dx = x - u,
          dy = y - j
        let f = b(b(v(u, j), v(u + 1, j), dx), b(v(u, j + 1), v(u + 1, j + 1), dx), dy)
        p[i * 4 + 1] += f * 105 * Math.pow(4 / n, 0.63)
        if (n >= 32) p[i * 4 + 2] += f * 58
      }
    }
    c.putImageData(img, 0, 0)
  })
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.colorSpace = T.NoColorSpace
  return m
}
export function sky(night, r, grain) {
  let rnd = random(333),
    g = grain.image.getContext('2d').getImageData(0, 0, 512, 512).data
  let map = canvas(3072, 1536, (c, w, h) => {
    let grad = c.createLinearGradient(0, 240, 0, 920)
    let colors = night
      ? ['#02051b', '#0d183d', '#253966', '#6179a0', '#302d39']
      : r
        ? ['#1f2537', '#434558', '#957164', '#ffca8c', '#473536']
        : ['#213655', '#506c93', '#b49a94', '#ffddab', '#614937']
    ;[0, 0.44, 0.65, 0.778, 1].forEach((u, i) => grad.addColorStop(u, colors[i]))
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    let x = w * 0.785,
      y = night ? 614 : 713
    function glow(a, b, r, stops) {
      let l = c.createRadialGradient(a, b, 0, a, b, r)
      stops.forEach(([t, v]) => l.addColorStop(t, v))
      c.fillStyle = l
      c.fillRect(a - r, b - r, r * 2, r * 2)
    }
    glow(x, y, night ? 290 : 560, [
      [0, night ? '#bfeaff' : '#ffffea'],
      [0.12, night ? '#7cadf17a' : '#ffdc9adb'],
      [0.45, night ? '#5281de30' : '#ffb76864'],
      [1, '#ff984000'],
    ])
    if (night)
      for (let i = 0; i < 3900; i++) {
        c.globalAlpha = rnd()
        c.fillStyle = '#fff'
        c.fillRect(rnd() * w, rnd() * 710, 1.4, 1.35)
      }
    c.globalAlpha = 1
    let img = c.getImageData(0, 260, w, 500),
      p = img.data
    for (let j = 0; j < 500; j++)
      for (let i = 0; i < w; i++) {
        let k = 4 * (i + j * w),
          t = j / 500,
          a = 4 * ((Math.floor(i / 3) & 511) + 512 * (Math.floor((10 / (1.055 - t)) * 4) & 511)),
          b = 4 * ((i & 511) + 512 * ((j * 2) & 511))
        let f = (g[a + 1] * 0.84 + g[b + 1] * 0.31 + g[b + 2] * 0.14 - 140) * 0.018
        let s = clamp(f + (r ? 0.47 : 0.23) - 1.05 * Math.pow(t, 9), 0, 1) * Math.min(1, t * 6) * 0.85
        let warm = clamp(1 - Math.abs(i - x) / 335, 0, 1) * t * t
        for (let l = 0; l < 3; l++)
          p[k + l] =
            p[k + l] * (1 - s) +
            s *
              ((night ? [11, 22, 43] : [52, 58, 73])[l] +
                (night ? 12 : [131, 78, 29][l]) * warm +
                g[a + 2] * 0.16)
      }
    c.putImageData(img, 0, 260)
    glow(x, y, night ? 81 : 117, [
      [0, '#ffffff'],
      [0.139, night ? '#deffff' : '#ffffdd'],
      [0.152, night ? '#bcdbff6a' : '#ffec9ec0'],
      [1, '#ffd78c00'],
    ])
    for (let l = 0; l < 4; l++) {
      let s = 0
      c.fillStyle = (
        night
          ? ['#435578', '#33466a', '#223552', '#172338']
          : ['#b49b90', '#8f8280', '#736b68', '#4e5156']
      )[l]
      for (let i = 0; i < w; i++) {
        s = 0.96 * s + (rnd() - 0.5) * 5.8
        let peak = Math.abs(
          Math.sin(i * 0.011 + l) * 0.49 +
            Math.sin(i * 0.023 + l * 4) * 0.24 +
            0.24 * Math.sin(i * 0.006) +
            Math.sin(0.095 * i) * 0.027,
        )
        let top = 740 + l * 14 - (r ? 139 : 66) * peak * Math.min(1, 0.19 + Math.abs(x - i) / 160) + s
        c.fillRect(i, top, 1, 160)
      }
    }
    // The distant haze fades into the fog colour used for the terrain.
    let band = c.createLinearGradient(0, 691, 0, 774),
      tone = night ? '41,57,89' : r ? '181,152,132' : '199,173,148'
    for (let [f, a] of [
      [0, 0],
      [0.54, 0.31],
      [0.92, 0.97],
      [1, 1],
    ])
      band.addColorStop(f, 'rgba(' + tone + ',' + a + ')')
    c.fillStyle = band
    c.fillRect(0, 691, w, h - 691)
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}
export function trees() {
  let rnd = random(198)
  return canvas(2048, 768, (c, w, h) => {
    function line(x, y, a, b, s, col) {
      c.lineWidth = s
      c.strokeStyle = col
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(a, b)
      c.stroke()
    }
    for (let j = 0; j < 4; j++) {
      c.save()
      c.translate(256 + j * 512, 767)
      if (j === 0) {
        line(0, 0, 0, -750, 11, '#3a2b21')
        for (let i = 0; i < 320; i++) {
          let y = -752 + rnd() * 643,
            k = (y + 773) / 685,
            dx = (rnd() - 0.5) * 432 * k ** 0.73
          line(0, y, dx, y + abs(dx) * 0.38, 4, '#29251c')
          for (let b = 0; b < 92; b++) {
            let t = rnd(),
              x = dx * t,
              h = y + abs(x) * 0.4 + rnd() * 44 - 25
            line(
              x,
              h,
              x + dx * 0.085,
              h + 6 + rnd() * 22,
              3 + rnd() * 6,
              ['#202523', '#2c3321', '#545437', '#3d4326'][(rnd() * 4) | 0],
            )
          }
        }
      } else if (j < 3) {
        function branch(x, y, a, l, d) {
          let X = x + Math.sin(a) * l,
            Y = y - Math.cos(a) * l
          line(x, y, X, Y, d * d * 0.61, j === 2 ? '#cbbcab' : '#443321')
          if (d > 1)
            for (let k of [-1, 0, 1])
              branch(X, Y, a + k * (0.21 + rnd() * 0.62), l * (0.52 + rnd() * 0.23), d - 1)
          else
            for (let i = 0; i < 74; i++) {
              let v = rnd() * 6.28,
                t = rnd() * 46
              c.fillStyle = (
                j === 2
                  ? ['#9b6126', '#b98034', '#e4b24e', '#744226']
                  : ['#71391b', '#963919', '#dc7020', '#f2a736']
              )[(rnd() * 4) | 0]
              c.fillRect(X + t * Math.sin(v), Y + t * Math.cos(v), 3 + rnd() * 6, 4 + rnd() * 7)
            }
        }
        branch(0, 0, 0, 238, 6)
      } else
        for (let i = 0; i < 154; i++) {
          let x = rnd() * 332 - 166,
            l = (0.26 + rnd() * 0.7) * (1 - Math.abs(x) * 0.003)
          let X = x * 1.34 + rnd() * 60 - 30,
            Y = -l * 650
          line(x, 0, X, Y, 3 + rnd() * 4, rnd() > 0.36 ? '#aa8342' : '#74512b')
          line(X, Y, X + 2, Y - 21, 3, '#efd687')
        }
      c.restore()
    }
    function abs(x) {
      return Math.abs(x)
    }
  })
}
export const vertexShader = `attribute vec2 track;
 varying vec3 P; varying vec2 U;
 void main(){P=position;U=track;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`
export const fragmentShader = `uniform sampler2D grain;
uniform float wet,night,edge,race,clock;uniform sampler2D rut;
uniform vec3 vehicle,fogTint;
uniform vec2 gate;
varying vec3 P; varying vec2 U;
void main(){
 vec2 uv=P.xz;
 vec3 a=texture2D(grain,uv*.053).rgb;
 vec3 b=texture2D(grain,uv*.346).rgb;
 vec3 c=texture2D(grain,uv*.012).rgb;
 vec3 eye=cameraPosition-P;
 float dist=length(eye);
 vec3 V=normalize(eye);
 float u=abs(U.x),d=-P.z;
 float grit=(b.r-.5)*.32+(b.b-.45)*.58+(a.g-.45)*.3;
 float stripe=abs(fract(d/9.)-.5);
 float seam=smoothstep(edge-.17,edge+.37,u+grit*.8);
 float water=(1.-race)*(1.-smoothstep(.948,1.,U.y));
 float path=(1.-race)*(1.-smoothstep(2.75,3.35,abs(mod(d-132.-28.*sin(U.x*.009),384.)-192.)+grit));
 vec4 detail=texture2D(rut,vec2(U.x,d)*.106);
 vec3 color=mix(vec3(.44,.305,.135),vec3(.275,.236,.19),race);
 color=mix(color,vec3(.24,.225,.16),smoothstep(.42,.74,c.g))*(1.+grit+.41*(c.b-.45));
 color=mix(color,vec3(.574,.427,.26)*(1.+grit),path);
 float wave=texture2D(grain,P.xz*vec2(.03,.39)+vec2(.03*clock,.051*clock)).b;
 color=mix(color,mix(vec3(.219,.297,.346),vec3(.58,.716,.783),wave*.81),water);
 float mark=(1.-smoothstep(.06,.095,u))*smoothstep(.284,.304,stripe)+(1.-smoothstep(.052,.085,abs(u-edge+.32)))*.74;
 float rough=clamp(.28+a.b*.43+grit*.42-.18*wet,.04,.87);
 float pools=smoothstep(.438,.57,a.g*.52+c.g*.49+grit*.25);
 rough=clamp(rough+.11*detail.r-.41*pools*wet,.045,.97);
 vec3 road=vec3(.236,.228,.229)*(1.+grit+.21*a.b);
 road*=1.-.175*(1.-smoothstep(.13,.39,abs(abs(u-edge*.48)-.76)));
 road+=vec3(.55,.526,.451)*mark*(.67+grit);
 road*=1.-detail.r*.75;
 road*=1.-.37*pools*wet;
 color=mix(road,color,seam);
 color*=mix(1.,.26,night)*(.93+.18*smoothstep(.31,.59,c.g));
 vec3 N=normalize(vec3((b.b-.45)*.09+(a.r-.5)*.021,1.,grit*.21));
 N=normalize(N+vec3(detail.g-.5,0.,detail.b-.5)*.87*(1.-seam));
 float fres=pow(1.-max(0.,dot(V,N)),3.);
 float glaze=mix(.48,.84,wet)+.31*pools;
 float spec=mix(glaze*(1.-rough),water*.38,seam);
 float sky=pow(max(0.,dot(reflect(-V,N),normalize(vec3(.21,.104,-1.)))),42.);
 color+=spec*(.19+.73*fres)*mix(vec3(.385,.424,.51)+vec3(.75,.41,.19)*sky,vec3(.101,.18,.337)+vec3(.44,.58,.73)*sky,night);
 vec2 rel=vec2(P.x-vehicle.x,d-vehicle.y);
 rel=mat2(cos(vehicle.z),sin(vehicle.z),-sin(vehicle.z),cos(vehicle.z))*rel;
 float ahead=max(0.,rel.y);
 float light=exp(-abs(abs(rel.x)-.93)*1.36/(1.+ahead*.16))*smoothstep(.93,3.,ahead)*(1.-smoothstep(7.,39.,ahead));
 color+=vec3(1.,.82,.51)*light*(.37+.61*night);
 float back=exp(-abs(abs(rel.x)-.76)*3.7/(1.+abs(rel.y)*.14)-abs(rel.y+2.6)*.5);
 color+=vec3(1.1,.045,.011)*back*(.41+spec);
 float post=abs(fract((d)/32.)-.5)*32.;
 color+=vec3(.49,.275,.088)*exp(-post*.26-abs(U.x+5.)*.63)*(night+.28)*(1.-race);
 float gd=d<300.?700.:abs(mod(d+300.,600.)-300.);
 color+=race*vec3(.07,.62,.74)*exp(-gd*.23)*spec;
 color+=race*vec3(.91,.16,.31)*exp(-abs(gd-6.)*.51-abs(u-5.5)*1.17);
 float shade=clamp((a.g*.68+c.g*.32)*1.1+.04,.31,.94);
 color*=mix(.94,shade+.18,seam*(1.-water));
 color*=1.-.24*exp(-abs(u-edge-1.37)*1.23);
 color+=vec3(.11,.07,.03)*wet*(grit+.16);
 float far=1.-exp(-dist*dist*mix(.000054,.000026,race));
 gl_FragColor=vec4(pow(max(vec3(.001),mix(color,fogTint,far)),vec3(2.2)),1.);
 #include <colorspace_fragment>
}`
