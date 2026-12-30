Feature: Deleting a Workout Day writes one change on it, hides its Prescriptions, and Undo brings it all back

  @nominal @domain
  Scenario: Undo of a Workout Day delete
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull", "Legs", and "Pull" holds 8 Prescriptions
    And the Owner deleted "Pull", which wrote 1 change
    When the Owner undoes the delete
    Then the Rotation of "Push Pull Legs" is "Push", "Pull", "Legs", and "Pull" holds the same 8 Prescriptions in the same order
    And the Undo wrote 1 change

  @nominal @domain
  Scenario: The Prescriptions of a deleted Workout Day are hidden
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull"
    And "Pull" holds "Barbell Bent-Over Row" and "Lat Pulldown"
    When the Owner deletes "Pull"
    Then the Rotation of "Push Pull Legs" is "Push"
    And no shown Prescription is for "Barbell Bent-Over Row" or "Lat Pulldown"
