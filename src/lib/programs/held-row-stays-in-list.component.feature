Feature: A held Prescription row never shows outside its list

  @limit @component
  Scenario: A row held below the list stops at its bottom
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Cable Fly" by its handle far below the list
    Then the bottom of "Cable Fly" shows at the bottom of the list

  @limit @component
  Scenario: A row held above the list stops at its top
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Cable Fly" by its handle far above the list
    Then the top of "Cable Fly" shows at the top of the list
