import { cleanup } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { afterEach, vi } from 'vitest'

/** jsdom has no layout. Everything measures as wide as a phone, so that the rods know where their stops are. */
export const screen = { width: 390, rod: 338 }
Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => screen.rod })
Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 100 })
globalThis.ResizeObserver = class {
  private readonly tell: ResizeObserverCallback
  constructor(tell: ResizeObserverCallback) {
    this.tell = tell
  }
  observe(target: Element) {
    this.tell([{ target } as ResizeObserverEntry], this as unknown as ResizeObserver)
  }
  unobserve() {}
  disconnect() {}
}
window.matchMedia ??= ((query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as unknown as typeof window.matchMedia

export const route = { path: '/', params: {} as Record<string, string>, pushed: [] as string[] }

const address = (href: unknown) => (typeof href === 'string' ? href : Object.entries((href as { params: Record<string, string> }).params).reduce((p, [k, v]) => p.replace(`[${k}]`, v), (href as { pathname: string }).pathname))

vi.mock('expo-router', async () => {
  const { Text } = await import('react-native')
  return {
    Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => createElement(Text as never, { href: address(href), role: 'link', ...rest }, children),
    useRouter: () => ({ push: (p: string) => route.pushed.push(p), replace: (p: string) => route.pushed.push(p) }),
    useIsFocused: () => true,
    usePathname: () => route.path,
    useLocalSearchParams: () => route.params,
  }
})
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn(async () => ({ assets: null })), VideoExportPreset: { Passthrough: 0 } }))
vi.mock('expo-clipboard', () => ({ setStringAsync: vi.fn(async () => true) }))
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))

afterEach(() => {
  cleanup()
  route.path = '/'
  route.params = {}
  route.pushed.length = 0
})
