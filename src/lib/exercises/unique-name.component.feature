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

  @violation @component
  Scenario Outline: Searching a name another Exercise has offers no Add: <typed> on the <page> page
    Given the Owner is on the <page> page, next to:
      | name       | stored as | primary Muscle |
      | Pec Deck   |           | chest          |
      | Plank      |           | abs            |
      | Plank (2)  | Plank     | abs            |
      | Cable Curl |           | biceps         |
    When the Owner searches for "<typed>"
    Then the search says "1 found"
    And the search offers no Add

    Examples:
      | page | typed       |
      | All  | PEC   deck  |
      | All  | Plank (2)   |
      | Arms | pec deck    |

  @limit @component
  Scenario: Searching a free name offers to add it
    Given the Owner is on the All page, next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
    When the Owner searches for "Pec Deck Fly"
    Then the search offers "Add “Pec Deck Fly”"
