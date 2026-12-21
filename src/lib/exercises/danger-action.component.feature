Feature: Only a destructive action is danger red

  @nominal @component
  Scenario: On the page of an Exercise, Delete is danger red and Edit is not
    Given the Owner is on the page of "Danger Lunge", primary Muscle "quads"
    Then "Delete" on the page is danger red
    And "Edit" on the page is not danger red
