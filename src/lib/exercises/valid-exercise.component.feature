Feature: An Exercise has a name and a primary Muscle, and its Muscles come from the list

  @violation @component
  Scenario: Save with an empty name and no primary Muscle shows every error at once, by its field
    Given the Owner adds a new Exercise named ""
    When the Owner tries to save the Exercise
    Then the new Exercise is refused with both "Name the Exercise." and "Pick a primary Muscle."
    And nothing is saved
    And the Name field has the focus

  @violation @component
  Scenario: Saving without a primary Muscle says what is missing, and the Owner can try again
    Given the Owner adds a new Exercise named "Belt Squat"
    When the Owner tries to save the Exercise
    Then the new Exercise is refused with "Pick a primary Muscle."
    And nothing is saved
    And the Owner can still try to save

  @limit @component
  Scenario: A new Exercise with no primary Muscle asks the Owner to pick one
    Given the Owner adds a new Exercise named "Belt Squat"
    When the Owner tries to save the Exercise
    Then the primary Muscle shows "Pick one ›"

  @nominal @component
  Scenario: Picking a primary Muscle clears its error, and it can't also be a secondary Muscle
    Given the Owner adds a new Exercise named "Belt Squat"
    And the Owner tried to save the Exercise
    When the Owner picks the primary Muscle "Quads"
    Then the new Exercise shows no error
    And the secondary Muscle "Quads" can't be ticked
