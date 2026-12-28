Feature: The logging page shows a card for each Exercise with one box for each Set

  @nominal @component
  Scenario: A Superset is one card
    Given "Push" plans "Incline Dumbbell Press" and "Cable Lateral Raise" as a Superset
    When the Owner starts "Push"
    Then one card holds both, and a screen reader hears "Superset"

  @limit @component
  Scenario: Nothing scrolls sideways on a narrow phone
    Given a screen 320 pixels wide and "Push" with the Set "102.5 × 12.5" logged
    When the Owner opens the logging page
    Then the page doesn't scroll sideways and "102.5 × 12.5" is not cut off
