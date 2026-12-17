// A periodic point field. Each sample follows a strand on the moving surface.
;(() => {
  const canvas = document.querySelector('#field'),
    glow = document.querySelector('#glow')
  const ctx = glow.getContext('2d'),
    art = canvas.parentNode
  const motion = document.querySelector('.motion')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !reduced.matches,
    visible = true,
    frame = 0
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  const vert = `
precision highp float;
attribute vec4 seed;
attribute vec3 spread;
attribute vec3 bird;
uniform float time,scale,spin,impulse,ratio,scroll,wide,warp,fold;
uniform vec2 mouse,tilt,place;
varying vec3 tint;
varying float coverage;
const float tau=6.2831853;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 wave(float a,float b,float w){
    float t=time*.25;
    float h=(a/tau-.5)*2.5;
    float u=b+3.8*h+.8*sin(h*4.-t)+.4*sin(b*2.+h*4.);
    float r=.205+.08*sin(h*6.-t*.55)+.04*sin(3.*b+h*5.)+w;
    float y=.114+.369*sin(h*3.18+.20+.13*sin(t))+.088*sin(5.8*h+1.12+.36*t);
    y+=.04*sin(h*8.+t)+.04*tilt.y;
    vec3 p=vec3(h, y+r*sin(u), r*1.85*cos(u)+.24*sin(h*6.-t));
    p.xy+=vec2(.07*sin(u*2.+t)*r+.04*tilt.x, .06*impulse*sin(h*6.+t));
    p.y=mix(p.y*.805+.098,p.y,wide);
    return p;
}
void main(){
 float t=time*.26;
 float b=seed.y*tau;
 float a=tau*fract(seed.x+time*.012*(1.+.3*sin(4.*b))+spin);
 float w=spread.z*.00075;
 vec3 p=wave(a,b,w);
 float haze=pow(seed.w,10.);
 float energy=max(warp,fold);
 if(scroll>2.5){
    vec2 pos=bird.xy;
    pos.x+=.018*sin(pos.y*7.+time)*pos.x;
    pos.y+=.03*sin(pos.x*4.+time*.79);
    p=vec3(pos*vec2(1./ratio,1.)*mix(min(.287,ratio*.92),min(.538,ratio*.39),wide)+place,bird.z);
    haze*=.42;
 }
 p+=spread*vec3(.00065+.235*haze)*vec3(1./ratio,1.,1.);
 vec2 q=p.xy;
 float depth=clamp(.48+p.z*.75,0.,1.);
 if(energy>.001){
   float rad=.14+1.65*fract(seed.x-time*.17-warp*.32);
   vec2 ray=vec2(cos(b+seed.z),sin(b+seed.z))*rad*vec2(1./ratio,1.);
   q=mix(q*(1.+energy*1.8),ray,energy);
   q=rot(energy*.26)*q;
 }
 vec2 delta=(q-mouse)*vec2(ratio,1.);
 float force=exp(-dot(delta,delta)*28.);
 q+=force*(delta*.56+vec2(-delta.y,delta.x)*.84)*vec2(1./ratio,1.);
 float band=.5+.5*sin(4.*b+.6*sin(7.*b)+.7);
 float fine=.55+.45*cos(41.*b);
 float hot=pow(seed.z,8.);
 float light=(.065+1.03*band*band)*(.17+.86*fine)*(.9+.37*depth)*(.75+hot*1.1);
 tint=mix(vec3(1.,.012,.34),vec3(1.,.29,.032),band*smoothstep(-.64,.51,depth-.28+q.x*.55));
 tint=mix(tint,vec3(1.,.81,.45),smoothstep(.63,1.27,depth+.17*hot));
 if(scroll>2.5){
   tint=mix(vec3(1.,.012,.27),vec3(1.,.68,.09),smoothstep(-.52,.86,bird.y));
   light*=.51;
 }
 tint*=light*(1.-.48*haze)*(1.+force);
 float size=(1.31+hot*.88+haze*.32)*(.89+.3*depth);
 if(seed.w>.983&&seed.z>.88){size*=1.38;tint+=vec3(.72,.38,.2);}
 if(scroll<.58){
    float lift=mix(.26,.31,wide);
    vec2 label=(q+vec2(0.,lift))*vec2(mix(1.47,3.6,wide),5.9);
    tint*=mix(1.,smoothstep(.42,1.4,length(label)),.83);
 }
 tint*=1.-.62*energy;
 coverage=(.17+min(.82,light)*.85)*(1.-.9*haze);
 gl_PointSize=max(1.,size*scale);
 gl_Position=vec4(q,0.,1.);
}`
  const frag = `
precision mediump float;
varying vec3 tint;
varying float coverage;
void main(){
  vec2 d=gl_PointCoord*2.-1.;
  float k=max(0.,1.-dot(d,d));
  gl_FragColor=vec4(tint*k,k*coverage);
}`
  function setup() {
    const prog = gl.createProgram()
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(prog, shader)
    }
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog))
    gl.useProgram(prog)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    let x = 42
    const rand = () => ((x = (Math.imul(x, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    const norm = () => (rand() + rand() + rand() + rand() - 2) * 1.732
    const data = new Float32Array(count * 7)
    for (let i = 0; i < count; i++) {
      const row = (i % 135) / 135
      data.set(
        [
          (((Math.floor(i / 135) * 317) % samples) + rand() * 0.27) / samples,
          row + rand() * 0.00005,
          rand(),
          rand(),
          norm(),
          norm(),
          norm(),
        ],
        i * 7,
      )
    }
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    for (const [name, n, start] of [
      ['seed', 4, 0],
      ['spread', 3, 16],
    ]) {
      const a = gl.getAttribLocation(prog, name)
      gl.enableVertexAttribArray(a)
      gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, start)
    }
    const coords = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, coords)
    const vtx = gl.getAttribLocation(prog, 'bird')
    const vertices = new Float32Array(count * 3)
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(vtx)
    gl.vertexAttribPointer(vtx, 3, gl.FLOAT, false, 12, 0)
    const phoenix = new Image()
    phoenix.onload = () => {
      const stamp = document.createElement('canvas')
      stamp.width = 632
      stamp.height = 724
      const brush = stamp.getContext('2d')
      brush.drawImage(phoenix, 0, 0, 632, 724)
      const map = brush.getImageData(0, 0, 632, 724).data,
        filled = []
      for (let j = 0; j < map.length; j += 4) if (map[j + 3] > 120) filled.push(j / 4)
      for (let j = 0; j < count; j++) {
        const id = filled[Math.floor(rand() * filled.length)]
        vertices.set(
          [((id % 632) + rand() - 316) / 362, 1 - (Math.floor(id / 632) + rand()) / 362, 0.1 * norm()],
          j * 3,
        )
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, coords)
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
      request()
    }
    phoenix.src = 'mark.svg'
    for (const name of [
      'ratio',
      'place',
      'wide',
      'scroll',
      'warp',
      'fold',
      'scale',
      'time',
      'mouse',
      'tilt',
      'spin',
      'impulse',
    ])
      loc[name] = gl.getUniformLocation(prog, name)
  }
  const info = gl?.getExtension('WEBGL_debug_renderer_info')
  const software = info && /SwiftShader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const low = innerWidth < 760 || software
  const samples = low ? 960 : 2200
  const loc = {},
    count = 135 * samples
  let time = 0,
    impulse = 0,
    spin = 0,
    velocity = 0,
    last = 0
  let mx = 4,
    my = 4,
    tx = 0,
    ty = 0,
    px = 4,
    py = 4,
    ax = 0,
    ay = 0
  const front = document.createElement('canvas')
  front.id = 'front'
  document.querySelector('#top').append(front)
  const over = front.getContext('2d')
  let baseScale = 1,
    step = 0,
    scroll = 0,
    warp = 0,
    fold = 0,
    place = [0.4, 0],
    wide = 1,
    glReady = false
  function resize() {
    if (!glReady) return
    const w = art.offsetWidth,
      h = art.offsetHeight
    const factor = Math.min(low ? 1 : 1.65, (low ? 1420 : 2250) / Math.max(w, h), devicePixelRatio * 1.3)
    front.width = canvas.width = w * factor
    front.height = canvas.height = h * factor
    gl.viewport(0, 0, canvas.width, canvas.height)
    baseScale = Math.pow(Math.min(1.5, canvas.width / 1370), 0.52) * (low ? 1.62 : 1.07)
    gl.uniform1f(loc.ratio, w / h)
    wide = innerWidth <= 760 ? 0 : 1
    gl.uniform1f(loc.wide, wide)
    request()
  }
  function request() {
    if (glReady && !frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = 0
    const dt = Math.min((now - last) * 0.001, 0.12)
    last = now
    if (playing) {
      time += dt
      velocity *= Math.exp(-dt * 2.4)
      impulse += (velocity - impulse) * (1 - Math.exp(-dt * 7))
      spin = (spin + velocity * dt) % 1
      const lerp = 1 - Math.exp(-dt * 4.6)
      ax += (tx - ax) * lerp
      ay += (ty - ay) * lerp
      if (mx === 4 || px === 4) {
        px = mx
        py = my
      }
      px += (mx - px) * lerp * 2
      py += (my - py) * lerp * 2
    }
    gl.uniform1f(loc.time, time)
    gl.uniform1f(loc.spin, spin)
    gl.uniform1f(loc.impulse, impulse)
    gl.uniform2f(loc.mouse, px, py)
    gl.uniform2f(loc.tilt, ax, ay)
    gl.uniform1f(loc.scroll, scroll)
    gl.uniform1f(loc.warp, warp)
    gl.uniform1f(loc.fold, fold)
    gl.uniform2f(loc.place, ...place)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const quick = low && playing && (fold > 0.18 || warp > 0.1)
    gl.uniform1f(loc.scale, baseScale * (quick ? 1.48 : 1))
    gl.drawArrays(gl.POINTS, 0, quick ? Math.floor(count * 0.29) : count)
    if (!quick && (!playing || step++ % 3 === 0)) {
      ctx.clearRect(0, 0, glow.width, glow.height)
      ctx.drawImage(canvas, 0, 0, glow.width, glow.height)
    }
    if (scroll < 0.2) {
      over.clearRect(0, 0, front.width, front.height)
      over.drawImage(canvas, 0, 0)
    }
    if (playing) request()
  }
  function fallback() {
    if (scroll > 0.54) {
      art.style.backgroundImage = 'none'
      poster.hidden = scroll <= 2.5
      poster.style.backgroundPosition = '100% center'
      poster.style.left = 50 * (place[0] + 1) + '%'
      poster.style.top = 50 * (1 - place[1]) + '%'
      return
    }
    poster.hidden = true
    art.style.backgroundImage = 'url(scene-1.webp)'
    art.style.backgroundSize = 'cover'
    art.style.backgroundPosition = 'center'
    canvas.hidden = glow.hidden = motion.hidden = front.hidden = true
  }
  const poster = document.createElement('div')
  poster.id = 'poster'
  poster.hidden = true
  art.appendChild(poster)
  function playback(on) {
    playing = on
    motion.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation')
    motion.querySelector('use').setAttribute('href', on ? '#pause' : '#play')
    if (on) request()
  }
  window.field = {
    set(y, position, transition, burst, show) {
      visible = show
      scroll = y
      place = position
      fold = transition
      warp = burst
      if (!glReady) {
        fallback()
        return
      }
      request()
    },
    kick(amount) {
      if (playing) velocity = Math.max(-2, Math.min(2, velocity + amount))
    },
  }
  canvas.addEventListener('webglcontextlost', () => {
    glReady = false
    playing = false
    canvas.hidden = glow.hidden = motion.hidden = front.hidden = true
    fallback()
  })
  if (!gl) return fallback()
  try {
    setup()
    glReady = true
  } catch (err) {
    console.error(err)
    return fallback()
  }
  new ResizeObserver(resize).observe(art)
  document.addEventListener('visibilitychange', request)
  motion.onclick = () => playback(!playing)
  reduced.onchange = () => playback(!reduced.matches)
  document.addEventListener('pointermove', (e) => {
    if (!playing || e.pointerType !== 'mouse') return
    mx = (e.clientX / innerWidth) * 2 - 1
    my = 1 - (e.clientY / innerHeight) * 2
    tx = mx
    ty = my
  })
  document.documentElement.addEventListener('pointerleave', () => {
    mx = my = 4
    tx = ty = 0
  })
  document.querySelector('#top').addEventListener('click', (e) => {
    if (!e.target.closest('button,a')) window.field.kick(1.35)
  })
  playback(playing)
  resize()
})()
