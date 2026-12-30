Feature: A snackbar takes a tap as soon as it opens

  @violation @motion @component
  Scenario: A finger tap on Undo 50 ms after the snackbar appears runs Undo
    Given a page with a FAB
    When a snackbar says "Row One deleted" with Undo, and 50 ms later the Owner taps "Undo" with a finger
    Then Undo ran once
