Feature: The navigation bar shows the five top-level destinations and marks the current one

  @nominal @component
  Scenario: On History, the navigation bar shows History in lime, and the Settings dot is off
    Given the Owner is on "/history", signed out, with no change waiting
    Then the navigation bar shows "Home", "Programs", "Exercises", "History" and "Settings"
    And "History" is the current destination, in lime
    And "Home", "Programs", "Exercises" and "Settings" are not in lime
    And Settings does not say that changes can't sync
