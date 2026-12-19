Feature: Two Exercises never have the same name, ignoring case and extra spaces

  @violation @component
  Scenario Outline: The add sheet refuses a name another Exercise has, ignoring case and spaces
    Given the Owner adds a new Exercise named <name> next to "Pec Deck"
    When the Owner presses Save
    Then the "New Exercise" sheet says "Another Exercise already has this name. Names must be unique."
    And nothing is saved

    Examples:
      | name             |
      | "Pec Deck"       |
      | "pec deck"       |
      | "  PEC   deck "  |
