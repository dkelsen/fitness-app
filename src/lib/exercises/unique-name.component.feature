Feature: Two Exercises never have the same name, ignoring case and extra spaces

  @violation @component
  Scenario Outline: The add sheet refuses a name another Exercise has, ignoring case and spaces
    Given the Owner adds a new Exercise named <name> next to "Pec Deck"
    When the Owner presses Save
    Then the "Add Exercise" sheet says "Another Exercise already has this name. Names must be unique."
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
    Then the search says "1 Exercise"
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

  @violation @component
  Scenario: The edit sheet flags a name another Exercise has while the Owner types it
    Given the Owner edits "Cable Fly" next to "Pec Deck"
    When the Owner types " pec deck  " in the Name field
    Then the "Edit Exercise" sheet says "Another Exercise already has this name. Names must be unique."
    And Save can still be pressed

  @violation @component
  Scenario: Save on the edit sheet with a name another Exercise has saves nothing
    Given the Owner edits "Cable Fly" next to "Pec Deck"
    When the Owner saves the name " pec deck  "
    Then the "Edit Exercise" sheet says "Another Exercise already has this name. Names must be unique."
    And nothing is saved

  @limit @component
  Scenario: The edit sheet saves the Exercise's own name in another case
    Given the Owner edits "Cable Fly" next to "Pec Deck"
    When the Owner saves the name "CABLE FLY"
    Then the "Edit Exercise" sheet shows no error
    And the edit is saved with the name "CABLE FLY"
