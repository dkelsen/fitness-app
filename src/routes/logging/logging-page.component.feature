Feature: The logging page shows a card for each Exercise with one box for each Set

  @nominal @component
  Scenario: Back leaves without a question, and the bar on the other pages resumes
    Given the Lifting Session "Push" in progress on the logging page
    When the Owner goes Back and opens Programs
    Then Programs shows "Push in progress" with Resume
    And Resume opens the logging page of "Push"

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
