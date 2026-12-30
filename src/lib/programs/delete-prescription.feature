Feature: Deleting a Prescription writes one change, and Undo writes one more and puts it back in its place

  @nominal @domain
  Scenario: Undo of a Prescription delete
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner deleted "Cable Fly", which wrote 1 change
    When the Owner undoes the delete
    Then "Push" holds, in this order: "Barbell Bench Press", "Cable Fly", "Plank"
    And the Undo wrote 1 change
