Feature: The Program page shows each Workout Day of a Program, and a running Cycle or an archived Program limits what the Owner can change

  @nominal @component
  Scenario: The Owner adds a Workout Day at the end of the Rotation
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull"
    When the Owner adds the Workout Day "Legs"
    Then the Rotation is "Push", "Pull", "Legs", with "Legs" open
    And a swipe sideways on the Workout Day does not change to another

  @limit @component
  Scenario: The last Workout Day can't be deleted
    Given the Program "Full Body" with the Workout Days "Day 1"
    When the Owner looks at what can be done with "Day 1"
    Then the Owner can rename it, but not delete it

  @nominal @component
  Scenario: Deleting a Workout Day offers Undo
    Given the Program "Push Pull Legs" with the Workout Days "Push", "Pull", "Legs"
    When the Owner deletes "Legs"
    Then the Owner is told "Legs deleted" and can undo it
    And the Rotation is "Push", "Pull"

  @nominal @component
  Scenario: While a Cycle runs, the Owner can't change the Program's shape
    Given the Program "Push Pull Legs" with a Cycle running
    When the Owner opens it
    Then the Owner can't add a Workout Day, can only rename one, and can't change how many a week
    And the Program's facts start with "Cycle running"

  @nominal @component
  Scenario: An Archived Program is read-only
    Given the Archived Program "Old Split"
    When the Owner opens it
    Then the Program is marked "Archived Program"
    And the Owner can only restore it, not edit, add to, reorder or regroup it
