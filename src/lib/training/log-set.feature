Feature: A Set is saved when the Owner logs it, and can be corrected or cleared until the Lifting Session is finished

  @nominal @domain
  Scenario Outline: What a logged Set shows
    Given the logging page of "Push" with <Exercise>
    When the Owner logs Set 1 of <Exercise> with weight <weight> and <count>
    Then the box of Set 1 shows <text>

    Examples:
      | Exercise    | weight | count | text         |
      | "Cable Fly" | 20     | 12    | "20 × 12"    |
      | "Cable Fly" | 102.5  | 6.5   | "102.5 × 6.5" |
      | "Push-Up"   | none   | 15    | "BW × 15"    |
      | "Push-Up"   | 0      | 15    | "BW × 15"    |
      | "Plank"     | none   | 45    | "BW × 45 s"  |

  @nominal @domain
  Scenario: Correcting a Set
    Given the Lifting Session "Push" in progress with Set 1 of "Cable Fly" at 20 × 12
    When the Owner changes Set 1 of "Cable Fly" to 20 × 11
    Then the box of Set 1 shows "20 × 11"

  @nominal @domain
  Scenario: Sets in any order
    Given the logging page of "Push" with 3 Sets of "Cable Fly" and nothing logged
    When the Owner logs Set 2 of "Cable Fly" at 20 × 12
    Then Set 2 is logged, and Sets 1 and 3 are not

  @violation @domain
  Scenario: A finished Lifting Session can't change
    Given the finished Lifting Session "Push" with Set 1 of "Cable Fly" at 20 × 12
    When the Owner changes Set 1 of "Cable Fly" to 20 × 11
    Then the change is refused
    And Cycle Day 1 still shows "20 × 12"
