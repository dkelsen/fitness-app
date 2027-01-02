Feature: Best is the heaviest Set of all days, in every period

  @nominal @domain
  Scenario: At equal weight, more reps win
    Given the Owner did Back Squat 70 × 5 and 70 × 4 on 3 February
    And the Owner did Back Squat 57.5 × 9 on 29 December
    When the Owner chooses "3 months"
    Then Latest is 57.5 × 9 and Best is 70 × 5
