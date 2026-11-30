// Ojos y contorno de cada cara con Vision (local). Uso: caras foto1.jpg foto2.jpg … → una línea JSON por foto
import Foundation
import Vision
import AppKit
for ruta in CommandLine.arguments.dropFirst() {
  guard let im = NSImage(contentsOfFile: ruta), let cg = im.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("{\"f\":\"\(ruta)\"}"); continue }
  let W = Double(cg.width), H = Double(cg.height), r = VNDetectFaceLandmarksRequest()
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([r])
  guard let c = r.results?.max(by: { $0.boundingBox.width < $1.boundingBox.width }), let l = c.landmarks else { print("{\"f\":\"\(ruta)\"}"); continue }
  func med(_ x: VNFaceLandmarkRegion2D?) -> [Double] { guard let x = x else { return [] }; let p = x.pointsInImage(imageSize: CGSize(width: W, height: H)); let n = Double(p.count); return [p.reduce(0) { $0 + Double($1.x) } / n, H - p.reduce(0) { $0 + Double($1.y) } / n] }
  let con = (l.faceContour?.pointsInImage(imageSize: CGSize(width: W, height: H)) ?? []).map { [Double($0.x), H - Double($0.y)] }
  let b = c.boundingBox
  let d: [String: Any] = ["f": ruta, "w": W, "h": H, "oi": med(l.leftEye), "od": med(l.rightEye), "boca": med(l.outerLips), "con": con, "caja": [b.minX * W, H - b.maxY * H, b.width * W, b.height * H], "yaw": c.yaw?.doubleValue ?? 0, "roll": c.roll?.doubleValue ?? 0]
  print(String(data: try! JSONSerialization.data(withJSONObject: d), encoding: .utf8)!)
}
