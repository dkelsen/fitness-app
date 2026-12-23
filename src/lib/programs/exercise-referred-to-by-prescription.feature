Feature: An Exercise that a shown Prescription uses is referred to, so it offers Archive and not Delete

  @nominal @domain
  Scenario: An Exercise in a Workout Day offers Archive
    Given the Workout Day "Push" holds "Cable Fly"
    When the Owner opens "Cable Fly" in the Exercise library
    Then "Cable Fly" offers Archive

  @limit @domain
  Scenario: An Exercise used only in a deleted Workout Day offers Delete
    Given the Workout Day "Push" holds "Cable Fly", and no other Prescription uses "Cable Fly"
    When the Owner deletes "Push"
    Then "Cable Fly" offers Delete

  @limit @domain
  Scenario: An Exercise used only in a deleted Program offers Delete
    Given the Program "Upper Lower" with nothing logged, and its "Upper" holds "Cable Fly", which nothing else uses
    When the Owner deletes "Upper Lower"
    Then "Cable Fly" offers Delete

  @limit @domain
  Scenario: An Exercise used only in an Archived Program is still referred to
    Given the Archived Program "Old Split" holds "Cable Fly"
    When the Owner opens "Cable Fly" in the Exercise library
    Then "Cable Fly" offers Archive
