Feature: A Prescription for an Archived Exercise shows the Exercise marked Archived, and the picker doesn't offer it

  @nominal @domain
  Scenario: Archiving an Exercise that a Workout Day uses
    Given the Workout Day "Push" holds "Cable Fly"
    When the Owner archives "Cable Fly"
    Then "Push" holds "Cable Fly", marked Archived

  @limit @domain
  Scenario: The picker doesn't list an Archived Exercise
    Given "Pec Deck" is Archived
    When the Owner opens the picker for "Push" at Chest
    Then the picker doesn't list "Pec Deck"
