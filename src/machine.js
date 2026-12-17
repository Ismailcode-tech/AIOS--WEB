// The interior uses one draw call per rigid assembly. Local axes run along the
// board, with positive Z pointing out of its component side.
import { Matrix4, Euler, Vector3 } from 'three'
const scene = document.querySelector('#machine'),
  canvas = scene.querySelector('canvas')
const gl = canvas.getContext('webgl', {
  alpha: false,
  depth: true,
  antialias: true,
  powerPreference: 'high-performance',
})
if (gl) {
  try {
    start()
  } catch (e) {
    canvas.hidden = true
    console.error(e)
  }
} else canvas.hidden = true
canvas.addEventListener('webglcontextlost', () => {
  canvas.hidden = true
  window.hardware = null
})
function start() {
  const vs = `
precision highp float;
attribute vec3 pos,norm;
attribute vec2 uv;
attribute vec4 surface;
uniform mat4 projection,view,model;
varying vec3 p,n,world;
varying vec2 tex;
varying vec4 mat;
void main(){
  vec4 point=model*vec4(pos,1.);
  vec4 q=view*point;
  gl_Position=projection*q;
  world=point.xyz; p=q.xyz;
  n=mat3(view)*mat3(model)*norm;
  tex=uv;mat=surface;
}`
  const fs = `
precision highp float;
varying vec3 p,n,world;
varying vec2 tex;
varying vec4 mat;
uniform sampler2D print;
uniform float elapsed;
uniform float heat;
float boxLight(vec3 r,vec3 up, float width){
 float d=abs(dot(r,up));
 return 1.-smoothstep(0.,width,d);
}
void main(){
 vec3 N=normalize(n);
 vec3 eye=normalize(-p);
 if(dot(N,eye)<-.001)N=-N;
 vec3 R=reflect(-eye,N);
 float fres=pow(1.-abs(dot(N,eye)),3.);
 vec3 c=mat.rgb;
 float spec=mat.w;
 float shine=0.;
 if(spec<0.){
    vec3 m=texture2D(print,tex).rgb;
    if(spec< -1.5){ c*=m; spec=.73; }
    else {
     c*=.65+m.g*.75;
     c+=vec3(.115,.075,.04)*m.r;
     spec=.18+m.g*.54;
     shine=m.b;
    }
 }
 vec3 sun=normalize(vec3(-.55,.85,.28));
 vec3 key=vec3(.80,.914,1.0);
 vec3 warm=vec3(1.,.415,.125);
 float diffuse=.27+.86*max(0.,dot(N,sun))+.17*max(0.,dot(N,-sun));
 float stripe=boxLight(R,normalize(vec3(1.,.13,.47)),.14);
 float stripe2=boxLight(R,normalize(vec3(-.11,1.,-.16)),.33);
 float edge=pow(max(0.,dot(R,normalize(vec3(.04,.31,-.95)))),9.);
 float edge2=pow(max(0.,dot(R,normalize(vec3(-.75,.3,-.55)))),13.);
 float grad=.65+.35*sin(world.y*1.85+world.x*.75+world.z*1.4);
 vec3 reflection=key*(.11+.22*max(0.,R.y)+stripe*.75+stripe2*.32+edge*1.35)+warm*(edge2*.83+.26*pow(max(0.,-R.y),6.));
 vec3 base=c*diffuse*key+reflection*mix(vec3(.44),c,.65)*spec*grad;
 base+=key*fres*(.16+.27*spec);
 vec3 lightPos=vec3(mod(world.z+7.,12.)-6.,world.y+2.85,abs(world.x)-3.8);
 float spill=2.5/(1.+dot(lightPos,lightPos));
 base+=warm*spill*(spec*.27+.04+max(0.,-N.y)*.4);
 if(spec>1.5)base=c*(.9+.13*sin(elapsed*1.8+world.z*1.3));
 base+=shine*warm*1.23;
 // Grazing highlights from two long ceiling strips and the copper backplane
 float rim=pow(max(0.,dot(R,normalize(vec3(.25,.84,.47)))),15.);
 base+=vec3(.63,.82,1.)*rim*spec*.76;
 float glint=pow(max(0.,dot(R,normalize(vec3(-.45,.21,.82)))),18.);
 base+=vec3(1.,.57,.24)*glint*spec*.55;
 if(mat.w< -1.5)base*=.86+.18*sin(tex.y*9.);
 float z=-p.z;
 float fog=smoothstep(4.85,17.25,z);
 vec3 air=vec3(.114,.168,.214);
 float shaft=pow(max(0.,dot(eye,normalize(vec3(-.05,-.25,1.)))),17.);
 air+=vec3(.13,.19,.25)*shaft;
 air+=vec3(.31,.112,.044)*max(0.,eye.y*.96+.14);
 air=mix(air,vec3(.15,.215,.265),smoothstep(12.,18.,z));
 base=mix(base,air,fog);
 
 base+=vec3(.74,.12,.03)*heat*.19;
 // Warm light spilling across the surface next to each recessed bus.
 float railDist=abs(abs(world.x)-4.72);
 float rail=max(0.,1.-abs(abs(world.y)-4.0)*1.42);
 base+=vec3(.63,.165,.034)*exp(-railDist*11.)*rail;
 vec3 ray=normalize(vec3(1.06,.72,1.));
 float bloom=pow(dot(abs(eye),ray),122.);
 base+=vec3(.28,.098,.013)*bloom;
 
 // Soft pools of light around the bright metal guide rails
 float falloff=smoothstep(0.,5.,z);
 float haze=pow(max(0.,dot(eye,normalize(vec3(.65,-.49,1.)))),14.);
 float haze2=pow(max(0.,dot(eye,normalize(vec3(-.58,.28,1.)))),26.);
 base+=falloff*(haze*vec3(.107,.154,.192)+haze2*vec3(.138,.064,.026));
 base=mix(base,vec3(.15,.215,.265),smoothstep(12.,17.,z));
 
 base=mix(base,vec3(.062,.089,.112),.5*(1.-smoothstep(0.,3.,z)));
 
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 gl_FragColor=vec4(base+.017*(grain-.5),1.);
}`
  function compile(fragment) {
    const program = gl.createProgram()
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, code)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(program, sh)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.enable(gl.DEPTH_TEST)
    const loc = {}
    for (const v of ['projection', 'model', 'view', 'elapsed', 'heat'])
      loc[v] = gl.getUniformLocation(program, v)
    const attrs = ['pos', 'norm', 'uv', 'surface'].map((k) => gl.getAttribLocation(program, k))
    return { program, loc, attrs }
  }
  const full = compile(fs)
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const software = ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  const draft = software
    ? compile(`
precision mediump float;
varying vec3 p,n,world;
varying vec2 tex;
varying vec4 mat;
uniform float heat;
void main(){
  vec3 eye=normalize(-p);
  vec3 c=mat.rgb;
  float gloss=abs(mat.w);
  float slope=abs(dot(eye,n));
  vec3 base=c*(.25+.58*abs(dot(n,vec3(-.4,.8,.35))))*vec3(.78,.91,1.);
  base+=vec3(.08,.12,.17)*gloss*(1.-slope);
  if(mat.w>1.5)base=c;
  if(mat.w< -1.5)base=c*.69;
  base+=vec3(.16,.14,.15)*max(0.,.9-slope);
  base+=heat*vec3(.07,.025,0.);
  gl_FragColor=vec4(mix(base,vec3(.15,.215,.265),smoothstep(4.,15.,-p.z)),1.);
}`)
    : full
  let { program, loc, attrs } = full

  const pi = Math.PI,
    tau = pi * 2,
    sin = Math.sin,
    cos = Math.cos
  let seed = 9825
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const times = (n, f) => {
    for (let i = 0; i < n; i++) f(i)
  }
  const matrix = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
    new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  function graphics() {
    const tex = document.createElement('canvas')
    tex.width = tex.height = 2048
    const g = tex.getContext('2d')
    g.fillStyle = '#130900'
    g.fillRect(0, 0, 2048, 2048)
    // Photolithography, plated through-holes and silkscreen.
    times(270, (i) => {
      const x = rand() * 2048,
        y = rand() * 1024,
        d = 40 + rand() * 150
      g.save()
      g.translate(x, y)
      g.rotate((Math.floor(rand() * 4) * pi) / 2)
      g.strokeStyle = rand() > 0.32 ? '#533200' : '#9c6500'
      g.lineWidth = 1.45
      times(3 + rand() * 6, (j) => {
        g.beginPath()
        const v = 6 * j
        g.moveTo(0, v)
        g.lineTo(d * 0.5 - v * 0.42, v)
        g.lineTo(d - v * 0.42, d * 0.5 + v)
        g.lineTo(d * 1.65, d * 0.5 + v)
        g.stroke()
        g.fillStyle = '#aa7e00'
        g.beginPath()
        g.arc(0, v, 2, 0, tau)
        g.fill()
      })
      g.restore()
    })
    times(1500, (i) => {
      const x = Math.floor(rand() * 128) * 16,
        y = Math.floor(rand() * 64) * 16
      g.fillStyle = i % 16 === 0 ? '#fffd86' : '#b78800'
      g.fillRect(x, y, 4, 4)
      g.fillStyle = '#0f0900'
      g.fillRect(x + 1, y + 1, 2, 2)
      if (i % 11 === 0) {
        g.font = '9px monospace'
        g.fillStyle = '#e9d200'
        g.fillText('C' + i, x + 6, y)
      }
    })
    g.fillStyle = '#eeeff3'
    g.fillRect(0, 1024, 2048, 1024)
    times(3200, () => {
      g.fillStyle = 'rgba(10,17,25,' + rand() * 0.1 + ')'
      g.fillRect(0, 1024 + rand() * 1024, 2048, 0.45)
    })
    g.fillStyle = '#3a3c41'
    g.textAlign = 'center'
    g.font = 'bold 153px Arial'
    g.fillText('AIOS', 512, 1490)
    g.font = '38px monospace'
    g.fillText('C O M P U T E', 512, 1560)
    g.font = '30px monospace'
    g.fillText('LGA   /   001    •    64-BIT', 512, 1830)
    g.textAlign = 'left'
    g.font = 'bold 120px Arial'
    g.fillText('DDR5', 1125, 1390)
    g.font = '42px monospace'
    g.fillText('RDIMM   5600   ECC', 1125, 1490)
    times(92, (i) => g.fillRect(1125 + i * 8, 1560, rand() * 7 + 1, 112))
    g.fillText('128G  /  PC5-5600', 1125, 1760)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  }
  graphics()
  const zinc = [0.46, 0.49, 0.54, 0.81],
    al = [0.61, 0.63, 0.68, 0.95],
    edge = [0.25, 0.295, 0.36, 0.76],
    dark = [0.085, 0.094, 0.126, 0.33],
    ink = [0.036, 0.042, 0.06, 0.13],
    black = [0.012, 0.018, 0.028, 0.05],
    carbon = [0.15, 0.17, 0.22, 0.42],
    gold = [0.91, 0.51, 0.14, 0.6],
    copper = [0.79, 0.29, 0.082, 0.77],
    led = [1, 0.355, 0.045, 2],
    white = [1, 0.91, 0.66, 2],
    board = [0.046, 0.081, 0.1, -1],
    die = [0.09, 0.14, 0.18, 0.46]
  let xyz = [],
    ids = [],
    origin = matrix()
  const point = new Vector3(),
    normal = new Vector3(),
    pointB = new Vector3(),
    pointC = new Vector3()
  function vertex(pt, n, m, u, v) {
    point.set(...pt).applyMatrix4(origin)
    xyz.push(point.x, point.y, point.z, n.x, n.y, n.z, u, v, ...m)
  }
  function face(a, b, c, d, m, uv = [0, 0, 1, 0.5]) {
    const i = xyz.length / 12
    normal
      .set(...b)
      .sub(pointB.set(...a))
      .cross(pointC.set(...c).sub(pointB))
      .transformDirection(origin)
    const [x, y, U, V] = uv
    vertex(a, normal, m, x, V)
    vertex(b, normal, m, U, V)
    vertex(c, normal, m, U, y)
    vertex(d, normal, m, x, y)
    ids.push(i, i + 1, i + 2, i + 2, i + 3, i)
  }
  function box(x, y, z, w, h, t, m, bevel = 0, side = m) {
    const z0 = z - t / 2,
      z1 = z + t / 2
    function loop(delta, Z) {
      const X = w * 0.5 - delta,
        Y = h * 0.5 - delta
      return [
        [x - X, y - Y, Z],
        [x + X, y - Y, Z],
        [x + X, y + Y, Z],
        [x - X, y + Y, Z],
      ]
    }
    const f = loop(0, z0),
      g = loop(0, z1 - bevel)
    times(4, (i) => {
      let j = (i + 1) % 4
      face(f[i], f[j], g[j], g[i], side)
    })
    face(...f, side)
    if (bevel) {
      const l = loop(bevel, z1)
      times(4, (i) => {
        let j = (i + 1) % 4
        face(g[i], g[j], l[j], l[i], edge)
      })
      face(...l, m)
    } else face(...g, m)
  }
  function plate(x, y, z, w, h, m, uv) {
    face(
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      m,
      uv,
    )
  }
  function ring(x, y, z, r, inner, h, m, n = 28, side = m) {
    const xy = (a, d, Z) => [x + cos(a) * d, y + sin(a) * d, Z]
    times(n, (i) => {
      const a = (i * tau) / n,
        b = ((i + 1) * tau) / n
      const p = xy(a, r, z + h),
        q = xy(b, r, z + h),
        s = xy(b, inner, z + h),
        t = xy(a, inner, z + h)
      face(p, q, s, t, m)
      if (h) face(xy(a, r, z), xy(b, r, z), q, p, side)
      if (h && inner) face(t, s, xy(b, inner, z), xy(a, inner, z), side)
    })
  }
  function within(transform, fn) {
    const before = origin
    origin = before.clone().multiply(transform)
    fn()
    origin = before
  }

  function build(fn) {
    xyz = []
    ids = []
    fn()
    const v = gl.createBuffer(),
      i = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, v)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(xyz), gl.STATIC_DRAW)
    if (xyz.length / 12 > 65535) throw Error('oversize mesh')
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ids), gl.STATIC_DRAW)
    const count = ids.length
    xyz = []
    ids = []
    return { v, i, count }
  }
  function draw(mesh, matrix) {
    gl.uniformMatrix4fv(loc.model, false, matrix.elements)
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.v)
    let offset = 0
    ;[3, 3, 2, 4].forEach((sz, i) => {
      if (attrs[i] >= 0) {
        gl.enableVertexAttribArray(attrs[i])
        gl.vertexAttribPointer(attrs[i], sz, gl.FLOAT, false, 48, offset)
      }
      offset += sz * 4
    })
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.i)
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0)
  }
  function screw(x, y, z, r = 0.046) {
    ring(x, y, z, r, r * 0.5, 0.016, zinc, 10, dark)
    ring(x, y, z, r * 0.5, 0, 0.012, ink, 6)
  }
  function chip(x, y, z, w, h) {
    plate(x, y, z + 0.001, w + 0.09, h + 0.09, black)
    box(x, y, z + 0.05, w, h, 0.1, dark, 0.018, ink)
    plate(x, y, z + 0.1 + 0.001, w * 0.78, h * 0.7, ink)
  }
  function capacitor(x, y, z, size) {
    ring(x, y, z, size, 0, 0.44, zinc, 14, ink)
    ring(x, y, z + 0.438, size * 0.92, 0, 0.012, edge, 14)
    box(x, y, z + 0.452, size * 1.3, 0.016, 0.005, dark)
  }
  function sink(x, y, z, w, h, t, n) {
    box(x, y, z + 0.055, w, h, 0.11, dark, 0.025)
    times(n, (i) => {
      box(
        x - w / 2 + ((i + 0.5) * w) / n,
        y,
        z + t / 2,
        (w / n) * 0.42,
        h,
        t,
        i % 6 === 0 ? al : edge,
        0.012,
        carbon,
      )
    })
  }
  const cpu = build(() => {
    box(0, 0, 0, 2.18, 2.18, 0.095, board, 0.022, ink)
    box(0, 0, 0.061, 1.94, 1.94, 0.065, die, 0.02)
    box(0, 0, 0.12, 1.76, 1.76, 0.075, black)
    box(0, 0, 0.176, 1.65, 1.65, 0.13, zinc, 0.065)
    box(0, 0, 0.244, 1.46, 1.46, 0.055, al, 0.03)
    plate(0, 0, 0.273, 1.39, 1.39, [0.89, 0.92, 0.94, -2], [0.003, 0.503, 0.496, 0.997])
    times(4, (i) =>
      within(matrix(0, 0, 0, 0, 0, pi * 0.5 * i), () => {
        times(27, (j) => {
          const x = (j - 13) * 0.073
          box(x, 0.994, 0.068, 0.039, 0.093, 0.034, j % 5 === 0 ? zinc : gold)
          if (j > 1 && j < 25) {
            box(x, 0.867, 0.154, 0.047, 0.125, 0.055, ink)
            box(x, 0.867, 0.158, 0.041, 0.054, 0.061, zinc)
          }
        })
        times(18, (j) => box((j - 8.5) * 0.11, 1.03, -0.11, 0.042, 0.034, 0.16, gold))
      }),
    )
  })
  const dimm = build(() => {
    box(0, 0, 0, 5.4, 1.23, 0.075, board, 0.025, die)
    times(8, (j) => {
      let x = (j - 3.5) * 0.64
      chip(x, 0.061, 0.04, 0.55, 0.78)
      times(6, (k) => box(x + (k - 2.5) * 0.077, 0.506, 0.067, 0.044, 0.055, 0.04, zinc))
    })
    times(108, (i) => {
      if (i !== 51) box((i - 53.5) * 0.048, -0.546, 0.042, 0.039, 0.14, 0.02, gold)
    })
    plate(0.2, 0.066, 0.145, 1.7, 0.74, [0.44, 0.46, 0.46, -2], [0.503, 0.503, 0.998, 0.997])
    box(0, 0.607, 0.049, 5.16, 0.025, 0.026, al)
  })
  const fan = build(() => {
    times(13, (i) =>
      within(matrix(0, 0, 0, 0, 0, (i * tau) / 13), () => {
        const pt = (u, v) => [
          0.152 + u * 0.71,
          0.025 + 0.37 * u * u - v * (0.13 + u * 0.14),
          0.048 * v - 0.032 * u,
        ]
        times(6, (k) => {
          const a = k / 6,
            b = (k + 1) / 6
          face(pt(a, 1), pt(b, 1), pt(b, 0), pt(a, 0), carbon)
          const p = pt(a, 0),
            q = pt(b, 0)
          face(p, q, [q[0], q[1], q[2] - 0.027], [p[0], p[1], p[2] - 0.027], edge)
        })
      }),
    )
    ring(0, 0, 0, 0.27, 0, 0.083, edge, 42, dark)
    ring(0, 0, 0.084, 0.242, 0, 0.014, ink, 42)
    ring(0, 0, 0.098, 0.209, 0.193, 0.005, al, 42)
    ring(0, 0, 0.106, 0.11, 0, 0.007, carbon, 24)
    times(6, (i) => screw(0.155 * cos((i * pi) / 3), 0.155 * sin((i * pi) / 3), 0.099, 0.015))
  })
  const gpu = build(() => {
    box(0, 0, -0.16, 5.07, 2.41, 0.09, board, 0.03, carbon)
    sink(0, 0, -0.12, 4.86, 2.25, 0.28, 73)
    times(4, (i) => box(0, 1.116, -0.07 + i * 0.092, 4.5, 0.24, 0.072, copper, 0.021))
    box(0, 0, 0.25, 5, 2.41, 0.22, dark, 0.078, edge)
    times(13, (i) => box(0, (i - 6) * 0.108, 0.37, 0.098, 0.041, 0.028, black))
    for (const u of [-1, 1]) {
      times(11, (i) => box(-2.34 + u * 0.08, i * 0.1 - 0.49, 0.36, 0.051, 0.022, 0.019, zinc))
      times(12, (i) => box(-0.35 + i * 0.062, 0.962 * u, 0.36, 0.029, 0.152, 0.03, black))
    }
    for (const x of [-1.16, 1.16]) {
      ring(x, 0, 0.36, 1.1, 0, 0.018, black, 50)
      ring(x, 0, 0.372, 1.128, 0.961, 0.11, carbon, 56, ink)
      ring(x, 0, 0.473, 1.122, 1.1, 0.018, al, 60)
      ring(x, 0, 0.417, 0.966, 0.934, 0.033, copper, 56)
      for (const j of [-1, 1]) {
        screw(x + j * 0.92, 1.01, 0.36, 0.055)
        screw(x + j * 0.92, -1.01, 0.36, 0.055)
      }
    }
    for (const side of [-1, 1]) {
      box(0, 1.15 * side, 0.37, 4.76, 0.055, 0.058, zinc)
      box(0.56, 1.15 * side, 0.401, 2.44, 0.021, 0.021, led)
      box(2.375 * side, 0, 0.37, 0.112, 2.26, 0.109, edge, 0.03)
      times(16, (i) => box(2.382 * side, (i - 7.5) * 0.105, 0.43, 0.099, 0.045, 0.014, ink))
    }
    box(-0.55, -1.29, -0.16, 3.65, 0.21, 0.078, die)
    times(74, (i) => box(-2.31 + 0.048 * i, -1.3, -0.12, 0.039, 0.177, 0.02, gold))
  })
  const mother = build(() => {
    box(0, 0, -0.1, 9.8, 10, 0.2, board, 0, dark)
    for (const sign of [-1, 1]) {
      times(3, (i) => box(sign * (4.9 - i * 0.09), 0, 0.015, 0.055, 9.99, 0.04, i === 2 ? led : carbon))
      times(12, (i) => {
        const x = sign * (1.64 + 0.19 * Math.floor(i / 6))
        const y = (i % 6) * 0.252 - 3.45
        box(x, y, 0.082, 0.124, 0.184, 0.164, edge, 0.016, ink)
      })
      times(8, (i) => chip(sign * 3.65, i * 0.7 - 3.7, 0.002, 0.88, 0.52))
      times(7, (i) => capacitor(sign * 2.83, i * 0.371 - 2.93, 0, 0.156))
      times(4, (i) =>
        box(sign * (2.5 + i * 0.135), 2.12, 0.111, 0.077, 3.57, 0.22, i === 3 ? copper : ink, 0.018),
      )
      times(4, (i) => box(sign * (1.35 + i * 0.25), 2.56, 0.096, 0.189, 2.515, 0.192, edge, 0.033, dark))
      times(9, (i) => box(sign * (i * 0.32 + 0.4), -4.53, 0.081, 0.242, 0.26, 0.16, ink, 0.033))
      times(60, (i) => {
        const x = sign * (1.2 + rand() * 3.49),
          y = -4 + rand() * 8
        box(x, y, 0.06, 0.126, 0.065, 0.12, i % 11 === 0 ? led : rand() > 0.4 ? zinc : ink)
      })
    }
    sink(0, -0.03, 0, 3.62, 2.34, 0.78, 33)
    sink(0, -2.93, 0, 1.85, 1.66, 0.39, 23)
    times(8, (i) => capacitor((i - 3.5) * 0.41, -1.55, 0, 0.164))
    times(4, (i) => box((i - 1.5) * 0.49, 2.82, 0.215, 0.376, 2.84, 0.43, carbon, 0.066, ink))
  })
  const fins = build(() => {
    sink(0, 0, 0, 3.8, 4.6, 1.2, 33)
    for (let i of [-1, 1]) {
      box(0, i * 2.21, 1.21, 3.8, 0.091, 0.09, edge)
      box(0, i * 2.21, 1.261, 3.56, 0.019, 0.02, led)
    }
  })
  const screwCap = build(() => capacitor(0, 0, 0, 0.19))
  // A lighter mesh for software renders in motion. It shares the full scene's transforms.
  const basic = new Map()
  if (software) {
    basic.set(
      mother,
      build(() => {
        box(0, 0, -0.1, 9.8, 10, 0.2, dark)
        for (const side of [-1, 1]) {
          box(side * 4.7, 0, 0.02, 0.08, 10, 0.05, led)
          times(6, (i) => box(side * 3.65, i * 0.84 - 2.4, 0.09, 0.88, 0.6, 0.16, carbon))
          box(side * 2.1, 0, 0.2, 0.42, 7, 0.4, edge)
        }
        times(10, (i) => box(i * 0.37 - 1.67, 0, 0.4, 0.18, 3.6, 0.8, edge))
      }),
    )
    basic.set(
      fins,
      build(() => times(10, (i) => box(i * 0.38 - 1.7, 0, 0.57, 0.19, 4.6, 1.14, edge))),
    )
    basic.set(
      cpu,
      build(() => {
        box(0, 0, 0, 2.18, 2.18, 0.13, die)
        box(0, 0, 0.22, 1.72, 1.72, 0.23, al, 0.06)
      }),
    )
    basic.set(
      dimm,
      build(() => {
        box(0, 0, 0, 5.4, 1.23, 0.08, dark)
        times(8, (j) => box((j - 3.5) * 0.64, 0.06, 0.09, 0.56, 0.81, 0.12, ink))
        box(0, -0.57, 0.04, 5.2, 0.11, 0.02, gold)
        box(0.2, 0.06, 0.15, 1.7, 0.73, 0.02, edge)
      }),
    )
    basic.set(
      gpu,
      build(() => {
        box(0, 0, 0.13, 5, 2.41, 0.47, dark, 0.07)
        for (const dx of [-1.16, 1.16]) {
          ring(dx, 0, 0.37, 1.11, 0.97, 0.12, edge, 24)
          ring(dx, 0, 0.37, 0.94, 0, 0.04, black, 24)
        }
      }),
    )
    basic.set(
      fan,
      build(() =>
        times(10, (i) =>
          within(matrix(0, 0, 0, 0, 0, (i * tau) / 10), () =>
            face([0.15, 0.1, 0], [0.86, 0.34, 0], [0.86, 0.06, 0], [0.15, -0.1, 0], carbon),
          ),
        ),
      ),
    )
  }
  const objects = []
  function put(mesh, transform, options = {}) {
    objects.push({ mesh, transform, ...options })
  }
  for (let i = 0; i < 8; i++) {
    const z = -3 - i * 10
    put(mother, matrix(0, -3.92, z, -pi / 2))
    put(mother, matrix(0, 4.04, z, pi / 2, 0, pi))
    for (let j of [-1, 1]) {
      put(mother, matrix(j * 5.46, 0.25, z, 0, (-j * pi) / 2, pi / 2))
      if (i % 2 === 0) put(fins, matrix(j * 6.12, 2.45, z - 2.28, 0, (-j * pi) / 2, 0.34))
      else put(fins, matrix(j * 4.24, -3.67, z, -pi / 2, 0.12))
    }
  }
  const drifting = (mesh, x, y, z, rx, ry, rz, size = 1, id = 0) =>
    put(mesh, matrix(x, y, -z, rx, ry, rz), { size, drift: true, id })
  drifting(cpu, -4.07, 1.22, 5.13, -0.27, 0.32, 0.445, 0.797)
  drifting(gpu, 4.63, -1.86, 5.3, 0.24, -0.48, -0.46, 0.987, 1)
  drifting(dimm, 3.89, 1.89, 5.28, -0.43, -0.38, 0.52, 0.73, 2)
  drifting(dimm, -3.87, -2.07, 5.22, 0.32, 0.47, -0.36, 0.61, 3)
  drifting(cpu, 3.46, 1.38, 11.24, 0.07, -0.74, 0.43, 0.9, 4)
  drifting(dimm, -4.84, 2.49, 14.35, -0.47, 0.63, 0.53, 1.07, 5)
  drifting(gpu, -4.66, -2.25, 15.6, 0.58, 0.53, -0.54, 0.85, 6)
  drifting(cpu, 4.19, -2.36, 16.22, 0.41, -0.4, 0.25, 0.81, 7)
  drifting(dimm, 4.28, 2.23, 21.14, -0.24, -0.86, -0.27, 1.01, 8)
  drifting(gpu, 3.72, -1.57, 25.24, 0.12, -0.62, 0.64, 0.97, 9)
  drifting(cpu, -3.84, 1.89, 27.6, -0.41, 0.65, -0.21, 1.25, 10)
  drifting(cpu, 3.56, 1.27, 35.57, 0.09, -0.7, 0.39, 1.2, 11)
  drifting(gpu, -4.42, 1.96, 35.79, -0.35, 0.48, -0.34, 1.14, 12)
  drifting(dimm, 4.47, -2.39, 36.3, -0.5, 0.32, 0.63, 0.83, 13)
  drifting(dimm, -3.46, 2.73, 42.02, 0.5, 0.33, -0.09, 0.85, 14)
  drifting(gpu, 4.54, 1.98, 46.41, 0.4, -0.46, -0.46, 0.94, 15)
  drifting(cpu, -4.21, -2.11, 46.39, 0.28, 0.65, 0.34, 1.1, 16)
  drifting(dimm, 3.7, -1.55, 51.94, 0.31, -0.53, 0.27, 1.12, 17)
  for (let i = 0; i < 16; i++) {
    const side = rand() < 0.5 ? -1 : 1
    drifting(
      screwCap,
      side * (rand() * 1.1 + 3.41),
      (rand() - 0.5) * 6,
      i * 2.92 + 6,
      0.4 + rand() * 2,
      rand() * 3,
      rand() * 2,
      0.24 + rand() * 0.27,
      i + 27,
    )
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pause = document.querySelector('.motion'),
    load = document.querySelector('#load')
  let target = 0,
    run = pause.getAttribute('aria-label') === 'Pause animation',
    watch = 0,
    pointerX = 0,
    pointerY = 0,
    px = 0,
    py = 0,
    last = 0,
    time = 0,
    painted = -1
  if (software) canvas.style.transition = 'transform .65s ease-out'
  let aspect = 1,
    portrait = 0,
    quick = false,
    settle,
    quality = null,
    projection
  function resize() {
    const w = scene.offsetWidth,
      h = scene.offsetHeight,
      dpi = Math.min(1.33, window.devicePixelRatio, (software ? 1400 : 2250) / Math.max(w, h))
    canvas.width = Math.round(w * dpi)
    canvas.height = Math.round(h * dpi)
    quality = null
    quick = false
    gl.viewport(0, 0, canvas.width, canvas.height)
    aspect = w / h
    portrait = Math.min(1, Math.max(0, (1.23 - aspect) * 1.6))
    const fov = Math.min(0.72, Math.max(0.6, 1.045 / aspect)) + portrait * 0.115
    const p = new Matrix4().makePerspective(
      -fov * aspect * 0.08,
      fov * aspect * 0.08,
      fov * 0.08,
      -fov * 0.08,
      0.08,
      26,
    )
    projection = p
    painted = -1
    request()
  }
  function request() {
    if (!watch && !document.hidden) watch = requestAnimationFrame(render)
  }
  function render(now) {
    watch = 0
    const dt = Math.min(0.1, (now - last) / 1e3)
    last = now
    const animate = run && (!reduced.matches || pause.getAttribute('aria-label') === 'Pause animation')
    if (animate) {
      const f = software ? 0.62 : 1 - Math.exp(-dt * 4)
      px += (pointerX - px) * f
      py += (pointerY - py) * f
      time += dt
    }
    if (canvas.hidden) return
    const p = target,
      t = time
    if (software && painted === p && Math.abs(px - pointerX) + Math.abs(py - pointerY) < 0.05) return
    if (quick !== quality) {
      quality = quick
      ;({ program, loc, attrs } = quick ? draft : full)
      gl.useProgram(program)
      gl.uniformMatrix4fv(loc.projection, false, projection.elements)
      const dpi = Math.min(
        1.33,
        window.devicePixelRatio,
        (quick ? 550 : software ? 1400 : 2250) / Math.max(scene.offsetWidth, scene.offsetHeight),
      )
      canvas.width = Math.round(scene.offsetWidth * dpi)
      canvas.height = Math.round(scene.offsetHeight * dpi)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    const x = 0.46 * sin(p * 3.4) + 0.107 * sin(t * 0.27) + px * 0.19
    const y = 0.25 * sin(p * 4.6) + 0.083 * sin(t * 0.37) + py * 0.13
    const roll = 0.046 * cos(p * 3.4) + 0.09 * sin(p * tau) + 0.022 * sin(t * 0.34) + 0.015 * px
    const z = -p * 10.3
    const camera = matrix(
      x,
      y,
      z,
      0.038 * sin(p * 3.7) + py * 0.016,
      -0.054 * sin(p * 4.1) + px * 0.025,
      roll,
    )
    gl.uniformMatrix4fv(loc.view, false, camera.invert().elements)
    gl.uniform1f(loc.elapsed, time)
    gl.uniform1f(
      loc.heat,
      Math.max(0, 1 - Math.abs(p - 3)) * (0.37 + Math.max(0, Number(load.value) - 20) * 0.066),
    )
    gl.clearColor(0.15, 0.215, 0.265, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    for (const o of objects) {
      let m = o.transform
      const depth = z - m.elements[14]
      if (depth < -4 || depth > 20) continue
      if (o.drift) {
        const a = t * 0.27 + o.id * 3.3 + p * 0.66
        m = m.clone()
        const compressed = Math.min(1.05, aspect * 0.69) - portrait * 0.026
        m.elements[12] *= compressed
        m.elements[12] += 0.102 * sin(a * 1.8)
        m.elements[13] += 0.093 * sin(a * 1.26) + portrait * 1.24 * Math.sign(m.elements[13])
        m.multiply(matrix(0, 0, 0, 0.063 * sin(a), 0.093 * cos(a), 0.052 * sin(a * 1.4)))
        m.scale(new Vector3().setScalar(o.size * (1 - portrait * 0.42)))
      }
      draw(quick ? basic.get(o.mesh) || o.mesh : o.mesh, m)
      if (o.mesh === gpu)
        for (const dx of [-1.16, 1.16])
          draw(quick ? basic.get(fan) : fan, m.clone().multiply(matrix(dx, 0, 0.438, 0, 0, -t * 0.85)))
    }
    painted = p
    if (!software && animate) request()
  }
  window.hardware = {
    set(p) {
      if (software && target !== p && painted >= 0 && run && !reduced.matches) {
        quick = true
        clearTimeout(settle)
        settle = setTimeout(() => {
          quick = false
          painted = -1
          request()
        }, 380)
      }
      target = p
      request()
    },
    warm() {
      if (!software && target > 2.4 && target < 3.55) {
        painted = -1
        request()
      }
    },
  }
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !run || reduced.matches) return
    if (software) {
      canvas.style.transform =
        'scale(1.018) translate(' +
        0.72 * (e.clientX / innerWidth - 0.5) +
        '%,' +
        0.72 * (e.clientY / innerHeight - 0.5) +
        '%)'
      return
    }
    pointerX = (e.clientX * 2) / innerWidth - 1
    pointerY = 1 - (e.clientY * 2) / innerHeight
    request()
  })
  new MutationObserver(() => {
    run = pause.getAttribute('aria-label') === 'Pause animation'
    request()
  }).observe(pause, { attributes: true, attributeFilter: ['aria-label'] })
  reduced.addEventListener('change', request)
  document.addEventListener('visibilitychange', request)
  new ResizeObserver(resize).observe(scene)
  resize()
}
