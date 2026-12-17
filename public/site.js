const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))

// Small-screen navigation
const menu = $('.menu')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open)
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
  $('#nav').classList.toggle('show', open)
}
menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') === 'false'
  toggleMenu(open)
  if (open) requestAnimationFrame(() => $('#nav a').focus({ preventScroll: true }))
}
$('#nav').addEventListener('focusout', (e) => {
  if (e.relatedTarget && !$('#nav').contains(e.relatedTarget) && e.relatedTarget !== menu) toggleMenu(false)
})
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false)
    menu.focus()
  }
})

const reduce = matchMedia('(prefers-reduced-motion:reduce)')
const compact = matchMedia('(max-width:760px)')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const sections = all('main>section'),
  space = $('#space'),
  header = $('header')
// Perspective streaks travel with the lens during a jump. The incoming chapter is
// revealed as each streak moves outside the frame.
const veil = document.createElement('canvas')
veil.id = 'passage'
veil.setAttribute('aria-hidden', 'true')
document.body.appendChild(veil)
const lens = veil.getContext('2d')
let salt = 109
const random = () => (salt = Math.imul(salt, 48271) >>> 0) / 4294967296
const dust = Array.from({ length: 1250 }, () => [random() * 6.283, random(), random(), random()])
function passage(phase, direction = 1) {
  if (phase <= 0 || phase >= 1 || reduce.matches) {
    veil.hidden = true
    return
  }
  const w = innerWidth,
    h = innerHeight
  if (veil.width !== w || veil.height !== h) {
    veil.width = w
    veil.height = h
  }
  veil.hidden = false
  lens.setTransform(1, 0, 0, 1, 0, 0)
  lens.clearRect(0, 0, w, h)
  lens.translate(w * 0.5, h * 0.48)
  const max = Math.hypot(w, h) * 0.57
  const strength = Math.pow(Math.sin(phase * Math.PI), 1.7)
  lens.fillStyle = 'rgba(6,4,3,' + Math.min(1, strength * 1.38) + ')'
  lens.fillRect(-w, -h, w * 2, h * 2)
  lens.rotate(phase * 0.54 * direction)
  lens.globalCompositeOperation = 'lighter'
  for (const [a, z, heat, width] of dust) {
    const depth = (z + 1 - phase * 0.91 * direction) % 1
    const r = (0.044 * max) / (depth + 0.014)
    const len = (0.006 + strength * 0.63 * (width + 0.17)) * r
    const x = Math.cos(a),
      y = Math.sin(a)
    const power = strength * Math.min(1, (3 * r) / max) * (0.4 + heat)
    lens.lineWidth = 0.28 + width * 1.28
    lens.strokeStyle =
      'rgba(255,' + Math.floor(42 + 152 * heat) + ',' + Math.floor(21 + 91 * heat) + ',' + power + ')'
    lens.beginPath()
    lens.moveTo(x * r, y * r)
    lens.lineTo(x * (r + len), y * (r + len))
    lens.stroke()
  }
  lens.globalCompositeOperation = 'source-over'
}
veil.hidden = true

let layout = [],
  frame,
  progress = 0,
  warp = 0,
  navId = 0
function measure() {
  layout = sections.map((s) => ({ top: s.offsetTop, height: s.offsetHeight }))
  paint()
}
function paint() {
  frame = 0
  const y = scrollY,
    w = innerWidth,
    h = innerHeight
  const center = y + h * 0.5
  let index = 0
  while (index < layout.length - 1 && center > layout[index + 1].top) index++
  // Hold the camera on tall chapters while their contents scroll past.
  progress = 0
  for (let i = 1; i < layout.length; i++) {
    const start = layout[i].top - Math.min(layout[i - 1].height, h) / 2
    const finish = layout[i].top + Math.min(layout[i].height, h) / 2
    progress += clamp((center - start) / (finish - start))
  }
  const p = progress
  const chassis = $('#machine')
  const at = (id) => 1 - smooth((Math.abs(p - sections.findIndex((s) => s.id === id)) - 0.12) / 0.8)
  const platform = at('platform'),
    bench = at('benchmarks'),
    safety = at('safety'),
    architecture = at('architecture'),
    faq = at('faq')
  chassis.style.setProperty('--left', 0.82 * platform + 0.86 * architecture)
  chassis.style.setProperty('--right', 0.87 * faq)
  chassis.style.setProperty(
    '--shade',
    0.23 * platform + 0.76 * bench + 0.72 * safety + 0.5 * architecture + 0.29 * faq,
  )
  chassis.style.setProperty(
    '--mobile-shade',
    0.61 * platform + 0.78 * bench + 0.77 * safety + 0.7 * architecture + 0.63 * faq,
  )
  // Keep the original heat-sensitive camera stop at Safety and the phoenix at the end.
  window.hardware?.set(p <= 3 ? p : 3 + (p - 3) / 2)
  all('nav a').forEach((a) => {
    if (a.hash === '#' + sections[index].id) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
  const moving = !reduce.matches
  document.body.classList.toggle('reading', p > 0.28)
  const nearHero = smooth((p - 0.118) / 0.673)
  const burst = moving ? Math.sin(nearHero * Math.PI) : 0
  const chapterFade = 1 - smooth((p - 0.34) / 0.29) + smooth((p - 4.12) / 0.85)
  let position
  if (p > 3.5) position = $('.contact-block').getBoundingClientRect()
  else position = $('.grab').getBoundingClientRect()
  const tx = (2 * (position.left + position.width * 0.5)) / w - 1
  const ty = 1 - (2 * (position.top + position.height * (p > 3.5 ? 0.4 : 0.49))) / h
  space.style.opacity = chapterFade
  window.field.set(p, [tx, ty], burst * 0.96, warp, chapterFade > 0.002)
  if (!moving) {
    for (const node of all('.hero-caption,.explore,.monument,#front')) {
      node.style.opacity = ''
      node.style.transform = ''
    }
  } else {
    $('.monument').style.transform =
      'translateY(' + Math.min(y * 0.65, h * 0.6) + 'px) scale(' + (1 + nearHero * 4) + ')'
    $('.monument').style.opacity = 1 - smooth(p / 0.48)
    $('#front').style.opacity = 1 - smooth(p / 0.2)
    $('.hero-caption').style.opacity = 1 - smooth(p / 0.32)
    $('.explore').style.opacity = 1 - smooth(p / 0.21)
  }
  sections.slice(1).forEach((s, i) => {
    const b = layout[i + 1],
      dist = (b.top - y) / h
    const enter = moving ? smooth((dist - 0.03) / 0.81) : 0
    const exit = moving ? smooth(((y + h - b.top - b.height) / h - 0.06) / 0.67) : 0
    const panel = s.firstElementChild
    panel.style.opacity = 1 - Math.max(enter, exit)
    panel.style.transform =
      'translateY(' + (enter * 42 + exit * 68) + 'px) scale(' + (1 - 0.055 * enter - 0.04 * exit) + ')'
    if (s.id === 'architecture') {
      $('#assembly').style.setProperty('--unfold', enter)
      s.style.setProperty('--corners', enter * 80 + 'px')
    }
  })
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint)
}
addEventListener('resize', measure)
addEventListener('scroll', schedule, { passive: true })
new ResizeObserver(measure).observe($('main'))
function jump(target, link = true) {
  const token = ++navId
  if (link && location.hash !== target) history.pushState(null, '', target)
  const section = sections.find((s) => '#' + s.id === target) || (target === '#pilot' ? $('#pilot') : $('#top'))
  passage(0)
  const from = scrollY,
    to = Math.min(
      target === '#pilot' ? document.documentElement.scrollHeight : section.offsetTop,
      document.documentElement.scrollHeight - innerHeight,
    )
  const long = Math.abs(from - to) > 1.3 * innerHeight && !window.hardware
  const duration = reduce.matches
    ? 0
    : 1200 + Math.min(1650, Math.max(0, Math.abs(from - to) / innerHeight - 1) * 540)
  const start = performance.now()
  function tick(t) {
    if (token !== navId) return
    const amount = duration ? clamp((t - start) / duration) : 1

    warp = long ? Math.sin(Math.PI * amount) : 0
    if (long) passage(amount, Math.sign(to - from))
    scrollTo(0, from + (to - from) * (long ? smooth((amount - 0.23) / 0.54) : smooth(amount)))
    if (amount < 1) {
      schedule()
      requestAnimationFrame(tick)
    } else {
      // Keep the camera, active link and keyboard focus on the same frame, even at low frame rates.
      if (frame) cancelAnimationFrame(frame)
      paint()
      section.setAttribute('tabindex', '-1')
      section.focus({ preventScroll: true })
    }
  }
  requestAnimationFrame(tick)
}
all('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    jump(a.getAttribute('href'))
  }),
)
function stopJump() {
  navId++
  warp = 0
  passage(0)
  schedule()
}
addEventListener('touchstart', stopJump, { passive: true })
addEventListener('wheel', stopJump, { passive: true })
addEventListener('keydown', (e) => {
  if (['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopJump()
})
window.addEventListener('popstate', () => {
  stopJump()
  jump(location.hash || '#top', false)
})
history.scrollRestoration = 'manual'

const resources = [
  ['CPU', 'Give busy applications more processing time.', 'Lab tested'],
  ['Memory', 'Make room for a database under pressure.', 'Lab tested'],
  ['Storage', 'Slow backups when they delay database reads.', 'Planned'],
  ['Network', 'Keep requests moving during large transfers.', 'Planned'],
  ['Power', 'Study how power use affects speed and response times.', 'Research'],
  ['GPU', 'Fit background work around incoming requests.', 'Planned'],
]
let current = 0
function choose(n) {
  current = (n + 6) % 6
  const [title, copy, stage] = resources[current]
  $('.maturity').textContent = stage
  $('.caption h3').textContent = title
  $('.caption p').textContent = copy
  if (!reduce.matches)
    $('.caption div').animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: 'ease-out' },
    )
  all('.wheel button').forEach((b, i) => b.setAttribute('aria-pressed', current === i))
  window.studies.select(current)
}
all('.wheel button').forEach((b, i) => (b.onclick = () => choose(i)))
$('.wheel').onkeydown = (e) => {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
  if (!step) return
  e.preventDefault()
  choose(current + step)
  all('.wheel button')[current].focus({ preventScroll: true })
}
$('.back').onclick = () => choose(current - 1)
$('.forward').onclick = () => choose(current + 1)
const grab = $('.grab')
let startX
grab.onpointerdown = (e) => {
  startX = e.clientX
  grab.setPointerCapture(e.pointerId)
}
grab.onpointerup = (e) => {
  if (startX == null) return
  const x = e.clientX - startX
  if (Math.abs(x) > 26) choose(current + (x > 0 ? -1 : 1))
  else window.studies.kick()
  startX = null
}
grab.onpointercancel = () => (startX = null)
choose(0)
// Orthographic technical drawing. Coordinates are in millimetres on the board.
function drawAssembly() {
  const svg = $('#assembly')
  const P = (x, y, z) => [332 + (x - y) * 0.953, (x + y) * 0.42 - z - 125]
  const poly = (pts, fill = '#0b1a27', width = 1) =>
    '<polygon points="' +
    pts.map((v) => P(...v).join(',')).join(' ') +
    '" stroke-width="' +
    width +
    '" fill="' +
    fill +
    '"/>'
  const line = (pts, weight = 1) =>
    '<polyline points="' +
    pts.map((v) => P(...v).join(',')).join(' ') +
    '" stroke-width="' +
    weight +
    '" fill="none"/>'
  const box = (x, y, w, d, z, h, top, solid = false) => {
    const a = [x, y, z + h],
      b = [x + w, y, z + h],
      c = [x + w, y + d, z + h],
      e = [x, y + d, z + h]
    return (
      poly([e, c, [x + w, y + d, z], [x, y + d, z]], solid ? 'currentColor' : '#122639') +
      poly([c, b, [x + w, y, z], [x + w, y + d, z]], solid ? 'currentColor' : '#192e3d') +
      poly([a, b, c, e], top)
    )
  }
  const count = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const circle = (x, y, z, r) =>
    '<ellipse cx="' +
    P(x, y, z)[0] +
    '" cy="' +
    P(x, y, z)[1] +
    '" rx="' +
    r * 1.34 +
    '" ry="' +
    r * 0.59 +
    '"/>'
  const chip = (x, y, w, d, z, h) => {
    const n = Math.floor(w / 5)
    return (
      box(x, y, w, d, z, h, undefined, true) +
      count(n, (i) =>
        line(
          [
            [x + i * 5 + 2, y + d + 3, z],
            [x + i * 5 + 2, y + d, z + h],
          ],
          0.9,
        ),
      ) +
      box(x + 3, y + 3, w - 6, d - 6, z + h, 0.5)
    )
  }
  const fan = (x, y, z) =>
    box(x - 42, y - 42, 84, 84, z, 8) +
    circle(x, y, z + 8, 39) +
    circle(x, y, z + 8, 35) +
    count(15, (i) => {
      const a = (i * Math.PI * 2) / 15
      const v = (r, t) => [x + r * Math.cos(a + t), y + r * Math.sin(a + t), z + 8]
      return poly([v(10, 0), v(24, 0.25), v(34, 0.19), v(34, 0.49), v(20, 0.48), v(10, 0.3)], 'currentColor')
    }) +
    circle(x, y, z + 8, 11) +
    circle(x, y, z + 8, 6)
  const holes = (x, y, z) =>
    count(22, (i) =>
      line(
        [
          [x + i * 4, y, z],
          [x + i * 4, y, z + 7],
        ],
        2,
      ),
    )
  const base =
    box(0, 0, 368, 266, -9, 9) + count(4, (i) => circle(i % 2 === 1 ? 360 : 8, i < 2 ? 8 : 258, 0, 3))
  const board =
    base +
    count(12, (i) =>
      line(
        [
          [7, 140 + i * 5, 0],
          [80, 140 + i * 5, 0],
          [170, 50 + i * 5, 0],
          [355, 50 + i * 5, 0],
        ],
        0.85,
      ),
    ) +
    count(12, (i) =>
      line(
        [
          [118 + i * 3, 250, 0],
          [118 + i * 3, 200, 0],
          [226 + i * 3, 92, 0],
          [226 + i * 3, 10, 0],
        ],
        0.8,
      ),
    )
  const heatsink = (x, y, w, d, z, h) =>
    box(x, y, w, d, z, 3) + count(Math.floor(w / 6), (i) => box(x + i * 6, y, 2.3, d, z + 3, h))
  const parts = [
    base +
      box(0, 0, 368, 266, -25, 15) +
      count(3, (i) => holes(14 + 120 * i, 266, -21)) +
      count(
        3,
        (i) =>
          box(13 + i * 119, 13, 104, 240, 0, 11) +
          box(17 + i * 119, 17, 96, 232, 11, 2) +
          fan(65 + i * 119, 76, 13) +
          heatsink(25 + i * 119, 143, 81, 76, 13, 11) +
          count(5, (j) => box(26 + i * 119 + 16 * j, 232, 10, 9, 13, 4, 'currentColor')),
      ),
    board +
      count(8, (i) => box(18 + i * 9, 25, 4, 144, 0, 16, undefined, true)) +
      count(3, (i) => chip(14 + 29 * i, 196, 22, 37, 0, 5)) +
      count(4, (i) => chip(110 + i * 37, 18, 29, 19, 0, 6)) +
      box(118, 64, 136, 130, 0, 6) +
      box(128, 74, 116, 110, 6, 8, 'currentColor') +
      box(136, 81, 100, 96, 14, 7) +
      count(10, (i) =>
        line(
          [
            [143, 89 + 8 * i, 21],
            [228, 89 + 8 * i, 21],
          ],
          0.6,
        ),
      ) +
      count(3, (i) => chip(121 + 48 * i, 218, 37, 25, 0, 5)) +
      count(7, (i) => box(287 + i * 9, 30, 4, 139, 0, 16, undefined, true)) +
      heatsink(289, 190, 58, 50, 0, 18),
    box(0, 0, 368, 266, -26, 26) +
      box(0, 0, 368, 266, 0, 5) +
      count(3, (i) => holes(7 + 118 * i, 266, -21)) +
      count(3, (i) => box(8 + 121 * i, 197, 108, 59, 5, 10) + holes(17 + 121 * i, 256, 7)) +
      count(4, (i) => fan(49 + i * 90, 142, 5)) +
      count(5, (i) => heatsink(12 + 71 * i, 12, 61, 68, 5, 12)),
  ]
  const origins = [175, 366, 547]
  svg.innerHTML =
    '<g fill="none" opacity=".45" stroke-dasharray="4 6">' +
    [
      [0, 0],
      [0, 266],
      [368, 0],
      [368, 266],
    ]
      .map(([x, y]) =>
        line([
          [x, y, -100],
          [x, y, -599],
        ]),
      )
      .join('') +
    '</g>' +
    parts
      .map(
        (p, i) =>
          '<g class="piece" data-id="' +
          i +
          '"><g transform="translate(0 ' +
          origins[i] +
          ')">' +
          p +
          '</g></g>',
      )
      .reverse()
      .join('')
  const layers = all('.piece'),
    labels = all('.parts button')
  const activate = (n) => {
    labels.forEach((b, i) => b.setAttribute('aria-pressed', i === n))
    layers.forEach((layer) => {
      const i = Number(layer.dataset.id)
      layer.classList.toggle('active', i === n)
      layer.style.transform = 'translateY(' + (i < n ? -24 : i > n ? 32 : -8) + 'px)'
    })
  }
  labels.forEach((b, i) => (b.onclick = () => activate(i)))
  layers.forEach((layer) => (layer.onclick = () => activate(Number(layer.dataset.id))))
  activate(1)
  const panel = $('.engine')
  panel.onpointermove = (e) => {
    if (reduce.matches || e.pointerType !== 'mouse') return
    const rect = panel.getBoundingClientRect()
    svg.style.transform =
      'perspective(1350px) rotateX(' +
      (0.5 - (e.clientY - rect.y) / rect.height) * 12 +
      'deg) rotateY(' +
      ((e.clientX - rect.x) / rect.width - 0.5) * 13 +
      'deg)'
  }
  panel.onpointerleave = () => (svg.style.transform = '')
}
drawAssembly()
// This local simulation has no connection to a real machine.
const slider = $('#load'),
  chart = $('.plot svg'),
  run = $('#simulate')
let share = 20,
  safe = 20,
  rolling = false,
  auto = false,
  clock = 0,
  token = 0,
  trace = []
const latency = (n) => Math.round(29 + (n - 15) * 0.56 + Math.max(0, n - 28) ** 1.52 * 0.31)
function status(msg) {
  $('.status').textContent = msg
}
function plot() {
  const samples = trace.slice()
  chart.innerHTML = Array.from({ length: 30 }, (_, j) => {
    const line = samples
      .map((v, i) => {
        const wave =
          Math.sin(i * 0.13 + j * 0.064 + clock * 0.23) * Math.cos(i * 0.058 - j * 0.027 + clock * 0.1) * 11
        const y =
          88 -
          (v - 50) * 2.6 +
          (wave + 10 * Math.sin(i * 0.061 + clock * 0.14 + j * 0.084)) * (j / 24 + 0.22) +
          0.043 * j * j
        return (
          (i ? 'L' : 'M') +
          ((i * 1000) / (samples.length - 1)).toFixed(1) +
          ' ' +
          Math.max(3, Math.min(217, y)).toFixed(1)
        )
      })
      .join('')
    return (
      '<path d="' +
      line +
      '" stroke="hsl(' +
      (34 - j * 1.85) +
      ' 99% ' +
      (68 - j * 0.75) +
      '%)" opacity="' +
      (1 - j * 0.023) +
      '"/>'
    )
  }).join('')
}
function setLoad(n) {
  share = n
  slider.value = n
  slider.setAttribute('aria-valuetext', n + '% batch CPU share, API p99 ' + latency(n) + ' milliseconds')
  window.hardware?.warm()
  $('#latency').textContent = latency(n)
  $('#percent').textContent = n + '%'
  slider.style.setProperty('--pct', ((n - 15) / 35) * 100 + '%')
  if (latency(n) > 50) {
    status('Limit exceeded · Rolling back')
    if (!rolling) rollback()
  } else if (!rolling) status('Within the latency budget')
}
function stopAuto() {
  auto = false
  token++
  run.innerHTML = 'Play example <svg><use href="#play"/></svg>'
}
async function rollback() {
  rolling = true
  stopAuto()
  run.setAttribute('aria-disabled', 'true')
  await sleep(1180)
  if (latency(share) > 50) {
    setLoad(safe)
    status('Rolled back to ' + safe + '% CPU')
  } else status('Within the latency budget')
  rolling = false
  run.removeAttribute('aria-disabled')
}
// When the mobile range receives keyboard focus, keep the reading above the plot visible.
slider.onfocus = () => {
  if (!compact.matches || !slider.matches(':focus-visible')) return
  const top = $('.instrument').getBoundingClientRect().top
  const bottom = run.getBoundingClientRect().bottom
  const inset = header.offsetHeight + 12
  if (bottom - top <= innerHeight - inset - 10 && (top < inset || bottom > innerHeight)) {
    scrollBy(0, top - inset)
  }
}
slider.oninput = () => {
  stopAuto()
  setLoad(Number(slider.value))
}
slider.onchange = () => {
  if (!rolling && latency(share) <= 50) safe = share
}
run.onclick = async () => {
  if (auto) {
    stopAuto()
    return
  }
  if (rolling) return
  safe = 20
  auto = true
  run.innerHTML = 'Stop example <svg><use href="#pause"/></svg>'
  const id = ++token
  for (let i = 20; i <= 50 && id === token; i++) {
    setLoad(i)
    await sleep(156)
  }
}
for (let i = 0; i < 121; i++) trace.push(latency(20) + Math.sin(i * 0.13) * 1.7)
setLoad(20)
plot()
let watching = false
new IntersectionObserver(([e]) => (watching = e.isIntersecting)).observe(chart)
setInterval(() => {
  if (!watching || document.hidden) return
  if (
    !auto &&
    !rolling &&
    $('.motion').getAttribute('aria-label') === 'Play animation' &&
    Math.abs(trace.at(-1) - latency(share)) < 0.8
  )
    return
  clock++
  trace.shift()
  trace.push(trace.at(-1) * 0.75 + (latency(share) + 1.2 * Math.sin(clock * 0.33)) * 0.25)
  plot()
}, 75)

measure()
const dialog = $('dialog'),
  form = $('form'),
  submit = form.querySelector('button'),
  result = $('.thanks'),
  draft = $('.draft')
const inbox = 'aios.gruop@gmail.com'
let pending = false
let checkingMail = 0
let canSend = false
async function mailMode() {
  const check = ++checkingMail
  let automatic = null
  try {
    const res = await fetch('/api/contact', { cache: 'no-store', signal: AbortSignal.timeout(4500) })
    if (res.ok) automatic = (await res.json()).automatic
  } catch {
    // Keep the direct email address available if the server is offline.
  }
  if (check !== checkingMail) return
  canSend = automatic === true
  $('.delivery-note').textContent = canSend
    ? 'Your message will go to ' + inbox + '.'
    : 'Open the draft and press Send in your email app.'
  submit.querySelector('span').textContent = canSend ? 'Send message' : 'Prepare email'
  submit.disabled = false
}
all('[data-contact]').forEach((button) => {
  button.onclick = () => {
    if (!pending) {
      result.hidden = draft.hidden = true
      draft.querySelector('textarea').value = ''
      draft.querySelector('a').href = 'mailto:' + inbox
      form.hidden = false
      $('.error').textContent = ''
      submit.disabled = true
      $('.delivery-note').textContent = 'Checking email options…'
      submit.querySelector('span').textContent = 'Please wait…'
      mailMode()
    }
    dialog.showModal()
  }
})
$('.close').onclick = () => dialog.close()
dialog.addEventListener('click', (e) => {
  if (e.target === dialog && !dialog.matches(':hover')) dialog.close()
})
form.onsubmit = async (e) => {
  e.preventDefault()
  if (pending || submit.disabled) return
  const error = $('.error')
  error.textContent = ''
  const email = form.email.value.trim()
  const message = form.message.value.trim()
  if (!message) {
    error.textContent = 'Enter a message to continue.'
    form.message.focus()
    return
  }
  pending = submit.disabled = true
  form.email.readOnly = form.message.readOnly = true
  const label = submit.querySelector('span')
  const action = label.textContent
  label.textContent = canSend ? 'Sending…' : 'Preparing…'
  try {
    // Draft mode keeps the visitor's message in the browser until they open their mail app.
    let mail = 'draft'
    if (canSend) {
      mail = 'unknown'
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, message }),
          signal: AbortSignal.timeout(15000),
        })
        if (response.status === 400 || response.status === 413) {
          error.textContent = 'Check your email address and message.'
          return
        }
        if (response.status === 429) {
          error.textContent = 'Please wait a minute or email ' + inbox + ' directly.'
          return
        }
        const receipt = await response.json()
        if (response.ok || receipt.mail === 'rejected') mail = receipt.mail
      } catch {
        // No receipt. Avoid a second automatic attempt after a timeout.
      }
    }
    const status = result.querySelector('[role=status]')
    const accepted = mail === 'accepted'
    if (accepted) {
      status.textContent = 'Our mail service accepted your message for ' + inbox + '.'
    } else {
      const notice = mail === 'draft' || mail === 'rejected'
        ? 'No email has been sent.'
        : 'We couldn’t confirm whether the email went through.'
      status.textContent = notice + ' Open the draft and press Send in your email app to send it yourself.'
      const body = message.replace(/\r?\n/g, '\r\n') + '\r\n\r\nReply to ' + email
      draft.querySelector('a').href = 'mailto:' + inbox + '?subject=AIOS%20pilot%20inquiry&body=' + encodeURIComponent(body)
      draft.querySelector('textarea').value = body
    }
    draft.hidden = accepted
    form.hidden = true
    result.hidden = false
    form.reset()
    if (dialog.open) status.focus()
  } catch {
    error.textContent = 'We couldn’t confirm your inquiry. Keep a copy and email ' + inbox + ' directly.'
  } finally {
    pending = submit.disabled = false
    label.textContent = action
    form.email.readOnly = form.message.readOnly = false
  }
}

// Seed the header flock with points from the same silhouette as the FAQ.
async function phoenixEmblem() {
  const link = $('.brand'),
    img = link.querySelector('img')
  try {
    await img.decode()
  } catch {
    return
  }
  const c = document.createElement('canvas')
  c.width = 244
  c.height = 260
  c.setAttribute('aria-hidden', 'true')
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 36, 32, 172, 196)
  const data = ctx.getImageData(0, 0, 244, 260).data,
    inside = []
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 122) inside.push(i / 4)
  if (!inside.length) return
  let a = 71
  const r = () => (a = Math.imul(a, 48271) >>> 0) / 4294967296
  const colors = ['#ff147e', '#ff2544', '#ff4a21', '#ff7524', '#ffa227', '#ffcf47', '#fff485']
  const motes = Array.from({ length: 4900 }, () => {
    const k = inside[Math.floor(r() * inside.length)],
      x = (k % 244) - 122,
      y = Math.floor(k / 244) - 130
    return [
      x + r(),
      y + r(),
      (r() - 0.5) * 3,
      1 + r() * 2,
      0.2 + r() * 0.78,
      r() * 6.28,
      Math.max(0, Math.min(6, Math.round(2.9 - y * 0.04 + (r() - 0.5) * 2))),
    ]
  }).sort((a, b) => a[6] - b[6])
  const pause = $('.motion')
  const moving = () =>
    !reduce.matches && (pause.hidden || pause.getAttribute('aria-label') === 'Pause animation')
  let start = 0,
    raf = 0
  function draw(t) {
    const u = moving() ? clamp((t - start) / 1330) : 1
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.globalCompositeOperation = 'lighter'
    let color = -1
    for (const [x, y, v, s, l, angle, index] of motes) {
      const e = 1 - smooth((u - 0.24 * l) / 0.76),
        d = angle + 2 * e
      if (index !== color) {
        color = index
        ctx.fillStyle = colors[index]
      }
      ctx.globalAlpha = (1 - 0.65 * e) * l
      const px = x + e * (Math.cos(d) * 94 - x * 0.6) + 0.55 * v,
        py = y + e * (Math.sin(d) * 93 - y * 0.6) + 0.45 * v
      ctx.fillRect(122 + px, 130 + py, s, s)
    }
    if (u < 1) raf = requestAnimationFrame(draw)
  }
  link.appendChild(c)
  link.classList.add('assembled')
  function scatter() {
    cancelAnimationFrame(raf)
    start = performance.now()
    draw(start)
  }
  link.addEventListener('pointerenter', scatter)
  link.addEventListener('focus', () => {
    if (link.matches(':focus-visible')) scatter()
  })
  scatter()
}
phoenixEmblem()

// A glint crosses the dot matrix as each chapter arrives. The letters
// stay fully readable throughout, even when motion is paused mid-sweep.
function lightHeadlines() {
  const toggle = $('.motion')
  const sweeps = new Map()
  const enabled = () =>
    !reduce.matches && (toggle.hidden || toggle.getAttribute('aria-label') === 'Pause animation')
  function sweep(word, delay = 0) {
    if (!enabled() || sweeps.has(word)) return
    const glint = word.animate(
      [{ backgroundPosition: '100% 0%, 0% 0%, 0% 0%' }, { backgroundPosition: '0% 0%, 0% 0%, 0% 0%' }],
      { delay, duration: 940, easing: 'cubic-bezier(.32,.1,.33,1)' },
    )
    sweeps.set(word, glint)
    glint.onfinish = glint.oncancel = () => sweeps.delete(word)
  }
  function stop() {
    if (!enabled()) for (const effect of sweeps.values()) effect.cancel()
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.8) sweep(entry.target, 240)
        else sweeps.get(entry.target)?.cancel()
      }
    },
    { threshold: 0.8, rootMargin: '-80px 0px -10% 0px' },
  )
  all('.chapter h2 em').forEach((word) => {
    observer.observe(word)
    word.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') sweep(word)
    })
  })
  reduce.addEventListener('change', stop)
  new MutationObserver(stop).observe(toggle, { attributes: true, attributeFilter: ['aria-label'] })
}
lightHeadlines()
