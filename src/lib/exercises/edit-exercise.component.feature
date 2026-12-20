Feature: An edit changes only what the Owner changed

  @nominal @component
  Scenario: The edit sheet starts from the Exercise as it is
    Given the Owner is on the page of "Hip Thrust", primary Muscle "glutes"
    When the Owner opens the edit sheet
    Then the Name field holds "Hip Thrust"
    And the primary Muscle shows "Glutes"

  @nominal @component
  Scenario: An edit from the Exercise page changes its name, Muscles and Logged as
    Given the Owner is on the page of "Hip Thrust", primary Muscle "glutes"
    When the Owner edits it to "Barbell Hip Thrust", primary Muscle "Hamstrings", secondary Muscles "Glutes" and "Adductors", Seconds held
    Then the "Edit Exercise" sheet is closed
    And the Exercise page shows "Barbell Hip Thrust", "Legs", "Hamstrings", "Glutes · Adductors" and "Seconds held"
