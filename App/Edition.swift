import Foundation

/// The day's content: the newest complete edition downloaded, or the one packed with the app.
enum Edition {
  private static let site = URL(string: "https://wadelhelo222-art.github.io/ecosocia/data/")!
  private static let names = ["meta", "explainers", "qatar", "crossings", "facts", "ideas"].map { $0 + ".json" }
  private static let packed = Files.packed.appendingPathComponent("data")
  private static let saved = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("edition")
  private struct Meta: Decodable { let updated: String }

  private static func date(_ data: Data?) -> String { data.flatMap { try? JSONDecoder().decode(Meta.self, from: $0) }?.updated ?? "" }
  private static func date(in folder: URL) -> String { date(try? Data(contentsOf: folder.appendingPathComponent("meta.json"))) }

  static func file(_ name: String) -> URL { (date(in: saved) > date(in: packed) ? saved : packed).appendingPathComponent(name) }

  /// True when a newer edition arrived whole. Any failure leaves the current one in place.
  static func update() async -> Bool {
    let session = URLSession(configuration: .ephemeral), fm = FileManager.default
    func get(_ name: String) async -> Data? {
      guard let (data, r) = try? await session.data(from: site.appendingPathComponent(name)), (r as? HTTPURLResponse)?.statusCode == 200,
            (try? JSONSerialization.jsonObject(with: data)) != nil else { return nil }
      return data
    }
    guard let meta = await get("meta.json"), date(meta) > max(date(in: saved), date(in: packed)) else { return false }
    let fresh = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    do {
      try fm.createDirectory(at: fresh, withIntermediateDirectories: true)
      for name in names {
        guard let data = name == "meta.json" ? meta : await get(name) else { try? fm.removeItem(at: fresh); return false }
        try data.write(to: fresh.appendingPathComponent(name))
      }
      try fm.createDirectory(at: saved.deletingLastPathComponent(), withIntermediateDirectories: true)
      if fm.fileExists(atPath: saved.path) { _ = try fm.replaceItemAt(saved, withItemAt: fresh) } else { try fm.moveItem(at: fresh, to: saved) }
      return true
    } catch { return false }
  }
}
