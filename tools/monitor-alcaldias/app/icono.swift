// Dibuja el ícono (azul del sitio con las cuatro barras) → icono.iconset. Lo llama construir.sh.
import AppKit
let dir = CommandLine.arguments[1]
try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
for (lado, nombre) in [(16,"16x16"),(32,"16x16@2x"),(32,"32x32"),(64,"32x32@2x"),(128,"128x128"),(256,"128x128@2x"),(256,"256x256"),(512,"256x256@2x"),(512,"512x512"),(1024,"512x512@2x")] {
    let n = CGFloat(lado)
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: lado, pixelsHigh: lado, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let m = n * 0.09
    NSColor(red: 0.106, green: 0.247, blue: 0.816, alpha: 1).setFill()
    NSBezierPath(roundedRect: NSRect(x: m, y: m, width: n - 2 * m, height: n - 2 * m), xRadius: n * 0.2, yRadius: n * 0.2).fill()
    let w = n * 0.105, sep = n * 0.055, base = n * 0.30, x0 = (n - (4 * w + 3 * sep)) / 2
    for (i, h) in [0.42, 0.31, 0.19].enumerated() {
        NSColor.white.setFill()
        NSBezierPath(roundedRect: NSRect(x: x0 + CGFloat(i) * (w + sep), y: base, width: w, height: n * h), xRadius: w * 0.22, yRadius: w * 0.22).fill()
    }
    NSColor(red: 0.945, green: 0.776, blue: 0.333, alpha: 1).setFill()
    NSBezierPath(roundedRect: NSRect(x: x0 + 3 * (w + sep), y: base, width: w, height: n * 0.09), xRadius: w * 0.22, yRadius: w * 0.22).fill()
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(dir)/icon_\(nombre).png"))
}
