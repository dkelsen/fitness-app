Feature: Workout Days are added at the end, renamed and moved, and the Rotation is their order

  @nominal @domain
  Scenario: Moving a Workout Day changes the Rotation
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Legs", "Pull"
    When the Owner moves "Pull" left
    Then the Rotation of "Push Pull Legs" is "Push", "Pull", "Legs"

  @nominal @domain
  Scenario: A new Workout Day goes at the end
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull"
    When the Owner adds the Workout Day "Legs"
    Then the Rotation of "Push Pull Legs" is "Push", "Pull", "Legs"

  @limit @domain
  Scenario: The first Workout Day can't move left, and the last can't move right
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull", "Legs"
    When the Owner opens the menus of "Push" and "Legs"
    Then "Push" offers Move right but not Move left
    And "Legs" offers Move left but not Move right

  @violation @domain
  Scenario Outline: A Workout Day needs a name
    Given the Program "Push Pull Legs" with the Workout Days "Push"
    When the Owner <change>
    Then the change is refused: "Enter a name."
    And the Rotation of "Push Pull Legs" is "Push"

    Examples:
      | change                        |
      | adds a Workout Day named "  " |
      | renames "Push" to ""          |
