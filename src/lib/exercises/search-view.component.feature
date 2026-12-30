Feature: The Owner searches the Exercises from a list page

  @nominal @component
  Scenario: The Owner starts a search and can type at once
    Given the Owner is on the Exercises list page
    When the Owner starts a search
    Then the Owner can type which Exercise to search for at once

  @nominal @component
  Scenario: Typing shows the matches and how many were found
    Given the Owner is on the Exercises list page
    When the Owner searches for "bench"
    Then the search shows "Barbell Bench Press"
    And the search says how many it found

  @nominal @component
  Scenario: Clearing the search text lets the Owner type again at once
    Given the Owner is on the Exercises list page, searching for "bench"
    When the Owner clears the search text
    Then the search text is empty and the Owner can type at once
    And there is no search text left to clear

  @limit @component
  Scenario: A search with no match says so and offers to add the name
    Given the Owner is on the Exercises list page
    When the Owner searches for "Zottman Twist"
    Then the search says "No Exercise matches “Zottman Twist”"
    And the search does not say "Nothing found"
    And the search offers "Add “Zottman Twist”"

  @nominal @motion @component
  Scenario: Adding from a search starts with the searched name filled in
    Given the Owner is on the Exercises list page, searching for "Zottman Twist"
    When the Owner chooses to add "Zottman Twist" from the search
    Then the Owner is adding an Exercise with the name "Zottman Twist"

  @nominal @component
  Scenario: Back closes the search and gives the focus back to the search bar
    Given the Owner is on the Exercises list page, searching for "row"
    When the Owner goes Back
    Then the search is closed
    And the search bar has the focus
    And the search bar shows no focus ring

  @nominal @component
  Scenario: Leaving the search starts the next search empty
    Given the Owner is on the Exercises list page, searching for "row"
    When the Owner uses the search's own Back button
    Then the search is closed
    And the next search starts empty

  @nominal @component
  Scenario: Going Back from adding returns to the search with its text
    Given the Owner is on the Exercises list page, searching for "Zottman Twist"
    And the Owner chose to add "Zottman Twist" from the search
    When the Owner goes Back
    Then the Owner is not adding an Exercise
    And the search is open with "Zottman Twist"

  @nominal @component
  Scenario: Touching the results to scroll them hides the keyboard
    Given the Owner is on the Exercises list page, searching for "bench"
    When the Owner touches the results to scroll them
    Then the search field no longer has the focus
