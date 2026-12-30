Feature: An edit changes only what the Owner changed

  @nominal @component
  Scenario: Editing starts from the Exercise as it is
    Given the Owner is on the page of "Hip Thrust", primary Muscle "glutes"
    When the Owner starts editing the Exercise
    Then the name being edited is "Hip Thrust"
    And the primary Muscle shows "Glutes"

  @nominal @component
  Scenario: An edit changes the name, Muscles and Logged as of an Exercise
    Given the Owner is on the page of "Hip Thrust", primary Muscle "glutes"
    When the Owner starts editing and renames the Exercise to "Barbell Hip Thrust"
    And the Owner sets the primary Muscle to "Hamstrings"
    And the Owner makes "Glutes" and "Adductors" the secondary Muscles
    And the Owner logs the Exercise as "Seconds held" and saves
    Then the Owner is no longer editing the Exercise
    And the Exercise now reads "Barbell Hip Thrust", "Legs", "Hamstrings", "Glutes · Adductors" and "Seconds held"

  @nominal @component
  Scenario: With no secondary Muscles, an Exercise reads "None", also while the Owner edits it
    Given the Owner is on the page of "Lone Curl", primary Muscle "biceps"
    Then the Exercise reads "Secondary Muscles" as "None"
    When the Owner starts editing the Exercise
    Then the secondary Muscles being edited read "None"

  @violation @component
  Scenario: An Exercise deleted elsewhere keeps what was typed, and saving says why it fails
    Given the Owner is editing the Exercise "Gone Squat", primary Muscle "quads"
    And the Owner changed the name to "Gone Squat Wide"
    When "Gone Squat" is deleted on another Device
    Then the Owner is still editing the Exercise
    And the name being edited is still "Gone Squat Wide"
    When the Owner tries to save the Exercise
    Then the app says "Couldn't save changes"
