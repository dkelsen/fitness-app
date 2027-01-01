Feature: The Owner can log or correct a Set

  @nominal @component
  Scenario: A logged Set keeps the weight of last time and the new reps
    Given the logging page with last time 80 × 8 for Set 1 of "Barbell Bench Press"
    When the Owner logs Set 1 with "7" reps, keeping the weight of last time
    Then Set 1 now reads as logged at "80 × 7"

  @violation @component
  Scenario: Logging a Set with no reps says what is missing
    Given the Owner is about to log Set 1 of "Barbell Bench Press" with no reps
    When the Owner tries to log the Set
    Then the app says "Enter the reps." and is ready for the reps

  @limit @component
  Scenario: A Timed Exercise asks for seconds
    Given the logging page with "Plank" at 30–45 s
    When the Owner goes to log Set 1
    Then logging that Set asks for "Weight" and "Seconds"

  @violation @component
  Scenario: The Device can't save a Set
    Given the logging page with "Cable Fly" and nothing logged
    And the Device can't save
    When the Owner tries to log 20 × 12 for Set 1
    Then the app says "This Device could not save it. Try again." and keeps 20 × 12 to try again
    When the Device can save again
    And the Owner tries to log that Set again
    Then Set 1 now reads as logged at "20 × 12"

  @nominal @component
  Scenario: A correction typed over the old numbers replaces them
    Given Set 1 of "Barbell Bench Press" is logged at 80 × 7
    When the Owner types "8" reps and "82.5" weight over the numbers of Set 1
    Then Set 1 now reads as logged at "82.5 × 8"
