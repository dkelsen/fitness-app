Feature: An Exercise has one lasting Exercise Note, the same everywhere

  @nominal @domain
  Scenario: A note written while logging shows on the Exercise page
    Given the starter Exercise "Machine Chest Press" with no Exercise Note
    When the Owner adds the Exercise Note "Seat 4" while logging "Push"
    Then the Exercise page of "Machine Chest Press" shows "Seat 4"
    And "Upper" in "Upper Lower" shows "Seat 4" while logging "Machine Chest Press"

  @limit @domain
  Scenario: Saving an empty note removes it
    Given "Machine Chest Press" with the Exercise Note "Seat 4"
    When the Owner saves its Exercise Note as "  "
    Then "Machine Chest Press" has no Exercise Note

  @violation @domain
  Scenario: The note of an Archived Exercise can't change
    Given the Archived "Pec Deck" with the Exercise Note "Seat 3"
    When the Owner saves its Exercise Note as "Seat 5"
    Then the edit is refused: "This Exercise is Archived. Restore it first."
