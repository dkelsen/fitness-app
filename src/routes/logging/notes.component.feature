Feature: The Exercise Note follows the range on the card, and the Session Note is behind the note button

  @nominal @component
  Scenario Outline: Reading and changing a note
    Given "Barbell Bench Press" with the <note> "Seat 4"
    When the Owner opens the <note> on its card, taps Edit, types "Seat 5" and taps Save
    Then the logging page shows again, and the <note> is "Seat 5"

    Examples:
      | note          |
      | Exercise Note |

  @limit @component
  Scenario: Clearing a note removes it from the card
    Given "Barbell Bench Press" at 6–8 reps with the Exercise Note "Seat 4"
    When the Owner clears its Exercise Note and taps Save
    Then its card reads "6–8 reps", and its menu offers "Add Exercise Note"
