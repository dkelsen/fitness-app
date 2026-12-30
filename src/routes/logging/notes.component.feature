Feature: The Owner keeps an Exercise Note and a Session Note for an Exercise while logging

  @nominal @component
  Scenario: The notes that matter show while logging, and today's Session Note stays out of the way
    Given "Barbell Bench Press" at 6–8 reps with the Exercise Note "Ring finger on the knurl", the Lifting Session Note "Left shoulder tight" and last session's note "Stay at 80"
    When the Owner opens the logging page
    Then the logged Exercise shows "6–8 reps · Ring finger on the knurl" and last session's note "Stay at 80", and offers the Lifting Session Note
    And the Lifting Session Note "Left shoulder tight" is not shown with the Exercise

  @limit @component
  Scenario: No notes
    Given "Cable Fly" at 10–12 reps with no notes
    When the Owner opens the logging page
    Then the logged Exercise shows only "10–12 reps", with no "Session Note" to read
    And the Owner can choose "Add Exercise Note", "Add Session Note" or "Swap Exercise" for the Exercise

  @nominal @component
  Scenario Outline: Reading and changing a note
    Given "Barbell Bench Press" with the <note> "Seat 4"
    When the Owner reads the <note> and changes it to "Seat 5"
    Then the Owner is back to logging, and the <note> is "Seat 5"

    Examples:
      | note                 |
      | Exercise Note        |
      | Lifting Session Note |

  @nominal @component
  Scenario: Adding the first Session Note
    Given "Cable Fly" with no notes
    When the Owner adds the first Lifting Session Note "Go heavier"
    Then the logged Exercise offers its "Session Note" to read
    And the Owner can add "Add Exercise Note" but not "Add Session Note"

  @limit @component
  Scenario: Clearing a note removes it
    Given "Barbell Bench Press" at 6–8 reps with the Exercise Note "Seat 4"
    When the Owner clears its Exercise Note
    Then the logged Exercise shows only "6–8 reps", and the Owner can choose "Add Exercise Note"

  @violation @component
  Scenario: Back with a changed note asks first
    Given the Owner is changing the Lifting Session Note of "Cable Fly" from "Go heavier" to "Go lighter"
    When the Owner goes Back
    Then the app asks whether to discard the changes
    And "Keep editing" shows "Go lighter" again

  @nominal @component
  Scenario: Adding the first Exercise Note
    Given "Cable Fly" at 10–12 reps with no notes
    When the Owner adds the first Exercise Note "Seat 4"
    Then the logged Exercise shows "10–12 reps · Seat 4"

  @nominal @component
  Scenario: Last session's note opens in full
    Given "Barbell Bench Press" at 6–8 reps with the Exercise Note "Ring finger on the knurl", the Lifting Session Note "Left shoulder tight" and last session's note "Stay at 80"
    When the Owner opens last session's note "Stay at 80"
    Then the app shows "Last session's note" reading "Stay at 80", with no way to change it

  @limit @component
  Scenario Outline: Save without a change keeps a newer note from another Device
    Given the Owner opened the <note> "Seat 4" of "Barbell Bench Press" to change it
    And another Device changed that note to "Seat 5" in the meantime
    When the Owner saves without changing anything
    Then the Owner is back to logging, and the <note> is "Seat 5"

    Examples:
      | note                 |
      | Exercise Note        |
      | Lifting Session Note |

  @limit @component
  Scenario: A changed note is not lost when another Device removes the old one
    Given the Owner is changing the Lifting Session Note of "Cable Fly" from "Go heavier" to "Go lighter"
    And another Device removed that note in the meantime
    When the Owner saves the changed note
    Then the Owner is back to logging, and the Lifting Session Note is "Go lighter"
