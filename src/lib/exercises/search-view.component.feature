Feature: Search opens full screen from the search bar at the top of a list page

  @nominal @component
  Scenario: The search bar sits at the top of the content and opens search full screen
    Given the Owner is on the Exercises list page
    When the Owner taps the search bar
    Then the search bar sat above "Chest", at least 48 px tall
    And search fills the screen
    And the search field has the focus and the hint "Search Exercises"

  @nominal @component
  Scenario: Typing shows the matches and how many were found
    Given the Owner is on the Exercises list page
    When the Owner searches for "bench"
    Then the search shows "Barbell Bench Press"
    And the search says how many it found

  @nominal @component
  Scenario: ✕ clears the search text and keeps the focus in the field
    Given the Owner is on the Exercises list page, searching for "bench"
    When the Owner clears the search with ✕
    Then the search field is empty and has the focus
    And the search offers no ✕

  @limit @component
  Scenario: A search with no match says so and offers to add the name
    Given the Owner is on the Exercises list page
    When the Owner searches for "Zottman Twist"
    Then the search says "No Exercise matches “Zottman Twist”"
    And the search does not say "Nothing found"
    And the search offers "Add “Zottman Twist”"

  @nominal @motion @component
  Scenario: "Add “…”" opens the add sheet with the searched name filled in
    Given the Owner is on the Exercises list page, searching for "Zottman Twist"
    When the Owner taps "Add “Zottman Twist”" in the search
    Then the "New Exercise" sheet opens with the name "Zottman Twist"

  @nominal @component
  Scenario: Back closes the search and gives the focus back to the search bar
    Given the Owner is on the Exercises list page, searching for "row"
    When the Owner goes Back
    Then the search is closed
    And the search bar has the focus
    And the search bar shows no focus ring

  @nominal @component
  Scenario: The search's Back button closes it, and it opens again empty
    Given the Owner is on the Exercises list page, searching for "row"
    When the Owner taps Back in the search
    Then the search is closed
    And the search opens again with an empty field

  @nominal @component
  Scenario: Back from the add sheet returns to the search with its text
    Given the Owner is on the Exercises list page, searching for "Zottman Twist"
    And the Owner taps "Add “Zottman Twist”" in the search
    When the Owner goes Back
    Then the "New Exercise" sheet is closed
    And the search is open with "Zottman Twist"

  @nominal @component
  Scenario: Touching the results to scroll them hides the keyboard
    Given the Owner is on the Exercises list page, searching for "bench"
    When the Owner touches the results to scroll them
    Then the search field no longer has the focus
