Feature: The Exercises page links each Muscle Group and counts the Exercises

  @nominal @component
  Scenario: The Owner can browse each Muscle Group, and there is no Added by you before an add
    Given the Owner is on the Exercises list page
    Then the Owner can open the Muscle Groups "Chest", "Back", "Shoulders", "Arms", "Legs" and "Core", each with a count
    And there is no way into "Added by you"

  @nominal @component
  Scenario: Choosing a Muscle Group opens its Exercises
    Given the Owner is on the Exercises list page
    When the Owner chooses the Muscle Group "Shoulders"
    Then the app went to "/exercises/shoulders"

  @nominal @component
  Scenario: The Exercises page counts a new Exercise
    Given the Owner is on the Exercises list page at "/exercises"
    And the Owner is adding "Nav Count Row", primary Muscle "Side delts"
    When the Owner saves it and returns to Exercises
    Then the Exercises page counts one Exercise more, and one more under "Shoulders"
    And the navigation bar shows Exercises as the current page
