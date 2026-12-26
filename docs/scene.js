// The show: the bear drives in, parks, walks to the back of the truck and hands out ice cream. Animals wander up
// from different directions, crowd around, take one each, enjoy it together, and head off their own ways.
//
// Everything is in the artwork's units (the truck is 1080 wide). rig.js moves and draws the characters.

{
  const { character, update, walk, jump, handAt, damp, clamp } = Rig
  const COUNTER = 496 // height of the truck's counter
  const HANDOFF = 560 // height where paws meet
  const BEHIND = 752 // walking line behind the truck
  const FRONT = 824 // walking line in front of everyone
  const SLOTS = { left: [652, 516], right: [788, 926] } // where animals gather, inner spots first
  const ANIMAL_SIZE = 1.15

  const scene = document.querySelector('.scene')
  const canvas = scene.querySelector('canvas')
  const g = canvas.getContext('2d')
  const dialog = document.querySelector('dialog')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  const between = (low, high) => low + Math.random() * (high - low)
  const chance = odds => Math.random() < odds
  const shuffle = list => list.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item)
  function* deal(items) { for (;;) yield* shuffle(items) } // everything once before any repeats
  const nextTreat = deal([...Array(50).keys()])
  const nextAnimal = deal(Object.keys(CAST.who).filter(name => name !== 'bear'))

  /* ---------- the truck ---------- */

  const truck = { time: 0, trip: 4, start: 0, off: 0, speed: 0, rolled: 0, parked: 0, tilt: 0, tiltSpeed: 0, strings: 0.2, stringsSpeed: 0 }
  function sendTruck() {
    truck.start = truck.off = view.right - 40
    truck.trip = 3 + truck.start * 0.0009
    truck.speed = truck.start * 2.4 / truck.trip
  }
  function updateTruck(dt) {
    let braking = 0
    if (truck.time < truck.trip) {
      truck.time = Math.min(truck.trip, truck.time + dt)
      const before = truck.off
      truck.off = truck.start * (1 - truck.time / truck.trip) ** 2.4
      truck.rolled += before - truck.off
      const speed = (before - truck.off) / dt
      braking = clamp((truck.speed - speed) / dt, 0, 420)
      truck.speed = speed
    } else {
      truck.speed = 0
      truck.parked += dt
    }
    // The nose dips under braking, then the springs settle.
    truck.tiltSpeed += ((braking * 0.00007 - truck.tilt) * 130 - truck.tiltSpeed * 7) * dt
    truck.tilt += truck.tiltSpeed * dt
    const drift = truck.speed * 0.0004 + Math.sin(clock * 0.8) * 0.022 + Math.sin(clock * 0.47) * 0.016
    truck.stringsSpeed += ((drift - truck.strings) * 12 - truck.stringsSpeed * 2.4) * dt
    truck.strings += truck.stringsSpeed * dt
  }

  /* ---------- ice cream ---------- */

  const TREAT = { wide: 72, tall: 128, columns: 10 }
  function drawTreat(index, x, y, size, tilt = 0) {
    const k = pictures.treats.naturalWidth / (TREAT.wide * TREAT.columns)
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(size, size)
    g.drawImage(pictures.treats, index % 10 * TREAT.wide * k, Math.floor(index / 10) * TREAT.tall * k, TREAT.wide * k, TREAT.tall * k, -36, -116, TREAT.wide, TREAT.tall)
    g.restore()
  }
  const drawHeld = (c, x, y) => drawTreat(c.treat.index, x + c.treat.dx / c.size, y + c.treat.dy / c.size, c.treat.size / c.size, c.treat.tilt)
  function updateTreat(c, dt) {
    if (!c.treat) return
    damp(c.treat, 'dx', 0, 0.2, dt)
    damp(c.treat, 'dy', 0, 0.2, dt)
    damp(c.treat, 'size', c === bear ? 1 : 1.2, 0.5, dt)
    damp(c.treat, 'tilt', c.treat.tiltTo ?? 0, 0.3, dt)
  }
  const shelf = [478, 524, 774, 818].map(x => ({ x, index: nextTreat.next().value }))

  /* ---------- the bear ---------- */

  const bear = character('bear', 368, 566)
  bear.reachLength = 104
  bear.face = bear.turn = bear.head = -1.3
  const job = { step: 'drive', t: 0, guest: null, hand: 1, over: false }
  const go = step => { job.step = step; job.t = 0 }
  const wave = (i, high = -158) => ({ x: (i ? 1 : -1) * (64 + Math.sin(clock * 9) * 13), y: high, z: 14, time: 0.14 })

  function directBear(dt) {
    job.t += dt
    const side = job.hand ? 1 : -1
    if (job.step === 'drive') {
      bear.poses = [{ x: -13, y: -114, z: 50 }, { x: 13, y: -110, z: 50 }]
      bear.look = -1.3 + Math.sin(clock * 1.3) * 0.12
      if (truck.parked > 0.45) go('hello')
    } else if (job.step === 'hello') {
      // Turn in the driver's seat and wave through the window.
      bear.face = -0.5
      bear.look = 0
      bear.joyTo = job.t > 0.35 ? 1 : 0
      bear.poses = [null, job.t > 0.3 ? wave(1, -140) : null]
      if (job.t > 1.5) { bear.poses = [null, null]; bear.joyTo = 0; bear.look = null; walk(bear, [{ x: 650, y: 582 }], 1.15); go('toBack') }
    } else if (job.step === 'toBack') {
      if (!bear.route.length) go('idle')
    } else if (job.step === 'idle') {
      bear.face = 0
      bear.sinkTo = 0
      bear.lookUp = -0.12
      const next = guests.filter(guest => guest.state === 'wait' && guest.t > 0.5).sort((a, b) => b.t - a.t)[0]
      const arriving = guests.find(guest => guest.state === 'arrive' && Math.abs(guest.x - 650) < 620)
      const leaving = guests.find(guest => guest.state === 'leave' && guest.t < 2.6)
      const watched = leaving ?? arriving ?? guests[0]
      bear.look = watched ? Math.atan2(watched.x - bear.x, 260) : 0
      const waving = leaving || (arriving && job.t < 2.2)
      bear.poses = [null, waving && job.t > 0.25 ? wave(1) : null]
      bear.joyTo = waving ? 1 : 0
      if (next && job.t > 0.25) serve(next)
    } else if (job.step === 'walkOver') {
      bear.look = bear.route.length ? null : Math.atan2(job.guest.x - bear.x, 200)
      if (!bear.route.length) { bear.face = 0; go('dip') }
    } else if (job.step === 'dip') {
      // Duck below the counter for an ice cream.
      bear.sinkTo = 40
      bear.look = side * 0.25
      bear.lookUp = -0.5
      bear.poses[job.hand] = { x: side * 34, y: -40, z: 30 }
      if (job.t > 0.42 && !bear.treat) bear.treat = { index: nextTreat.next().value, hand: job.hand, size: 1, tilt: 0, dx: 0, dy: 0 }
      if (job.t > 0.52) go('show')
    } else if (job.step === 'show') {
      bear.sinkTo = -14
      bear.lookUp = 0.05
      bear.joyTo = 1
      bear.poses[job.hand] = { x: side * 74, y: -128, z: 20, time: 0.3 }
      if (job.t > 0.3) job.guest.state = 'reach'
      if (job.t > 0.62) { job.over = true; go('offer') }
    } else if (job.step === 'offer') {
      // Lean out over the counter and hold it until the animal has it.
      bear.sinkTo = -10
      bear.joyTo = 0
      bear.look = clamp(Math.atan2(job.guest.x - bear.x, 90), -0.8, 0.8)
      bear.lookUp = -0.42
      bear.poses[job.hand] = { world: { ...job.at, depth: 20 }, time: 0.42 }
      const paw = handAt(bear, job.hand)
      if (Math.hypot(paw.x - job.at.x, paw.y - job.at.y) < 12 || job.t > 1.1) job.guest.ready = true
      if (!bear.treat) go('release')
    } else if (job.step === 'release') {
      bear.joyTo = 1
      if (job.t > 0.14) bear.poses[job.hand] = { x: side * 50, y: -138, z: 20, time: 0.34 }
      if (handAt(bear, job.hand).y < COUNTER - 18) { job.over = false; bear.poses = [null, null]; go('idle') }
    }
  }

  function serve(guest) {
    // Meet on the side of the animal nearest the middle of the window.
    const inward = guest.x > 660 ? -1 : 1
    job.guest = guest
    job.hand = guest.x > 660 ? 1 : 0
    job.at = guest.meet = { x: clamp(guest.x + inward * 74, 482, 840), y: HANDOFF }
    guest.inward = inward
    bear.poses = [null, null]
    bear.joyTo = 0
    walk(bear, [{ x: clamp(job.at.x + (job.hand ? -30 : 30), 520, 778), y: 582 }])
    go('walkOver')
  }

  /* ---------- the animals ---------- */

  let guests = []
  const party = { stage: 'waiting', t: 0 }

  function invite() {
    const sides = chance(0.5) ? ['left', 'right', 'left', 'right'] : ['right', 'left', 'right', 'left']
    const taken = { left: 0, right: 0 }
    let delay = 0
    for (const side of sides) {
      const name = nextAnimal.next().value
      // Small animals stand in front so tall ones don't hide them.
      const spot = { x: SLOTS[side][taken[side]++] + between(-10, 10), y: 818 - (CAST.who[name].scale - 0.84) * 55 + between(-3, 3) }
      const away = side === 'left' ? view.left - 120 : view.right + 120
      const across = side === 'left' ? view.right + 120 : view.left - 120
      const guest = character(name, away, between(802, 820), ANIMAL_SIZE)
      let route = [spot]
      if (chance(0.3)) {
        // Come the long way: behind the truck, around its end, and up to the window.
        guest.x = across
        guest.y = BEHIND
        const end = side === 'left' ? -25 : 985
        route = [{ x: end, y: BEHIND }, { x: end + (side === 'left' ? -12 : 14), y: 790 }, spot]
      }
      guest.turn = guest.head = guest.x < 480 ? Math.PI / 2 : -Math.PI / 2
      Object.assign(guest, { full: guest.size, state: 'coming', t: 0, delay, plan: route, tempo: between(0.92, 1.12), glance: between(0.5, 1.5), slant: between(-0.3, 0.3) })
      delay += between(0.5, 1.3)
      guests.push(guest)
    }
    party.stage = 'gathering'
    party.t = 0
  }

  function sendOff() {
    const ways = shuffle(['left', 'right', 'left', 'right'])
    shuffle(guests).forEach((guest, i) => {
      guest.leaveIn = 0.2 + i * between(0.6, 1)
      guest.way = ways[i]
    })
    party.stage = 'leaving'
    party.t = 0
  }

  function directParty(dt) {
    party.t += dt
    if (party.stage === 'waiting' && truck.time > truck.trip - 1.4 && party.t > 1) invite()
    else if (party.stage === 'gathering' && guests.every(guest => guest.state === 'enjoy' && guest.t > 2.4)) sendOff()
    else if (party.stage === 'leaving' && guests.every(guest => guest.state === 'leave' && guest.t > 2)) { party.stage = 'waiting'; party.t = 0 }
  }

  const toward = (c, x, depth) => Math.atan2(x - c.x, depth)
  const neighbor = c => guests.filter(other => other !== c && Math.abs(other.x - c.x) < 260).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0]

  function directGuest(c, dt) {
    c.t += dt
    c.size = c.full * (1 + (c.y - 808) * 0.0021)

    if (c.state === 'coming') {
      if (c.t > c.delay) { walk(c, c.plan, c.tempo); c.state = 'arrive'; c.t = 0 }
    } else if (c.state === 'arrive') {
      // Watch the window once it is near.
      const near = c.y > 780 && Math.abs(c.x - 660) < 460
      c.look = near ? toward(c, bear.x, -150) : null
      c.lookUp = near ? 0.22 : 0.04
      if (!c.route.length) { c.state = 'wait'; c.t = 0 }
    } else if (c.state === 'wait') {
      // Stand facing the truck, look up at the bear, peek at friends, bounce a little.
      const facing = toward(c, bear.x, -110)
      c.face = Math.sign(facing || 1) * Math.min(Math.abs(facing), 2.35) + c.slant
      c.glance -= dt
      if (c.glance < 0) {
        c.glance = between(0.9, 2.2)
        const friend = neighbor(c)
        c.watching = friend && chance(0.4) ? friend : bear
        if (chance(0.35)) jump(c, between(7, 15))
      }
      c.look = c.watching && c.watching !== bear ? toward(c, c.watching.x, 45) : toward(c, bear.x, -110)
      c.lookUp = c.watching && c.watching !== bear ? 0.05 : 0.36
    } else if (c.state === 'reach') {
      // Turn right to the truck and stretch up for it, with a hop if it is too high.
      // Three-quarters away, so the face still shows as it looks up at the ice cream.
      c.face = c.inward * 2.05
      c.look = c.inward * 1.68
      c.lookUp = 0.46
      c.openTo = 1
      const hand = c.reaching ??= Math.cos(c.face) * c.inward > 0 ? 1 : 0
      c.poses[hand] = { world: { x: c.meet.x, y: c.meet.y + (c.ready ? 4 : 40) }, time: c.ready ? 0.16 : 0.36 }
      c.poses[1 - hand] = { x: (hand ? -1 : 1) * 44, y: -92, z: 34, time: 0.4 }
      if (!c.ready) { c.readyFor = 0; return }
      c.readyFor += dt
      if (!c.jumped) {
        c.jumped = true
        const arm = c.reachLength * 1.1 * c.size, aside = Math.abs(c.meet.x - c.x) - Rig.SHOULDER.x * c.size
        const short = c.y + Rig.SHOULDER.y * c.size - Math.sqrt(Math.max(0, arm ** 2 - aside ** 2)) - c.meet.y
        if (short > 3) { jump(c, short + 8); c.hopping = true }
      }
      const mine = handAt(c, hand), its = handAt(bear, job.hand)
      const touching = Math.hypot(mine.x - its.x, mine.y - its.y) < 17
      const atTop = c.hopping && c.hop > 1 && c.hopSpeed < 40
      if (touching || atTop || c.readyFor > 0.8) {
        c.treat = { ...bear.treat, speeds: {}, hand, dx: its.x - mine.x + bear.treat.dx, dy: its.y - mine.y + bear.treat.dy }
        bear.treat = null
        c.state = 'enjoy'
        c.t = 0
        c.lick = between(1.5, 2)
        c.smileAt = between(-0.45, 0.45)
      }
    } else {
      // Has an ice cream: hold it at the side, and lower it to the mouth for a lick.
      const { hand } = c.treat, side = hand ? 1 : -1
      c.openTo = 0
      c.poses[1 - hand] = null
      c.lick -= dt
      const licking = c.lick < 0.95 && c.lick > 0 && c.t > 0.8
      if (c.lick < 0) c.lick = between(1.9, 3.4)
      c.poses[hand] = licking ? { x: side * 25, y: -66 + Math.sin(clock * 11) * 3, z: 56, time: 0.26 } : { x: side * 61, y: -88, z: 30, time: 0.36 }
      c.treat.tiltTo = side * Math.cos(c.turn) * (licking ? -0.1 : 0.16)
      c.rollTo = licking ? side * Math.cos(c.turn) * 0.1 : null
      c.joyTo = licking || (c.t > 0.5 && c.t < 1.5) ? 1 : 0

      if (c.state === 'enjoy') {
        if (c.t > 0.3) {
          c.face = c.smileAt
          c.glance -= dt
          if (c.glance < 0) { c.glance = between(1, 2.4); c.watching = chance(0.5) ? neighbor(c) : null }
          c.look = licking || c.t < 1.5 ? null : c.watching ? toward(c, c.watching.x, 70) : 0
          c.lookUp = licking ? -0.16 : 0.03
        }
        if (c.t > 0.8 && !c.cheered) { c.cheered = true; jump(c, 13) }
        if (party.stage === 'leaving' && party.t > c.leaveIn) {
          c.state = 'leave'
          c.t = 0
          const out = c.way === 'left' ? view.left - 130 : view.right + 130
          const stroll = [{ x: c.x + (c.way === 'left' ? -80 : 80), y: FRONT }, { x: out, y: between(802, 822) }]
          const around = c.way === 'left' && c.x > 700 && chance(0.6) // out of sight behind the truck
          walk(c, around ? [{ x: 985, y: 816 }, { x: 1004, y: BEHIND + 14 }, { x: 960, y: BEHIND }, { x: out, y: BEHIND }] : stroll, c.tempo)
        }
      } else {
        c.look = null
        c.lookUp = 0
      }
    }
  }

  /* ---------- one moment ---------- */

  let clock = 0
  function advance(dt) {
    clock += dt
    updateTruck(dt)
    directParty(dt)
    directBear(dt)
    update(bear, dt)
    updateTreat(bear, dt)
    for (const guest of guests) {
      directGuest(guest, dt)
      if (guest.state === 'coming') continue
      update(guest, dt)
      updateTreat(guest, dt)
    }
    guests = guests.filter(guest => guest.state !== 'leave' || guest.route.length)
  }

  /* ---------- drawing ---------- */

  const view = { left: 0, right: 0 }
  const pictures = {}
  let pixels = 1

  function measure() {
    const unit = scene.clientHeight / 822, wide = scene.clientWidth / unit
    view.left = -((wide - 1080) / 2 + 22)
    view.right = wide + view.left
    pixels = unit * Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(wide * pixels)
    canvas.height = Math.round(922 * pixels)
  }
  const within = (x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(); g.restore() }

  function drawTruck() {
    g.save()
    g.translate(truck.off, 0)
    g.fillStyle = 'rgb(120 58 50 / .14)'
    g.beginPath(); g.ellipse(484, 787, 415, 15, 0, 0, Math.PI * 2); g.fill()

    // Everything on the springs
    g.save()
    g.translate(484, 722 + Math.sin(truck.rolled * 0.03) * Math.min(1.5, truck.speed * 0.004)); g.rotate(-truck.tilt); g.translate(-484, -722)
    g.save(); g.translate(872, 402); g.rotate(truck.strings); g.drawImage(pictures.balloons, -32, -402, 240, 420); g.restore()
    within(236, 306, 186, 194, () => {
      g.strokeStyle = '#5b6166'; g.lineWidth = 7
      g.beginPath(); g.ellipse(322, 480, 8, 27, -0.25, 0, Math.PI * 2); g.stroke()
      Rig.draw(g, bear, drawHeld)
    })
    g.drawImage(pictures.truck, 0, 0, 1080, 860)
    within(452, 300, 390, COUNTER - 300, () => {
      for (const { x, index } of shelf) drawTreat(index, x, COUNTER, 0.78)
      Rig.draw(g, bear, drawHeld)
    })
    g.drawImage(pictures.awning, 428, 278, 438, 104)
    g.restore()

    for (const x of [252, 716]) { g.save(); g.translate(x, 722); g.rotate(-truck.rolled / 70); g.drawImage(pictures.wheel, -72, -72, 144, 144); g.restore() }
    g.restore()
  }

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.setTransform(pixels, 0, 0, pixels, -view.left * pixels, 70 * pixels)
    g.imageSmoothingQuality = 'high'
    const out = guests.filter(guest => guest.state !== 'coming').sort((a, b) => a.y - b.y)
    const show = guest => { Rig.shadow(g, guest); Rig.draw(g, guest, drawHeld) }
    for (const guest of out) if (guest.y < 780) show(guest)
    drawTruck()
    // The bear's reaching arm goes just behind the animal it is serving, in front of anyone further back.
    let reaching = job.over
    const reach = () => { if (reaching) Rig.drawArmOnly(g, bear, job.hand, drawHeld); reaching = false }
    for (const guest of out) if (guest.y >= 780) { if (guest === job.guest) reach(); show(guest) }
    reach()
  }

  /* ---------- start ---------- */

  async function picture(name) {
    const image = new Image()
    image.src = `img/${name}.webp`
    await image.decode()
    pictures[name] = image
  }

  Promise.all(['truck', 'balloons', 'wheel', 'awning', 'treats', 'cast'].map(picture)).then(() => {
    Rig.load(pictures.cast)
    measure()
    sendTruck()
    new ResizeObserver(() => { measure(); draw() }).observe(scene)
    if (still) {
      // No motion: skip ahead to everyone enjoying their ice cream, and show that one picture.
      for (let i = 0; i < 3600 && party.stage !== 'leaving'; i++) advance(1 / 30)
      draw()
      return
    }
    let last = performance.now()
    requestAnimationFrame(function frame(now) {
      requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (dialog.open || dt <= 0) return // hold still behind the RSVP window
      advance(dt)
      draw()
    })
  })
}
