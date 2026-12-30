// swift scripts/encode-preview.swift <folder of PNG frames> <out.mp4> <overlap> <kbit/s> [width]
//
// Called by build-previews.js. Encodes numbered frames as a silent H.264 clip of
// 800x420, or of the width asked for, at 24 frames a second with the encoder that macOS carries, so nothing
// has to be installed. The last <overlap> frames dissolve into the first ones,
// which is what makes the clip loop without a jump.
import AVFoundation
import AppKit

let args = CommandLine.arguments
guard args.count == 5 || args.count == 6, let overlap = Int(args[3]), let kbits = Int(args[4]) else {
  fatalError("usage: encode-preview.swift <frames> <out.mp4> <overlap> <kbit/s> [width]")
}
let folder = args[1], out = URL(fileURLWithPath: args[2])
let width = args.count == 6 ? Int(args[5])! : 800, height = width * 21 / 40, fps: Int32 = 24
let frames = try FileManager.default.contentsOfDirectory(atPath: folder)
  .filter { $0.hasSuffix(".png") }.sorted()
let count = frames.count - overlap

func image(_ i: Int) -> CGImage {
  let url = URL(fileURLWithPath: folder).appendingPathComponent(frames[i]) as CFURL
  return CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(url, nil)!, 0, nil)!
}

try? FileManager.default.removeItem(at: out)
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264,
  AVVideoWidthKey: width,
  AVVideoHeightKey: height,
  AVVideoColorPropertiesKey: [
    AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
    AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
    AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
  ],
  AVVideoCompressionPropertiesKey: [
    AVVideoAverageBitRateKey: kbits * 1000,
    AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
    AVVideoMaxKeyFrameIntervalKey: count,
    AVVideoExpectedSourceFrameRateKey: fps,
  ],
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String: width,
  kCVPixelBufferHeightKey as String: height,
])
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

for k in 0..<count {
  while !input.isReadyForMoreMediaData { usleep(2000) }
  var made: CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &made)
  let buffer = made!
  CVPixelBufferLockBaseAddress(buffer, [])
  let canvas = CGContext(
    data: CVPixelBufferGetBaseAddress(buffer), width: width, height: height, bitsPerComponent: 8,
    bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
  canvas.interpolationQuality = .high
  let area = CGRect(x: 0, y: 0, width: width, height: height)
  let i = k + overlap, into = i - count
  canvas.draw(image(i), in: area)
  if overlap > 0 && into >= 0 {
    canvas.setAlpha(CGFloat(into + 1) / CGFloat(overlap))
    canvas.draw(image(into), in: area)
  }
  CVPixelBufferUnlockBaseAddress(buffer, [])
  adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(k), timescale: fps))
}

input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
guard writer.status == .completed else { fatalError("\(String(describing: writer.error))") }
let bytes = try FileManager.default.attributesOfItem(atPath: out.path)[.size] as! Int
print("\(out.lastPathComponent): \(count) frames, \(bytes / 1024) KB")
