Feature: The Weight field starts with the nearest earlier Set logged today, or else with last time's weight for that Set, and Reps starts empty

  @nominal @domain
  Scenario: Set 1 starts with last time's weight
    Given last time "Cable Fly" was 20 × 12, 22.5 × 10, 22.5 × 9
    When the Owner opens Set 1 of "Cable Fly"
    Then Weight holds "20" and Reps is empty

  @nominal @domain
  Scenario: A later Set takes today's weight
    Given last time "Cable Fly" was 20 × 12, 22.5 × 10, 22.5 × 9
    And today Set 1 of "Cable Fly" is 25 × 8
    When the Owner opens Set 3 of "Cable Fly"
    Then Weight holds "25" and Reps is empty

  @limit @domain
  Scenario: Set 2 first, with nothing logged today
    Given last time "Cable Fly" was 20 × 12, 22.5 × 10, 22.5 × 9
    When the Owner opens Set 2 of "Cable Fly"
    Then Weight holds "22.5" and Reps is empty

  @limit @domain
  Scenario: In a Superset, the weight comes from the same Exercise
    Given "Cable Fly" and "Push-Up" are a Superset, and today "Cable Fly" Set 1 is 20 × 12 and "Push-Up" Set 1 is BW × 15
    When the Owner opens Set 2 of "Cable Fly"
    Then Weight holds "20" and Reps is empty

  @limit @domain
  Scenario: An Exercise never done before
    Given "Cable Fly" was never logged
    When the Owner opens Set 1 of "Cable Fly"
    Then Weight and Reps are empty
