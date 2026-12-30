Feature: The logging page shows a card for each Exercise with one box for each Set

  @nominal @component
  Scenario: A new Lifting Session
    Given "Push" plans "Barbell Bench Press" at 3 × 6–8, last time 80 × 8, 80 × 8, 80 × 7, and "Cable Fly" at 2 × 10–12, never done
    When the Owner starts "Push"
    Then "Barbell Bench Press" shows "6–8 reps" and the muted boxes "80 × 8", "80 × 8", "80 × 7"
    And "Cable Fly" shows the boxes "–" and "–"
    And the page has no Finish

  @nominal @component
  Scenario: Back leaves without a question, and the bar on the other pages resumes
    Given the Lifting Session "Push" in progress on the logging page
    When the Owner goes Back and opens Programs
    Then Programs shows "Push in progress" with Resume
    And Resume opens the logging page of "Push"

  @nominal @component
  Scenario: Back after Start on the Cycle Day page shows Home
    Given the page of the next Cycle Day, "Push"
    When the Owner taps Start on the Cycle Day page
    And the Owner goes Back
    Then Home shows, not the Cycle Day page

  @nominal @component
  Scenario: Finish with Sets missing
    Given the Lifting Session "Push" in progress with 5 Sets missing
    When the Owner taps Finish
    Then the dialog asks "Finish with 5 Sets missing?" with "Keep logging" and "Finish"
    And "Finish" opens Home with that Cycle Day done

  @limit @component
  Scenario: Finish with no Sets missing doesn't ask
    Given the Lifting Session "Push" in progress with all Sets logged
    When the Owner taps Finish
    Then Home shows that Cycle Day as done

  @limit @component
  Scenario: Exactly one Set missing
    Given the Lifting Session "Push" in progress with 1 Set missing
    When the Owner taps Finish
    Then the dialog asks "Finish with 1 Set missing?" with "Keep logging" and "Finish"

  @nominal @component
  Scenario: A Superset is one card
    Given "Push" plans "Incline Dumbbell Press" and "Cable Lateral Raise" as a Superset
    When the Owner starts "Push"
    Then one card holds both, and a screen reader hears "Superset"

  @limit @component
  Scenario: Nothing scrolls sideways on a narrow phone
    Given a screen 320 pixels wide and "Push" with the Set "102.5 × 12.5" logged
    When the Owner opens the logging page
    Then the page doesn't scroll sideways and "102.5 × 12.5" is not cut off

  @violation @component
  Scenario: The Device can't save the finish
    Given the Lifting Session "Push" in progress with 5 Sets missing
    And the Device can't save
    When the Owner taps Finish and confirms it
    Then the dialog says "Couldn't finish" and "This Device could not save it. Try again."
    When the Device can save again
    And the Owner taps "OK"
    Then the dialog asks "Finish with 5 Sets missing?" with "Keep logging" and "Finish"
    And "Finish" opens Home with that Cycle Day done

  @limit @component
  Scenario: A double tap on Finish finishes once
    Given the Lifting Session "Push" in progress with 5 Sets missing
    When the Owner taps Finish and confirms it with a double tap
    Then Home shows that Cycle Day as done
    And no dialog is open
