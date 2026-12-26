// Renders art/truck.svg into the pieces the card and the website use.
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync } from 'node:fs'

const svg = readFileSync('art/truck.svg', 'utf8')
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const page = await browser.newPage()

async function shoot(path, { hide = [], scale, clip, type = 'webp' }) {
  await page.setViewport({ width: 1080, height: 860, deviceScaleFactor: scale })
  await page.setContent(`<style>body{margin:0}svg{display:block}${hide.map(id => `#${id}`).join() || 'x'}{display:none}</style>${svg}`)
  const shot = await page.screenshot({ type, quality: type === 'webp' ? 84 : undefined, omitBackground: true, clip })
  writeFileSync(path, shot)
}

const full = { x: 0, y: 0, width: 1080, height: 860 }
// Card: 3.6in wide at 600dpi is 2160px.
await shoot('card/truck-art.png', { scale: 2.2, clip: full, type: 'png' })
// Website: separate layers so the wheels can roll and the balloons can sway.
await shoot('docs/img/truck.webp', { scale: 1.4, clip: full, hide: ['balloons', 'wheel-front', 'wheel-rear'] })
await shoot('docs/img/balloons.webp', { scale: 1.4, clip: { x: 840, y: 0, width: 240, height: 420 }, hide: ['body', 'wheel-front', 'wheel-rear'] })
await shoot('docs/img/wheel.webp', { scale: 1.4, clip: { x: 180, y: 650, width: 144, height: 144 }, hide: ['body', 'balloons', 'wheel-rear'] })

// Preview image for texted or posted links.
const font = name => `url(data:font/woff2;base64,${readFileSync(`docs/fonts/${name}-normal.woff2`, 'base64')})`
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
await page.setContent(`<style>
@font-face{font-family:B;src:${font('besley-latin-500')}}
@font-face{font-family:S;src:${font('mrs-saint-delafield-latin-400')}}
body{margin:0;width:1200px;height:630px;background:#fff;color:#1d1b1c;display:flex;align-items:center;justify-content:center;gap:30px;text-align:center;font-family:B;line-height:1}
svg{width:560px;height:auto}
h1{font:500 50px/1 B;letter-spacing:.11em;margin:0}
p{margin:18px 0 0;font-size:22px}
.two{font:170px/1 S;margin:0;white-space:nowrap}
.date{font-size:27px;margin-top:22px}
</style><div><h1>HARMONY</h1><p>IS</p><p class="two">Two sweet</p><p class="date">February 2nd, 2027 at 3:00 PM</p></div>${svg}`)
await page.evaluate(() => document.fonts.ready)
writeFileSync('docs/img/share.jpg', await page.screenshot({ type: 'jpeg', quality: 86 }))
await browser.close()
