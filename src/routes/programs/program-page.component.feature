Feature: The Program page shows Workout Days as tabs, hides shape controls while a Cycle runs, and dims an Archived Program

  @nominal @component
  Scenario: Tabs change by tap and + adds a Workout Day
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull"
    When the Owner taps "+", types "Legs" and taps Save
    Then the tabs read "Push", "Pull", "Legs", with "Legs" selected
    And a swipe sideways on the content does not change the tab

  @limit @component
  Scenario: The last Workout Day's Delete is disabled
    Given the Program "Full Body" with the Workout Days "Day 1"
    When the Owner opens the menu of "Day 1"
    Then it offers Rename, and shows Delete as disabled

  @nominal @component
  Scenario: Deleting a Workout Day shows Undo
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull", "Legs"
    When the Owner deletes "Legs" from its menu
    Then the snackbar shows "Legs deleted" with Undo
    And the tabs read "Push", "Pull"

  @nominal @component
  Scenario: While a Cycle runs, the shape controls are hidden
    Given the Program "Push Pull Legs" with a Cycle running
    When the Owner opens it
    Then there is no "+" tab, the Workout Day menus offer only Rename, and Edit has no per week field
    And the facts line starts with "Cycle running"

  @nominal @component
  Scenario: An Archived Program is dimmed and read-only
    Given the Archived Program "Old Split"
    When the Owner opens it
    Then the subtitle reads "Archived Program"
    And the page offers only Restore, with no Edit, "+" tab, menus, drag handles or join buttons
