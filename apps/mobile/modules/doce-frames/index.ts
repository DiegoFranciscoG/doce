import { requireNativeModule } from 'expo'

export interface Info {
  id: string
  duration: number
  width: number
  height: number
  fps: number
}

interface DoceFrames {
  /** Opens a video of the device. The size already takes into account how the phone was held. */
  open(uri: string): Promise<Info>
  /** One frame as RGBA, four bytes per pixel. */
  frame(id: string, time: number, width: number, height: number): Promise<Uint8Array>
  /** One frame as a JPEG file in the app's cache. */
  picture(id: string, time: number, maxWidth: number): Promise<{ uri: string; width: number; height: number }>
  close(id: string): void
}

export default requireNativeModule<DoceFrames>('DoceFrames')
