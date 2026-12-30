Feature: A Prescription row shows its label and plan, drags by its handle, and deletes by swipe left with Undo

  @nominal @component
  Scenario: The Workout Day shows each Prescription's Superset label, Exercise and plan
    Given the Workout Day "Push" holds "Barbell Bench Press" at 4 × 6–8
    When the Owner opens "Push"
    Then the Owner sees "Barbell Bench Press" labelled "A", planned at "4 × 6–8"

  @nominal @component
  Scenario: Dragging the handle reorders
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle above "Barbell Bench Press"
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @nominal @component
  Scenario: A swipe left deletes, with Undo
    Given the Workout Day "Push" holds "Barbell Bench Press" and "Cable Fly"
    When the Owner swipes "Cable Fly" left
    Then the Owner is told "Cable Fly deleted" and can undo it
    And "Push" shows only "Barbell Bench Press"

  @limit @component
  Scenario: The first Prescription can't be moved up
    Given the Workout Day "Push" holds "Barbell Bench Press" and "Cable Fly"
    When the Owner looks at what can be done with "Barbell Bench Press"
    Then the Owner can move it down or delete it, but nothing else
