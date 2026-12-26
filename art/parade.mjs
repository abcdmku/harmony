// Draws the ice creams, the animals who come to get them, and the bear who serves them.
// Units match art/truck.svg, where the truck is 1080 wide.

/* ---------- 50 ice creams, each in a 72 x 128 cell and held at (36, 124) ---------- */

export const TREAT = { width: 72, height: 128, columns: 10 }

const F = {
  strawberry: '#f4a0a8', vanilla: '#fbe7b8', mint: '#a5d8c4', chocolate: '#a27a6b', blueberry: '#a3afe0', lavender: '#c4b3df',
  mango: '#f7bd68', pistachio: '#bdd392', bubblegum: '#f2afd2', peach: '#f8bb95', lemon: '#f7de7c', raspberry: '#dc6d84',
  cotton: '#aed9ee', caramel: '#d49a5f', cream: '#fff6e6', cocoa: '#7d5a4e',
}
const CONFETTI = ['#e07f78', '#8d78bd', '#f3cf73', '#6fb5a4', '#fff6e6']
const STICK = '#dcb284'

const waffle = `<path d="M18 74H54L38.500 120Q36 125 33.500 120Z" fill="#e2a46a"/>
  <path d="M25 76L41 108M35 76L45 97M45 76L50 85M47 76L31 108M37 76L27 97M27 76L22 85" stroke="#f9dfba" stroke-width="1.900" fill="none"/>`
const sugar = `<path d="M19 74H53L50 89H22Z" fill="#e9b984"/><path d="M25 89H47L43 123H29Z" fill="#dfa76e"/>
  <path d="M27 76V87M36 76V87M45 76V87M31 92L33 120M41 92L39 120" stroke="#f9e3c6" stroke-width="1.900"/>`

function scoop(y, r, color, x = 36) {
  const bump = (dx, dy, s) => `<circle cx="${x + dx * r}" cy="${y + dy * r}" r="${s * r}"/>`
  return `<g fill="${color}"><circle cx="${x}" cy="${y}" r="${r}"/>${bump(-0.72, 0.66, 0.36)}${bump(-0.08, 0.86, 0.36)}${bump(0.62, 0.72, 0.38)}</g>
    <path d="M${x - r * 0.62} ${y - r * 0.2}Q${x - r * 0.5} ${y - r * 0.66} ${x - r * 0.08} ${y - r * 0.72}" stroke="#fff" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".55"/>`
}
const sauce = (y, r, color, x = 36) => `<path transform="translate(${x} ${y}) scale(${r / 19})" fill="${color}"
  d="M-19 -2A19 19 0 0 1 19 -2C18 6 11 6 10 0C9 10 1 10 0 1C-1 8 -9 8 -10 0C-11 5 -18 5 -19 -2Z"/>`
const sprinkles = (y, r, colors = CONFETTI, x = 36) => [[-0.5, 0.1, 30], [-0.2, -0.5, -40], [0.15, 0.2, 70], [0.35, -0.35, 15], [0.6, 0.15, -30], [-0.1, -0.12, 100], [-0.62, -0.3, -10], [0.05, -0.8, 40]]
  .map(([dx, dy, turn], i) => `<rect x="-3" y="-1.200" width="6" height="2.400" rx="1.200" fill="${colors[i % colors.length]}" transform="translate(${x + dx * r} ${y + dy * r}) rotate(${turn})"/>`).join('')
const chips = (y, r, color = F.cocoa, x = 36) => [[-0.5, 0], [-0.1, -0.5], [0.1, 0.25], [0.5, -0.2], [-0.35, 0.45], [0.55, 0.35]]
  .map(([dx, dy]) => `<circle cx="${x + dx * r}" cy="${y + dy * r}" r="2.300" fill="${color}"/>`).join('')
const cherry = (y, x = 36) => `<path d="M${x} ${y}Q${x + 2} ${y - 9} ${x + 9} ${y - 11}" stroke="#7a9c62" stroke-width="2" fill="none"/><circle cx="${x}" cy="${y + 2}" r="5.500" fill="#d9525f"/><circle cx="${x - 2}" cy="${y}" r="1.500" fill="#fff" opacity=".7"/>`
const wafer = (y, x = 48) => `<rect x="${x - 3.5}" y="${y - 16}" width="7" height="26" rx="2" fill="#d99c5c" transform="rotate(20 ${x} ${y})"/>`

const single = (base, flavor, top = '') => base + scoop(54, 21, F[flavor]) + top
const double = (base, low, high, top = '') => base + scoop(61, 19, F[low]) + scoop(33, 17, F[high]) + top
const triple = (base, a, b, c, top = '') => base + scoop(64, 17, F[a]) + scoop(42, 15.5, F[b]) + scoop(21, 13.5, F[c]) + top
const swirl = (base, a, b = a, top = '') => `${base}
  <path d="M29 30Q33 9 45 9Q39 17 43 30Z" fill="${F[a]}"/>
  <ellipse cx="36" cy="70" rx="21" ry="9" fill="${F[a]}"/><ellipse cx="36" cy="58" rx="18" ry="9" fill="${F[b]}"/>
  <ellipse cx="36" cy="46" rx="14.500" ry="8.500" fill="${F[a]}"/><ellipse cx="36" cy="35" rx="10.500" ry="7.500" fill="${F[b]}"/>
  <g stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".5"><path d="M20 68Q28 74 40 73"/><path d="M23 56Q30 62 40 61"/><path d="M26 45Q31 50 39 49"/></g>${top}`

let clips = 0
const ROUND = 'M17 96V36Q17 13 36 13Q55 13 55 36V96Q55 101 50 101H22Q17 101 17 96Z'
const ROCKET = 'M36 6Q53 22 53 42V96Q53 101 48 101H24Q19 101 19 96V42Q19 22 36 6Z'
const TWIN = 'M14 96V30A11 11 0 0 1 36 27A11 11 0 0 1 58 30V96Q58 101 53 101H19Q14 101 14 96Z'
function pop(shape, inside, sticks = [36]) {
  const id = `pop${clips++}`
  return `${sticks.map(x => `<rect x="${x - 4}" y="92" width="8" height="33" rx="4" fill="${STICK}"/>`).join('')}
    <clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${inside}</g>
    <path d="M24 42Q24 27 32 22" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/>`
}
const fill = color => `<rect width="72" height="128" fill="${F[color] ?? color}"/>`
const stripes = (a, b) => pop(ROUND, fill(a) + [22, 48, 74, 100].map(y => `<path d="M10 ${y + 8}L62 ${y - 14}V${y}L10 ${y + 22}Z" fill="${F[b]}"/>`).join(''))
const layers = (shape, a, b, c) => pop(shape, `${fill(c)}<path d="M0 0H72V72Q63 78 54 72T36 72T18 72T0 72Z" fill="${F[b]}"/><path d="M0 0H72V43Q63 49 54 43T36 43T18 43T0 43Z" fill="${F[a]}"/>`)
const dipped = (inside, coat, top) => pop(ROUND, `${fill(inside)}<path d="M0 0H72V58Q66 68 58 60Q52 74 44 61Q37 70 30 60Q23 72 15 58Z" fill="${F[coat]}"/>${top}`)
const stickOnly = `<rect x="32" y="84" width="8" height="41" rx="4" fill="${STICK}"/>`
const face = (x, y) => `<g fill="#4d5357"><circle cx="${x - 8}" cy="${y}" r="2.300"/><circle cx="${x + 8}" cy="${y}" r="2.300"/></g><path d="M${x - 4} ${y + 6}Q${x} ${y + 10} ${x + 4} ${y + 6}" stroke="#4d5357" stroke-width="2" stroke-linecap="round" fill="none"/>`
const sandwich = (biscuit, a, b) => `<rect x="11" y="62" width="50" height="17" rx="6" fill="${biscuit}"/><rect x="13" y="76" width="46" height="13" fill="${F[a]}"/><rect x="13" y="88" width="46" height="13" fill="${F[b]}"/><rect x="11" y="99" width="50" height="17" rx="6" fill="${biscuit}"/>
  <g fill="#fff6e6" opacity=".7"><circle cx="22" cy="70" r="1.800"/><circle cx="36" cy="70" r="1.800"/><circle cx="50" cy="70" r="1.800"/><circle cx="22" cy="108" r="1.800"/><circle cx="36" cy="108" r="1.800"/><circle cx="50" cy="108" r="1.800"/></g>`
const cup = (paper, band, a, b, c, top) => `${scoop(66, 15, F[a], 24)}${scoop(66, 15, F[b], 48)}${scoop(46, 16, F[c])}${top}
  <path d="M10 78H62L55 119Q54 124 49 124H23Q18 124 17 119Z" fill="${paper}"/><path d="M12 90H60L58 101H14Z" fill="${band}"/>`

export const treats = [
  // single scoops
  single(waffle, 'strawberry', sprinkles(52, 20)),
  single(sugar, 'mint', chips(54, 20)),
  single(waffle, 'vanilla', sauce(50, 21, F.raspberry) + cherry(30)),
  single(sugar, 'chocolate', chips(54, 20, F.cream)),
  single(waffle, 'cotton', wafer(36)),
  single(sugar, 'mango', sprinkles(52, 20, [F.raspberry, F.cream])),
  // double scoops
  double(waffle, 'lavender', 'mint'),
  double(waffle, 'strawberry', 'vanilla', sprinkles(33, 16)),
  double(sugar, 'blueberry', 'lemon'),
  double(waffle, 'chocolate', 'strawberry', cherry(14)),
  double(sugar, 'pistachio', 'raspberry', chips(33, 16, F.cream)),
  double(waffle, 'peach', 'cotton', wafer(18, 46)),
  double(sugar, 'bubblegum', 'blueberry', sprinkles(33, 16, [F.lemon, F.cream])),
  double(waffle, 'vanilla', 'caramel', sauce(30, 17, F.cocoa)),
  // triple scoops
  triple(waffle, 'strawberry', 'vanilla', 'chocolate'),
  triple(waffle, 'mint', 'lemon', 'bubblegum', sprinkles(21, 12)),
  triple(sugar, 'lavender', 'blueberry', 'cotton'),
  triple(sugar, 'raspberry', 'mango', 'pistachio', cherry(7)),
  // soft serve
  swirl(sugar, 'vanilla'),
  swirl(waffle, 'chocolate'),
  swirl(sugar, 'strawberry', 'vanilla'),
  swirl(waffle, 'mint', 'chocolate'),
  swirl(sugar, 'blueberry', 'bubblegum'),
  swirl(waffle, 'lemon', 'peach', sprinkles(52, 17)),
  // striped pops
  stripes('cream', 'strawberry'),
  stripes('lemon', 'mango'),
  stripes('cream', 'mint'),
  stripes('cotton', 'blueberry'),
  stripes('bubblegum', 'lavender'),
  // dipped bars
  dipped('lemon', 'chocolate', sprinkles(36, 17)),
  dipped('strawberry', 'cream', sprinkles(36, 17)),
  dipped('vanilla', 'cocoa', chips(36, 18, F.caramel)),
  dipped('mint', 'chocolate', chips(36, 18, F.cream)),
  dipped('lavender', 'bubblegum', sprinkles(36, 17, [F.cream, F.lemon])),
  dipped('peach', 'raspberry', chips(36, 18, F.cream)),
  // layered pops
  layers(ROCKET, 'raspberry', 'cream', 'blueberry'),
  layers(ROCKET, 'lemon', 'peach', 'strawberry'),
  layers(ROUND, 'mint', 'lemon', 'mango'),
  pop(TWIN, `${fill('raspberry')}<rect x="36" width="36" height="128" fill="${F.mango}"/><path d="M36 26V101" stroke="#fff" stroke-width="2" opacity=".6"/>`, [25, 47]),
  // shaped pops
  `${stickOnly}<path d="M36 92C4 70 6 28 23 26C32 25 36 34 36 40C36 34 40 25 49 26C66 28 68 70 36 92Z" fill="${F.raspberry}"/><path d="M18 48Q17 36 25 34" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".6"/>`,
  `${stickOnly}<path d="M36 18L45 42L70 44L50 60L57 85L36 71L15 85L22 60L2 44L27 42Z" fill="${F.lemon}" stroke="${F.lemon}" stroke-width="5" stroke-linejoin="round"/>${face(36, 53)}`,
  `${stickOnly}<path d="M4 44Q36 14 68 44L38 94Q36 97 34 94Z" fill="#8cc28a"/><path d="M10 46Q36 24 62 46L37 87Q36 89 35 87Z" fill="#fdf3dc"/><path d="M14 47Q36 30 58 47L36 82Z" fill="#ee7f80"/><g fill="#5b4a45"><ellipse cx="28" cy="50" rx="2" ry="3.200"/><ellipse cx="44" cy="50" rx="2" ry="3.200"/><ellipse cx="36" cy="62" rx="2" ry="3.200"/></g>`,
  `${stickOnly}<g fill="${F.bubblegum}"><circle cx="12" cy="48" r="8.500"/><circle cx="27" cy="33" r="9"/><circle cx="45" cy="33" r="9"/><circle cx="60" cy="48" r="8.500"/><path d="M36 48C52 48 60 66 55 78C50 90 22 90 17 78C12 66 20 48 36 48Z"/></g>`,
  `${stickOnly}<g fill="${F.caramel}"><circle cx="15" cy="34" r="11"/><circle cx="57" cy="34" r="11"/><circle cx="36" cy="58" r="30"/></g><g fill="${F.cream}"><circle cx="15" cy="34" r="5"/><circle cx="57" cy="34" r="5"/><ellipse cx="36" cy="68" rx="14" ry="11"/></g><g fill="#4d5357"><circle cx="24" cy="53" r="3"/><circle cx="48" cy="53" r="3"/><ellipse cx="36" cy="63" rx="4.500" ry="3.200"/></g>`,
  `${stickOnly}<g fill="${F.lavender}">${[0, 72, 144, 216, 288].map(a => `<circle cx="36" cy="34" r="15" transform="rotate(${a} 36 55)"/>`).join('')}</g><circle cx="36" cy="55" r="12" fill="${F.lemon}"/>`,
  // sandwiches and cups
  sandwich('#8f6a5b', 'vanilla', 'strawberry'),
  sandwich('#dba468', 'mint', 'chocolate'),
  cup('#f6b9b2', '#fff6e6', 'vanilla', 'chocolate', 'strawberry', cherry(28)),
  cup('#b2ddd1', '#fff6e6', 'mango', 'raspberry', 'lemon', sprinkles(46, 15)),
  cup('#c9bae2', '#fff6e6', 'cotton', 'bubblegum', 'mint', wafer(32, 48)),
]

/* ---------- 12 animals, each in a 200 x 280 cell: feet at y 272, paw at (20, 140), facing left ---------- */

export const ANIMAL = { width: 200, height: 280, columns: 4 }

const DARK = '#4d5357'
const oval = (cx, cy, rx, ry, color, turn = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"${turn ? ` transform="rotate(${turn} ${cx} ${cy})"` : ''}/>`
const line = (d, color, width) => `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
// "ink" is drawn on top of the watercolor wash so faces stay crisp.
const ink = art => `<g class="ink">${art}</g>`
const eyes = (y = 96, left = 74, right = 116) => ink([left, right].map(x => `<circle cx="${x}" cy="${y}" r="6.500" fill="${DARK}"/><circle cx="${x - 2}" cy="${y - 2.5}" r="2.200" fill="#fff"/>`).join(''))
const smile = (y = 122, x = 93) => ink(line(`M${x - 9} ${y}Q${x - 4.5} ${y + 7} ${x} ${y}Q${x + 4.5} ${y + 7} ${x + 9} ${y}`, DARK, 3))
const nose = (y = 112, color = DARK, x = 93) => ink(oval(x, y, 7, 5, color))
const blush = (y = 116) => `<g opacity=".55">${oval(57, y, 10, 7, '#f08d8d')}${oval(135, y, 10, 7, '#f08d8d')}</g>`

function animal({ fur, belly, limbs = fur, feet = limbs, behind = '', head, front = '' }) {
  return `${behind}
    ${line('M150 186Q170 200 164 222', limbs, 22)}
    ${oval(92, 262, 21, 12, feet)}${oval(134, 262, 21, 12, feet)}
    ${oval(113, 204, 51, 58, fur)}${oval(102, 212, 33, 42, belly)}
    ${front}
    ${line('M82 180Q50 176 22 143', limbs, 23)}
    ${head}`
}
const skull = color => oval(102, 98, 64, 56, color)
const triangleEar = (x, color, inner, lean) => `<g transform="translate(${x} 58) rotate(${lean})"><path d="M-23 10L-3 -42Q0 -48 4 -42L23 10Z" fill="${color}"/><path d="M-11 6L0 -27L11 6Z" fill="${inner}"/></g>`

export const animals = [
  // bunny
  animal({
    fur: '#d8c7bd', belly: '#f7ece3', behind: oval(165, 226, 17, 16, '#f7ece3'),
    head: `${oval(76, 42, 16, 38, '#d8c7bd', -8)}${oval(76, 44, 8, 27, '#f2b1ab', -8)}${oval(128, 42, 16, 38, '#d8c7bd', 10)}${oval(128, 44, 8, 27, '#f2b1ab', 10)}${skull('#d8c7bd')}${oval(93, 120, 23, 16, '#f7ece3')}${eyes()}${nose(112, '#e07f78')}${smile()}${blush()}`,
  }),
  // cat
  animal({
    fur: '#f2b27c', belly: '#fdebd5', behind: line('M156 232Q196 226 186 180Q182 162 170 168', '#f2b27c', 18),
    head: `${triangleEar(62, '#f2b27c', '#f4a0a8', -16)}${triangleEar(142, '#f2b27c', '#f4a0a8', 16)}${skull('#f2b27c')}${line('M90 48V64M102 46V66M114 48V64M42 92H54M43 104H54M163 92H151M162 104H151', '#d98b4c', 6)}${oval(93, 120, 23, 15, '#fdebd5')}${eyes()}${nose(112, '#e07f78')}${smile()}${blush()}`,
  }),
  // fox
  animal({
    fur: '#ea9560', belly: '#fff3e4', limbs: '#c97443', behind: `${oval(176, 206, 21, 42, '#ea9560', 24)}${oval(188, 178, 13, 18, '#fff3e4', 24)}`,
    head: `${triangleEar(60, '#ea9560', '#7d5a4e', -16)}${triangleEar(144, '#ea9560', '#7d5a4e', 16)}${skull('#ea9560')}<path d="M40 106Q66 98 93 116Q124 98 164 106Q156 152 102 154Q50 152 40 106Z" fill="#fff3e4"/>${eyes(94)}${nose(114)}${smile(124)}${blush(120)}`,
  }),
  // panda
  animal({
    fur: '#fdf8f1', belly: '#ffffff', limbs: '#62686c', behind: '',
    head: `${oval(54, 52, 21, 20, '#62686c')}${oval(150, 52, 21, 20, '#62686c')}${skull('#fdf8f1')}${oval(71, 98, 16, 20, '#8b9196', 18)}${oval(119, 98, 16, 20, '#8b9196', -18)}${eyes(96, 73, 117)}${nose(115)}${smile(124)}${blush(122)}`,
  }),
  // elephant
  animal({
    fur: '#a9bfd0', belly: '#cbd9e3', behind: line('M160 226Q182 232 184 250', '#93abbe', 8),
    head: `${oval(40, 94, 38, 42, '#a9bfd0')}${oval(40, 96, 25, 29, '#f2bcb8')}${oval(164, 94, 38, 42, '#a9bfd0')}${oval(164, 96, 25, 29, '#f2bcb8')}${skull('#a9bfd0')}${line('M92 112Q94 146 74 152', '#93abbe', 23)}${line('M84 128L98 131M80 141L93 147', '#a9bfd0', 3)}${eyes(94)}${blush(116)}`,
  }),
  // koala
  animal({
    fur: '#b4b9c4', belly: '#eceef2',
    head: `${oval(44, 66, 31, 29, '#b4b9c4')}${oval(44, 68, 18, 17, '#f7dcdc')}${oval(160, 66, 31, 29, '#b4b9c4')}${oval(160, 68, 18, 17, '#f7dcdc')}${skull('#b4b9c4')}${eyes(94, 70, 118)}${oval(94, 108, 12, 17, '#62686c')}${line('M84 132Q94 139 104 132', DARK, 3)}${blush(120)}`,
  }),
  // lion
  animal({
    fur: '#f5ca7e', belly: '#fdebc6', behind: `${line('M158 232Q190 232 188 196', '#f5ca7e', 11)}${oval(188, 188, 13, 16, '#d48a4c')}`,
    head: `<g fill="#d48a4c">${Array.from({ length: 14 }, (_, i) => `<circle cx="102" cy="34" r="21" transform="rotate(${i * 360 / 14} 102 96)"/>`).join('')}<circle cx="102" cy="96" r="62"/></g>${oval(58, 58, 14, 13, '#f5ca7e')}${oval(146, 58, 14, 13, '#f5ca7e')}${oval(102, 100, 53, 48, '#f5ca7e')}${oval(93, 121, 22, 15, '#fdebc6')}${eyes(97, 77, 116)}${nose(112, '#a86a45')}${smile(122)}`,
  }),
  // pig
  animal({
    fur: '#f29aa6', belly: '#fbc6cb', feet: '#cf7583', behind: line('M160 222Q176 212 180 224Q180 236 170 230Q168 220 184 216', '#cf7583', 6),
    head: `${triangleEar(58, '#f29aa6', '#cf7583', -30)}${triangleEar(146, '#f29aa6', '#cf7583', 30)}${skull('#f29aa6')}${eyes(92, 70, 118)}${oval(92, 114, 23, 16, '#fbc6cb')}${oval(84, 114, 4, 6, '#cf7583')}${oval(100, 114, 4, 6, '#cf7583')}${line('M82 137Q92 144 102 137', DARK, 3)}`,
  }),
  // frog
  animal({
    fur: '#9ccb95', belly: '#e4f1cf',
    head: `${oval(64, 50, 25, 25, '#9ccb95')}${oval(138, 50, 25, 25, '#9ccb95')}${skull('#9ccb95')}<g class="ink"><g fill="#fff"><circle cx="63" cy="49" r="16"/><circle cx="135" cy="49" r="16"/></g><g fill="${DARK}"><circle cx="59" cy="50" r="8.500"/><circle cx="131" cy="50" r="8.500"/></g><g fill="#fff"><circle cx="56" cy="47" r="2.800"/><circle cx="128" cy="47" r="2.800"/></g></g>${line('M60 108Q95 138 134 108', DARK, 3.5)}<g fill="${DARK}"><circle cx="88" cy="96" r="2.200"/><circle cx="101" cy="96" r="2.200"/></g>${blush(106)}`,
  }),
  // duckling
  animal({
    fur: '#f8d873', belly: '#fdeeb4', feet: '#ee9f55', behind: '<path d="M150 214Q186 206 190 184Q200 226 158 240Z" fill="#f1c94f"/>',
    head: `${line('M100 46Q92 26 104 20M104 46Q110 28 120 28', '#f1c94f', 7)}${skull('#f8d873')}${eyes(92, 76, 120)}<path d="M56 114Q74 100 94 104Q112 100 122 114Q106 128 90 127Q70 128 56 114Z" fill="#ee9f55"/>${line('M62 114Q90 120 116 114', '#cf7f39', 2.5)}${blush(110)}`,
  }),
  // penguin
  animal({
    fur: '#7189a3', belly: '#fffaf2', feet: '#ee9f55',
    head: `${skull('#7189a3')}<path d="M93 74Q112 54 136 70Q152 92 140 120Q122 146 93 146Q60 146 50 118Q42 90 58 70Q78 56 93 74Z" fill="#fffaf2"/>${eyes(96, 74, 116)}<path d="M78 112Q93 102 108 112Q96 128 93 128Q88 126 78 112Z" fill="#ee9f55"/>${blush(118)}`,
  }),
  // giraffe
  animal({
    fur: '#f5d083', belly: '#fdeecb', feet: '#a9744a', behind: `${line('M160 224Q180 228 182 246', '#f5d083', 8)}${oval(183, 252, 8, 10, '#a9744a')}`,
    front: `${oval(146, 190, 11, 13, '#cf9355', 20)}${oval(144, 226, 12, 11, '#cf9355')}${oval(76, 238, 10, 9, '#cf9355')}`,
    head: `${line('M82 48V22M122 48V22', '#f5d083', 11)}${oval(82, 17, 10, 10, '#a9744a')}${oval(122, 17, 10, 10, '#a9744a')}${oval(36, 70, 24, 13, '#f5d083', 24)}${oval(168, 70, 24, 13, '#f5d083', -24)}${skull('#f5d083')}${oval(136, 64, 13, 10, '#cf9355', 20)}${oval(66, 62, 11, 8, '#cf9355', -20)}${oval(152, 98, 8, 12, '#cf9355')}${oval(93, 124, 33, 21, '#fdeecb')}<g fill="#a9744a"><circle cx="83" cy="117" r="3"/><circle cx="103" cy="117" r="3"/></g>${eyes(92, 72, 118)}${line('M82 130Q93 138 104 130', DARK, 3)}`,
  }),
]

/* ---------- the bear in the window, in truck coordinates ---------- */

// Cut off at the counter (y 496). The serving arm is separate so it can reach out.
export const BEAR_BOX = { x: 560, y: 370, width: 160, height: 126 }
export const bear = `<g transform="translate(640 0)">
  <path d="M-58 500Q-56 474 -30 470H30Q56 474 58 500Z" fill="#c9976a"/><path d="M-27 500V474Q0 484 27 474V500Z" fill="#fff6ea"/>
  ${oval(-39, 411, 16, 15, '#c9976a')}${oval(39, 411, 16, 15, '#c9976a')}${oval(-39, 412, 8, 8, '#efc9a4')}${oval(39, 412, 8, 8, '#efc9a4')}
  ${oval(0, 440, 49, 41, '#c9976a')}
  <path d="M-25 407L-20 381Q0 374 20 381L25 407Q0 399 -25 407Z" fill="#fffaf4"/><path d="M-25 407L-23.500 397Q0 389 23.500 397L25 407Q0 399 -25 407Z" fill="#ec9189"/>
  ${oval(4, 455, 20, 14, '#f3d8ba')}
  <g class="ink"><g fill="${DARK}"><circle cx="-14" cy="436" r="5"/><circle cx="22" cy="436" r="5"/></g><g fill="#fff"><circle cx="-12.500" cy="434" r="1.700"/><circle cx="23.500" cy="434" r="1.700"/></g>
  ${oval(5, 448, 6, 4.5, DARK)}${line('M-2 457Q1.500 462 5 457Q8.500 462 12 457', DARK, 2.5)}</g>
  <g opacity=".55">${oval(-29, 451, 7, 5, '#f08d8d')}${oval(36, 451, 7, 5, '#f08d8d')}</g>
</g>`

// Shoulder at (18, 24), paw at (96, 24).
export const ARM = { width: 116, height: 48 }
export const arm = `${line('M18 24H90', '#c9976a', 25)}${oval(94, 24, 16, 15, '#c9976a')}${line('M103 17H107M105 24H109M103 31H107', '#a87848', 2.4)}`
