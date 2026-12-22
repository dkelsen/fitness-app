Feature: Full danger red is for a confirm button and the swipe background; Delete in the app bar is a softer red

  @nominal @component
  Scenario: On the page of an Exercise, Delete in the app bar is the soft danger red and Edit is neutral
    Given the Owner is on the page of "Danger Lunge", primary Muscle "quads"
    Then "Delete" on the page is not danger red
    And "Delete" on the page is the soft danger red
    And "Edit" on the page is not danger red
    And "Edit" on the page has the ink icon colour, not the colour of "Delete"
