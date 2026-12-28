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
  Scenario: In the New Exercise dialog, Logged as and each "Already have it?" match are 48 pixels tall
    Given the Owner adds a new Exercise named "Hack" next to "Hack Squat", whose primary Muscle is "Quads"
    Then "Weight × reps" and "Seconds held" are at least 48 pixels tall
    And the "Already have it?" match "Hack Squat" says "Quads" and is at least 48 pixels tall

  @nominal @component
  Scenario: The Edit dialog writes Muscle with a capital letter, as GLOSSARY.md does
    Given the Owner is on the page of "Barbell Bench Press"
    When the Owner presses Edit
    Then the "Edit Exercise" dialog shows the labels "Primary Muscle" and "Secondary Muscles"
    When the Owner opens the primary Muscle list
    Then the sheet is named "Primary Muscle" and shows the label "Primary Muscle"

  @nominal @component
  Scenario: Enter in the Name field closes the keyboard and does not run Save
    Given the Owner adds a new Exercise and picks "Quads" as its primary Muscle
    And the Owner writes "Zercher Squat" as the Name
    When the Owner presses Enter in the Name field
    Then the Exercise is not saved
    And the Name field no longer has the focus

  @nominal @component
  Scenario: While a saved new Exercise's dialog closes, it shows no name error and no "Already have it?" match
    Given the Owner adds a new Exercise and picks "Quads" as its primary Muscle
    And the Owner writes "Zercher Squat" as the Name
    When the Owner presses Save in the dialog
    And "Zercher Squat" joins the Exercise list while the dialog is still on screen
    Then the dialog shows no name error and no "Already have it?" match

  @violation @component
  Scenario: Only the Edit dialog has the Exercise Note field
    Given the Owner adds a new Exercise and picks "Quads" as its primary Muscle
    Then the "Add Exercise" dialog has no Exercise Note field

  @limit @component
  Scenario: The Exercise Note field stops growing at four lines
    Given the Owner is on the page of "Barbell Bench Press"
    And the Owner presses Edit
    Then the Exercise Note field is taller with 4 lines than with 3, and as tall with 5 lines as with 4
