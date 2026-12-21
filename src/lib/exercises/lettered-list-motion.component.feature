Feature: The fast-scroll thumb and the sticky letter header move with the search bar

  @nominal @component
  Scenario: The first time the fast-scroll thumb shows, it fades in
    Given the Device asks for full motion
    And the Owner is on the All Exercises list page
    And the fast-scroll thumb is in the page but hidden
    When the Owner scrolls down to the middle of the "B" Exercises
    Then the fast-scroll thumb fades in, not shows at once

  @nominal @component
  Scenario: When the search bar goes away on a scroll down, the "B" header moves up with it
    Given the Device asks for full motion
    And the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    And the Owner scrolls up a little
    When the Owner scrolls down a little
    Then the "B" header moves with the same duration and curve as the search bar

  @nominal @component
  Scenario: While the search bar shows over the list, the fast-scroll track starts below it
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner scrolls up a little
    Then the fast-scroll track starts below the search bar
