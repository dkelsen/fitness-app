Feature: A message comes before the add button in focus order

  @nominal @component
  Scenario: A message shown during search is reached before the add button once search closes
    Given the Owner searches on a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the Owner closes search
    Then the snackbar comes before the FAB in focus order
