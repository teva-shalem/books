import http from 'node:http'
import path from 'node:path'
import {once} from 'node:events'
import {constants} from 'node:fs'
import fs from 'node:fs/promises'
import handler from 'serve-handler'
import puppeteer from 'puppeteer'
import {PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName} from 'pdf-lib'
import {distDir, exists, run} from './helpers.js'

const IGNORED_DIRS = ['assets', 'images', 'pdfs']
const STATIC_PDF_DIR = path.resolve(distDir, '../books/.vuepress/public/pdfs')

const findBookPages = async() => {
  const entries = await fs.readdir(distDir, {withFileTypes: true})
  const directories = entries.filter(entry => entry.isDirectory() && !IGNORED_DIRS.includes(entry.name.toLowerCase()))
  const pages = await Promise.all(directories.map(async({name}) => {
    if (await exists(path.join(distDir, name, 'index.html'))) return name
    return null
  }))
  return pages.filter(Boolean)
}

const copyStaticPdfs = async(outputDir) => {
  if (!await exists(STATIC_PDF_DIR)) return
  const pdfs = await fs.readdir(STATIC_PDF_DIR, {withFileTypes: true})
  await Promise.all(pdfs.map(({name}) => fs.copyFile(
    path.join(STATIC_PDF_DIR, name),
    path.join(outputDir, name),
    constants.COPYFILE_EXCL,
  )))
}

const PORT = 5050
const PAGE_TIMEOUT_MS = 60000
const GENERATED_HEADING_PREFIX = 'pdf-heading-'

const readHeadings = (prefix) => {
  const roots = []
  const parents = []
  const headings = document.querySelectorAll('article :is(h1, h2, h3, h4, h5, h6)')
  for (const [index, heading] of headings.entries()) {
    const title = heading.innerText.trim()
    if (!title) continue

    const level = Number(heading.tagName.slice(1))
    const anchor = `${prefix}${index}`
    const marker = document.createElement('span')
    marker.id = anchor
    marker.style.position = 'absolute'
    // Chromium records destinations referenced by links, including hidden links.
    const link = document.createElement('a')
    link.style.display = 'none'
    link.href = `#${anchor}`
    heading.prepend(marker, link)
    const entry = {title, anchor, children: []}
    while (parents.length && parents[parents.length - 1].level >= level) parents.pop()
    const parent = parents[parents.length - 1]?.entry
    const siblings = parent?.children ?? roots
    siblings.push(entry)
    parents.push({level, entry})
  }
  const cards = document.querySelectorAll('#table-of-qualities tbody tr > td:first-child')
  if (cards.length) {
    // The Rosetta Stone table ends the book and prints one card per page.
    roots[0].children.push(...Array.from(cards, (cell, index) => ({
      title      : cell.innerText.trim(),
      pageFromEnd: cards.length - index,
      children   : [],
    })))
  }
  return roots
}

const resolveBookmarks = (document, headings) => {
  const dictionary = document.catalog.lookup(PDFName.of('Dests'), PDFDict)
  const pages = document.getPages()
  const resolve = ({title, anchor, children, pageFromEnd}) => {
    if (pageFromEnd) {
      const pageIndex = pages.length - pageFromEnd
      return {title, pageIndex, view: [PDFName.of('FitH'), pages[pageIndex].getHeight()], children}
    }
    const name = PDFName.of(anchor)
    const destination = dictionary.lookup(name, PDFArray)
    dictionary.delete(name)
    return {
      title,
      pageIndex: pages.findIndex(page => page.ref === destination.get(0)),
      view     : destination.asArray().slice(1),
      children : children.map(resolve),
    }
  }
  return headings.map(resolve)
}

const addBookmarks = (document, entries) => {
  const {context} = document
  const pages = document.getPages()
  const root = context.obj({Type: 'Outlines'})
  const rootRef = context.register(root)
  const writeChildren = (parent, parentRef, children, offset = 0) => {
    if (!children.length) return 0
    const refs = children.map(() => context.nextRef())
    const count = children.reduce((total, entry, index) => {
      const pageOffset = entry.offset ?? offset
      const item = context.obj({
        Title : PDFHexString.fromText(entry.title),
        Parent: parentRef,
        Dest  : [pages[entry.pageIndex + pageOffset].ref, ...entry.view],
      })
      if (index > 0) item.set(PDFName.of('Prev'), refs[index - 1])
      if (index + 1 < refs.length) item.set(PDFName.of('Next'), refs[index + 1])
      context.assign(refs[index], item)
      return total + 1 + writeChildren(item, refs[index], entry.children, pageOffset)
    }, 0)
    parent.set(PDFName.of('First'), refs[0])
    parent.set(PDFName.of('Last'), refs[refs.length - 1])
    parent.set(PDFName.of('Count'), context.obj(count))
    return count
  }
  writeChildren(root, rootRef, entries)
  document.catalog.set(PDFName.of('Outlines'), rootRef)
}

const preparePrintPage = async(page, url) => {
  await page.setViewport({width: 1200, height: 800})
  await page.goto(url, {waitUntil: 'networkidle2', timeout: PAGE_TIMEOUT_MS})
  await page.emulateMediaType('print')
}

const printOptions = {
  format         : 'A5',
  printBackground: true,
  margin         : {top: '0px', bottom: '0px', left: '0px', right: '0px'},
  timeout        : PAGE_TIMEOUT_MS,
}

const renderPage = async(browser, url) => {
  const page = await browser.newPage()
  try {
    await preparePrintPage(page, url)
    const headings = await page.evaluate(readHeadings, GENERATED_HEADING_PREFIX)
    const pdf = await page.pdf(printOptions)
    const document = await PDFDocument.load(pdf, {updateMetadata: false})
    const bookmarks = resolveBookmarks(document, headings)
    addBookmarks(document, bookmarks)
    return {pdf: await document.save(), bookmarks}
  } finally {
    await page.close()
  }
}

const BOOK_ORDER = [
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

const generateWebsitePdf = async(browser, origin, outputDir, bookmarks) => {
  const collection = await PDFDocument.create()
  const append = async(pdf) => {
    const book = await PDFDocument.load(pdf)
    const pages = await collection.copyPages(book, book.getPageIndices())
    pages.forEach(page => collection.addPage(page))
  }

  const page = await browser.newPage()
  const outline = []
  try {
    await preparePrintPage(page, `${origin}/`)
    const title = await page.$eval('main h1', heading => heading.innerText.trim())
    outline.push({title, pageIndex: 0, view: [PDFName.of('Fit')], children: []})
    await append(await page.pdf(printOptions))
  } finally {
    await page.close()
  }

  await BOOK_ORDER.reduce(async(previous, name) => {
    await previous
    const offset = collection.getPageCount()
    outline.push(...bookmarks.get(name).map(bookmark => ({...bookmark, offset})))
    await append(await fs.readFile(path.join(outputDir, `${name}.pdf`)))
  }, Promise.resolve())
  addBookmarks(collection, outline)
  await fs.writeFile(path.join(outputDir, 'tevadynamica.pdf'), await collection.save())
}

const generatePdfs = async(pages, outputDir) => {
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
      const books = await Promise.all(pages.map(async(name) => {
        const outputPath = path.join(outputDir, `${name}.pdf`)
        const {pdf, bookmarks} = await renderPage(browser, `${origin}/${name}/`)
        await fs.writeFile(outputPath, pdf)
        console.log(`   ✔ Saved: ${name}.pdf`)
        return [name, bookmarks]
      }))
      await generateWebsitePdf(browser, origin, outputDir, new Map(books))
    } finally {
      await browser.close()
    }
  } finally {
    await new Promise((resolve) => { server.close(resolve) })
  }
}

const buildPdfs = async() => {
  const outputDir = path.join(distDir, 'pdfs')
  const pages = await findBookPages()

  await fs.rm(outputDir, {recursive: true, force: true})
  await fs.mkdir(outputDir)
  await generatePdfs(pages, outputDir)
  await copyStaticPdfs(outputDir)
  console.log('✅ Individual and combined PDFs successfully generated!')
}

run(buildPdfs, '❌ Error generating PDF:')
