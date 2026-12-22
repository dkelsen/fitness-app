Feature: The Exercises page links each Muscle Group and counts the Exercises

  @nominal @component
  Scenario: The Exercises page links each Muscle Group with its count, and no Added by you before an add
    Given the Owner is on the Exercises list page
    Then the page links "Chest", "Back", "Shoulders", "Arms", "Legs" and "Core", each with a count
    And the page has no "Added by you" link

  @nominal @component
  Scenario: A Muscle Group link opens its page
    Given the Owner is on the Exercises list page
    When the Owner taps the "Shoulders" link
    Then the app went to "/exercises/shoulders"

  @nominal @component
  Scenario: The Exercises page counts a new Exercise
    Given the Owner is on the Exercises list page at "/exercises"
    And the Owner filled the "Add Exercise" sheet with "Nav Count Row", primary Muscle "Side delts"
    When the Owner saves and taps Exercises in the navigation bar
    Then the Exercises page counts one Exercise more, and one more under "Shoulders"
    And the navigation bar shows Exercises as the current page

  @nominal @component
  Scenario: The Muscle Group counts are accent and the other counts muted
    Given the Owner is on the Exercises list page
    Then the counts of "Chest" and "Legs" are in the accent colour
    And the count of "All Exercises" is in the muted colour
