import { createElement } from 'react'

/** The network's own player. Nothing is downloaded: the video is shown from where it was published. */
export function Embed({ src, title, tall }: { src: string; title: string; tall?: boolean }) {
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
