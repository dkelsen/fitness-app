Feature: An Archived Program can only be restored or duplicated

  @violation @domain
  Scenario Outline: A change to an Archived Program is refused
    Given the Program "Old Split" is Archived, with the Workout Day "Push" holding "Cable Fly"
    When the Owner tries to <change>
    Then the change is refused: "Old Split is archived. Restore it to make changes."

    Examples:
      | change                     |
      | rename "Old Split"         |
      | add the Workout Day "Legs" |
      | add "Plank" to "Push"      |
      | delete "Cable Fly"         |

  @nominal @domain
  Scenario: Restore brings it back to its place in the Programs list
    Given the Programs "Push Pull Legs", "Old Split" and "Upper Lower", in this order, with "Old Split" Archived
    When the Owner restores "Old Split"
    Then the Programs list shows, in this order: "Push Pull Legs", "Old Split", "Upper Lower"
    And "Old Split" is not Archived, and its changes are no longer refused
