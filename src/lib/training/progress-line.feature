Feature: The small line shows the last 12 days of a lift, and its colour compares the latest 4 with the days before

  @nominal @domain
  Scenario Outline: The heaviest Sets decide the colour
    Given the Owner did Bench Press on each Tuesday from 13 October to 29 December
    And the heaviest Set of the first 8 days was <before>
    And the heaviest Set of the latest 4 days was <recent>
    When the Owner opens Progress
    Then the line of Bench Press is <colour>

    Examples:
      | before   | recent   | colour |
      | 50 × 8   | 52.5 × 8 | green  |
      | 50 × 8   | 50 × 9   | green  |
      | 52.5 × 8 | 50 × 8   | red    |
      | 50 × 8   | 50 × 8   | gray   |
      | 50 × 8   | 52.5 × 6 | gray   |

  @nominal @domain
  Scenario: The first day after a long break continues the line
    Given the Owner did Leg Press on each Thursday from 16 April to 9 July
    And the Owner did Leg Press on 29 December
    When the Owner opens Progress
    Then the line of Leg Press has 12 points
    And its last two points are 9 July and 29 December

  @nominal @domain
  Scenario: A lift the Owner stopped doing keeps its line
    Given the Owner last did Hip Thrust on 10 August and 1 September
    When the Owner opens Progress
    Then the line of Hip Thrust has points for 10 August and 1 September

  @limit @domain
  Scenario: Without weight, more reps make the line green
    Given the Owner did Pull-Up without weight on each Tuesday from 1 December to 29 December
    And the reps were 8, 9, 10, 11 and 12
    When the Owner opens Progress
    Then the line of Pull-Up is green

  @limit @domain
  Scenario Outline: Below 5 days the line is gray
    Given the Owner did Hip Thrust on the last <days> days up to 29 December
    And the first day was 80 × 8, and each later day had 2.5 kg more for 8 reps
    When the Owner opens Progress
    Then the line of Hip Thrust has <days> points and is <colour>

    Examples:
      | days | colour |
      | 1    | gray   |
      | 4    | gray   |
      | 5    | green  |
