// Web app URL from rsvp/Code.gs (Google Apps Script). RSVPs land in the Google Sheet it is attached to.
const RSVP_URL = 'https://script.google.com/macros/s/AKfycbz9IPvj5dYgMNZ2Y2AFi9Wd5cbDgThZgkm-TUZyPwkWfhThynuGKmkcMGrjrtWrQ2O0UQ/exec'

const $ = id => document.getElementById(id)
const form = $('form')
const guests = $('guests')
const COLORS = ['#f4a9b0', '#c4b3df', '#a9d9cc', '#fae0a4']
const SCOOP = 'M36 0C24 -16 34 -34 48 -36C54 -54 80 -60 94 -48C112 -52 128 -36 122 -22C134 -10 126 6 112 6C104 14 92 6 84 10C74 16 64 6 56 8C48 12 40 8 36 0Z'

const dialog = $('rsvp')
let openedAt = 0
$('open-rsvp').addEventListener('click', event => {
  dialog.showModal()
  openedAt = event.timeStamp
})
dialog.addEventListener('click', event => {
  // Clicks on the dialog element itself are clicks on the backdrop around the window.
  // Ignore them while it rolls open, so a double tap on RSVP doesn't close it again.
  const outside = event.target === dialog && event.timeStamp - openedAt > 600
  if (outside || event.target.closest('[data-close]')) dialog.close()
})

// One scoop per guest.
function stackScoops() {
  const count = Math.min(12, Math.max(1, Math.round(Number(guests.value)) || 1))
  const scoops = $('scoops')
  while (scoops.childElementCount > count) scoops.lastChild.remove()
  while (scoops.childElementCount < count) {
    const i = scoops.childElementCount
    const spot = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    spot.setAttribute('transform', `translate(${i ? (i % 2 ? 4 : -4) : 0} ${-86 - i * 36})`)
    const scoop = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    scoop.setAttribute('d', SCOOP)
    scoop.setAttribute('fill', COLORS[i % COLORS.length])
    scoop.setAttribute('class', 'scoop')
    spot.append(scoop)
    scoops.append(spot)
  }
  const scale = Math.min(1, 212 / (142 + (count - 1) * 36))
  $('stack').style.transform = `translate(${80 - 80 * scale}px, 216px) scale(${scale})`
  return count
}

form.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
  guests.value = stackScoops() + Number(button.dataset.step)
  guests.value = stackScoops()
}))
guests.addEventListener('input', stackScoops)
guests.addEventListener('change', () => { guests.value = stackScoops() })
form.addEventListener('change', () => { $('party').hidden = form.attending.value === 'no' })

function showNameError(show) {
  $('name-error').hidden = !show
  $('name').setAttribute('aria-invalid', show)
}
$('name').addEventListener('input', () => showNameError(false))

form.addEventListener('submit', async event => {
  event.preventDefault()
  const name = $('name').value.trim()
  if (!name) {
    showNameError(true)
    $('name').focus()
    return
  }
  const attending = form.attending.value === 'yes'
  const fail = message => { $('send-error').textContent = message; $('send-error').hidden = !message }
  fail('')
  if (!RSVP_URL) return fail('RSVPs aren’t open yet. Please check back soon.')

  const button = form.querySelector('[type=submit]')
  button.disabled = true
  button.textContent = 'Sending…'
  try {
    // A plain-text body keeps this a simple request, which Apps Script needs (it can't answer CORS preflights).
    const response = await fetch(RSVP_URL, {
      method: 'POST',
      body: JSON.stringify({ name, attending, guests: attending ? stackScoops() : 0, website: form.website.value }),
    })
    if (!(await response.json()).ok) throw new Error('RSVP rejected')
    document.querySelector('.thanks').textContent = attending
      ? `Thanks, ${name}! See you February 2nd at 3:00 PM.`
      : `Thanks for letting us know, ${name}.`
    $('rsvp-title').textContent = attending ? 'Scoop saved!' : 'We’ll miss you'
    form.hidden = true
    $('done').hidden = false
    $('done').focus()
  } catch {
    fail('Your RSVP didn’t send. Check your connection and try again.')
  } finally {
    button.disabled = false
    button.textContent = 'Send RSVP'
  }
})

$('again').addEventListener('click', () => {
  form.reset()
  $('rsvp-title').textContent = 'Save me a scoop'
  $('party').hidden = false
  stackScoops()
  $('done').hidden = true
  form.hidden = false
  $('name').focus()
})

stackScoops()
