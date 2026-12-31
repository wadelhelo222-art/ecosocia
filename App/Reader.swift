import SwiftUI
import WebKit

/// Shows the reader packed in web/. Links to sources open in the browser.
struct Reader: UIViewRepresentable {
  func makeCoordinator() -> Coordinator { Coordinator() }

  func makeUIView(context: Context) -> WKWebView {
    let config = WKWebViewConfiguration()
    config.setURLSchemeHandler(Files(), forURLScheme: Files.scheme)
    let web = WKWebView(frame: .zero, configuration: config)
    web.navigationDelegate = context.coordinator
    web.allowsBackForwardNavigationGestures = true
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.isOpaque = false
    web.backgroundColor = .clear
    web.load(URLRequest(url: Files.home))
    context.coordinator.start(web)
    return web
  }

  func updateUIView(_ web: WKWebView, context: Context) {}

  final class Coordinator: NSObject, WKNavigationDelegate {
    private weak var web: WKWebView?
    private var observer: NSObjectProtocol?

    func start(_ web: WKWebView) {
      self.web = web
      refresh()
      observer = NotificationCenter.default.addObserver(
        forName: UIApplication.willEnterForegroundNotification, object: nil, queue: .main) { [weak self] _ in self?.refresh() }
    }

    /// Fetches a newer edition, then shows it only if the person is at the top of the first page.
    private func refresh() {
      Task { @MainActor [weak self] in
        guard await Edition.update(), let web = self?.web else { return }
        let atStart = try? await web.evaluateJavaScript("(location.hash === '' || location.hash === '#today') && scrollY < 40") as? Bool
        if atStart == true { web.reload() }
      }
    }

    func webView(_ web: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
      guard let url = action.request.url, url.scheme != Files.scheme else { return decisionHandler(.allow) }
      if url.scheme == "https" || url.scheme == "http" { UIApplication.shared.open(url) }
      decisionHandler(.cancel)
    }

    func webViewWebContentProcessDidTerminate(_ web: WKWebView) { web.reload() }
  }
}
