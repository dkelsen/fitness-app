Feature: A tap on a Set box opens a sheet to log, correct or clear that Set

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
