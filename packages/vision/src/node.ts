import { spawn } from 'node:child_process'
import type { Frame, FrameSource } from './types.ts'

function run(command: string, args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    const out: Buffer[] = []
    let err = ''
    child.stdout.on('data', (d: Buffer) => out.push(d))
    child.stderr.on('data', (d: Buffer) => (err += d))
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`${command} ended with ${code}: ${err.trim()}`))))
  })
}

/** Reads a whole short clip into memory. Meant for measuring, not for full matches. */
export async function openClip(path: string, maxWidth = 960): Promise<FrameSource> {
  const info = JSON.parse(
    (await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate', '-of', 'json', path])).toString(),
  ) as { streams: { width: number; height: number; avg_frame_rate: string }[] }
  const stream = info.streams[0]
  if (!stream) throw new Error(`${path} has no video`)
  const [n, d] = stream.avg_frame_rate.split('/').map(Number) as [number, number]
  const fps = n / d
  const width = Math.min(maxWidth, stream.width)
  const height = Math.round((stream.height * width) / stream.width / 2) * 2
  const raw = await run('ffmpeg', ['-v', 'error', '-i', path, '-vf', `scale=${width}:${height}`, '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'])
  const bytes = width * height * 4
  const count = Math.floor(raw.length / bytes)
  return {
    width,
    height,
    fps,
    duration: count / fps,
    async frame(time: number): Promise<Frame> {
      const i = Math.min(count - 1, Math.max(0, Math.round(time * fps)))
      return { width, height, time: i / fps, data: raw.subarray(i * bytes, (i + 1) * bytes) }
    },
  }
}
