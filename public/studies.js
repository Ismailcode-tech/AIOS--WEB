// Project the paths in the same coordinates and orthographic cameras as src/studies.py.
// All timings and workload splits illustrate policy choices, independent of the lab results.
;(() => {
  const grab = document.querySelector('.grab')
  const shell = grab.querySelector('.study')
  const img = shell.querySelector('img')
  const canvas = shell.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const motion = document.querySelector('.motion')
  const amber = '#ff8e28',
    red = '#ff2659'
  const scenes = [
    [38, 35, 0, 10, 'Inference', 'Batch', cpu],
    [24, 21, 42, 30, 'Database', 'Space available', memory],
    [29, 49, 0, 8, 'Database reads', 'Backup', storage],
    [24, 28, 0, 0, 'Interactive', 'Bulk transfer', network],
    [31, 30, 0, 0, 'Power use', 'Target', power],
    [22, 21, 0, -10, 'Interactive', 'Batch', gpu],
  ]
  const descriptions = [
    'Inference gets more CPU time while batch work continues.',
    'More memory becomes available to the database.',
    'The drive keeps reading data as backups slow down.',
    'Requests and large transfers take different paths through the switch.',
    'The gauge shows how power use responds to a changing target.',
    'The GPU makes room for incoming requests while batch work continues.',
  ]
  const frenchCaptions = [
    ['Inférence', 'Traitement par lots', 'L’inférence reçoit plus de temps processeur pendant que les tâches par lots continuent.'],
    ['Base de données', 'Mémoire disponible', 'La base de données dispose de davantage de mémoire.'],
    ['Lectures de la base', 'Sauvegarde', 'Le disque continue de lire les données tandis que les sauvegardes ralentissent.'],
    ['Requêtes interactives', 'Transfert volumineux', 'Le commutateur traite les requêtes et les transferts de données sur des voies distinctes.'],
    ['Consommation', 'Objectif', 'La jauge montre comment la consommation évolue lorsque l’objectif change.'],
    ['Requêtes interactives', 'Traitement par lots', 'Le GPU libère de la capacité pour les requêtes entrantes pendant que les tâches par lots continuent.'],
  ]
  const { write: localize } = window.aiosLanguage
  let index = -1,
    project,
    visible = false,
    frame = 0,
    last = 0,
    time = 0,
    impulse = 0,
    ready = false
  const { cos, sin, PI } = Math
  function camera(b, e, y0, z0) {
    b *= PI / 180
    e *= PI / 180
    return ([x, y, z]) => [
      360 + x * cos(b) + (y - y0) * sin(b),
      230 + sin(e) * (x * sin(b) - (y - y0) * cos(b)) - (z - z0) * cos(e),
    ]
  }
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const ease = (x) => 0.5 - 0.5 * cos(PI * clamp(x))
  function trace(points, color, width, alpha = 1, fill = false) {
    ctx.globalAlpha = alpha
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    if (fill) {
      ctx.fillStyle = color
      ctx.fill()
    } else {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  function plate(x, y, z, w, h, color, a, flat = false) {
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => project([x + (w * i) / 2, flat ? y + (h * j) / 2 : y, flat ? z : z + (h * j) / 2]))
    trace(corners, color, 0, a, true)
  }
  function glow([x, y], c, size, alpha = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, c)
    g.addColorStop(0.32, c + '88')
    g.addColorStop(1, c + '00')
    ctx.fillStyle = g
    ctx.globalAlpha = alpha
    ctx.fillRect(x - size, y - size, 2 * size, 2 * size)
    ctx.globalAlpha = 1
  }
  function rail(nodes, color, phase, count, tail = 23, width = 3) {
    const pts = nodes.map(project)
    const dist = [0]
    for (let j = 1; j < pts.length; j++)
      dist.push(dist[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]))
    const length = dist.at(-1)
    function at(d) {
      if (d <= 0) return pts[0]
      if (d >= length) return pts.at(-1)
      const i = dist.findIndex((v) => v >= d)
      const f = (d - dist[i - 1]) / (dist[i] - dist[i - 1])
      return pts[i].map((v, k) => v * f + pts[i - 1][k] * (1 - f))
    }
    trace(pts, color, width + 4, 0.11)
    trace(pts, color, Math.max(1, width * 0.6), 0.75)
    for (let j = 0; j < count; j++) {
      const d = ((phase + j / count) % 1) * length
      const path = [at(d - tail), ...pts.filter((_, k) => dist[k] > d - tail && dist[k] < d), at(d)]
      trace(path, color, width + 4, 0.32)
      trace(path, color, width + 1)
      trace([at(d - 5), at(d)], '#fff4d9', width * 0.68)
      glow(at(d), color, width * 4, 0.8)
      for (let k = 1; k <= 3 && d > tail + k * 5; k++)
        trace([at(d - tail - k * 5 - 1), at(d - tail - k * 5)], color, 2, 1 - 0.19 * k)
    }
  }
  function limit(x, y, z, h) {
    const a = project([x, y, z - h]),
      b = project([x, y, z + h])
    trace([a, b], red, 10, 0.3)
    trace([a, b], red, 4)
    trace([a, b], '#ffdeda', 1.25)
    for (const [p, s] of [
      [a, 1],
      [b, -1],
    ]) {
      glow(p, red, 17, 0.88)
      trace([p, [p[0] - 7, p[1] + s * 8], [p[0] + 7, p[1] + s * 8]], red, 0, 1, true)
    }
  }
  function cpu(t, w, f) {
    // A constant 12 time slices are allocated between the two queues.
    for (let i = 0; i < 12; i++) {
      const x = (Math.floor(i / 3) - 1.5) * 57,
        y = ((i % 3) - 1) * 64
      const color = i < 6 + Math.round(3 * w) ? amber : red
      const heat = 0.5 + 0.5 * sin(5 * t - i * 2)
      plate(x, y, 52, 49, 53, color, 0.36 + heat * 0.16, true)
      plate(x, y - 20, 52, 42, 5, color, 1, true)
      glow(project([x, y, 53]), color, 34, 0.32 + 0.28 * heat)
      const row = y - 13 + 33 * ((t * 1.3 + i * 0.27) % 1)
      trace(
        [
          [x - 21, row, 52],
          [x + 21, row, 52],
        ].map(project),
        color,
        1.7,
        0.95,
      )
    }
    rail(
      [
        [-314, 0, 18],
        [-164, 0, 18],
        [-133, 0, 52],
        [-108, 0, 52],
      ],
      amber,
      0.42 * t + 0.35 * f,
      5,
      16,
      4,
    )
    rail(
      [
        [0, 318, 18],
        [0, 164, 18],
        [0, 135, 52],
        [0, 92, 52],
      ],
      red,
      0.42 * t - 0.25 * f,
      5,
      16,
      4,
    )
  }
  function memory(t, w) {
    const cap = 4 + 3 * w
    const pages = Math.min(cap, 4 + 3 * (ease((t - 2.9) / 2) - ease((t - 5.35) / 1.45)))
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 62
      for (let j = 0; j < 4; j++) {
        const a = clamp((pages - i) * 4 - j)
        plate(x, -14, -21 + j * 11.6, 37, 8, amber, 0.08 + 0.84 * a)
      }
      if (i < pages) {
        glow(project([x, -14, -3]), amber, 39, 0.33)
        rail(
          [
            [x, -5, -71],
            [x, -5, -37],
            [x, -14, -25],
          ],
          amber,
          t * 0.98 + i * 0.31,
          1,
          8,
          2,
        )
      }
    }
    limit((cap - 4) * 62, -15, 0, 39)
  }
  function storage(t, w, f) {
    const route = (s) => [
      [-194, s * 32, 19],
      [-136, s * 32, 19],
      [-111, s * 57, 8],
      [9, s * 57, 8],
      [36, s * 31, 22],
      [136, s * 31, 22],
      [154, s * 48, 8],
      [231, s * 48, 8],
      [250, s * 28, 5],
      [282, s * 28, 5],
    ]
    rail(route(1), amber, t * 0.35 + f * 0.26, 6, 27, 3.7)
    rail(route(-1).reverse(), red, t * 0.31 - f * 0.249, 4, 37, 4.3)
  }
  function network(t, w, f) {
    const port = (x, y) => [
      [x, -130, -5],
      [x, -130, 14],
      [x + 16, -125, 28],
      [x + 16, -121, 55],
      [x + 16, y - 34, 59],
      [x + 16 - Math.sign(x) * 34, y, 59],
      [Math.sign(x) * 44, y, 71],
    ]
    for (const [l, r, y, c, v, n] of [
      [-127.5, 127.5, 14, amber, 0.47 * t + 0.17 * f, 6],
      [-25.5, 76.5, -26, red, 0.21 * t - 0.08 * f, 4],
    ]) {
      const path = [...port(l, y), ...port(r, y).reverse()]
      rail(path, c, v, n, c === amber ? 18 : 33, c === amber ? 3.6 : 4.6)
      for (const x of [l, r]) {
        plate(x, -130, -4, 27, 7, c, 0.84)
        glow(project([x, -130, -4]), c, 25, 0.82)
      }
    }
  }
  function power(t, w, f) {
    const cap = 21 - 8 * w
    const draw = Math.min(cap, 19.6 + 2 * sin(t * 3.14) + 0.72 * cos(t * 8))
    for (let j = 0; j < 24; j++) {
      const x = -115 + 10 * j,
        a = clamp(draw - j)
      plate(x, -147, 26, 6.8, 20, amber, a)
      if (a) glow(project([x, -147, 26]), amber, 17, a * 0.4)
    }
    limit(-120 + cap * 10, -148, 26, 14)
    for (let i = 0; i < 3; i++) {
      const x = -99 + 69 * i
      rail(
        [
          [x, -149, -31],
          [x, -196, -31],
          [x - 20, -218, -31],
          [x - 20, -260, -31],
        ],
        amber,
        0.81 * t - 0.37 * f + i * 0.42,
        3,
        12,
        3,
      )
    }
  }
  function gpu(t, w, f) {
    const burst = t % 4
    for (let j = 0; j < 6; j++) {
      const z = -107 + j * 4.6
      const hot = j >= 3 && burst > 0.35 && burst < 2.6
      rail(
        [
          [-172, -44, z],
          [172, -44, z],
        ],
        hot ? amber : red,
        t * (hot ? 0.86 : 0.24) + j * 0.081,
        hot ? 5 : 4,
        hot ? 20 : 42,
        2.15,
      )
    }
  }
  const playing = () => !motion.hidden && motion.getAttribute('aria-label') === 'Pause animation'
  function paint() {
    if (!ctx || index < 0) return
    ctx.setTransform(canvas.width / 720, 0, 0, canvas.height / 460, 0, 0)
    ctx.clearRect(0, 0, 720, 460)
    ctx.lineCap = ctx.lineJoin = 'round'
    // Continuous travel across the weight ramp, including when a queue slows down.
    const t = time % 8,
      w = ease((t - 2) / 1.4) - ease((t - 6) / 1.4)
    const area = (x) => (x < 0 ? 0 : x > 1.4 ? x - 0.7 : x / 2 - (0.7 / PI) * sin((PI * x) / 1.4))
    const f = area(t - 2) - area(t - 6) + 4 * Math.floor(time / 8)
    scenes[index][6](index === 1 ? t : time, w, f)
    shell.style.transform = 'translateY(' + 3 * sin((time * PI) / 4) + 'px)'
  }
  function tick(now) {
    if (!last) last = now
    if (now - last >= 32) {
      const dt = Math.min((now - last) * 0.001, 0.12)
      time += dt * (1 + impulse)
      impulse *= Math.exp(-4 * dt)
      last = now
      paint()
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    const run = visible && ready && playing() && !document.hidden && ctx
    if (run && !frame) frame = requestAnimationFrame(tick)
    if (!run) {
      cancelAnimationFrame(frame)
      frame = last = 0
    }
  }
  new MutationObserver(sync).observe(motion, { attributes: true, attributeFilter: ['hidden', 'aria-label'] })
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    sync()
  }).observe(grab)
  document.addEventListener('visibilitychange', sync)
  new ResizeObserver(([entry]) => {
    grab.style.setProperty('--fit', ((entry.contentRect.height - 34) * 720) / 460 + 'px')
    const w = Math.max(360, Math.min(1440, Math.ceil(shell.clientWidth * Math.max(1.5, devicePixelRatio))))
    if (canvas.width !== w) {
      canvas.width = w
      canvas.height = Math.round((w * 460) / 720)
      paint()
    }
  }).observe(grab)
  window.studies = {
    select(n) {
      if (n === index) return
      index = n
      const [b, e, y, z, a, r] = scenes[n]
      project = camera(b, e, y, z)
      const [frA, frB, frDescription] = frenchCaptions[n]
      localize(grab, 'Illustration. ' + descriptions[n], 'Illustration. ' + frDescription, 'aria-label')
      localize(grab.querySelector('.key-a'), a, frA)
      localize(grab.querySelector('.key-b'), r, frB)
      ready = false
      sync()
      shell.style.visibility = 'hidden'
      img.onload = () => {
        ready = true
        time = playing() && visible ? 1.2 : 5.1
        impulse = 0
        paint()
        shell.style.visibility = 'visible'
        if (playing() && visible)
          shell.animate(
            [
              { opacity: 0, scale: '.96' },
              { opacity: 1, scale: '1' },
            ],
            { duration: 310, easing: 'ease-out' },
          )
        sync()
      }
      img.src = 'studies/' + n + '.webp'
    },
    kick() {
      if (playing()) impulse = 3.5
    },
  }
})()
