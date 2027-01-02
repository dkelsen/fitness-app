Feature: The navigation bar shows the five top-level destinations and marks the current one

  @nominal @component
  Scenario: On Progress, the Owner sees each destination, and Progress is marked as the current one
    Given the Owner is on "/progress", signed out, with no change waiting
    Then the navigation bar shows "Home", "Programs", "Exercises", "Progress" and "Settings"
    And "Progress" is marked as where the Owner is
    And "Home", "Programs", "Exercises" and "Settings" are not marked
    And Settings does not say that changes can't sync

  @nominal @component
  Scenario: Tapping the current destination again scrolls its page to the top
    Given the Owner is on "/progress", scrolled 1000 pixels down a long page
    When the Owner taps "Progress" in the navigation bar
    Then the page is scrolled to the top
