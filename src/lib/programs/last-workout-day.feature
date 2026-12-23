Feature: A Program keeps at least one Workout Day

  @violation @domain
  Scenario: The only Workout Day can't be deleted
    Given the Program "Full Body" with the Workout Days "Day 1"
    When the Owner deletes "Day 1"
    Then the delete is refused: "A Program needs at least one Workout Day."
    And the Rotation of "Full Body" is "Day 1"

  @limit @domain
  Scenario: With two Workout Days, one can be deleted, and then the other's Delete is disabled
    Given the Program "Upper Lower" with the Workout Days "Upper", "Lower"
    When the Owner deletes "Lower"
    Then the delete is saved
    And "Upper" shows Delete as disabled
