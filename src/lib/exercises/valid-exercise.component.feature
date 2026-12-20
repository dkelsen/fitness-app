Feature: An Exercise has a name and a primary Muscle, and its Muscles come from the list

  @violation @component
  Scenario: Save with an empty name and no primary Muscle shows every error at once, by its field
    Given the Owner adds a new Exercise named ""
    When the Owner presses Save
    Then the "New Exercise" sheet shows the errors "Name the Exercise." and "Pick a primary Muscle."
    And nothing is saved
    And the Name field has the focus

  @violation @component
  Scenario: Save stays enabled without a primary Muscle and says what is missing
    Given the Owner adds a new Exercise named "Belt Squat"
    When the Owner presses Save
    Then the "New Exercise" sheet says "Pick a primary Muscle."
    And nothing is saved
    And Save can still be pressed

  @limit @component
  Scenario: The add sheet asks to pick a primary Muscle
    Given the Owner adds a new Exercise named "Belt Squat"
    When the Owner presses Save
    Then the primary Muscle shows "Pick one ›"

  @nominal @component
  Scenario: Picking a primary Muscle clears its error, and it can't also be a secondary Muscle
    Given the Owner adds a new Exercise named "Belt Squat"
    And the Owner presses Save
    When the Owner picks the primary Muscle "Quads"
    Then the "New Exercise" sheet shows no error
    And the secondary Muscle "Quads" can't be ticked
