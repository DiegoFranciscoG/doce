package expo.modules.doceframes

import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.ByteBuffer
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.min
import kotlin.math.roundToInt

private class FrameException : CodedException("The frame could not be read")

private class Clip(val reader: MediaMetadataRetriever, val width: Int, val height: Int)

class DoceFramesModule : Module() {
  private val clips = ConcurrentHashMap<String, Clip>()

  private fun MediaMetadataRetriever.number(key: Int) = extractMetadata(key)?.toDoubleOrNull()

  private fun read(id: String, time: Double, width: Int, height: Int): Bitmap {
    val clip = clips[id] ?: throw FrameException()
    val micros = (time.coerceAtLeast(0.0) * 1_000_000).toLong()
    // The reader is not safe to use from two threads at once.
    return synchronized(clip) {
      clip.reader.getScaledFrameAtTime(micros, MediaMetadataRetriever.OPTION_CLOSEST, width, height)
    } ?: throw FrameException()
  }

  override fun definition() = ModuleDefinition {
    Name("DoceFrames")

    AsyncFunction("open") { uri: Uri ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val reader = MediaMetadataRetriever()
      try {
        reader.setDataSource(context, uri)
        val turned = (reader.number(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION) ?: 0.0).toInt() % 180 != 0
        val w = reader.number(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toInt() ?: throw FrameException()
        val h = reader.number(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toInt() ?: throw FrameException()
        val duration = (reader.number(MediaMetadataRetriever.METADATA_KEY_DURATION) ?: throw FrameException()) / 1000
        val frames = reader.number(MediaMetadataRetriever.METADATA_KEY_VIDEO_FRAME_COUNT) ?: 0.0
        val clip = Clip(reader, if (turned) h else w, if (turned) w else h)
        val id = UUID.randomUUID().toString()
        clips[id] = clip
        mapOf("id" to id, "duration" to duration, "width" to clip.width, "height" to clip.height, "fps" to if (duration > 0) frames / duration else 0.0)
      } catch (e: Exception) {
        reader.release()
        throw e
      }
    }

    AsyncFunction("frame") { id: String, time: Double, width: Int, height: Int ->
      val found = read(id, time, width, height)
      val exact = if (found.width == width && found.height == height && found.config == Bitmap.Config.ARGB_8888) found
      else Bitmap.createScaledBitmap(found, width, height, true).copy(Bitmap.Config.ARGB_8888, false)
      val pixels = ByteArray(width * height * 4)
      // In memory ARGB_8888 is laid out as red, green, blue, alpha.
      exact.copyPixelsToBuffer(ByteBuffer.wrap(pixels))
      pixels
    }

    AsyncFunction("picture") { id: String, time: Double, maxWidth: Double ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val clip = clips[id] ?: throw FrameException()
      val scale = min(1.0, maxWidth / clip.width)
      val image = read(id, time, (clip.width * scale).roundToInt(), (clip.height * scale).roundToInt())
      val file = File(context.cacheDir, "doce-${UUID.randomUUID()}.jpg")
      file.outputStream().use { image.compress(Bitmap.CompressFormat.JPEG, 85, it) }
      mapOf("uri" to Uri.fromFile(file).toString(), "width" to image.width, "height" to image.height)
    }

    Function("close") { id: String ->
      clips.remove(id)?.let { synchronized(it) { it.reader.release() } }
      Unit
    }

    OnDestroy {
      clips.values.forEach { it.reader.release() }
      clips.clear()
    }
  }
}
