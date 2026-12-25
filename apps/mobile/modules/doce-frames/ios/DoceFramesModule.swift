import AVFoundation
import ExpoModulesCore
import UIKit

private struct Clip {
  let generator: AVAssetImageGenerator
  let size: CGSize
}

private final class FrameError: Exception, @unchecked Sendable {
  override var reason: String { "The frame could not be read" }
}

public final class DoceFramesModule: Module {
  private var clips: [String: Clip] = [:]
  private let lock = NSLock()

  private func clip(_ id: String) throws -> Clip {
    lock.lock()
    defer { lock.unlock() }
    guard let clip = clips[id] else { throw FrameError() }
    return clip
  }

  private func image(_ id: String, _ time: Double) async throws -> CGImage {
    let at = CMTime(seconds: max(0, time), preferredTimescale: 600)
    return try await clip(id).generator.image(at: at).image
  }

  public func definition() -> ModuleDefinition {
    Name("DoceFrames")

    AsyncFunction("open") { (uri: URL) async throws -> [String: Any] in
      let asset = AVURLAsset(url: uri)
      guard let track = try await asset.loadTracks(withMediaType: .video).first else { throw FrameError() }
      let (natural, transform, fps) = try await track.load(.naturalSize, .preferredTransform, .nominalFrameRate)
      let duration = try await asset.load(.duration)
      let turned = natural.applying(transform)
      let size = CGSize(width: abs(turned.width), height: abs(turned.height))
      let generator = AVAssetImageGenerator(asset: asset)
      generator.appliesPreferredTrackTransform = true
      // Without tolerance, so that the frame is the one asked for and not the closest key frame.
      generator.requestedTimeToleranceBefore = .zero
      generator.requestedTimeToleranceAfter = .zero
      let id = UUID().uuidString
      self.lock.withLock { self.clips[id] = Clip(generator: generator, size: size) }
      return ["id": id, "duration": duration.seconds, "width": size.width, "height": size.height, "fps": Double(fps)]
    }

    AsyncFunction("frame") { (id: String, time: Double, width: Int, height: Int) async throws -> Data in
      let image = try await self.image(id, time)
      var pixels = Data(count: width * height * 4)
      let drawn = pixels.withUnsafeMutableBytes { (buffer: UnsafeMutableRawBufferPointer) -> Bool in
        guard let context = CGContext(
          data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
          space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
        ) else { return false }
        context.interpolationQuality = .medium
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        return true
      }
      guard drawn else { throw FrameError() }
      return pixels
    }

    AsyncFunction("picture") { (id: String, time: Double, maxWidth: Double) async throws -> [String: Any] in
      let image = try await self.image(id, time)
      let scale = min(1, maxWidth / Double(image.width))
      let size = CGSize(width: (Double(image.width) * scale).rounded(), height: (Double(image.height) * scale).rounded())
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let data = UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.85) { _ in
        UIImage(cgImage: image).draw(in: CGRect(origin: .zero, size: size))
      }
      let file = FileManager.default.temporaryDirectory.appendingPathComponent("doce-\(UUID().uuidString).jpg")
      try data.write(to: file)
      return ["uri": file.absoluteString, "width": size.width, "height": size.height]
    }

    Function("close") { (id: String) in
      let clip = self.lock.withLock { self.clips.removeValue(forKey: id) }
      clip?.generator.cancelAllCGImageGeneration()
    }
  }
}
