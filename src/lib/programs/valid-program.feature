Feature: A Program needs a name and 1 to 7 Workout Days per week

  @violation @domain
  Scenario Outline: A Program with a bad value is refused
    Given no Programs
    When the Owner creates the Program <name> with per week <per week>
    Then the create is refused: <problem>
    And no Programs exist

    Examples:
      | name             | per week | problem                      |
      | ""               | 3        | "Enter a name."              |
      | "   "            | 3        | "Enter a name."              |
      | "Push Pull Legs" | 0        | "Enter 1 to 7 Workout Days." |
      | "Push Pull Legs" | 8        | "Enter 1 to 7 Workout Days." |
      | "Push Pull Legs" | empty    | "Enter 1 to 7 Workout Days." |

  @limit @domain
  Scenario Outline: 1 and 7 per week are allowed
    Given no Programs
    When the Owner creates the Program "Full Body" with per week <per week>
    Then the create is saved

    Examples:
      | per week |
      | 1        |
      | 7        |

  @violation @domain
  Scenario: Renaming a Program to spaces is refused
    Given the Program "Push Pull Legs"
    When the Owner saves the Program as "   " with per week 4
    Then the edit is refused: "Enter a name."
    And the Program is still "Push Pull Legs"
