Feature: Back goes through the pages the Owner came by, and Home is always the last stop before leaving

  @nominal @component
  Scenario: From Home to a top-level page, Back lands on Home
    Given the Owner came from elsewhere and opened the app at "/"
    When the Owner picks "Programs" in the navigation bar
    And the Owner goes Back
    Then the app is on "/"

  @nominal @component
  Scenario: From Home to two top-level pages, Back lands on Home, and Back again leaves the app
    Given the Owner came from elsewhere and opened the app at "/"
    When the Owner picks "Programs" in the navigation bar
    And the Owner picks "History" in the navigation bar
    And the Owner goes Back
    Then the app is on "/"
    And after Back again the Owner has left the app

  @nominal @component
  Scenario: Picking the current page adds no step to Back
    Given the Owner came from elsewhere and opened the app at "/"
    When the Owner picks "Settings" in the navigation bar
    And the Owner picks "Settings" in the navigation bar
    Then the app loaded "/settings" only once
    When the Owner goes Back
    Then the app is on "/"
    And after Back again the Owner has left the app

  @nominal @component
  Scenario: Opened at a top-level page, Back lands on Home, and Back again leaves the app
    Given the Owner came from elsewhere and opened the app at "/programs"
    Then the app is on "/programs"
    When the Owner goes Back
    Then the app is on "/"
    And after Back again the Owner has left the app

  @nominal @component
  Scenario: Opened at a top-level page, picking Home stays in the app, and Back then leaves it
    Given the Owner came from elsewhere and opened the app at "/programs"
    When the Owner picks "Home" in the navigation bar
    Then the app is on "/"
    And after Back again the Owner has left the app

  @nominal @component
  Scenario: Opened at a page two levels deep, Back climbs one level at a time to Home
    Given the Owner came from elsewhere and opened the app at "/exercises/all"
    Then the app is on "/exercises/all"
    When the Owner goes Back
    Then the app is on "/exercises"
    When the Owner goes Back
    Then the app is on "/"
    And after Back again the Owner has left the app

  @nominal @component
  Scenario: Picking a page from deep under another lands on it, and Back lands on Home
    Given the Owner came from elsewhere and opened the app at "/"
    And the Owner picked "Programs" and went to "/programs/test-deep"
    When the Owner picks "History" in the navigation bar
    Then the app is on "/history"
    When the Owner goes Back
    Then the app is on "/"
    And after Back again the Owner has left the app

  @nominal @component
  Scenario: Picking the page the Owner is deep under lands on it, and Back lands on Home
    Given the Owner came from elsewhere and opened the app at "/"
    And the Owner picked "Programs" and went to "/programs/test-deep"
    When the Owner picks "Programs" in the navigation bar
    Then the app is on "/programs"
    And the app loaded "/programs" only once
    When the Owner goes Back
    Then the app is on "/"

  @nominal @component
  Scenario: Back with a sheet open closes the sheet, and the page stays
    Given the Owner came from elsewhere and opened the app at "/exercises"
    And a sheet is open over the page
    When the Owner goes Back
    Then the app is on "/exercises"
    When the Owner goes Back
    Then the app is on "/"

  @nominal @component
  Scenario: After a sheet closes, picking another page and Back lands on Home with no sheet
    Given the Owner came from elsewhere and opened the app at "/"
    And the Owner picked "Exercises", and a sheet opened over the page and closed
    When the Owner picks "Programs" in the navigation bar
    And the Owner goes Back
    Then the app is on "/"
    And the "Home" page shows, and the "Programs" page is gone
    And after Back again the Owner has left the app

  @nominal @component
  Scenario Outline: ← on the <title> page goes up to Exercises, as Back does
    Given the Owner went from "/exercises" to the "<title>" page at "<path>"
    When the Owner taps ← in the top app bar
    Then the app is on "/exercises"

    Examples:
      | title         | path                |
      | All Exercises | /exercises/all      |
      | Archived      | /exercises/archived |
      | Legs          | /exercises/legs     |

  @nominal @component
  Scenario: ← on an Exercise page goes back to the page it came from, and is 48 pixels square
    Given the Owner went from the "Arms" group at "/exercises/arms" to the page of a new Exercise
    Then ← in the top app bar is at least 48 pixels wide and tall
    When the Owner taps ← in the top app bar
    Then the app is on "/exercises/arms"
    And the "Arms" page shows
