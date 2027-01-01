Feature: The Owner renames a Program from the Programs page, under the same name rules as "Edit Program"

  @nominal @component
  Scenario: A Program is renamed from the list
    Given the Programs "Push Pull Legs" and "Upper Lower" on the Programs page
    When the Owner renames "Push Pull Legs" from the list to "PPL"
    Then the Programs come in this order: "PPL", "Upper Lower"
    And the Owner is back at the menu of "PPL"

  @nominal @component
  Scenario: Renaming starts from the current name, ready to type over
    Given the Program "Push Pull Legs" with nothing logged
    When the Owner starts to rename "Push Pull Legs" from the list
    Then the name "Push Pull Legs" is filled in, ready to type over

  @violation @component
  Scenario Outline: A name that breaks the rules is refused
    Given the Programs "Push Pull Legs" and "Upper Lower" on the Programs page
    When the Owner renames "Upper Lower" from the list to "<name>"
    Then the new name is refused with "<error>"
    And the Programs come in this order: "Push Pull Legs", "Upper Lower"

    Examples:
      | name           | error                                              |
      |                | Enter a name.                                      |
      | push pull legs | Push Pull Legs already exists. Choose another name. |

  @limit @component
  Scenario Outline: Leaving without renaming changes nothing
    Given the Program "Push Pull Legs" with nothing logged
    When the Owner types "PPL" for "Push Pull Legs" and <leaves>
    Then the Programs come in this order: "Push Pull Legs"
    And the Owner is back at the menu of "Push Pull Legs"

    Examples:
      | leaves     |
      | cancels    |
      | goes Back  |

  @limit @component
  Scenario: A Program is renamed while its Cycle runs
    Given the Program "Push Pull Legs" (3 Workout Days, 4 per week) with a Cycle running
    And the Programs are open in the list
    When the Owner renames "Push Pull Legs" from the list to "PPL"
    Then the Programs come in this order: "PPL"
    And the list of Programs says "Cycle running · 3 Workout Days · 4 per week"
