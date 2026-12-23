Feature: A Prescription for an Archived Exercise shows the Exercise marked Archived, and the picker doesn't offer it

  @limit @domain
  Scenario: The picker doesn't list an Archived Exercise
    Given "Pec Deck" is Archived
    When the Owner opens the picker for "Push" at Chest
    Then the picker doesn't list "Pec Deck"
