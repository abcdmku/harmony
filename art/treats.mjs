// Draws 50 ice creams, each in a 72 x 128 cell and held at (36, 124).
// Units match art/truck.svg, where the truck is 1080 wide.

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
