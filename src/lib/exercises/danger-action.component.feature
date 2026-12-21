Feature: Danger red is for a confirm button and the swipe background, not for app bar icons

  @nominal @component
  Scenario: On the page of an Exercise, neither Delete nor Edit in the app bar is danger red
    Given the Owner is on the page of "Danger Lunge", primary Muscle "quads"
    Then "Delete" on the page is not danger red
    And "Edit" on the page is not danger red
    And "Delete" and "Edit" on the page have the same icon colour
