import { createElement } from 'react'
import { Out } from './button'

/**
 * Reading the video with several threads needs a page isolated from other sites. Then a browser only shows a player
 * from another site if it knows how to load it without cookies, and Firefox does not.
 */
const canEmbed = () => !globalThis.crossOriginIsolated || 'credentialless' in HTMLIFrameElement.prototype

/** The network's own player. Nothing is downloaded: the video is shown from where it was published. */
export function Embed({ src, link, title, tall }: { src: string; link: string; title: string; tall?: boolean }) {
  if (typeof HTMLIFrameElement !== 'undefined' && !canEmbed()) return <Out href={link}>Ver el video en su página</Out>
  return createElement('iframe', {
    src,
    title,
    allow: 'fullscreen; picture-in-picture; encrypted-media',
    referrerPolicy: 'strict-origin-when-cross-origin',
    credentialless: '',
    loading: 'lazy',
    style: { width: '100%', maxWidth: tall ? 360 : undefined, aspectRatio: tall ? '9 / 16' : '16 / 9', border: 0, background: '#000', display: 'block' },
  })
}
