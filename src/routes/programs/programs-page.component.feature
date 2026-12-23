Feature: The Programs page lists Programs with their facts, creates them from the FAB, and keeps Archived ones on their own page

  @nominal @component
  Scenario: The list shows the count and each row's facts
    Given the Programs "Push Pull Legs" (3 Workout Days, 4 per week) and "Upper Lower" (2 Workout Days, 4 per week)
    When the Owner opens Programs
    Then the page shows "2 Programs"
    And the rows read "3 Workout Days · 4 per week" and "2 Workout Days · 4 per week"

  @nominal @component
  Scenario: The FAB creates a Program and opens it
    Given no Programs
    When the Owner taps "New Program", types "Push Pull Legs", sets 4 per week and taps Save
    Then the Program page of "Push Pull Legs" opens on the tab "Day 1"

  @nominal @component
  Scenario: A swipe does the row's remove action, with Undo
    Given the Program "Upper Lower" with nothing logged
    When the Owner swipes "Upper Lower"
    Then the snackbar shows "Upper Lower deleted" with Undo

  @limit @component
  Scenario: A running Cycle shows on the row
    Given the Program "Push Pull Legs" (3 Workout Days, 4 per week) with a Cycle running
    When the Owner opens Programs
    Then the row reads "Cycle running · 3 Workout Days · 4 per week"

  @violation @component
  Scenario: Errors show on Save, under their fields
    Given the "New Program" dialog is open and empty
    When the Owner sets 9 per week and taps Save
    Then the name shows "Enter a name." and per week shows "Enter 1 to 7 Workout Days."
    And the dialog stays open
