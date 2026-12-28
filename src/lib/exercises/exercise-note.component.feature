Feature: The Exercise page shows the Exercise Note, and Edit Exercise changes it

  @nominal @component
  Scenario: Changing the note
    Given "Machine Chest Press" with the Exercise Note "Seat 4"
    When the Owner opens Edit Exercise, changes the Exercise Note to "Seat 5" and taps Save
    Then the Exercise page shows "Exercise Note" with "Seat 5"

  @limit @component
  Scenario: Without a note
    Given "Seated Calf Raise" with no secondary Muscles and no Exercise Note
    When the Owner opens its Exercise page
    Then both read "None", in the same colour as the other values

  @violation @component
  Scenario: Back with a changed note asks first
    Given Edit Exercise for "Machine Chest Press" with only the Exercise Note changed to "Seat 5"
    When the Owner goes Back
    Then the dialog asks "Discard changes?"
    And "Keep editing" shows "Seat 5" again
