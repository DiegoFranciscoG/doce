import type { FrameSource } from '@doce/vision'

export interface Picture {
  uri: string
  width: number
  height: number
}

/** A video of the person's device. It is read there and never sent anywhere. */
export interface Clip extends FrameSource {
  /** The same frame as a picture to show, larger than the one the models read. */
  picture(time: number): Promise<Picture>
  close(): void
}

/** The models read small pictures, so a larger frame would only be slower. */
export const READ_WIDTH = 640
export const SHOW_WIDTH = 1280

export class ClipError extends Error {}
