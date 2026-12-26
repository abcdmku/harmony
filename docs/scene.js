// The show: the bear drives in, parks, walks to the back of the truck and hands out ice cream. Animals wander up
// from different directions, crowd around the window, take one each, enjoy it together, and head off their own ways.
//
// Everything is in the artwork's units (the truck is 1080 wide). rig.js draws the characters.

{
  const { character, update, walk, jump, handAt, clamp } = Rig
  const OFFER = 548 // height the bear's paw reaches down to
  const GRIP = 52 // the bear holds the ice cream this far up, leaving the bottom free to grab
  const BEHIND = 752 // walking line behind the truck
  const FRONT = 826 // walking line in front of everyone
  const SPOTS = { left: [590, 474], right: [738, 856] } // where animals gather, inner spots first
  const ANIMAL_SIZE = 1.12

  const scene = document.querySelector('.scene')
  const world = scene.querySelector('.world')
  const part = name => world.querySelector(`.${name}`)
  const dialog = document.querySelector('dialog')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  const between = (low, high) => low + Math.random() * (high - low)
  const chance = odds => Math.random() < odds
  const shuffle = list => list.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item)
  function* deal(items) { for (;;) yield* shuffle(items) } // everything once before any repeats
  const nextTreat = deal([...Array(50).keys()])
  const nextAnimal = deal(Object.keys(CAST.who).filter(name => name !== 'bear'))

  /* ---------- the truck ---------- */

  const truck = { time: 0, trip: 3, start: 0, off: 0, speed: 0, rolled: 0, parked: 0, tilt: 0, tiltSpeed: 0, strings: 0.2, stringsSpeed: 0 }
  function updateTruck(dt) {
    let braking = 0
    if (truck.time < truck.trip) {
      truck.time = Math.min(truck.trip, truck.time + dt)
      const before = truck.off
      truck.off = truck.start * (1 - truck.time / truck.trip) ** 2.2
      truck.rolled += before - truck.off
      const speed = (before - truck.off) / dt
      braking = clamp((truck.speed - speed) / dt, 0, 420)
      truck.speed = speed
    } else {
      truck.speed = 0
      truck.parked += dt
    }
    truck.tiltSpeed += ((braking * 0.00007 - truck.tilt) * 150 - truck.tiltSpeed * 7) * dt
    truck.tilt += truck.tiltSpeed * dt
    const drift = truck.speed * 0.0004 + Math.sin(clock * 0.8) * 0.02
    truck.stringsSpeed += ((drift - truck.strings) * 12 - truck.stringsSpeed * 2.4) * dt
    truck.strings += truck.stringsSpeed * dt
  }

  /* ---------- the bear ---------- */

  const bear = character('bear', 368, 566)
  bear.over = document.createElement('canvas')
  bear.overG = bear.over.getContext('2d')
  bear.face = bear.view = bear.look = bear.headView = -1
  const job = { step: 'drive', t: 0, guest: null, side: 1 }
  const go = step => { job.step = step; job.t = 0 }
  const beat = (rate = 0.17) => Math.floor(clock / rate) % 2 // flips back and forth, for waving and licking
  const wave = side => ({ x: side * (beat() ? 80 : 54), y: beat() ? -150 : -166 })
  const lookAt = (c, x, down = 0) => { c.look = Math.abs(x - c.x) < 34 ? 0 : Math.sign(x - c.x); c.tiltTo = c.look * down }

  function directBear(dt) {
    job.t += dt
    const { side } = job, hand = side > 0 ? 1 : 0
    if (job.step === 'drive') {
      bear.poses = [{ x: -56, y: -110 }, { x: -50, y: -94 }]
      bear.tiltTo = truck.speed > 200 && beat(0.3) ? 0.05 : 0
      if (truck.parked > 0.35) go('hello')
    } else if (job.step === 'hello') {
      // Look out of the driver's window and wave.
      bear.face = bear.look = 0
      bear.joy = job.t > 0.25
      bear.poses = [null, job.t > 0.2 ? wave(1) : null]
      if (job.t > 1.5) { bear.poses = [null, null]; bear.joy = false; walk(bear, [{ x: 650, y: 582 }]); go('toBack') }
    } else if (job.step === 'toBack') {
      if (!bear.route.length && !bear.step) go('idle')
    } else if (job.step === 'idle') {
      bear.face = 0
      bear.sinkTo = bear.leanTo = 0
      const next = guests.filter(guest => guest.state === 'wait' && guest.t > 0.35).sort((a, b) => b.t - a.t)[0]
      const leaving = guests.find(guest => guest.state === 'leave' && guest.t < 2.4)
      const arriving = guests.find(guest => guest.state === 'arrive' && Math.abs(guest.x - 650) < 620)
      const watched = leaving ?? arriving
      if (watched) lookAt(bear, watched.x, 0.08); else { bear.look = 0; bear.tiltTo = 0 }
      const waving = job.t > 0.2 && (leaving || (arriving && job.t < 1.6))
      bear.poses = [null, waving ? wave(1) : null]
      bear.joy = Boolean(waving)
      if (next && job.t > 0.2) serve(next)
    } else if (job.step === 'walkOver') {
      if (!bear.route.length && !bear.step) { bear.face = bear.look = side; go('duck') }
    } else if (job.step === 'duck') {
      // Down behind the counter for an ice cream.
      bear.sinkTo = 62
      bear.poses[hand] = { x: side * 44, y: -40 }
      if (job.t > 0.34) {
        bear.treat ??= { index: nextTreat.next().value, hand, size: 1, sizeTo: 1, dx: 0, dy: 0, tilt: 0 }
        go('show')
      }
    } else if (job.step === 'show') {
      // Ta-da!
      bear.sinkTo = -12
      bear.face = bear.look = 0
      bear.joy = true
      bear.poses[hand] = { x: side * 66, y: -128 }
      if (job.t > 0.2) job.guest.state = 'reach'
      if (job.t > 0.62) go('offer')
    } else if (job.step === 'offer') {
      // Lean out over the counter and hold it there.
      bear.joy = false
      bear.face = bear.look = side
      bear.tiltTo = side * 0.2
      bear.leanTo = side * 0.09
      bear.sinkTo = -4
      bear.reaching = hand
      bear.poses[hand] = { world: { x: job.x, y: OFFER } }
      if (bear.treat) bear.treat.dyTo = GRIP
      if (job.t > 0.36) job.guest.ready = true
      if (!bear.treat) go('done')
    } else if (job.step === 'done') {
      bear.joy = true
      bear.leanTo = 0
      bear.tiltTo = 0
      if (job.t > 0.18) bear.poses[hand] = { x: side * 60, y: -120 }
      if (job.t > 0.36) bear.reaching = undefined
      if (job.t > 0.5) { bear.poses = [null, null]; go('idle') }
    }
  }

  function serve(guest) {
    job.guest = guest
    job.side = guest.x > 664 ? 1 : -1
    guest.inward = -job.side
    job.x = guest.x + guest.inward * 80
    bear.poses = [null, null]
    bear.joy = false
    walk(bear, [{ x: clamp(job.x - job.side * 34, 522, 772), y: 582 }])
    go('walkOver')
  }

  /* ---------- the animals ---------- */

  let guests = []
  const party = { stage: 'waiting', t: 0 }

  function addSomeone(c) {
    c.element = document.createElement('div')
    c.element.className = 'someone'
    const shadow = document.createElement('i')
    shadow.className = 'shadow'
    c.element.append(shadow, c.canvas)
    world.append(c.element)
    Rig.draw(c)
  }

  function invite() {
    const sides = chance(0.5) ? ['left', 'right', 'left', 'right'] : ['right', 'left', 'right', 'left']
    const taken = { left: 0, right: 0 }
    let delay = 0
    sides.forEach((side, i) => {
      const spot = { x: SPOTS[side][taken[side]] + between(-8, 8), y: (taken[side] ? 820 : 808) + between(-3, 3) }
      taken[side]++
      const near = side === 'left' ? view.left - 100 : view.right + 100, far = side === 'left' ? view.right + 100 : view.left - 100
      const guest = character(nextAnimal.next().value, near, between(806, 820), ANIMAL_SIZE)
      let route = [spot]
      if (chance(0.3)) {
        // Come the long way: behind the truck, around its end, and up to the window.
        guest.x = far
        guest.y = BEHIND
        const end = side === 'left' ? -30 : 990
        route = [{ x: end, y: BEHIND }, { x: end, y: 792 }, spot]
      }
      guest.face = guest.view = guest.look = guest.headView = guest.x < 480 ? 1 : -1
      Object.assign(guest, { state: 'coming', t: 0, delay, plan: route, tempo: between(0.92, 1.12), mood: between(0.3, 1), order: i })
      delay += between(0.5, 1.2)
      guests.push(guest)
    })
    party.stage = 'gathering'
    party.t = 0
  }

  function sendOff() {
    const ways = shuffle(['left', 'right', 'left', 'right'])
    shuffle(guests).forEach((guest, i) => { guest.leaveIn = 0.1 + i * between(0.5, 0.9); guest.way = ways[i] })
    party.stage = 'leaving'
    party.t = 0
  }

  function directParty(dt) {
    party.t += dt
    if (party.stage === 'waiting' && truck.time > truck.trip - 1 && party.t > 0.8) invite()
    else if (party.stage === 'gathering' && guests.every(guest => guest.state === 'enjoy' && guest.t > 2.6)) sendOff()
    else if (party.stage === 'leaving' && guests.every(guest => guest.state === 'leave' && guest.t > 2.4)) { party.stage = 'waiting'; party.t = 0 }
  }

  // Turn to the van and look up at the bear.
  function lookUpAtBear(c, amount = 0.24) {
    c.look = bear.x > c.x ? 1 : -1
    c.tiltTo = -c.look * amount
  }

  function directGuest(c, dt) {
    c.t += dt
    if (c.state === 'coming') {
      if (c.t > c.delay) { addSomeone(c); walk(c, c.plan); c.state = 'arrive'; c.t = 0 }
    } else if (c.state === 'arrive') {
      c.tiltTo = Math.abs(c.x - 660) < 420 && c.y > 780 ? -c.look * 0.12 : 0
      if (!c.route.length && !c.step) { c.state = 'wait'; c.t = 0; lookUpAtBear(c); c.face = c.look }
    } else if (c.state === 'wait') {
      // Mostly watch the bear. Now and then glance at a friend or bounce.
      c.mood -= dt
      if (c.mood < 0) {
        c.mood = between(0.7, 1.8)
        if (chance(0.3)) { c.look = chance(0.5) ? 0 : -c.look; c.tiltTo = 0 } else { lookUpAtBear(c); if (chance(0.5)) jump(c, between(10, 20)) }
        c.joy = chance(0.25)
      }
    } else if (c.state === 'reach') {
      c.joy = false
      c.face = c.inward
      c.look = c.inward
      c.tiltTo = -c.inward * 0.3
      c.open = true
      const hand = c.grab ??= c.inward > 0 ? 1 : 0, target = { x: job.x, y: OFFER + GRIP }
      c.poses[hand] = { world: target }
      if (c.ready && !c.jumping) {
        // Spring up exactly high enough for the paw to meet the cone.
        c.jumping = true
        const arm = c.reach * 1.06 * c.size, aside = Math.abs(target.x - c.x) - 27 * c.size
        jump(c, Math.max(12, c.y + Rig.SHOULDER_Y * c.size - Math.sqrt(Math.max(0, arm ** 2 - aside ** 2)) - target.y))
      }
      if (c.jumping && c.hop && c.hopSpeed < 60) {
        const paw = handAt(c, hand)
        c.treat = { ...bear.treat, speeds: {}, hand, dx: target.x - paw.x, dy: target.y - paw.y, dxTo: 0, dyTo: 0, sizeTo: 1.2 }
        bear.treat = null
        c.state = 'enjoy'
        c.t = 0
        c.lick = between(1.3, 1.9)
        c.mood = between(1.6, 2.4)
      }
    } else {
      // Holding an ice cream: out to the side, and up to the mouth for a few licks.
      const { hand } = c.treat, side = hand ? 1 : -1, far = c.view === side
      c.lick -= dt
      const licking = c.lick < 0.9 && c.t > 0.7
      if (c.lick < 0) c.lick = between(1.8, 3.2)
      const hold = c.view ? { x: c.view * (far ? 64 : 47), y: -84 } : { x: side * 60, y: -88 }
      const taste = c.view ? { x: c.view * (far ? 54 : 44), y: beat(0.14) ? -68 : -74 } : { x: side * 26, y: beat(0.14) ? -64 : -70 }
      c.poses[hand] = c.t < 0.3 ? { x: side * 60, y: -150 } : licking ? taste : hold
      c.treat.tiltTo = licking ? 0 : side * 0.12
      c.open = licking && beat(0.14)
      c.joy = licking || (c.t > 0.3 && c.t < 1.3)
      if (c.state === 'enjoy') {
        if (c.t > 0.4) {
          c.face = 0
          c.mood -= dt
          if (c.t < 1.4 || licking) { c.look = 0; c.tiltTo = licking ? side * 0.08 : 0 }
          else if (c.mood < 0) { c.mood = between(0.8, 1.6); c.look = shuffle([-1, 0, 1])[0]; c.tiltTo = c.look * 0.06 }
        }
        if (c.t > 0.75 && !c.cheered) { c.cheered = true; jump(c, 18) }
        if (party.stage === 'leaving' && party.t > c.leaveIn && !c.hop && !c.crouch) {
          c.state = 'leave'
          c.t = 0
          c.tiltTo = 0
        }
      } else if (!c.gone) {
        // One quick wave goodbye, then off.
        c.look = 0
        c.joy = true
        c.poses[1 - hand] = wave(-side)
        if (c.t > 0.75) {
          c.gone = true
          c.poses[1 - hand] = null
          const left = c.way === 'left', out = left ? view.left - 110 : view.right + 110
          const around = left && c.x > 700 && chance(0.6) // out of sight behind the truck
          walk(c, around ? [{ x: 990, y: 818 }, { x: 990, y: BEHIND }, { x: out, y: BEHIND }] : [{ x: c.x + (left ? -70 : 70), y: FRONT }, { x: out, y: between(806, 822) }])
        }
      } else {
        c.tiltTo = 0
        if (!licking) c.joy = false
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
    for (const guest of guests) { directGuest(guest, dt); if (guest.state !== 'coming') update(guest, dt) }
    guests = guests.filter(guest => {
      if (!guest.gone || guest.route.length || guest.step) return true
      guest.element.remove()
      return false
    })
  }

  /* ---------- showing it: only moves things, the drawings are already painted ---------- */

  const view = { left: 0, right: 0, unit: 1 }
  function measure() {
    view.unit = scene.clientHeight / 822
    view.left = 518 - scene.clientWidth / view.unit / 2
    view.right = view.left + scene.clientWidth / view.unit
    Rig.resize(view.unit * Math.min(devicePixelRatio || 1, 2))
  }
  const move = (x, y) => `translate(${(x * view.unit).toFixed(2)}px,${(y * view.unit).toFixed(2)}px)`
  const style = (element, name, value) => { if (element[`_${name}`] !== value) { element[`_${name}`] = value; element.style[name] = value } }
  const parts = { truck: part('truck'), springs: part('springs'), balloons: part('balloons'), wheels: [...world.querySelectorAll('.wheel')], reach: part('reach') }

  function show() {
    style(parts.truck, 'transform', move(truck.off, 0))
    style(parts.springs, 'transform', Math.abs(truck.tilt) > 0.0002 ? `rotate(${(-truck.tilt).toFixed(4)}rad)` : 'none')
    style(parts.balloons, 'transform', `rotate(${truck.strings.toFixed(4)}rad)`)
    for (const wheel of parts.wheels) style(wheel, 'transform', `rotate(${(-truck.rolled / 70).toFixed(3)}rad)`)
    const spot = move(bear.x, bear.y - bear.hop - bear.stepHop)
    style(bear.canvas, 'transform', spot)
    style(bear.over, 'transform', spot)
    parts.reach.classList.toggle('out', bear.reaching !== undefined)
    for (const guest of guests) {
      if (!guest.element) continue
      style(guest.element, 'transform', move(guest.x, guest.y))
      style(guest.element, 'zIndex', guest.y < 780 ? 900 : guest.jumping && (guest.state === 'reach' || guest.t < 0.5) ? 3000 : 1000 + Math.round(guest.y))
      style(guest.canvas, 'transform', move(0, -guest.hop - guest.stepHop))
    }
  }

  /* ---------- start ---------- */

  const picture = async src => { const image = new Image(); image.src = src; await image.decode(); return image }
  Promise.all([picture('img/cast.webp'), picture('img/treats.webp'), ...[...world.querySelectorAll('img')].map(image => image.decode())]).then(([cast, treats]) => {
    Rig.load(cast, treats)
    measure()
    truck.start = truck.off = view.right - 40
    truck.trip = 2.6 + truck.start * 0.0008
    truck.speed = truck.start * 2.2 / truck.trip

    part('bear').append(bear.canvas)
    parts.reach.append(bear.over)
    const shelf = [478, 524, 774, 818].map(x => ({ x, index: nextTreat.next().value, canvas: document.createElement('canvas') }))
    part('shelf').append(...shelf.map(ice => ice.canvas))
    const stockShelf = () => {
      for (const { x, index, canvas } of shelf) {
        const size = 0.78, k = view.unit * Math.min(devicePixelRatio || 1, 2) * size
        canvas.width = 72 * k
        canvas.height = 128 * k
        canvas.style.cssText = `left:calc(${x - 36 * size} * var(--u));top:calc(${498 - 116 * size} * var(--u));width:calc(${72 * size} * var(--u));height:calc(${128 * size} * var(--u))`
        const g = canvas.getContext('2d')
        g.scale(k, k)
        Rig.paintTreat(g, index, 36, 116, 1)
      }
    }
    stockShelf()
    Rig.draw(bear)

    if (still) for (let i = 0; i < 3600 && party.stage !== 'leaving'; i++) advance(1 / 30) // no motion: skip to everyone enjoying their ice cream
    show()
    world.classList.add('ready')

    let size = `${scene.clientWidth}x${scene.clientHeight}`
    new ResizeObserver(() => {
      const now = `${scene.clientWidth}x${scene.clientHeight}`
      if (now === size) return
      size = now
      measure()
      stockShelf()
      Rig.paint(bear)
      for (const guest of guests) if (guest.element) Rig.paint(guest)
      show()
    }).observe(scene)
    if (still) return

    let last = performance.now()
    requestAnimationFrame(function frame(now) {
      requestAnimationFrame(frame)
      if (now - last < 11) return // about 60 a second is plenty, even on faster screens
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (dialog.open) return // hold still behind the RSVP window
      advance(dt)
      show()
    })
  })
}
