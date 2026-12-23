Feature: The picker reads Equipment from the Exercise's name

  @nominal @domain
  Scenario Outline: Guessing Equipment from the name
    Given the Exercise <name>
    When the picker groups it
    Then it is in the group <Equipment>

    Examples:
      | name                  | Equipment     |
      | "Barbell Bench Press" | Barbell       |
      | "Dumbbell Fly"        | Dumbbell      |
      | "Leg Press"           | Machine       |
      | "Smith Machine Squat" | Smith machine |
      | "Cable Fly"           | Cable         |
      | "Push-Up"             | Bodyweight    |
      | "Band Pull-Apart"     | Band          |
      | "Farmer's Carry"      | Other         |

  @limit @domain
  Scenario: Every starter Exercise gets exactly one group
    Given the starter Exercises
    When the picker groups them
    Then each is in exactly one of Barbell, Dumbbell, Machine, Smith machine, Cable, Bodyweight, Band, Other
