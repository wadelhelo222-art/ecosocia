import Foundation
import WebKit

/// Serves the packed page at a steady address, which keeps saved items across app updates.
final class Files: NSObject, WKURLSchemeHandler {
  static let scheme = "ecosocia", home = URL(string: "ecosocia://app/index.html")!
  static let packed = Bundle.main.resourceURL!.appendingPathComponent("web")
  private static let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "png": "image/png", "woff2": "font/woff2"]

  func webView(_ web: WKWebView, start task: WKURLSchemeTask) {
    let url = task.request.url!, parts = url.pathComponents.filter { $0 != "/" }
    let isData = parts.count == 2 && parts[0] == "data"
    let file = isData ? Edition.file(parts[1]) : parts.reduce(Files.packed) { $0.appendingPathComponent($1) }
    guard !parts.contains(".."), let body = try? Data(contentsOf: file) else { return task.didFailWithError(URLError(.fileDoesNotExist)) }
    let type = Files.types[file.pathExtension] ?? "application/octet-stream"
    task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
      headerFields: ["Content-Type": type + (type.hasPrefix("text") ? "; charset=utf-8" : ""), "Content-Length": "\(body.count)", "Cache-Control": "no-store"])!)
    task.didReceive(body)
    task.didFinish()
  }

  func webView(_ web: WKWebView, stop task: WKURLSchemeTask) {}
}
