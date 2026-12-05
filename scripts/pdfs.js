import http from 'node:http'
import {once} from 'node:events'
import handler from 'serve-handler'
import puppeteer from 'puppeteer'
import {distDir} from './helpers.js'

const PORT = 5050
const PAGE_TIMEOUT_MS = 60000

export const BOOK_ORDER = [
  // 'intro',
  'derech-hapeima',
  'sipur-hayahhid',
  'sod-haiibur',
  'sefer-yetzira',
  'composition-book',
  'mishvaot-hapeima',
  'rosetta-stone',
  'slideshow',
]

export const printOptions = {
  format         : 'A5',
  printBackground: true,
  margin         : {top: '0px', bottom: '0px', left: '0px', right: '0px'},
  timeout        : PAGE_TIMEOUT_MS,
}

export const preparePage = async(page, url) => {
  await page.setViewport({width: 1200, height: 800})
  await page.goto(url, {waitUntil: 'networkidle2', timeout: PAGE_TIMEOUT_MS})
  await page.emulateMediaType('print')
  await page.evaluate(async() => { await document.fonts.ready })
}

export const withPdfBrowser = async(task) => {
  const base = process.env.GITHUB_REPOSITORY?.endsWith('/books-forever') ? '/books-forever' : ''
  const server = http.createServer((req, res) => {
    if (base && req.url.startsWith(`${base}/`))
      req.url = req.url.replace(base, '')
    return handler(req, res, {public: distDir})
  })
  server.listen(PORT, '127.0.0.1')
  await once(server, 'listening')
  try {
    const origin = `http://127.0.0.1:${server.address().port}${base}`
    const browser = await puppeteer.launch({
      headless: 'new',
      args    : ['--no-sandbox', '--disable-setuid-sandbox'],
    })
    try {
      return await task(browser, origin)
    } finally {
      await browser.close()
    }
  } finally {
    await new Promise((resolve) => { server.close(resolve) })
  }
}
