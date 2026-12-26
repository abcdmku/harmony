// Renders art/truck.svg into the pieces the card and the website use.
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync } from 'node:fs'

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
// Website: separate layers so each part can move. style.css places them using these same clip boxes.
const box = (x, y, width, height) => ({ x, y, width, height })
const only = id => `svg > g:not(#body), #body > * { display: none } #${id}#${id} { display: inline }`
await shoot('docs/img/truck.webp', { clip: full, css: 'svg > g:not(#body), #sign, #treat-1, #treat-2, #treat-3, #awning { display: none }' })
await shoot('docs/img/balloons.webp', { clip: box(840, 0, 240, 420), css: only('balloons') })
await shoot('docs/img/wheel.webp', { clip: box(180, 650, 144, 144), css: only('wheel-front') })
await shoot('docs/img/sign.webp', { clip: box(264, 24, 420, 222), css: only('sign') })
await shoot('docs/img/treat-1.webp', { clip: box(504, 384, 64, 120), css: only('treat-1') })
await shoot('docs/img/treat-2.webp', { clip: box(606, 372, 84, 132), css: only('treat-2') })
await shoot('docs/img/treat-3.webp', { clip: box(728, 384, 68, 120), css: only('treat-3') })
await shoot('docs/img/awning.webp', { clip: box(428, 278, 438, 104), css: only('awning') })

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
