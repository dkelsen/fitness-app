Feature: "Swap Exercise" picks one Exercise, then asks how long the Swap lasts

  @limit @component
  Scenario: Exercises already in today's plan can't be picked
    Given today's plan holds "Barbell Bench Press" and "Cable Fly"
    When the Owner opens the Swap picker for "Barbell Bench Press"
    Then "Cable Fly" is disabled
