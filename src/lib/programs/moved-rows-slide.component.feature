Feature: Prescription rows that change place slide to their new places

  @nominal @component @motion
  Scenario: Move down slides the row to its new place
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner moves "Barbell Bench Press" down from its menu
    Then "Barbell Bench Press" slides down below "Cable Fly", not jumps
