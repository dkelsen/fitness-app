Feature: A Workout Day holds each Exercise at most once

  @violation @domain
  Scenario: Adding an Exercise that is already in the Workout Day is refused
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner adds "Barbell Bench Press" to "Push"
    Then the add is refused: "Barbell Bench Press is already in Push."
    And "Push" holds "Barbell Bench Press" once

  @limit @domain
  Scenario: An Exercise can be added again after its Prescription was deleted
    Given the Workout Day "Push" held "Barbell Bench Press", and the Owner deleted that Prescription
    When the Owner adds "Barbell Bench Press" to "Push"
    Then the add is saved

  @limit @domain
  Scenario: The same Exercise can be in two Workout Days
    Given the Workout Days "Upper A" and "Upper B" of one Program
    And "Upper A" holds "Barbell Bench Press"
    When the Owner adds "Barbell Bench Press" to "Upper B"
    Then the add is saved
