Feature: A Set has 1 to 999 reps in halves, or 1 to 999 whole seconds, and a weight up to 999.99 kg

  @violation @domain
  Scenario Outline: A bad value is refused, with the error on its field
    Given the logging page of "Push" with <Exercise>
    When the Owner logs Set 1 of <Exercise> with weight <weight> and <count>
    Then the Set is refused with <field>: <problem>
    And Set 1 is not logged

    Examples:
      | Exercise    | weight | count | field     | problem                    |
      | "Cable Fly" | 20     | none  | "Reps"    | "Enter the reps."          |
      | "Cable Fly" | 20     | 0     | "Reps"    | "Use 1 or more."           |
      | "Cable Fly" | 20     | 0.5   | "Reps"    | "Use 1 or more."           |
      | "Cable Fly" | 20     | 8.3   | "Reps"    | "Use whole or half reps."  |
      | "Cable Fly" | 20     | 999.5 | "Reps"    | "Use 999 or less."         |
      | "Plank"     | none   | none  | "Seconds" | "Enter the seconds."       |
      | "Plank"     | none   | 30.5  | "Seconds" | "Use whole seconds."       |
      | "Cable Fly" | 1000   | 8     | "Weight"  | "Use 999.99 or less."      |
      | "Cable Fly" | 20.125 | 8     | "Weight"  | "Use 2 decimals at most."  |
      | "Cable Fly" | "."    | 8     | "Weight"  | "Enter a number."          |

  @limit @domain
  Scenario Outline: The edges are allowed, with a comma or a dot
    Given the logging page of "Push" with "Cable Fly"
    When the Owner logs Set 1 of "Cable Fly" with weight <weight> and <count>
    Then the box of Set 1 shows <text>

    Examples:
      | weight   | count | text           |
      | "0.25"   | 1     | "0.25 × 1"     |
      | "999.99" | 999   | "999.99 × 999" |
      | "22,5"   | "6,5" | "22.5 × 6.5"   |
