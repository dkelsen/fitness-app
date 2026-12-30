Feature: A new Cycle starts empty at Cycle Week 1 with the first Workout Day of the Rotation

  @nominal @domain
  Scenario: Starting a Cycle of 10 Cycle Weeks
    Given the Program "Push Pull Legs" and no Cycle
    When the Owner starts a Cycle of "Push Pull Legs" with 10 Cycle Weeks
    Then Home shows "Push Pull Legs" with 10 Cycle Weeks, open on Cycle Week 1
    And the next Cycle Day is Cycle Day 1, "Push"

  @limit @domain
  Scenario: A second Cycle of the same Program starts empty
    Given a Cycle of "Push Pull Legs" that the Owner ended in Cycle Week 4
    When the Owner starts a Cycle of "Push Pull Legs" with 5 Cycle Weeks
    Then Home shows 5 Cycle Weeks, open on Cycle Week 1
    And no Cycle Day is done or skipped

  @violation @domain
  Scenario Outline: The number of Cycle Weeks is 1 to 52
    Given the Program "Push Pull Legs" and no Cycle
    When the Owner starts a Cycle of "Push Pull Legs" with <weeks> Cycle Weeks
    Then the start is refused: <problem>
    And no Cycle runs

    Examples:
      | weeks | problem                           |
      | no    | "Enter the number of Cycle Weeks" |
      | 0     | "Enter the number of Cycle Weeks" |
      | 53    | "Use 52 Cycle Weeks or fewer"     |

  @limit @domain
  Scenario Outline: The smallest and largest number of Cycle Weeks
    Given the Program "Push Pull Legs" and no Cycle
    When the Owner starts a Cycle of "Push Pull Legs" with <weeks> Cycle Weeks
    Then Home shows "Push Pull Legs" with <weeks> Cycle Weeks, open on Cycle Week 1

    Examples:
      | weeks |
      | 1     |
      | 52    |
