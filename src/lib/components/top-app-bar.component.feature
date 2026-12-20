Feature: The top app bar stays at the top and shows the title small once the headline is under it

  @nominal @component
  Scenario: On a long sub-page, the bar stays at the top on scroll and shows "All Exercises" small
    Given a long sub-page titled "All Exercises"
    And the bar does not show "All Exercises" small
    When the Owner scrolls the page down by 600 pixels
    Then the bar shows "All Exercises" small
    And the bar is at the top of the screen
    And Back is on the screen
