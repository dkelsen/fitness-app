Feature: Two Exercises never have the same name, ignoring case and extra spaces

  @violation @component
  Scenario Outline: A new Exercise can't take a name another Exercise has, ignoring case and spaces
    Given the Owner adds a new Exercise named <name> next to "Pec Deck"
    When the Owner tries to save the Exercise
    Then the new Exercise is refused with "Pec Deck already exists. Choose another name."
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
  Scenario: A name another Exercise has is flagged while the Owner types it
    Given the Owner edits "Cable Fly" next to "Pec Deck"
    When the Owner types " pec deck  " in the Name field
    Then the edit is refused with "Pec Deck already exists. Choose another name."
    And the Owner can still try to save

  @violation @component
  Scenario: Saving a name another Exercise has saves nothing
    Given the Owner edits "Cable Fly" next to "Pec Deck"
    When the Owner saves the name " pec deck  "
    Then the edit is refused with "Pec Deck already exists. Choose another name."
    And nothing is saved

  @limit @component
  Scenario: An Exercise can be saved with its own name in another case
    Given the Owner edits "Cable Fly" next to "Pec Deck"
    When the Owner saves the name "CABLE FLY"
    Then the edit shows no error
    And the edit is saved with the name "CABLE FLY"
