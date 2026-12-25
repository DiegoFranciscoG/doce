import type { Frame } from '@doce/vision'
import DoceFrames from '../../modules/doce-frames'
import { ClipError, READ_WIDTH, SHOW_WIDTH, type Clip } from './types'

export async function openClip(uri: string): Promise<Clip> {
  const info = await DoceFrames.open(uri).catch(() => {
    throw new ClipError('Este teléfono no puede leer ese video. Prueba con un archivo MP4.')
  })
  const k = Math.min(1, READ_WIDTH / info.width)
  const width = Math.round(info.width * k)
  const height = Math.round(info.height * k)
  return {
    duration: info.duration,
    width,
    height,
    fps: info.fps,
    async frame(time): Promise<Frame> {
      const data = await DoceFrames.frame(info.id, time, width, height)
      return { width, height, time, data }
    },
    picture: (time) => DoceFrames.picture(info.id, time, SHOW_WIDTH),
    close: () => DoceFrames.close(info.id),
  }
}
