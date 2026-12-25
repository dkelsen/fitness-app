Feature: The primary Muscle is one choice in a radio sheet, and the secondary Muscles are checkboxes

  @nominal @component
  Scenario: A tap on "Glutes" marks it and keeps the sheet open, and Done makes it the primary Muscle
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    And the Owner opens the primary Muscle sheet, where no Muscle is picked
    When the Owner taps "Glutes" in the primary Muscle sheet
    Then the primary Muscle sheet is open with "Glutes" picked
    When the Owner taps Done in the primary Muscle sheet
    Then the primary Muscle sheet is closed
    And the primary Muscle is "Glutes"
    And the primary Muscle sheet opens again with "Glutes" picked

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
  Scenario: The secondary Muscles are checkboxes: ticking two keeps the sheet open
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner opens the secondary Muscle sheet
    When the Owner ticks "Glutes" and "Hamstrings"
    Then 2 secondary Muscles are ticked
    And "Quads" can't be ticked
    And the secondary Muscle sheet is open

  @limit @component
  Scenario: The primary Muscle "Quads" is at 38% in the secondary sheet, and subheaders stand apart
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    When the Owner opens the secondary Muscle sheet
    Then "Quads" is shown at 38% opacity
    And the group subheaders have a color of their own, not that of "Glutes" or "Quads"
    And the group subheaders have the same color in the primary Muscle sheet

  @nominal @component
  Scenario: In a Muscle sheet, dividers go between Muscles only, not next to a group subheader
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    When the Owner opens the primary Muscle sheet
    Then a divider is above each Muscle that follows another Muscle, and nowhere else

  @nominal @component
  Scenario: A Muscle sheet keeps Tab inside, and Esc closes it and gives the focus back
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner opens the secondary Muscle sheet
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

  @limit @component
  Scenario: A Muscle sheet can't scroll sideways, and Done ends at the list's right edge with equal padding on each side
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    When the Owner opens the primary Muscle sheet
    Then the primary Muscle sheet can't scroll sideways, and its Done button ends at the list's right edge with equal padding on each side
    When the Owner presses Esc
    And the Owner opens the secondary Muscle sheet
    Then the secondary Muscle sheet can't scroll sideways, and its Done button ends at the list's right edge with equal padding on each side

  @nominal @component
  Scenario: Done in a Muscle sheet shows a state layer while it is pressed
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    And the Owner opens the primary Muscle sheet
    When the Owner holds a press on Done in the primary Muscle sheet
    Then Done shows a state layer of its text colour at 10% while it is pressed

  @nominal @component
  Scenario: The focus ring of a Muscle the arrow keys moved to is whole, inside the sheet's scroll box
    Given the Owner edits "Calf Raise", which has no primary Muscle yet
    And the Owner picked "Glutes" as the primary Muscle
    And the Owner opens the primary Muscle sheet with the focus on "Glutes"
    When the Owner presses the Down arrow
    Then the focus ring of "Calves" lies inside the left and right edges of the sheet's scroll box

  @nominal @component
  Scenario: The Muscle sheet headers name the Muscles only, with no how-to text
    Given the Owner edits "Hip Thrust", which has no primary Muscle yet
    When the Owner opens the primary Muscle sheet
    Then the sheet header is "Primary Muscle"
    When the Owner presses Esc
    And the Owner opens the secondary Muscle sheet
    Then the sheet header is "Secondary Muscles"

  @nominal @component
  Scenario: The primary Muscle sheet opens scrolled so the picked Muscle "Calves" is in view
    Given the Owner edits "Calf Raise", whose primary Muscle is "Calves"
    When the Owner opens the primary Muscle sheet
    Then "Calves" is picked and in view in the primary Muscle sheet
    And "Calves" is in the middle of the Muscle list, with the rows above and below it in view

  @nominal @component @motion
  Scenario: With motion on, the primary Muscle sheet opens again scrolled so the picked Muscle "Calves" is in view
    Given the Owner edits "Calf Raise", which has no primary Muscle yet
    And the Owner picked "Calves" as the primary Muscle
    When the Owner opens the primary Muscle sheet
    Then "Calves" is picked and in view in the primary Muscle sheet
    And "Calves" is in the middle of the Muscle list, with the rows above and below it in view

  @nominal @component @motion
  Scenario: With motion on, the primary Muscle sheet slides up with the picked Muscle "Calves" already in the middle, and the list does not jump
    Given the Owner edits "Calf Raise", whose primary Muscle is "Calves"
    When the Owner opens the primary Muscle sheet and watches each frame until the sheet stops
    Then "Calves" was in the middle of the Muscle list, or the list was scrolled to its end, in each frame of the slide

  @nominal @component @motion
  Scenario: With motion on, the secondary Muscle sheet slides up with the first ticked Muscle "Glutes" already in the middle
    Given the Owner edits "Squat", whose primary Muscle is "Quads" and secondary Muscles are "Glutes" and "Adductors"
    When the Owner opens the secondary Muscle sheet and watches each frame until the sheet stops
    Then "Glutes" was in the middle of the Muscle list, or the list was scrolled to its end, in each frame of the slide

  @nominal @component @motion
  Scenario: With motion on, the picked Muscle "Calves" does not move inside the primary Muscle sheet while it slides up
    Given the Owner edits "Calf Raise", whose primary Muscle is "Calves"
    When the Owner opens the primary Muscle sheet and watches each frame until the sheet stops
    Then "Calves" stayed at one place inside the sheet, and the sheet kept one height, in each frame of the slide

  @violation @component
  Scenario: Esc after a tap closes the primary Muscle sheet and keeps the primary Muscle as it was
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner opens the primary Muscle sheet
    And the Owner taps "Glutes" in the primary Muscle sheet
    When the Owner presses Esc
    Then the primary Muscle sheet is closed
    And the primary Muscle is "Quads"

  @nominal @component
  Scenario: Done confirms the ticked secondary Muscles and closes the sheet
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner opens the secondary Muscle sheet
    When the Owner ticks "Glutes" and "Hamstrings"
    And the Owner taps Done in the secondary Muscle sheet
    Then the secondary Muscle sheet is closed
    And the secondary Muscles are "Glutes · Hamstrings"

  @violation @component
  Scenario: Esc after ticks closes the secondary Muscle sheet and keeps the secondary Muscles as they were
    Given the Owner edits "Split Squat", whose primary Muscle is "Quads"
    And the Owner opens the secondary Muscle sheet
    And the Owner ticks "Glutes" and "Hamstrings"
    When the Owner presses Esc
    Then the secondary Muscle sheet is closed
    And the secondary Muscles are "None"

  @nominal @component
  Scenario: A screen reader reads the Muscle buttons without the "›" arrow
    When the Owner edits "Split Squat", whose primary Muscle is "Quads"
    Then the Muscle buttons are named "Primary Muscle Quads" and "Secondary Muscles None"
