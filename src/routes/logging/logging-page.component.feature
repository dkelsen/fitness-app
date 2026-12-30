Feature: The logging page shows each Exercise with its Sets, and the Owner finishes or leaves the Lifting Session there

  @nominal @component
  Scenario: A new Lifting Session shows what to do and what was done last time
    Given "Push" plans "Barbell Bench Press" at 3 × 6–8, last time 80 × 8, 80 × 8, 80 × 7, and "Cable Fly" at 2 × 10–12, never done
    When the Owner starts "Push"
    Then "Barbell Bench Press" asks for "6–8 reps", with last time's "80 × 8", "80 × 8" and "80 × 7"
    And "Cable Fly" has two Sets with nothing to go by, "–" and "–"
    And the Owner cannot finish yet

  @nominal @component
  Scenario: Back leaves without a question, and the Owner can resume from another page
    Given the Lifting Session "Push" in progress on the logging page
    When the Owner goes Back and opens Programs
    Then Programs offers to resume "Push in progress"
    And resuming takes the Owner back to logging "Push"

  @nominal @component
  Scenario: Going Back after starting a Cycle Day shows Home
    Given the page of the next Cycle Day, "Push"
    When the Owner starts the next Cycle Day from its page
    And the Owner goes Back
    Then Home shows, not the Cycle Day page

  @nominal @component
  Scenario: Finishing with Sets missing asks first
    Given the Lifting Session "Push" in progress with 5 Sets missing
    When the Owner tries to finish the Lifting Session
    Then finishing asks "Finish with 5 Sets missing?", offering "Keep logging" or "Finish"
    And choosing "Finish" marks that Cycle Day done and goes to Home

  @limit @component
  Scenario: Finish with no Sets missing doesn't ask
    Given the Lifting Session "Push" in progress with all Sets logged
    When the Owner tries to finish the Lifting Session
    Then Home shows that Cycle Day as done

  @limit @component
  Scenario: Exactly one Set missing
    Given the Lifting Session "Push" in progress with 1 Set missing
    When the Owner tries to finish the Lifting Session
    Then finishing asks "Finish with 1 Set missing?", offering "Keep logging" or "Finish"

  @nominal @component
  Scenario: The Exercises of a Superset stay together
    Given "Push" plans "Incline Dumbbell Press" and "Cable Lateral Raise" as a Superset
    When the Owner starts "Push"
    Then the two Exercises are shown together, and a screen reader hears "Superset"

  @violation @component
  Scenario: The Device can't save the finish
    Given the Lifting Session "Push" in progress with 5 Sets missing
    And the Device can't save
    When the Owner tries to finish the Lifting Session and confirms
    Then finishing fails with "Couldn't finish": "This Device could not save it. Try again."
    When the Device can save again
    And the Owner dismisses the failed finish
    Then finishing asks "Finish with 5 Sets missing?", offering "Keep logging" or "Finish"
    And choosing "Finish" marks that Cycle Day done and goes to Home

  @limit @component
  Scenario: A double tap on Finish finishes once
    Given the Lifting Session "Push" in progress with 5 Sets missing
    When the Owner taps Finish and confirms it with a double tap
    Then Home shows that Cycle Day as done
    And no dialog is open
