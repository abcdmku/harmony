// Builds the 5x7 card: a print PDF with 1/8in bleed, plus trimmed PNGs of each side.
import puppeteer from 'puppeteer-core'
import QRCode from 'qrcode'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const SITE = 'https://harmony.victoria-lewis.us'

const font = (name, weight = 400) =>
  `url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`, 'base64')})`
const image = path => `data:image/png;base64,${readFileSync(path, 'base64')}`
const qr = await QRCode.toString(SITE, { type: 'svg', errorCorrectionLevel: 'M', margin: 0, color: { dark: '#1d1b1c', light: '#0000' } })

const html = `<!doctype html><meta charset="utf-8"><title>Harmony is Two Sweet</title><style>
@font-face{font-family:Besley;src:${font('besley')}}
@font-face{font-family:Besley;font-weight:500;src:${font('besley', 500)}}
@font-face{font-family:Signature;src:${font('mrs-saint-delafield')}}
@font-face{font-family:Sacramento;src:${font('sacramento')}}
@page{size:5.25in 7.25in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:5.25in;color:#1d1b1c;font-family:Besley;-webkit-print-color-adjust:exact}
.side{position:relative;width:5.25in;height:7.25in;overflow:hidden;background:#fff;break-after:page}
.side:last-child{break-after:auto}
.back img,.front .border{position:absolute;inset:0;width:100%;height:100%}
.front .layout{position:absolute;inset:0;transform:scale(.88)} /* smaller = wider margins */
.layout>*{position:absolute;left:0;width:100%;text-align:center;line-height:1}
.name{top:.44in;font-size:22pt;font-weight:500;letter-spacing:.11em;text-indent:.11em}
.is{top:.88in;font-size:12pt;letter-spacing:.08em}
.two{top:1.0in;font-family:Signature;font-size:82pt;white-space:nowrap}
.truck{top:2.04in;text-align:center}
.truck img{display:block;width:3.42in;margin-left:.92in}
.join{top:4.74in;font-family:Sacramento;font-size:25pt}
.bday{top:5.16in;font-size:14pt;letter-spacing:.075em;text-indent:.075em}
.when{top:5.5in;display:flex;justify-content:center;align-items:center;gap:.13in;font-size:11pt}
.when span{width:1.52in;padding:.075in 0 .085in;border:solid #1d1b1c;border-width:.7pt 0}
.when svg{width:.22in}
.info{top:5.98in;display:flex;justify-content:center;align-items:center;gap:.2in}
.info .qr{width:.8in;height:.8in}
.info .qr svg{display:block;width:100%;height:100%}
.info p{text-align:left;font-size:10pt;line-height:1.42}
.info .rsvp{margin-top:.03in;font-size:8.6pt}
</style>
<section class="side front"><img class="border" src="${image('card/border-art.png')}"><div class="layout">
  <p class="name">HARMONY</p>
  <p class="is">IS</p>
  <p class="two">Two sweet</p>
  <div class="truck"><img src="${image('card/truck-art.png')}"></div>
  <p class="join">Join us to celebrate</p>
  <p class="bday">HARMONY’S SECOND BIRTHDAY</p>
  <div class="when"><span>February 6th, 2027</span>
    <svg viewBox="-28 -4 56 52"><path d="M0 9 C-3 -9 -27 -9 -26 11 C-25 28 -8 34 0 46 C8 34 25 28 26 11 C27 -9 3 -9 0 9 Z" fill="#ec9189"/></svg>
    <span>3:00 PM</span></div>
  <div class="info"><div class="qr">${qr}</div>
    <div><p>1399 Coral Berry Ct<br>Yorkville, IL 60560</p><p class="rsvp">RSVP and registry:<br>harmony.victoria-lewis.us</p></div></div>
</div></section>
<section class="side back"><img src="${image('card/back-art.png')}"></section>`

writeFileSync('.tmp/card.html', html)
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const page = await browser.newPage()
await page.setViewport({ width: 504, height: 1392, deviceScaleFactor: 6.25 }) // 96 * 6.25 = 600dpi
await page.goto(pathToFileURL(resolve('.tmp/card.html')).href, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
await page.pdf({ path: 'card/harmony-card-print.pdf', preferCSSPageSize: true, printBackground: true })
const trim = y => ({ x: 12, y, width: 480, height: 672 })
await page.screenshot({ path: 'card/harmony-card-front.png', clip: trim(12) })
await page.screenshot({ path: 'card/harmony-card-back.png', clip: trim(696 + 12) })
await browser.close()
