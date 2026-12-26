// Paper-puppet characters, built from the painted parts in img/cast.webp (listed in cast.js).
//
// Each one has three drawn views (front, facing left, facing right) and flips between them with a blink. Poses pop
// into place and hold, about twelve drawings a second. Each character has its own small canvas that is repainted
// only when its drawing changes; moving it around the page is left to the browser, which keeps the page light.
//
// A character's own units: feet at (0, 0), up is negative, about 240 tall.

const Rig = (() => {
  const TAU = Math.PI * 2
  const DARK = '#4d5357'
  const DRAWING = 1 / 12 // seconds each drawing is held
  const TURN = 0.62 // how far the side views are turned
  const SIDE = { cos: Math.cos(TURN), sin: Math.sin(TURN) }
  const BODY = { y: -76, rx: 47, ry: 57 }
  const SHOULDER_Y = -108
  const HEAD_Y = -180
  const GRAVITY = 1700
  const BOX = { w: 330, h: 400, x: 165, y: 366 } // canvas size, and where the feet are in it

  const GAITS = {
    walk: { stride: 44, time: 0.3, height: 8, tilt: 0.05 },
    waddle: { stride: 32, time: 0.23, height: 6, tilt: 0.12 },
    hop: { stride: 74, time: 0.42, height: 34, tilt: 0.03 },
    stomp: { stride: 56, time: 0.4, height: 7, tilt: 0.06 },
  }
  const WALKS = { bunny: 'hop', frog: 'hop', duckling: 'waddle', penguin: 'waddle', elephant: 'stomp', panda: 'stomp', bear: 'walk' }

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

  // Moves object[key] most of the way to a target in one drawing, a touch past it in the next, then settles.
  function snap(object, key, target) {
    const speeds = object.speeds ??= {}
    speeds[key] = (speeds[key] ?? 0) * 0.28 + (target - object[key]) * 0.62
    object[key] += speeds[key]
  }

  /* ---------- pictures, shrunk once to the size they are shown at ---------- */

  let cast, ice, pixels = 1, sheet, treats
  const tiles = new Map()
  function shrink(image, density, wanted) {
    const f = Math.min(1, wanted / density), small = document.createElement('canvas')
    small.width = Math.ceil(image.naturalWidth * f)
    small.height = Math.ceil(image.naturalHeight * f)
    const g = small.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(image, 0, 0, small.width, small.height)
    return { image: small, k: density * f }
  }
  function load(castImage, iceImage) { cast = castImage; ice = iceImage }
  function resize(pixelsPerUnit) {
    pixels = pixelsPerUnit
    sheet = shrink(cast, CAST.scale, pixels * 1.35)
    treats = shrink(ice, ice.naturalWidth / 720, pixels * 1.35)
    for (const [name, who] of Object.entries(CAST.who)) {
      const [x, y, , , w, h] = who.parts.limb, inset = 8, tile = document.createElement('canvas')
      tile.width = (w - inset * 2) * sheet.k
      tile.height = (h - inset * 2) * sheet.k
      tile.getContext('2d').drawImage(sheet.image, -(x + inset) * sheet.k, -(y + inset) * sheet.k)
      tiles.set(name, tile)
    }
  }

  function character(name, x, y, scale = 1) {
    const canvas = document.createElement('canvas')
    return {
      name, who: CAST.who[name], x, y, size: CAST.who[name].scale * scale, gait: GAITS[WALKS[name] ?? 'walk'],
      canvas, g: canvas.getContext('2d'), reach: 80,
      face: 0, view: 0, look: 0, headView: 0, turning: false, // views: -1 left, 0 front, 1 right
      tiltTo: 0, tilt: 0, dip: 0, leanTo: 0, lean: 0, squash: 0, sinkTo: 0, sink: 0,
      hands: [{ x: -48, y: -46 }, { x: 48, y: -46 }], poses: [null, null],
      route: [], step: null, foot: 1, drawing: -1, hurry: 1, tempo: 1, wait: Math.random() * DRAWING,
      hop: 0, hopSpeed: 0, crouch: 0, stepHop: 0,
      flop: 0, tail: 0, count: Math.floor(Math.random() * 40), blink: 10 + Math.floor(Math.random() * 30), joy: false, open: false, treat: null,
    }
  }

  /* ---------- moving about ---------- */

  const DEPTH = 2.4 // one step up the screen covers this much more ground than a step sideways

  function walk(c, route) {
    let length = 0, from = c
    for (const stop of route) { length += Math.hypot(stop.x - from.x, (stop.y - from.y) * DEPTH); from = stop }
    c.route = [...route]
    c.hurry = clamp(length / 750, 1, 1.75) // further to go, bigger and quicker steps
  }
  function jump(c, height) { if (!c.hop && !c.crouch && !c.step) { c.crouch = 0.15; c.jumpHeight = height } }

  function nextStep(c) {
    while (c.route.length) {
      const stop = c.route[0], dx = stop.x - c.x, dy = (stop.y - c.y) * DEPTH, distance = Math.hypot(dx, dy)
      if (distance < 3) { c.route.shift(); continue }
      const stride = c.gait.stride * c.size * c.hurry ** 0.75
      // Even out the last few steps so nobody ends on a tiny shuffle.
      const steps = Math.max(1, Math.round(distance / stride)), part = 1 / steps
      if (Math.abs(dx) > distance * 0.3) c.face = c.look = Math.sign(dx)
      c.foot = -c.foot
      return { t: 0, time: c.gait.time / (c.tempo * c.hurry ** 0.25), x: c.x, y: c.y, dx: (stop.x - c.x) * part, dy: (stop.y - c.y) * part }
    }
    return null
  }

  // Runs every frame. Repaints only when a new drawing is due.
  function update(c, dt) {
    let due = false
    if (!c.step && !c.hop && !c.crouch && c.route.length) { c.step = nextStep(c); c.drawing = -1; if (!c.step) due = true }
    if (c.step) {
      // A step: plant the foot, then push off and land. The body only travels while the foot is off the ground.
      const { step } = c
      step.t += dt / step.time
      const u = clamp((step.t - 0.2) / 0.8, 0, 1), going = u * u * (3 - 2 * u)
      c.x = step.x + step.dx * going
      c.y = step.y + step.dy * going
      c.stepHop = Math.sin(Math.PI * u) * c.gait.height * c.size
      const drawing = Math.min(2, Math.floor(step.t * 3))
      if (drawing !== c.drawing) { c.drawing = drawing; due = true }
      if (step.t >= 1) { c.stepHop = 0; c.step = null; if (!c.route.length || Math.hypot(c.route[0].x - c.x, c.route[0].y - c.y) < 3) c.route.shift(); if (!c.route.length) due = true }
    } else {
      c.wait -= dt
      if (c.wait <= 0) { c.wait = Math.max(0, c.wait + DRAWING); due = true }
    }

    if (c.crouch) {
      c.crouch = Math.max(0, c.crouch - dt)
      if (!c.crouch) { c.hopSpeed = Math.sqrt(2 * GRAVITY * c.jumpHeight); c.hop = 0.01; due = true }
    } else if (c.hop) {
      c.hopSpeed -= GRAVITY * dt
      c.hop += c.hopSpeed * dt
      if (c.hop <= 0) { c.hop = c.hopSpeed = 0; c.landed = true; due = true }
    }
    if (due) draw(c)
  }

  /* ---------- the next drawing ---------- */

  function draw(c) {
    c.count++

    // Turning: one drawing with the eyes shut and the head dipped, then the new view.
    c.shut = false
    if (c.turning) { c.turning = false; c.headView = c.look; c.view = c.face; c.dip = 0 }
    else if (c.headView !== c.look || c.view !== c.face) {
      c.turning = c.shut = true
      c.dip = 8
      if (c.headView * c.look < 0) c.headView = 0
      if (c.view * c.face < 0) c.view = 0
    }
    if (--c.blink < 0) { c.shut = true; if (c.blink < -1) c.blink = 14 + Math.floor(Math.random() * 34) }

    const stepping = c.step !== null, swing = stepping ? [1, 0.1, -1][c.drawing] * c.foot : 0
    c.swing = swing
    c.raised = stepping && c.drawing === 1
    const bounce = c.crouch ? -0.15 : c.landed ? -0.14 : c.hop && c.hopSpeed > 200 ? 0.09 : stepping ? [-0.06, 0.035, 0][c.drawing] : 0
    c.landed = false
    snap(c, 'squash', bounce)
    snap(c, 'tilt', c.tiltTo)
    snap(c, 'lean', c.leanTo + (stepping ? c.foot * c.gait.tilt + c.face * 0.03 : 0))
    snap(c, 'sink', c.sinkTo)
    snap(c, 'flop', stepping ? [0.16, -0.12, 0.04][c.drawing] : c.hop ? -c.hopSpeed * 0.0006 : 0)
    snap(c, 'tail', c.joy ? (c.count % 4 < 2 ? 0.28 : -0.2) : stepping ? swing * 0.14 : c.count % 22 < 3 ? 0.2 : 0)

    for (const i of [0, 1]) {
      const side = i ? 1 : -1, shoulder = shoulderOf(c, i)
      const goal = c.poses[i]
        ? c.poses[i].world ? toLocal(c, c.poses[i].world) : c.poses[i]
        : { x: shoulder + (c.view ? 0 : side * 11) - side * swing * (c.view ? 21 : 5), y: -45 - Math.abs(swing) * 4 - (c.count % 24 < 12 ? 0 : 1.5) }
      snap(c.hands[i], 'x', goal.x)
      snap(c.hands[i], 'y', goal.y)
    }
    if (c.treat) { snap(c.treat, 'dx', c.treat.dxTo ?? 0); snap(c.treat, 'dy', c.treat.dyTo ?? 0); snap(c.treat, 'size', c.treat.sizeTo); snap(c.treat, 'tilt', c.treat.tiltTo ?? 0) }
    Rig.paint(c)
  }

  /* ---------- where things are ---------- */

  // In a side view the leading shoulder is the far one, and its arm goes behind the body.
  const isFar = (c, i) => c.view === (i ? 1 : -1)
  const shoulderOf = (c, i) => c.view ? (isFar(c, i) ? 27 : -22) * c.view : i ? 38 : -38

  function toLocal(c, { x, y }) {
    const lx = (x - c.x) / c.size, ly = (y - c.y + c.hop - c.sink) / c.size, cos = Math.cos(c.lean), sin = Math.sin(c.lean)
    return { x: lx * cos + ly * sin, y: -lx * sin + ly * cos }
  }
  function armOf(c, i) {
    const sx = shoulderOf(c, i), hand = c.hands[i], dx = hand.x - sx, dy = hand.y - SHOULDER_Y, length = Math.hypot(dx, dy) || 1
    const f = Math.min(1, c.reach * 1.1 / length)
    return { sx, dx: dx * f, dy: dy * f, length: length * f }
  }
  // Where a paw is in the scene.
  function handAt(c, i) {
    const { sx, dx, dy } = armOf(c, i), x = sx + dx, y = SHOULDER_Y + dy, cos = Math.cos(c.lean), sin = Math.sin(c.lean)
    return { x: c.x + (x * cos - y * sin) * c.size, y: c.y - c.hop + c.sink + (x * sin + y * cos) * c.size }
  }

  /* ---------- painting ---------- */

  function put(g, c, name) {
    const [x, y, left, top, w, h] = c.who.parts[name], { image, k } = sheet
    g.drawImage(image, x * k, y * k, w * k, h * k, left, top, w, h)
  }
  function at(g, x, y, sx, sy, angle, paint) {
    g.save(); g.translate(x, y); if (angle) g.rotate(angle); g.scale(sx, sy); paint(); g.restore()
  }
  const dot = (g, x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill() }
  function stroke(g, color, width, path) { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); path(); g.stroke() }

  function paintTreat(g, index, x, y, size, tilt = 0) {
    const { image, k } = treats
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(size, size)
    g.drawImage(image, index % 10 * 72 * k, Math.floor(index / 10) * 128 * k, 72 * k, 128 * k, -36, -116, 72, 128)
    g.restore()
  }

  function paintArm(g, c, i) {
    const { sx, dx, dy, length } = armOf(c, i)
    // Spare length goes into an elbow that drops down and back.
    const slack = Math.sqrt(Math.max(0, c.reach ** 2 - length ** 2)) * 0.4, back = c.view ? -c.view : i ? 1 : -1
    let nx = -dy / length, ny = dx / length
    if (nx * back * 0.8 + ny * 0.7 < 0) { nx = -nx; ny = -ny }
    g.save()
    g.translate(sx, SHOULDER_Y)
    stroke(g, c.ink, 21, () => { g.moveTo(0, 0); g.quadraticCurveTo(dx / 2 + nx * slack, dy / 2 + ny * slack, dx, dy) })
    g.translate(dx, dy)
    if (c.treat?.hand === i) paintTreat(g, c.treat.index, c.treat.dx / c.size, c.treat.dy / c.size, c.treat.size / c.size, c.treat.tilt)
    dot(g, 0, 0, 12.5, 12.5, c.ink)
    g.restore()
  }

  function paintHead(g, c) {
    const { who, headView: v } = c, [rx, ry] = who.head
    const cos = v ? SIDE.cos : 1, sin = v ? SIDE.sin * v : 0
    const across = (x, z) => x * cos + z * sin
    const inside = paint => { g.save(); g.beginPath(); g.ellipse(0, 0, rx - 1.5, ry - 1.5, 0, 0, TAU); g.clip(); paint(); g.restore() }

    g.save()
    g.translate(c.view * 4 + v * 3, HEAD_Y + 38 + c.dip)
    g.rotate(c.tilt)
    g.translate(0, -38)

    const ears = who.parts.ear ? [-1, 1].map(side => {
      const [ex, ey, tilt] = who.ears, near = side !== v, wide = v ? (near ? 0.95 : 0.62) : 1
      return { x: across(side * ex, -9), y: ey, near, paint() { at(g, this.x, ey, side * wide, 1, side * (tilt * Math.PI / 180 * wide + c.flop * (who.floppy ?? 0.4)), () => put(g, c, 'ear')) } }
    }) : []
    const crest = () => at(g, across(0, 0), -ry + 7, 1, 1, c.flop * 0.4, () => put(g, c, 'crest'))

    if (who.parts.mane) at(g, -9 * sin, 2, 1, 1, 0, () => put(g, c, 'mane'))
    if (who.parts.crest && !who.crestInFront) crest()
    if (v) for (const ear of ears) if (!ear.near) ear.paint()
    if (who.parts.mane) at(g, 11 * sin, 0, 1, 1, 0, () => put(g, c, 'skull')); else put(g, c, 'skull')
    if (who.parts.patch) inside(() => at(g, rx * 0.7 * sin, 0, v ? 0.86 : 1, 1, 0, () => put(g, c, 'patch')))
    for (const ear of ears) if (!v || ear.near) ear.paint()

    inside(() => {
      g.globalAlpha = 0.5
      for (const side of [-1, 1]) if (side !== v) dot(g, across(side * 43, 42), 17, v ? 9 : 10, 7, '#f08d8d')
      g.globalAlpha = 1
    })
    if (who.parts.muzzle) at(g, across(0, rx * 0.8), who.muzzleY, who.trunk && v ? -v : 1, 1, who.trunk ? c.flop * 0.5 : 0, () => put(g, c, 'muzzle'))

    const front = across(0, rx * 0.84)
    if (who.mouth !== false) at(g, front, who.mouthY ?? (who.nose?.[2] ?? 14) + 10, v ? 0.9 : 1, 1, 0, () => {
      if (c.open) { dot(g, 0, 4, 8.5, 9, '#8b4a4d'); dot(g, 0, 9, 5, 3.5, '#ee9a9a') }
      else if (who.grin) { const wide = v ? 21 : 34; stroke(g, DARK, 3, () => { g.moveTo(-wide, -13); g.quadraticCurveTo(0, 18, wide, -13) }) }
      else if (who.nose && !who.mouthY) stroke(g, DARK, 3, () => { g.moveTo(-9, 0); g.quadraticCurveTo(-4.5, 7, 0, 0); g.quadraticCurveTo(4.5, 7, 9, 0) })
      else stroke(g, DARK, 3, () => { g.moveTo(-10, -2); g.quadraticCurveTo(0, 6, 10, -2) })
    })
    if (who.nose) { const [nx, ny, y, color = DARK] = who.nose; dot(g, front, y, nx, ny, color) }
    if (who.nostrils) for (const side of [-1, 1]) dot(g, front + side * 9, who.muzzleY - 6, 3, 3, '#a9744a')

    const eye = (x, y, size) => {
      if (c.joy) stroke(g, DARK, 3.4, () => { g.moveTo(x - 8, y + 3); g.quadraticCurveTo(x, y - 8, x + 8, y + 3) })
      else if (c.shut) stroke(g, DARK, 3.4, () => { g.moveTo(x - 7, y + 1); g.quadraticCurveTo(x, y + 5, x + 7, y + 1) })
      else { dot(g, x, y, size, size * 1.12, DARK); dot(g, x - 2, y - 2.6, 2.3, 2.3, '#fff') }
    }
    if (who.bigEyes) for (const ear of ears) { dot(g, ear.x + v * 2, ear.y - 1, 16, 16.5, '#fff'); eye(ear.x + v * 6, ear.y, 8.5) }
    else for (const side of [-1, 1]) eye(across(side * 24, rx * 0.72), -3, 6.8)

    if (who.parts.crest && who.crestInFront) crest()
    g.restore()
  }

  // `arm`: leave one arm out (it is painted by paintReach), or null for the whole character.
  function start(c, canvas, g) {
    const density = pixels * c.size, w = Math.ceil(BOX.w * density), h = Math.ceil(BOX.h * density)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      canvas.style.width = `calc(${BOX.w * c.size} * var(--u))`
      canvas.style.height = `calc(${BOX.h * c.size} * var(--u))`
      canvas.style.margin = `calc(${-BOX.y * c.size} * var(--u)) 0 0 calc(${-BOX.x * c.size} * var(--u))`
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, w, h)
    g.setTransform(density, 0, 0, density, BOX.x * density, BOX.y * density)
    c.ink = g.createPattern(tiles.get(c.name), 'repeat')
    c.ink.setTransform(new DOMMatrix().scale(1 / sheet.k).translate(-40, -40))
    g.scale(1 - c.squash * 0.6, 1 + c.squash)
    g.rotate(c.lean)
    g.translate(0, c.sink / c.size)
  }

  function paint(c) {
    const { g, view: v } = c, cos = v ? SIDE.cos : 1, sin = v ? SIDE.sin * v : 0
    start(c, c.canvas, g)

    if (c.who.parts.tail) { const way = v ? -v : 1; at(g, -40 * sin, -44, way * (v ? 0.9 : 0.6), 1, c.tail * way, () => put(g, c, 'tail')) }
    const arms = [0, 1].filter(i => i !== c.reaching)
    const onTop = i => c.treat?.hand === i || c.hands[i].y < -114
    for (const i of arms) if (isFar(c, i) && !onTop(i)) paintArm(g, c, i)

    // Far leg first
    const hops = c.gait === GAITS.hop
    for (const side of v ? [v, -v] : [-1, 1]) {
      const hip = side * 21 * cos, stride = (hops ? 1 : side) * c.swing * 15, lift = c.raised && (hops || side === c.foot) ? 11 : c.hop ? 5 : 0
      const x = hip + stride * sin * 1.6 + 5 * sin, y = -11 + (v ? 0 : stride * 0.22) - lift
      stroke(g, c.ink, 27, () => { g.moveTo(hip, -34); g.lineTo(x - 5 * sin, y - 6) })
      at(g, x, y, 1, 1, 0, () => put(g, c, 'foot'))
    }

    at(g, 0, BODY.y, 1, 1, 0, () => {
      put(g, c, 'body')
      g.beginPath(); g.ellipse(0, 0, BODY.rx - 1, BODY.ry - 1, 0, 0, TAU); g.clip()
      at(g, BODY.rx * 0.6 * sin, 7, v ? 0.86 : 1, 1, 0, () => put(g, c, 'belly'))
    })
    for (const i of arms) if (!isFar(c, i) && !onTop(i)) paintArm(g, c, i)
    paintHead(g, c)
    for (const i of arms) if (onTop(i)) paintArm(g, c, i)
    if (c.reaching !== undefined && c.over) { start(c, c.over, c.overG); paintArm(c.overG, c, c.reaching) }
  }

  return { load, resize, character, update, draw, paint, paintTreat, walk, jump, handAt, clamp, SHOULDER_Y }
})()
