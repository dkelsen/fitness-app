Feature: Each Cycle Week takes its Cycle Days from the Rotation, and the Rotation carries on into the next Cycle Week

  @nominal @domain
  Scenario Outline: Three Workout Days at 4 per week
    Given a running Cycle of "Push Pull Legs" with 10 Cycle Weeks
    When the Owner opens Cycle Week <week> on Home
    Then the Cycle Days are, in this order: <days>

    Examples:
      | week | days                           |
      | 1    | "Push", "Pull", "Legs", "Push" |
      | 2    | "Pull", "Legs", "Push", "Pull" |
      | 3    | "Legs", "Push", "Pull", "Legs" |
