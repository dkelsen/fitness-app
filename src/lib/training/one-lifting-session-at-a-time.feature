Feature: Only one Lifting Session is in progress at a time

  @violation @domain
  Scenario: Another Cycle Day can't start
    Given the Lifting Session "Push" in progress on Cycle Day 1
    When the Owner starts Cycle Day 2, "Pull"
    Then the start is refused because "Push" is in progress

  @nominal @domain
  Scenario: Resume opens the Lifting Session as it was left
    Given the Lifting Session "Push" in progress with "Cable Fly" Set 1 at 20 × 12, and the app was closed
    When the Owner opens the app and resumes "Push"
    Then the box of Set 1 of "Cable Fly" shows "20 × 12"
