Feature: The Owner picks one primary Muscle and any number of secondary Muscles

  @nominal @component
  Scenario: A picked Muscle "Glutes" becomes the primary Muscle once the Owner confirms it
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    And the Owner is choosing the primary Muscle, with none picked
    When the Owner picks "Glutes" from the primary Muscles
    Then the Owner is still choosing the primary Muscle, with "Glutes" picked
    When the Owner confirms the primary Muscle
    Then the Owner is done choosing the primary Muscle
    And the primary Muscle is "Glutes"
    And choosing the primary Muscle again starts with "Glutes" picked

  @nominal @component
  Scenario: The Down arrow moves the primary Muscle from "Glutes" to "Calves" without closing the sheet
    Given the Owner edits "Calf Raise", which has no primary Muscle yet
    And the Owner picked "Glutes" as the primary Muscle
    And the Owner opens the primary Muscle sheet with the focus on "Glutes"
    When the Owner presses the Down arrow
    Then the primary Muscle sheet is open with "Calves" picked

  @nominal @component
  Scenario: Space keeps the primary Muscle that the arrow keys moved to, and Done confirms it and closes the sheet
    Given the Owner edits "Calf Raise", which has no primary Muscle yet
    And the Owner picked "Glutes" as the primary Muscle
    And the Owner opens the primary Muscle sheet with the focus on "Glutes"
    And the Owner presses the Down arrow
    When the Owner presses Space
    Then the primary Muscle sheet is open with "Calves" picked
    When the Owner taps Done in the primary Muscle sheet
    Then the primary Muscle sheet is closed
    And the primary Muscle is "Calves"

  @nominal @component
  Scenario: The Owner picks several secondary Muscles, but not the primary Muscle
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner is choosing the secondary Muscles
    When the Owner picks "Glutes" and "Hamstrings" from the secondary Muscles
    Then 2 secondary Muscles are picked
    And "Quads" can't be picked as a secondary Muscle
    And the Owner is still choosing the secondary Muscles

  @nominal @component
  Scenario: A Muscle sheet keeps Tab inside, and Esc closes it and gives the focus back
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner starts choosing the secondary Muscles
    And the Owner presses Tab through every control of the secondary Muscle sheet and once more
    And the focus wrapped to the first control of the secondary Muscle sheet
    When the Owner presses Esc
    Then the secondary Muscle sheet is closed
    And the "Edit Exercise" dialog is open, with the focus on Secondary Muscles

  @nominal @component
  Scenario: Tab and Shift+Tab from the picked primary Muscle stay inside the sheet, the dialog behind it is inert, and Done gives the focus back
    Given the Owner edits "Calf Raise", which has no primary Muscle yet
    And the Owner picked "Glutes" as the primary Muscle
    And the Owner opens the primary Muscle sheet with the focus on "Glutes"
    When the Owner presses Tab 4 times and Shift+Tab 4 times
    Then the focus stayed in the primary Muscle sheet at each press
    And the Name field behind the sheet can't take the focus
    When the Owner taps Done in the primary Muscle sheet
    Then the primary Muscle sheet is closed
    And the focus is back on the primary Muscle row

  @nominal @component
  Scenario: Shift+Tab from the drag handle wraps the focus to the picked primary Muscle, not the last one
    Given the Owner edits "Calf Raise", which has no primary Muscle yet
    And the Owner picked "Glutes" as the primary Muscle
    And the Owner opens the primary Muscle sheet with the focus on its drag handle
    When the Owner presses Shift+Tab
    Then the primary Muscle "Glutes" has the focus

  @nominal @component
  Scenario: The Muscle sheet headers name the Muscles only, with no how-to text
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    When the Owner starts choosing the primary Muscle
    Then the sheet header is "Primary Muscle"
    When the Owner presses Esc
    And the Owner starts choosing the secondary Muscles
    Then the sheet header is "Secondary Muscles"

  @nominal @component
  Scenario: Choosing the primary Muscle shows the picked Muscle "Calves"
    Given the Owner edits "Calf Raise", whose primary Muscle is "Calves"
    When the Owner starts choosing the primary Muscle
    Then the Owner sees "Calves" picked

  @violation @component
  Scenario: Cancelling the choice keeps the primary Muscle as it was
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner is choosing the primary Muscle
    And the Owner picked "Glutes" without confirming it
    When the Owner cancels the choice
    Then the Owner is done choosing the primary Muscle
    And the primary Muscle is "Quads"

  @nominal @component
  Scenario: Confirming keeps the picked secondary Muscles
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner is choosing the secondary Muscles
    When the Owner picks "Glutes" and "Hamstrings" from the secondary Muscles
    And the Owner confirms the secondary Muscles
    Then the Owner is done choosing the secondary Muscles
    And the secondary Muscles are "Glutes · Hamstrings"

  @violation @component
  Scenario: Cancelling the choice keeps the secondary Muscles as they were
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner is choosing the secondary Muscles
    And the Owner picked "Glutes" and "Hamstrings" without confirming them
    When the Owner cancels the choice
    Then the Owner is done choosing the secondary Muscles
    And the secondary Muscles are "None"

  @nominal @component
  Scenario: A screen reader reads the Muscle buttons without the "›" arrow
    When the Owner edits "Split Squat", whose primary Muscle is "Quads"
    Then the Muscle buttons are named "Primary Muscle Quads" and "Secondary Muscles None"
