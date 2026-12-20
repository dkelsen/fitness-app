Feature: The navigation bar shows the five top-level destinations and marks the current one

  @nominal @component
  Scenario: On History, the navigation bar shows History in lime, and the Settings dot is off
    Given the Owner is on "/history", signed out, with no change waiting
    Then the navigation bar shows "Home", "Programs", "Exercises", "History" and "Settings"
    And "History" is the current destination, in lime
    And "Home", "Programs", "Exercises" and "Settings" are not in lime
    And Settings does not say that changes can't sync

  @nominal @component
  Scenario: Tapping the current destination again scrolls its page to the top
    Given the Owner is on "/history", scrolled 1000 pixels down a long page
    When the Owner taps "History" in the navigation bar
    Then the page is scrolled to the top
