Feature: Leaving an edit with unsaved changes asks the Owner first

  @nominal @motion @component
  Scenario: Leaving with nothing changed stops the editing at once
    Given the Owner is editing the Exercise "Leg Curl", primary Muscle "hamstrings"
    When the Owner tries to stop editing the Exercise without saving
    Then the Owner is no longer editing the Exercise
    And the app does not ask about discarding the changes

  @violation @component
  Scenario: Leaving with unsaved changes asks first
    Given the Owner is editing the Exercise "Leg Press", primary Muscle "quads"
    And the Owner changed the name to "Leg Press Wide"
    When the Owner tries to stop editing the Exercise without saving
    Then the app asks whether to discard the changes
    And the Owner is still editing the Exercise

  @nominal @component
  Scenario: Keep editing keeps the changes
    Given the Owner is editing the Exercise "Leg Press", primary Muscle "quads"
    And the Owner changed the name to "Leg Press Wide" and tried to leave without saving
    When the Owner chooses to keep editing
    Then the app does not ask about discarding the changes
    And the name being edited is still "Leg Press Wide"

  @nominal @component
  Scenario: Discard drops the changes
    Given the Owner is editing the Exercise "Leg Press", primary Muscle "quads"
    And the Owner changed the name to "Leg Press Wide" and tried to leave without saving
    When the Owner chooses to discard the changes
    Then the Owner is no longer editing the Exercise
    And the Exercise is still called "Leg Press"

  @violation @component
  Scenario: Going Back with unsaved changes asks first
    Given the Owner is editing the Exercise "Leg Extension", primary Muscle "quads"
    And the Owner changed the name to "Leg Extension Single"
    When the Owner goes Back
    Then the app asks whether to discard the changes
    And the Owner is still editing the Exercise

  @nominal @component
  Scenario: Going Back with nothing changed stops the editing
    Given the Owner is editing the Exercise "Leg Curl", primary Muscle "hamstrings"
    When the Owner goes Back
    Then the Owner is no longer editing the Exercise
