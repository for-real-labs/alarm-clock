import XCTest
final class Flow: XCTestCase {
    func shot(_ name: String) {
        let capture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        capture.name = name; capture.lifetime = .keepAlways; add(capture)
    }
    func testMorning() throws {
        let app = XCUIApplication(bundleIdentifier: "com.forreallabs.coffeerollcall")
        let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        app.launch()
        let add = app.buttons.containing(NSPredicate(format: "label CONTAINS[c] %@", "New alarm")).firstMatch
        XCTAssertTrue(add.waitForExistence(timeout: 25))
        add.tap()
        let save = app.buttons["Save alarm"]
        XCTAssertTrue(save.waitForExistence(timeout: 10))
        shot("02-editor")
        save.tap()
        let allow = system.buttons.matching(NSPredicate(format:"label BEGINSWITH[c] %@", "Allow")).firstMatch
        if allow.waitForExistence(timeout: 5) { allow.tap() }
        XCTAssertTrue(add.waitForExistence(timeout: 15), app.debugDescription)
        XCTAssertTrue(app.switches.firstMatch.exists)
        shot("01-alarms")
        app.terminate(); app.launch()
        XCTAssertTrue(app.switches.firstMatch.waitForExistence(timeout: 15))
        add.tap(); app.buttons["Voice"].tap(); app.swipeUp()
        let voiceSave = app.buttons["Generate voice and save"]
        XCTAssertTrue(voiceSave.waitForExistence(timeout: 5), app.debugDescription)
        XCTAssertFalse(voiceSave.isEnabled)
        XCTAssertTrue(app.staticTexts["Wake-up message"].exists)
        let warrior = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Harry")).firstMatch
        XCTAssertTrue(warrior.exists)
        warrior.tap()
        shot("03-voices")
    }
}
