Feature: Two Programs never have the same name, ignoring letter case and extra spaces

  @violation @domain
  Scenario Outline: Creating a Program with a name another Program has is refused
    Given the Program "Push Pull Legs"
    When the Owner creates the Program <name> with per week 3
    Then the create is refused: "Push Pull Legs already exists. Choose another name."
    And the Programs list shows "Push Pull Legs" once

    Examples:
      | name                 |
      | "Push Pull Legs"     |
      | "push pull legs"     |
      | "  Push  Pull Legs " |

  @violation @domain
  Scenario: Renaming a Program to another Program's name is refused
    Given the Programs "Push Pull Legs" and "Upper Lower"
    When the Owner saves "Upper Lower" as "PUSH PULL LEGS" with per week 4
    Then the edit is refused: "Push Pull Legs already exists. Choose another name."
    And the Programs list shows "Push Pull Legs" and "Upper Lower"

  @limit @domain
  Scenario: An Archived Program still holds its name
    Given the Archived Program "Old Split"
    When the Owner creates the Program "Old Split" with per week 3
    Then the create is refused: "Old Split already exists. Choose another name."

  @limit @domain
  Scenario: A Program can be saved under its own name in other letter case
    Given the Program "Push Pull Legs"
    When the Owner saves "Push Pull Legs" as "push pull legs" with per week 4
    Then the edit is saved

  @limit @domain
  Scenario: A deleted Program shown as Archived still holds its name
    Given the Program "Old Split" with logged Sets was deleted on another Device, so it shows as Archived
    When the Owner creates the Program "Old Split" with per week 3
    Then the create is refused: "Old Split already exists. Choose another name."

  @limit @domain
  Scenario: A deleted Program with nothing logged frees its name
    Given the Program "Upper Lower" was deleted with nothing logged
    When the Owner creates the Program "Upper Lower" with per week 4
    Then the create is saved
