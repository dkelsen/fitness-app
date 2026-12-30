Feature: A tap on a Set box opens a sheet to log, correct or clear that Set

  @nominal @component
  Scenario: Logging
    Given the logging page with last time 80 × 8 for Set 1 of "Barbell Bench Press"
    When the Owner taps the box of Set 1, types "7" in Reps and taps Log
    Then the sheet closes and the box shows "80 × 7" as logged

  @nominal @component
  Scenario: Clearing, with Undo
    Given Set 1 of "Barbell Bench Press" is logged at 80 × 7
    When the Owner opens Set 1 and taps Clear
    Then the box is no longer logged, and the snackbar shows "Barbell Bench Press Set 1 cleared" with Undo

  @violation @component
  Scenario: An error shows on Log, and the sheet doesn't move
    Given the sheet of Set 1 of "Barbell Bench Press" is open with Reps empty
    When the Owner taps Log
    Then Reps shows "Enter the reps." and has the focus
    And the Log button is at the same place as before

  @limit @component
  Scenario: A Timed Exercise asks for seconds
    Given the logging page with "Plank" at 30–45 s
    When the Owner taps the box of Set 1
    Then the sheet has the fields "Weight" and "Seconds"

  @violation @component
  Scenario: The Device can't save a Set
    Given the logging page with "Cable Fly" and nothing logged
    And the Device can't save
    When the Owner types 20 × 12 for Set 1 and taps Log
    Then the sheet stays open with "This Device could not save it. Try again." and 20 × 12
    When the Device can save again
    And the Owner taps Log a second time
    Then the sheet closes and the box of Set 1 shows "20 × 12"

  @nominal @component
  Scenario: Typing replaces the old numbers
    Given Set 1 of "Barbell Bench Press" is logged at 80 × 7
    When the Owner opens Set 1, types "8" at once, taps Weight, types "82.5" and taps Log
    Then the sheet closes and the box shows "82.5 × 8" as logged
