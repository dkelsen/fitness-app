Feature: A full swipe whose row stays in the list brings the row back

  @nominal @component
  Scenario: A swiped search result that stays in the list comes back
    Given a swipeable row "Tab Two"
    When the Owner drags the row 300 px to the left by touch and lets go
    Then the row's action ran
    And the row comes back to its place
