import path from 'node:path'
import fs from 'node:fs/promises'
import {PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName} from 'pdf-lib'
import {distDir, exists, run} from './helpers.js'
import {BOOK_ORDER, preparePage, printOptions, withPdfBrowser} from './pdfs.js'

const findBooks = async(outputDir) => {
  const files = await fs.readdir(outputDir)
  const books = await Promise.all(files.filter(file => file.endsWith('.pdf')).map(async(file) => {
    const name = path.basename(file, '.pdf')
    if (await exists(path.join(distDir, name, 'index.html'))) return name
    return null
  }))
  return books.filter(Boolean)
}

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
  await preparePage(page, url)
  await page.emulateMediaType('print')
}

const bookmarkBook = async(browser, url, file) => {
  const page = await browser.newPage()
  try {
    await preparePrintPage(page, url)
    const headings = await page.evaluate(readHeadings, GENERATED_HEADING_PREFIX)
    // Chromium resolves the heading positions in a temporary print. Keep the original pages.
    const probe = await PDFDocument.load(await page.pdf(printOptions), {updateMetadata: false})
    const document = await PDFDocument.load(await fs.readFile(file), {updateMetadata: false})
    const pageCount = document.getPageCount()
    if (probe.getPageCount() !== pageCount) throw new Error(`Bookmark print does not match ${file}`)

    const bookmarks = resolveBookmarks(probe, headings)
    addBookmarks(document, bookmarks)
    await fs.writeFile(file, await document.save())
    return {bookmarks, pageCount}
  } finally {
    await page.close()
  }
}

const bookmarkWebsite = async(browser, origin, outputDir, books) => {
  const page = await browser.newPage()
  try {
    await preparePrintPage(page, `${origin}/`)
    const title = await page.$eval('main h1', heading => heading.innerText.trim())
    const file = path.join(outputDir, 'tevadynamica.pdf')
    const document = await PDFDocument.load(await fs.readFile(file), {updateMetadata: false})
    const outline = [{title, pageIndex: 0, view: [PDFName.of('Fit')], children: []}]
    const bookPages = BOOK_ORDER.reduce((total, name) => total + books.get(name).pageCount, 0)
    let nextPage = document.getPageCount() - bookPages
    for (const name of BOOK_ORDER) {
      const {bookmarks, pageCount} = books.get(name)
      const offset = nextPage
      outline.push(...bookmarks.map(bookmark => ({...bookmark, offset})))
      nextPage += pageCount
    }
    addBookmarks(document, outline)
    await fs.writeFile(file, await document.save())
  } finally {
    await page.close()
  }
}

const bookmarkPdfs = async() => {
  const outputDir = path.join(distDir, 'pdfs')
  const pages = await findBooks(outputDir)
  await withPdfBrowser(async(browser, origin) => {
    const books = await Promise.all(pages.map(async(name) => {
      const outputPath = path.join(outputDir, `${name}.pdf`)
      return [name, await bookmarkBook(browser, `${origin}/${name}/`, outputPath)]
    }))
    await bookmarkWebsite(browser, origin, outputDir, new Map(books))
    console.log('✅ Added PDF bookmarks')
  })
}

run(bookmarkPdfs, '❌ Error adding PDF bookmarks:')
