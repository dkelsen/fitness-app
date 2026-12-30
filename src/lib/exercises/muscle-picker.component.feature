Feature: A chosen Muscle keeps the text colour; only its control shows the choice

  @nominal @component
  Scenario: The chosen primary Muscle keeps the text colour
    Given the Owner edits "Pulldown", primary Muscle "lats", secondary Muscle "traps"
    When the Owner starts choosing the primary Muscle
    Then "Lats" is chosen, in the same text colour as "Chest"

  @nominal @component
  Scenario: A ticked secondary Muscle keeps the text colour
    Given the Owner edits "Pulldown", primary Muscle "lats", secondary Muscle "traps"
    When the Owner starts choosing the secondary Muscles
    Then "Traps" is ticked, in the same text colour as "Chest"
