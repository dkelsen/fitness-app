Feature: The picker opens on Muscle Groups, groups each step by Equipment, and adds all ticked Exercises on Save

  @nominal @component
  Scenario: Adding two Exercises to a Workout Day at once
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner adds "Cable Fly" and "Dumbbell Fly" from Chest to "Push"
    Then "Push" shows "Barbell Bench Press", "Cable Fly", "Dumbbell Fly"

  @nominal @component
  Scenario: Results are grouped by Equipment, and the Owner can narrow them to one
    Given the picker for "Push" is open at Chest
    When the Owner narrows the Exercises to "Cable"
    Then only the group "Cable" shows, with its count
    And the Owner sees "Cable" chosen, also while searching

  @violation @component
  Scenario: An Exercise already in the Workout Day can't be added again
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner goes to add Chest Exercises to "Push"
    Then the Owner sees "Barbell Bench Press" already chosen, marked "Chest · In Push", and can't change it

  @nominal @component
  Scenario: Back goes up one step, and leaving with ticks asks first
    Given the picker for "Push" is open at Chest with "Cable Fly" ticked
    When the Owner goes Back twice
    Then the first Back shows the Muscle Groups with "Cable Fly" still ticked
    And the second Back asks "Discard changes?"

  @limit @component
  Scenario: Inside a Muscle Group, the Owner can go back up
    Given the Owner is adding Exercises to "Push"
    When the Owner opens Chest
    Then the Owner can go back to the Muscle Groups, and is still adding to "Push"
