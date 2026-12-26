// Renders art/truck.svg into the pieces the card and the website use.
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync } from 'node:fs'
import { ANIMAL, ARM, BEAR_BOX, TREAT, animals, arm, bear, treats } from './parade.mjs'

const svg = readFileSync('art/truck.svg', 'utf8')
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const page = await browser.newPage()

async function shoot(path, { css = '', scale = 1.4, clip, type = 'webp' }) {
  await page.setViewport({ width: 1080, height: 860, deviceScaleFactor: scale })
  await page.setContent(`<style>body{margin:0}svg{display:block}${css}</style>${svg}`)
  const shot = await page.screenshot({ type, quality: type === 'webp' ? 84 : undefined, omitBackground: true, clip })
  writeFileSync(path, shot)
}

const full = { x: 0, y: 0, width: 1080, height: 860 }
// Card: 3.6in wide at 600dpi is 2160px.
await shoot('card/truck-art.png', { scale: 2.2, clip: full, type: 'png' })
// Website: separate layers so each part can move. scene.css places them using these same clip boxes.
const box = (x, y, width, height) => ({ x, y, width, height })
const only = id => `svg > g:not(#body), #body > * { display: none } #${id}#${id} { display: inline }`
await shoot('docs/img/truck.webp', { clip: full, css: 'svg > g:not(#body), #treat-1, #treat-2, #treat-3, #awning { display: none }' })
await shoot('docs/img/balloons.webp', { clip: box(840, 0, 240, 420), css: only('balloons') })
await shoot('docs/img/wheel.webp', { clip: box(180, 650, 144, 144), css: only('wheel-front') })
await shoot('docs/img/awning.webp', { clip: box(428, 278, 438, 104), css: only('awning') })

// The bear, its serving arm, and sprite sheets of every ice cream and animal, in the truck's watercolor wash.
const wash = svg.match(/<filter id="wash"[\s\S]*?<\/filter>/)[0]
async function paint(path, { x = 0, y = 0, width, height }, scale, art) {
  await page.setViewport({ width, height, deviceScaleFactor: scale })
  await page.setContent(`<style>body{margin:0}svg{display:block}.wash .ink,.line{visibility:hidden}.line .ink{visibility:visible}</style><svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"><defs>${wash}</defs><g class="wash" filter="url(#wash)">${art}</g><g class="line">${art}</g></svg>`)
  writeFileSync(path, await page.screenshot({ type: 'webp', quality: 84, omitBackground: true }))
}
async function sheet(path, { width, height, columns }, scale, cells) {
  const art = cells.map((cell, i) => `<g transform="translate(${i % columns * width} ${Math.floor(i / columns) * height})">${cell}</g>`).join('')
  await paint(path, { width: columns * width, height: Math.ceil(cells.length / columns) * height }, scale, art)
}
if (treats.length !== 50 || new Set(treats.map(t => t.replace(/pop\d+/g, ''))).size !== 50) throw new Error('Expected 50 different ice creams')
await sheet('docs/img/treats.webp', TREAT, 1.7, treats)
await sheet('docs/img/animals.webp', ANIMAL, 1.2, animals)
await paint('docs/img/bear.webp', BEAR_BOX, 1.6, bear)
await paint('docs/img/arm.webp', ARM, 1.6, arm)

// Preview image for texted or posted links.
const font = name => `url(data:font/woff2;base64,${readFileSync(`docs/fonts/${name}-normal.woff2`, 'base64')})`
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
await page.setContent(`<style>
@font-face{font-family:B;src:${font('besley-latin-500')}}
@font-face{font-family:S;src:${font('mrs-saint-delafield-latin-400')}}
body{margin:0;width:1200px;height:630px;background:#ffeedd;color:#1d1b1c;display:flex;align-items:center;justify-content:center;gap:30px;text-align:center;font-family:B;line-height:1}
svg{width:560px;height:auto}
h1{font:500 50px/1 B;letter-spacing:.11em;margin:0}
p{margin:18px 0 0;font-size:22px}
.two{font:170px/1 S;margin:0;white-space:nowrap}
.date{font-size:27px;margin-top:22px}
</style><div><h1>HARMONY</h1><p>IS</p><p class="two">Two sweet</p><p class="date">February 2nd, 2027 at 3:00 PM</p></div>${svg}`)
await page.evaluate(() => document.fonts.ready)
writeFileSync('docs/img/share.jpg', await page.screenshot({ type: 'jpeg', quality: 86 }))
await browser.close()
