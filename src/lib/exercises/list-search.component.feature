Feature: The search on a list page opens over the page, keeps its text on the way back, and opens a result

  @nominal @component
  Scenario: Escape closes the search, and the search opens again
    Given the Owner is on the All page, next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
    And the Owner searches for "pec"
    When the Owner presses Escape
    Then the search is closed
    And when the Owner searches for "deck", the search says "1 Exercise"

  @nominal @component
  Scenario: A result opens its Exercise page and closes the search
    Given the Owner is on the All page, next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
    And the Owner searches for "pec"
    When the Owner opens the result "Pec Deck"
    Then the search is closed
    And the app opened the page of "Pec Deck"

  @nominal @component
  Scenario: A result opens its Exercise page from the keyboard
    Given the Owner is on the All page, next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
    And the Owner searches for "pec"
    When the Owner opens the result "Pec Deck" with the keyboard
    Then the search is closed
    And the app opened the page of "Pec Deck"

  @nominal @component
  Scenario: Back from a result opens the search again with the same text
    Given the Owner came back to the All page from a result of the search "pec deck", next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
    Then the search is open with "pec deck"
    And the search says "1 Exercise"
  @nominal @component
  Scenario: Added by you shows its own matches first and finds the starters elsewhere
    Given the Owner added "Zercher Curl" and is on the Added by you page
    When the Owner searches for "curl"
    Then the search part "On this page" shows "Zercher Curl"
    And the search part "Elsewhere" shows "Barbell Curl"

  @violation @component
  Scenario: Archived has search but no Add
    Given the Device holds the Archived Exercise "Old Squat"
    And the Owner is on the Archived list page
    When the Owner searches for "Nothing Like This"
    Then the search says "No Exercise matches “Nothing Like This”"
    And the search offers no Add

  @nominal @component
  Scenario: All Exercises adds a new Exercise from its search and opens its page
    Given the Owner is on the All Exercises list page
    When the Owner adds "Landmine Curl" from search with primary Muscle "Biceps"
    Then the "Add Exercise" sheet is closed
    And the app went to the page of "Landmine Curl"

  @nominal @component
  Scenario: Exercises in the navigation bar from a result lands on the page, not on the search
    Given the Owner opened the result "Dumbbell Incline Bench Press" of the search "db incline bench" on the Exercises page, next to:
      | name                         | stored as | primary Muscle |
      | Dumbbell Incline Bench Press |           | chest          |
    When the Owner picks Exercises in the navigation bar, and the Exercises page opens
    Then the app is on "/exercises" with the search closed
    And after a reload of the page, the search stays closed

  @nominal @component
  Scenario: The search bar scrolls away with the list and comes back on scroll up
    Given the Owner is on the All Exercises list page, with its rows shown
    When the Owner scrolls the page down by 800 px
    Then the search bar is out of sight under the top app bar
    When the Owner scrolls the page up by 40 px
    Then the search bar shows right under the top app bar

  @nominal @component
  Scenario: The search bar that comes back on scroll up has 16 px of its band below the field, as the search app bar has
    Given the Owner is on the All Exercises list page, with its rows shown
    When the Owner scrolls the page down by 800 px
    And the Owner scrolls the page up by 40 px
    Then the search bar shows right under the top app bar
    And the band of the search bar ends 16 px below the field

  @nominal @component
  Scenario: Back from a result gives the focus to that result in the search
    Given the Owner opened the result "Pec Deck" of the search "pec" on the Exercises page, next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
      | Pec Fly  |           | chest          |
    When the Owner comes back to the Exercises page
    Then the search is open with "pec"
    And the result "Pec Deck" has the focus

  @nominal @motion @component
  Scenario: Back closes the search with a 200 ms exit
    Given the Owner is on the All page, next to:
      | name     | stored as | primary Muscle |
      | Pec Deck |           | chest          |
    And the Owner searches for "pec"
    When the Owner goes Back
    Then the search leaves with a 200 ms exit

  @nominal @motion @component
  Scenario: The search bar hides with the 200 ms exit
    Given the Owner is on the All Exercises list page, with its rows shown
    When the Owner scrolls the page down by 800 px
    Then the search bar moves away with a 200 ms exit
