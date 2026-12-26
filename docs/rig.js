// Jointed characters drawn from the painted parts in img/cast.webp (listed in cast.js).
// Bodies and heads are treated as round, so a turn slides the face, belly, ears and tail around them.
//
// Angles: 0 faces the viewer, +90 degrees faces right, 180 faces away (toward the truck), -90 faces left.
// A character's own units: feet at y 0, up is negative, about 240 tall.

const Rig = (() => {
  const TAU = Math.PI * 2
  const DARK = '#4d5357'
  const BODY = { y: -76, rx: 47, ry: 57 }
  const SHOULDER = { x: 38, y: -108 }
  const HEAD_Y = -180
  const GRAVITY = 1500

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
  const wrap = angle => angle - TAU * Math.round(angle / TAU)

  // Moves object[key] toward a target like a well damped spring that takes about `time` seconds.
  function damp(object, key, target, time, dt) {
    const speeds = object.speeds ??= {}
    const w = 2 / time
    const decay = Math.exp(-w * dt)
    const gap = object[key] - target
    const pull = ((speeds[key] ?? 0) + w * gap) * dt
    speeds[key] = ((speeds[key] ?? 0) - w * pull) * decay
    object[key] = target + (gap + pull) * decay
  }
  const dampAngle = (object, key, target, time, dt) => damp(object, key, object[key] + wrap(target - object[key]), time, dt)

  let atlas
  const limbs = new Map()
  function load(image) {
    atlas = image
    for (const [name, who] of Object.entries(CAST.who)) {
      const [x, y, , , w, h] = who.parts.limb
      const inset = 8, tile = document.createElement('canvas')
      tile.width = tile.height = (w - inset * 2) * CAST.scale
      tile.getContext('2d').drawImage(image, (x + inset) * CAST.scale, (y + inset) * CAST.scale, tile.width, tile.height, 0, 0, tile.width, tile.height)
      limbs.set(name, tile)
    }
  }

  function character(name, x, y, scale = 1) {
    return {
      name, who: CAST.who[name], x, y, size: CAST.who[name].scale * scale, reachLength: 78,
      turn: 0, head: 0, pitch: 0, roll: 0, lean: 0,
      face: 0, look: null, lookUp: 0, // where the body and head want to point; look null means "with the body"
      route: [], pace: 130, speed: 0, phase: Math.random(), gait: 0,
      hop: 0, hopSpeed: 0, crouch: 0, squash: 0, squashSpeed: 0, sink: 0, sinkTo: 0,
      hands: [{ x: -48, y: -44, z: 0 }, { x: 48, y: -44, z: 0 }], poses: [null, null], elbows: { 0: 1, 1: 1 },
      flop: 0, flopSpeed: 0, tailSide: 1, sway: Math.random() * TAU, blink: 1 + Math.random() * 3, joy: 0, joyTo: 0, open: 0, openTo: 0,
      treat: null, clock: Math.random() * 10,
    }
  }

  /* ---------- movement ---------- */

  const DEPTH = 2.6 // one step up the screen covers this much more ground than a step sideways

  function walk(c, route, hurry = 1) {
    c.route = route
    let length = 0, from = c
    for (const stop of route) { length += Math.hypot(stop.x - from.x, (stop.y - from.y) * DEPTH); from = stop }
    c.pace = clamp(length * 0.2, 125, 265) * hurry
  }
  const jump = (c, height) => { if (!c.hop && !c.crouch) { c.crouch = 0.13; c.hopHeight = height } }

  function feet(c) {
    const reach = 12 + Math.min(14, c.speed / c.size * 0.05)
    return { reach, step: i => {
      const p = (c.phase + i * 0.5) % 1
      if (p < 0.5) return { forward: reach * (1 - 4 * p) * c.gait, lift: 0 }
      const q = (p - 0.5) * 2
      return { forward: -reach * Math.cos(Math.PI * q) * c.gait, lift: Math.sin(Math.PI * q) * 13 * c.gait }
    } }
  }

  function update(c, dt) {
    c.clock += dt

    // Follow the route: speed up, ease into the last stop, and turn the body the way it is going.
    let heading = c.face, wanted = 0
    const stop = c.route[0]
    if (stop) {
      const dx = stop.x - c.x, dy = (stop.y - c.y) * DEPTH, distance = Math.hypot(dx, dy), last = c.route.length === 1
      wanted = last ? Math.min(c.pace, 28 + distance * 2.2) : c.pace
      if (distance < (last ? 2.5 : 34)) c.route.shift()
      else {
        heading = Math.atan2(dx, dy)
        const step = Math.min(distance, c.speed * dt) / distance
        c.x += dx * step
        c.y += dy * step / DEPTH
      }
    }
    damp(c, 'speed', wanted, 0.3, dt)
    dampAngle(c, 'turn', heading, stop ? 0.3 : 0.42, dt)

    // The feet cover exactly the ground the body does, and shuffle when turning on the spot.
    const spin = Math.abs(c.speeds.turn)
    damp(c, 'gait', clamp(c.speed / 60 + (spin > 0.7 ? 0.5 : 0), 0, 1), 0.16, dt)
    c.phase = (c.phase + c.speed * dt / (4 * feet(c).reach * c.size) + spin * dt * 0.16) % 1

    // The head leads: it turns faster than the body but never past the shoulder.
    const look = c.look ?? heading
    const neck = clamp(wrap(look - c.turn), -1.25, 1.25)
    dampAngle(c, 'head', c.turn + neck, 0.26, dt)
    damp(c, 'pitch', c.lookUp, 0.28, dt)
    damp(c, 'roll', c.rollTo ?? Math.sin(c.clock * 0.9 + c.sway) * 0.025, 0.3, dt)
    damp(c, 'lean', Math.sin(c.turn) * c.speed * 0.00035, 0.25, dt)
    damp(c, 'sink', c.sinkTo, 0.26, dt)
    damp(c, 'joy', c.joyTo, 0.12, dt)
    damp(c, 'open', c.openTo, 0.12, dt)
    if (Math.abs(Math.sin(c.turn)) > 0.3) damp(c, 'tailSide', -Math.sign(Math.sin(c.turn)), 0.2, dt)
    c.blink -= dt
    if (c.blink < -0.15) c.blink = 1.5 + Math.random() * 3.5

    // Hops: crouch first, fly, then squash on landing.
    let press = 0
    if (c.crouch) {
      press = -0.13
      c.crouch = Math.max(0, c.crouch - dt)
      if (!c.crouch) c.hopSpeed = Math.sqrt(2 * GRAVITY * c.hopHeight), c.hop = 0.01
    } else if (c.hop) {
      c.hopSpeed -= GRAVITY * dt
      c.hop += c.hopSpeed * dt
      press = clamp(c.hopSpeed * 0.0002, -0.04, 0.07)
      if (c.hop <= 0) { c.squashSpeed = c.hopSpeed * 0.0045; c.hop = c.hopSpeed = 0 }
    }
    c.squashSpeed += ((press - c.squash) * 420 - c.squashSpeed * 26) * dt
    c.squash += c.squashSpeed * dt

    // Ears and tails follow a beat late.
    const shake = Math.sin(c.phase * TAU * 2) * 0.09 * c.gait - c.hopSpeed * 0.0011
    c.flopSpeed += ((shake - c.flop) * 190 - c.flopSpeed * 11) * dt
    c.flop += c.flopSpeed * dt

    // Arms hang and swing against the legs unless something gives them a pose.
    const { step } = feet(c)
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, hand = c.hands[i]
      const swing = step(1 - i).forward * 1.25
      const breath = Math.sin(c.clock * 1.8 + c.sway) * 1.5
      const target = c.poses[i] ?? { x: side * (50 - c.gait * 4), y: -42 + breath - Math.abs(swing) * 0.3, z: swing + 4 }
      const goal = target.world ? toLocal(c, target.world) : target
      const time = c.poses[i] ? target.time ?? 0.24 : c.gait > 0.4 ? 0.09 : 0.24
      for (const axis of ['x', 'y', 'z']) damp(hand, axis, goal[axis], time, dt)

      // Elbows bend down and away from the body, swinging over smoothly when that side changes.
      const { sx, sy, hx, hy } = armOf(c, i), length = Math.hypot(hx - sx, hy - sy) || 1
      const outward = Math.sign(side * Math.cos(c.turn)) * 0.8 - Math.sin(c.turn) * 0.6
      damp(c.elbows, i, (sy - hy) / length * outward + (hx - sx) / length * 0.7 < 0 ? -1 : 1, 0.18, dt)
    }
  }

  /* ---------- where things are ---------- */

  const bob = c => -Math.abs(Math.sin(c.phase * TAU)) * 5 * c.gait
  const spun = (x, z, angle) => [x * Math.cos(angle) + z * Math.sin(angle), -x * Math.sin(angle) + z * Math.cos(angle)] // [screen x, nearness]

  // A point in the scene, as this character's own coordinates, reaching slightly away from the viewer.
  function toLocal(c, { x, y, depth = -16 }) {
    const across = (x - c.x) / c.size, up = (y - c.y + c.hop - c.sink) / c.size
    return { x: across * Math.cos(c.turn) - depth * Math.sin(c.turn), y: up, z: across * Math.sin(c.turn) + depth * Math.cos(c.turn) }
  }

  function armOf(c, i) {
    const side = i ? 1 : -1, hand = c.hands[i]
    const [sx, sd] = spun(side * SHOULDER.x, 0, c.turn), sy = SHOULDER.y + bob(c)
    let [hx, hd] = spun(hand.x, hand.z, c.turn), hy = hand.y + bob(c) * 0.6
    const length = Math.hypot(hx - sx, hy - sy), longest = c.reachLength * 1.12
    if (length > longest) { hx = sx + (hx - sx) * longest / length; hy = sy + (hy - sy) * longest / length }
    return { side, sx, sy, hx, hy, nearness: sd * 0.3 + hd * 0.7 }
  }

  // Where a hand is in the scene.
  function handAt(c, i) {
    const { hx, hy } = armOf(c, i)
    const x = hx * (1 - c.squash * 0.6), y = hy * (1 + c.squash)
    return {
      x: c.x + (x * Math.cos(c.lean) - y * Math.sin(c.lean)) * c.size,
      y: c.y - c.hop + c.sink + (x * Math.sin(c.lean) + y * Math.cos(c.lean)) * c.size,
    }
  }

  /* ---------- drawing ---------- */

  function put(g, c, name) {
    const [x, y, left, top, w, h] = c.who.parts[name], k = CAST.scale
    g.drawImage(atlas, x * k, y * k, w * k, h * k, left, top, w, h)
  }
  function at(g, x, y, sx, sy, angle, draw) {
    g.save(); g.translate(x, y); if (angle) g.rotate(angle); g.scale(sx, sy); draw(); g.restore()
  }
  const dot = (g, x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, TAU); g.fill() }
  function limbInk(g, c) {
    if (!(c.ink && c.inkFor === g)) {
      c.ink = g.createPattern(limbs.get(c.name), 'repeat')
      c.ink.setTransform(new DOMMatrix().scale(1 / CAST.scale).translate(-40, -40))
      c.inkFor = g
    }
    return c.ink
  }

  function drawArm(g, c, i, treats) {
    const { sx, sy, hx, hy } = armOf(c, i)
    const dx = hx - sx, dy = hy - sy, length = Math.hypot(dx, dy) || 1
    // Whatever length is to spare goes into the elbow.
    const slack = Math.sqrt(Math.max(0, c.reachLength ** 2 - length ** 2)) * 0.42 * c.elbows[i]
    const nx = -dy / length, ny = dx / length
    g.save()
    g.translate(sx, sy)
    g.strokeStyle = g.fillStyle = limbInk(g, c)
    g.lineCap = 'round'
    g.lineWidth = 21
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(dx / 2 + nx * slack, dy / 2 + ny * slack, dx, dy); g.stroke()
    g.restore()
    const holding = c.treat?.hand === i
    if (holding) treats(c, hx, hy)
    g.save(); g.translate(hx, hy); g.fillStyle = limbInk(g, c)
    g.beginPath(); g.arc(0, 0, 12.5, 0, TAU); g.fill(); g.restore()
  }

  function drawHead(g, c) {
    const { who } = c, [rx, ry] = who.head
    const cos = Math.cos(c.head), sin = Math.sin(c.head), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch)
    // A point on the head after nodding and turning: [x, y, nearness].
    const spot = (x, y, z) => { const up = y * cp - z * sp, out = y * sp + z * cp; return [x * cos + out * sin, up, -x * sin + out * cos] }
    const around = (angle, y, r = rx * 0.95) => spot(Math.sin(angle) * r, y, Math.cos(angle) * r)
    const inside = draw => { g.save(); g.beginPath(); g.ellipse(0, 0, rx - 1.5, ry - 1.5, 0, 0, TAU); g.clip(); draw(); g.restore() }
    const facing = cos > -0.22

    g.save()
    g.translate(Math.sin(c.turn) * 5 + sin * 3, HEAD_Y + bob(c) * 1.15 + Math.max(0, -c.pitch) * 8)
    g.rotate(c.roll - c.lean * 0.6)

    const ears = who.parts.ear ? [-1, 1].map(side => {
      const [ex, ey, tilt] = who.ears, [x, y, near] = spot(side * ex, ey, -9)
      let open = side * cos - 0.55 * sin
      if (Math.abs(open) < 0.5) open = 0.5 * (Math.sign(open) || 1)
      const way = Math.sign(open)
      return { near, x, y, draw: () => at(g, x, y, open, 1, way * (tilt * Math.PI / 180 * Math.abs(open) + c.flop * (who.floppy ?? 0.4)), () => put(g, c, cos > -0.1 ? 'ear' : 'earBack')) }
    }) : []
    const mane = () => at(g, -13 * sin, 2, 1, 1, 0, () => put(g, c, 'mane'))
    const crest = () => { const [x, y] = spot(0, -ry + 7, 0); at(g, x, y, who.crestInFront ? 1 : Math.max(0.4, Math.abs(cos)), 1, c.flop * 0.3, () => put(g, c, 'crest')) }
    const muzzle = () => {
      const [x, y] = spot(0, who.muzzleY, rx * 0.86)
      const width = 0.55 + 0.45 * Math.max(0, cos)
      at(g, x, y, who.trunk ? width * (sin > 0 ? -1 : 1) : width, 1, who.trunk ? c.flop * 0.5 : 0, () => put(g, c, 'muzzle'))
    }

    if (who.parts.mane) mane()
    if (who.parts.crest && !who.crestInFront) crest()
    for (const ear of ears) if (ear.near < 0) ear.draw()
    if (who.parts.muzzle && facing && cos < -0.03) muzzle()
    if (who.parts.mane) {
      // The face slides out of the mane as the head comes around.
      const shown = clamp((cos + 0.5) / 0.95, 0, 1) ** 0.6
      if (shown) at(g, rx * 0.42 * sin, 0, shown, 1, 0, () => put(g, c, 'skull'))
    } else put(g, c, 'skull')
    if (who.parts.patch && facing) inside(() => { const [, y] = spot(0, 0, rx * 0.5); at(g, rx * 0.78 * sin, y, cos * 0.82 + 0.18, 1, 0, () => put(g, c, 'patch')) })
    for (const ear of ears) if (ear.near >= 0) ear.draw()

    if (facing) {
      inside(() => {
        g.globalAlpha *= 0.5
        for (const angle of [-0.8, 0.8]) { const seen = Math.cos(c.head + angle), [x, y] = around(angle, 17); if (seen > 0.1) dot(g, x, y, 10 * seen, 7, '#f08d8d') }
      })
      if (who.parts.muzzle && cos >= -0.03) muzzle()

      if (who.mouth !== false && cos > 0.12) {
        const [x, y] = spot(0, who.mouthY ?? (who.nose?.[2] ?? 14) + 10, rx * 0.97)
        at(g, x, y, cos, 1, 0, () => {
          g.strokeStyle = DARK; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'
          if (c.open > 0.15) {
            dot(g, 0, 3, 8.5, 9 * c.open, '#8b4a4d'); dot(g, 0, 3 + 5 * c.open, 5, 3.5 * c.open, '#ee9a9a')
          } else if (who.grin) { const wide = 34 - 16 * Math.abs(sin); g.beginPath(); g.moveTo(-wide, -13); g.quadraticCurveTo(0, 18, wide, -13); g.stroke() }
          else if (who.nose && !who.mouthY) { g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-4.5, 7, 0, 0); g.quadraticCurveTo(4.5, 7, 9, 0); g.stroke() }
          else { g.beginPath(); g.moveTo(-10, -2); g.quadraticCurveTo(0, 6, 10, -2); g.stroke() }
        })
      }
      if (who.nose) { const [nx, ny, y0, color = DARK] = who.nose, [x, y] = spot(0, y0, rx - 1); if (cos > -0.12) dot(g, x, y, nx * (0.6 + 0.4 * cos), ny, color) }
      if (who.nostrils) for (const side of [-1, 1]) { const [x, y] = spot(side * 10, who.muzzleY - 6, rx); if (cos > 0.1) dot(g, x, y, 3 * cos, 3, '#a9744a') }

      const shut = c.blink < 0 && c.blink > -0.15
      const eye = (x, y, wide, size) => {
        if (c.joy > 0.5 || shut) {
          g.strokeStyle = DARK; g.lineWidth = 3.4; g.lineCap = 'round'
          g.beginPath()
          if (shut && c.joy <= 0.5) { g.moveTo(x - 7 * wide, y); g.lineTo(x + 7 * wide, y) } else { g.moveTo(x - 8 * wide, y + 3); g.quadraticCurveTo(x, y - 8, x + 8 * wide, y + 3) }
          g.stroke()
        } else { dot(g, x, y, size * wide, size * 1.12, DARK); dot(g, x - 2 * wide, y - 2.6, 2.3 * wide, 2.3, '#fff') }
      }
      if (who.bigEyes) for (const ear of ears) { dot(g, ear.x + sin * 5, ear.y - 1, 16.5 * (0.65 + 0.35 * cos), 16.5, '#fff'); eye(ear.x + sin * 11, ear.y - c.pitch * 7, 0.6 + 0.4 * Math.max(0, cos), 8.5) }
      else for (const angle of [-0.4, 0.4]) { const seen = Math.cos(c.head + angle), [x, y] = around(angle, -3); if (seen > 0.14) eye(x, y, Math.sqrt(seen), 6.8) }
    }
    if (who.parts.crest && who.crestInFront) crest()
    g.restore()
  }

  // `treats` draws what a hand is holding. `arms: false` leaves both arms out.
  function draw(g, c, treats, { arms = true } = {}) {
    const cos = Math.cos(c.turn), sin = Math.sin(c.turn), lift = bob(c), { step } = feet(c)
    g.save()
    g.translate(c.x, c.y - c.hop + c.sink)
    g.scale(c.size * (1 - c.squash * 0.6), c.size * (1 + c.squash))
    g.rotate(c.lean)

    const tail = () => {
      if (!c.who.parts.tail) return
      const wide = c.tailSide * Math.max(0.55, Math.abs(sin))
      at(g, -40 * sin, -44 + lift, wide, 1, (c.flop * 0.8 + Math.sin(c.clock * 3 + c.sway) * 0.07) * Math.sign(wide), () => put(g, c, 'tail'))
    }
    const list = arms ? [0, 1].map(i => ({ i, ...armOf(c, i) })) : []
    const far = arm => arm.nearness < -8
    const overFace = arm => !far(arm) && (c.treat?.hand === arm.i || arm.hy < -118)

    if (cos > 0) tail()
    for (const arm of list) if (far(arm)) drawArm(g, c, arm.i, treats)

    const legs = [0, 1].map(i => {
      const { forward, lift: up } = step(i), side = i ? 1 : -1
      const [hip, near] = spun(side * 21, 0, c.turn)
      return { hip, near: near + forward * cos, x: hip + forward * sin + 6 * sin, y: -11 + forward * cos * 0.32 - up }
    }).sort((a, b) => a.near - b.near)
    for (const leg of legs) {
      g.save(); g.translate(leg.hip, 0); g.strokeStyle = limbInk(g, c); g.lineWidth = 27; g.lineCap = 'round'
      g.beginPath(); g.moveTo(0, -34 + lift); g.lineTo(leg.x - leg.hip - 5 * sin, leg.y - 6); g.stroke(); g.restore()
      at(g, leg.x, leg.y, 0.84 + 0.16 * Math.abs(sin), 1, 0, () => put(g, c, 'foot'))
    }

    const breath = 1 + Math.sin(c.clock * 1.8 + c.sway) * 0.008
    at(g, 0, BODY.y + lift, 0.95 + 0.05 * Math.abs(cos), breath, 0, () => {
      put(g, c, 'body')
      if (cos > -0.2) {
        g.beginPath(); g.ellipse(0, 0, BODY.rx - 1, BODY.ry - 1, 0, 0, TAU); g.clip()
        at(g, BODY.rx * 0.72 * sin, 7, cos * 0.82 + 0.18, 1, 0, () => put(g, c, 'belly'))
      }
    })
    if (cos <= 0) tail()

    for (const arm of list) if (!far(arm) && !overFace(arm)) drawArm(g, c, arm.i, treats)
    drawHead(g, c)
    for (const arm of list) if (overFace(arm)) drawArm(g, c, arm.i, treats)
    g.restore()
  }

  // One arm on its own, for reaching out over the counter.
  function drawArmOnly(g, c, i, treats) {
    g.save()
    g.translate(c.x, c.y - c.hop + c.sink)
    g.scale(c.size * (1 - c.squash * 0.6), c.size * (1 + c.squash))
    g.rotate(c.lean)
    drawArm(g, c, i, treats)
    g.restore()
  }

  const shadow = (g, c) => {
    const spread = 1 - Math.min(0.45, c.hop / 130)
    g.fillStyle = 'rgb(120 58 50 / .17)'
    g.beginPath(); g.ellipse(c.x, c.y - 2, 56 * c.size * spread, 10 * c.size * spread, 0, 0, TAU); g.fill()
  }

  return { load, character, update, walk, jump, draw, drawArmOnly, shadow, handAt, damp, dampAngle, clamp, wrap, SHOULDER }
})()
