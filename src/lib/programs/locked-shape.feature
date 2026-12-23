Feature: While a Cycle runs, the Program's Workout Days can't be added, deleted or moved and per week can't change, but what a Workout Day holds can

  @violation @domain
  Scenario Outline: A change to the shape is refused while a Cycle runs
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull", "Legs" and a Cycle running
    When the Owner tries to <change>
    Then the change is refused: "End the running Cycle to change Workout Days or per week."

    Examples:
      | change                     |
      | add the Workout Day "Arms" |
      | delete "Legs"              |
      | move "Pull" left           |
      | set per week to 3          |

  @limit @domain
  Scenario: Renaming the Program with per week unchanged is allowed while a Cycle runs
    Given the Program "Push Pull Legs" with per week 4 and a Cycle running
    When the Owner saves the Program as "PPL" with per week 4
    Then the edit is saved
