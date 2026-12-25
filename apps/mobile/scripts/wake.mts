/** Opens every built page the way a browser would, waits for the program to start and plays through one verdict. */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { JSDOM, VirtualConsole } from 'jsdom'
import { FONT } from '../src/letters.ts'

const root = join(import.meta.dirname, '../dist')
const base = process.env.WEB_BASE ?? ''
const TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg' }

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname).slice(base.length)
  const file = [path, `${path}.html`, `${path}/index.html`, path.startsWith('/j/') ? '/j/[id].html' : '', '/+not-found.html']
    .map((p) => root + p)
    .find((p) => existsSync(p) && statSync(p).isFile())!
  res.setHeader('content-type', TYPES[file.split('.').pop()!] ?? 'application/octet-stream')
  res.end(readFileSync(file))
}).listen(0)
const site = `http://localhost:${(server.address() as AddressInfo).port}${base}`

async function open(path: string, width: number) {
  const problems: string[] = []
  const log = new VirtualConsole()
  const note = (...what: unknown[]) => void problems.push(what.map((w) => (w as Error)?.message ?? String(w)).join(' '))
  log.on('error', note)
  log.on('warn', note)
  log.on('jsdomError', note)
  const dom = await JSDOM.fromURL(site + path, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole: log,
    // What a browser has and jsdom does not: sizes, and the observers that report them.
    beforeParse(w) {
      const box = { width: Math.min(width, 640), height: 800, x: 0, y: 0 }
      Object.assign(w, {
        innerWidth: width,
        innerHeight: 800,
        scrollTo() {},
        fetch: (u: string, init?: RequestInit) => fetch(new URL(u, w.location.href), init),
        matchMedia: (media: string) => ({ matches: media.includes('reduce'), media, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
        ResizeObserver: class {
          private readonly tell: (e: unknown[]) => void
          constructor(tell: (e: unknown[]) => void) {
            this.tell = tell
          }
          observe(target: Element) {
            this.tell([{ target, contentRect: box }])
          }
          unobserve() {}
          disconnect() {}
        },
      })
      for (const [name, value] of [['clientWidth', width], ['clientHeight', 800], ['offsetWidth', box.width], ['offsetHeight', 40]] as const) Object.defineProperty(w.HTMLElement.prototype, name, { configurable: true, get: () => value })
    },
  })
  const page = dom.window.document
  const until = async (ready: () => unknown, what: string) => {
    for (let i = 0; i < 100; i++) {
      if (ready()) return
      await new Promise((r) => setTimeout(r, 100))
    }
    throw new Error(`${path}: ${what} never happened. ${problems.join(' | ')}`)
  }
  await until(() => Object.keys(page.getElementById('root') ?? {}).some((k) => k.startsWith('__react')) && page.querySelector('[role=main]'), 'the program starting')
  // Time for React to compare the page it received with the one it draws.
  await new Promise((r) => setTimeout(r, 400))
  return { dom, page, problems, until }
}

const ruling = JSON.parse(readFileSync(join(root, '../../../packages/rulings/data/rulings.json'), 'utf8')).rulings[0].id as string
const PAGES = ['/', '/jugada', '/fallos', `/fallos/${ruling}`, '/reglas', '/como-funciona', '/privacidad', '/condiciones', '/j/abc', '/nada']

const bad = (
  await Promise.all(
    PAGES.flatMap((path) => [390, 1280].map((width) => ({ path, width }))).map(async ({ path, width }) => {
      const { dom, page, problems } = await open(path, width)
      if (!page.title) problems.push('it has no title')
      // The letters of the design: each one declared, and its file where the page says.
      for (const name of Object.values(FONT)) {
        const file = [...page.querySelectorAll('style')].map((e) => e.textContent!.split(`font-family:"${name}"`)[1]?.match(/url\("([^"]+)"\)/)?.[1]).find(Boolean)
        if (!file) problems.push(`it never loads ${name}`)
        else if (!existsSync(root + file.slice(base.length))) problems.push(`${file} does not exist`)
      }
      dom.window.close()
      return problems.map((p) => `${path} at ${width}: ${p}`)
    }),
  )
).flat()

const { dom, page, problems, until } = await open('/jugada', 1280)
const groups = () => [...page.querySelectorAll('[role=radiogroup]')]
// A question with many answers has two rods with the same name.
const answered = () => new Set(groups().filter((g) => g.querySelector('[aria-checked=true]')).map((g) => g.getAttribute('aria-label')))
const unanswered = () => groups().find((g) => !answered().has(g.getAttribute('aria-label')))
await until(unanswered, 'the first question')
// Answers whatever it asks, always with the first option, until there is nothing left to ask.
for (let i = 0; i < 12 && unanswered(); i++) {
  const before = answered().size
  ;(unanswered()!.querySelector('[role=radio]') as HTMLElement).click()
  await until(() => answered().size > before, 'an answer staying put')
}
await until(() => /(Bien|Mal) pitada/.test(page.body.textContent ?? ''), 'the verdict')
dom.window.close()
bad.push(...problems)

server.close()
if (bad.length) {
  console.error(bad.join('\n'))
  process.exit(1)
}
console.log(`${PAGES.length} pages wake up at two sizes, and one play gets its verdict.`)
process.exit(0)
