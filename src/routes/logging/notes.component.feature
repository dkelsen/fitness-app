Feature: The Exercise Note follows the range on the card, and the Session Note is behind the note button

  @nominal @component
  Scenario: Both notes and last session's note
    Given "Barbell Bench Press" at 6–8 reps with the Exercise Note "Ring finger on the knurl", the Session Note "Left shoulder tight" and last session's note "Stay at 80"
    When the Owner opens the logging page
    Then its card reads "6–8 reps · Ring finger on the knurl", has the button "Session Note", and shows "Stay at 80" below the Set boxes
    And the card doesn't show "Left shoulder tight"

  @limit @component
  Scenario: No notes
    Given "Cable Fly" at 10–12 reps with no notes
    When the Owner opens the logging page
    Then its card reads "10–12 reps" and has no button "Session Note"
    And its menu offers "Add Exercise Note", "Add Session Note" and "Swap Exercise"

  @nominal @component
  Scenario Outline: Reading and changing a note
    Given "Barbell Bench Press" with the <note> "Seat 4"
    When the Owner opens the <note> on its card, taps Edit, types "Seat 5" and taps Save
    Then the logging page shows again, and the <note> is "Seat 5"

    Examples:
      | note          |
      | Exercise Note |
      | Session Note  |

  @nominal @component
  Scenario: Adding the first Session Note
    Given "Cable Fly" with no notes
    When the Owner adds the Session Note "Go heavier" from the menu
    Then its card has the button "Session Note"
    And its menu offers "Add Exercise Note" and not "Add Session Note"

  @limit @component
  Scenario: Clearing a note removes it from the card
    Given "Barbell Bench Press" at 6–8 reps with the Exercise Note "Seat 4"
    When the Owner clears its Exercise Note and taps Save
    Then its card reads "6–8 reps", and its menu offers "Add Exercise Note"

  @violation @component
  Scenario: Back with a changed note asks first
    Given the Owner is changing the Session Note of "Cable Fly" from "Go heavier" to "Go lighter"
    When the Owner goes Back
    Then the dialog asks "Discard changes?"
    And "Keep editing" shows "Go lighter" again
