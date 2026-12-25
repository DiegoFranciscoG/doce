import type { Frame } from '@doce/vision'
import { ClipError, READ_WIDTH, SHOW_WIDTH, type Clip, type Picture } from './types'

const event = (target: HTMLVideoElement, name: string, limit = 15_000) =>
  new Promise<void>((resolve, reject) => {
    const end = (error?: Error) => {
      clearTimeout(timer)
      target.removeEventListener(name, ok)
      target.removeEventListener('error', bad)
      error ? reject(error) : resolve()
    }
    const ok = () => end()
    const bad = () => end(new ClipError('Este navegador no puede leer ese video. Prueba con un archivo MP4.'))
    const timer = setTimeout(() => end(new ClipError('El video tardó demasiado en responder.')), limit)
    target.addEventListener(name, ok)
    target.addEventListener('error', bad)
  })

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  if (!pen) throw new ClipError('Este navegador no deja leer los cuadros del video.')
  return { canvas, pen }
}

export async function openClip(uri: string): Promise<Clip> {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = uri
  const ready = event(video, 'loadeddata')
  video.load()
  await ready
  if (!video.videoWidth) throw new ClipError('Ese archivo no tiene imagen.')
  let duration = video.duration
  if (!Number.isFinite(duration)) {
    // Recordings made in a browser do not carry their length until the end has been read once.
    const changed = event(video, 'durationchange')
    video.currentTime = 1e7
    await changed
    duration = video.duration
  }

  const scaled = (max: number) => {
    const k = Math.min(1, max / video.videoWidth)
    return { width: Math.round(video.videoWidth * k), height: Math.round(video.videoHeight * k) }
  }
  const small = scaled(READ_WIDTH)
  const read = sheet(small.width, small.height)

  // One seek at a time: a second one would change the frame under the first.
  let queue: Promise<unknown> = Promise.resolve()
  const at = <T>(time: number, use: () => T): Promise<T> => {
    const job = queue.then(async () => {
      const to = Math.min(Math.max(0, time), Math.max(0, duration - 0.001))
      if (Math.abs(video.currentTime - to) > 1e-4) {
        const done = event(video, 'seeked')
        video.currentTime = to
        await done
      }
      return use()
    })
    queue = job.catch(() => {})
    return job
  }

  return {
    duration,
    ...small,
    fps: 0,
    frame: (time) =>
      at(time, (): Frame => {
        read.pen.drawImage(video, 0, 0, small.width, small.height)
        return { ...small, time, data: read.pen.getImageData(0, 0, small.width, small.height).data }
      }),
    picture: (time) =>
      at(time, (): Picture => {
        const size = scaled(SHOW_WIDTH)
        const big = sheet(size.width, size.height)
        big.pen.drawImage(video, 0, 0, size.width, size.height)
        return { uri: big.canvas.toDataURL('image/jpeg', 0.85), ...size }
      }),
    close: () => {
      video.removeAttribute('src')
      video.load()
    },
  }
}
