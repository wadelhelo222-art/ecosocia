import SwiftUI

@main
struct EcoSociaApp: App {
  var body: some Scene {
    WindowGroup { Reader().ignoresSafeArea().background(Color("Field")) }
  }
}
