Feature: Exercises added from the picker become Prescriptions at the end, with the starting values

  @nominal @domain
  Scenario: Adding two Exercises at once
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner adds "Dumbbell Shoulder Press" and "Plank" to "Push"
    Then "Push" shows, in this order:
      | label | Exercise                | Prescription |
      | A     | Barbell Bench Press     | 3 × 8–12     |
      | B     | Dumbbell Shoulder Press | 3 × 8–12     |
      | C     | Plank                   | 3 × 30–45 s  |

  @limit @domain
  Scenario: A new Prescription is saved whole, never as an empty record filled in later
    Given the Workout Day "Push" with no Prescriptions
    When the Owner adds "Barbell Bench Press" to "Push"
    Then the add wrote 8 changes, one for each field of the new Prescription, and no later change

  @limit @domain
  Scenario: Saving the picker with nothing ticked adds nothing
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner saves the picker for "Push" with nothing ticked
    Then "Push" holds only "Barbell Bench Press"
    And the save wrote 0 changes
