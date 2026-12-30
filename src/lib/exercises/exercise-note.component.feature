Feature: The Exercise page shows the Exercise Note, and Edit Exercise changes it

  @nominal @component
  Scenario: Changing the note
    Given "Machine Chest Press" with the Exercise Note "Seat 4"
    When the Owner changes its Exercise Note to "Seat 5" and saves
    Then the Exercise Note reads "Seat 5"

  @limit @component
  Scenario: An Exercise with no secondary Muscles or Exercise Note reads "None"
    Given "Seated Calf Raise" with no secondary Muscles and no Exercise Note
    When the Owner opens its Exercise page
    Then its secondary Muscles and Exercise Note both read "None"

  @violation @component
  Scenario: Back with a changed note asks first
    Given the Owner changed only the Exercise Note of "Machine Chest Press" to "Seat 5"
    When the Owner goes Back
    Then the app asks whether to discard the changes
    And keeping on editing still shows the Exercise Note "Seat 5"
