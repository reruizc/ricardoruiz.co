// Monitor Alcaldías · noticias, redes y lectura con el modelo local, sin Claude.
// Toda la lógica está en tools/monitor-alcaldias/monitor.sh; esto solo la llama y muestra el estado.
import SwiftUI
import AppKit

let GUION = "/Users/ricardoruiz/ricardoruiz.co/tools/monitor-alcaldias/monitor.sh"
let PAGINA = "https://ricardoruiz.co/monitor-alcaldias.html"

struct Cand: Decodable, Identifiable { let nombre: String; let n7: Int; let antes: Int; let fav: Int; let des: Int; let neu: Int; let semana: [String]; let redes2: Int; var id: String { nombre } }
struct Ciudad: Decodable, Identifiable { let id: String; let nombre: String; let n7: Int; let carrera: [String]; let candidatos: [Cand] }
struct Estado: Decodable {
    let corre: Bool; let paso: String?; let noticias: String; let noticias_horas: Double?; let lectura: String; let al_dia: Bool
    let hay_notas: Bool; let hechos: Int; let total: Int; let actual: String?; let ultima_seg: Int?; let alto: String?
    let otra: Bool; let diaria: Bool; let sube: Bool; let redes: String; let pubs: Int; let gasto_hoy: Double; let ciudades: [Ciudad]
}

func guion(_ que: String) -> (Int32, Data) {
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/bash"); p.arguments = [GUION, que]
    let t = Pipe(); p.standardOutput = t; p.standardError = FileHandle.nullDevice
    do { try p.run() } catch { return (1, Data()) }
    let d = t.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit()
    return (p.terminationStatus, d)
}

@MainActor final class Modelo: ObservableObject {
    @Published var e: Estado?
    @Published var ocupado: String?
    @Published var aviso: String?
    private var mirando = false
    func mira() {
        if mirando { return }; mirando = true
        Task.detached {
            let (_, d) = guion("estado"); let n = try? JSONDecoder().decode(Estado.self, from: d)
            await MainActor.run { if let n { self.e = n }; self.mirando = false }
        }
    }
    func haz(_ que: String, _ mientras: String) {
        ocupado = mientras; aviso = nil
        Task.detached {
            let (s, d) = guion(que); let t = String(decoding: d, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
            try? await Task.sleep(nanoseconds: 1_500_000_000)
            await MainActor.run { self.ocupado = nil; if s != 0 { self.aviso = t.isEmpty ? "No se pudo. Inténtalo de nuevo." : t }; self.mira() }
        }
    }
}

let azul = Color(red: 0.106, green: 0.247, blue: 0.816), sol = Color(red: 0.945, green: 0.776, blue: 0.333)
let favor = Color(red: 0.086, green: 0.541, blue: 0.29), contra = Color(red: 0.639, green: 0.094, blue: 0.169)

struct Boton: ButtonStyle {
    var lleno = false
    @Environment(\.isEnabled) var activo
    func makeBody(configuration c: Configuration) -> some View {
        c.label.font(.system(size: 15, weight: .semibold)).lineLimit(1).fixedSize().padding(.horizontal, 10).padding(.vertical, 11).frame(maxWidth: .infinity)
            .background(RoundedRectangle(cornerRadius: 12).fill(lleno ? azul : Color.primary.opacity(0.07)))
            .foregroundStyle(lleno ? Color.white : Color.primary)
            .opacity(activo ? (c.isPressed ? 0.7 : 1) : 0.35)
    }
}

func pesos(_ v: Double) -> String { String(format: "%.2f", v).replacingOccurrences(of: ".", with: ",") }

struct Vista: View {
    @StateObject var m = Modelo()
    @State var detalles = false
    let reloj = Timer.publish(every: 8, on: .main, in: .common).autoconnect()
    var corre: Bool { m.e?.corre ?? false }
    var titulo: String {
        if let o = m.ocupado { return o }
        guard let e = m.e else { return "Mirando en qué va…" }
        if e.paso == "noticias" { return "Trayendo noticias y redes" }
        if e.paso == "lectura" { return e.total > 0 ? "Leyendo · \(e.hechos) de \(e.total)" : "Encendiendo el modelo" }
        if e.alto != nil { return "Se detuvo" }
        return e.al_dia ? "Al día" : "Hay noticias sin leer"
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 15) {
            HStack(spacing: 10) {
                Circle().fill(corre ? sol : (m.e?.al_dia == true ? favor : Color.secondary.opacity(0.4))).frame(width: 12, height: 12)
                Text(titulo).font(.system(size: 26, weight: .semibold))
            }
            if let e = m.e {
                if let a = e.actual, corre { Text(a).font(.system(size: 14)).foregroundStyle(.secondary).lineLimit(1) }
                if e.paso == "lectura", e.total > 0 { ProgressView(value: Double(e.hechos), total: Double(e.total)).tint(azul) }
                VStack(alignment: .leading, spacing: 4) {
                    HStack { Text("Noticias y Google Trends").fontWeight(.medium); Spacer(); Text(e.noticias.isEmpty ? "sin bajar" : e.noticias).monospacedDigit().foregroundStyle(.secondary) }
                    HStack { Text("X y TikTok").fontWeight(.medium); Spacer(); Text(e.redes.isEmpty ? "sin bajar" : "\(e.redes) · hoy US$\(pesos(e.gasto_hoy)) de 1,00").monospacedDigit().foregroundStyle(.secondary) }
                    HStack { Text("Lectura de la IA local").fontWeight(.medium); Spacer(); Text(e.lectura.isEmpty ? "sin hacer" : e.lectura).monospacedDigit().foregroundStyle(.secondary) }
                }.font(.system(size: 14))
                if let a = e.alto { Text(a).font(.system(size: 13.5)).foregroundStyle(.red).fixedSize(horizontal: false, vertical: true) }
            }
            if let a = m.aviso { Text(a).font(.system(size: 14)).foregroundStyle(.red) }
            HStack(spacing: 10) {
                Button("Actualizar y leer") { m.haz("todo", "Arrancando…") }.buttonStyle(Boton(lleno: !corre)).disabled(corre || m.ocupado != nil)
                Button(detalles ? "Ocultar detalles" : "Detalles") { withAnimation(.easeOut(duration: 0.2)) { detalles.toggle() } }.buttonStyle(Boton())
                Button("Detener") { m.haz("pausar", "Deteniendo…") }.buttonStyle(Boton(lleno: corre)).disabled(!corre || m.ocupado != nil)
            }
            HStack(spacing: 10) {
                Button("Solo leer lo ya bajado") { m.haz("leer", "Encendiendo el modelo…") }.buttonStyle(Boton()).disabled(corre || m.ocupado != nil || m.e?.hay_notas != true)
                Button("Abrir la página") { if let u = URL(string: PAGINA) { NSWorkspace.shared.open(u) } }.buttonStyle(Boton())
            }
            if detalles, let e = m.e {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(e.ciudades) { c in
                            VStack(alignment: .leading, spacing: 3) {
                                Text("\(c.nombre) · \(c.n7) notas en 7 días").fontWeight(.semibold)
                                if let f = c.carrera.first { Text(f).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true) }
                                ForEach(c.candidatos.prefix(4)) { k in
                                    HStack(spacing: 6) {
                                        Text(k.nombre).frame(width: 170, alignment: .leading).lineLimit(1)
                                        Text("\(k.n7)").monospacedDigit().frame(width: 26, alignment: .trailing)
                                        Text("+\(k.fav)").foregroundStyle(favor).monospacedDigit().frame(width: 30, alignment: .trailing)
                                        Text("−\(k.des)").foregroundStyle(contra).monospacedDigit().frame(width: 30, alignment: .trailing)
                                        Text(k.redes2 > 0 ? "\(k.redes2) en redes" : "").foregroundStyle(.secondary)
                                    }
                                }
                            }
                        }
                        Text("Por aspirante: notas en 7 días, titulares a favor y en contra de la semana, y publicaciones en redes de dos días.").foregroundStyle(.secondary)
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }.frame(height: 300).font(.system(size: 13))
            }
            Text(pie).font(.system(size: 12.5)).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
        }
        .padding(24).frame(width: 560)
        .onAppear { m.mira() }.onReceive(reloj) { _ in m.mira() }
    }
    var pie: String {
        guard let e = m.e else { return "" }
        if corre { return "Puedes cerrar esta ventana: sigue sola." + (e.otra ? " La lectura de Caudal también está corriendo: se turnan el modelo y las dos van más lento." : "") }
        return (e.diaria ? "Corre sola todos los días a las 6:20 a. m. si el Mac está prendido. " : "La corrida diaria no está programada. ") + "Las redes tienen un tope de US$1 al día. Al terminar de leer, el modelo libera la memoria."
    }
}

final class Delegado: NSObject, NSApplicationDelegate {
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
}

@main struct Monitor: App {
    @NSApplicationDelegateAdaptor(Delegado.self) var d
    var body: some Scene { Window("Monitor Alcaldías", id: "monitor") { Vista() }.windowResizability(.contentSize) }
}
