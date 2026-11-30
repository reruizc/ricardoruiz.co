// Máscara de persona con Vision (local). Uso: mascara salida/ foto1.jpg foto2.jpg …
import Foundation
import Vision
import AppKit
import CoreImage
let sal = CommandLine.arguments[1]; let ctx = CIContext()
for ruta in CommandLine.arguments.dropFirst(2) {
  guard let ci = CIImage(contentsOf: URL(fileURLWithPath: ruta)) else { continue }
  let r = VNGeneratePersonSegmentationRequest(); r.qualityLevel = .accurate; r.outputPixelFormat = kCVPixelFormatType_OneComponent8
  try? VNImageRequestHandler(ciImage: ci, options: [:]).perform([r])
  guard let b = r.results?.first?.pixelBuffer else { continue }
  var m = CIImage(cvPixelBuffer: b); m = m.transformed(by: CGAffineTransform(scaleX: ci.extent.width / m.extent.width, y: ci.extent.height / m.extent.height))
  let u = URL(fileURLWithPath: sal + "/" + URL(fileURLWithPath: ruta).deletingPathExtension().lastPathComponent + ".png")
  try? ctx.writePNGRepresentation(of: m, to: u, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray())
}
