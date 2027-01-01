// The bear and the animals as separate parts, so docs/scene.js can walk, turn and pose them.
// Every part is drawn around its joint at (0, 0) and facing the viewer. Units match art/truck.svg.

const oval = (cx, cy, rx, ry, color, turn = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"${turn ? ` transform="rotate(${turn} ${cx} ${cy})"` : ''}/>`
const line = (d, color, width) => `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
const part = (left, top, width, height, svg) => ({ box: [left, top, width, height], svg })

const roundEar = (r, color, inner) => part(-r - 4, -r - 4, 2 * r + 8, 2 * r + 8, oval(0, 0, r, r * 0.96, color) + oval(0, 2, r * 0.56, r * 0.56, inner))
const pointyEar = (color, inner) => part(-27, -46, 54, 64, `<path d="M-23 14L-3 -36Q0 -42 4 -36L23 14Z" fill="${color}"/><path d="M-11 8L0 -22L11 8Z" fill="${inner}"/>`)
const muzzle = (rx, ry, color) => part(-rx - 4, -ry - 4, 2 * rx + 8, 2 * ry + 8, oval(0, 0, rx, ry, color))

function character({ fur, belly, limb = fur, feet = limb, head = [64, 56], bodyMarks = '', scale = 1, parts = {}, ...rest }) {
  const [rx, ry] = head
  return {
    scale, head, ...rest,
    parts: {
      skull: part(-rx - 4, -ry - 4, 2 * rx + 8, 2 * ry + 8, oval(0, 0, rx, ry, fur)),
      body: part(-52, -62, 104, 124, oval(0, 0, 47, 57, fur) + bodyMarks),
      belly: part(-36, -46, 72, 92, oval(0, 0, 32, 42, belly)),
      foot: part(-26, -16, 52, 32, oval(0, 0, 21, 11.5, feet)),
      limb: part(-40, -40, 80, 80, `<rect x="-40" y="-40" width="80" height="80" fill="${limb}"/>`),
      ...parts,
    },
  }
}

export const cast = {
  bear: character({
    fur: '#c9976a', belly: '#fff6ea', scale: 0.8, ears: [44, -38, 0], nose: [7.5, 5.5, 13],
    parts: {
      ear: roundEar(20, '#c9976a', '#efc9a4'), muzzle: muzzle(25, 18, '#f3d8ba'),
      crest: part(-36, -36, 72, 50, '<path d="M-29 8L-23 -28Q0 -36 23 -28L29 8Q0 -2 -29 8Z" fill="#fffaf4"/><path d="M-29 8L-27 -5Q0 -15 27 -5L29 8Q0 -2 -29 8Z" fill="#ec9189"/>'),
      tail: part(-14, -14, 28, 28, oval(0, 0, 11, 10, '#c9976a')),
    }, crestInFront: true,
  }),
  bunny: character({
    fur: '#d8c7bd', belly: '#f7ece3', scale: 0.95, ears: [25, -44, 8], floppy: 1.5, nose: [6.5, 5, 12, '#e07f78'],
    parts: { ear: part(-20, -84, 40, 96, oval(0, -36, 15.5, 43, '#d8c7bd') + oval(0, -36, 7.5, 30, '#f2b1ab')), muzzle: muzzle(23, 15, '#f7ece3'), tail: part(-20, -20, 40, 40, oval(0, 0, 16, 15, '#f7ece3')) },
  }),
  cat: character({
    fur: '#f2b27c', belly: '#fdebd5', ears: [42, -34, 16], nose: [6, 4.5, 12, '#e07f78'],
    parts: {
      ear: pointyEar('#f2b27c', '#f4a0a8'), muzzle: muzzle(23, 15, '#fdebd5'),
      patch: part(-66, -58, 132, 80, line('M-13 -52V-36M0 -54V-33M13 -52V-36M-62 -6H-48M-60 7H-49M62 -6H48M60 7H49', '#d98b4c', 6)),
      tail: part(-14, -82, 66, 98, line('M0 0Q42 -4 32 -50Q28 -70 16 -64', '#f2b27c', 17)),
    },
  }),
  fox: character({
    fur: '#ea9560', belly: '#fff3e4', limb: '#cb7845', ears: [42, -34, 16], nose: [7, 5, 14],
    parts: {
      ear: pointyEar('#ea9560', '#7d5a4e'), muzzle: muzzle(20, 15, '#fff3e4'),
      patch: part(-68, -4, 136, 64, '<path d="M-64 6Q-34 0 0 18Q34 0 64 6Q58 56 0 58Q-58 56 -64 6Z" fill="#fff3e4"/>'),
      tail: part(-16, -78, 74, 98, oval(20, -22, 20, 42, '#ea9560', 28) + oval(35, -52, 13, 18, '#fff3e4', 28)),
    },
  }),
  panda: character({
    fur: '#fdf8f1', belly: '#ffffff', limb: '#62686c', scale: 1.02, ears: [48, -42, 0], nose: [7, 5, 15],
    parts: { ear: roundEar(20, '#62686c', '#7b8186'), muzzle: muzzle(20, 14, '#ffffff'), patch: part(-44, -26, 88, 52, oval(-22, 1, 15, 19, '#8b9196', 20) + oval(22, 1, 15, 19, '#8b9196', -20)), tail: part(-16, -16, 32, 32, oval(0, 0, 12, 11, '#fdf8f1')) },
  }),
  elephant: character({
    fur: '#a9bfd0', belly: '#cbd9e3', scale: 1.1, ears: [48, -8, 0], floppy: 0.6, mouth: false, trunk: true,
    parts: {
      ear: part(-14, -48, 84, 96, oval(27, 0, 38, 43, '#a9bfd0') + oval(29, 2, 25, 30, '#f2bcb8')),
      muzzle: part(-34, -18, 62, 78, line('M0 0Q3 32 -16 42', '#94acbf', 23) + line('M-8 17L10 19M-12 31L3 36', '#a9bfd0', 3)), muzzleY: 12,
      tail: part(-8, -8, 44, 50, line('M0 0Q24 4 26 30', '#94acbf', 8)),
    },
  }),
  koala: character({
    fur: '#b4b9c4', belly: '#eceef2', scale: 0.92, ears: [54, -30, 0], nose: [11, 16, 10],
    parts: { ear: roundEar(30, '#b4b9c4', '#f7dcdc'), tail: part(-14, -14, 28, 28, oval(0, 0, 9, 9, '#b4b9c4')) }, mouthY: 34,
  }),
  lion: character({
    fur: '#f5ca7e', belly: '#fdebc6', scale: 1.04, head: [54, 49], ears: [42, -40, 0], nose: [7.5, 5.5, 11, '#a86a45'],
    parts: {
      mane: part(-90, -90, 180, 180, `<g fill="#d48a4c">${Array.from({ length: 14 }, (_, i) => `<circle cy="-62" r="22" transform="rotate(${i * 360 / 14})"/>`).join('')}<circle r="64"/></g>`),
      ear: roundEar(14, '#f5ca7e', '#e8ab63'), muzzle: muzzle(22, 15, '#fdebc6'),
      tail: part(-10, -56, 66, 72, line('M0 0Q36 4 36 -30', '#f5ca7e', 10) + oval(37, -36, 12, 15, '#d48a4c')),
    },
  }),
  pig: character({
    fur: '#f29aa6', belly: '#fbc6cb', feet: '#cf7583', scale: 0.98, ears: [42, -36, 30], mouthY: 36,
    parts: {
      ear: pointyEar('#f29aa6', '#cf7583'), muzzle: part(-28, -20, 56, 40, oval(0, 0, 24, 16, '#fbc6cb') + oval(-8, 0, 4, 6, '#cf7583') + oval(8, 0, 4, 6, '#cf7583')), muzzleY: 15,
      tail: part(-8, -24, 44, 44, line('M0 0Q16 -14 20 0Q20 12 10 6Q8 -4 26 -8', '#cf7583', 6)),
    },
  }),
  frog: character({
    fur: '#9ccb95', belly: '#e4f1cf', scale: 0.88, ears: [36, -44, 0], bigEyes: true, grin: true, parts: { ear: part(-29, -29, 58, 58, oval(0, 0, 25, 25, '#9ccb95')) },
  }),
  duckling: character({
    fur: '#f8d873', belly: '#fdeeb4', feet: '#ee9f55', scale: 0.84, mouth: false,
    parts: {
      muzzle: part(-38, -18, 76, 38, '<path d="M-32 0Q-16 -13 0 -9Q16 -13 32 0Q18 14 0 14Q-18 14 -32 0Z" fill="#ee9f55"/>' + line('M-26 1Q0 7 26 1', '#cf7f39', 2.5)), muzzleY: 15,
      crest: part(-14, -36, 44, 44, line('M-2 4Q-8 -18 4 -26M2 4Q8 -16 18 -16', '#f1c94f', 7)),
      tail: part(-10, -36, 56, 52, '<path d="M-6 -6Q30 -10 38 -32Q46 8 0 12Z" fill="#f1c94f"/>'),
    },
  }),
  penguin: character({
    fur: '#7189a3', belly: '#fffaf2', feet: '#ee9f55', scale: 0.9, mouth: false,
    parts: {
      patch: part(-54, -46, 108, 98, '<path d="M0 -24Q18 -44 38 -30Q54 -10 44 18Q30 46 0 47Q-30 46 -44 18Q-54 -10 -38 -30Q-18 -44 0 -24Z" fill="#fffaf2"/>'),
      muzzle: part(-20, -14, 40, 30, '<path d="M-15 -4Q0 -13 15 -4Q3 12 0 12Q-3 12 -15 -4Z" fill="#ee9f55"/>'), muzzleY: 14,
      tail: part(-10, -10, 40, 30, '<path d="M-4 -6L26 10L-2 12Z" fill="#7189a3"/>'),
    },
  }),
  giraffe: character({
    fur: '#f5d083', belly: '#fdeecb', feet: '#a9744a', scale: 1.14, ears: [58, -26, 62], nostrils: true, mouthY: 32,
    bodyMarks: oval(-34, -22, 9, 12, '#cf9355', 20) + oval(35, -14, 10, 13, '#cf9355', -16) + oval(-36, 18, 8, 10, '#cf9355') + oval(33, 24, 10, 9, '#cf9355'),
    parts: {
      ear: part(-15, -46, 30, 54, oval(0, -20, 12, 24, '#f5d083') + oval(0, -18, 5.5, 15, '#f2c0a0')), muzzle: muzzle(32, 20, '#fdeecb'), muzzleY: 24,
      crest: part(-34, -44, 68, 56, line('M-19 6V-24M19 6V-24', '#f5d083', 11) + oval(-19, -30, 10, 9.5, '#a9744a') + oval(19, -30, 10, 9.5, '#a9744a')),
      patch: part(-62, -52, 124, 80, oval(34, -34, 13, 10, '#cf9355', 20) + oval(-36, -34, 12, 9, '#cf9355', -20) + oval(54, 0, 7, 11, '#cf9355') + oval(-54, 2, 7, 10, '#cf9355')),
      tail: part(-8, -8, 46, 52, line('M0 0Q24 4 26 24', '#f5d083', 8) + oval(27, 32, 8, 10, '#a9744a')),
    },
  }),
}

for (const who of Object.values(cast)) {
  // muzzleY is written next to the art above, but it describes placement, so lift it out of the part list.
  who.muzzleY = who.parts.muzzleY ?? 20
  delete who.parts.muzzleY
  // From behind, an ear shows only its outer color.
  if (who.parts.ear) {
    const outer = who.parts.ear.svg.match(/fill="(#\w+)"/)[1]
    who.parts.earBack = { ...who.parts.ear, svg: who.parts.ear.svg.replace(/fill="#\w+"/g, `fill="${outer}"`) }
  }
}

// The bear at the wheel, as one still picture for the card. Same pose and proportions as docs/rig.js draws on the
// website. It sits behind the truck's side, so the door and window frame cover the rest.
const { ear, skull, body, belly, muzzle: snout, crest } = cast.bear.parts
const INK = '#4d5357', FUR = '#c9976a'
const at = (x, y, sx, art) => `<g transform="translate(${x} ${y}) scale(${sx} 1)">${art}</g>`
const eye = x => oval(x, -3, 6.8, 7.6, INK) + oval(x - 2, -5.6, 2.3, 2.3, '#fff')
export const driver = `<ellipse cx="322" cy="480" rx="8" ry="27" transform="rotate(-14 322 480)" fill="none" stroke="#5b6166" stroke-width="7"/>
  <g transform="translate(368 566) scale(.8)">
    <g filter="url(#wash)">
      ${line('M-27 -108Q-43.6 -79 -56 -110', FUR, 21)}${oval(-56, -110, 12.5, 12.5, FUR)}
      ${at(0, -76, 1, body.svg)}${at(-16.4, -69, 0.86, belly.svg)}
    </g>
    <g filter="url(#wash)">${line('M22 -108Q-11.5 -88 -50 -94', '#bd8a5d', 21)}${oval(-50, -94, 12.5, 12.5, '#bd8a5d')}</g>
    <g transform="translate(-7 -180)">
      <g filter="url(#wash)">${at(-30.6, -38, -0.62, ear.svg)}${skull.svg}${at(41, -38, 0.95, ear.svg)}<g opacity=".5">${oval(10.6, 17, 9, 7, '#f08d8d')}</g>${at(-29.7, 20, 1, snout.svg)}</g>
      ${oval(-31.2, 13, 7.5, 5.5, INK)}${at(-31.2, 23, 0.9, line('M-9 0Q-4.5 7 0 0Q4.5 7 9 0', INK, 3))}${eye(-46.2)}${eye(-7.2)}
      <g filter="url(#wash)">${at(0, -49, 1, crest.svg)}</g>
    </g>
  </g>`
