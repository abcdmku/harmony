// The truck parks, then one animal at a time strolls up, gets an ice cream from the bear, and strolls off with it.
{
  const TREATS = { count: 50, columns: 10, rows: 5 }
  const ANIMALS = { count: 12, columns: 4, rows: 3 }
  const WINDOW = 0.665 // where an animal stops, in truck widths from the front of the truck
  const SPEED = 0.19 // truck widths per second
  const STEP = 800 // one waddle, matching scene.css
  const REACH = 58 // degrees the bear's arm turns to hand an ice cream down

  const scene = document.querySelector('.scene')
  const truck = scene.querySelector('.truck')
  const arm = scene.querySelector('.arm')
  const guests = scene.querySelector('.guests')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Deals every picture once, in random order, before any repeats.
  function* deal({ count, columns, rows }) {
    for (;;) {
      const pile = [...Array(count).keys()]
      while (pile.length) {
        const [i] = pile.splice(Math.floor(Math.random() * pile.length), 1)
        yield `${(i % columns) / (columns - 1) * 100}% ${Math.floor(i / columns) / (rows - 1) * 100}%`
      }
    }
  }
  const nextTreat = deal(TREATS)
  const nextAnimal = deal(ANIMALS)

  function iceCream(x, y) {
    const ice = document.createElement('i')
    ice.className = 'ice'
    ice.style.backgroundPosition = nextTreat.next().value
    hold(ice, x, y)
    return ice
  }
  function hold(ice, x, y) {
    ice.style.setProperty('--x', x)
    ice.style.setProperty('--y', y)
  }
  const inBearsPaw = () => iceCream(96, 26)
  const inAnimalsPaw = ice => hold(ice, 16, 168)

  function newGuest() {
    const guest = document.createElement('div')
    guest.className = 'guest'
    guest.innerHTML = '<div class="waddle"><i class="animal"></i></div>'
    guest.querySelector('.animal').style.backgroundPosition = nextAnimal.next().value
    guests.append(guest)
    return guest
  }

  // All timing goes through animations, never timers, so opening the RSVP window can pause everything.
  const play = (element, keyframes, options) => element.animate(keyframes, { easing: 'ease-in-out', ...options }).finished
  const rest = ms => play(scene, [], { duration: ms })
  const at = x => `translateX(calc(var(--w) * ${x.toFixed(3)}))`

  async function walk(guest, from, to) {
    // Whole steps only, so nobody freezes mid-waddle.
    const duration = Math.max(1, Math.round(Math.abs(from - to) / SPEED * 1000 / STEP)) * STEP
    guest.classList.add('walking')
    await play(guest, { transform: [at(from), at(to)] }, { duration, easing: 'linear', fill: 'forwards' })
    guest.classList.remove('walking')
  }

  async function serve(guest) {
    const ice = arm.querySelector('.ice')
    const reach = { duration: 900, fill: 'forwards' }
    ice.animate({ transform: ['none', `rotate(${-REACH}deg)`] }, { easing: 'ease-in-out', ...reach })
    await play(arm, { transform: ['none', `rotate(${REACH}deg)`] }, reach)

    // Hand it over: move it to the animal, then let it glide across the gap between the paws and grow a little.
    const before = ice.getBoundingClientRect()
    ice.getAnimations().forEach(animation => animation.cancel())
    inAnimalsPaw(ice)
    const waddle = guest.querySelector('.waddle')
    waddle.append(ice)
    const after = ice.getBoundingClientRect()
    const shift = [before.left + before.width / 2 - after.left - after.width / 2, before.bottom - after.bottom]
    play(waddle, { transform: ['none', 'translateY(-8%)', 'none'] }, { duration: 700 })
    await play(ice, { transform: [`translate(${shift[0]}px, ${shift[1]}px) scale(${before.width / after.width})`, 'none'] }, { duration: 700 })
    await play(arm, { transform: [`rotate(${REACH}deg)`, 'none'] }, { duration: 700 })
    arm.getAnimations().forEach(animation => animation.cancel())
  }

  function restock() {
    const ice = inBearsPaw()
    arm.prepend(ice)
    return play(ice, { transform: ['scale(0)', 'none'] }, { duration: 500, easing: 'ease-out' })
  }

  async function parade() {
    for (;;) {
      // Measured each time, so turning a phone sideways just works.
      const width = truck.offsetWidth
      const left = scene.getBoundingClientRect().left
      const guest = newGuest()
      await walk(guest, (innerWidth - left - truck.offsetLeft) / width, WINDOW)
      await serve(guest)
      await rest(600)
      const sideBySide = left > 1 // the words are on the left, so fade out before reaching them
      const exit = -truck.offsetLeft / width - (sideBySide ? 0.02 : 0.24)
      const leaving = walk(guest, WINDOW, exit)
      if (sideBySide) {
        const [stroll] = guest.getAnimations().slice(-1)
        play(guest, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: stroll.effect.getTiming().duration, easing: 'linear', fill: 'forwards' })
      }
      leaving.then(() => guest.remove())
      await restock()
      await rest(1500)
    }
  }

  const shelf = scene.querySelector('.shelf')
  shelf.append(iceCream(489, 496), iceCream(550, 496), iceCream(812, 496))
  arm.prepend(inBearsPaw())

  const pictures = [...scene.querySelectorAll('img')]
  for (const src of ['img/treats.webp', 'img/animals.webp']) pictures.push(Object.assign(new Image(), { src }))
  const loaded = Promise.allSettled(pictures.map(picture => picture.decode()))
  const patience = new Promise(resolve => setTimeout(resolve, 5000))
  Promise.race([loaded, patience]).then(async () => {
    const start = scene.getBoundingClientRect().left + truck.offsetLeft
    scene.style.setProperty('--k', ((innerWidth - start) / truck.offsetWidth).toFixed(3))
    scene.classList.remove('waiting')
    if (still) {
      // No motion: one happy customer, already served.
      const guest = newGuest()
      guest.style.transform = at(WINDOW)
      const ice = iceCream(0, 0)
      inAnimalsPaw(ice)
      guest.querySelector('.waddle').append(ice)
      return
    }
    await Promise.all(truck.getAnimations().map(animation => animation.finished))
    parade()
  })

  // Pause while the RSVP window is open.
  const dialog = document.querySelector('dialog')
  let paused = []
  new MutationObserver(() => {
    if (dialog.open) {
      paused = scene.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running')
      paused.forEach(animation => animation.pause())
    } else {
      paused.forEach(animation => animation.play())
      paused = []
    }
  }).observe(dialog, { attributeFilter: ['open'] })
}
