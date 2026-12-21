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
    When the Owner opens the edit sheet and changes the name to "Barbell Hip Thrust"
    And the Owner sets the primary Muscle to "Hamstrings"
    And the Owner picks the secondary Muscles "Glutes" and "Adductors", then goes Back
    And the Owner turns on Seconds held and saves
    Then the "Edit Exercise" sheet is closed
    And the Exercise page shows "Barbell Hip Thrust", "Legs", "Hamstrings", "Glutes · Adductors" and "Seconds held"

  @nominal @component
  Scenario: The Exercise page shows its fields in the order of the edit sheet, 12 px apart
    Given the Owner is on the page of "Hip Thrust", primary Muscle "glutes", secondary Muscle "hamstrings"
    Then the Exercise page shows "Logged as", "Primary Muscle" and "Secondary Muscle(s)", in that order
    And each field on the Exercise page is 12 px below the one above

  @nominal @component
  Scenario: With no secondary Muscles, the Exercise page and the edit sheet both show "None"
    Given the Owner is on the page of "Lone Curl", primary Muscle "biceps"
    Then the Exercise page shows "Secondary Muscle(s)" as "None"
    When the Owner opens the edit sheet
    Then the edit sheet shows the secondary Muscles as "None"
