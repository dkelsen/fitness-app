Feature: The full-screen Exercise dialog holds the focus, guards changes and has 48-pixel targets

  @nominal @component
  Scenario: The Edit dialog takes the focus, keeps Tab inside, closes on Esc and gives the focus back to Edit
    Given the Owner is on the page of "Barbell Bench Press"
    When the Owner presses Edit
    Then the focus is in the "Edit Exercise" dialog
    And "Close" in the "Edit Exercise" dialog has the focus
    And the focus stays in the "Edit Exercise" dialog after each of 15 Tabs and a Shift+Tab
    And after Esc the "Edit Exercise" dialog is closed and Edit has the focus

  @violation @component
  Scenario: Esc on the Edit dialog with a changed name asks "Discard changes?"
    Given the Owner is on the page of "Barbell Bench Press"
    And the Owner presses Edit
    And the Owner changes the Name to "Barbell Bench Press 2"
    When the Owner presses Esc in the dialog
    Then the "Discard changes?" dialog opens
    And "Keep editing" in the "Discard changes?" dialog has the focus

  @nominal @component
  Scenario: An Exercise the Owner may already have shows its primary Muscle
    Given the Owner adds a new Exercise named "Hack" next to "Hack Squat", whose primary Muscle is "Quads"
    Then "Hack Squat" shows as already there, with "Quads"

  @nominal @component
  Scenario: The Edit dialog writes Muscle with a capital letter, as GLOSSARY.md does
    Given the Owner is on the page of "Barbell Bench Press"
    When the Owner presses Edit
    Then the "Edit Exercise" dialog shows the labels "Primary Muscle" and "Secondary Muscles"
    When the Owner starts choosing the primary Muscle
    Then the sheet is named "Primary Muscle" and shows the label "Primary Muscle"

  @nominal @component
  Scenario: Enter in the Name field closes the keyboard and does not run Save
    Given the Owner adds a new Exercise and picks "Quads" as its primary Muscle
    And the Owner writes "Zercher Squat" as the Name
    When the Owner presses Enter in the Name field
    Then the Exercise is not saved
    And the Name field no longer has the focus

  @nominal @component
  Scenario: A new Exercise that was just saved is not reported as already there
    Given the Owner adds a new Exercise and picks "Quads" as its primary Muscle
    And the Owner writes "Zercher Squat" as the Name
    When the Owner saves the new Exercise
    And "Zercher Squat" joins the Exercise list while the new Exercise is still on screen
    Then the Owner sees no name error and no "Already have it?" match

  @violation @component
  Scenario: Adding an Exercise asks for no Exercise Note
    Given the Owner adds a new Exercise and picks "Quads" as its primary Muscle
    Then the new Exercise has no Exercise Note to fill in
