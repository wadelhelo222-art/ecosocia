import XCTest

final class ReaderTests: XCTestCase {
  func testSectionsOpen() {
    let app = XCUIApplication()
    app.launch()
    let page = app.webViews.firstMatch
    for tab in ["قطر", "العالم", "الأرقام", "المكتبة"] {
      let link = page.links[tab].firstMatch
      XCTAssertTrue(link.waitForExistence(timeout: 30), tab)
      link.tap()
    }
    XCTAssertTrue(page.staticTexts["المكتبة"].firstMatch.waitForExistence(timeout: 10))
    page.links["المحفوظات"].firstMatch.tap()
    XCTAssertTrue(page.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", "لم تحفظ")).firstMatch.waitForExistence(timeout: 10))
  }
}
